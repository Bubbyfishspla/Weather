// Extra map layers for the Radar tab: satellite clouds, wind, air quality and the hurricane center.
// Every source is free and needs no key:
//  - clouds: NOAA's global satellite mosaic (GMGSI), served as map tiles by the same LibreWXR server as the radar
//  - wind and air quality: Open-Meteo, for a net of points across the visible map. radar.js uses the same net for temperatures, rain and snow
//  - hurricanes: the National Hurricane Center's GIS service on mapservices.weather.noaa.gov
// The page (index.html) owns the buttons and the map; this file fetches, draws and explains.
(function(G){
'use strict';
const RAD=Math.PI/180,MI=3958.8,r0=Math.round;
const D16=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'],cmp=d=>D16[r0(((d%360)+360)%360/22.5)%16];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const miles=(a,b,c,d)=>{const x=Math.sin((c-a)*RAD/2)**2+Math.cos(a*RAD)*Math.cos(c*RAD)*Math.sin((d-b)*RAD/2)**2;return 2*MI*Math.asin(Math.min(1,Math.sqrt(x)))};
const bearing=(a,b,c,d)=>{const y=Math.sin((d-b)*RAD)*Math.cos(c*RAD),x=Math.cos(a*RAD)*Math.sin(c*RAD)-Math.sin(a*RAD)*Math.cos(c*RAD)*Math.cos((d-b)*RAD);return (Math.atan2(y,x)/RAD+360)%360};
const fmtMi=m=>m<10?m.toFixed(1)+' mi':r0(m).toLocaleString()+' mi';
const reduced=()=>G.document.documentElement.classList.contains('calm')||G.matchMedia&&G.matchMedia('(prefers-reduced-motion: reduce)').matches; // the system setting or Motion: Reduced in Settings
const sp=m=>G.spdU?G.spdU(m):m+' mph'; // wind speed in the unit picked in Settings

// ---------- grid of points over the map ----------
// Open-Meteo counts every point as a request, and there is a daily limit for each internet address. So the points sit on a fixed net over the world: a point keeps its answer for 20 minutes,
// and after a drag only the points that are new to the view are asked for. The net is even on the screen, so a stretched picture of the grid lines up with the map exactly.
// Two zoom levels apart it is a new net, and it gets no finer than zoom 12, because the forecast itself knows no more than that.
const KEEP=20*6e4,NET=12,PT=new Map(),FLY=new Map(),netZ=map=>Math.min(NET,r0(map.getZoom()));
const have=(q,k)=>{const p=PT.get(q),x=p&&p[k];return x&&Date.now()-x.t0<KEEP?x:null};
function gridFor(map,k){
 const z=netZ(map),b=map.getBounds(),A=map.project(b.getNorthWest(),z),B=map.project(b.getSouthEast(),z),s=map.getSize(),st=[96,192,384].find(n=>s.x*s.y/n/n<=60)||768;
 const ends=(a,b)=>{const p=Math.floor(a/st+.5),q=Math.ceil(b/st-.5);return q>p?[p,q]:[Math.floor((a+b)/2/st),Math.floor((a+b)/2/st)+1]};
 const at=(i,j)=>{const p=map.unproject([i*st,j*st],z);return [Math.max(-85,Math.min(85,p.lat)),((p.lng+540)%360+360)%360-180]},key=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
 let [x0,x1]=ends(A.x,B.x),[y0,y1]=ends(A.y,B.y);const w=x1-x0,h=y1-y0;
 // rows and columns next to the view that are still known come along, so the way back is already there
 const known=(i0,i1,j0,j1)=>{for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(!have(key(at(i,j)),k))return false;return true};
 for(let n=0;n<=w&&known(x0-1,x0-1,y0,y1);n++)x0--;for(let n=0;n<=w&&known(x1+1,x1+1,y0,y1);n++)x1++;
 for(let n=0;n<=h&&known(x0,x1,y0-1,y0-1);n++)y0--;for(let n=0;n<=h&&known(x0,x1,y1+1,y1+1);n++)y1++;
 const pts=[];for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)pts.push(at(i,j));
 return {cols:x1-x0+1,rows:y1-y0+1,x0,y0,pts,keys:pts.map(key),nw:map.unproject([(x0-.5)*st,(y0-.5)*st],z),se:map.unproject([(x1+.5)*st,(y1+.5)*st],z),zoom:z}}
// is this grid still good for what is on screen?
const gridOK=(map,d)=>!!d&&Date.now()-d.t0<KEEP&&Math.abs(d.g.zoom-netZ(map))<=1&&L.latLngBounds(d.g.nw,d.g.se).contains(map.getBounds());
// where a map point falls on the grid, in cell units (0,0 = first point)
function gridXY(map,g,ll){const p=map.latLngToContainerPoint(ll),a=map.latLngToContainerPoint(g.nw),b=map.latLngToContainerPoint(g.se);return [(p.x-a.x)/(b.x-a.x)*g.cols-.5,(p.y-a.y)/(b.y-a.y)*g.rows-.5]}
// bilinear blend of a grid value; null outside the grid or where a corner has no value
function sample(g,arr,x,y){
 if(x<-.5||y<-.5||x>g.cols-.5||y>g.rows-.5)return null;
 x=Math.max(0,Math.min(g.cols-1,x));y=Math.max(0,Math.min(g.rows-1,y));
 const i=Math.min(g.cols-2,Math.floor(x)),j=Math.min(g.rows-2,Math.floor(y)),fx=x-i,fy=y-j,v=(a,b)=>arr[b*g.cols+a];
 const q=[v(i,j),v(i+1,j),v(i,j+1),v(i+1,j+1)];if(q.some(n=>n==null||isNaN(n)))return null;
 return q[0]*(1-fx)*(1-fy)+q[1]*fx*(1-fy)+q[2]*(1-fx)*fy+q[3]*fx*fy}

// What each layer needs of a point: w wind, m temperature, rain and snow, a air quality. Wind and temperature go in one request where a point needs both, which counts as one.
const OM='https://api.open-meteo.com/v1/forecast?timeformat=unixtime&timezone=auto',ASK={
 w:{current:'wind_speed_10m,wind_direction_10m,wind_gusts_10m',more:'&wind_speed_unit=mph'},
 m:{current:'temperature_2m',more:'&hourly=temperature_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,weather_code,snowfall_sum&temperature_unit=fahrenheit&precipitation_unit=inch&forecast_days=3'}};
const urlFor=ks=>ks=='a'?'https://air-quality-api.open-meteo.com/v1/air-quality?timeformat=unixtime&timezone=auto&current=us_aqi':OM+'&current='+[...ks].map(k=>ASK[k].current).join(',')+[...ks].map(k=>ASK[k].more).join('');
let JOBS=[],jobT=0;
function flush(){const want=new Map();JOBS.forEach(([q,k])=>{if(!FLY.has(q+k))(want.get(q)||want.set(q,new Set()).get(q)).add(k)});
 const by={};want.forEach((ks,q)=>{if(ks.has('a'))(by.a=by.a||[]).push(q);const n=(ks.has('m')?'m':'')+(ks.has('w')?'w':'');if(n)(by[n]=by[n]||[]).push(q)});
 for(const n in by){const Q=by[n],job=(async()=>{
   const r=await fetch(urlFor(n)+'&latitude='+Q.map(q=>q.split(',')[0]).join(',')+'&longitude='+Q.map(q=>q.split(',')[1]).join(','));if(!r.ok)throw new Error(n+' '+r.status);let j=await r.json();if(!Array.isArray(j))j=[j];
   if(j.length!=Q.length||!j[0]||n.includes('m')&&!j[0].hourly)throw new Error(n+' short');const t0=Date.now();
   Q.forEach((q,i)=>{const p=PT.get(q)||{},x=j[i]||{};PT.delete(q);for(const k of n)p[k]={t0,c:x.current||{},h:x.hourly||null,d:x.daily||{}};PT.set(q,p)}); // the newest are last
   for(const q of PT.keys()){if(PT.size<=800)break;PT.delete(q)}})();
  for(const q of Q)for(const k of n)FLY.set(q+k,job);const end=()=>{for(const q of Q)for(const k of n)FLY.delete(q+k)};job.then(end,end)}
 const done=JOBS;JOBS=[];jobT=0;done.forEach(([q,k,ok,no])=>FLY.get(q+k).then(ok,no))}
// asks for the points of a grid that are missing. What different layers want in the same moment goes together
const fill=(g,k)=>Promise.all([...new Set(g.keys)].filter(q=>!have(q,k)).map(q=>new Promise((ok,no)=>{JOBS.push([q,k,ok,no]);if(!jobT)jobT=setTimeout(flush,60)})));
const num=v=>v==null?null:+v;
// a grid with the values of its points; t0 is when the oldest of them came
async function fetchGrid(kind,g){const k=kind[0];await fill(g,k);const P=g.keys.map(q=>have(q,k)||(PT.get(q)||{})[k]);if(P.some(p=>!p))throw new Error(kind+' gaps');
 const cur=P.map(p=>p.c),T=cur.map(c=>c.time).filter(Boolean),t0=Math.min(...P.map(p=>p.t0)),t=T.length?Math.min(...T)*1e3:t0;
 if(k=='a')return {g,t,t0,aqi:cur.map(c=>num(c.us_aqi))};if(k=='m')return {g,t,t0,P};
 // wind blows FROM wind_direction; u,v point the way the air moves (east, north), in mph
 const s=cur.map(c=>num(c.wind_speed_10m)),d=cur.map(c=>num(c.wind_direction_10m));
 return {g,t,t0,s,gust:cur.map(c=>num(c.wind_gusts_10m)),u:s.map((v,k)=>v==null||d[k]==null?null:-v*Math.sin(d[k]*RAD)),v:s.map((v,k)=>v==null||d[k]==null?null:-v*Math.cos(d[k]*RAD))}}
// reading at one spot, for a tap on the map
function windAt(map,w,ll){const [x,y]=gridXY(map,w.g,ll),u=sample(w.g,w.u,x,y),v=sample(w.g,w.v,x,y);if(u==null||v==null)return null;
 return {mph:Math.hypot(u,v),from:(Math.atan2(-u,-v)/RAD+360)%360,gust:sample(w.g,w.gust,x,y)}}
function aqAt(map,a,ll){const [x,y]=gridXY(map,a.g,ll);return sample(a.g,a.aqi,x,y)}

// ---------- air quality picture ----------
// US EPA AQI bands and their official colours
const AQB=[[50,'Good',[0,228,0]],[100,'Moderate',[255,255,0]],[150,'Unhealthy for sensitive groups',[255,126,0]],[200,'Unhealthy',[255,0,0]],[300,'Very unhealthy',[143,63,151]],[1e9,'Hazardous',[126,0,35]]];
const aqBand=v=>AQB.find(b=>v<=b[0]);
// the grid stretched 16 times with a smooth blend, then coloured by band, so the edges between bands are clean lines
function aqImage(a){
 const S=16,g=a.g,W=g.cols*S,H=g.rows*S,c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d'),im=x.createImageData(W,H),px=im.data;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=sample(g,a.aqi,(i+.5)/S-.5,(j+.5)/S-.5);if(v==null)continue;const k=(j*W+i)*4,[r,gg,b]=aqBand(v)[2];px[k]=r;px[k+1]=gg;px[k+2]=b;px[k+3]=255}
 x.putImageData(im,0,0);return c.toDataURL()}

// ---------- wind: drifting streaks (or still arrows when reduced motion is on) ----------
// Wind streaks: thin, soft lines that drift with the wind and fade out behind, like a light breeze drawn on the map.
// Each streak gets its own brightness, so some read as nearer than others. Faster wind makes longer streaks.
// White everywhere except the Light map, where white would vanish, so there they are a soft slate.
const TL=30; // positions kept per streak; at 30 ms a step that is just under a second of travel
const SHADES=[.35,.6,.9]; // three brightness levels for a sense of depth
const tint=m=>m&&m.getContainer().dataset.bm=='light'?'38,52,74':'255,255,255';
function windLayer(){
 return L.Layer.extend({
  setData(w){this.w=w;if(this._map)this._reset()},
  onAdd(m){let p=m.getPane('wxwind');if(!p){p=m.createPane('wxwind');p.style.zIndex=450;p.style.pointerEvents='none'}
   this.c=L.DomUtil.create('canvas','wxw',p);this.c.setAttribute('aria-hidden','true');
   // in the app the streaks ride along with a drag and are redrawn for the new view when it stops; a pinch still hides them
   this.hideOn=G.WXAPP?'zoomstart':'movestart zoomstart';
   m.on(this.hideOn,this._hide,this);m.on('moveend resize',this._reset,this);this._reset()},
  onRemove(m){this._stop();L.DomUtil.remove(this.c);m.off(this.hideOn,this._hide,this);m.off('moveend resize',this._reset,this)},
  _hide(){if(this.c)this.c.style.visibility='hidden';this._stop()},
  _stop(){cancelAnimationFrame(this.raf);clearTimeout(this.to);this.raf=this.to=0},
  _reset(){const m=this._map;if(!m)return;this._stop();
   const s=m.getSize(),dpr=Math.min(2,G.devicePixelRatio||1),c=this.c;
   c.width=s.x*dpr;c.height=s.y*dpr;c.style.width=s.x+'px';c.style.height=s.y+'px';L.DomUtil.setPosition(c,m.containerPointToLayerPoint([0,0]));c.style.visibility='';
   const x=this.x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,s.x,s.y);
   const w=this.w;if(!w||!s.x||!s.y)return;
   const a=m.latLngToContainerPoint(w.g.nw),b=m.latLngToContainerPoint(w.g.se),kx=w.g.cols/(b.x-a.x),ky=w.g.rows/(b.y-a.y);
   this.at=(px,py)=>{const gx=(px-a.x)*kx-.5,gy=(py-a.y)*ky-.5,u=sample(w.g,w.u,gx,gy),v=sample(w.g,w.v,gx,gy);return u==null||v==null?null:[u,-v]}; // screen y runs down
   this.W=s.x;this.H=s.y;
   if(G.WINDSTILL?G.WINDSTILL():reduced())return this._arrows(); // Settings > Wind map decides; Motion: Reduced no longer stills the wind
   const n=Math.min(500,Math.max(70,r0(s.x*s.y/2400)));this.ps=Array.from({length:n},()=>this._seed({},1));this.last=0;this._tick()},
  _seed(p,any){p.h=[Math.random()*this.W,Math.random()*this.H];p.a=any?Math.random()*90|0:0;p.max=90+Math.random()*90|0;p.s=Math.random()*SHADES.length|0;return p},
  _tick(){
   const m=this._map;if(!m)return;
   // asleep while the map is out of sight (another tab, or the app in the background); checks again in a second.
   // getClientRects, not offsetParent: the radar map is position:fixed, and a fixed element never has an offsetParent
   if(document.hidden||!m.getContainer().getClientRects().length){this.to=setTimeout(()=>this._tick(),1000);return}
   this.raf=requestAnimationFrame(t=>{
    if(t-this.last>=30){this.last=t;const x=this.x,W=this.W,H=this.H,K=.14,live=[];
     for(const p of this.ps){const h=p.h,n=h.length,v=this.at(h[n-2],h[n-1]);
      if(!v){this._seed(p);continue}
      // an old streak stops moving forward and its tail catches up with its head, so it melts away instead of blinking out
      if(++p.a>p.max){h.splice(0,4);if(h.length<6)this._seed(p);else live.push(p);continue}
      const nx=h[n-2]+v[0]*K,ny=h[n-1]+v[1]*K;
      if(nx<0||ny<0||nx>W||ny>H){this._seed(p);continue}
      h.push(nx,ny);if(h.length>TL*2)h.splice(0,2);
      if(h.length>=6)live.push(p)}
     x.clearRect(0,0,W,H);x.lineCap='round';x.lineWidth=1.3;
     // a streak fades in and out over its life, and each piece of it is fainter the further back it is;
     // pieces are drawn in batches that share one brightness, so a frame is a few dozen strokes, not thousands
     const rgb=tint(this._map),B=6;
     for(let s=0;s<SHADES.length;s++)for(let q=0;q<B;q++){x.beginPath();let any=0;
      for(const p of live){if(p.s!=s)continue;const h=p.h,n=h.length/2-1,i0=Math.floor(n*q/B),i1=Math.ceil(n*(q+1)/B);if(i1<=i0)continue;
       x.moveTo(h[i0*2],h[i0*2+1]);for(let i=i0+1;i<=i1;i++)x.lineTo(h[i*2],h[i*2+1]);any=1}
      if(any){x.strokeStyle=`rgba(${rgb},${(SHADES[s]*((q+1)/B)**1.5).toFixed(3)})`;x.stroke()}}
    }
    this._tick()})},
  _arrows(){const x=this.x,st=56,rgb=tint(this._map);x.lineCap=x.lineJoin='round';x.lineWidth=1.4;
   for(let py=st/2;py<this.H;py+=st)for(let px=st/2;px<this.W;px+=st){const v=this.at(px,py);if(!v)continue;const sp=Math.hypot(v[0],v[1]);if(sp<.5)continue;
    const ux=v[0]/sp,uy=v[1]/sp,L2=8+Math.min(14,sp/2),tx=px+ux*L2,ty=py+uy*L2;
    x.strokeStyle=`rgba(${rgb},.75)`;x.beginPath();x.moveTo(px-ux*L2,py-uy*L2);x.lineTo(tx,ty);x.moveTo(tx-ux*6-uy*4,ty-uy*6+ux*4);x.lineTo(tx,ty);x.lineTo(tx-ux*6+uy*4,ty-uy*6-ux*4);x.stroke()}}
 })}

