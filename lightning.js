// Lightning from NOAA's Geostationary Lightning Mapper (GLM) on the GOES-East and GOES-West satellites.
// NOAA publishes a file every 20 seconds on a public, keyless bucket (open CORS). Each file is NetCDF4 (HDF5) and
// several hundred KB, but the two arrays this app needs (flash latitude and longitude) are only a few KB, so this reads
// just those bytes with HTTP Range requests and a tiny HDF5 reader that understands the layout NOAA writes.
// Exposes window.GLM = {sat(lat,lon), update(lat,lon,onFile), near(lat,lon,minutes)}.
(function(G){
'use strict';
const SATS=[ // newest operational satellites; change the bucket here if NOAA swaps one
 {id:'G19',name:'GOES-East',bucket:'noaa-goes19',lon:-75.2},
 {id:'G18',name:'GOES-West',bucket:'noaa-goes18',lon:-137.0}];
const RAD=Math.PI/180,MI=3958.8;
// central angle (degrees) between a place and the point under a satellite on the equator
const arcTo=(lat,lon,slon)=>Math.acos(Math.cos(lat*RAD)*Math.cos((lon-slon)*RAD))/RAD;
// The mapper sees out to roughly 54° of arc from the point below it; past that a "no lightning" answer would mean nothing.
function sat(lat,lon){let best=null,a=1e9;for(const s of SATS){const d=arcTo(lat,((lon-s.lon+540)%360)-180+s.lon,s.lon);if(d<a){a=d;best=s}}
 return a<=54&&Math.abs(lat)<=54?best:null}

// ---------- byte reader over Range requests ----------
const PAGE=1024;
function ranged(url,fetchFn){
 const pages=new Map(),meta=new Set();let bytes=0,trips=0;
 async function get(lo,hi){ // inclusive page indexes
  const r=await fetchFn(url,{headers:{Range:`bytes=${lo*PAGE}-${(hi+1)*PAGE-1}`},cache:'no-store'});
  if(r.status!=206&&r.status!=200)throw new Error('HTTP '+r.status);
  let b=new Uint8Array(await r.arrayBuffer());bytes+=b.length;trips++;
  if(r.status==200)b=b.subarray(lo*PAGE); // server ignored the range
  for(let p=lo;p<=hi;p++)pages.set(p,b.subarray((p-lo)*PAGE,(p-lo+1)*PAGE));
 }
 async function ensure(spans){ // [[addr,len],...]: fetch every missing page, joining neighbours into one request; pages already on their way are awaited, not fetched twice
  const need=new Set(),wait=new Set();
  for(const [a,l] of spans)for(let p=Math.floor(a/PAGE);p<=Math.floor((a+l-1)/PAGE);p++){const v=pages.get(p);if(!v)need.add(p);else if(v.then)wait.add(v)}
  const ps=[...need].sort((x,y)=>x-y),runs=[];for(const p of ps){const r=runs[runs.length-1];if(r&&p<=r[1]+4)r[1]=p;else runs.push([p,p])} // small gaps are cheaper to download than to ask for separately
  for(const [lo,hi] of runs){const pr=get(lo,hi);pr.catch(()=>{for(let p=lo;p<=hi;p++)if(pages.get(p)===pr)pages.delete(p)});for(let p=lo;p<=hi;p++)pages.set(p,pr);wait.add(pr)}
  await Promise.all(wait);
 }
 async function read(a,l,data){if(!data)for(let p=Math.floor(a/PAGE);p<=Math.floor((a+l-1)/PAGE);p++)meta.add(p);await ensure([[a,l]]);const out=new Uint8Array(l);let o=0;
  while(o<l){const p=Math.floor((a+o)/PAGE),off=(a+o)%PAGE,pg=pages.get(p),n=Math.min(l-o,pg.length-off);if(n<=0)throw new Error('short read');out.set(pg.subarray(off,off+n),o);o+=n}
  return new DataView(out.buffer)}
 return {read,ensure,meta,stats:()=>({bytes,trips})};
}
const u64=(v,o)=>{const lo=v.getUint32(o,true),hi=v.getUint32(o+4,true);return hi==0xffffffff&&lo==0xffffffff?-1:hi*4294967296+lo};
const uN=(v,o,n)=>n==1?v.getUint8(o):n==2?v.getUint16(o,true):n==4?v.getUint32(o,true):u64(v,o);
const sig=(v,o)=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));

