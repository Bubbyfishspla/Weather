// Radar tab: a full-screen map with a loop bar, a color key, a pull-up forecast sheet and one sheet that picks the loop and the map layers.
// Every source is free, needs no key and is asked only while its loop or layer is on:
//  - Radar and satellite loops: LibreWXR (the same server the app already used)
//  - NWS radar mosaic and HRRR radar forecast: Iowa Environmental Mesonet (IEM) map tiles, US only
//  - Temperature and rain loops, forecast and temperature labels, snow tomorrow: Open-Meteo, one request for a grid of points over the map
//  - Weather alerts, storm outlook (SPC), mesoscale discussions: NOAA's map services on mapservices.weather.noaa.gov, drawn as one picture for the whole view
//  - Fronts: fronts.js, from the Weather Prediction Center's text; the forecast chart on NOAA's map services when that does not load
//  - Forecaster notes: the National Weather Service Area Forecast Discussion from api.weather.gov
//  - Hail reports: NWS local storm reports from IEM; earthquakes: USGS; wildfires: WFIGS (National Interagency Fire Center);
//    drought: US Drought Monitor; avalanche danger: avalanche.org; aviation: FAA TFRs and controlled airspace; orbital: CelesTrak with satellite.js
// The page (index.html) still owns the map, the base map, lightning, clouds, wind, air quality and the hurricane center; this file adds the rest.
// It reads the page's values (map, loc, W, SET, deg, tf and so on) only when a function runs, never at load.
(function(G){
'use strict';
const d=document,$=id=>d.getElementById(id),r0=Math.round,LWX='https://api.librewxr.net',IEM='https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/',NOAA='https://mapservices.weather.noaa.gov/';
const reduced=()=>d.documentElement.classList.contains('calm')||G.matchMedia&&G.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const on=()=>$('radar')&&$('radar').classList.contains('on')&&!d.hidden;
// the radar server names the host and the path of its own pictures; both are only used when they look like that server's
const okHost=h=>/^https:\/\/([a-z0-9-]+\.)*librewxr\.net$/.test(String(h||''))?h:LWX,okPath=f=>f&&/^\/[\w./-]+$/.test(f.path)&&isFinite(f.time);
const okUrl=u=>/^https:\/\/[^\s"<>]+$/.test(String(u||''))?String(u):'';
const json=(u,o)=>fetch(u,o).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const ago=t=>{const m=(Date.now()-t)/6e4;return m<60?r0(Math.max(1,m))+' min ago':m<48*60?r0(m/60)+' h ago':r0(m/1440)+' days ago'};
const lerp=(st,v)=>{if(v<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(v<=st[i][0]){const [a,ca]=st[i-1],[b,cb]=st[i],f=(v-a)/(b-a);return ca.map((x,k)=>x+(cb[k]-x)*f)}return st[st.length-1][1]};
const rgb=c=>`rgb(${c.slice(0,3).map(r0).join(',')})`;
const grad=st=>`linear-gradient(90deg,${st.map((s,i)=>rgb(s[1])+' '+r0(i/(st.length-1)*100)+'%').join(',')})`;

// ---------- colour scales ----------
// radar: The Weather Channel colours that LibreWXR uses for colour scheme 4 (RainViewer colour table), by dBZ
const TWC=[[10,[99,235,99]],[15,[61,198,61]],[20,[31,158,52]],[25,[17,103,25]],[30,[8,72,12]],[35,[255,255,0]],[40,[255,127,0]],[45,[230,0,0]],[50,[205,0,0]],[55,[155,0,0]],[65,[105,0,0]]];
// NWS radar reflectivity colours (the IEM mosaic and HRRR pictures use this ramp), by dBZ
const NWS=[[5,[4,233,231]],[15,[3,0,244]],[20,[2,253,2]],[30,[0,142,0]],[35,[253,248,2]],[40,[229,188,0]],[45,[253,149,0]],[50,[253,0,0]],[60,[188,0,0]],[65,[248,0,253]],[75,[152,84,198]]];
// temperature in °F
const TMP=[[-20,[145,0,200]],[0,[80,60,220]],[20,[40,130,240]],[32,[90,200,250]],[45,[70,200,150]],[60,[160,215,60]],[70,[250,215,50]],[80,[250,150,40]],[90,[235,70,40]],[105,[160,20,60]]];
// rain in inches per hour, and snow in inches
const PCP=[[.005,[120,200,120,0]],[.01,[110,200,110,150]],[.05,[40,160,60,200]],[.1,[250,230,40,215]],[.3,[250,140,30,230]],[.6,[230,40,40,235]],[1,[200,40,200,240]]];
const SNW=[[.05,[190,220,255,0]],[.1,[190,220,255,150]],[1,[120,170,250,190]],[3,[60,110,230,210]],[6,[90,60,200,225]],[12,[170,60,200,235]],[24,[230,120,240,240]]];
const SAT=[[0,[40,40,40]],[1,[245,245,245]]];
const GREY='linear-gradient(90deg,#2a2a2a,#f4f4f4)';

// ---------- grid of model data over the map (Open-Meteo) ----------
// Temperatures now and for the next 12 hours, rain per hour, today's high and low and tomorrow's snow, at the points of the net in layers.js.
let GD=null,gBusy=0,gErr=0,gWait=null;
const gFresh=()=>WXL.gridOK(map,GD);
async function gLoad(){
 if(gFresh())return GD;if(gBusy)return gWait;
 gBusy=1;gWait=(async()=>{
  try{const g=WXL.gridFor(map,'m'),{P,t,t0}=await WXL.fetchGrid('model',g),num=v=>v==null?null:+v,h0=Math.floor(Date.now()/36e5)*3600,hrs=[];
   const ix=P.map(p=>new Map((p.h&&p.h.time||[]).map((t,i)=>[Math.floor(t/3600)*3600,i]))),v=(p,i,n,t)=>{const k=ix[i].get(t);return k==null?null:num(p.h[n][k])};
   for(let s=0;s<13;s++){const t=h0+s*3600;if(ix.some(m=>m.has(t)))hrs.push({t:t*1e3,temp:P.map((p,i)=>v(p,i,'temperature_2m',t)),pcp:P.map((p,i)=>v(p,i,'precipitation',t))})}
   if(!hrs.length)throw 0;const d=(n,j)=>P.map(p=>num((p.d[n]||[])[j]));
   GD={g,t0,t,hrs,temp:P.map(p=>num(p.c.temperature_2m)),hi:d('temperature_2m_max',0),lo:d('temperature_2m_min',0),dcode:d('weather_code',0),snow:d('snowfall_sum',1)};gErr=0}
  catch(e){gErr=1}
  gBusy=0;return GD})();
 return gWait}
// a smooth picture of one grid value: the grid stretched 16 times with a bilinear blend, coloured by a scale
function paint(g,arr,st,alpha){const S=16,Wd=g.cols*S,Ht=g.rows*S,c=d.createElement('canvas');c.width=Wd;c.height=Ht;
 const x=c.getContext('2d'),im=x.createImageData(Wd,Ht),px=im.data;
 for(let j=0;j<Ht;j++)for(let i=0;i<Wd;i++){const v=WXL.sample(g,arr,(i+.5)/S-.5,(j+.5)/S-.5);if(v==null)continue;const k=(j*Wd+i)*4,cc=lerp(st,v);px[k]=cc[0];px[k+1]=cc[1];px[k+2]=cc[2];px[k+3]=cc.length>3?cc[3]:alpha}
 x.putImageData(im,0,0);return c.toDataURL()}
const gAt=(arr,ll)=>{if(!GD)return null;const [x,y]=WXL.gridXY(map,GD.g,ll);return WXL.sample(GD.g,arr,x,y)};

// ---------- loops ----------
// Rain lies over NOAA's shading (6), so that a warning's color never hides the storm in it. A loop that covers the whole map (z: 5) lies under it.
let maps=null,mapsAt=0;
async function wxMaps(){if(!maps||Date.now()-mapsAt>5*6e4){try{const j=await json(LWX+'/public/weather-maps.json'),ok=a=>Array.isArray(a)?a.filter(okPath):[];maps={host:okHost(j.host),radar:{past:ok(j.radar&&j.radar.past),nowcast:ok(j.radar&&j.radar.nowcast)},satellite:{infrared:ok(j.satellite&&j.satellite.infrared)}};mapsAt=Date.now();G.satFrames&&G.satFrames(maps)}catch(e){if(!maps){G.satFrames&&G.satFrames(null);throw e}}}return maps}
const nowFrame=F=>{const n=Date.now();let b=0;F.forEach((f,i)=>{if(f.t<=n)b=i});return b};
const minus=m=>m?m+' min before latest':'Latest';
const LOOPS={
 radar:{name:'Radar',desc:'Rain and snow, worldwide',kind:'tile',mz:10,op:.8,attr:'Radar: LibreWXR',
  load:async()=>{const j=await wxMaps(),h=j.host||LWX,p=j.radar.past||[],n=j.radar.nowcast||[];return [...p,...n].map(f=>({t:f.time*1e3,fc:f.time*1e3>Date.now(),u:h+f.path+'/256/{z}/{x}/{y}/4/1_1.png'}))},
  start:F=>nowFrame(F),scale:{st:TWC,lab:['Light','Moderate','Heavy']}},
 nws:{name:'NWS radar mosaic',desc:'Sharper, last hour, US',kind:'tile',mz:12,op:.75,area:'US',attr:'Radar: NWS via Iowa Environmental Mesonet',
  load:async()=>{const n=Math.floor(Date.now()/3e5)*3e5;return [55,50,45,40,35,30,25,20,15,10,5,0].map(m=>({t:n-m*6e4,rel:minus(m),u:IEM+'nexrad-n0q-900913'+(m?'-m'+String(m).padStart(2,'0')+'m':'')+'/{z}/{x}/{y}.png'}))},
  start:F=>F.length-1,scale:{st:NWS,lab:['5 dBZ','35','75 dBZ']}},
 hrrr:{name:'Radar forecast',desc:'Next 18 hours, US',kind:'tile',mz:10,op:.75,area:'US',attr:'Forecast: NOAA HRRR via Iowa Environmental Mesonet',
  load:async()=>{let i0;try{i0=Date.parse((await json('https://mesonet.agron.iastate.edu/data/gis/images/4326/hrrr/refd_1080.json',{cache:'no-store'})).model_init_utc)}catch(e){}
   if(!i0||isNaN(i0))i0=Math.floor((Date.now()-2*36e5)/36e5)*36e5; // the newest full run is usually about two hours old
   const ds=new Date(i0),stamp=ds.toISOString().replace(/[-:T]/g,'').slice(0,12),F=[];
   for(let m=0;m<=1080;m+=60){const t=i0+m*6e4;if(t<Date.now()-36e5)continue;F.push({t,fc:1,u:IEM+'hrrr::REFD-F'+String(m).padStart(4,'0')+'-'+stamp+'/{z}/{x}/{y}.png'})}
   return F},
  start:()=>0,scale:{st:NWS,lab:['5 dBZ','35','75 dBZ']}},
 sat:{name:'Satellite',desc:'Clouds, last few hours',kind:'tile',mz:7,op:.8,z:5,attr:'Clouds: NOAA GMGSI via LibreWXR',
  load:async()=>{const j=await wxMaps(),h=j.host||LWX;return ((j.satellite&&j.satellite.infrared)||[]).map(f=>({t:f.time*1e3,u:h+f.path+'/256/{z}/{x}/{y}/0/0_0.png'}))},
  start:F=>F.length-1,scale:{css:GREY,lab:['Thin or low','Thick or high']}},
 temp:{name:'Temperature',desc:'Next 12 hours',kind:'grid',op:.55,z:5,
  load:async()=>{const g=await gLoad();if(!g)throw 0;return g.hrs.map((h,i)=>({t:h.t,fc:i>0,img:()=>h.ti||(h.ti=paint(g.g,h.temp,TMP,255)),g:g.g}))},
  start:()=>0,scale:{st:TMP,deg:1}},
 rain:{name:'Rain forecast',desc:'Next 12 hours',kind:'grid',op:.85,
  load:async()=>{const g=await gLoad();if(!g)throw 0;return g.hrs.map((h,i)=>({t:h.t,fc:i>0,img:()=>h.pi||(h.pi=paint(g.g,h.pcp,PCP,0)),g:g.g}))},
  start:()=>0,scale:{st:PCP.slice(1),lab:['Light','Heavy']}},
 none:{name:'No loop',desc:'Only the layers you pick',kind:'none'}};
const LK=Object.keys(LOOPS);

let cur=null,F=[],fi=0,A=null,B=null,IMG=null,playT=null,playing=false,lseq=0,sseq=0;
function tl(u){return L.tileLayer(u,G.WXLIVE({opacity:0,maxNativeZoom:cur.mz||10,maxZoom:18,zIndex:cur.z||7,keepBuffer:0,updateWhenZooming:false,updateWhenIdle:true,attribution:cur.attr},400))} // the app loads the loop while the map moves (see WXLIVE in index.html)
function clearLoop(){[A,B,IMG].forEach(l=>{if(l&&map.hasLayer(l))map.removeLayer(l)});A=B=IMG=null}
// two picture layers take turns: the next frame loads hidden, then swaps in, so the loop never flashes blank
function swap(u){const me=++sseq;return new Promise(res=>{
 if(!A){A=tl(u).addTo(map);A.u=u;A.setOpacity(cur.op);return res()}
 if(A.u==u)return res();
 const done=()=>{clearTimeout(to);if(me!==sseq)return res();B.setOpacity(cur.op);A.setOpacity(0);[A,B]=[B,A];res()},to=setTimeout(done,1600);
 if(!B){B=tl(u);B.u=u;B.once('load',done);B.addTo(map)}else{B.u=u;B.once('load',done);B.setUrl(u)}})}
function label(f){return f.rel||(G.tf?tf(f.t):new Date(f.t).toLocaleTimeString())}
function showF(n){if(!F.length)return Promise.resolve();fi=n;const f=F[n],r=$('rng');
 r.value=n;const t=label(f),day=f.t&&new Date(f.t).toDateString()!=new Date().toDateString()?new Date(f.t).toLocaleDateString([], {weekday:'short'})+' ':'';
 $('rt').textContent=(f.rel?t:day+t)+(f.fc&&!f.rel?' forecast':'');r.setAttribute('aria-valuetext',$('rt').textContent);
 $('rxpr').style.width=(F.length>1?n/(F.length-1)*100:100)+'%';$('rt').classList.toggle('fc',!!f.fc);
 if(cur.kind=='tile')return swap(f.u);
 const u=f.img();if(!IMG){IMG=L.imageOverlay(u,[f.g.nw,f.g.se],{opacity:cur.op,interactive:false,pane:'tilePane',zIndex:cur.z||7,alt:''}).addTo(map)}else{IMG.setUrl(u);IMG.setBounds(L.latLngBounds(f.g.nw,f.g.se))}
 return Promise.resolve()}
function play(go){playing=go;clearTimeout(playT);const b=$('play');b.innerHTML=go?PAUSE:PLAY;b.setAttribute('aria-label',(go?'Pause ':'Play ')+(cur?cur.name.toLowerCase():'radar')+' loop');
 if(go)step()}
async function step(){if(!playing||!F.length)return;const n=(fi+1)%F.length;await showF(n);if(!playing)return;playT=setTimeout(step,n==F.length-1?1400:reduced()?900:450)} // a longer stop on the last frame, like a radar station's loop
// a loop that failed, or whose newest picture is over 10 minutes old, is loaded again when the page refreshes or the tab opens
let loopAt=0,loopBad=0;
function fresh(){if(map&&on()&&cur&&cur.kind!='none'&&!playing&&loopAt&&Date.now()-loopAt>(loopBad?2e4:6e5))setLoop(LK.find(k=>LOOPS[k]===cur),true)}
async function setLoop(k,keepPlay){if(!LOOPS[k])k='radar';const me=++lseq,was=playing;play(false);if(map)clearLoop();
 cur=LOOPS[k];store('loop',k);F=[];loopAt=Date.now();loopBad=0;bar();if(!map)return;
 const r=$('rng');r.disabled=$('play').disabled=true;r.max=0;
 if(cur.kind=='none'){$('rt').textContent='No loop';$('rxpr').style.width='0';return}
 $('rt').textContent='Loading…';
 try{F=await cur.load()}catch(e){F=[]}
 if(me===lseq&&!F.length)loopBad=1;
 if(me!==lseq)return;
 if(!F.length){$('rt').textContent=navigator.onLine?'Did not load':'Offline';return}
 r.max=F.length-1;r.disabled=$('play').disabled=F.length<2;await showF(cur.start(F));if(keepPlay&&was)play(true)}
// the loop button, the color key and the thumbnail
function scaleHTML(s){if(!s)return '';const css=s.css||grad(s.st),lab=s.deg?[s.st[0][0],32,70,s.st[s.st.length-1][0]].map(v=>deg(v)):s.lab;
 return `<i class="rxc" style="background:${css}"></i><span>${lab.map(x=>`<b>${esc(x)}</b>`).join('')}</span>`}
// Each loop has one drawn picture in loops/, the same everywhere and in any weather, so that it says what the loop shows also when the sky is quiet or there is no signal.
const thumb=k=>`<span class="rxth rxc" aria-hidden="true"><img alt="" loading="lazy" src="loops/${k}.svg"></span>`;
function bar(){if(!cur)return;$('rxName').textContent=cur.name;const k=LK.find(k=>LOOPS[k]===cur),t=$('rxThumb');if(t.dataset.k!=k){t.dataset.k=k;t.innerHTML=thumb(k)}
 const lg=$('rxlg');lg.innerHTML=scaleHTML(cur.scale);lg.hidden=!cur.scale;lg.setAttribute('aria-label',cur.scale?cur.name+' color key: '+(cur.scale.deg?'cold to hot':cur.scale.lab.join(' to ')):'');
 $('rxLoop').setAttribute('aria-label','Loop: '+cur.name+'. Change loop');
 d.querySelectorAll('#rxLoops [data-k]').forEach(b=>b.setAttribute('aria-checked',LOOPS[b.dataset.k]===cur))}

// ---------- map layers ----------
const ODEF={fcst:false,temps:false,alerts:true,spc:false,md:false,afd:true,fronts:false,snow:false,hail:false,avi:false,orb:false,eq:false,fire:false,drought:false,avy:false};
const OV=Object.assign({},ODEF); // the saved choices are read in init(), once the page's store() exists
const OL={},OK={},OD={};
// NOAA's map services draw a picture of any area. Each layer asks for one picture of the whole view and a margin around it, so there are no seams, and a sign is never cut in two.
// It is asked for in the screen's own sharpness, again when the map stops somewhere the picture does not cover, and again when it is old. The old picture stays until the new one is there.
// The area is counted in Web Mercator meters from the map's own pixels. A test compares the area that was asked for with where the picture lies.
const E0=20037508.342789244,SHARP=3000; // the longest side of a picture, in pixels
const PIC=()=>L.Layer.extend({initialize(k){this.k=k;this.s=SVC[k]},getAttribution(){return this.s.attr},
 getEvents(){const e={moveend:()=>this.ask()};if(G.WXAPP)e.move=L.Util.throttle(()=>{if(this._map&&!this._covers())this.ask()},500);return e}, // in the app a drag past the margin loads on the way
 onAdd(){this.ask()},onRemove(m){clearTimeout(this.to);this.n=(this.n||0)+1;for(const o of [this.o,this.w])if(o&&m.hasLayer(o))m.removeLayer(o);this.o=this.w=null},
 _covers(o=this.o){return !!o&&o.z==this._map.getZoom()&&o.getBounds().contains(this._map.getBounds())},
 // force: also when the picture on screen is still good (a try again)
 ask(force){const m=this._map,s=this.s;if(!m||!on())return;const now=Date.now(),v=Math.floor(now/s.every);
  if(!force&&this._covers()&&this.o.v==v)return;if(!force&&this._covers(this.w)&&this.w.v==v)return;
  if(this.w){m.removeLayer(this.w);this.w=null}clearTimeout(this.to);
  const z=m.getZoom(),b=m.getPixelBounds(),w=256*2**z,d=m.getSize().multiplyBy(.2),A=[Math.floor(b.min.x-d.x),Math.max(0,Math.floor(b.min.y-d.y))],B=[Math.ceil(b.max.x+d.x),Math.min(w,Math.ceil(b.max.y+d.y))],W=B[0]-A[0],H=B[1]-A[1];if(W<2||H<2)return;
  const k=Math.min(Math.max(1,G.devicePixelRatio||1),SHARP/Math.max(W,H)),mt=2*E0/w,x=p=>p*mt-E0,y=p=>E0-p*mt,n=this.n=(this.n||0)+1;
  const u=s.u+'/export?bbox='+[x(A[0]),y(B[1]),x(B[0]),y(A[1])].map(v=>v.toFixed(1)).join(',')+'&bboxSR=3857&imageSR=3857&size='+r0(W*k)+','+r0(H*k)+'&dpi='+r0(96*k)+'&format=png32&transparent=true&layers=show:'+s.show+'&f=image&_='+v; // v makes the address new when the picture is due again
  const o=this.w=L.imageOverlay(u,[m.unproject(A,z),m.unproject(B,z)],{opacity:0,interactive:false,pane:'tilePane',zIndex:s.z,alt:''});o.z=z;o.v=v;
  const bad=()=>{if(n!==this.n)return;clearTimeout(this.to);m.removeLayer(o);this.w=null;if(this.o&&now-this.o.t>3*s.every){m.removeLayer(this.o);this.o=null}said(this.k,'err')};
  o.on('load',()=>{if(n!==this.n)return;clearTimeout(this.to);if(this.o)m.removeLayer(this.o);this.o=o;this.w=null;o.t=Date.now();o.setOpacity(s.op);said(this.k,'ok')}).on('error',bad);
  this.to=setTimeout(bad,3e4);if(!this.o)said(this.k,'wait');o.addTo(m)}});
// what became of each picture: the key, the row in the layers sheet and the note on the map say it
const SAID={};
function said(k,x){const was=(SAID[k]||{}).st;if(was==x&&x!='ok'||(was=='err'||was=='try')&&x=='wait')return; // a new try after a failure stays a failure until the picture is there
 SAID[k]={st:x,t:Date.now()};if(OV[k])oKey(k,KEYS[k]());note()}
const mark2=k=>{const x=SAID[k]||{};return x.st=='err'?`<span><b>The latest picture did not load.</b> An empty map does not mean that there is nothing.</span>`:x.st=='ok'?`<span>Picture from ${esc(tf(x.t))}.</span>`:'<span>Loading…</span>'};
const SVC={alerts:{u:NOAA+'eventdriven/rest/services/WWA/watch_warn_adv/MapServer',show:'1',q:1,op:.6,z:6,every:3e5,attr:'Alerts: NWS'},
 spc:{u:NOAA+'vector/rest/services/outlooks/SPC_wx_outlks/MapServer',show:'1',q:1,op:.55,z:6,every:6e5,attr:'Outlook: NOAA Storm Prediction Center'},
 md:{u:NOAA+'vector/rest/services/outlooks/spc_mesoscale_discussion/MapServer',show:'0',q:0,op:.85,z:8,every:6e5,attr:'Mesoscale discussions: NOAA SPC'},
 fronts:{u:NOAA+'vector/rest/services/outlooks/natl_fcst_wx_chart/MapServer',show:'1,2',op:1,z:8,every:6e5,attr:'Fronts: NOAA Weather Prediction Center'}};
const SPCN={TSTM:'General thunderstorms',MRGL:'Marginal risk (1 of 5)',SLGT:'Slight risk (2 of 5)',ENH:'Enhanced risk (3 of 5)',MDT:'Moderate risk (4 of 5)',HIGH:'High risk (5 of 5)'};
const SPCC=[['TSTM','#c1e9c1'],['MRGL','#66a366'],['SLGT','#ffe066'],['ENH','#ffa366'],['MDT','#e06666'],['HIGH','#ee99ee']];
const DMN=['Abnormally dry','Moderate drought','Severe drought','Extreme drought','Exceptional drought'],DMC=['#ffff00','#fcd37f','#ffaa00','#e60000','#730000'];
const sq=(c,t)=>`<span><i class="sq" style="background:${c}"></i>${esc(t)}</span>`,dt=(c,t)=>`<span><i style="background:${c}"></i>${esc(t)}</span>`;
function img(k){const go=OV[k]&&(k!='fronts'||FRN.state()=='chart');if(!OL[k])OL[k]=new(PIC())(k);
 if(go&&!map.hasLayer(OL[k]))OL[k].addTo(map);else if(go)OL[k].ask();else if(map.hasLayer(OL[k]))map.removeLayer(OL[k])}
// fronts are the app's own drawing; NOAA's forecast chart takes their place only when the analysis did not load
function fronts(force){img('fronts');const g=OD.fr||(OD.fr=L.layerGroup([],{attribution:'Fronts: NOAA Weather Prediction Center'}));
 if(!OV.fronts){if(map.hasLayer(g))map.removeLayer(g);return}
 if(!map.hasLayer(g))g.addTo(map);const d=FRN.state()=='ok'?FRN.get():null,k=d?d.t+SET.pres+(map.getZoom()<5):'';if(k!==OD.fk){OD.fk=k;FRN.draw(g)}
 oKey('fronts',KEYS.fronts());note();if(on())FRN.load(force)}
const KEYS={
 alerts:()=>'<span><b>Weather alerts</b> from the National Weather Service: warnings, watches and advisories, shaded in the NWS colors. Tap a shaded area to see which.</span>'+mark2('alerts'),
 spc:()=>'<b>Storm outlook</b> for today from the Storm Prediction Center:'+SPCC.map(([k,c])=>sq(c,SPCN[k].replace(/ \(.*/,''))).join('')+'<span>Tap the map for the risk there.</span>'+mark2('spc'),
 md:()=>'<span><b>Mesoscale discussions</b>: areas the Storm Prediction Center is watching closely for the next few hours. Tap one to read it.</span>'+mark2('md'),
 fronts:()=>FRN.key((SAID.fronts||{}).st=='err'),
 drought:()=>'<b>Drought</b> from the US Drought Monitor this week:'+DMN.map((n,i)=>sq(DMC[i],n)).join('')};
// the page's lyKeys() writes every layer's key into the details; it is a const in the page script, so it is reached by name
const lk=()=>{try{lyKeys()}catch(e){}};
function oKey(k,t){OK[k]=t;lk();status()}
// the note next to the color key: when the fronts are from, and which pictures did not load. A tap tries those again, or opens the key
const NOTED={alerts:'Weather alerts',spc:'Storm outlook',md:'Discussions',fronts:'Fronts'};
const failed=(st='err')=>Object.keys(SVC).filter(k=>OV[k]&&(SAID[k]||{}).st==st&&(k!='fronts'||FRN.state()=='chart'));
function note(){const b=$('rxnt');if(!b)return;const bad=failed(),again=failed('try'),fr=OV.fronts&&![...bad,...again].includes('fronts')?FRN.note():'',no=bad.length>1?bad.length+' layers did not load':bad.length?NOTED[bad[0]]+' did not load':'';
 const h=(fr?`<span>${esc(fr)}</span>`:'')+(no?`<span class="bad">${esc(no)}</span><b>Try again</b>`:again.length?'<span>Trying again…</span>':'');b.hidden=!h;if(b.innerHTML!=h)b.innerHTML=h}
function noteTap(){const bad=failed();if(!bad.length)return expand(true);bad.forEach(k=>{SAID[k].st='try';if(k=='fronts')FRN.load(true);OL[k].ask(true)});note()}
// while the map stays open: pictures that are old or did not load, and the next map of fronts
function keep(){if(!map||!on())return;for(const k in SVC)if(OV[k]&&OL[k]&&map.hasLayer(OL[k]))OL[k].ask((SAID[k]||{}).st=='err');if(OV.fronts)fronts()}
// a set of map shapes kept in one group per layer
const grp=k=>OL[k]||(OL[k]=L.layerGroup());
function vec(k){const g=grp(k);if(OV[k]&&!map.hasLayer(g))g.addTo(map);if(!OV[k]&&map.hasLayer(g))map.removeLayer(g);return OV[k]}
const cnv=()=>OD.cnv||(OD.cnv=L.canvas({padding:.3}));
const dot=(c,s)=>L.divIcon({className:'rxdot',iconSize:[s,s],html:`<i style="background:${c}"></i>`});
const inUS=()=>{const c=map.getCenter();return c.lat>17&&c.lat<72&&c.lng>-180&&c.lng<-60};

// forecast and temperature labels at the grid points (every other point for the forecast, so they stay apart)
function labels(){
 const tg=grp('temps'),fg=grp('fcst');tg.clearLayers();fg.clearLayers();vec('temps');vec('fcst');
 if(!OV.temps&&!OV.fcst)return;
 if(!GD){oKey(OV.temps?'temps':'fcst',gErr?'<b>Map labels</b> did not load. Move the map to try again.':'<b>Map labels</b>: loading…');return}
 const g=GD.g,B=map.getBounds(),c0=map.getCenter(),all=map.getZoom()-g.zoom>.5; // zoomed in, the points are far apart and every one gets its forecast
 // very close in there may be no point on the screen: the nearest one is shown in the middle then
 const near=g.pts.some(p=>B.contains(p))?-1:g.pts.reduce((m,p,i)=>{const q=c0.distanceTo(p);return q<m[0]?[q,i]:m},[1/0,0])[1];
 g.pts.forEach((p,i)=>{if(near>=0&&i!=near)return;const c=g.x0+i%g.cols,rw=g.y0+Math.floor(i/g.cols);if(near>=0)p=c0;
  if(OV.temps&&GD.temp[i]!=null)L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'rxtp',iconSize:null,html:`<span style="background:${col(GD.temp[i])}">${deg(GD.temp[i])}</span>`})}).addTo(tg);
  if(OV.fcst&&(all||near>=0||(c+rw)%2==0)&&GD.hi[i]!=null)L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'rxfc',iconSize:null,html:`<span>${wi(GD.dcode[i],1,22,0)}<b>${deg(GD.hi[i])}</b><small>${deg(GD.lo[i])}</small></span>`})}).addTo(fg)});
 if(OV.temps)oKey('temps',`<b>Temperatures</b> now (${tf(GD.t)}), from the Open-Meteo model.`);
 if(OV.fcst)oKey('fcst','<b>Forecast</b>: today\'s weather, high and low across the map, from the Open-Meteo model.')}