// ---------- hurricane center ----------
const NHC='https://mapservices.weather.noaa.gov/tropical/rest/services/tropical/NHC_tropical_weather_summary/MapServer/';
const nhcQ=(id,f)=>fetch(NHC+id+'/query?where=1%3D1&outFields='+f+'&returnGeometry=true&outSR=4326&geometryPrecision=3&maxAllowableOffset=0.02&f=geojson',{cache:'no-store'})
 .then(r=>{if(!r.ok)throw new Error('nhc '+r.status);return r.json()}).then(j=>{if(!j||!Array.isArray(j.features))throw new Error('nhc '+id+(j&&j.error?': '+j.error.message:''));return j.features});
const kt2mph=k=>r0(k*1.15078/5)*5; // NHC rounds public advisory winds to 5 mph
// Saffir-Simpson from sustained wind in knots
const cat=kt=>kt>=137?5:kt>=113?4:kt>=96?3:kt>=83?2:kt>=64?1:0;
const TYPES={HU:'Hurricane',MH:'Major Hurricane',TY:'Typhoon',TS:'Tropical Storm',TD:'Tropical Depression',STS:'Subtropical Storm',SS:'Subtropical Storm',STD:'Subtropical Depression',SD:'Subtropical Depression',PTC:'Potential Tropical Cyclone',PC:'Potential Tropical Cyclone',PT:'Post-Tropical Cyclone',EX:'Post-Tropical Cyclone',LO:'Remnant Low',DB:'Disturbance'};
function classify(type,kt,src){
 type=String(type||'').toUpperCase().trim();let n=TYPES[type];
 if(!n&&/POST/.test(type+' '+(src||'').toUpperCase()))n='Post-Tropical Cyclone';
 if(!n)n=kt>=64?'Hurricane':kt>=34?'Tropical Storm':'Tropical Depression';
 if(n=='Major Hurricane')n='Hurricane';
 const c=/Hurricane|Typhoon/.test(n)?Math.max(1,cat(kt)):0;
 return {n,c,badge:c?String(c):/Tropical Storm|Subtropical Storm/.test(n)?'TS':/Depression/.test(n)?'TD':/Post|Remnant/.test(n)?'PT':'PTC',lvl:c>=3?3:c?2:kt>=34?1:0}}