// ---------- HDF5: just enough for NOAA's GLM files (superblock v2/3, object header v2, dense links, chunked v3 layout) ----------
async function objectHeader(R,addr){
 let v=await R.read(addr,512);if(sig(v,0)!='OHDR')throw new Error('not an object header');
 const fl=v.getUint8(5);let p=6;if(fl&0x20)p+=16;if(fl&0x10)p+=4;
 const n=1<<(fl&3),size=uN(v,p,n);p+=n;if(p+size+4>512)v=await R.read(addr,p+size+4);
 const msgs=[];
 const walk=(v,p,end)=>{while(p+4+(fl&4?2:0)<=end){const t=v.getUint8(p),l=v.getUint16(p+1,true);p+=4+(fl&4?2:0);msgs.push({t,v,p,l});p+=l}};
 walk(v,p,p+size);
 for(let i=0;i<msgs.length;i++)if(msgs[i].t==0x10){const m=msgs[i],a=u64(m.v,m.p),l=u64(m.v,m.p+8),c=await R.read(a,l);if(sig(c,0)!='OCHK')throw new Error('bad continuation');walk(c,4,l-4)}
 return msgs}
async function links(R,addr){ // name -> object header address
 const out={},msgs=await objectHeader(R,addr);
 const link=(v,p)=>{if(v.getUint8(p)!=1)return -1;const f=v.getUint8(p+1);p+=2;let type=0;if(f&8)type=v.getUint8(p++);if(f&4)p+=8;if(f&16)p++;
  const ln=1<<(f&3),n=uN(v,p,ln);p+=ln;let name='';for(let i=0;i<n;i++)name+=String.fromCharCode(v.getUint8(p+i));p+=n;
  if(type==0){out[name]=u64(v,p);return p+8}const l=v.getUint16(p,true);return p+2+l};
 for(const m of msgs)if(m.t==6)link(m.v,m.p);
 const li=msgs.find(m=>m.t==2);
 if(li){const f=li.v.getUint8(li.p+1),heap=u64(li.v,li.p+2+(f&1?8:0));if(heap>=0){
  const h=await R.read(heap,160);if(sig(h,0)!='FRHP')throw new Error('bad heap');
  const io=h.getUint16(7,true),hf=h.getUint8(9),width=h.getUint16(110,true),start=u64(h,112),maxd=u64(h,120),bits=h.getUint16(128,true),root=u64(h,132),rows=h.getUint16(140,true);
  const offN=Math.ceil(bits/8),dHead=5+8+offN+(hf&2?4:0);
  const direct=async(a,size)=>{const b=await R.read(a,size);if(sig(b,0)!='FHDB')throw new Error('bad heap block');let p=dHead;while(p<size-8){const q=link(b,p);if(q<0)break;p=q}};
  if(rows==0)await direct(root,start);
  else{const maxRows=Math.log2(maxd)-Math.log2(start)+2,k=Math.min(rows,maxRows)*width,ent=8+(io?8+4:0);
   const ib=await R.read(root,5+8+offN+k*ent);if(sig(ib,0)!='FHIB')throw new Error('bad heap index');
   const kids=[];for(let i=0;i<k;i++){const a=u64(ib,5+8+offN+i*ent),row=Math.floor(i/width);if(a>0)kids.push([a,start*2**Math.max(0,row-1)])}
   await R.ensure(kids.map(([a,s])=>[a,s]));for(const [a,s] of kids)await direct(a,s)}}}
 return out}
async function chunks(R,btree,rank){ // [{addr,size,off}] for every chunk of a 1-D dataset
 const out=[],node=async a=>{const v=await R.read(a,24);if(sig(v,0)!='TREE')throw new Error('bad B-tree');
  const lvl=v.getUint8(5),n=v.getUint16(6,true),ks=8+8*(rank+1),full=await R.read(a,24+n*(ks+8)+ks),kids=[];
  for(let i=0;i<n;i++){const k=24+i*(ks+8),c=u64(full,k+ks);if(lvl)kids.push(c);else out.push({addr:c,size:full.getUint32(k,true),mask:full.getUint32(k+4,true),off:u64(full,k+8)})}
  for(const c of kids)await node(c)};
 await node(btree);return out}