function snow(){if(!vec('snow'))return;const g=grp('snow');g.clearLayers();
 if(!GD){oKey('snow',gErr?'<b>Snow tomorrow</b> did not load.':'<b>Snow tomorrow</b>: loading…');return}
 const any=GD.snow.some(v=>v>=.05);
 L.imageOverlay(paint(GD.g,GD.snow,SNW,0),[GD.g.nw,GD.g.se],{opacity:.8,interactive:false,pane:'tilePane',zIndex:4,alt:''}).addTo(g);
 oKey('snow',`<b>Snow tomorrow</b>, from the Open-Meteo model:${any?[[.1,'A trace'],[1,'1 in'],[3,'3 in'],[6,'6 in'],[12,'12 in or more']].map(([v,n])=>sq(rgb(lerp(SNW,v)),SET.rain=='mm'?n.replace(/(\d+) in/,(m,a)=>r0(a*2.54)+' cm'):n)).join(''):' none expected in this area.'}<span>Tap the map for a reading.</span>`)}
async function grids(){if(!map||!on())return;const need=OV.temps||OV.fcst||OV.snow||cur&&cur.kind=='grid';if(!need)return labels();
 const old=GD;await gLoad();labels();snow();
 if(cur&&cur.kind=='grid'&&GD&&GD!==old)setLoop(LK.find(k=>LOOPS[k]===cur),true); // new data for the view: the loop picks it up
 if(GD&&!gErr&&on()&&!gFresh()){clearTimeout(gT);gT=setTimeout(grids,450)}} // the map moved while loading