const LVLC=['#6cbcff','#3ddc65','#ffc933','#ff5a4f']; // depression, tropical storm, hurricane, major hurricane
const title=s=>String(s||'').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
const BASIN={AL:'Atlantic',AT:'Atlantic',EP:'Eastern Pacific',CP:'Central Pacific'};
// "400 PM CDT Tue Oct 08 2024" -> "4:00 PM CDT Tue Oct 8"
function advTime(s){const m=/^(\d{1,2})(\d{2})\s+(AM|PM)\s+(\w+)\s+(\w{3})\s+(\w{3})\s+(\d{1,2})/i.exec(String(s||'').trim());return m?`${+m[1]}:${m[2]} ${m[3].toUpperCase()} ${m[4]} ${m[5]} ${m[6]} ${+m[7]}`:String(s||'')}

async function tropics(){
 const [p,t,c,o]=await Promise.allSettled([
  nhcQ(5,'stormname,stormtype,dvlbl,basin,advdate,advisnum,maxwind,gust,mslp,tau,datelbl,fldatelbl,binnumber,stormsrc,lat,lon'),
  nhcQ(6,'stormname,binnumber'),nhcQ(7,'stormname,binnumber,advisnum'),nhcQ(3,'basin,prob2day,prob7day,risk7day')]);
 if(p.status!='fulfilled')throw p.reason;
 const key=a=>String(a.binnumber||a.stormname||'?').toUpperCase(),by={};
 for(const f of p.value){const a=f.properties||{},g=f.geometry;if(!g||g.type!='Point')continue;
  const k=key(a);(by[k]=by[k]||{id:k,pts:[],a}).pts.push({lat:g.coordinates[1],lon:g.coordinates[0],tau:+a.tau||0,kt:+a.maxwind||0,lbl:a.datelbl||a.fldatelbl||'',type:a.stormtype,src:a.stormsrc})}
 const shapes=(r,ty)=>r.status=='fulfilled'?r.value.filter(f=>f.geometry&&ty.test(f.geometry.type)):[];
 const tracks=shapes(t,/LineString/),cones=shapes(c,/Polygon/);
 const storms=Object.values(by).map(s=>{s.pts.sort((x,y)=>x.tau-y.tau);const a=s.a,now=s.pts[0],nx=s.pts.find(q=>q.tau>now.tau),cl=classify(a.stormtype,now.kt,a.stormsrc);
  let move=null;if(nx){const d=miles(now.lat,now.lon,nx.lat,nx.lon);move={mph:r0(d/(nx.tau-now.tau)),dir:cmp(bearing(now.lat,now.lon,nx.lat,nx.lon))}}
  const peak=s.pts.reduce((m,q)=>q.kt>m.kt?q:m,now),last=s.pts[s.pts.length-1];
  return {id:s.id,name:title(a.stormname),...cl,basin:BASIN[String(a.basin||s.id).slice(0,2).toUpperCase()]||'',adv:a.advisnum,advAt:advTime(a.advdate),now,peak,last,move,pts:s.pts,
   track:tracks.filter(f=>key(f.properties||{})==s.id),cone:cones.filter(f=>key(f.properties||{})==s.id)}})
  .sort((x,y)=>y.now.kt-x.now.kt);
 return {t:Date.now(),storms,outlook:o.status=='fulfilled'?o.value.filter(f=>f.geometry):[],partial:[t,c,o].some(r=>r.status!='fulfilled')}}

