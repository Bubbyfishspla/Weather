// Weather fronts and pressure centers on the Radar map, drawn by the app from the Weather Prediction Center's own analysis.
// The Center draws a new map every 3 hours and sends it as text about an hour and a half later: the coded surface bulletin, CODSUS. Two sources for the same text, asked in this order:
//  1. api.weather.gov, the National Weather Service
//  2. mesonet.agron.iastate.edu, the Iowa Environmental Mesonet's copy, only when the first gives none
// When neither has one that is recent, radar.js puts NOAA's forecast chart in its place (state 'chart'), and the words say that it is a forecast and for when.
// Lines and signs are drawn as shapes, not pictures, so they are sharp at any zoom, have no seams, and can be tapped.
(function(G){
'use strict';
const LIST='https://api.weather.gov/products/types/COD/locations/SUS',ONE='https://api.weather.gov/products/',IEM='https://mesonet.agron.iastate.edu/cgi-bin/afos/retrieve.py?pil=CODSUS&limit=4&fmt=text';
const HR=36e5,LATE=7*HR,OLD=12*HR; // a map is normally 1.5 to 5 hours old; after 7 it is called late, after 12 it is not shown
const NAME={COLD:'Cold front',WARM:'Warm front',STNRY:'Stationary front',OCFNT:'Occluded front',TROF:'Trough',H:'High pressure',L:'Low pressure'};
const SAYS={COLD:'Colder air is moving in, toward the side with the triangles.',WARM:'Warmer air is moving in, toward the side with the half circles.',STNRY:'Warm and cold air meet here, and neither is gaining ground.',
 OCFNT:'A cold front has caught up with a warm front.',TROF:'A line of lower pressure. Showers can form along it.',H:'Air sinks here, which often means calm, dry weather.',L:'Air rises here, which often means clouds, wind, and rain or snow.'};
const BLUE='#1747d1',RED='#d6202b',PURPLE='#8a2bc2',BROWN='#a0561a',COL={COLD:BLUE,WARM:RED,STNRY:BLUE,OCFNT:PURPLE,TROF:BROWN};

// ---------- reading the bulletin ----------
// A line is a word and then points: "COLD 4690887 4660876" is 46.9N 88.7W to 46.6N 87.6W. The short form has whole degrees: "COLD 4776 45101" is 47N 76W to 45N 101W.
// HIGHS and LOWS have the pressure in hPa before each point. A line that starts with a digit goes on with the one before. A word such as WK after the front's name is its strength.
const pt=s=>{const m=/^(\d{3})(\d{4})$/.exec(s)||/^(\d{2})(\d{1,3})$/.exec(s);if(!m)return null;const k=s.length==7?10:1,la=m[1]/k,lo=-m[2]/k;return la<=90&&lo>=-360?[la,lo]:null};
function read(text,now){
 text=String(text||'').slice(0,6e4);const v=/^\s*VALID\s+(\d\d)(\d\d)(\d\d)Z/m.exec(text);if(!v)return null;now=now||Date.now();
 // the bulletin gives no year with its time: it is the one that brings it closest to now
 const y=new Date(now).getUTCFullYear(),t=[y-1,y,y+1].map(y=>Date.UTC(y,v[1]-1,+v[2],+v[3])).reduce((a,b)=>Math.abs(b-now)<Math.abs(a-now)?b:a);
 const f=[],c=[];let w=null;const end=()=>{if(!w)return;const [k,...a]=w;w=null;
  if(k=='HIGHS'||k=='LOWS'){let mb=null;for(const s of a){const n=+s;if(mb==null&&/^\d{3,4}$/.test(s)&&n>=850&&n<=1100)mb=n;else{const p=pt(s);if(p&&mb!=null)c.push({k:k[0],mb,p});mb=null}}return}
  const p=a.filter(s=>/^\d+$/.test(s)).map(pt).filter((q,i,l)=>q&&!(i&&l[i-1]&&l[i-1][0]==q[0]&&l[i-1][1]==q[1]));if(p.length>1)f.push({k,p})};
 for(const l of text.slice(v.index+v[0].length).split(/\r?\n/)){const a=l.trim().split(/\s+/);if(/^\$\$/.test(a[0]))break;
  if(/^(HIGHS|LOWS|COLD|WARM|STNRY|OCFNT|TROF)$/.test(a[0])){end();w=a}else if(w&&/^\d+$/.test(a[0]))w.push(...a);else if(a[0])end()}
 end();return f.length?{t,f,c,fine:/^\w+\s+\d{7}\b/m.test(text.slice(v.index+v[0].length))}:null}
// the newest map; of two for the same time the one with tenths of a degree
const best=a=>a.filter(Boolean).sort((a,b)=>b.t-a.t||b.fine-a.fine)[0]||null;

// ---------- loading ----------
let D=null,st='wait',asked=0,busy=null;const subs=[];
async function get(u,how){const c=new AbortController(),to=setTimeout(()=>c.abort(),15e3);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r[how]()}finally{clearTimeout(to)}}
async function nws(){const g=((await get(LIST,'json'))||{})['@graph'],a=(Array.isArray(g)?g:[]).filter(x=>x&&/^[\w-]+$/.test(x.id)).map(x=>({id:x.id,t:Date.parse(x.issuanceTime)||0,fine:x.wmoCollectiveId=='ASUS02'})).sort((a,b)=>b.t-a.t);
 // the fine and the rough text of one map come out minutes apart, the next map 3 hours later
 const n=a.filter(x=>a[0].t-x.t<2*HR).sort((a,b)=>b.fine-a.fine||b.t-a.t).slice(0,2);if(!n.length)return null;
 for(const x of n){const d=read((await get(ONE+x.id,'json')).productText);if(d)return d}return null}
const iem=async()=>best((await get(IEM,'text')).split(/(?=^CODSUS)/m).map(x=>read(x)));
const good=d=>d&&d.t<=Date.now()+HR&&Date.now()-d.t<OLD;
const due=()=>st=='ok'&&D?Date.now()>D.t+4.25*HR&&Date.now()-asked>6e5:Date.now()-asked>(st=='wait'?0:6e4*5); // no map can be newer until 4 hours and a bit after the time of the last
function load(force){if(busy)return busy;if(!force&&!due()){return Promise.resolve(st)}
 asked=Date.now();busy=(async()=>{let d=null;
  try{d=await nws()}catch(e){}
  if(!good(d)||Date.now()-d.t>LATE)try{d=best([d,await iem()])}catch(e){}
  if(good(d)&&(!D||d.t>=D.t))D=d;
  st=good(D)?'ok':'chart';busy=null;subs.forEach(f=>f());return st})();
 return busy}
// what is on screen ages while the map stays open
function state(){if(st=='ok'&&!good(D))st='chart';return st}

// ---------- drawing ----------
// a smooth line through the points (centripetal Catmull-Rom), as a forecaster would draw it
function curve(p){if(p.length<3)return p;const o=[],n=p.length,d=(a,b)=>Math.max(1e-6,Math.hypot(a[0]-b[0],a[1]-b[1])**.5),mix=(a,b,ta,tb,t)=>[0,1].map(i=>((tb-t)*a[i]+(t-ta)*b[i])/(tb-ta));
 for(let i=0;i<n-1;i++){const b=p[i],c=p[i+1],a=p[i-1]||[2*b[0]-c[0],2*b[1]-c[1]],e=p[i+2]||[2*c[0]-b[0],2*c[1]-b[1]],t1=d(a,b),t2=t1+d(b,c),t3=t2+d(c,e);
  for(let s=0;s<8;s++){const t=t1+(t2-t1)*s/8,A=mix(a,b,0,t1,t),B=mix(b,c,t1,t2,t),C=mix(c,e,t2,t3,t);o.push(mix(mix(A,B,0,t2,t),mix(B,C,t1,t3,t),t1,t2,t))}}
 o.push(p[n-1]);return o}
const merc=p=>{const q=L.CRS.EPSG3857.project(L.latLng(p));return [q.x/1e5,q.y/1e5]},back=q=>L.CRS.EPSG3857.unproject(L.point(q[0]*1e5,q[1]*1e5));
const n1=v=>v.toFixed(1);
// The signs along a front: triangles and half circles on the left of the line as the Center lists its points. On a stationary front the half circles are on the other side, and the line changes color with them.
// Only what is near the screen is written, because zoomed in a front is many thousand signs long.
const Signs=()=>L.Polyline.extend({options:{noClip:true,smoothFactor:0,interactive:false},_updatePath(){
 const p=this._rings&&this._rings[0]||[],B=this._renderer._bounds,k=this.options.front,part=this.options.part,far=this._map.getZoom()<5,h=far?5.5:7,D=[0];
 for(let i=1;i<p.length;i++)D.push(D[i-1]+p[i].distanceTo(p[i-1]));
 const len=D[D.length-1]||0,sp=len/Math.max(k=='STNRY'||k=='OCFNT'?2:1,Math.round(len/(far?27:38))),out=[];
 if(B&&len>6)for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=D[i]-D[i-1];if(!l)continue;
  const q=L.LineUtil.clipSegment(a,b,B.pad?B.pad(.05):B,false,false);if(!q)continue;
  const s0=D[i-1]+a.distanceTo(q[0]),s1=D[i-1]+a.distanceTo(q[1]),ux=(b.x-a.x)/l,uy=(b.y-a.y)/l,at=s=>[a.x+ux*(s-D[i-1]),a.y+uy*(s-D[i-1])];
  if(part=='line'){for(let n=Math.floor(s0/sp);n*sp<s1;n++)if(n%2){const [x,y]=at(Math.max(s0,n*sp)),[X,Y]=at(Math.min(s1,(n+1)*sp));out.push(`M${n1(x)} ${n1(y)}L${n1(X)} ${n1(Y)}`)}continue} // the red pieces of a stationary front
  for(let n=Math.max(0,Math.ceil(s0/sp-.5));(n+.5)*sp<s1;n++){const round=k=='WARM'||(k=='STNRY'||k=='OCFNT')&&n%2==1;if(part=='red'?!round:part=='blue'&&round)continue;
   const [x,y]=at((n+.5)*sp),d=k=='STNRY'&&round?-1:1,A=`M${n1(x-ux*h)} ${n1(y-uy*h)}`,Z=`${n1(x+ux*h)} ${n1(y+uy*h)}Z`; // left of the way it runs, on a screen where y points down: (uy, -ux)
   out.push(round?`${A}A${h} ${h} 0 0 ${d>0?1:0} ${Z}`:`${A}L${n1(x+uy*h*1.35)} ${n1(y-ux*h*1.35)}L${Z}`)}}
 this._renderer._setPath(this,out.join('')||'M0 0')}});