async function inflate(b){const s=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}
function unshuffle(b,es){if(es<2)return b;const n=b.length/es|0,o=new Uint8Array(b.length);for(let j=0;j<es;j++)for(let i=0;i<n;i++)o[i*es+j]=b[j*n+i];o.set(b.subarray(n*es),n*es);return o}
function attrs(msgs){ // text attributes only: {name: string}
 const out={},td=new TextDecoder();
 for(const m of msgs){if(m.t!=12)continue;const v=m.v,ver=v.getUint8(m.p),ns=v.getUint16(m.p+2,true),ts=v.getUint16(m.p+4,true),ss=v.getUint16(m.p+6,true);
  const pad=x=>ver==1?Math.ceil(x/8)*8:x;let p=m.p+(ver==3?9:8);
  const name=td.decode(new Uint8Array(v.buffer,v.byteOffset+p,ns)).replace(/\0.*$/,'');p+=pad(ns);
  const cls=v.getUint8(p)&15,size=v.getUint32(p+4,true);p+=pad(ts)+pad(ss);
  if(cls==3)out[name]=td.decode(new Uint8Array(v.buffer,v.byteOffset+p,Math.min(size,m.l))).replace(/\0.*$/,'')}
 return out}
async function dataset(R,addr,check){ // a 1-D numeric dataset as a Float64Array; check(attributes) must pass, or it throws
 const msgs=await objectHeader(R,addr),get=t=>msgs.find(m=>m.t==t);
 if(check&&!check(attrs(msgs)))throw new Error('wrong dataset');
 const ds=get(1),dt=get(3),ly=get(8),fp=get(11);
 const dv=ds.v.getUint8(ds.p),rank=ds.v.getUint8(ds.p+1),len=rank?u64(ds.v,ds.p+(dv==1?8:4)):1;
 const cls=dt.v.getUint8(dt.p)&15,bf=dt.v.getUint8(dt.p+1),es=dt.v.getUint32(dt.p+4,true);
 if(bf&1)throw new Error('big-endian data');
 const rd=cls==1?(es==4?(v,o)=>v.getFloat32(o,true):(v,o)=>v.getFloat64(o,true)):cls==0?(bf&8?(es==2?(v,o)=>v.getInt16(o,true):(v,o)=>v.getInt32(o,true)):(es==2?(v,o)=>v.getUint16(o,true):(v,o)=>v.getUint32(o,true))):null;
 if(!rd)throw new Error('unsupported type');
 const filters=[];if(fp){const fv=fp.v.getUint8(fp.p),nf=fp.v.getUint8(fp.p+1);let p=fp.p+(fv==1?8:2);
  for(let i=0;i<nf;i++){const id=fp.v.getUint16(p,true);let nl=0;if(fv==1||id>=256){nl=fp.v.getUint16(p+2,true);p+=2}const nv=fp.v.getUint16(p+4,true);p+=6;
   if(fv==1){p+=Math.ceil(nl/8)*8+nv*4+(nv%2?4:0)}else{p+=nl+nv*4}filters.push(id)}}
 if(filters.some(f=>f!=1&&f!=2))throw new Error('unsupported filter');
 const out=new Float64Array(len);if(!len)return out;
 const lv=ly.v.getUint8(ly.p),lc=ly.v.getUint8(ly.p+1);
 if(lv!=3)throw new Error('unsupported layout');
 if(lc==1){const a=u64(ly.v,ly.p+2),v=await R.read(a,len*es);for(let i=0;i<len;i++)out[i]=rd(v,i*es);return out}
 if(lc!=2)throw new Error('unsupported layout');
 const dims=ly.v.getUint8(ly.p+2),bt=u64(ly.v,ly.p+3),cn=ly.v.getUint32(ly.p+11,true);
 const cs=await chunks(R,bt,dims-1);await R.ensure(cs.map(c=>[c.addr,c.size]));
 for(const c of cs){let b=new Uint8Array((await R.read(c.addr,c.size,1)).buffer);
  for(let i=filters.length-1;i>=0;i--){if(c.mask&(1<<i))continue;b=filters[i]==1?await inflate(b):unshuffle(b,es)}
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);for(let i=0;i<cn&&c.off+i<len;i++)out[c.off+i]=rd(v,i*es)}
 return out}

// ---------- GLM files ----------
// file name: OR_GLM-L2-LCFA_G19_s20263472100000_e..._c....nc  (start = year, day of year, hh mm ss tenths)
function startOf(key){const m=/_s(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})(\d)/.exec(key);if(!m)return NaN;
 return Date.UTC(+m[1],0,1,+m[3],+m[4],+m[5],+m[6]*100)+(m[2]-1)*864e5}
