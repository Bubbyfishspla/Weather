// Calendar files for the planner on the Activities tab: reads an .ics file (or the .zip that Google Calendar exports) on the device and
// returns the events of the next few months. Nothing is uploaded. Repeating events are worked out here, with limits on size, count and
// years, so a broken or hostile file can only ever give a short list of plain text titles, times and places.
(function(G){
'use strict';
const MAXB=10*1048576,MAXEV=5000,MAXOUT=400,DAY=864e5;
const pad=n=>String(n).padStart(2,'0'),ymd=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d);
// plain text on one line: no control characters, and none that turn the reading direction around
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/ {2,}/g,' ').trim().slice(0,n);
const txt=(s,n)=>clean(String(s||'').replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1'),n);

// ---------- time zones ----------
// Outlook writes Windows zone names; these are the common ones. Any other name that the browser doesn't know is read as the device's own time.
const WIN={'eastern standard time':'America/New_York','central standard time':'America/Chicago','mountain standard time':'America/Denver','us mountain standard time':'America/Phoenix','pacific standard time':'America/Los_Angeles','alaskan standard time':'America/Anchorage','hawaiian standard time':'Pacific/Honolulu','atlantic standard time':'America/Halifax','gmt standard time':'Europe/London','w. europe standard time':'Europe/Berlin','central europe standard time':'Europe/Budapest','central european standard time':'Europe/Warsaw','romance standard time':'Europe/Paris','india standard time':'Asia/Kolkata','china standard time':'Asia/Shanghai','tokyo standard time':'Asia/Tokyo','aus eastern standard time':'Australia/Sydney','utc':'UTC'};
const DTF={};
function zone(n){if(!n)return null;n=String(n).replace(/^"|"$/g,'');const k=WIN[n.toLowerCase()]||n;
 if(k in DTF)return DTF[k]?k:null;
 try{DTF[k]=new Intl.DateTimeFormat('en-US',{timeZone:k,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'})}catch(e){DTF[k]=null}
 return DTF[k]?k:null}
function wall(ms,z){const p={};for(const x of DTF[z].formatToParts(ms))p[x.type]=+x.value;return p}
function offset(z,ms){const p=wall(ms,z);return Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second)-Math.floor(ms/1e3)*1e3}
// a wall clock time in a zone (or the device's own time when there is no zone) as an instant
function at(y,m,d,h,i,z){if(z=='UTC')return Date.UTC(y,m-1,d,h,i);if(!z)return +new Date(y,m-1,d,h,i);
 const g=Date.UTC(y,m-1,d,h,i),a=g-offset(z,g),b=g-offset(z,a);return b}
// an instant as a date and minutes past midnight in a zone
function local(ms,tz){const z=zone(tz);if(!z){const t=new Date(ms);return {d:ymd(t.getFullYear(),t.getMonth()+1,t.getDate()),m:t.getHours()*60+t.getMinutes()}}
 const p=wall(ms,z);return {d:ymd(p.year,p.month,p.day),m:(p.hour%24)*60+p.minute}}

// ---------- lines ----------
// "NAME;PARAM=x;PARAM="y:z":value", split by hand so an odd line can't make a pattern run long
function prop(l){let q=false,i=0;for(;i<l.length;i++){const c=l[i];if(c=='"')q=!q;else if(c==':'&&!q)break}
 if(i>=l.length)return null;const head=l.slice(0,i),parts=[];let s=0;q=false;
 for(let k=0;k<=head.length;k++){const c=head[k];if(c=='"')q=!q;if(k==head.length||c==';'&&!q){parts.push(head.slice(s,k));s=k+1}}
 const P={};parts.slice(1).forEach(p=>{const e=p.indexOf('=');if(e>0)P[p.slice(0,e).toUpperCase()]=p.slice(e+1)});
 return {n:parts[0].toUpperCase(),P,v:l.slice(i+1)}}
function when(p){const m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(p.v.trim());if(!m)return null;
 const [,y,mo,d,h,i,,z]=m;if(+mo<1||+mo>12||+d<1||+d>31||+(h||0)>23||+(i||0)>59)return null;
 return {y:+y,m:+mo,d:+d,all:h==null,h:+(h||0),i:+(i||0),z:z?'UTC':zone(p.P.TZID)}}
const ms=w=>at(w.y,w.m,w.d,w.h,w.i,w.z);
function dur(v){const m=/^([+-])?P(?:(\d{1,4})W)?(?:(\d{1,4})D)?(?:T(?:(\d{1,4})H)?(?:(\d{1,4})M)?(?:(\d{1,5})S)?)?$/.exec(v.trim());
 return m&&m[1]!='-'?((+m[2]||0)*7*86400+(+m[3]||0)*86400+(+m[4]||0)*3600+(+m[5]||0)*60+(+m[6]||0))*1e3:0}

// ---------- repeats ----------
const WD={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};
function rule(v){const r={};v.split(';').forEach(x=>{const [k,w]=x.split('=');if(k&&w)r[k.toUpperCase()]=w.toUpperCase()});
 if(!/^(DAILY|WEEKLY|MONTHLY|YEARLY)$/.test(r.FREQ||''))return null;
 const list=(s,f)=>s?s.split(',').slice(0,40).map(f).filter(x=>x!=null):null;
 let until=null;if(r.UNTIL){const u=/^(\d{4})(\d\d)(\d\d)/.exec(r.UNTIL);if(u)until=Date.UTC(+u[1],+u[2]-1,+u[3])/DAY}
 return {f:r.FREQ,n:Math.max(1,Math.min(1000,parseInt(r.INTERVAL)||1)),count:r.COUNT?Math.max(1,Math.min(5000,parseInt(r.COUNT)||1)):0,until,
  wkst:WD[r.WKST]??1,by:list(r.BYDAY,x=>{const m=/^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x);return m?[+(m[1]||0),WD[m[2]]]:null}),
  md:list(r.BYMONTHDAY,x=>parseInt(x)||null),mo:list(r.BYMONTH,x=>parseInt(x)||null)}}
// does the rule land on this day? s and n are day numbers since 1970, s is the first day of the series
function lands(r,s,n){const a=new Date(s*DAY),b=new Date(n*DAY),wd=b.getUTCDay(),dom=b.getUTCDate(),mon=b.getUTCMonth(),dim=new Date(Date.UTC(b.getUTCFullYear(),mon+1,0)).getUTCDate();
 if(r.mo&&!r.mo.includes(mon+1))return false;
 const nth=()=>r.by.some(([k,w])=>w==wd&&(!k||(k>0?Math.ceil(dom/7)==k:Math.ceil((dim-dom+1)/7)==-k))),inMd=()=>r.md.some(x=>x>0?x==dom:dim+x+1==dom);
 if(r.f=='DAILY')return (n-s)%r.n==0&&(!r.by||r.by.some(x=>x[1]==wd));
 if(r.f=='WEEKLY'){const wk=x=>Math.floor((x-((new Date(x*DAY).getUTCDay()-r.wkst+7)%7))/7);if((wk(n)-wk(s))%r.n)return false;return r.by?r.by.some(x=>x[1]==wd):wd==a.getUTCDay()}
 if(r.f=='MONTHLY'){const k=(b.getUTCFullYear()-a.getUTCFullYear())*12+mon-a.getUTCMonth();if(k%r.n)return false;return r.md?inMd():r.by?nth():dom==a.getUTCDate()}
 const k=b.getUTCFullYear()-a.getUTCFullYear();if(k%r.n)return false;
 if(!r.mo&&mon!=a.getUTCMonth())return false;return r.md?inMd():r.by?nth():dom==a.getUTCDate()}

// ---------- the file ----------
// from and to are instants. Each event comes back as {id, t: title, loc, at: {lat, lon} if the file has it, all, s, e}: s and e are instants, or 'YYYY-MM-DD' for all-day events (e is the last day).
function parse(text,from,to){
 if(text.length>MAXB)throw new Error('big');
 const L=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n');
 if(!L.some(l=>/^BEGIN:VCALENDAR/i.test(l)))throw new Error('format');
 const evs=[];let e=null,skip=0,name='';
 for(const l of L){if(!l)continue;
  if(/^BEGIN:/i.test(l)){const k=l.slice(6).trim().toUpperCase();if(k=='VEVENT'&&!skip&&!e)e={ex:[]};else if(e)skip++;continue}
  if(/^END:/i.test(l)){const k=l.slice(4).trim().toUpperCase();if(skip)skip--;else if(k=='VEVENT'&&e){if(e.s&&evs.length<MAXEV)evs.push(e);e=null}continue}
  if(!e){if(/^X-WR-CALNAME/i.test(l)){const p=prop(l);if(p)name=txt(p.v,60)}continue}
  if(skip)continue;const p=prop(l);if(!p)continue;
  if(p.n=='DTSTART')e.s=when(p);else if(p.n=='DTEND')e.e=when(p);else if(p.n=='DURATION')e.dur=dur(p.v);
  else if(p.n=='SUMMARY')e.t=txt(p.v,120);else if(p.n=='LOCATION')e.loc=txt(String(p.v).replace(/(\\n)+/gi,', '),200);
  // some calendars add the exact spot, so it never has to be looked up
  else if(p.n=='GEO'||p.n=='X-APPLE-STRUCTURED-LOCATION'){const g=/(-?\d{1,3}(?:\.\d+)?)[;,](-?\d{1,3}(?:\.\d+)?)\s*$/.exec(p.v.replace(/\?.*$/,''));if(g&&(+g[1]||+g[2])&&Math.abs(g[1])<=90&&Math.abs(g[2])<=180)e.at={lat:+(+g[1]).toFixed(3),lon:+(+g[2]).toFixed(3)}}else if(p.n=='UID')e.uid=String(p.v).slice(0,200);
  else if(p.n=='RRULE')e.r=rule(p.v);else if(p.n=='STATUS')e.off=/CANCELLED/i.test(p.v);else if(p.n=='RECURRENCE-ID')e.rid=when(p);
  else if(p.n=='EXDATE')p.v.split(',').slice(0,500).forEach(v=>{const w=when({v,P:p.P});if(w)e.ex.push(w)})}
 // a changed copy of one date in a series replaces that date
 const moved=new Set(evs.filter(x=>x.rid).map(x=>x.uid+'|'+ymd(x.rid.y,x.rid.m,x.rid.d)));
 let budget=1.5e6;// day steps shared by every series in the file
 const out=[],fromD=Math.floor(from/DAY)-1,toD=Math.ceil(to/DAY)+1;
 const add=(x,w,i)=>{if(out.length>=MAXOUT*3)return;
  const len=x.e?(x.s.all?(Date.UTC(x.e.y,x.e.m-1,x.e.d)-Date.UTC(x.s.y,x.s.m-1,x.s.d)):ms(x.e)-ms(x.s)):x.dur||(x.s.all?DAY:36e5),L2=Math.max(0,Math.min(len,60*DAY));
  const id=(x.uid||'e')+'#'+ymd(w.y,w.m,w.d);
  if(x.s.all){const a=Date.UTC(w.y,w.m-1,w.d),b=a+Math.max(0,L2-DAY);if(b<from-DAY||a>to)return;const u=n=>new Date(n).toISOString().slice(0,10);out.push({id,t:x.t||'Busy',loc:x.loc||'',...(x.at?{at:x.at}:{}),all:1,s:u(a),e:u(b)})}
  else{const a=ms({...x.s,y:w.y,m:w.m,d:w.d}),b=a+L2;if(b<from||a>to)return;out.push({id,t:x.t||'Busy',loc:x.loc||'',...(x.at?{at:x.at}:{}),all:0,s:a,e:b})}};
 for(const x of evs){if(x.off)continue;
  if(!x.r||x.rid){add(x,x.s);continue}
  const s=Date.UTC(x.s.y,x.s.m-1,x.s.d)/DAY,ex=new Set(x.ex.map(w=>ymd(w.y,w.m,w.d))),end=Math.min(toD,x.r.until??1e9,s+366*40);let c=0;
  // a series with a count has to be counted from its first day; any other can start at today
  for(let n=x.r.count?s:Math.max(s,fromD-31);n<=end&&budget-->0;n++){if(!lands(x.r,s,n)&&n!=s)continue;c++;if(x.r.count&&c>x.r.count)break;
   const w=new Date(n*DAY),o={y:w.getUTCFullYear(),m:w.getUTCMonth()+1,d:w.getUTCDate()},k=ymd(o.y,o.m,o.d);
   if(n<fromD-31||ex.has(k)||moved.has(x.uid+'|'+k))continue;add(x,o)}}
 const key=x=>x.all?Date.parse(x.s+'T00:00'):x.s;
 return {name,events:out.sort((a,b)=>key(a)-key(b)).slice(0,MAXOUT)}}

// ---------- the .zip that Google Calendar exports: every .ics inside, unpacked with the browser's own tools and a size limit ----------
async function unzip(buf){const v=new DataView(buf),n=buf.byteLength,out=[];let p=-1;
 for(let i=n-22;i>=Math.max(0,n-65557);i--)if(v.getUint32(i,true)==0x06054b50){p=i;break}
 if(p<0)throw new Error('format');
 let c=v.getUint32(p+16,true),left=MAXB;const cnt=Math.min(50,v.getUint16(p+10,true));
 for(let k=0;k<cnt&&c+46<=n&&v.getUint32(c,true)==0x02014b50;k++){
  const how=v.getUint16(c+10,true),size=v.getUint32(c+20,true),nl=v.getUint16(c+28,true),xl=v.getUint16(c+30,true),cl=v.getUint16(c+32,true),lo=v.getUint32(c+42,true),nm=new TextDecoder().decode(new Uint8Array(buf,c+46,Math.min(nl,n-c-46)));
  c+=46+nl+xl+cl;if(!/\.ics$/i.test(nm)||lo+30>n||(how!=0&&how!=8))continue;
  const st=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);if(st+size>n)continue;
  let s=new Blob([new Uint8Array(buf,st,size)]).stream();if(how==8)s=s.pipeThrough(new DecompressionStream('deflate-raw'));
  const rd=s.getReader(),td=new TextDecoder();let t='';
  for(;;){const {done,value}=await rd.read();if(done)break;left-=value.length;if(left<0){rd.cancel();throw new Error('big')}t+=td.decode(value,{stream:true})}
  out.push(t+td.decode())}
 if(!out.length)throw new Error('format');return out}

// a picked file to events
async function read(file,from,to){if(file.size>MAXB)throw new Error('big');
 const buf=await file.arrayBuffer(),b=new Uint8Array(buf,0,Math.min(4,buf.byteLength)),zip=b[0]==0x50&&b[1]==0x4b;
 const texts=zip?await unzip(buf):[new TextDecoder().decode(buf)],all=texts.map(t=>parse(t,from,to)),key=x=>x.all?Date.parse(x.s+'T00:00'):x.s;
 return {name:all.map(a=>a.name).filter(Boolean).slice(0,3).join(', ')||txt(file.name.replace(/\.(ics|zip|ical)+$/gi,''),60)||'Calendar file',events:all.flatMap(a=>a.events).sort((a,b)=>key(a)-key(b)).slice(0,MAXOUT)}}

G.ICS={parse,unzip,read,local,at,zone,clean};
})(typeof window!='undefined'?window:globalThis);