let SG=null,pen=null;
function draw(g){g.clearLayers();if(state()!='ok'||!G.L)return;SG=SG||Signs();pen=pen||L.svg({padding:.3});
 const under=[],over=[];D.g=D.g||D.f.map(f=>curve(f.p.map(merc)).map(back));
 D.f.forEach((f,i)=>{const p=D.g[i],o={renderer:pen,interactive:false,lineJoin:'round',lineCap:'round',smoothFactor:.5},s=x=>over.push(new SG(p,{renderer:pen,front:f.k,...x})),c=COL[f.k],fill=(part,c)=>s({part,stroke:true,color:'#fff',weight:1,opacity:.9,fill:true,fillColor:c,fillOpacity:1});
  under.push(L.polyline(p,{...o,color:'#fff',weight:f.k=='TROF'?4:5.5,opacity:f.k=='TROF'?.55:.8}));
  over.push(L.polyline(p,{...o,color:c,weight:f.k=='TROF'?2:3,opacity:1,dashArray:f.k=='TROF'?'9 7':null,lineCap:f.k=='TROF'?'butt':'round'}));
  if(f.k=='STNRY'){s({part:'line',color:RED,weight:3,fill:false,lineCap:'butt'});fill('red',RED);fill('blue',BLUE)}else if(f.k!='TROF')fill('all',c)});
 [...under,...over].forEach(l=>g.addLayer(l));
 D.c.forEach(c=>L.marker(c.p,{interactive:false,keyboard:false,icon:L.divIcon({className:'rxhp',iconSize:null,html:`<span class="${c.k=='H'?'hi':'lo'}"><b>${c.k}</b><small>${mb(c.mb,1)}</small></span>`})}).addTo(g))}