const hourPrefix=t=>{const d=new Date(t),y=d.getUTCFullYear(),doy=Math.floor((t-Date.UTC(y,0,1))/864e5)+1;
 return `GLM-L2-LCFA/${y}/${String(doy).padStart(3,'0')}/${String(d.getUTCHours()).padStart(2,'0')}/`};
// files that started after `since`, newest first; `after` skips keys already seen, so a refresh lists only what is new
async function list(s,since,after,fetchFn){
 const hrs=[];for(let t=Math.floor(since/36e5)*36e5;t<=Date.now()+6e4;t+=36e5)hrs.push(hourPrefix(t));
 const xs=await Promise.all(hrs.map(p=>{const a=after.filter(k=>k.startsWith(p)).sort().pop();
  return fetchFn(`https://${s.bucket}.s3.amazonaws.com/?list-type=2&max-keys=1000&prefix=${p}`+(a?'&start-after='+encodeURIComponent(a):''),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('list '+r.status);return r.text()})}));
 const out=[];for(const x of xs)for(const m of x.matchAll(/<Key>([^<]+\.nc)<\/Key>(?:(?!<\/Contents>)[\s\S])*?<Size>(\d+)<\/Size>/g))out.push({key:m[1],size:+m[2],t:startOf(m[1])});
 return out.filter(f=>f.t>=since).sort((a,b)=>b.t-a.t)}
// The two arrays are told apart from the other latitude/longitude arrays (groups, events) by their own attributes.
const IS={lat:a=>a.standard_name=='latitude'&&/flash/.test(a.long_name||''),lon:a=>a.standard_name=='longitude'&&/flash/.test(a.long_name||'')};
// NOAA writes every file the same way, so after the first file of a satellite the name lookup is skipped and the metadata pages it needed are asked for up front: two round trips a file instead of eight.
const where={},hints={};
async function readFile(s,f,fetchFn){
 const R=ranged(`https://${s.bucket}.s3.amazonaws.com/${f.key}`,fetchFn),h=hints[s.bucket],TAIL=12288;
 await R.ensure(h&&f.size?[[0,1024],[Math.max(0,f.size-TAIL),TAIL],...h.map(p=>[p*PAGE,PAGE])]:[[0,16384]]);
 const v=await R.read(0,48);if(v.getUint32(0)!=0x89484446||v.getUint8(8)<2)throw new Error('not a supported HDF5 file');
 const both=w=>Promise.all([dataset(R,w.lat,IS.lat),dataset(R,w.lon,IS.lon)]);
 let r=null;if(where[s.bucket])r=await both(where[s.bucket]).catch(()=>null);
 if(!r){const L=await links(R,u64(v,36)),w={lat:L.flash_lat,lon:L.flash_lon};r=await both(w);where[s.bucket]=w}
 if(r[0].length!=r[1].length)throw new Error('length mismatch');
 if(f.size)hints[s.bucket]=[...R.meta].filter(p=>p*PAGE<f.size-TAIL).sort((a,b)=>a-b).slice(0,24);
 return {lat:r[0],lon:r[1],...R.stats()}}

// ---------- flashes near one place ----------
// Only flashes within about 600 miles of the place are kept, saved on the phone, so reopening the app fetches just the files it missed.
const BOX=9,KEEP_MIN=31;let C=null;
// the middle of that area is rounded to half a degree, so it doesn't say where the place is
const mid=x=>Math.round(x*2)/2;
function box(lat,lon){const st=(()=>{try{return JSON.parse(localStorage.getItem('ltg')||'null')}catch(e){return null}})();
 if(st){st.lat=mid(st.lat);st.lon=mid(st.lon)}
 if(st&&st.v==1&&Math.abs(st.lat-lat)<0.75&&Math.abs(st.lon-lon)<0.75)return st;
 return {v:1,lat:mid(lat),lon:mid(lon),files:{}}}