async function hail(){if(!vec('hail'))return;const g=grp('hail');
 if(!OD.hail||Date.now()-OD.hail.t>15*6e4){oKey('hail','<b>Hail reports</b>: loading…');
  try{const j=await json('https://mesonet.agron.iastate.edu/geojson/lsr.py?hours=24');OD.hail={t:Date.now(),f:(j.features||[]).filter(f=>f.properties&&(f.properties.type=='H'||/HAIL/i.test(f.properties.typetext)))}}
  catch(e){oKey('hail','<b>Hail reports</b> did not load.');return}}
 g.clearLayers();const f=OD.hail.f;
 f.forEach(x=>{const p=x.properties,sz=+p.magf||+p.magnitude||0,t=Date.parse(p.valid);
  L.circleMarker([p.lat??x.geometry.coordinates[1],p.lon??x.geometry.coordinates[0]],{renderer:cnv(),radius:4+Math.min(8,sz*3),weight:1.5,color:'#10151c',fillColor:sz>=2?'#c03adf':sz>=1?'#4fa4ff':'#9fdcff',fillOpacity:.95})
   .bindPopup(`<b>Hail${sz?' '+sz.toFixed(2)+' in':''}</b><br>${esc(p.city)}, ${esc(p.st||p.state)}<br>${t?esc(tf(t))+', '+ago(t):''}${p.remark?'<br><small>'+esc(String(p.remark).slice(0,240))+'</small>':''}<br><small>NWS storm report (${esc(p.source||'spotter')})</small>`).addTo(g)});
 oKey('hail',`<b>Hail reports</b> from the National Weather Service in the last 24 hours: ${f.length?f.length+' in the US.':'none in the US.'}`+(f.length?dt('#9fdcff','Under 1 in')+dt('#4fa4ff','1 to 2 in')+dt('#c03adf','2 in or more'):''))}

