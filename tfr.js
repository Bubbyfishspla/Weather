// Temporary flight restrictions (TFRs) from the FAA: shapes for the Drone map and the Radar tab's Aviation layer, a check of one spot, and what to say about it.
// The list comes from api/tfr.js, which joins the FAA's shapes, notices and times. It is the same for everyone, and the check of a spot happens here on the device.
// Stadium events come from a second list, the FAA's own feed of games and races (SEAMS), because the notice about stadiums has no shapes or times.
// This is safety information, so three rules hold everywhere below:
//  - a missing answer is never shown as a clear one: old, failed or half-read data says that TFRs could not be checked
//  - a notice with no times, or with times this file can't read, counts as in effect and says to check the times
//  - it says what covers a spot and links to the notice; it never says that a flight is legal or illegal
(function(G){
'use strict';
const SRC=/\.vercel\.app$/.test(location.hostname)?'/api/tfr':'https://weather-dx.vercel.app/api/tfr',SITE='https://tfr.faa.gov/tfr3/?page=';
const STALE=30*6e4,AGAIN=5*6e4,DAY=864e5,RED='#d4002a';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let D=null,failed=false,tried=0,busy=null,sig='';const subs=[];

// ---------- the list ----------
const num=v=>typeof v=='number'&&isFinite(v),str=(v,n)=>typeof v=='string'?v.slice(0,n):'',ID=/^\d\/\d{4}$/;
const okRing=g=>Array.isArray(g)&&g.length>3&&g.length<5000&&g.every(p=>Array.isArray(p)&&num(p[0])&&num(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180);
const okTime=p=>Array.isArray(p)&&p.length==5&&p.slice(0,4).every(v=>v===null||num(v));
// Only what has the expected form gets in. Anything else is left out, and leaving something out marks the list as incomplete.
function clean(j){
 if(!j||j.v!==1||!num(j.at)||!j.ok||!Array.isArray(j.tfr)||!Array.isArray(j.no)||!j.tfr.length)throw new Error('not the TFR list');
 let whole=j.ok.shapes===true;const list=j.ok.list===true,bad=()=>{whole=false};
 const tfr=j.tfr.map(t=>{if(!t||!ID.test(t.id)||!Array.isArray(t.a))return bad();
  const a=t.a.map(x=>{if(!x||!okRing(x.g))return bad();const known=!x.x&&Array.isArray(x.t)&&x.t.every(okTime);
   const la=x.g.map(p=>p[0]),lo=x.g.map(p=>p[1]);return {g:x.g,t:known?x.t:[],x:known?0:1,lo:str(x.lo,40),hi:str(x.hi,40),b:[Math.min(...la),Math.min(...lo),Math.max(...la),Math.max(...lo)]}}).filter(Boolean);
  if(!a.length)return bad();return {id:t.id,type:str(t.type,40),name:str(t.name,90)||'Place not given',rule:t.rule=='all'||t.rule=='uas'?t.rule:'',x:t.x?1:0,a}}).filter(Boolean);
 const no=j.no.map(n=>n&&ID.test(n.id)?{id:n.id,name:str(n.name,90)||'Place not given',us:n.us?1:0,x:n.x?1:0,near:Array.isArray(n.near)?n.near.filter(p=>Array.isArray(p)&&p.every(num)&&p.length==3):[]}:bad()).filter(Boolean);
 return {at:j.at,whole,list,tfr,no}}

// ---------- stadium events ----------
// Drones are banned within 3 nautical miles of the big leagues' games and races, from an hour before to an hour after. The FAA's feed gives each one's circle, start and end,
// and moves the end while a game is running. Only events in the next two days are asked for, for the whole country, so the question says nothing about where anyone is.
// Each event becomes a notice like the others, so the map, the pin, the rating and the hour strip treat it the same way.
const SEA='https://services1.arcgis.com/n4Ot9Qz0t5espY4s/arcgis/rest/services/SEAMS_Production_View/FeatureServer/0/query',SEAP='https://www.faa.gov/uas/getting_started/where_can_i_fly/airspace_restrictions/sports_stadiums';
let S=null;
function events(j){
 if(!j||!Array.isArray(j.features)||j.error)throw new Error('not the stadium list');
 return j.features.map((f,i)=>{const p=f&&f.properties||{},g=f&&f.geometry,r=g&&g.type=='Polygon'&&Array.isArray(g.coordinates)&&Array.isArray(g.coordinates[0])?g.coordinates[0].map(q=>Array.isArray(q)?[q[1],q[0]]:null):null;
  if(!okRing(r))return null;
  const s=num(p.GAME_DATE)?p.GAME_DATE:null,e=num(p.END_DATE)&&(s==null||p.END_DATE>s&&p.END_DATE-s<2*DAY)?p.END_DATE:null,la=r.map(q=>q[0]),lo=r.map(q=>q[1]);
  return {id:'sea'+i,sea:1,type:'STADIUM',name:(str(p.EVENT_NAME,70)||'Large event')+(p.VENUE?' at '+str(p.VENUE,60):''),rule:'uas',x:0,a:[{g:r,t:s==null&&e==null?[]:[[s,e,null,null,0]],x:0,lo:'SFC',hi:'3,000 ft above ground',b:[Math.min(...la),Math.min(...lo),Math.max(...la),Math.max(...lo)]}]}}).filter(Boolean)}
async function askSea(sig){
 const z=ms=>"timestamp '"+new Date(ms).toISOString().slice(0,19).replace('T',' ')+"'",t=Date.now();
 const q=new URLSearchParams({where:`GAME_DATE < ${z(t+2*DAY)} AND (END_DATE > ${z(t)} OR END_DATE IS NULL)`,outFields:'EVENT_NAME,VENUE,GAME_DATE,END_DATE',returnGeometry:'true',outSR:'4326',geometryPrecision:'4',orderByFields:'GAME_DATE',f:'geojson'});
 try{const r=await fetch(SEA+'?'+q,{cache:'no-store',signal:sig});if(!r.ok)throw new Error(r.status);const j=await r.json(),ev=events(j);S={at:Date.now(),ev,part:ev.length<j.features.length||!!(j.exceededTransferLimit||j.properties&&j.properties.exceededTransferLimit)}}catch(e){}}
const seaOK=()=>!!S&&!S.part&&Date.now()-S.at<STALE;
// every notice with a shape: the FAA's list, and the stadium events. An event that was read stays until its end time even if the feed stops answering
const areas=()=>[...(D?D.tfr:[]),...(S?S.ev:[])];
async function ask(){
 const c=G.AbortController?new AbortController():null,t=setTimeout(()=>c&&c.abort(),15000),sea=askSea(c?c.signal:undefined);
 try{const r=await fetch(SRC,{cache:'no-store',signal:c?c.signal:undefined});if(!r.ok)throw new Error(r.status);const d=clean(await r.json());if(!D||d.at>=D.at)D=d;failed=false}
 catch(e){failed=true}finally{await sea;clearTimeout(t)}}
// asks again when the list is more than 5 minutes old, and at most once a minute unless someone presses Try again
function load(now){
 if(busy)return busy;const t=Date.now();
 if(!now&&(D&&!failed&&t-D.at<AGAIN||t-tried<6e4))return Promise.resolve();
 tried=t;busy=ask().finally(()=>{busy=null;tell(1)});if(now)tell(1);return busy}
// wait: not asked yet; none: it never loaded; old: too old to rely on; part: some of it is missing; ok
function state(){if(!D)return failed?'none':'wait';if(Math.abs(Date.now()-D.at)>STALE)return 'old';return D.whole&&D.list&&!D.no.some(n=>n.x&&!n.us)?'ok':'part'}

// ---------- times ----------
const zone=()=>{try{return W&&W.timezone||undefined}catch(e){return undefined}},clock=()=>{try{return H()}catch(e){return {}}};
const fmt=(ms,o)=>new Date(ms).toLocaleString([],{timeZone:zone(),...o});
const HM={hour:'numeric',minute:'2-digit'};
const at=ms=>fmt(ms,{month:'short',day:'numeric',...(fmt(ms,{year:'numeric'})==fmt(Date.now(),{year:'numeric'})?{}:{year:'numeric'}),...HM,...clock()});
const atz=ms=>fmt(ms,{month:'short',day:'numeric',...(fmt(ms,{year:'numeric'})==fmt(Date.now(),{year:'numeric'})?{}:{year:'numeric'}),...HM,timeZoneName:'short',...clock()});
const tod=(m,z)=>fmt(Math.floor(Date.now()/DAY)*DAY+m*6e4,{...HM,...(z?{timeZoneName:'short'}:{}),...clock()});
const inDay=(m,a,b)=>a==b||(a<b?m>=a&&m<b:m>=a||m<b);
// one area at one moment. k: now, check (count it as in effect), daily (outside its daily hours), later, over. n is when it starts next.
const RANK=['now','check','daily','later','over'];
function when(x,t){
 if(x.x)return {k:'check',txt:'Its times did not load, so check them in the notice.'};
 if(!x.t.length)return {k:'now',txt:'No start or end time is given, so count it as in effect and check the notice.'};
 const all=x.t.map(([s,e,a,b,odd])=>{
  const dly=a!=null&&b!=null,hrs=dly?`daily from ${tod(a)} to ${tod(b,1)}`:'',m=Math.floor(t/6e4)%1440;
  if(e!=null&&t>=e)return {k:'over',txt:''};
  if(s==null&&e==null)return {k:odd||dly?'check':'now',txt:dly&&!odd?`In effect ${hrs}, with no first or last day given.`:'No start or end time is given, so count it as in effect and check the notice.'};
  if(odd)return {k:'check',txt:'Its hours are not in a form this app can read, so check them in the notice.'};
  if(s!=null&&t<s)return {k:'later',n:s,txt:`Starts ${atz(s)}${dly?', then '+hrs:''}${e!=null?(dly?', through ':' and ends ')+at(e):', with no end time given'}.`};
  if(dly&&!inDay(m,a,b))return {k:'daily',n:t+((a-m+1440)%1440)*6e4,txt:`In effect ${hrs}${e!=null?', through '+at(e):''}. It is outside those hours now.`};
  if(dly)return {k:'now',txt:`In effect ${hrs}${e!=null?', through '+at(e):''}.`};
  return {k:'now',txt:e!=null?`In effect until ${atz(e)}.`:`In effect since ${at(s)}, with no end time given.`}});
 return all.sort((p,q)=>RANK.indexOf(p.k)-RANK.indexOf(q.k)||(p.n||0)-(q.n||0))[0]}

// ---------- heights and seriousness ----------
// 0: starts at the ground or low enough for a drone; 1: starts at a height above sea level, which only means something next to the ground's own height; 2: starts well above drone heights
function floor(x){const m=x.lo.match(/^([\d,]+) ft above ground$/);if(!x.lo||x.lo=='SFC')return 0;if(m)return +m[1].replace(/,/g,'')<=400?0:2;return /sea level$/.test(x.lo)?1:/^FL/.test(x.lo)?2:0}
const span=x=>x.x||!x.lo&&!x.hi?'Its heights did not load.':`From ${x.lo=='SFC'?'the ground':x.lo||'a height that is not given'} to ${x.hi||'a height that is not given'}.${floor(x)==1?' Compare that with the height of the ground here.':''}`;
const RULE={all:'The notice says that aircraft flights are prohibited, and drones are aircraft. Read it for exceptions.',uas:'The notice says that drone flights are prohibited. Read it for exceptions.','':'Read the notice to see whether it applies to drones.',sea:'Drones are banned within 3 nautical miles of the stadium. The end can move with the game.'};
// 2: in effect from the ground, and the notice bans flights or could not be read; 1: caution; 0: good to know
function grade(t,x,w,t0){const f=floor(x);if(w.k=='over'||f==2)return 0;
 if(w.k=='now'||w.k=='check')return f==0&&(t.rule||t.x||x.x)?2:1;
 return w.k=='daily'||w.n-t0<DAY?1:0}

// ---------- where ----------
const wrap=v=>((v+180)%360+360)%360-180;
function inside(x,lat,lng){const b=x.b,g=x.g;if(lat<b[0]||lat>b[2]||lng<b[1]||lng>b[3])return false;let c=false;
 for(let i=0,j=g.length-1;i<g.length;j=i++){const [yi,xi]=g[i],[yj,xj]=g[j];if(yi>lat!=yj>lat&&lng<(xj-xi)*(lat-yi)/(yj-yi)+xi)c=!c}return c}
// nautical miles and direction from a spot to the closest point of a shape's edge
function gap(x,lat,lng){const k=Math.cos(lat*Math.PI/180);let best=[1e9,0,0];
 for(let i=0,g=x.g,j=g.length-1;i<g.length;j=i++){const ax=wrap(g[j][1]-lng)*k*60,ay=(g[j][0]-lat)*60,bx=wrap(g[i][1]-lng)*k*60,by=(g[i][0]-lat)*60,dx=bx-ax,dy=by-ay,q=dx*dx+dy*dy,u=q?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)):0,px=ax+u*dx,py=ay+u*dy,d=Math.hypot(px,py);if(d<best[0])best=[d,px,py]}
 return {d:best[0],dir:['N','NE','E','SE','S','SW','W','NW'][Math.round((Math.atan2(best[1],best[2])*180/Math.PI+360)%360/45)%8]}}
const US=[[24,-125.5,49.6,-66.5],[51,-180,72,-129.5],[51,172,54,180],[18,-179,29,-154],[17.4,-68.2,19,-64.3],[13,144,20.8,146.5],[-15,-171.5,-10.5,-167.8]];
const inUS=(lat,lng)=>US.some(b=>lat>=b[0]&&lat<=b[2]&&lng>=b[1]&&lng<=b[3]);
// Every notice that covers a spot at a moment, the most serious first. One notice can hold several areas and times, so its lines are put together.
function cover(p,t,want){const lat=p.lat,lng=wrap(p.lng);
 return areas().map(n=>{const a=n.a.filter(x=>want?want(x):inside(x,lat,lng)).map(x=>({x,w:when(x,t)})).filter(o=>o.w.k!='over').map(o=>({...o,s:grade(n,o.x,o.w,t)})).sort((o,q)=>q.s-o.s||RANK.indexOf(o.w.k)-RANK.indexOf(q.w.k)||(o.w.n||0)-(q.w.n||0));
  return a.length?{n,a,s:a[0].s,k:a[0].w.k,next:a[0].w.n}:null}).filter(Boolean).sort((o,q)=>q.s-o.s||RANK.indexOf(o.k)-RANK.indexOf(q.k))}

// ---------- words ----------
const KIND={STADIUM:'Stadium event',VIP:'VIP movement',SECURITY:'Security',HAZARDS:'Hazard','SPACE OPERATIONS':'Space operations','AIR SHOWS/SPORTS':'Air show or sport',SPECIAL:'Special'};
const kind=t=>KIND[t.type]||(t.type?t.type[0]+t.type.slice(1).toLowerCase():'TFR');
const HEAD={now:'TFR in effect now',check:'TFR here, check its times',daily:'TFR with daily hours',later:'TFR starts later'};
const href=id=>SITE+'detail_'+id.replace('/','_'),link=(id,w)=>`<a href="${esc(href(id))}" target="_blank" rel="noopener">${w||'Read notice '+esc(id)}</a>`;
const nlink=(n,w)=>n.sea?`<a href="${SEAP}" target="_blank" rel="noopener">Read the FAA’s stadium rule</a>`:link(n.id,w);
const lines=c=>{const l=[...new Set(c.a.map(o=>o.w.txt+' '+span(o.x)))].map(esc);return l.length>3?[...l.slice(0,3),`The notice has ${l.length-3} more here.`]:l};
const rule=n=>n.sea?RULE.sea:n.x?'The notice did not load here, so read it on the FAA site.':RULE[n.rule];
const card=c=>`<b>${HEAD[c.k]}</b><span>${esc(kind(c.n))}, ${esc(c.n.name)}</span>${lines(c).map(l=>`<small>${l}</small>`).join('')}<small>${rule(c.n)}</small>${nlink(c.n,'Read notice '+esc(c.n.id)+' on tfr.faa.gov')}`;
// what a tap on the map shows: every TFR at that spot, and any that is drawn as a dot because it is small at this zoom
function popup(ll,map){const t=Date.now(),pt=map&&map.latLngToContainerPoint(ll),hit=cover(ll,t),dots=map?cover(ll,t,x=>tiny(x,map)&&map.latLngToContainerPoint(mid(x)).distanceTo(pt)<18):[];
 const all=[...hit,...dots.filter(o=>!hit.some(q=>q.n===o.n))];if(!all.length)return '';
 return `<div class="tfp">${all.slice(0,6).map(c=>`<div>${card(c)}</div>`).join('')}${all.length>6?`<div><small>${all.length-6} more here. See ${FAAL}.</small></div>`:''}${state()=='ok'?'':`<div><small>This list is ${state()=='old'?'from '+esc(atz(D.at))+' and may be out of date':'not complete'}. Confirm at ${FAAL}.</small></div>`}</div>`}

// ---------- the check of one spot ----------
// near: notices without a shape whose text gives a point close by
const close=p=>D?D.no.filter(n=>n.near.some(q=>{const k=Math.cos(p.lat*Math.PI/180),d=Math.hypot(wrap(q[1]-p.lng)*k*60,(q[0]-p.lat)*60);return d<=Math.max(q[2],0)+(q[2]>=8?0:5)})):[];
function closest(p,t,hit){let b=null;for(const n of areas())for(const x of n.a){if(floor(x)==2||hit.some(h=>h.n===n))continue;const w=when(x,t);if(w.k=='over')continue;const g=gap(x,p.lat,p.lng);if(!b||g.d<b.d)b={...g,n,x,w}}return b}
function look(p,t=Date.now()){const q={lat:p.lat,lng:wrap(p.lng)},st=state();const hit=cover(q,t);return {st,us:inUS(q.lat,q.lng),hit,near:close(q),next:closest(q,t,hit)}}
const adv=(s,b,small,more)=>`<div class="adv" role="listitem"><i class="dot s${s||'i'}" role="img" aria-label="${['Information','Caution','Restricted'][s]}"></i><div><b>${b}</b>${small.map(x=>`<small>${x}</small>`).join('')}${more||''}</div></div>`;
const FAAL='<a href="https://tfr.faa.gov" target="_blank" rel="noopener">tfr.faa.gov</a>';
const again=()=>busy?'<small>Checking again…</small>':'<button type="button" class="reset" data-do="tfragain">Check TFRs again</button>';
function html(p){
 const r=look(p);let o='';
 const hits=()=>r.hit.map(c=>adv(c.s,`${HEAD[c.k]}: ${esc(kind(c.n))}, ${esc(c.n.name)}`,[...lines(c),rule(c.n)],nlink(c.n))).join('');
 if(r.st=='wait')return adv(1,'Checking TFRs…',[`Until this finishes, look at ${FAAL}.`]);
 if(!r.us&&!r.hit.length)return adv(0,'TFR data covers the US only',['Outside the US, check with the local aviation authority.']);
 if(r.st=='none')return adv(1,'TFRs could not be checked',[`The FAA’s list did not load, so there may be a TFR here. Any red areas on the map are the FAA’s own pictures, which can’t be checked for the pin. Look at ${FAAL} before you fly.`],again())+hits();
 if(r.st=='old')o+=adv(1,'TFRs could not be checked just now',[`The last list is from ${esc(atz(D.at))}, so newer TFRs are missing. Look at ${FAAL} before you fly.`],again());
 if(r.st=='part')o+=adv(1,'TFRs were only partly checked',[`Some of the FAA’s list did not load, so there may be a TFR here that is not shown. Look at ${FAAL} before you fly.`],again());
 o+=hits();
 const e=r.next;if(e&&e.d<=3)o+=adv(e.d<.55&&(e.w.k!='later'||e.w.n-Date.now()<DAY)?1:0,`TFR ${e.d<.1?'edge right here':e.d.toFixed(1)+' nm '+e.dir}: ${esc(kind(e.n))}, ${esc(e.n.name)}`,[esc(e.w.txt+' '+span(e.x))],nlink(e.n));
 o+=r.near.map(n=>adv(1,'A notice about this area has no shape: '+esc(n.name),['It is not on the map, so this app can’t tell whether it covers the pin.'],link(n.id))).join('');
 if(r.st=='ok'&&!r.hit.length)o+=adv(0,'No TFR on the map covers this pin',[`FAA list from ${esc(atz(D.at))}.${e&&e.d>3?` The closest is ${Math.round(e.d)} nm ${e.dir}: ${esc(e.n.name)}.`:''} Confirm at ${FAAL}.`]);
 else if(r.st=='ok')o+=adv(0,'TFR list from '+esc(atz(D.at)),[`Confirm at ${FAAL}.`]);
 if(r.us&&!seaOK())o+=adv(0,'Stadium events could not be checked',[`Within 3 nautical miles of a large stadium, look for a game or race first. <a href="${SEAP}" target="_blank" rel="noopener">Read the FAA’s stadium rule</a>`]);
 return o}
// the notices that can't be drawn, by name, so nobody takes the map for the whole list
function others(){if(!D||!D.no.length)return '';const n=[...D.no].sort((a,b)=>a.us-b.us);
 return `<details class="nosh"><summary>${n.length} FAA notice${n.length>1?'s have':' has'} no shape, so the map can’t show ${n.length>1?'them':'it'}</summary><p class="mut">This includes rules that apply nationwide. The one for stadiums is on the map too, as a circle around each game or race in the next two days.</p><ul>${n.map(x=>`<li>${link(x.id,esc(x.name)+', <span class="sr">notice </span>'+esc(x.id))}</li>`).join('')}</ul></details>`}
// for the drone rating: how serious, and one sentence. Unchecked TFRs hold the rating at caution.
function rate(p){const r=look(p);
 if(!r.us&&!r.hit.length)return {st:0,why:''};
 if(r.st=='wait')return {st:1,why:'Checking TFRs',wait:1};
 const c=r.hit[0],miss=r.st!='ok'?'TFRs could not be fully checked, so look at tfr.faa.gov first':'';
 if(c&&c.n.sea&&(c.k!='later'||c.s)){const e=c.a[0].x.t.length?c.a[0].x.t[0][1]:null,on=c.k!='later';
  return {st:on?2:1,why:(on?`Drones are banned here${e?' until '+atz(e):''} for `:`Drones are banned here from ${atz(c.next)} for `)+c.n.name+(on||!miss?'':'. '+miss),...(on?{}:{miss:!!miss})}}
 if(c&&c.s==2)return {st:2,why:(c.k=='check'?'A TFR covers your pin and may be in effect':'A TFR is in effect at your pin')+'. Read its notice before you fly'};
 if(c&&c.s==1)return {st:1,why:(c.k=='later'?`A TFR starts at your pin ${atz(c.next)}`:c.k=='daily'?'A TFR at your pin has daily hours':'A TFR covers your pin. Read its notice to see whether it applies to you')+(miss?'. '+miss:''),miss:!!miss};
 if(miss)return {st:1,why:miss,miss:true};
 if(r.near.length)return {st:1,why:`An FAA notice about ${r.near[0].name} has no shape to check. Read it before you fly`};
 if(r.next&&r.next.d<.55&&(r.next.w.k=='now'||r.next.w.k=='check'))return {st:1,why:'A TFR starts just outside your pin'};
 return {st:0,why:''}}
// the worst that covers a spot at any time in an hour, for the hour-by-hour strip
const hour=(p,a)=>Math.max(0,...[0,15,30,45,59].map(m=>cover(p,a+m*6e4)[0]).filter(c=>c&&(c.k=='now'||c.k=='check')).map(c=>c.s));

// ---------- drawing ----------
const mid=x=>L.latLng((x.b[0]+x.b[2])/2,(x.b[1]+x.b[3])/2);
const tiny=(x,m)=>{const a=m.latLngToContainerPoint([x.b[2],x.b[1]]),b=m.latLngToContainerPoint([x.b[0],x.b[3]]);return Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))<20};
// A layer for one map. Stripes, a thick red line and a white edge keep it readable over every base map and in the one-color night look, where red alone would vanish.
// Solid line: in effect, or no times to go by. Dashed: starts later or outside its daily hours. Thin with no stripes: starts well above drone heights.
// If the list can't be relied on, the FAA's own pictures of the shapes are drawn as well, tinted red.
function layer(wx){
 const g=L.layerGroup();let map=null,pic=null,pen=null;
 const draw=()=>{if(!map)return;g.eachLayer(l=>{if(l!==pic)g.removeLayer(l)});const st=state(),t=Date.now(),need=st=='none'||st=='old'||st=='part';
  if(need&&!pic){pic=L.tileLayer.wms('https://tfr.faa.gov/geoserver/TFR/wms',(wx||(o=>o))({layers:'TFR:V_TFR_LOC',format:'image/png',transparent:true,className:'tfrpic',zIndex:7},400));g.addLayer(pic)}
  if(!need&&pic){g.removeLayer(pic);pic=null}
  const seen=[];
  for(const n of areas())for(const x of n.a){const w=when(x,t);if(w.k=='over')continue;const key=n.id+x.b.join(),o=seen.find(s=>s.key==key&&s.x.g.length==x.g.length),r={key,x,w,on:w.k=='now'||w.k=='check'};if(!o)seen.push(r);else if(RANK.indexOf(w.k)<RANK.indexOf(o.w.k))Object.assign(o,r)}
  seen.sort((a,b)=>a.on-b.on);
  for(const {x,on} of seen){const hi=floor(x)==2,o={renderer:pen,pane:'tfr',interactive:false,lineJoin:'round'};
   if(tiny(x,map)){L.circleMarker(mid(x),{...o,radius:8,color:'#fff',weight:2.5,fillColor:RED,fillOpacity:on&&!hi?1:.45}).addTo(g);continue}
   L.polygon(x.g,{...o,color:'#fff',weight:hi?4:7,opacity:.9,fill:false}).addTo(g);
   L.polygon(x.g,{...o,color:RED,weight:hi?1.8:3.2,dashArray:on?null:'9 7',fill:!hi,fillColor:on?'url(#tfrOn)':'url(#tfrSoon)',fillOpacity:1}).addTo(g)}};
 g.on('add',()=>{map=g._map;if(!map.getPane('tfr')){const p=map.createPane('tfr');p.style.zIndex=450;p.style.pointerEvents='none'}pen=L.svg({pane:'tfr',padding:.3});map.on('zoomend',draw);draw();load()});
 g.on('remove',()=>{if(map){map.off('zoomend',draw);if(pen)map.removeLayer(pen);map=null}});
 g.getAttribution=()=>'TFRs and stadium events: FAA';subs.push(draw);return g}