// ---------- words ----------
const mb=(v,bare)=>{const h=typeof SET!='undefined'&&SET.pres=='hPa';return (h?String(v):(v*.02953).toFixed(2))+(bare?'':h?' hPa':' inHg')};
const hour=t=>{const n=new Date(),d=new Date(t);return (d.toDateString()==n.toDateString()?'':d.toLocaleDateString([], {weekday:'short'})+' ')+(G.tf?G.tf(t).replace(':00',''):d.toLocaleTimeString())};
// NOAA's forecast chart comes out at 10 and 22 UTC, for 12 and 24 UTC
const chartFor=(now=Date.now())=>{const d=new Date(now),h=d.getUTCHours();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),h>=22?24:h>=10?12:0)};
const late=()=>D&&Date.now()-D.t>LATE;
// short, for the note on the map
const note=()=>state()=='ok'?`Fronts at ${hour(D.t)}${late()?', late':''}`:st=='chart'?`Fronts forecast for ${hour(chartFor())}`:'Fronts: loading…';
const ln=(c,t,dash)=>`<span><i class="ln fr${dash?' dash':''}" style="${dash?`color:${c}`:`background:${c}`}"></i>${t}</span>`;
const legend=()=>ln(BLUE,'Cold front')+ln(RED,'Warm front')+ln(`repeating-linear-gradient(90deg,${BLUE} 0 6px,${RED} 6px 12px)`,'Stationary front')+ln(PURPLE,'Occluded front');
function key(bad){const s=state();
 if(s=='wait')return '<b>Fronts</b>: loading…';
 if(s=='chart')return `<span><b>Fronts</b>: the newest map did not load. ${bad?'NOAA\'s forecast chart did not load either.</span>':`This is NOAA's forecast chart instead. It shows where fronts were expected at about ${hour(chartFor())}, in the US.</span>${legend()}`}`;
 return `<span><b>Fronts</b> and pressure centers over North America at ${hour(D.t)}, as drawn by the Weather Prediction Center.${late()?' The next map is late, so they have moved since.':' A new map comes every 3 hours.'}</span>${legend()}${ln(BROWN,'Trough',1)}<span><b class="rxH">H</b>High pressure</span><span><b class="rxL">L</b>Low pressure</span><span>Tap one to read what it is.</span>`}
// what lies under a finger: a center within 26 px, or the closest line within 22
function at(map,ll){if(state()!='ok'||!D.g)return '';const p=map.latLngToContainerPoint(ll),px=q=>map.latLngToContainerPoint(q);
 let b=null;for(const c of D.c){const d=p.distanceTo(px(c.p));if(d<26&&(!b||d<b.d))b={d,k:c.k,mb:c.mb}}
 if(!b)D.f.forEach((f,i)=>{const g=D.g[i];for(let j=1,a=px(g[0]);j<g.length;j++){const e=px(g[j]),d=L.LineUtil.pointToSegmentDistance(p,a,e);if(d<22&&(!b||d<b.d))b={d,k:f.k};a=e}});
 return b?`<b>${NAME[b.k]}</b>${b.mb?' '+mb(b.mb):''} at ${hour(D.t)}<br>${SAYS[b.k]}`:''}
G.FRN={load,state,read,draw,note,key,at,chartFor,late,on:f=>subs.push(f),get:()=>D};
})(typeof window!='undefined'?window:globalThis);