async function quakes(){if(!vec('eq'))return;const g=grp('eq');
 if(!OD.eq||Date.now()-OD.eq.t>10*6e4){oKey('eq','<b>Earthquakes</b>: loading…');
  try{const j=await json('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson');OD.eq={t:Date.now(),f:j.features||[]}}catch(e){oKey('eq','<b>Earthquakes</b> did not load.');return}}
 g.clearLayers();const f=OD.eq.f.filter(x=>x.geometry).sort((a,b)=>(a.properties.mag||0)-(b.properties.mag||0));
 f.forEach(x=>{const p=x.properties,m=+p.mag||0,a=(Date.now()-p.time)/36e5,c=a<1?'#ff4d4d':a<6?'#ff9a2e':'#ffd24d',u=okUrl(p.url);
  L.circleMarker([x.geometry.coordinates[1],x.geometry.coordinates[0]],{renderer:cnv(),radius:Math.max(3,2+m*2.4),weight:1,color:'#10151c',fillColor:c,fillOpacity:.85})
   .bindPopup(`<b>Magnitude ${m.toFixed(1)}</b><br>${esc(p.place)}<br>${esc(tf(p.time))}, ${ago(p.time)}${x.geometry.coordinates[2]!=null?'<br>Depth '+r0(x.geometry.coordinates[2]*.6214)+' mi':''}${u?`<br><a href="${esc(u)}" target="_blank" rel="noopener">USGS details</a>`:''}`).addTo(g)});
 oKey('eq',`<b>Earthquakes</b> worldwide in the last 24 hours from the USGS (${f.length}). Bigger circles are stronger:`+dt('#ff4d4d','Last hour')+dt('#ff9a2e','Last 6 hours')+dt('#ffd24d','Earlier'))}

async function fires(){if(!vec('fire'))return;const g=grp('fire'),b=map.getBounds(),me=OD.fseq=(OD.fseq||0)+1;
 if(map.getZoom()<4){g.clearLayers();oKey('fire','<b>Wildfires</b>: zoom in to see fires.');return}
 const u='https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_Current/FeatureServer/0/query?where=1%3D1&outFields=*&geometryType=esriGeometryEnvelope&geometry='+
  [b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].map(v=>v.toFixed(3)).join(',')+'&inSR=4326&spatialRel=esriSpatialRelIntersects&outSR=4326&resultRecordCount=1000&f=geojson';
 let j;try{j=await json(u);if(!j.features)throw 0}catch(e){if(me===OD.fseq)oKey('fire','<b>Wildfires</b> did not load. Move the map to try again.');return}
 if(me!==OD.fseq)return;g.clearLayers();
 const pv=(p,...k)=>{for(const n of k)if(p[n]!=null&&p[n]!=='')return p[n];return null};
 const f=j.features.filter(x=>x.geometry&&x.geometry.coordinates);
 f.forEach(x=>{const p=x.properties||{},ac=+pv(p,'IncidentSize','DailyAcres','CalculatedAcres')||0,pc=pv(p,'PercentContained'),t=pv(p,'FireDiscoveryDateTime'),nm=pv(p,'IncidentName')||'Fire';
  L.marker([x.geometry.coordinates[1],x.geometry.coordinates[0]],{keyboard:false,icon:L.divIcon({className:'rxfire',iconSize:[ac>=1e4?26:ac>=100?20:14,ac>=1e4?26:ac>=100?20:14],html:FIRE})})
   .bindPopup(`<b>${esc(String(nm).replace(/\b\w+/g,w=>w[0].toUpperCase()+w.slice(1).toLowerCase()))} Fire</b><br>${ac?r0(ac).toLocaleString()+' acres':'Size not reported'}${pc!=null?', '+r0(pc)+'% contained':''}${t?'<br>Found '+esc(new Date(+t||t).toLocaleDateString([], {month:'short',day:'numeric'})):''}<br><small>National Interagency Fire Center (WFIGS)</small>`).addTo(g)});
 oKey('fire',`<b>Wildfires</b> burning now in the US, ${f.length?f.length+' in view':'none in view'}. Bigger flames are bigger fires. Tap one for its size.`)}

async function drought(){if(!vec('drought'))return;const g=grp('drought');
 if(!OD.dr){oKey('drought','<b>Drought</b>: loading…');
  try{const j=await json('https://services5.arcgis.com/0OTVzJS4K09zlixn/arcgis/rest/services/USDM_current/FeatureServer/0/query?where=1%3D1&outFields=DM&returnGeometry=true&outSR=4326&geometryPrecision=2&maxAllowableOffset=0.04&resultRecordCount=2000&f=geojson');if(!j.features)throw 0;OD.dr=j}
  catch(e){oKey('drought','<b>Drought</b> did not load.');return}
  L.geoJSON(OD.dr,{renderer:cnv(),style:f=>{const v=+f.properties.DM;return {stroke:false,fillColor:DMC[v]||'#ffff00',fillOpacity:.45}},
   onEachFeature:(f,l)=>l.bindTooltip(DMN[+f.properties.DM]||'Drought',{sticky:true})}).addTo(g)}
 oKey('drought',KEYS.drought())}