const save=()=>{try{localStorage.setItem('ltg',JSON.stringify(C))}catch(e){}};
// Bring the place's flashes up to date. onFile() runs after each new file, newest first, so the answer appears before the backfill ends.
async function update(lat,lon,onFile,fetchFn=(u,o)=>fetch(u,{...o,...(AbortSignal.timeout?{signal:AbortSignal.timeout(12000)}:{})})){ // a request that hangs is given up, so the next look can start
 const s=sat(lat,lon);if(!s)return {covered:false};
 if(!C||C.bucket!=s.bucket||Math.abs(C.lat-lat)>=0.75||Math.abs(C.lon-lon)>=0.75){C=box(lat,lon);if(C.bucket!=s.bucket)C={v:1,lat:mid(lat),lon:mid(lon),bucket:s.bucket,files:{}}}
 const since=Date.now()-KEEP_MIN*6e4;
 for(const k in C.files)if(C.files[k].t<since)delete C.files[k];
 const files=await list(s,since,Object.keys(C.files),fetchFn),todo=files.filter(f=>!C.files[f.key]);
 let bad=0,dirty=0;const cl=Math.cos(lat*RAD),lonBox=Math.min(180,BOX/Math.max(cl,.2));
 const one=async f=>{try{const r=await readFile(s,f,fetchFn),pts=[];
   for(let j=0;j<r.lat.length;j++){let dx=r.lon[j]-lon;if(dx>180)dx-=360;if(dx<-180)dx+=360;if(Math.abs(r.lat[j]-lat)<=BOX&&Math.abs(dx)<=lonBox)pts.push(+r.lat[j].toFixed(4),+r.lon[j].toFixed(4))}
   C.files[f.key]={t:f.t,p:pts};dirty++;onFile&&onFile()}catch(e){bad++}};
 // the newest file goes alone first: it teaches the reader where this satellite's metadata sits; then six at a time, the browser's limit per host
 if(todo.length)await one(todo[0]);
 let i=1;await Promise.all(Array.from({length:6},async()=>{while(i<todo.length)await one(todo[i++])}));
 if(dirty)save();
 const ks=Object.keys(C.files),newest=ks.length?Math.max(...ks.map(k=>C.files[k].t))+2e4:null;
 return {covered:true,sat:s,bad,newest,complete:!bad&&todo.length==dirty}}
// is this place well inside the area whose flashes are kept?
const covers=(lat,lon)=>!!C&&Object.keys(C.files).length>0&&Math.abs(C.lat-lat)<BOX-1&&Math.abs(C.lon-lon)<BOX-1;
// nearest flash in the last `minutes` before `ref` (now, or the end of the newest file when the data has stopped): {best:{mi,bearing,t}|null, n10, n30, last10 (time of the latest flash within 10 miles)}
function near(lat,lon,minutes,ref=Date.now()){const since=ref-minutes*6e4,c=Math.cos(lat*RAD);let best=null,n10=0,n30=0,last10=0,last30=0;
 if(C)for(const k in C.files){const f=C.files[k],p=f.p;if(f.t<since)continue;const t=f.t+1e4; // middle of the 20 s file
  for(let i=0;i<p.length;i+=2){const la=p[i];let dx=p[i+1]-lon;if(dx>180)dx-=360;if(dx<-180)dx+=360;
   const a=Math.sin((la-lat)*RAD/2)**2+c*Math.cos(la*RAD)*Math.sin(dx*RAD/2)**2,mi=2*MI*Math.asin(Math.min(1,Math.sqrt(a)));
   if(mi<=10){n10++;last10=Math.max(last10,t)}if(mi<=30){n30++;last30=Math.max(last30,t)}
   if(!best||mi<best.mi-.05||(Math.abs(mi-best.mi)<=.05&&t>best.t)){const y=Math.sin(dx*RAD)*Math.cos(la*RAD),x=Math.cos(lat*RAD)*Math.sin(la*RAD)-Math.sin(lat*RAD)*Math.cos(la*RAD)*Math.cos(dx*RAD);
    best={mi,bearing:(Math.atan2(y,x)/RAD+360)%360,t}}}}
 return {best,n10,n30,last10,last30}}
const newest=()=>{let m=0;if(C)for(const k in C.files)m=Math.max(m,C.files[k].t);return m?m+2e4:null}; // end of the newest file read
// every saved flash from the last `minutes` near the place: [lat, lon, time, ...], newest file first
function points(minutes){const since=Date.now()-minutes*6e4,out=[];if(C)for(const f of Object.values(C.files).sort((a,b)=>b.t-a.t)){if(f.t<since)break;for(let i=0;i<f.p.length;i+=2)out.push(f.p[i],f.p[i+1],f.t+1e4)}return out}
G.GLM={sat,update,near,newest,points,covers,_test:{readFile,list,startOf,hourPrefix,links,ranged}};
})(typeof window!='undefined'?window:globalThis);