// how close the forecast track comes to a place: checks the line between forecast points too, every 10 miles or so
function closest(s,lat,lon){let best=null;
 for(let i=0;i<s.pts.length;i++){const a=s.pts[i],b=s.pts[i+1]||a,n=b===a?1:Math.max(1,Math.ceil(miles(a.lat,a.lon,b.lat,b.lon)/10));
  for(let k=0;k<n;k++){const f=k/n,la=a.lat+(b.lat-a.lat)*f,lo=a.lon+(b.lon-a.lon)*f,d=miles(lat,lon,la,lo);if(!best||d<best.mi)best={mi:d,at:f<.5?a:b}}}
 return best}

const HU='<svg viewBox="-12 -12 24 24" aria-hidden="true"><g fill="currentColor"><circle r="4.6"/><path d="M-.6-4.4C-.2-9.4 4.6-12 10-11.2 5.6-9.6 3.6-7.4 3.6-3.4Z"/><path d="M.6 4.4C.2 9.4-4.6 12-10 11.2-5.6 9.6-3.6 7.4-3.6 3.4Z"/></g><circle r="1.9" fill="#10151c"/></svg>';
const spinS=lvl=>[3.2,2.4,1.6,1.1][lvl]+'s'; // stronger storms spin faster

function tropHTML(d,place,lat,lon,err){
 const src=`<p class="tsrc">From the National Hurricane Center${d?', checked '+(G.tf?G.tf(d.t):new Date(d.t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}).toLowerCase()):''}. <a href="https://www.nhc.noaa.gov/" target="_blank" rel="noopener">nhc.noaa.gov</a></p>`;
 if(!d)return err?`<p class="tnone">Hurricane data did not load${navigator.onLine?'':' because you are offline'}. It will try again when you come back to this tab.</p>`+src:'<p class="tnone">Checking the tropics…</p>';
 let h='';
 for(const [i,s] of d.storms.entries()){
  const mph=kt2mph(s.now.kt),cl=closest(s,lat,lon),near=cl&&cl.mi<=300;
  const what=(s.c?`Category ${s.c} · `:'')+`${sp(mph)} winds`+(s.move?` · moving ${s.move.dir} at ${sp(s.move.mph)}`:s.pts.length<2?'':' · nearly still');
  const dist=miles(lat,lon,s.now.lat,s.now.lon),where=`${fmtMi(dist)} ${cmp(bearing(lat,lon,s.now.lat,s.now.lon))} of ${esc(place)}`;
  let fc='';if(s.peak.kt>s.now.kt+4){const p=classify('',s.peak.kt);fc=`Forecast to strengthen to ${sp(kt2mph(s.peak.kt))}${p.c?' (Category '+p.c+')':''} by ${esc(s.peak.lbl)}.`}
  else if(s.last.kt<s.now.kt-4)fc=`Forecast to weaken to ${sp(kt2mph(s.last.kt))} by ${esc(s.last.lbl)}.`;
  const close=near?`<span class="tnear">Forecast track passes within ${fmtMi(cl.mi)} of ${esc(place)}${cl.at.lbl?' around '+esc(cl.at.lbl):''}.</span>`:'';
  h+=`<button class="hu${near?' near':''}" data-s="${i}" aria-label="${esc(s.n+' '+s.name)}, show on the map"><span class="hb l${s.lvl}" style="--spin:${spinS(s.lvl)}">${HU}<i>${s.badge}</i></span>
   <span class="ht"><b>${esc(s.n)} ${esc(s.name)}</b><span>${what}</span>${close}<small>${where}${s.basin?' · '+s.basin:''}${fc?'<br>'+fc:''}<br>Advisory ${esc(s.adv)}${s.advAt?', '+esc(s.advAt):''}</small></span></button>`}
 if(!d.storms.length)h+=`<p class="tnone"><b>No active tropical storms</b> in the Atlantic or the eastern and central Pacific right now.</p>`;
 const o=d.outlook,mx=o.reduce((m,f)=>Math.max(m,parseInt((f.properties||{}).prob7day)||0),0);
 h+=o.length?`<p class="tout">The Hurricane Center is watching ${o.length} area${o.length==1?'':'s'} for possible development, with up to a ${mx}% chance of a storm forming in the next 7 days.</p>`
  :`<p class="tout">No new storms are expected to form in the next 7 days.</p>`;
 const mo=new Date().getMonth();if(!d.storms.length&&(mo<4||mo>10))h+='<p class="tout">The Atlantic and eastern Pacific hurricane seasons run from May or June through November 30.</p>';
 if(d.partial)h+='<p class="tout">Some storm map shapes did not load, so the map may show only the storm points.</p>';
 return h+src}