async function avy(){if(!vec('avy'))return;const g=grp('avy');
 if(!OD.av||Date.now()-OD.av.t>60*6e4){oKey('avy','<b>Avalanche danger</b>: loading…');
  try{const j=await json('https://api.avalanche.org/v2/public/products/map-layer');if(!j.features)throw 0;OD.av={t:Date.now(),j}}catch(e){oKey('avy','<b>Avalanche danger</b> did not load.');return}
  g.clearLayers();
  L.geoJSON(OD.av.j,{style:f=>{const p=f.properties||{};return {color:p.stroke||'#333',weight:1,fillColor:/^#[0-9a-f]{3,8}$/i.test(p.color)?p.color:'#888',fillOpacity:p.off_season?.12:.5}},
   onEachFeature:(f,l)=>{const p=f.properties||{},u=okUrl(p.link);l.bindPopup(`<b>${esc(p.name)}</b><br>${p.off_season?'Off season: no forecast right now.':'Danger: '+esc(p.danger||'No rating')}${p.travel_advice&&!p.off_season?'<br><small>'+esc(String(p.travel_advice).slice(0,300))+'</small>':''}${u?`<br><a href="${esc(u)}" target="_blank" rel="noopener">${esc(p.center||'Avalanche center')}</a>`:''}`)}}).addTo(g)}
 oKey('avy','<b>Avalanche danger</b> from US avalanche centers (avalanche.org):'+[['#50b848','Low'],['#fff200','Moderate'],['#f7941e','Considerable'],['#ed1c24','High'],['#231f20','Extreme']].map(([c,n])=>sq(c,n)).join('')+'<span>Tap an area for the forecast.</span>')}

// aviation: TFRs (drawn by tfr.js), and controlled airspace that reaches the ground (Class B, C and D) from FAA open data
async function avi(){const g=grp('avi');if(!vec('avi'))return;
 if(!OD.tfr){OD.tfr=TFR.layer(WXLIVE);OD.tfr.addTo(g);TFR.on(()=>{if(OV.avi){oKey('avi',aviKey());lk()}})}
 TFR.load();
 if(map.getZoom()<7){OD.cls&&g.removeLayer(OD.cls);OD.cls=null;OD.anote='Zoom in to see airspace.';oKey('avi',aviKey());return}
 const b=map.getBounds(),me=OD.aseq=(OD.aseq||0)+1;
 try{const j=await json('https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/Class_Airspace/FeatureServer/0/query?where='+encodeURIComponent("CLASS IN ('B','C','D') AND (LOWER_VAL=0 OR LOWER_VAL IS NULL)")+
   '&geometryType=esriGeometryEnvelope&geometry='+[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].map(v=>v.toFixed(3)).join(',')+'&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=NAME,CLASS&outSR=4326&geometryPrecision=4&resultRecordCount=300&f=geojson');
  if(me!==OD.aseq||!OV.avi)return;if(OD.cls)g.removeLayer(OD.cls);
  OD.cls=L.geoJSON(j,{style:f=>({color:f.properties.CLASS=='D'?'#2f8fe8':f.properties.CLASS=='C'?'#c2185b':'#1450a0',weight:f.properties.CLASS=='B'?2.5:1.8,dashArray:f.properties.CLASS=='D'?'6 4':null,fillOpacity:.04}),
   onEachFeature:(f,l)=>l.bindTooltip(esc(f.properties.NAME)+', Class '+esc(f.properties.CLASS),{sticky:true})}).addTo(g);OD.anote='';oKey('avi',aviKey())}
 catch(e){if(me===OD.aseq){OD.anote='Airspace did not load. Move the map to try again.';oKey('avi',aviKey())}}}
// a list of TFRs that is missing, old or incomplete says so here, because an empty map would look like a clear one
const TFN={none:'TFRs did not load. Look at tfr.faa.gov.',old:'The TFR list is out of date. Look at tfr.faa.gov.',part:'Some TFRs did not load. Look at tfr.faa.gov.',wait:'Loading TFRs…',ok:'Tap a TFR for its times and notice.'};
const aviKey=()=>AVK()+`<span>${TFN[TFR.state()]}</span>`+(OD.anote?`<span>${OD.anote}</span>`:'');
const AVK=()=>'<b>Aviation</b> from the FAA:'+TFR.key()+'<span><i class="ln" style="background:#1450a0"></i>Class B</span><span><i class="ln" style="background:#c2185b"></i>Class C</span><span><i class="ln" style="background:#2f8fe8"></i>Class D</span><span>US only. Not for flight planning.</span>';

// orbital tracking: where the International Space Station and China's Tiangong station are now, with the next 90 minutes of their path
const SATS=[[25544,'International Space Station','#ffffff'],[48274,'Tiangong space station','#ffd24d']];
async function orbit(){const g=grp('orb');clearInterval(OD.ot);if(!vec('orb'))return;
 if(!G.satellite){oKey('orb','<b>Orbital tracking</b> needs the orbit library, which did not load.');return}
 let tle=store('stTle');if(!tle||Date.now()-tle.t>6*36e5){oKey('orb','<b>Orbital tracking</b>: loading…');
  try{const t=await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle').then(r=>{if(!r.ok)throw 0;return r.text()});if(t.indexOf('1 25544')<0)throw 0;tle={t:Date.now(),d:t};store('stTle',tle)}
  catch(e){if(!tle){oKey('orb','<b>Orbital tracking</b> did not load.');return}}}
 const S=G.satellite,ln=tle.d.split(/\r?\n/).map(s=>s.trim()),rec={};
 for(let i=1;i<ln.length;i++){const m=/^1 (\d{5})/.exec(ln[i]);if(m&&ln[i+1]&&ln[i+1].startsWith('2 '))try{rec[+m[1]]=S.twoline2satrec(ln[i],ln[i+1])}catch(e){}}
 const at=(r,t)=>{const p=S.propagate(r,t);if(!p.position)return null;const gd=S.eciToGeodetic(p.position,S.gstime(t));return [S.degreesLat(gd.latitude),S.degreesLong(gd.longitude),gd.height]};
 const draw=()=>{if(!OV.orb||!map)return;g.clearLayers();const now=new Date();
  for(const [id,nm,c] of SATS){const r=rec[id];if(!r)continue;const p=at(r,now);if(!p)continue;
   let seg=[],prev=null;
   for(let m=0;m<=90;m+=1.5){const q=at(r,new Date(+now+m*6e4));if(!q)continue;if(prev&&Math.abs(q[1]-prev[1])>180){L.polyline(seg,{interactive:false,color:c,weight:1.5,opacity:.7,dashArray:'4 6'}).addTo(g);seg=[]}seg.push([q[0],q[1]]);prev=q}
   if(seg.length)L.polyline(seg,{interactive:false,color:c,weight:1.5,opacity:.7,dashArray:'4 6'}).addTo(g);
   L.marker([p[0],p[1]],{keyboard:false,icon:L.divIcon({className:'rxsat',iconSize:[26,26],html:SATI.replace('#fff',c)})})
    .bindTooltip(`${esc(nm)}: ${r0(p[2]*.6214)} mi up`+(G.WXL?`, ${r0(WXL.miles(loc.lat,loc.lon,p[0],p[1])).toLocaleString()} mi from ${esc(loc.name.replace(/ \(approx\.\)$/,''))}`:'')).addTo(g)}};
 draw();OD.ot=setInterval(()=>{if(on())draw()},5000);
 oKey('orb','<b>Orbital tracking</b>: where the space stations are now, moving every few seconds. Dashed lines show the next 90 minutes. Orbits from CelesTrak.'+dt('#ffffff','ISS')+dt('#ffd24d','Tiangong'))}

// forecaster notes: the Area Forecast Discussion from the local National Weather Service office (US only), shown in the details sheet
async function afd(){const box=$('rxafd');if(!box)return;
 if(!OV.afd){box.innerHTML='';box.hidden=true;return}
 const key=(+loc.lat).toFixed(2)+','+(+loc.lon).toFixed(2);
 if(!OD.afd||OD.afd.key!=key||Date.now()-OD.afd.t>30*6e4){
  if(!OD.afd||OD.afd.key!=key){box.hidden=false;box.innerHTML='<h3>Forecaster notes</h3><p class="mut">Loading…</p>'}
  try{const p=await json('https://api.weather.gov/points/'+key);const cwa=p.properties&&p.properties.cwa;if(!cwa)throw 0;
   const l=await json('https://api.weather.gov/products/types/AFD/locations/'+encodeURIComponent(cwa)),it=(l['@graph']||[])[0];if(!it)throw 0;
   const t=await json('https://api.weather.gov/products/'+encodeURIComponent(it.id));OD.afd={key,t:Date.now(),cwa,txt:String(t.productText||''),at:Date.parse(t.issuanceTime||it.issuanceTime)}}
  catch(e){OD.afd={key,t:Date.now(),err:1}}}
 const a=OD.afd;
 if(a.err){box.hidden=false;box.innerHTML='<h3>Forecaster notes</h3><p class="mut">Forecaster notes come from the US National Weather Service, so they are only for US places'+(navigator.onLine?'.':', and they need a connection.')+'</p>';return}
 // Each part starts with a title at the start of a line, from a dot to three dots, and offices word them in many ways: ".DISCUSSION...", ".SHORT TERM /Tonight through Friday/...", ".LONG TERM (MON-THU)...". "&&" ends a part and "$$" the text; under that stand only the forecasters' names.
 const T=/^\.([A-Z](?:(?!\.\.\.)[^\n])*?(?:[\/(][^\n\/)]*\n[^\n\/)]*[\/)])?)\.{3,}/;
 // lines are joined again (the office breaks them after about 66 letters). An empty line starts a new paragraph. An item of a list, a row of a table and a label such as "KORD..." start a line of their own
 const item=l=>/^[-*•] /.test(l),own=(l,o)=>item(l)||/\S {3,}\S/.test(l)||/^[A-Z][A-Z0-9 \/]{1,24}\.\.\.\S/.test(l)||/[.!]$/.test(o)&&/^\d{1,2}[.)] /.test(l);
 const body=t=>t.replace(/\n&&[^\S\n]*(?=\n|$)/g,'\n').split(/\n\s*\n/).map(p=>p.split('\n').map(l=>l.trim()).filter(Boolean).reduce((o,l)=>o+(o?own(l,o)?'\n':' ':'')+l,'')).filter(Boolean).join('\n\n');
 // titles come in capitals: "AVIATION /00Z TAFS THROUGH 06Z SATURDAY/" reads "Aviation (00Z TAFs through 06Z Saturday)"
 const DAY=/^(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?$|^(january|february|march|april|may|june|july|august|september|october|november|december|christmas|new|year.?s)$/i,cap=w=>w[0].toUpperCase()+w.slice(1).toLowerCase();
 const say=(t,k)=>/[a-z]/.test(t)?t:t.replace(/[A-Z0-9'’]+/g,(w,at)=>/\d|^([AP]M|[ACEMPH]K?[SD]T|UTC|VFR|IFR)$/.test(w)?w:/^TAFS?$/.test(w)?w.replace('S','s'):DAY.test(w)||k&&!at?cap(w):w.toLowerCase());
 const name=t=>{t=t.replace(/\s+/g,' ').trim();if(/^[A-Z]{3} WATCHES\/WARNINGS/.test(t))return 'Watches, warnings and advisories';const m=/^(.*?) ?(?: \/|\()(.+?)[\/)]?$/.exec(t);return m&&m[1]?say(m[1],1)+' ('+say(m[2])+')':say(t,1)};
 const secs=('\n'+a.txt.replace(/\r/g,'')).split(/\n(?=\.[A-Z])/).slice(1).reduce((o,s)=>{const m=T.exec(s),t=s.split(/\n\$\$/)[0];if(m)o.push({n:name(m[1]),t:t.slice(m[0].length)});else if(o.length)o[o.length-1].t+='\n'+t;return o},[]) // a line that only looks like a title stays in its part
  .map(s=>({n:s.n,t:body(s.t)})).filter(s=>s.t.replace(/([A-Z]+\.\.\.)?\s*none\.?/gi,'').trim());
 const paras=(s,t,c='')=>t.split('\n\n').map((p,i)=>`<p${c}>${i?'':`<b>${esc(s.n)}.</b>${item(p)?'\n':' '}`}${esc(p)}</p>`).join('');
 // the first part with more than a few words is the summary. When it is long, the full discussion starts with all of it
 const first=secs.find(s=>s.t.length>60)||secs[0],long=first&&first.t.length>900,rest=secs.filter(s=>s!==first||long);
 box.hidden=false;box.innerHTML=`<h3>Forecaster notes</h3>`+(first?`${paras(first,long?first.t.slice(0,900).trim()+'…':first.t,' class="rxnote"')}
  ${rest.length?`<details class="rxmorenote"><summary>Read the full discussion</summary>${rest.map(s=>paras(s,s.t)).join('')}</details>`:''}`:'<p class="mut">The forecast office has no discussion out right now.</p>')+
  `<p class="tsrc">Area Forecast Discussion from the National Weather Service office ${esc(a.cwa)}${a.at?', issued '+esc(tf(a.at))+(new Date(a.at).toDateString()!=new Date().toDateString()?' '+esc(new Date(a.at).toLocaleDateString([], {weekday:'short'})):''):''}. Written by forecasters for other forecasters, so it uses weather shorthand.</p>`}

// apply the layers: data loads only for layers that are on, while the map is showing
function apply(only){if(!map)return;const o=k=>!only||only==k;
 for(const k in SVC)if(o(k)&&k!='fronts'){img(k);if(OV[k])oKey(k,KEYS[k]())}
 if(o('fronts'))fronts();note();
 if(o('temps')||o('fcst')||o('snow'))grids();
 if(o('hail'))hail();if(o('eq'))quakes();if(o('fire'))fires();if(o('drought'))drought();if(o('avy'))avy();if(o('avi'))avi();if(o('orb'))orbit();if(o('afd'))afd();
 for(const k in OV)if(!OV[k]){delete OK[k];if(OL[k]&&map.hasLayer(OL[k]))map.removeLayer(OL[k])}
 lk();status()}

// a tap on the map: readings from the grid layers and loops, then what the NOAA layers have at that spot
async function tap(ll,lines){
 if(GD){if(OV.temps){const v=gAt(GD.temp,ll);if(v!=null)lines.push(`<b>Temperature</b> ${deg(v)}`)}
  if(cur&&cur.kind=='grid'&&F[fi]){const h=GD.hrs.find(x=>x.t==F[fi].t);if(h){const v=gAt(cur===LOOPS.temp?h.temp:h.pcp,ll);if(v!=null)lines.push(cur===LOOPS.temp?`<b>Temperature</b> at ${esc(tf(h.t))}: ${deg(v)}`:`<b>Rain</b> in the hour to ${esc(tf(h.t))}: ${v<.005?'none':esc(rainU(v))}`)}}
  if(OV.snow){const v=gAt(GD.snow,ll);if(v!=null)lines.push(`<b>Snow tomorrow</b> ${v<.05?'none':SET.rain=='mm'?(v*2.54).toFixed(1)+' cm':v.toFixed(1)+' in'}`)}}
 if(OV.fronts){const h=FRN.at(map,ll);if(h)lines.push(h)}
 if(OV.avi){const h=TFR.popup(ll,map);if(h)lines.push(h)}
 const pop=L.popup({closeButton:false,maxHeight:300,autoPanPadding:[20,20]}).setLatLng(ll),show=()=>{if(lines.length){pop.setContent(lines.join('<br>'));if(!map.hasLayer(pop))pop.openOn(map)}};
 show();
 const q=(k,f)=>OV[k]&&SVC[k].q!=null?json(SVC[k].u+'/'+SVC[k].q+'/query?geometry='+ll.lng.toFixed(4)+','+ll.lat.toFixed(4)+'&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=false&outFields='+f+'&f=json').then(j=>j.features||[]):Promise.resolve([]);
 const [al,sp,md]=await Promise.allSettled([q('alerts','*'),q('spc','*'),q('md','*')]);
 if(al.status=='fulfilled'){const n=[...new Set(al.value.map(f=>{const a=f.attributes||{};return (a.prod_type||a.event||'')+(a.expiration?' until '+tf(a.expiration):'')}).filter(Boolean))];if(n.length)lines.push('<b>Alerts</b> '+n.map(esc).join('; '))}
 if(sp.status=='fulfilled'){const a=sp.value.map(f=>f.attributes||{}),top=SPCC.map(x=>x[0]).reverse().find(k=>a.some(x=>x.label==k||x.LABEL==k));if(top)lines.push('<b>Storm outlook today</b> '+SPCN[top])}
 if(md.status=='fulfilled'&&md.value.length)md.value.forEach(f=>{const a=f.attributes||{},u=okUrl((String(a.popupinfo||'').match(/https:\/\/[^"'\s<>]+/)||[])[0]);lines.push(`<b>${esc(a.name||'Mesoscale discussion')}</b>${u?` <a href="${esc(u)}" target="_blank" rel="noopener">Read it</a>`:''}`)});
 show()}

// ---------- the layer and loop sheet ----------
const IC={
 fcst:'<path d="M8.5 2v1.6M2.9 4.4 4 5.5M1.4 10H3M14.1 4.4 13 5.5M5.6 12A3.6 3.6 0 1 1 11.8 8.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path fill="currentColor" d="M9.2 21.5a4.1 4.1 0 0 1-.5-8.2 5.6 5.6 0 0 1 10.7-.6 4.45 4.45 0 0 1-.6 8.8Z"/>',
 temps:'<path d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="17" r="2" fill="currentColor"/>',
 alerts:'<path d="M12 3 22 20H2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/>',
 spc:'<path fill="currentColor" d="M6.9 13.5a4.1 4.1 0 0 1-.5-8.2A5.8 5.8 0 0 1 17.3 4.6a4.5 4.5 0 0 1-.2 8.9ZM13.2 14.8 8.6 19.4H11.6L10.2 23.4 15.6 18.2H12.5L14.6 14.8Z"/>',
 md:'<path d="M5 3.5H19A2 2 0 0 1 21 5.5V15.5A2 2 0 0 1 19 17.5H12.5L8 21.5V17.5H5A2 2 0 0 1 3 15.5V5.5A2 2 0 0 1 5 3.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path fill="currentColor" d="M13.2 5.5 8.4 11.3H11.3L10.2 15.6 15.4 9.6H12.4L14.3 5.5Z"/>',
 afd:'<path d="M12 20.5H6A2 2 0 0 1 4 18.5V5A2 2 0 0 1 6 3H15A2 2 0 0 1 17 5V9M8 7.8H13M8 12H11.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path fill="currentColor" d="M13 21.8 13.7 18.2 19.4 12.5 22.3 15.4 16.6 21.1Z"/>',
 fronts:'<path fill="currentColor" d="M1.5 8.7H22.5V11H1.5ZM2 9 5 2.6 8 9ZM9 9 12 2.6 15 9ZM16 9 19 2.6 22 9ZM1.5 19.2H22.5V21.5H1.5ZM2 19.5A3 4 0 0 1 8 19.5ZM9 19.5A3 4 0 0 1 15 19.5ZM16 19.5A3 4 0 0 1 22 19.5Z"/>',
 snow:'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6"/><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6" transform="rotate(60 12 12)"/><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6" transform="rotate(120 12 12)"/><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6" transform="rotate(180 12 12)"/><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6" transform="rotate(240 12 12)"/><path d="M12 12V2M9.3 3.6 12 6.3 14.7 3.6" transform="rotate(300 12 12)"/></g>',
 hail:'<path fill="currentColor" d="M7 12a3.4 3.4 0 0 1-.4-6.8 4.8 4.8 0 0 1 9.2-.8A3.8 3.8 0 0 1 16.4 12Z"/><circle cx="8" cy="16" r="1.8" fill="currentColor"/><circle cx="13" cy="19" r="1.8" fill="currentColor"/><circle cx="17" cy="15.5" r="1.8" fill="currentColor"/>',
 avi:'<path fill="currentColor" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2.5 2v1.5L12 20.5l3.5 1V20L13 18v-5Z"/>',
 orb:'<g fill="currentColor" transform="translate(12 9.5) rotate(-35) scale(.95)"><path d="M-11.5-4H-5V4H-11.5ZM5-4H11.5V4H5ZM-5.5-1H5.5V1H-5.5Z"/><rect x="-3" y="-4.6" width="6" height="9.2" rx="1.8"/></g><path d="M7.5 22C11.5 19.4 17 18.8 22 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 eq:'<path fill="currentColor" d="M10.6 3 1.8 10.8H4.4V19.5H9.4L11 16 8.2 13.2 11.4 9.8 9.6 6.6ZM13.2 3.1 22.2 10.8H19.6V19.5H11.6L13.4 15.7 10.6 13 13.8 9.9 12 6.7Z"/><path d="M2 22H22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 fire:'<path fill="currentColor" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9Z"/>',
 drought:'<circle cx="12" cy="6.6" r="2.7" fill="currentColor"/><path d="M12 1.2V2M6.6 6.6H7.2M16.8 6.6H17.4M8.1 2.7 8.6 3.2M15.9 2.7 15.4 3.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path fill="currentColor" d="M1.5 12.5H6.8L8.4 16 5.4 22.5H1.5ZM8.8 12.5H15.6L13.5 16.3 10 15.4ZM17.6 12.5H22.5V22.5H17L15.2 17.2ZM9.8 17.2 13.6 18.1 15 22.5H7.4Z"/>',
 avy:'<path fill="currentColor" d="M1.5 4.5C4 13 11 19.5 22.5 20.2V22H1.5Z"/><circle cx="8.6" cy="5" r="2" fill="currentColor"/><circle cx="13" cy="10.4" r="2.9" fill="currentColor"/><circle cx="19" cy="13.8" r="2" fill="currentColor"/><circle cx="15.4" cy="4.6" r="1.3" fill="currentColor"/>',
 ltb:'<path fill="currentColor" d="M13.5 2 5 13.5h5.6L9.2 22 19 9.6h-5.8L15.6 2Z"/>',
 cloud:'<path fill="currentColor" d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 9.1 4.5 4.5 0 0 1 17 18Z"/>',
 wind:'<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
 aq:'<path d="M12 2.5V10M12 9 9.6 11.6M12 9 14.4 11.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path fill="currentColor" d="M8.6 7.2C5.4 8.4 2.2 14 2.2 18.6 2.2 21.4 4.6 21.8 7.2 20.9 9.6 20.1 10.4 19 10.4 16.6V14.2L7.8 13 10 10.6V8.4C10 7.4 9.4 6.9 8.6 7.2ZM15.4 7.2C18.6 8.4 21.8 14 21.8 18.6 21.8 21.4 19.4 21.8 16.8 20.9 14.4 20.1 13.6 19 13.6 16.6V14.2L16.2 13 14 10.6V8.4C14 7.4 14.6 6.9 15.4 7.2Z"/>',
 trop:'<path fill="currentColor" fill-rule="evenodd" d="M12 5.8A6.2 6.2 0 1 1 12 18.2 6.2 6.2 0 0 1 12 5.8ZM12 9.7A2.3 2.3 0 1 0 12 14.3 2.3 2.3 0 0 0 12 9.7Z"/><path fill="currentColor" d="M5.8 12C5.6 5.4 11 1.4 19 1.6 16 3 14.4 4.4 13.6 6.4ZM18.2 12C18.4 18.6 13 22.6 5 22.4 8 21 9.6 19.6 10.4 17.6Z"/>'};
const FIRE='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff7a1a" stroke="#3a1300" stroke-width="1.2" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9Z"/><path fill="#ffd34d" d="M12 13c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1.5 1.5-2.5 3-5Z"/></svg>';
const SATI='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#fff" stroke="#10151c" stroke-width="1"><rect x="9" y="9" width="6" height="6" rx="1"/><rect x="1.5" y="10" width="6" height="4"/><rect x="16.5" y="10" width="6" height="4"/></g></svg>';
// old: lightning, clouds, wind, air quality and hurricanes keep their place in the page code; the rest are this file's
const ROWS=[['Weather',[['fcst','Forecast','Today\'s high and low'],['temps','Temperatures','Right now, across the map'],['wind','Winds','Streaks that follow the wind'],
  ['cloud','Clouds','Latest satellite picture'],['aq','Air quality','US index, a model estimate'],['ltb','Lightning','Strikes in the last 30 minutes'],['snow','Snow tomorrow','Forecast snowfall']]],
 ['Warnings and outlooks',[['alerts','Weather alerts','Warnings and watches, US'],['spc','Storm outlook','Today\'s severe storm risk, US'],
  ['md','Mesoscale discussions','Where storms may form soon, US'],['afd','Forecaster notes','From your local NWS office, US'],
  ['fronts','Fronts','Fronts, highs and lows, North America'],['hail','Hail','Reports in the last 24 hours, US'],['trop','Hurricanes','Storms and forecast cones']]],
 ['More',[['avi','Aviation','TFRs and controlled airspace, US'],['orb','Orbital tracking','The ISS and Tiangong, live'],['eq','Earthquakes','Last 24 hours, worldwide'],
  ['fire','Wildfires','Burning now, US'],['drought','Droughts','This week\'s Drought Monitor, US'],['avy','Avalanche danger','Today\'s danger, US']]]];
const isOld=k=>['wind','cloud','aq','trop','ltb'].includes(k);
const isOn=k=>k=='ltb'?ltOnGet():isOld(k)?!!LY[k]:!!OV[k];
function ltOnGet(){try{return ltOn}catch(e){return false}}
function rowStatus(k){let t='';try{t=k=='ltb'?$('lk').textContent:isOld(k)?lyKey[k]||'':OK[k]||''}catch(e){}return String(t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}
function sheetHTML(){
 return `<div class="rxtabs" role="tablist"><button role="tab" id="rxtL" aria-controls="rxLoops">Loops</button><button role="tab" id="rxtM" aria-controls="rxMap">Map layers</button></div>
 <div id="rxLoops" role="tabpanel" aria-labelledby="rxtL"><div class="rxcards" role="radiogroup" aria-label="Loop">${LK.map(k=>`<button class="rxcard" role="radio" data-k="${k}">${thumb(k)}<b>${esc(LOOPS[k].name)}</b><small>${esc(LOOPS[k].desc)}</small></button>`).join('')}</div></div>
 <div id="rxMap" role="tabpanel" aria-labelledby="rxtM">${ROWS.map(([h,rs])=>`<h3>${h}</h3><div class="rxrows">${rs.map(([k,n,ds])=>`<button class="rxrow" role="switch" ${k=='ltb'?'id="ltb"':isOld(k)?`data-l="${k}"`:`data-o="${k}"`} data-r="${k}"><span class="rxic"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg></span><span class="rxrt"><b>${n}</b><small>${ds}</small><small class="rxst" data-st="${k}"></small></span><span class="rxsw" aria-hidden="true"></span></button>`).join('')}</div>`).join('')}
  <h3>Map style</h3><div class="bm" role="radiogroup" aria-label="Map color"><button role="radio" data-b="streets">Streets</button><button role="radio" data-b="light">Light</button><button role="radio" data-b="dark">Dark</button><button role="radio" data-b="sat">Satellite</button></div></div>`}
function status(){d.querySelectorAll('#rxd [data-r]').forEach(b=>{const k=b.dataset.r,o=isOn(k);b.setAttribute('aria-checked',o);const s=b.querySelector('.rxst');s.textContent=o?rowStatus(k):''})}
function tab(m){const L1=m!='map';$('rxtL').setAttribute('aria-selected',L1);$('rxtM').setAttribute('aria-selected',!L1);$('rxLoops').hidden=!L1;$('rxMap').hidden=L1;$('rxtL').tabIndex=L1?0:-1;$('rxtM').tabIndex=L1?-1:0}
function openSheet(m){const dl=$('rxd');tab(m);d.querySelectorAll('#rxLoops [data-k]').forEach(b=>b.setAttribute('aria-checked',LOOPS[b.dataset.k]===cur));status();if(!dl.open)dl.showModal()}

// ---------- the forecast sheet under the map ----------
const RING_R=30; // the color runs along the ring in short arcs from the low, bottom left, to the high, bottom right
function ring(t,lo,hi){const C=2*Math.PI*RING_R,a=C*.75,p=Math.max(0,Math.min(1,(t-lo)/((hi-lo)||1))),ang=(135+270*p)*Math.PI/180,x=40+RING_R*Math.cos(ang),y=40+RING_R*Math.sin(ang);
 return `<svg class="rxring" viewBox="0 0 80 80" aria-hidden="true">
 <circle cx="40" cy="40" r="${RING_R}" fill="none" stroke="var(--track)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${a.toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 40 40)"/>
 <g class="rxc" fill="none" stroke-width="7">${Array.from({length:24},(_,k)=>{const at=q=>{const r=(135+270*q)*Math.PI/180;return (40+RING_R*Math.cos(r)).toFixed(2)+' '+(40+RING_R*Math.sin(r)).toFixed(2)};return `<path d="M${at(k/24)}A${RING_R} ${RING_R} 0 0 1 ${at(Math.min(1,(k+1.15)/24))}" stroke="${col(lo+(hi-lo)*(k+.5)/24)}"${k&&k<23?'':' stroke-linecap="round"'}/>`}).join('')}</g>
 <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="var(--tx)" stroke="var(--onsolid)" stroke-width="2"/>
 <text x="40" y="47" text-anchor="middle" font-size="21" font-weight="600" fill="currentColor">${deg(t)}</text>
 <text x="14" y="77" text-anchor="middle" font-size="9" fill="currentColor" opacity=".8">L</text><text x="66" y="77" text-anchor="middle" font-size="9" fill="currentColor" opacity=".8">H</text></svg>`}
const arrow=(from,sz)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${from+180}deg)"><path fill="currentColor" d="M12 3 18 19 12 15.5 6 19Z"/></svg>`;
function summary(){const box=$('rxsum');if(!box)return;
 if(!W){box.innerHTML=`<div class="rxhd"><button class="rxpl" data-loc>${esc(loc.name)}<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button></div><p class="mut" style="margin:4px 2px 8px">${noFx?'The forecast did not load. <button type="button" class="lk2" data-do="reload">Try again</button>':'Loading the forecast…'}</p>`;return}
 const c=W.current,h=W.hourly,dd=W.daily,n=Math.min(24,h.time.length-I),T24=h.temperature_2m.slice(I,I+n);
 let hiK=I,loK=I;for(let k=I+1;k<I+n;k++){if(h.temperature_2m[k]>h.temperature_2m[hiK])hiK=k;if(h.temperature_2m[k]<h.temperature_2m[loK])loK=k}
 const lo=Math.min(dd.temperature_2m_min[T],...T24),hi=Math.max(dd.temperature_2m_max[T],...T24),ps=h.precipitation_probability.slice(I,I+12).filter(v=>v!=null),pp=ps.length?Math.max(...ps):null;
 const day=k=>{const dn=new Date(dd.time[k]+'T12:00');return `<div class="rxday"><small>${dn.toLocaleDateString([], {weekday:'short'}).toUpperCase()}</small>${wi(dd.weather_code[k],1,26,1)}<span><b>${deg(dd.temperature_2m_max[k])}</b> ${deg(dd.temperature_2m_min[k])}</span></div>`};
 box.innerHTML=`<div class="rxhd"><button class="rxpl" data-loc><span class="sr">Change location, now </span>${esc(loc.name)}<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button>${AL.length?`<button class="rxal" data-more>${AL.length==1?esc(AL[0].event):AL.length+' alerts'}</button>`:''}</div>
 <div class="rxs1"><div class="rxnow" role="img" aria-label="Now ${deg(c.temperature_2m)}, ${WC(c.weather_code,c.is_day)[1]}. Low ${deg(h.temperature_2m[loK])} at ${hf(h.time[loK])}, high ${deg(h.temperature_2m[hiK])} at ${hf(h.time[hiK])}">${ring(c.temperature_2m,lo,hi)}</div>
  <div class="rxhl"><span class="rxpill"><b>${deg(h.temperature_2m[hiK])}</b> ${hf(h.time[hiK])}</span><span class="rxpill"><b>${deg(h.temperature_2m[loK])}</b> ${hf(h.time[loK])}</span></div>
  <div class="rxcn">${wi(c.weather_code,c.is_day,30,1)}<span>${DROP}${pct(pp)}<span class="sr"> chance of rain in the next 12 hours</span></span></div>
  ${T+1<dd.time.length?day(T+1):''}${T+2<dd.time.length?day(T+2):''}</div>`}
function details(){const box=$('rxdet');if(!box)return;if(!W){box.innerHTML=DGR.rowsHTML()+'<p class="mut">The rest comes with the forecast.</p>';return} // never the last place's weather
 const c=W.current,h=W.hourly,dd=W.daily,i=I,aq=AQ&&AQ.us_aqi!=null?AQ.us_aqi:null,uv=h.uv_index[i],vis=(c.visibility??0)/1609.34,m=moon(),pr=c.pressure_msl*.02953;
 // alerts
 const al=DGR.rowsHTML(); // warnings, lightning and what could not be checked: the open panel covers the block at the top
 // air quality on the EPA scale, 0 to 300
 const aqh=aq==null?'':`<h3>Air quality</h3><div class="rxaq"><b>${aq}</b><span>${esc(WXL.aqBand(aq)[1])}</span></div><div class="rxbar rxc" style="background:linear-gradient(90deg,${WXL.AQB.slice(0,5).map(([,,cc],k)=>`rgb(${cc}) ${k*20+10}%`).join(',')})"><i style="left:${Math.min(100,aq/300*100)}%"></i></div>`;
 // next 24 hours
 const N=Math.min(24,h.time.length-i);let hr='';for(let k=0;k<N;k++){const j=i+k;hr+=`<div><small>${k?hf(h.time[j]):'Now'}</small>${wi(h.weather_code[j],h.is_day[j],26,1)}<b>${deg(h.temperature_2m[j])}</b><span class="mut">${(h.precipitation_probability[j]||0)>=20?h.precipitation_probability[j]+'%':'&nbsp;'}</span><span class="rxw">${h.wind_direction_10m[j]==null?'':arrow(h.wind_direction_10m[j],14)}${spd(h.wind_speed_10m[j])}</span></div>`}
 // 10 days: a line chart of highs and lows, then the list
 const ks=dd.time.map((_,k)=>k).slice(T,T+10).filter(k=>dd.temperature_2m_max[k]!=null),hs=ks.map(k=>dd.temperature_2m_max[k]),ls=ks.map(k=>dd.temperature_2m_min[k]),mx=Math.max(...hs),mn=Math.min(...ls),cw=44,H0=110,y=v=>14+(mx-v)/((mx-mn)||1)*(H0-34);
 const line=(a,cl)=>`<path d="${a.map((v,k)=>(k?'L':'M')+(k*cw+cw/2)+' '+y(v).toFixed(1)).join('')}" fill="none" stroke="${cl}" stroke-width="2.5" stroke-linejoin="round"/>`+a.map((v,k)=>`<circle cx="${k*cw+cw/2}" cy="${y(v).toFixed(1)}" r="3" fill="${cl}"/><text x="${k*cw+cw/2}" y="${(y(v)+(cl=='var(--lo)'?15:-7)).toFixed(1)}" text-anchor="middle" font-size="11" fill="currentColor">${deg(v)}</text>`).join('');
 const chart=`<div class="strip rxch" tabindex="0" role="img" aria-label="Highs and lows for the next ${ks.length} days"><svg width="${ks.length*cw}" height="${H0+18}" viewBox="0 0 ${ks.length*cw} ${H0+18}" aria-hidden="true">${line(hs,'var(--warn)')}${line(ls,'var(--lo)')}${ks.map((k,j)=>`<text x="${j*cw+cw/2}" y="${H0+14}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".8">${j?new Date(dd.time[k]+'T12:00').toLocaleDateString([], {weekday:'short'}):'Today'}</text>`).join('')}</svg></div>`;
 const gl=Math.min(...ls),gs=(Math.max(...hs)-gl)||1;
 const list=ks.map(k=>{const l=dd.temperature_2m_min[k],hh=dd.temperature_2m_max[k],dn=new Date(dd.time[k]+'T12:00');
  return `<div class="rxdr" role="listitem"><span>${k==T?'Today':dn.toLocaleDateString([], {weekday:'short'})}</span>${wi(dd.weather_code[k],1,22,1)}<span class="mut">${DROP}<span>${dd.precipitation_probability_max[k]??0}%${fallS(dayFall(W,dd.time[k])).slice(0,1).map(x=>`<small>${x}</small>`).join('')}</span></span><span class="mut">${deg(l)}</span><div class="rg"><i class="rxc" style="left:${(l-gl)/gs*100}%;right:${100-(hh-gl)/gs*100}%;background:linear-gradient(90deg,${col(l)},${col(hh)})"></i></div><span>${deg(hh)}</span></div>`}).join('');
 const tile=(k,v,s)=>`<div role="listitem"><small>${k}</small><b>${v}</b>${s?`<span>${s}</span>`:''}</div>`;
 box.innerHTML=(al?`<h3>Alerts</h3>${al}`:'')+aqh+`<div id="rxnext"></div>
 <h3>Next 24 hours</h3><div class="strip rxhr" tabindex="0" role="group" aria-label="Hourly forecast, scrolls sideways"><div>${hr}</div></div>
 <h3>Next ${ks.length} days</h3>${chart}<div class="p rxdl"><div class="list" role="list">${list}</div></div>
 <h3>Details</h3><div class="rxgrid" role="list">
 ${tile('Feels like',deg(c.apparent_temperature))}${tile('Pressure',c.pressure_msl==null?'Unknown':SET.pres=='hPa'?r0(c.pressure_msl)+' hPa':pr.toFixed(2)+' inHg',c.pressure_msl==null?'not in this forecast':'')}
 ${tile('Humidity',pct(c.relative_humidity_2m))}${tile('Dew point',deg(c.dew_point_2m))}
 ${c.wind_speed_10m==null?tile('Wind','Unknown','not in this forecast'):tile('Wind',spdU(c.wind_speed_10m),c.wind_direction_10m==null?'':'from '+dir(c.wind_direction_10m))}${c.wind_gusts_10m==null?tile('Gusts','Unknown','not in this forecast'):tile('Gusts',spdU(c.wind_gusts_10m))}
 ${c.visibility==null?tile('Visibility','Unknown','not in this forecast'):tile('Visibility',(vis>=10?r0(vis):vis.toFixed(1))+' mi')}${tile('Air quality',aq==null?'–':aq,aq==null?'':esc(WXL.aqBand(aq)[1]))}
 ${uv==null?tile('UV index','Unknown','not in this forecast'):tile('UV index',uv<1?'0':r0(uv),uv<3?'Low':uv<6?'Moderate':uv<8?'High':uv<11?'Very high':'Extreme')}${m?tile('Moon',m.name):''}
 ${tile('Sunrise',tf(dd.sunrise[T]))}${tile('Sunset',tf(dd.sunset[T]))}</div>`;
 next2()}
// the next 2 hours of rain, every 15 minutes: a separate small request, only while the details are open
async function next2(){const box=$('rxnext');if(!box||!W||$('rxmore').hidden)return;const key=(+loc.lat).toFixed(2)+','+(+loc.lon).toFixed(2);
 if(!OD.m15||OD.m15.key!=key||Date.now()-OD.m15.t>10*6e4){
  try{const j=await json('https://api.open-meteo.com/v1/forecast?latitude='+(+loc.lat).toFixed(3)+'&longitude='+(+loc.lon).toFixed(3)+'&minutely_15=precipitation&forecast_minutely_15=8&precipitation_unit=inch&timezone=auto&timeformat=unixtime');
   const m=j.minutely_15;if(!m||!m.time)throw 0;const now=Date.now()/1e3-900;const k=Math.max(0,m.time.findIndex(t=>t>=now));
   OD.m15={key,t:Date.now(),v:m.precipitation.slice(k,k+8),tt:m.time.slice(k,k+8)}}catch(e){OD.m15={key,t:Date.now(),err:1}}}
 const x=OD.m15,b=$('rxnext');if(!b)return;if(x.err||!x.v.length){b.innerHTML='';return}
 const mx=Math.max(.04,...x.v),h=W.hourly,cn=W.current.weather_code,at=t=>{const s=new Date((t+(W.utc_offset_seconds||0))*1e3).toISOString().slice(0,13)+':00',k=h.time.indexOf(s);return k<0?0:h.weather_code[k]||0},W1=.001,f=x.v.findIndex(v=>v>=W1),wn=cn>=51||x.v[0]>=W1,any=f>=0||wn,
  word=wn?wetWord(cn>=51?cn:at(x.tt[0])):any?wetWord(at(x.tt[f])):'',top=Math.max(...x.v)*4; // light drizzle is about 0.01 in an hour, a quarter of that in each bar
 b.innerHTML=`<h3>Next 2 hours</h3><div class="p rx2"><p>${any?word+(wn?' now':' starting around '+esc(tf(x.tt[f]*1e3)))+(top>=.005?', up to '+esc(rainU(top))+(word=='Snow'?' of water':'')+' an hour.':', very light.'):'No rain expected in the next 2 hours.'}</p>
  <div class="rx2b" aria-hidden="true">${x.v.map((v,k)=>`<div><i style="height:${Math.max(2,v/mx*100)}%"></i><small>${k%2?'':esc(hf(x.tt[k]*1e3))}</small></div>`).join('')}</div></div>`}
function srcs(){const b=$('rxsrc');if(b)b.innerHTML=`${BK.on()?'Backup forecast from the US National Weather Service, because the usual one did not answer.':'Forecast from Open-Meteo.'} Alerts and forecaster notes from the US National Weather Service. Loop: ${esc(cur?cur.attr||'Open-Meteo forecast model':'')}. Each map layer names its source in the key above.`}
function expand(x){const s=$('rxs'),m=$('rxmore'),g=$('rxGrip');if(x==null)x=m.hidden;m.hidden=!x;g.setAttribute('aria-expanded',x);g.querySelector('.sr').textContent=x?'Hide details':'Show details';
 d.documentElement.classList.toggle('rxopen',x);if(x){details();afd();srcs();s.scrollTop=0}}
// pull the sheet up or down by its handle or its summary; a short tap on the handle toggles it
function drag(){const s=$('rxs');let y0=null,moved=0;
 s.addEventListener('pointerdown',e=>{if(e.target.closest('button:not(#rxGrip),a,input,summary,.strip')||(!$('rxmore').hidden&&s.scrollTop>0))return;y0=e.clientY;moved=0});
 s.addEventListener('pointermove',e=>{if(y0==null)return;const dy=e.clientY-y0;if(Math.abs(dy)>8)moved=1;if(dy<-40&&$('rxmore').hidden){y0=null;expand(true)}else if(dy>50&&!$('rxmore').hidden){y0=null;expand(false)}});
 const end=()=>{y0=null};s.addEventListener('pointerup',end);s.addEventListener('pointercancel',end);
 $('rxGrip').addEventListener('click',e=>{if(moved){moved=0;return}expand()});
 d.addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('rxmore').hidden&&on()&&!d.querySelector('dialog[open]'))expand(false)})}

// ---------- start ----------
let started=0,mvT,gT;
function init(){
 if(started)return;started=1;
 {const s=store('ov')||{};for(const k in ODEF)if(typeof s[k]=='boolean')OV[k]=s[k]}
 const dl=$('rxd');dl.querySelector('.rxbody').innerHTML=sheetHTML();
 dl.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{setLoop(b.dataset.k);dl.close()});
 dl.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const k=b.dataset.o;OV[k]=!OV[k];store('ov',OV);apply(k);status()});
 $('rxtL').onclick=()=>tab('loops');$('rxtM').onclick=()=>tab('map');
 dl.querySelector('.rxtabs').onkeydown=e=>{if(/Arrow(Left|Right)/.test(e.key)){const m=$('rxLoops').hidden?'loops':'map';tab(m);(m=='map'?$('rxtM'):$('rxtL')).focus()}};
 $('rxLoop').onclick=()=>openSheet('loops');$('rxLay').onclick=()=>openSheet('map');
 $('rxnt').onclick=noteTap;
 $('rxHome').onclick=()=>home(Math.max(map?map.getZoom():8,7));
 $('play').onclick=()=>play(!playing);
 $('rng').oninput=e=>{play(false);showF(+e.target.value)};
 d.addEventListener('click',e=>{const b=e.target.closest('#rxsum [data-loc]');if(b)$('locBtn').click();if(e.target.closest('#rxsum [data-more]'))expand(true)});
 drag();play(false);
 const k=store('loop');cur=LOOPS[k]||LOOPS.radar;bar()}
// called by the page once the map exists
// Follow the map (a setting): after the person drags the map, the place becomes the spot under the cross
let fT,fDrag=0,fSeq=0;
const fOn=()=>typeof SET!='undefined'&&SET.follow=='on';
// The cross has one spot on the screen, set in app.css. Nothing the panel does moves it, so everything here asks the cross itself where it is.
function fPoint(){const x=$('rxX').getBoundingClientRect(),m=map.getContainer().getBoundingClientRect();return L.point(x.left+x.width/2-m.left,x.top+x.height/2-m.top)}
function cross(){const x=$('rxX');if(x&&map)x.toggleAttribute('hidden',!(fOn()&&on()))}
// moves the map so that a place lies under the cross; the map stays put when it is there already
let spot,spotSize;
function put(l,z){if(z==null)z=map.getZoom();const p=fPoint();spot=l;spotSize=map.getSize();
 if(z!=map.getZoom()||map.latLngToContainerPoint(l).distanceTo(p)>1)map.setView(map.unproject(map.project(l,z).subtract(p).add(spotSize.divideBy(2)),z),z,{animate:false})}
// remembers what is under the cross, so that turning the phone or opening the tab again puts the same place back there
function mark(){if(on()&&spotSize&&map.getSize().equals(spotSize))spot=map.containerPointToLatLng(fPoint())}
const ll=(v,p,n)=>Math.abs(v).toFixed(2)+'°'+(v>=0?p:n);
async function follow(){if(!fOn()||!map||!on())return;
 const c=map.containerPointToLatLng(fPoint());if(G.WXL&&WXL.miles(loc.lat,loc.lon,c.lat,c.lng)<1)return;
 const l={lat:+c.lat.toFixed(4),lon:+c.lng.toFixed(4),name:ll(c.lat,'N','S')+', '+ll(c.lng,'E','W'),f:1},n=++fSeq;
 G.followLoc(l);
 try{const g=await fetch('https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat='+(+l.lat).toFixed(3)+'&lon='+(+l.lon).toFixed(3)).then(r=>r.json()),a=g.address||{};
  const nm=[a.city||a.town||a.village||a.hamlet||a.suburb||a.municipality||a.county,a.state||a.country].filter(Boolean).join(', ');
  if(!nm||n!=fSeq||loc!==l)return;l.name=nm;store('loc',l);showName(nm);$('h1').textContent='Weather for '+nm;summary()}catch(e){}}
function start(){init();FRN.on(()=>{if(map)fronts()});setInterval(keep,6e4);map.on('zoomend',()=>{if(OV.fronts)fronts()});
 map.on('zoomstart',()=>{if(playing)play(false)});
 map.on('dragstart',()=>{fDrag=1;clearTimeout(fT)});
 map.on('moveend',()=>{if(!fDrag)return;fDrag=0;clearTimeout(fT);fT=setTimeout(follow,600)});
 map.on('moveend',mark);map.on('resize',()=>{if(on()&&spot)put(spot)});cross();
 map.on('moveend',()=>{clearTimeout(mvT);mvT=setTimeout(()=>{if(!on())return;grids();if(OV.fire)fires();if(OV.avi)avi()},450)}); // as long as the wind layer waits in app.js, so that both can share one request
 wxMaps().catch(()=>{}).then(()=>{bar();setLoop(store('loop')||'radar');G.clouds&&G.clouds()}); /* the cloud layer uses the same list of pictures */apply();summary()}
// the page's forecast changed (new place or refresh)
function data(){summary();if(!$('rxmore').hidden){details();afd()}if(map&&on()){bar();if(OV.afd)afd();fresh()}}
function shown(v){d.documentElement.classList.toggle('rx',v);cross();if(!v){play(false);d.documentElement.classList.remove('rxopen')}else if(map){const l=spot;map.invalidateSize();if(l)put(l);apply();fresh()}}
function redraw(){cross();bar();if(F.length)showF(fi);summary();if(!$('rxmore').hidden)details();apply()}
// the keys of this file's layers that are on, for the page's key list
function keys(){return Object.keys(OK).filter(k=>OV[k]&&OK[k]).map(k=>OK[k])}
// the place under the cross; while another tab is open there is nothing to measure, so shown() does it when the map is back
function home(z){if(!map)return;if(z==null)z=map.getZoom();const l=L.latLng(loc.lat,loc.lon);
 if(on())put(l,z);else{spot=l;map.setView(l,z,{animate:false})}cross()}
G.RX={init,keep,keys,home,start,data,shown,redraw,tap,status,expand,setLoop,openSheet,LOOPS,OV};
})(typeof window!='undefined'?window:globalThis);