const KEY=[['on','TFR in effect'],['soon','TFR later or in daily hours'],['hi','TFR well above drone heights']].map(([k,t])=>`<span><i class="tfk ${k}"></i>${t}</span>`).join('');

// ---------- keeping up ----------
const on=f=>subs.push(f);
const mark=()=>state()+seaOK()+(S?S.at:'')+(D?D.at:'')+(D||S?areas().map(n=>n.a.map(x=>when(x,Date.now()).k[0]).join('')).join():'');
function tell(all){const s=mark();if(!all&&s==sig)return;sig=s;for(const f of subs)try{f()}catch(e){console.error(e)}}
// once a minute: ask again when it is due and someone is looking, and redraw when a TFR has just started or ended
const seen=()=>{const e=id=>{const x=document.getElementById(id);return x&&x.classList.contains('on')};return !document.hidden&&(e('drone')||e('radar')&&G.RX&&RX.OV&&RX.OV.avi)};
setInterval(()=>{if(!seen())return;load();tell()},6e4);
document.addEventListener('visibilitychange',()=>{if(seen()){load();tell()}});
addEventListener('online',()=>{if(seen())load(1)});
G.TFR={load,state,look,html,others,rate,hour,popup,layer,on,key:()=>KEY,at:()=>D?D.at:0,_:{clean,when,inside,gap,grade,floor,set:d=>{D=d&&clean(d);failed=!d},cover,events,sea:j=>{S=j&&{at:Date.now(),ev:events(j)}}}};
})(window);