// map shapes for the hurricane layer: 7-day outlook areas, forecast cones, tracks, forecast points and a spinning marker at each storm
function tropDraw(group,d){
 group.clearLayers();if(!d)return;
 for(const f of d.outlook){const p=f.properties||{},v=parseInt(p.prob7day)||0,c=v>60?'#ff4d4d':v>30?'#ff9a2e':'#ffe14d';
  L.geoJSON(f,{style:{color:c,weight:2,dashArray:'5 5',fillColor:c,fillOpacity:.25}}).bindTooltip(`Area to watch: ${v}% chance of a storm forming in 7 days`+(p.prob2day?` (${esc(p.prob2day)} in 2 days)`:''),{sticky:true}).addTo(group)}
 for(const s of d.storms){
  const tip=esc(`${s.n} ${s.name}`);
  s.cone.forEach(f=>L.geoJSON(f,{style:{color:'#10151c',weight:1.5,opacity:.8,fillColor:'#fff',fillOpacity:.45}}).bindTooltip(tip+': forecast cone (where the center will likely go)',{sticky:true}).addTo(group));
  s.track.forEach(f=>{L.geoJSON(f,{interactive:false,style:{color:'#10151c',weight:5,opacity:.6}}).addTo(group);L.geoJSON(f,{interactive:false,style:{color:'#fff',weight:2.5,dashArray:'7 6'}}).addTo(group)});
  if(!s.track.length&&s.pts.length>1)L.polyline(s.pts.map(q=>[q.lat,q.lon]),{interactive:false,color:'#fff',weight:2.5,dashArray:'7 6'}).addTo(group);
  s.pts.slice(1).forEach(q=>{const c=classify('',q.kt); // colour by forecast wind
   L.circleMarker([q.lat,q.lon],{radius:6,weight:1.5,color:'#10151c',fillColor:LVLC[c.lvl],fillOpacity:1}).bindTooltip(`${tip}, ${esc(q.lbl)}: ${sp(kt2mph(q.kt))}${c.c?' (Category '+c.c+')':''}`).addTo(group)});
  L.marker([s.now.lat,s.now.lon],{keyboard:false,icon:L.divIcon({className:'humk',iconSize:[34,34],html:`<span class="hb l${s.lvl}" style="--spin:${spinS(s.lvl)}">${HU}<i>${s.badge}</i></span>`})})
   .bindTooltip(`${tip}: ${sp(kt2mph(s.now.kt))} now`).addTo(group)}}
function stormBounds(s){const b=L.latLngBounds(s.pts.map(q=>[q.lat,q.lon]));s.cone.forEach(f=>b.extend(L.geoJSON(f).getBounds()));return b.pad(.15)}

G.WXL={gridFor,gridOK,gridXY,sample,fetchGrid,windAt,aqAt,aqBand,AQB,aqImage,windLayer,tropics,tropHTML,tropDraw,stormBounds,closest,classify,kt2mph,advTime,miles,cmp};
})(typeof window!='undefined'?window:globalThis);
