const $=id=>document.getElementById(id),LW='https://api.librewxr.net',r0=Math.round;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Buttons say what they do in data-do ("name argument argument") and forms in data-form; the page has no code inside its HTML, so the browser can refuse any that turns up there.
const DO={},FORM={};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b||b.disabled)return;const [k,...a]=b.dataset.do.split(' ');if(Object.hasOwn(DO,k))DO[k](...a)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.form;if(f&&Object.hasOwn(FORM,f))FORM[f](e.target)});
// one sheet for every short task (sports, plans, calendar, the hourly table) and one small one for the (i) notes, which can open on top of it
function sheet(title,html,keep,close='Done'){const d=$('sht'),same=d.open&&keep&&d.dataset.k==keep,f=same&&document.activeElement?.dataset?.k,y=same?d.scrollTop:0;$('shtH').textContent=title;$('shtB').innerHTML=html;d.querySelector('.done').textContent=close;d.dataset.k=keep||'';if(!d.open)d.showModal();d.scrollTop=y;
 if(f)[...d.querySelectorAll('[data-k]')].find(x=>x.dataset.k==f)?.focus({preventScroll:true})}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
// Settings: the look, units, clock, the tab the app opens on, motion and the drone's wind limits. Kept on the phone; each choice applies at once.
const SUNV=['auto','dawn','day','night'],SDEF={look:'sky',temp:'F',wind:'mph',rain:'in',pres:'inHg',clock:'12',tab:'today',motion:'full',text:'m',drone:'mid',vsky:'live',vchart:'sectional',vtopo:'quad',vsea:'harbor',vnight:'red',vfly:'auto',vfrogd:'auto',vplains:'auto',vlaunch:'auto',vchair:'auto',vabove:'auto',viso:'auto',field:'wheat',windfx:'move',icon:'classic',follow:'off',dusk:'off',aptday:'off'},
 SOK={look:['sky','chart','topo','sea','night','fly','frogd',...SCENES],vplains:SUNV,vlaunch:SUNV,vchair:SUNV,vabove:SUNV,viso:SUNV,field:['wheat','grass','corn','sunflower'],vfly:['auto','dawn','day','night'],vfrogd:['auto','dawn','day','night','photo'],vsky:['live', 'golden', 'twilight', 'aurora'],vchart:['sectional', 'ifr', 'tac', 'nightops'],vtopo:['quad', 'desert', 'alpine', 'forest'],vsea:['harbor', 'admiralty', 'deep', 'arctic'],vnight:['red', 'amber', 'green', 'dim'],windfx:['move','still'],follow:['off','on'],dusk:['off','on'],aptday:['off','on'],icon:['classic','sky','golden','aurora','storm','chart','topo','sea','night'],temp:['F','C'],wind:['mph','kmh','kt','ms'],rain:['in','mm'],pres:['inHg','hPa'],clock:['12','24'],tab:['today','acts','drone','radar'],motion:['full','calm'],text:['m','l','xl'],drone:['small','mid','large','own','neo','neo2','flip','mini2se','mini3','mini4','mini5','avata2','air3','air3s','mavic3','mavic4']};
let SET=(s=>{if(s&&s.look=='frog'){s.look='frogd';s.vfrogd='photo'}if(s&&s.tab=='hourly')s.tab='today';const o={...SDEF};for(const k in SDEF)if(s&&SOK[k].includes(s[k]))o[k]=s[k];return o})(store('set'));
// Units. The forecast always arrives in °F, mph and inches; these turn a value into the chosen unit only where it is shown, so the drone rules and every threshold keep working in one set of units.
const WU={mph:[1,'mph'],kmh:[1.609344,'km/h'],kt:[.868976,'kn'],ms:[.44704,'m/s']};
// a value that is missing shows as a dash, because null would count as 0
const deg=f=>f==null?'–':r0(SET.temp=='C'?(f-32)*5/9:f)+'°',su=()=>WU[SET.wind][1],spd=m=>m==null?'–':r0(m*WU[SET.wind][0]),spdU=m=>m==null?'unknown':spd(m)+' '+su(),pct=v=>v==null?'–':v+'%';
const rainU=i=>SET.rain=='mm'?(i*25.4).toFixed(1)+' mm':i.toFixed(2)+' in',rainS=i=>SET.rain=='mm'?(i*25.4).toFixed(1)+'mm':i.toFixed(2)+'″';
// snow on the ground, in inches or centimeters: to the half below 3 inches and whole above, because no forecast knows it closer
const snowN=i=>{const v=SET.rain=='mm'?i*2.54:i;return v<.1?'under 0.1':v<1?v.toFixed(1):v<3?String(r0(v*2)/2):String(r0(v))},snowU=i=>snowN(i)+(SET.rain=='mm'?' cm':' in'),snowS=i=>snowN(i).replace('under ','<')+(SET.rain=='mm'?'cm':'″');
window.spdU=spdU; // the hurricane center in layers.js uses it too
// a place read back from storage or from a search: only a latitude, a longitude and a name
// the place button: the town in bold, the state or country small under it. A named spot (l) has the nearest town there
function showName(n,l){const e=$('locName'),spot=l&&l.s,c=spot?-1:String(n).indexOf(','),t=spot?SPOTS.sub(l):c>0?n.slice(c+1).trim():'',b=document.createElement('b'),m=document.createElement('small'),q=document.createElement('span');b.textContent=c>0?n.slice(0,c):n;q.className='sr';q.textContent=', ';m.textContent=t;e.classList.toggle('sp',!!spot);e.replaceChildren(b,...(t?[q,m]:[]));SPOTS.draw()}
// s: the person named it (spots.js), near: the town by it
function place(l){return l&&typeof l=='object'&&isFinite(l.lat)&&isFinite(l.lon)&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180?{lat:+l.lat,lon:+l.lon,name:String(l.name||'Your place').slice(0,l.s?30:120),...(l.f?{f:1}:{}),...(l.s?{s:1}:{}),...(typeof l.near=='string'&&l.near.trim()?{near:l.near.trim().slice(0,80)}:{})}:null}
const savedLocs=()=>{const a=store('locs');return Array.isArray(a)?a.map(place).filter(Boolean):[]};
// START is what the app shows before anybody has picked a place, and after the last one was deleted. It is not saved ('loc' is empty then), and the lists don't show it
const START={lat:34.0522,lon:-118.2437,name:'Los Angeles, California'};
let loc=place(store('loc'))||{...START};
let W,AQ,AL=[],SATS=null,KP=null,I=0,T=1,map,mk;

const D=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'],dir=d=>d==null?'':D[r0(d/22.5)%16];
// WMO weather code -> [icon kind, label]
function WC(c,day=1){
 const [k,tx]=c==null?['none','Not known']:c==0?['clear','Sunny']:c<=2?['partly','Partly cloudy']:c==3?['cloud','Cloudy']:c<=48?['fog','Fog']:c<=55?['drizzle','Drizzle']:c<=57?['ice','Freezing drizzle']:c<=65?['rain','Rain']:c<=67?['ice','Freezing rain']:c<=77?['snow','Snow']:c==79?['ice','Sleet']:c<=82?['rain','Showers']:c<=86?['snow','Snow showers']:['storm','Thunderstorms'];
 return [k,!day&&c==0?'Clear':tx]}
const isSnow=c=>c>=71&&c<=77||c==85||c==86,isIce=c=>c==56||c==57||c==66||c==67||c==79; // 79: sleet, which only the backup forecast names
// what a weather code falls as, in words. "Rain" also stands for an hour that has a chance and a dry sky
const wetWord=c=>c>=95?'Thunderstorms':isIce(c)?WC(c)[1]:isSnow(c)?'Snow':c>=51&&c<=55?'Drizzle':'Rain';
// Weather icons are drawn here, not emoji, so they look the same on every phone and follow the page colours.
const CLOUD='<path fill="currentColor" d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 9.1 4.5 4.5 0 0 1 17 18Z"/>',
 SUN='<g fill="var(--sun)" stroke="var(--sun)" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.4" stroke="none"/>'+[0,45,90,135,180,225,270,315].map(a=>`<path d="M12 2.2v2.4" transform="rotate(${a} 12 12)"/>`).join('')+'</g>',
 MOON='<path fill="currentColor" d="M20 14.6A8.6 8.6 0 1 1 9.4 4 6.9 6.9 0 0 0 20 14.6Z"/>',
 UP='<g transform="translate(0 -3)">'+CLOUD+'</g>',
 ART={clear:d=>d?SUN:MOON,partly:d=>`<g transform="translate(-1.5 -2.5) scale(.66)">${d?SUN:MOON}</g><g transform="translate(4.4 5.2) scale(.8)">${CLOUD}</g>`,cloud:()=>CLOUD,none:()=>'<path d="M6 12h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  fog:()=>'<path d="M4 8h16M7 12.5h13M4 17h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  drizzle:()=>UP+'<path d="M9.5 18l-1 2.6M15 18l-1 2.6" fill="none" stroke="var(--lo)" stroke-width="2" stroke-linecap="round"/>',
  rain:()=>UP+'<path d="M8 17.8l-1.6 4M12.6 17.8l-1.6 4M17.2 17.8l-1.6 4" fill="none" stroke="var(--lo)" stroke-width="2" stroke-linecap="round"/>',
  ice:()=>UP+'<path d="M8.6 17.8l-1.6 4" fill="none" stroke="var(--lo)" stroke-width="2" stroke-linecap="round"/><path d="M15.500 17v6M12.900 18.500l5.200 3M18.100 18.500l-5.200 3" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/>',
  snow:()=>UP+'<g fill="currentColor"><circle cx="7.6" cy="19.4" r="1.3"/><circle cx="12.3" cy="21.3" r="1.3"/><circle cx="17" cy="19.4" r="1.3"/></g>',
  storm:()=>UP+'<path fill="var(--sun)" d="M13.2 14.4l-4 5h3L10.6 23.6l5-5.6h-3l1.6-3.6Z"/>'};
// label given: the icon stands alone and is named; no label: text sits beside it and the icon is hidden from screen readers
function wi(code,day,sz,label){const [k,tx]=WC(code,day);return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" ${label?`role="img" aria-label="${tx}"`:'aria-hidden="true"'} style="flex:none">${ART[k](day)}</svg>`}
const DROP='<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path fill="var(--lo)" d="M12 2.5s7 7.4 7 12.3a7 7 0 0 1-14 0C5 9.9 12 2.5 12 2.5Z"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg>',PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

// clock: 12-hour (3pm, 3:05 pm) or 24-hour (15:00, 15:05), from Settings
const H=()=>SET.clock=='24'?{hourCycle:'h23'}:{hour12:true};
const hf=t=>SET.clock=='24'?new Date(t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):new Date(t).toLocaleTimeString([], {hour:'numeric',hour12:true}).toLowerCase().replace(' ','');
const tf=t=>new Date(t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',...H()}).toLowerCase();
const tz=d=>d?d.toLocaleTimeString([], {timeZone:W.timezone,hour:'numeric',minute:'2-digit',...H()}).toLowerCase():'not today';
window.tf=tf;
const dur=m=>{const n=r0(m/6e4),a=Math.floor(n/60),b=n%60;return a?a+'h '+b+'m':b+(b==1?' minute':' minutes')};
const col=t=>`hsl(${Math.max(0,Math.min(220,(100-t)/70*220))},75%,52%)`;
const kv=(k,v,note)=>`<div class="kv" role="listitem"><span>${k}</span><span class="v"><b>${v}</b>${note?` <small>${note}</small>`:''}</span></div>`;
const FLY=['Good to fly','Use caution','Not recommended'];

// Drone go/no-go. Units: mph, miles, inches, °F. Wind limits depend on the drone size picked in Settings; Mid-size is the original Drone tab's.
// c: caution above, x: not recommended above, each as [wind at 33 ft, gusts, wind at 400 ft] in mph
const LIMS={small:{c:[10,15,18],x:[15,20,25]},mid:{c:[15,20,25],x:[22,30,35]},large:{c:[20,27,32],x:[28,38,42]}};
// The highest wind each maker says its drone can hold against, in m/s, from DJI's own spec pages (read December 2026); the Neo 2 and Mavic 4 Pro numbers come from shops that copy them, because DJI's pages for those two don't open in the US
const DRONES={neo:['DJI Neo',8],neo2:['DJI Neo 2',10.7],flip:['DJI Flip',10.7],mini2se:['DJI Mini 2 SE',10.7],mini3:['DJI Mini 3',10.7],mini4:['DJI Mini 4 Pro',10.7],mini5:['DJI Mini 5 Pro',12],
 avata2:['DJI Avata 2',10.7],air3:['DJI Air 3',12],air3s:['DJI Air 3S',12],mavic3:['DJI Mavic 3',12],mavic4:['DJI Mavic 4 Pro',12]};
// a hand-built or other drone: its name and the highest wind its pilot flies it in, in mph
const ownDrone=()=>{const o=store('drone')||{},w=+o.w;return {n:String(o.n||'').trim().slice(0,30),w:w>=5&&w<=60?w:20}};
const topWind=()=>SET.drone=='own'?ownDrone().w:DRONES[SET.drone][1]*2.23694;
// That number is a maximum, not a target. Gusts and the wind at 400 ft may not pass it, steady wind stays a fifth under it, and caution starts well before
function limits(){if(LIMS[SET.drone])return LIMS[SET.drone];const m=topWind();return {c:[m*.5,m*.7,m*.7],x:[m*.8,m,m]}}
const droneName=()=>SET.drone=='own'?ownDrone().n||'My drone':DRONES[SET.drone]?DRONES[SET.drone][0]:{small:'a small drone',mid:'a mid-size drone',large:'a large drone'}[SET.drone];
// x is one hour's weather; now is the code of what is falling at this minute. Every reason has its weight (2 not recommended, 1 caution, 0 good to know), its words, and what to call it when it spoils most of the day.
// The worst reason comes first; p puts storms and ice ahead of a reason that is only as bad.
function fly(x,lim=limits()){
 const R=[],up=(n,t,k='',p=0)=>R.push({n,t,k,p}),base=x.base??(x.dew==null||x.temp==null?null:Math.max(0,x.temp-x.dew)*227),ceil=x.base!=null?x.base<1e6:base!=null&&x.lowC!=null&&x.lowC>=30; // base: a measured ceiling in feet, 1e6 when there is none
 // Part 107 keeps a drone 500 ft below cloud (107.51), so under a ceiling of 500 ft or less no height is left. An estimated ceiling says that only when low cloud covers most of the sky
 const b100=r0(base/100)*100,shut=ceil&&b100<=500&&(x.base!=null||x.lowC>=60),lc='low cloud';
 if(shut)up(2,`${b100<100?'Cloud down to the ground':`Cloud at ${x.base!=null&&!x.est?'':'about '}${b100} ft`} leaves no height to fly, because you must stay 500 ft below it`,lc);
 else if(ceil&&b100<900)up(1,b100<=500?'Low cloud ceiling':`Low cloud ceiling, so stay below ${b100-500} ft`,lc);
 if(x.few!=null&&r0(x.few/100)<9&&!shut)up(1,`A few clouds at ${r0(x.few/100)*100} ft, so stay well clear of them`,lc);
 if(x.hid)up(1,'The airport reports cloud but not how high it is, so check it yourself',lc);
 if(x.base==null&&x.solid)up(1,'Low cloud covers the sky and its height was not measured, so check it yourself',lc);
 if(x.ws>lim.x[0]||x.g>lim.x[1]||x.w120>lim.x[2])up(2,'Winds above the limits for your drone','wind');
 else if(x.ws>lim.c[0]||x.g>lim.c[1]||x.w120>lim.c[2])up(1,'Elevated winds for your drone','wind');
 if(x.vis!=null&&x.vis<3)up(2,'Visibility under the 3 mile Part 107 minimum','poor visibility');
 // Anything falling grounds a drone: now, or in an hour with a chance of 60% or more. From 30%, or with measurable water in the forecast, it is a caution. Under 0.005 in with a low chance is not rain.
 // A storm in the forecast with little chance of rain is only a maybe. Freezing rain and drizzle ice up propellers at any chance
 const cd=x.code??0,nw=x.now??0,w=wetWord(cd),lw=w.toLowerCase(),p=x.pop==null?null:r0(x.pop),pc=p?`, ${p}%`:'',water=x.precip>=.005;
 if(nw>=95)up(2,'Thunderstorms right now','thunderstorms',2);else if(nw)up(2,wetWord(nw)+' is falling now'+(isIce(nw)?', and it ices up propellers':''),wetWord(nw).toLowerCase(),isIce(nw)?2:1);
 if(cd>=95){if(nw<95)p>=60?up(2,w+' likely'+pc,lw,2):p>=25||x.precip>0?up(2,'Chance of '+lw+pc,lw,2):up(1,'A thunderstorm is possible',lw,2)}
 else if(isIce(cd)){if(!isIce(nw))up(2,`${w} ices up propellers${p>=30?`, ${p}% chance`:''}`,lw,2)}
 else if(!nw){if(p>=60||p==null&&water)up(2,w+' likely'+pc,lw);else if(p>=30)up(1,'Chance of '+lw+pc,lw);else if(water||isSnow(cd))up(1,w+' is possible'+pc,lw)}
 // 14 to 104 °F is the range DJI gives for most of its drones; batteries sag well before the cold end of it
 if(x.temp!=null&&(x.temp<14||x.temp>104))up(2,`${deg(x.temp)} is outside the ${deg(14)} to ${deg(104)} range most drones are made for`,x.temp<14?'the cold':'the heat');
 else if(x.temp!=null&&x.temp<41)up(0,'Cold batteries give shorter flights, so warm them first');
 const dk=x.dark??(x.day?0:2);if(dk)up(0,dk==1?'In twilight you need a flashing light that can be seen from 3 miles away':'At night you need night training and a flashing light that can be seen from 3 miles away');
 if(x.dew!=null&&x.temp!=null&&x.dew>=x.temp-3)up(0,'Fog or condensation risk');
 // never better than caution while something the rating needs is not known. x.miss: the backup forecast says it in its own words (backup.js)
 const no=x.miss?[]:[[x.ws,'wind'],[x.g,'gusts'],[x.w120,'wind higher up'],[x.vis,'visibility'],[x.base!=null||x.hid||x.lowC!=null&&(x.lowC<30||base!=null)||null,'cloud height'],[x.pop??x.precip,'rain chances'],[x.code,'storm chances'],[x.temp,'temperature']].filter(a=>a[0]==null).map(a=>a[1]);
 if(x.miss)up(1,x.miss,'gaps in the backup forecast');else if(no.length)up(1,BK.came(no)+', so check '+(no.length>1?'them':'it')+' yourself','gaps in the forecast');
 R.sort((a,b)=>b.n-a.n||b.p-a.p);const st=R.length?R[0].n:0;
 return {st,why:R.map(r=>r.t),top:st?R[0].k:'',R,base,ceil}}
{const ok={ws:5,g:8,w120:10,vis:10,precip:0,pop:0,temp:70,dew:50,lowC:0,day:1,code:0};
 const m=LIMS.mid;console.assert(fly(ok,m).st==0&&fly({...ok,g:25},m).st==1&&fly({...ok,ws:25},m).st==2&&fly({...ok,vis:2.5},m).st==2&&fly({...ok,pop:70},m).st==2&&fly({...ok,pop:45},m).st==1&&fly({...ok,pop:20,precip:.004,code:51},m).st==0&&fly({...ok,precip:.02,pop:20},m).st==1&&fly({...ok,now:51},m).st==2&&fly({...ok,g:25},LIMS.small).st==2&&fly({...ok,g:25},LIMS.large).st==0
 &&fly({...ok,code:95,pop:40},m).st==2&&fly({...ok,code:95},m).st==1&&fly({...ok,code:66},m).st==2&&fly({...ok,code:73},m).st==1&&fly({...ok,temp:5,dew:-20},m).st==2&&fly({...ok,temp:35,dew:10},m).st==0
 &&fly({...ok,base:400},m).st==2&&fly({...ok,base:492},m).st==2&&fly({...ok,base:700},m).st==1&&fly({...ok,base:1200},m).st==0&&fly({...ok,base:1e6,lowC:100,dew:69},m).st==0&&fly({...ok,lowC:90,dew:68},m).st==2&&fly({...ok,lowC:40,dew:68},m).st==1&&fly({...ok,base:1e6,few:300},m).st==1,'fly() self-check failed')}
// the code of what is falling at this minute, or 0. The backup forecast only knows the chance for the hour, so it never says so. The hour's own code names water that came with a dry one
function fallNow(){if(BK.on())return 0;const c=W.current,k=W.hourly.weather_code[I]||0;return c.weather_code>=51?c.weather_code:c.precipitation>=.005?k>=51?k:61:0}
// one forecast hour. sky: what was measured (skyAt). When a measured cloud height is carried into a later hour, the forecast's own estimate counts as well and the worse of the two wins
// What the forecast leaves out goes in as null: fly() then says so and rates it a caution. With under 30% cloud in all there is no more than that of low cloud
const lowAt=(h,k)=>h.cloud_cover_low[k]??(h.cloud_cover[k]!=null&&h.cloud_cover[k]<30?h.cloud_cover[k]:null),visAt=(h,k)=>h.visibility[k]==null?null:h.visibility[k]/1609.34;
function flyAt(k,sky={}){const h=W.hourly,low=lowAt(h,k),{both,...over}=sky,go=x=>fly({ws:h.wind_speed_10m[k],g:h.wind_gusts_10m[k],w120:h.wind_speed_120m[k],vis:visAt(h,k),precip:h.precipitation[k],pop:h.precipitation_probability[k],temp:h.temperature_2m[k],dew:h.dew_point_2m[k],lowC:low,solid:low>=80,day:h.is_day[k],code:h.weather_code[k],now:k==I?fallNow():0,...x,...(BK.on()?BK.air(h,k,x):{})});
 if(!both)return go(over);const a=go({...over,solid:false}),b=go({...over,base:null,solid:false});return b.st>a.st?b:a}
// The airport's cloud and visibility for hour k of the forecast. The Drone tab, Activities and the hourly table all ask here, so they agree.
// ob: a reading from the last 90 minutes. bad: an older one, up to 4 hours, that saw low cloud or fog. It counts as long as the forecast has low cloud, and is a caution when the forecast has none: old data never makes a rating better.
function obsNow(){const had=OBS&&obsFor==fkey(loc)&&Date.now()-OBS.t<=OBSOLD?OBS:null,ob=had&&Date.now()-had.t<=OBSOK&&!(SAVED&&!navigator.onLine)?had:null;
 return {ob,bad:!ob&&had&&(had.base!=null&&had.base<900||had.hid||had.vis!=null&&had.vis<3)?had:null}}
function skyAt(k){const h=W.hourly,{ob,bad}=obsNow(),low=j=>h.cloud_cover_low[j]??h.cloud_cover[j]??100,use=ob&&ob.seen?ob:bad&&low(I)>=30&&bad.base!=null&&bad.base<900?bad:null,gap=j=>h.temperature_2m[j]==null||h.dew_point_2m[j]==null?NaN:Math.max(0,h.temperature_2m[j]-h.dew_point_2m[j])*227;
 if(k==I){const mv=visAt(h,k)??undefined,o={vis:ob&&ob.vis!=null?ob.vis:bad&&bad.vis!=null&&low(I)>=30?Math.min(mv??10,bad.vis):mv};if(use)Object.assign(o,{base:use.base,few:use.few,hid:use.hid});return o}
 if(k<I||!use||use.base==null||use.base>=1e6||use.base>=900&&k-I>6)return {};
 for(let j=I+1;j<=k;j++)if(low(j)<30)return {}; // measured cloud stays in the coming hours until the forecast has the low cloud gone. It rises and sinks as the forecast lets it
 return {base:Math.max(0,use.base+(gap(k)-gap(I)||0)),both:1}}
// What is happening now, which no forecast hour can know: National Weather Service warnings and lightning seen from space.
// A warning counts from when it starts until it ends. Only the ones that matter in the air are here.
const AIRW=[[/^(Tornado|Severe Thunderstorm|Extreme Wind|High Wind|Dust Storm|Ice Storm|Blizzard|Snow Squall|Hurricane|Hurricane Force Wind|Tropical Storm|Typhoon|Storm|Tsunami|Volcano|Ashfall|Fire|Civil Danger|Law Enforcement|Shelter In Place|Hazardous Materials|Radiological Hazard|Nuclear Power Plant) Warning$|^Evacuation/,2],[/^((Tornado|Severe Thunderstorm|High Wind|Hurricane|Tropical Storm) Watch|(Wind|Lake Wind|Dense Fog|Freezing Fog|Dust|Blowing Dust|Dense Smoke) Advisory|Freezing Rain Advisory|Winter Weather Advisory|(Winter Storm|Flash Flood|Lake Effect Snow|Blowing Dust) Warning)$/,1]];
function warnAt(t,t2=t+1,list=AL){let r={st:0,why:''};for(const a of list){const s=(AIRW.find(x=>x[0].test(a.event||''))||[0,0])[1],from=Date.parse(a.onset)||0,to=a.open?1/0:Date.parse(a.ends||a.expires)||1/0;if(s>r.st&&t2>from&&t<to)r={st:s,why:a.event+' in effect',to};}return r}
// one hour at a spot, with everything the app knows: the weather, TFRs, warnings and lightning. The Drone tab, Activities and the hourly table all use it, so they give one answer. x is the TFR part, y the storm part
const hourMs=(w,k)=>Date.parse(w.hourly.time[k]+'Z')-(w.utc_offset_seconds||0)*1e3;
function flyHour(k,spot,lt=boltAt(spot)){const now=Date.now(),t0=hourMs(W,k),w=flyAt(k,skyAt(k)).st,x=TFR.hour(spot,t0),y=t0+36e5<=now?0:Math.max(warnAt(Math.max(t0,now),t0+36e5).st,lt.st&&t0<lt.to?lt.st:0);return {s:Math.max(w,x,y),x,y}}
// The 30-minute rule: nobody flies until 30 minutes after the last strike within 10 miles. A storm within 30 miles is a caution, because lightning can strike 10 miles ahead of it.
// Strikes that were close when the data stopped keep counting until newer data arrives.
function boltAt(p){const s=DGR.sky();if(s.st=='old')return {st:s.lv,why:`Lightning data stopped at ${DGR.clock(s.t)} with strikes ${s.b?mi(s.b.mi)+' away':'close by'}`,to:Date.now()+36e5,off:1};if(s.st!='ok')return {st:0,why:'',off:1,wait:s.st=='wait'};
 const ref=Math.min(Date.now(),LT.newest),a=GLM.near(p.lat,p.lng,30,ref),b=GLM.near(p.lat,p.lng,10,ref);
 if(a.n10)return {st:2,why:`Lightning ${b.best&&b.best.mi<=10?mi(b.best.mi)+' away':'within 10 miles in the last 30 minutes'}. Clear at ${DGR.clock(a.last10+18e5)} if no more strikes come close`,to:a.last10+18e5};
 return b.n30?{st:1,why:`Lightning ${mi(b.best.mi)} away, so be ready to land`,to:Date.now()+36e5}:{st:0,why:''}}

const waiting=()=>{$('today').innerHTML=$('acts').innerHTML=$('dw').innerHTML=`<div class="msg" role="status">Loading weather for ${esc(loc.name)}…</div>`};
// Offline forecasts. Each forecast that loads is saved on the phone for its place (the places in the location list, up to 20),
// and the location list has a button that downloads them all at once before going out of range.
// With no signal the app shows the saved forecast moved on to the current hour, under a banner that says when it was downloaded.
// Radar, lightning, the wind, cloud and air quality maps, airspace and hurricanes still need a connection.
const FCMAX=20,fkey=l=>(+l.lat).toFixed(3)+','+(+l.lon).toFixed(3);
let SAVED=null,lastTry=0;
const fcAll=()=>store('fc')||{},fcGet=l=>fcAll()[fkey(l)]||null;
function fcPlaces(){const a=[loc,...savedLocs()],seen=new Set();return a.filter(l=>!seen.has(fkey(l))&&seen.add(fkey(l))).slice(0,FCMAX+1)} // one more than the list holds: the place on screen may not be on it
const inList=l=>savedLocs().some(x=>fkey(x)==fkey(l));
// the places that the lists show: the same, without START
const fcListed=()=>fcPlaces().filter(l=>fkey(l)!=fkey(loc)||place(store('loc'))||inList(l));
// is this place still the person's: on screen, on the list, or in a plan to come? Nothing is kept or looked up for any other
window.MINE=k=>fcPlaces().some(x=>fkey(x)==k)||!!window.ACT&&ACT.uses(k)>0;
// t0: when they are all being downloaded, the time that began. What was saved since then is not dropped for the next one
// It never adds to the list of places: only picking a place does (SPOTS.keep), or a deleted one would be back with the next refresh
function fcSave(l,d,t0){
 if(BK.on(d.W))return BK.keep(l,d);BK.drop(l); // the backup has a shelf of its own
 const all=fcAll(),keep=new Set(fcPlaces().map(fkey));all[fkey(l)]={loc:{lat:l.lat,lon:l.lon,name:l.name},t:Date.now(),W:d.W,AQ:d.AQ,KP:d.KP};if(d.AL&&inNWS(l))DGR.keep(l,d.AL,Date.now());
 // newest first; if the phone's storage is full, the oldest saved places are dropped until the rest fit
 const me=fkey(l),cur=fkey(loc),ks=Object.keys(all).filter(k=>keep.has(k)).sort((a,b)=>(b==me)-(a==me)||(b==cur)-(a==cur)||all[b].t-all[a].t),out=[];
 while(ks.length){const o={};ks.forEach(k=>o[k]=all[k]);const j=JSON.stringify(o);
  try{if(ks.length>1)localStorage.setItem('fc',j+' '.repeat(3e4));localStorage.setItem('fc',j);SPOTS.room(ks,out);return true} // with spaces first, so that some room is left for settings and plans
  catch(e){const k=ks[ks.length-1];if(t0&&(k==me||all[k].t>=t0)){SPOTS.room([],[me]);return false}out.push(ks.pop())}}
 return false}
// a saved forecast moved on to the current hour at that place: "now" is the forecast for this hour, not an old reading
const NOWV=['temperature_2m','apparent_temperature','relative_humidity_2m','dew_point_2m','wind_speed_10m','wind_direction_10m','wind_gusts_10m','precipitation','cloud_cover','visibility','weather_code','is_day','pressure_msl'];
function rebase(w){
 const h=w.hourly,now=new Date(Date.now()+(w.utc_offset_seconds||0)*1e3).toISOString(),k=h.time.indexOf(now.slice(0,13)+':00');
 if(k<0||h.time.length-k<6)return null; // it has run out
 const c={time:now.slice(0,16)};
 for(const v of NOWV)c[v]=h[v]?h[v][k]??null:null;if(c.temperature_2m==null)return null;
 if(BK.on(w))BK.now(w,c,k);else c.is_day??=BK.day(w,c.time);
 return {...w,current:c}}
const agoT=t=>{const m=(Date.now()-t)/6e4;return m<2?'just now':m<90?r0(m)+' min ago':m<36*60?r0(m/60)+' h ago':r0(m/1440)+' days ago'};
const whenT=t=>{const d=new Date(t);return (d.toDateString()==new Date().toDateString()?'today':d.toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'}))+' at '+tf(t)};
function setIdx(){I=Math.max(0,W.hourly.time.findIndex(x=>x>=W.current.time.slice(0,13)));T=Math.max(0,W.daily.time.indexOf(W.current.time.slice(0,10)))}
let offT=0;
function offBanner(){const b=$('off');clearTimeout(offT);b.classList.toggle('bk',BK.on()&&!SAVED);if(!SAVED){b.hidden=!BK.on();if(!b.hidden)b.innerHTML=BK.box();net();return}
 // while the latest loads, a saved copy from the last hours shows without a banner, so the page doesn't jump; if it is still loading after 5 seconds the banner explains
 if(SAVED.trying&&navigator.onLine&&Date.now()-SAVED.t<12*36e5&&!SAVED.slow){b.hidden=true;const s=SAVED;offT=setTimeout(()=>{if(SAVED===s){s.slow=1;offBanner()}},5000);net();return}
 b.hidden=false;b.innerHTML=`<b>Saved ${BK.on()?'backup ':''}forecast</b>${BK.on()?' from the National Weather Service':''}, downloaded ${whenT(SAVED.t)} (${agoT(SAVED.t)}). `+(SAVED.trying?'Checking for the latest…':
  (navigator.onLine?'The latest did not load'+(fxBusy?`, because the free forecast service is over its ${LIMW[fxBusy][0]} limit for your network. `:'. '):'You are offline. ')+'Conditions for now are this forecast’s prediction for the current hour, not a live reading. '
   +(navigator.onLine?DGR.live()&&DGR.sky().st=='ok'?'Warnings and lightning are live.':'':'Radar and the maps come back when you have a connection.'));net()}
// offline: no connection. Hides what needs the internet and leaves the Radar tab if it was open. A forecast that did not load takes only itself away.
function net(){SPOTS.draw();const off=!navigator.onLine,was=document.documentElement.classList.contains('offline');
 document.documentElement.classList.toggle('offline',off);
 $('q').disabled=off;$('q').placeholder=off?'Search needs a connection':'For example, Denver';
 if(off&&$('radar').classList.contains('on')){history.replaceState(null,'','#today');show('today')}else if(off!=was)slide(1);
 if(!dlBusy){$('dlb').disabled=off;if(off!=was||!$('dls').textContent)dlText(off)}}
const dlText=off=>$('dls').textContent=off?'Downloading needs a connection.':'Updates the saved forecast for each of your saved places.';
// shows a saved forecast; false if there is none or it has run out
function showSaved(l,trying){const s=BK.saved(l);if(!s||!s.W||!s.W.hourly)return false;
 const t=tidy(s.W),w=t&&rebase(t);if(!w)return false; // copies saved by older versions still have feet and their units, which tidy() puts right
 const age=Date.now()-s.t;
 W=w;AQ=age<3*36e5?tidyAQ(s.AQ):null;KP=age<6*36e5?num(s.KP):null; // air quality and Kp are readings, so they are only shown while fairly fresh
 SAVED={t:s.t,trying};noFx=0;setIdx();renderAll();offBanner();RX.data();
 $('h1').textContent='Weather for '+l.name;$('upd').textContent='Forecast saved '+whenT(s.t)+'.';
 if(droneSeen)droneData();return true}
// Whatever a weather server sends is checked here before anything uses it: times must look like times and everything else must be a number or nothing,
// so no text from outside can reach the page as code. Distances are put in metres: when rain is asked for in inches, Open-Meteo sends visibility and snow depth in feet.
const ISO=/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/,num=v=>typeof v=='number'&&isFinite(v)?v:null,TV=['time','sunrise','sunset'];
function table(o,u){if(!o||!Array.isArray(o.time)||!o.time.length||o.time.length>1000||!o.time.every(t=>ISO.test(t)))return null;const n=o.time.length,r={};
 for(const k in o){if(!/^[a-z0-9_]{1,40}$/.test(k)||!Array.isArray(o[k]))continue;const ft=u&&/^(ft|feet)$/.test(u[k]);r[k]=Array.from({length:n},(_,j)=>{const v=o[k][j];if(TV.includes(k))return typeof v=='string'&&ISO.test(v)?v:null;const x=num(v);return ft&&x!=null?x*.3048:x})}
 return r}
function tidy(w){if(!w||!w.current||!ISO.test(w.current.time))return null;const hu=w.hourly_units||{},cu=w.current_units||{},hourly=table(w.hourly,hu),daily=table(w.daily);if(!hourly||!daily||!hourly.temperature_2m||!daily.sunrise||!daily.temperature_2m_max)return null;
 let nd=daily.time.length;while(nd&&(daily.temperature_2m_max[nd-1]==null||daily.temperature_2m_min&&daily.temperature_2m_min[nd-1]==null))nd--;if(!nd)return null;for(const k in daily)daily[k]=daily[k].slice(0,nd); // the last day can come only part filled in, so it is left out
 const c={time:w.current.time};for(const k in w.current)if(/^[a-z0-9_]{1,40}$/.test(k)&&k!='time'){const x=num(w.current[k]);c[k]=/^(ft|feet)$/.test(cu[k])&&x!=null?x*.3048:x}
 // what is missing from "now" comes from this hour of the same forecast. What is missing there too stays null: shown as not known, and never rated as fine
 {const i=hourly.time.indexOf(c.time.slice(0,13)+':00');for(const k of NOWV)c[k]??=hourly[k]&&i>=0?hourly[k][i]:null;if(c.temperature_2m==null)return null;if(!BK.on(w))c.is_day??=BK.day({daily},c.time)}
 for(const k of ['apparent_temperature','relative_humidity_2m','dew_point_2m','precipitation_probability','precipitation','weather_code','is_day','uv_index','visibility','pressure_msl','cloud_cover','cloud_cover_low','wind_speed_10m','wind_direction_10m','wind_gusts_10m','wind_speed_80m','wind_speed_120m'])hourly[k]??=hourly.time.map(()=>null);
 let zone='UTC';try{new Intl.DateTimeFormat('en',{timeZone:w.timezone});zone=String(w.timezone)}catch(e){}
 return {...(BK.on(w)?{src:'nws',made:num(w.made)||0}:{}),timezone:zone,utc_offset_seconds:num(w.utc_offset_seconds)||0,current:c,hourly,daily}} // the units are left out, so a saved forecast is never converted twice
function tidyAQ(a){if(!a)return null;const h=a.h||table(a.hourly);return {us_aqi:num(a.current?a.current.us_aqi:a.us_aqi),h:h&&h.time&&h.us_aqi?h:null}}
let noFx=0,fxBusy='',loadN=0,loadOK=0; // noFx: there is no forecast to show, because it did not load. fxBusy: the free forecast service has turned this network away for a day, an hour or a minute
const LIMW={day:['daily','Try another network, or again after midnight UTC.'],hour:['hourly','Try again in an hour.'],min:['one-minute','Try again in a minute.']};
// the words where the forecast would have been. Drawn again when the connection comes or goes
function noFxText(){if(!noFx||W)return;$('today').innerHTML=$('acts').innerHTML=$('dw').innerHTML=`<div class="msg" role="alert">${fcGet(loc)?`The saved forecast for ${esc(loc.name)} has run out, and the latest did not load.`:`The forecast for ${esc(loc.name)} did not load.`} ${!navigator.onLine?'You are offline.':fxBusy?`The free forecast service is over its ${LIMW[fxBusy][0]} limit for your network. ${LIMW[fxBusy][1]}`:'The forecast service did not answer.'}${navigator.onLine&&BK.failed(loc)?' The backup from the National Weather Service did not load either.':''}<br><button class="btn" data-do="reload">Reload forecast</button></div>`;if(window.AERO)AERO.alone()}
function renderAll(){renderToday();ACT.render();renderDrone();DGR.put()}
// early gets the forecast by itself when the air quality or Kp are slow to answer, so the page never waits on them
const inNWS=l=>[[23,50,-130,-64],[50,72,-180,-129],[17,24,-162,-153],[16,20,-68.5,-63.5],[12,22,143,147],[-16,-13,-172,-167]].some(([a,b,c,d])=>l.lat>=a&&l.lat<=b&&l.lon>=c&&l.lon<=d); // the states, Hawaii, Puerto Rico, Guam and Samoa: nobody else's place is sent there
async function fetchWx(l,withKp,early){const {at,u}=WXU(l),e=window.WXEARLY; // boot.js may have asked for this forecast already
 window.WXEARLY=null;
 const j=(u,ms)=>fetch(u,AbortSignal.timeout?{signal:AbortSignal.timeout(ms||10000)}:{}).then(r=>r.json()),fx=(e&&e.u==u&&Date.now()-e.t<3e4?e.p.then(x=>x||j(u,Math.max(6000,e.t+20000-Date.now()))):j(u,20000)).catch(()=>null),j2=u=>j(u).then(x=>x&&(x.error||x.status>=500)?Promise.reject(x):x).catch(()=>new Promise(r=>setTimeout(r,1500)).then(()=>j(u))),more=Promise.allSettled([ // the air service drops a request now and then, so it gets a second try
  j2('https://air-quality-api.open-meteo.com/v1/air-quality?'+at+'&current=us_aqi&hourly=us_aqi,pm2_5,ozone,dust,alder_pollen,birch_pollen,olive_pollen,grass_pollen,mugwort_pollen,ragweed_pollen&forecast_days=5&timezone=auto'),
  withKp?null:inNWS(l)?DGR.ask(l):[], // null: not asked for here
  withKp&&withKp!=='plan'?j('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'):Promise.reject(0)]);
 // nothing on screen after 8 seconds: a place in the US gets the backup forecast meanwhile, and the usual one takes over when it comes
 let done=0;const slow=early&&setTimeout(()=>{if(!BK.fresh(l))BK.get(l).then(b=>{if(b&&!done)early(b)})},8e3);
 const a=await fx;let w=tidy(a);done=1;clearTimeout(slow);fxBusy=a&&a.error&&/limit/i.test(a.reason)?/minute/i.test(a.reason)?'min':/hour/i.test(a.reason)?'hour':'day':'';if(w)BK.note(l);else if(BK.fresh(l)||!(w=await BK.get(l)))return null;
 const t=early&&setTimeout(()=>early(w),400),[b,c,k]=await more;clearTimeout(t);
 // NOAA serves rows as objects ({Kp}) now; older responses were arrays ([time,Kp])
 let KP=null;if(k.status=='fulfilled'&&Array.isArray(k.value)&&k.value.length){const r=k.value[k.value.length-1],v=parseFloat(Array.isArray(r)?r[1]:r.Kp);if(!isNaN(v))KP=v}
 return {W:w,AQ:b.status=='fulfilled'?tidyAQ(b.value):null,AL:c.status=='fulfilled'?c.value:null,KP}}
async function load(){
 const l=loc,me=++loadN;lastTry=Date.now();showName(loc.name,loc);if(droneSeen)pinHere();
 if(LT.k!=fkey(l)){LT=window.GLM&&GLM.covers&&GLM.covers(l.lat,l.lon)&&GLM.newest()?ltLook(l,''):{st:'wait',k:fkey(l),at:Date.now()};ltLevel=-1;$('ltgsay').textContent='';ltgDraw()}
 lightning();DGR.load(l,1);if(ACT.flies())obsData();
 if(map&&!mk.getLatLng().equals([l.lat,l.lon])){RX.home();mk.setLatLng([l.lat,l.lon])} // recentre only when the place changed, not on every refresh; it doesn't wait for the forecast
 // a saved forecast shows at once while the latest loads, so the app opens instantly and works with no signal
 if(!W){noFx=0;if(!showSaved(l,true)){waiting();RX.data()}}
 const r=await fetchWx(l,1,w=>{if(l!==loc||W)return;W=w;AQ=undefined;KP=null;SAVED=null;offBanner();setIdx();renderAll();$('h1').textContent='Weather for '+loc.name;$('upd').textContent='Loading air quality…'});
 if(l!==loc||me<loadOK)return; // the place changed while loading, or a newer request has answered already
 if(!r){
  if(me!=loadN)return; // a newer request is on its way
  if(map&&window.WXL)tropPanel();
  if(showSaved(l,false))return;
  if(W&&!SAVED)$('upd').textContent='Could not refresh. Showing the forecast from the last update.';
  else if(SPOTS.lost())return;
  else{W=null;SAVED=null;noFx=1;offBanner();noFxText();$('h1').textContent='Weather for '+loc.name;$('upd').textContent='The forecast did not load.';RX.data();DGR.put()}
  return}
 if(!BK.on(r.W))loadOK=me;({W,AQ,KP}=r);SAVED=null;noFx=0;offBanner();fcSave(l,r);
 setIdx();
 renderAll();
 if(droneSeen)droneData();
 $('h1').textContent='Weather for '+loc.name;$('upd').textContent='Updated '+tf(Date.now())+'.'+(BK.on()&&W.made?' The National Weather Service last changed this forecast '+whenT(W.made)+'.':'');
 if(map&&window.WXL){tropPanel();if($('radar').classList.contains('on'))lyApply()}
 if(window.RX)RX.data()
}
// GPS satellites and the airspace pin are only for the Drone tab, so they load the first time it opens, then on every refresh
let droneSeen=false,sunAnim=true;

// Lightning: flashes seen by NOAA's GOES lightning mapper in the last 30 minutes, checked every minute while the app is open.
// Red: a strike within 10 miles in the last 30 minutes (the 30-minute rule: stay inside until 30 minutes after the last close one).
// Amber: a strike within 30 miles in the last 10 minutes, so the card goes away once the storm is past 30 miles. Farther: no card.
// When the data stops while strikes are close, the card stays and says so (danger.js).
const BOLT='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--sun)" d="M13.5 2 5 13.5h5.6L9.2 22 19 9.6h-5.8L15.6 2Z"/></svg>';
// LT is the look at one place, told apart by its coordinates, since two places can have one name. part: some of the files are missing, so it can show a strike but not say that there is none
let LT={st:'wait',k:fkey(loc),at:Date.now()},ltBusy=0,ltAt=0,ltLevel=-1,ltNear=1e9;
const ago=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<1?'just now':m+' min ago'};
const mi=d=>d<1?'under 1 mi':r0(d)+' mi';
// What the strikes mean, and the card that says so on top of every tab, are in danger.js.
function ltgDraw(){DGR.seen();const s=DGR.sky();
 // a new card, a higher level or a closer strike gets one flicker of the bolt; a red warning buzzes Android phones once; screen readers hear level changes only
 const lv=s.st=='ok'||s.st=='old'?s.lv:-1,d=s.st=='ok'&&LT.now.best?LT.now.best.mi:1e9;
 DGR.draw(lv>0&&(lv>ltLevel||d<ltNear-2));DGR.put();
 if(lv==2&&ltLevel<2&&ltLevel>-1&&navigator.vibrate)navigator.vibrate([120,80,120]);
 if(lv!=ltLevel&&(lv>0||ltLevel>0))$('ltgsay').textContent=lv==2?'Lightning warning: strikes within 10 miles.':lv==1?'Lightning within 30 miles.':lv<0?'Lightning could not be checked.':'No lightning within 30 miles.';
 ltLevel=lv;ltNear=d;drawStrikes();if(W)scene();
 const k=W&&pin!==undefined?boltAt(pin||{lat:loc.lat,lng:loc.lon}).why:'';if(W&&k!==ltWhy){ltWhy=k;renderDrone()}}
let ltWhy='';
// Strikes on the radar map: newest are bright yellow, then orange, then a faded red; dashed rings mark 10 and 30 miles from the place.
let LG,ltOn=store('ltOn')!==false;const AGE=[[5,'#fff36b',1],[15,'#ff9a2e',.9],[30,'#e0453a',.6]];
function drawStrikes(){if(!map||!window.L)return;
 if(!LG)LG=L.layerGroup().addTo(map);LG.clearLayers();
 const ok=LT.st=='ok'&&LT.k==fkey(loc),k=$('lk'),sk=DGR.sky();
 if(!ltOn){k.textContent='Lightning is hidden on the map.';return}
 if(!ok){k.textContent=LT.st=='out'?'Lightning tracking is off for this place.':LT.st=='wait'?'Loading lightning…':'Lightning is not available right now.';return}
 const r=L.canvas({padding:.2}),now=Date.now(),p=GLM.points(30);
 [10,30].forEach(m=>L.circle([loc.lat,loc.lon],{radius:m*1609.34,renderer:r,interactive:false,fill:false,weight:1.5,dashArray:'5 6',color:m==10?'#ff5a4f':'#ffc933',opacity:.85}).addTo(LG));
 let n=0;for(let i=p.length-3;i>=0;i-=3){ // oldest first, so the newest strikes are drawn on top
  const a=(now-p[i+2])/6e4,[,c,o]=AGE.find(x=>a<=x[0])||AGE[2];
  L.circleMarker([p[i],p[i+1]],{renderer:r,interactive:false,radius:a<=5?4.5:3.5,weight:1,color:'#1a1a1a',opacity:o,fillColor:c,fillOpacity:o}).addTo(LG);n++}
 const b=LT.now.best||LT.all.best;
 const c30=LT.all.n30;if(sk.st!='ok'){k.textContent=sk.st=='wait'?'Loading lightning…':`Lightning data stopped${sk.t?' at '+DGR.clock(sk.t):''}, so newer strikes are missing.`;return}
 k.innerHTML=`<span>${c30?c30+' strike'+(c30==1?'':'s'):'No strikes'} within 30 mi in the last 30 min${b?`; nearest ${mi(b.mi)} ${dir(b.bearing)}`:''}.</span>`+(n?AGE.map(([m,c],j)=>`<span><i style="background:${c}"></i>${j?AGE[j-1][0]+'–'+m:'Under '+m} min</span>`).join('')+'<span>Rings: 10 and 30 mi</span>':'')}
RX.init(); // builds the radar tab's layer sheet, whose switches the lines below wire up
$('ltb').onclick=()=>{ltOn=!ltOn;store('ltOn',ltOn);$('ltb').setAttribute('aria-checked',ltOn);drawStrikes();RX.status()};$('ltb').setAttribute('aria-checked',ltOn);
const ltLook=(l,part)=>{const newest=GLM.newest(),ref=Math.min(Date.now(),newest);return {st:'ok',k:fkey(l),part,newest,now:GLM.near(l.lat,l.lon,10,ref),all:GLM.near(l.lat,l.lon,30,ref)}}; // the minutes count back from the newest data
async function lightning(){
 if(document.hidden||ltBusy&&Date.now()-ltBusy<9e4)return; // a look that got stuck doesn't block the next one for ever
 const l=loc,k=fkey(l),here=()=>k==fkey(loc),set=x=>{if(here())LT={k,at:Date.now(),...x}},read=part=>{if(here())LT=ltLook(l,part)};
 if(!window.GLM||!window.DecompressionStream){set({st:'na'});return ltgDraw()}
 if(!GLM.sat(l.lat,l.lon)){set({st:'out'});return ltgDraw()}
 // on a first look at a place, show what is known every few files while the older ones are still coming in
 let n=0;const early=LT.st=='ok'&&LT.k==k&&!LT.part?null:()=>{if(me==ltBusy&&++n%6==3&&here()){read('wait');ltgDraw()}},me=ltBusy=ltAt=Date.now();
 try{const r=await GLM.update(l.lat,l.lon,early);if(me!=ltBusy)return;if(r.newest)read(r.bad>5?'err':'');else set({st:'err'})}
 catch(e){if(me!=ltBusy)return;if(!(LT.st=='ok'&&LT.k==k&&!LT.part)){if(GLM.newest()&&(!GLM.covers||GLM.covers(l.lat,l.lon)))read('err');else set({st:'err'})}} // offline or a failed list: keep the last answer, or the strikes kept on the device, which then show their age
 ltBusy=0;if(here())ltgDraw();else lightning()}
// The pin follows a new place, but a refresh leaves it where you put it. It is checked at once: airspace and TFRs don't wait for the forecast.
function pinHere(){if(pinFor!==loc){pinFor=loc;checkPin();if(amap)amap.setView(pin)}else if(AIRS.st=='err'||AIRS.st=='part')checkPin(pin)} // a check that failed is made again with every refresh
// Measured cloud and visibility: the nearest airport's own instruments, from the National Weather Service. Used for now only, when it is close and fresh; every later hour is still the forecast.
// Airports that don't report cloud are passed over. The list of the nearest ones is kept for a month, since airports don't move.
// obsSt: wait, ok, old (the newest is over 90 minutes old), none (no airport close by reports cloud), err (it did not load)
let OBS=null,obsAt=0,obsFor='',obsSt='wait';const OBSOK=90*6e4,OBSOLD=4*36e5;
const CLD={FEW:'a few clouds',SCT:'scattered clouds',BKN:'broken cloud',OVC:'overcast',VV:'sky hidden'};
// what the National Weather Service knows about a point, kept for a month: its time zone and where its airports are listed. out: the service has no such point, so it is not in the US
async function nwsPoint(l){const k=(+l.lat).toFixed(2)+','+(+l.lon).toFixed(2),c=store('pt')||{},s=c[k];if(s&&(s.out||s.g!=null)&&Date.now()-s.t<(s.out?864e5:30*864e5))return s;let o;
 try{const p=(await jget('https://api.weather.gov/points/'+k)).properties||{},u=String(p.observationStations),g=String(p.forecastGridData);let z='';if(typeof p.timeZone=='string')try{new Intl.DateTimeFormat('en',{timeZone:p.timeZone});z=p.timeZone}catch(e){}
  o={t:Date.now(),z,u:/^https:\/\/api\.weather\.gov\/gridpoints\/[\w/,]+\/stations$/.test(u)?u:'',g:/^https:\/\/api\.weather\.gov\/gridpoints\/[A-Z]{3}\/\d{1,3},\d{1,3}$/.test(g)?g:'',wfo:/^[A-Z]{3}$/.test(p.gridId)?p.gridId:''}}catch(e){if(e.message!='404')throw e;o={t:Date.now(),out:1}}
 store('pt',Object.fromEntries([[k,o],...Object.entries(store('pt')||{}).filter(x=>x[0]!=k).sort((a,b)=>b[1].t-a[1].t).slice(0,11)]));return o}
async function nearStations(l,n=4){
 const k=(+l.lat).toFixed(2)+','+(+l.lon).toFixed(2),c=store('stn')||{};if(c[k]&&Date.now()-c[k].t<30*864e5)return c[k].s.slice(0,n);
 const w=await nwsPoint(l);if(w.out)return [];if(!w.u)throw 0;
 const j=await jget(w.u);if(!Array.isArray(j.features))throw 0;
 const s=j.features.map(f=>{const q=f&&f.geometry&&f.geometry.coordinates,o=f&&f.properties||{};if(!Array.isArray(q)||!/^[A-Z0-9]{3,5}$/.test(o.stationIdentifier)||!isFinite(q[0])||!isFinite(q[1]))return null;
  const x=(q[0]-l.lon)*Math.cos(l.lat*Math.PI/180)*69.05,y=(q[1]-l.lat)*69.05;return {id:o.stationIdentifier,n:String(o.name||o.stationIdentifier).slice(0,70),d:Math.hypot(x,y),b:(Math.atan2(x,y)*180/Math.PI+360)%360}})
  .filter(x=>x&&x.d<=25).sort((a,b)=>a.d-b.d).slice(0,12).map(x=>({...x,d:+x.d.toFixed(1),b:r0(x.b)}));
 const keep=Object.entries(c).sort((a,b)=>b[1].t-a[1].t).slice(0,7);if(s.length)store('stn',Object.fromEntries([[k,{t:Date.now(),s}],...keep]));return s.slice(0,n)} // an empty list may be a fault of the moment, so it is not kept
async function jget(u){const r=await fetch(u,AbortSignal.timeout?{signal:AbortSignal.timeout(10000)}:{});if(!r.ok)throw new Error(r.status);return r.json()}
// One reading: base is the cloud height in feet, 1e6 when the sky is clear below 12,000 ft and null when no cloud was reported (seen: 0). hid: cloud was reported without a height. vis is in miles. A sky that is hidden (VV) with no height is cloud at the ground
function readObs(j,s){const o=window.AERO?AERO.fill(j&&j.properties):j&&j.properties;if(!o)return null;const t=Date.parse(o.timestamp),L=(Array.isArray(o.cloudLayers)?o.cloudLayers:[]).filter(x=>x&&typeof x.amount=='string'),ft=x=>num(x.base&&x.base.value)==null?null:x.base.value*3.28084;
 if(isNaN(t)||t>Date.now()+6e5||Date.now()-t>OBSOLD)return null;
 const v=num(o.visibility&&o.visibility.value),vis=v==null?null:v/1609.34,C=L.filter(x=>/^(BKN|OVC|VV)$/.test(x.amount)),top=C.filter(x=>ft(x)!=null).sort((a,b)=>ft(a)-ft(b))[0],few=L.filter(x=>/^(FEW|SCT)$/.test(x.amount)&&ft(x)!=null).sort((a,b)=>ft(a)-ft(b))[0];
 const vv=C.some(x=>x.amount=='VV'&&ft(x)==null),blind=!vv&&C.some(x=>ft(x)==null)&&!(top&&ft(top)<900),seen=C.length||few||L.some(x=>/^(CLR|SKC|NSC|NCD)$/.test(x.amount))?1:0;if(!seen&&vis==null)return null;
 return {s,t,seen,base:vv?0:top?ft(top):C.length||!seen?null:1e6,hid:blind?1:0,amt:vv?CLD.VV:top?CLD[top.amount]:C.length?CLD[C[0].amount]:'',few:few&&(!top||ft(few)<ft(top))&&!vv?ft(few):null,famt:few?CLD[few.amount]:'',vis}}
async function obsData(){const l=loc,k=fkey(l);if(!inNWS(l))return;if(obsFor!=k){OBS=null;obsSt='wait'}else if(Date.now()-obsAt<5*6e4)return;
 obsFor=k;obsAt=Date.now();const R=[],ok=o=>Date.now()-o.t<=OBSOK;let bad=0;const late=setTimeout(()=>{if(l===loc&&obsSt=='wait'&&W)renderDrone()},OBSWAIT+100);
 // the nearest airport with cloud from the last 90 minutes; with none, the newest older one
 try{for(const s of await nearStations(l)){if(l!==loc)return;let o=null;try{o=readObs(await jget('https://api.weather.gov/stations/'+s.id+'/observations/latest'),s)}catch(e){bad++}if(o)R.push(o);if(o&&o.seen&&ok(o))break}}catch(e){bad++;obsAt=Date.now()-4*6e4}
 let got=R.find(o=>o.seen&&ok(o))||null;const v=R.find(o=>o.vis!=null&&ok(o)),old=R.filter(o=>o.seen).sort((a,b)=>b.t-a.t)[0];
 if(!got)got=v&&!(old&&old.base!=null&&old.base<900)?v:old||null;if(got&&v&&v!==got&&(got.vis==null||v.vis<got.vis))got={...got,vis:v.vis}; // the closest visibility counts too, when it is the worse one
 clearTimeout(late);if(l===loc){if(got&&(!OBS||got.t>=OBS.t))OBS=got;else if(OBS&&Date.now()-OBS.t>OBSOLD)OBS=null;obsSt=OBS?ok(OBS)?'ok':'old':bad?'err':'none';if(W){renderDrone();if(ACT.flies())ACT.render()}}}
const OBSWAIT=12e3; // after this long without an answer the rating stops waiting for the airport and says that it is missing
async function droneData(){
 pinHere();drawAir();obsData();modelData(); // times are given in the place's own zone, which comes with its forecast
 const l=loc,[t]=await Promise.all([getTLE(),libs().catch(()=>0)]);if(l!==loc||!W)return;
 try{SATS=countSats(loc.lat,loc.lon,t)}catch(e){SATS=null}
 renderDrone()}
async function getTLE(){const c=store('gpsTle');
 if(c&&Date.now()-c.t<6*36e5)return c.d;
 try{const t=await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=gps-ops&FORMAT=tle').then(r=>{if(!r.ok)throw 0;return r.text()});if(t.indexOf('1 ')<0)throw 0;store('gpsTle',{t:Date.now(),d:t});return t}catch(e){return c?c.d:null}}
function countSats(lat,lon,tle){if(!tle||!window.satellite)return null;const S=window.satellite,L=tle.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),now=new Date(),g=S.gstime(now),obs={latitude:lat*Math.PI/180,longitude:lon*Math.PI/180,height:0.1};let n=0,tot=0;
 for(let i=0;i<L.length-1;i++){if(L[i].startsWith('1 ')&&L[i+1].startsWith('2 ')){try{const rec=S.twoline2satrec(L[i],L[i+1]),pv=S.propagate(rec,now);if(!pv.position)continue;tot++;const el=S.ecfToLookAngles(obs,S.eciToEcf(pv.position,g)).elevation*180/Math.PI;if(el>=10)n++}catch(e){}i++}}
 return tot?n:null}

// Sky colours come from the weather code and the sun, so the page looks like the sky outside: top, middle and bottom, and a soft glow where the sun or moon is.
// Each set keeps white text above 4.5:1.
function sky(){const c=W.current,d=W.daily,k=c.weather_code??3,n=+new Date(c.time),r=+new Date(d.sunrise[T]),s=+new Date(d.sunset[T]),tw=[r,s].some(t=>Math.abs(n-t)<27e5),p=Math.max(0,Math.min(1,(n-r)/((s-r)||1))),day=c.is_day;
 const at=[12+76*(day?p:.7),day?62-60*Math.sin(Math.PI*p):4],g=(col)=>[...at,col];
 return k>=95?['#141722','#2a2740','#453d5e']:isSnow(k)?(day?['#3b4a5e','#506379','#566a80']:['#141c2a','#26344a','#3c4d66']):k>=51?(day?['#1a2738','#2a4157','#3d5b72']:['#0c1420','#182536','#293a4e'])
  :k>=45?(day?['#475059','#5c666f','#5e6870']:['#171c23','#282f38','#3a434d']):k>=3?(day?['#37444f','#4d5b69','#586778']:['#10151f','#1e2633','#313c4b'])
  :tw?['#241f52','#6b3a56','#a4492f',g('rgba(255,170,90,.2)')]:!day?['#070d26','#121c45','#22306a',g('rgba(170,190,255,.12)')]:['#0f3f86','#1c5aa3','#2766ac',g('rgba(255,236,180,.2)')]}
function paintSky(){const [a,b,c,g]=sky(),st=document.body.style;st.setProperty('--sky1',a);st.setProperty('--sky2',b);st.setProperty('--sky3',c);
 st.setProperty('--glow',g?g[2]:'transparent');if(g){st.setProperty('--sx',g[0].toFixed(0)+'%');st.setProperty('--sy',g[1].toFixed(0)+'%')}flyPhase();scene();paintBar()}
// Path of the sun (or moon) from rise to set, with the body drawn where it is now.
function arc(a,b,now,sun){
 let aa=a?+a:0,bb=b?+b:0;if(a&&b&&bb<aa)bb+=864e5;
 const has=a&&b,p=has?Math.max(0,Math.min(1,(+now-aa)/(bb-aa))):0,t=Math.PI*(1-p),x=110+95*Math.cos(t),y=106-95*Math.sin(t),c=sun?'var(--sun)':'currentColor';
 // the body is drawn at sunrise and turned about the arc's centre, so CSS can animate one angle; the trail's dash length lets it draw itself
 // It is turned in two halves, one inside the other: half a circle in one turn has no shorter way round, and iPhones then took it below the horizon
 const L=(95*Math.PI*p).toFixed(1),half=`<g class="body" style="transform:rotate(${(90*p).toFixed(2)}deg)">`;
 return `<svg class="arc" viewBox="0 0 220 122" aria-hidden="true" style="width:100%"><path d="M15 106A95 95 0 0 1 205 106" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>${p>0?`<path class="trail" d="M15 106A95 95 0 0 1 ${x} ${y}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${L} 999" style="--L:${L}px"/>`:''}<path d="M2 106h216" stroke="currentColor" stroke-opacity=".45" stroke-width="2"/>${has?`${half+half}<circle class="halo${sun?' glow':''}" cx="15" cy="106" r="14" fill="${c}" opacity=".25"/><circle cx="15" cy="106" r="7.5" fill="${c}"/></g></g>`:''}</svg>`}
function moon(){if(!window.SunCalc)return null;const dt=new Date(),mt=SunCalc.getMoonTimes(dt,loc.lat,loc.lon),p=SunCalc.getMoonIllumination(dt).phase;
 return {dt,rise:mt.rise,set:mt.set,name:p<.03||p>.97?'New moon':p<.22?'Waxing crescent':p<.28?'First quarter':p<.47?'Waxing gibbous':p<.53?'Full moon':p<.72?'Waning gibbous':p<.78?'Last quarter':'Waning crescent'}}
const compass=(d,sz)=>`<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-hidden="true" style="flex:none"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--ln)" stroke-width="2"/>${[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>`<path d="M50 6v${a%90?4:7}" stroke="var(--mut)" stroke-width="${a%90?1:2}" transform="rotate(${a} 50 50)"/>`).join('')}<text x="50" y="26" font-size="11" font-weight="700" text-anchor="middle" fill="var(--mut)">N</text><g transform="rotate(${d+180} 50 50)"><path d="M50 22L61 54H54.5V78H45.5V54H39Z" fill="var(--tx)"/></g></svg>`;

// ---------- Today ----------
// one value for the next 48 hours at a time, picked with the buttons above it; the sheet behind "All hours" has every value for every day
const HM={t:['Temperature','Temp'],f:['Feels like','Feels'],p:['Chance of rain','Rain'],w:['Wind and gusts','Wind'],c:['Cloud cover','Cloud'],u:['UV index','UV'],h:['Humidity','Humidity']};
let hMet=HM[store('hm')]?store('hm'):'t';
// rain and snow of some hours, in inches: snow is measured on the ground, and the rest of the water is rain
function fallen(h,a,b){const o={rain:0,snow:0,water:0};for(let k=Math.max(0,a);k<b&&k<h.time.length;k++){const w=h.precipitation[k]||0,s=h.snowfall&&h.snowfall[k]||0;o.water+=w;if(s>0)o.snow+=s;else o.rain+=w}return o}
// the same in a few characters, for a row of the day list or the hour table: '' when nothing is measurable
const fallU=o=>[o.snow>=.05?snowU(o.snow)+' of snow':'',o.rain>=.005?rainU(o.rain)+' of rain':''].filter(Boolean);
const fallS=o=>[o.snow>=.05?snowS(o.snow):'',o.rain>=.005?rainS(o.rain):''].filter(Boolean),dayFall=(w,d)=>{const i=w.hourly.time.indexOf(d+'T00:00');return i<0?{rain:0,snow:0,water:0}:fallen(w.hourly,i,i+24)};
// The next 24 hours in a sentence or two: what is falling now and when it ends, what is likely first, and a thunderstorm or ice even when another kind of wet comes before it
function wetText(){const h=W.hourly,c=W.current,i=I,N=Math.min(i+24,h.time.length),P=k=>h.precipitation_probability[k],A=k=>BK.on()&&(P(k)??100)<50?0:h.precipitation[k]||0,code=k=>(h.lead?h.lead[k]:null)??(h.weather_code[k]||0),
  wet=k=>P(k)==null?A(k)>.004:P(k)>=50,word=k=>wetWord(code(k)),lv=w=>w=='Thunderstorms'?2:/^(Freezing|Sleet)/.test(w)?2:0,are=w=>w=='Thunderstorms'?'are':'is',
  today=k=>h.time[k].slice(0,10)==c.time.slice(0,10),day=k=>today(k)?'':+h.time[k].slice(11,13)<6?'overnight ':'tomorrow ',at=k=>{const t=h.time[Math.min(k,h.time.length-1)],q=t.slice(11,13);return SET.clock!='24'&&q=='00'?'midnight':SET.clock!='24'&&q=='12'?'noon':hf(t)},out=[],
  til=(a,b)=>at(b)+(!today(a)||b>=h.time.length||today(b)||+h.time[b].slice(11,13)<6?'':' tomorrow'); // the end of a stretch that began at a: only a later day needs its name
 const ice=w=>/^(Freezing|Sleet)/.test(w)?' Ice on roads and steps.':'',gust=(a,b)=>{let g=0;for(let k=a;k<b;k++)g=Math.max(g,h.wind_gusts_10m[k]||0);return g>=40?', with gusts to '+spdU(g):''};
 // a stretch of one kind of weather, from its first hour: the words, where it starts and ends, the highest chance and the snow of the whole fall
 const run=(k,ok)=>{const w=word(k);let e=k,p=0;while(e<h.time.length&&e<k+48&&ok(e)&&word(e)==w){p=Math.max(p,P(e)??0);e++}return {w,a:k,b:e,p,sn:w=='Snow'?fallen(h,k,e).snow:0}};
 const say=x=>`${x.w} ${are(x.w)} likely ${day(x.a)}${x.b-x.a>1?'from '+at(x.a)+' to '+til(x.a,x.b):'around '+at(x.a)}${x.p?', '+x.p+'%':''}${x.sn>=.1?', about '+snowU(x.sn):''}${x.w=='Thunderstorms'?gust(x.a,x.b):''}.${ice(x.w)}`;
 let from=i,now='';if(c.weather_code>=51||A(i)>.004){now=c.weather_code>=51?wetWord(c.weather_code):word(i);let e=i+1;while(e<N&&(wet(e)||A(e)>.004)&&(lv(now)?word(e)==now:!lv(word(e))))e++;const s=now=='Snow'?fallen(h,i,e).snow:0;
  out.push((e>=N?`${now} ${are(now)} likely for the next 24 hours`:`${now} ${are(now)} likely to end ${day(e)}around ${at(e)}`)+(s>=.1?`, about ${snowU(s)} more`:'')+'.'+ice(now));from=e}
 let a=-1,z=-1;for(let k=from;k<N;k++){if(a<0&&wet(k))a=k;if(z<0&&lv(word(k))&&(P(k)==null?A(k)>.004:P(k)>=20))z=k}
 const first=a<0?null:run(a,wet);if(first&&!(now&&first.w==now))out.push(say(first));
 if(z>=0&&!(first&&first.w==word(z)&&z>=first.a&&z<=first.b)&&word(z)!=now){const x=run(z,k=>(P(k)??0)>=20);let l=null;for(let k=x.a;k<x.b;k++)if(wet(k)){l=run(k,wet);break}
  out.push(l?say(l):`There is a ${x.p}% chance of ${x.w.toLowerCase()} ${day(x.a)}${x.b-x.a>1?'between '+at(x.a)+' and '+til(x.a,x.b):'around '+at(x.a)}.${ice(x.w)}`)}
 if(!out.length||!first&&z<0){let q=-1;for(let k=from;k<N;k++)if((P(k)??0)>=20&&(q<0||P(k)>P(q)))q=k;
  if(q>=0)out.push(P(q)>=30?`There is a ${P(q)}% chance of ${word(q).toLowerCase()} ${day(q)}around ${at(q)}.`:`${out.length?'After that, rain':'Rain'} is unlikely in the next 24 hours, ${P(q)}% at most.`);
  else if(!out.length)out.push(`No rain${Math.min(...h.temperature_2m.slice(i,N).map(t=>t??99))<=34?' or snow':''} expected in the next 24 hours.`)}
 {const q=h.lead?h.lead.slice(i,N).findIndex((v,j)=>v!=null&&(P(i+j)??0)>=20):-1,w=q<0?'':wetWord(h.weather_code[i+q]);if(w&&!out.some(x=>x.toLowerCase().includes(w.toLowerCase()))){out.length=Math.min(2,out.length);out.push(`${w} ${are(w)} possible too.`)}} // what the backup forecast gives a smaller chance than the rain
 // hours that came without rain or a kind of weather are no dry hours
 {const ks=[];for(let k=i;k<N;k++)ks.push(k);const dry=ks.some(k=>P(k)==null&&h.precipitation[k]==null),kind=ks.some(k=>h.weather_code[k]==null);
  if(dry&&/^(No rain|Rain is unlikely|After that, rain is unlikely)/.test(out[out.length-1]||''))out.pop();if(dry||kind)out.splice(2,9,BK.came([dry&&'rain chances',kind&&'storm chances'].filter(Boolean))+', so look at the sky.')}
 return out.slice(0,3).join(' ')}
// The coming night against the last one, both from 6 pm to 8 am. Before 5 in the morning the night that is under way is still "tonight".
function nightLow(){const h=W.hourly,hr=+W.current.time.slice(11,13),i0=h.time.indexOf(W.current.time.slice(0,10)+'T00:00');if(i0<0)return null;const s=i0+(hr<5?-6:18),low=(a,b)=>{let m=-1;for(let k=Math.max(0,a);k<b&&k<h.time.length;k++)if(h.temperature_2m[k]!=null&&(m<0||h.temperature_2m[k]<h.temperature_2m[m]))m=k;return m},t=low(s,s+14),y=low(s-24,s-10);
 return t<0?null:{t,y:y<0||s-24<-20||BK.on()&&h.temperature_2m[s-15]==null?-1:y,lo:h.temperature_2m[t]}}
function nightText(){const n=nightLow();if(!n)return '';const h=W.hourly,g=v=>SET.temp=='C'?(v-32)*5/9:v,a=n.lo,b=n.y<0?null:h.temperature_2m[n.y],d=b==null?0:r0(g(a))-r0(g(b));
 return `Tonight’s low is ${deg(a)} around ${hf(h.time[n.t])}${b==null?'':Math.abs(d)<=1?`, about the same as last night’s ${deg(b)}`:`, ${d<0?'colder':'warmer'} than last night’s ${deg(b)}`}.`}
function hourStrip(){
 const h=W.hourly,N=Math.min(48,h.time.length-I),CW=58,ks=Array.from({length:N},(_,k)=>I+k),val=n=>ks.map(j=>h[n]?h[n][j]??null:null),V=hMet=='t'?val('temperature_2m'):hMet=='f'?val('apparent_temperature'):hMet=='p'?val('precipitation_probability'):hMet=='w'?val('wind_speed_10m'):hMet=='c'?val('cloud_cover'):hMet=='u'?val('uv_index'):val('relative_humidity_2m');
 if(V.every(v=>v==null))return `<div class="strip hs" id="hs" tabindex="0" role="group" aria-label="${HM[hMet][0]}"><p class="nof">${hMet=='u'?'The UV index is':hMet=='w'?'The wind is':hMet=='f'?'What it feels like is':HM[hMet][0]+' is'} not in this forecast.</p></div>`;
 const has=V.filter(v=>v!=null);
 const line=hMet=='t'||hMet=='f',G2=hMet=='w'?val('wind_gusts_10m'):null,mn=line?Math.min(...has):0,mx=line?Math.max(...has):hMet=='w'?Math.max(20,...has,...G2):hMet=='u'?11:100,H0=104,y=v=>H0-10-((v??mn)-mn)/((mx-mn)||1)*(H0-46);
 const txt=(v,k)=>v==null?'–':line?deg(v):hMet=='w'?spd(v):hMet=='u'?(v<.5?'0':r0(v)):r0(v)+'%';
 const top=ks.map((j,k)=>{const mid=h.time[j].endsWith('T00:00');return `<div class="${k?mid?'nd':'':'now'}">${k?mid?new Date(h.time[j]).toLocaleDateString([], {weekday:'short'}):hf(h.time[j]):'Now'}${wi(h.weather_code[j],h.is_day[j],26,1)}<span class="sr">, ${txt(V[k])}</span></div>`}).join('');
 const x=k=>k*CW+CW/2,pts=V.map((v,k)=>[x(k),y(v),v]).filter(p=>p[2]!=null),d=pts.map((p,k)=>(k?'L':'M')+p[0]+' '+p[1].toFixed(1)).join('');
 const art=line?`<path d="${d}L${pts[pts.length-1][0]} ${H0}L${pts[0][0]} ${H0}Z" class="ar"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`
  :V.map((v,k)=>(G2&&G2[k]!=null?`<rect x="${x(k)-7}" width="14" y="${y(G2[k]).toFixed(1)}" height="${(H0-y(G2[k])).toFixed(1)}" rx="4" fill="var(--track)"/>`:'')+(v>0?`<rect x="${x(k)-7}" width="14" y="${y(v).toFixed(1)}" height="${(H0-y(v)).toFixed(1)}" rx="4" fill="${hMet=='u'?'var(--sun)':hMet=='c'?'var(--mut)':hMet=='w'?'var(--acc)':'var(--lo)'}"/>`:'')).join('');
 const lab=V.map((v,k)=>`<text x="${x(k)}" y="${((G2?y(Math.max(v??0,G2[k]??0)):y(v))-9).toFixed(1)}" text-anchor="middle">${txt(v,k)}</text>`).join('');
 const low=ks.map((j,k)=>`<div>${hMet=='p'&&fallS(fallen(h,j,j+1)).length?fallS(fallen(h,j,j+1))[0]:hMet=='w'?h.wind_direction_10m[j]==null?'':`<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${h.wind_direction_10m[j]+180}deg)"><path fill="currentColor" d="M12 3 18 19 12 15.5 6 19Z"/></svg>${dir(h.wind_direction_10m[j])}`:line&&(h.precipitation_probability[j]??0)>=20?DROP+h.precipitation_probability[j]+'%':''}</div>`).join('');
 return `<div class="strip hs" id="hs" tabindex="0" role="group" aria-label="${HM[hMet][0]}, next ${N} hours, scrolls sideways"><div style="width:${N*CW}px"><div class="cols">${top}</div><svg class="hsv" width="${N*CW}" height="${H0}" aria-hidden="true">${art}${lab}</svg><div class="lab">${low}</div></div></div>`}
function drawStrip(){const b=$('hsBox');if(!b)return;const o=$('hs'),x=o?o.scrollLeft:0;b.innerHTML=hourStrip();$('hs').scrollLeft=x;document.querySelectorAll('[data-hm]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.hm==hMet))}
DO.metric=k=>{if(!HM[k])return;hMet=k;store('hm',k);drawStrip()};
DO.nudge=n=>{const s=$('hs');s.scrollBy({left:n*s.clientWidth*.8,behavior:calm()?'auto':'smooth'})};
const calm=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
// every hour of one day in a table
function hoursSheet(d){const spot={lat:loc.lat,lng:loc.lon},lt=boltAt(spot),h=W.hourly,D=W.daily,ds=D.time.slice(T,T+10);if(!ds.includes(d))d=ds[0];
 const i=h.time.indexOf(d+'T00:00'),a=d==ds[0]?Math.max(i,I):i;let rows='';
 for(let k=a;k<i+24&&k<h.time.length;k++){if(h.temperature_2m[k]==null)continue;const p=pct(h.precipitation_probability[k]),f={st:flyHour(k,spot,lt).s};
  rows+=`<tr class="${h.is_day[k]?'':'n'}"><th scope="row">${hf(h.time[k])}</th><td><div class="ti">${wi(h.weather_code[k],h.is_day[k],22,1)}<b>${deg(h.temperature_2m[k])}</b><small>${deg(h.apparent_temperature[k])}</small></div></td><td>${p}${fallS(fallen(h,k,k+1)).map(x=>`<small>${x}</small>`).join('')}</td><td>${spd(h.wind_speed_10m[k])} ${dir(h.wind_direction_10m[k])}<small>${spd(h.wind_gusts_10m[k])}</small></td><td>${pct(h.cloud_cover[k])}</td><td class="wide">${pct(h.relative_humidity_2m[k])}</td><td class="wide">${h.uv_index[k]==null?'–<span class="sr"> not in this forecast</span>':r0(h.uv_index[k])}</td><td><i class="dot s${f.st}" role="img" aria-label="${FLY[f.st]}"></i></td></tr>`}
 const n=ds.indexOf(d)+T;
 sheet('Every hour',`<div class="hdays" role="group" aria-label="Day">${ds.map((t,k)=>`<button type="button" data-do="hours ${t}" data-k="h${t}" aria-pressed="${t==d}">${k?new Date(t+'T12:00').toLocaleDateString([], {weekday:'short'})+' '+ +t.slice(8):'Today'}</button>`).join('')}</div>
  <p class="lead2">${WC(D.weather_code[n])[1]}, high ${deg(D.temperature_2m_max[n])}, low ${deg(D.temperature_2m_min[n])}${(x=>x.length?', '+x.join(' and '):'')(fallU(dayFall(W,d)))}. Sun ${tf(D.sunrise[n])} to ${tf(D.sunset[n])}.</p>
  <table class="htb"><thead><tr><th scope="col"><span class="sr">Hour</span></th><th scope="col">Temp<small>feels</small></th><th scope="col">Rain</th><th scope="col">Wind, ${su()}<small>gusts</small></th><th scope="col">Cloud</th><th scope="col" class="wide">Humid</th><th scope="col" class="wide">UV</th><th scope="col"><span class="sr">Drone rating</span><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M9.500 10.500h5v3.500h-5ZM9.500 11 6 7.500M14.500 11 18 7.500M9.500 13.500 6 17M14.500 13.500 18 17"/></svg></th></tr></thead><tbody>${rows}</tbody></table>
  <p class="lead2 key3"><span><i class="dot s0"></i>Good to fly</span><span><i class="dot s1"></i>Caution</span><span><i class="dot s2"></i>Not recommended</span></p><p class="lead2">${TFR.state()=='ok'?'The drone rating counts the weather, storm warnings and TFRs. The Drone tab also checks the airspace.':'The drone rating counts the weather and storm warnings. The Drone tab also checks TFRs and the airspace.'}${BK.on()?' No hour is rated good, because wind higher up is not in this forecast.':''}</p>`,'hours');
 const on=$('sht').querySelector('.hdays [aria-pressed=true]');if(on)on.parentElement.scrollLeft=on.offsetLeft-on.parentElement.clientWidth/2+on.offsetWidth/2}
DO.hours=d=>hoursSheet(d);

const tile=(n,v,s,m)=>`<div class="tl" role="listitem"><span class="th">${n}</span><b>${v}</b>${m||''}<small>${s}</small></div>`;
const meter=(p,cl)=>`<span class="mt ${cl||''}" aria-hidden="true"><i style="left:${Math.max(0,Math.min(100,p)).toFixed(0)}%"></i></span>`;
function renderToday(){
 const c=W.current,h=W.hourly,d=W.daily,i=I,P=h.precipitation_probability,A=h.precipitation,now=new Date(c.time);paintSky();
 // the sun animation plays on first load, a new place, a refresh tap or a return to this tab, not on the quiet 10-minute refresh while it is on screen
 $('today').classList.toggle('go',sunAnim||!$('today').classList.contains('on'));sunAnim=false;
 const out2=wetText(),out1=nightText(),nl=nightLow(),pm=(+c.time.slice(11,13)>=12||BK.on()&&h.temperature_2m[Math.max(0,h.time.indexOf(d.time[T]+'T05:00'))]==null)&&nl; // after noon the low that counts is the coming one
 // sun by day, moon by night
 const sr=new Date(d.sunrise[T]),ss=new Date(d.sunset[T]),m=moon(),night=!c.is_day&&m;
 const sun=night?arc(m.rise,m.set,m.dt,0)+`<div class="sunl"><span>Moonrise ${tz(m.rise)}</span><span>Moonset ${tz(m.set)}</span></div><p class="note">${m.name}. Sunrise at ${tf(now>ss&&d.sunrise[T+1]||sr)}</p>`
  :arc(sr,ss,now,1)+`<div class="sunl"><span>Sunrise ${tf(sr)}</span><span>Sunset ${tf(ss)}</span></div><p class="note">${now<sr?'Before sunrise':ss>now?dur(ss-now)+' of daylight left':'The sun has set'}</p>`;
 // daily rows: a tap opens every hour of that day
 const days=d.time.map((_,k)=>k).slice(T,T+10).filter(k=>d.temperature_2m_max[k]!=null),all=days.flatMap(k=>[d.temperature_2m_min[k],d.temperature_2m_max[k]]),gmn=Math.min(...all),gs=(Math.max(...all)-gmn)||1;
 const rows=days.map(k=>{const l=d.temperature_2m_min[k],hh=d.temperature_2m_max[k],dn=new Date(d.time[k]+'T12:00');
  return `<div role="listitem"><button type="button" class="dr" data-do="hours ${d.time[k]}"><span class="d">${k==T?'Today':dn.toLocaleDateString([], {weekday:'short'})+' '+dn.getDate()}</span><span class="pp"><span class="sr">Chance of ${dayFall(W,d.time[k]).snow>=.05?'snow':'rain'}</span>${DROP}<span>${pct(d.precipitation_probability_max?d.precipitation_probability_max[k]:null)}${fallS(dayFall(W,d.time[k])).slice(0,1).map(x=>`<small>${x}</small>`).join('')}</span></span><span class="tx">${wi(d.weather_code[k],1,24,0)}<span>${WC(d.weather_code[k])[1]}</span></span><span class="l"><span class="sr">Low</span>${deg(l)}</span><span class="rg"><i style="left:${(l-gmn)/gs*100}%;right:${100-(hh-gmn)/gs*100}%;background:linear-gradient(90deg,${col(l)},${col(hh)})"></i></span><span class="hi"><span class="sr">High</span>${deg(hh)}</span></button></div>`}).join('');
 // right now
 const hum=c.relative_humidity_2m,uv=h.uv_index[i],aq=AQ&&AQ.us_aqi!=null?AQ.us_aqi:null,vis=c.visibility==null?null:c.visibility/1609.34,dew=c.dew_point_2m,pr=c.pressure_msl*.02953,pr3=(h.pressure_msl[Math.max(0,i-3)]??c.pressure_msl)*.02953;
 const tot=fallen(h,i,i+24),not=n=>tile(n,'Unknown','Not in this forecast'),dry=h.precipitation.slice(i,i+24).some((v,k)=>v==null&&(P[i+k]??100)>=30);
 $('today').innerHTML=`<div class="hero"><div><div class="t">${deg(c.temperature_2m)}</div><div class="cond">${wi(c.weather_code,c.is_day,34,0)}${WC(c.weather_code,c.is_day)[1]}</div><div class="s">${c.apparent_temperature==null?'':`Feels like ${deg(c.apparent_temperature)}. `}High ${deg(d.temperature_2m_max[T])}${d.part&&d.part[T]?' for the rest of today':''}, ${pm?'low tonight '+deg(nl.lo):'low '+deg(d.temperature_2m_min[T])}.</div></div><div>${sun}</div></div>
 <p class="lead">${out2} ${out1}</p><p class="mut" id="ncov" hidden></p>${DRV.card()}${window.AERO?AERO.card('t'):''}
 <div class="tcols"><section class="hbh"><div class="hh"><h2>Hour by hour</h2><button type="button" class="lk2" data-do="hours ${d.time[T]}">All hours</button></div>
  <div class="hmet" role="group" aria-label="What to show">${Object.entries(HM).map(([k,[a,b]])=>`<button type="button" data-do="metric ${k}" data-hm="${k}" aria-pressed="${k==hMet}" aria-label="${a}">${b}</button>`).join('')}</div>
  <div class="hsw"><div id="hsBox">${hourStrip()}</div><button type="button" class="hsn l" data-do="nudge -1" aria-label="Earlier hours"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></button><button type="button" class="hsn r" data-do="nudge 1" aria-label="Later hours"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></button></div></section>
 <section class="d10"><h2>Next ${days.length} days</h2><div class="p"><div class="list" role="list">${rows}</div></div></section>
 <section class="rnw"><h2>Right now</h2><div class="tiles" role="list">
 ${c.wind_speed_10m==null?not('Wind'):tile('Wind',spdU(c.wind_speed_10m),(c.wind_direction_10m==null?'direction unknown':'from '+dir(c.wind_direction_10m))+(c.wind_gusts_10m==null?', gusts not in this forecast':', gusts '+spd(c.wind_gusts_10m)),c.wind_direction_10m==null?'':`<svg class="wa" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${c.wind_direction_10m+180}deg)"><path fill="currentColor" d="M12 2.500 18.500 20 12 16 5.500 20Z"/></svg>`)}
 ${hum==null?not('Humidity'):tile('Humidity',hum+'%',`Dew point ${dew==null?'unknown':deg(dew)}${dew==null?'':dew<55?(hum>=70?'':', dry'):', '+(dew<65?'a bit humid':dew<70?'muggy':'oppressive')}`,meter(hum))}
 ${uv==null?not('UV index'):tile('UV index',uv<1?'Under 1':r0(uv),uv<3?'Low':uv<6?'Moderate, wear sunscreen':uv<8?'High, wear sunscreen':uv<11?'Very high, seek shade':'Extreme, seek shade',meter(uv/11*100,'uv'))}
 ${tile('Air quality',aq==null?'No reading':r0(aq),aq==null?'It did not load':aq<=50?'Good':aq<=100?'Moderate':aq<=150?'Unhealthy for sensitive groups':aq<=200?'Unhealthy':aq<=300?'Very unhealthy':'Hazardous',aq==null?'':meter(aq/300*100,'aqm'))}
 ${dry&&!(tot.water>0)?not('Rain, next 24 hours'):tot.snow>=.05?tile('Snow, next 24 hours',snowU(tot.snow),tot.rain>=.005?'and '+rainU(tot.rain)+' of rain':'Melted, '+rainU(tot.water)+' of water'):tile('Rain, next 24 hours',tot.rain<.005?'None':rainU(tot.rain),c.precipitation==null?'':c.precipitation>0?'Now '+rainU(c.precipitation)+' an hour':BK.on()&&P[i]>=20?P[i]+'% chance this hour':'Dry right now')}
 ${tile('Visibility',vis==null?'Unknown':(vis>=10?r0(vis):vis.toFixed(1))+' mi',vis==null?'Not in this forecast':vis>=6?'Clear':vis>=3?'Hazy':'Poor')}
 ${c.pressure_msl==null?not('Pressure'):tile('Pressure',SET.pres=='hPa'?r0(c.pressure_msl)+' hPa':pr.toFixed(2)+' inHg',pr<pr3-.005?'Falling':pr>pr3+.005?'Rising':'Steady')}
 ${c.cloud_cover==null?not('Cloud cover'):tile('Cloud cover',c.cloud_cover+'%',c.cloud_cover<20?'Clear sky':c.cloud_cover<60?'Some sun':'Mostly covered',meter(c.cloud_cover))}</div></section></div>`;
}

// ---------- Do the weather models agree? ----------
// The wind at this place from four weather centers' own models. The rating keeps using the one Open-Meteo picks as best here; this only says whether the others see it the same way.
const MODS=[['ecmwf_ifs025','ECMWF','Europe'],['gfs_seamless','GFS','United States'],['icon_seamless','ICON','Germany'],['gem_seamless','GEM','Canada']];
let MOD=null,modAt=0,modFor='';
async function modelData(){const l=loc,k=fkey(l);if(modFor!=k)MOD=null;else if(Date.now()-modAt<30*6e4)return;
 modFor=k;modAt=Date.now();let got=null;
 try{const j=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+(+l.lat).toFixed(3)+'&longitude='+(+l.lon).toFixed(3)+'&hourly=wind_speed_10m,wind_gusts_10m,wind_speed_120m&models='+MODS.map(m=>m[0]).join()+'&wind_speed_unit=mph&timezone=auto&forecast_hours=49',AbortSignal.timeout?{signal:AbortSignal.timeout(15000)}:{}).then(r=>r.json()),h=table(j.hourly);
  if(h){const m=MODS.map(([id,n,c])=>({n,c,ws:h['wind_speed_10m_'+id]||[],g:h['wind_gusts_10m_'+id]||[],w:h['wind_speed_120m_'+id]||[]})).filter(x=>x.g.filter((v,i)=>v!=null&&x.ws[i]!=null).length>=12);if(m.length>1)got={m,at:Object.fromEntries(h.time.map((t,i)=>[t,i]))}}}catch(e){}
 if(!got)modAt=Date.now()-25*6e4; // asked again in five minutes
 if(l===loc){MOD=got;if(W)renderDrone()}}
const windSt=(ws,g,w120)=>fly({ws,g,w120:w120??0,vis:10,precip:0,pop:0,temp:70,dew:40,lowC:0,day:1,code:0}).st; // the drone's wind limits alone
// each model's strongest gust and worst wind rating from hour a up to hour b
function modRate(a,b){return MOD.m.map(m=>{let st=0,g=-1,at=0;for(let k=a;k<b;k++){const q=MOD.at[W.hourly.time[k]];if(q==null||m.g[q]==null||m.ws[q]==null)continue;st=Math.max(st,windSt(m.ws[q],m.g[q],m.w[q]));if(m.g[q]>g){g=m.g[q];at=k}}return g<0?null:{...m,st,top:g,at}}).filter(Boolean)}
const modOK=()=>MOD&&modFor==fkey(loc)&&!SAVED&&!BK.on();
function modelRow(a,b){if(!modOK())return '';
 const r=a<0?modRate(I,I+24):modRate(a,b<0?I+24:b),N=r.length;if(N<2)return '';
 const more=r.filter(x=>x.st),g=r.map(x=>x.top),t=a<0?`Strongest gusts in the next 24 hours: ${spd(Math.min(...g))} to ${spdU(Math.max(...g))}, depending on the weather model`
  :!more.length?`All ${N} weather models keep the wind within your limits in this window`:`${more.length} of ${N} weather models see${more.length>1?'':'s'} stronger wind in this window, with gusts up to ${spdU(Math.max(...more.map(x=>x.top)))}`;
 return `<button type="button" class="mdl" data-do="models"><span class="mds" aria-hidden="true">${r.map(x=>`<i class="dot s${x.st}"></i>`).join('')}</span><span>${t}</span><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></button>`}
const MDASH=['','8 4','2 4','11 3 2 3'],MCOL=['--tx','--lo','--ok','--mut'];
DO.models=()=>{if(!modOK())return;const r=modRate(I,I+24),h=W.hourly;let cap=1;while(cap<90&&!windSt(0,cap,0))cap+=.1;cap-=.1; // the gust that turns the rating to caution
 const X=k=>6+(k-I)*(328/23),top=Math.max(cap*1.25,...r.map(x=>x.top))*1.08,Y=v=>150-v/top*138,line=m=>{let p='',up=0;for(let k=I;k<I+24&&k<h.time.length;k++){const v=m.g[MOD.at[h.time[k]]];if(v==null){up=0;continue}p+=(up?'L':'M')+X(k).toFixed(1)+' '+Y(v).toFixed(1);up=1}return p},
  st=i=>`fill="none" stroke="var(${MCOL[i%4]})" stroke-width="2.4" stroke-linejoin="round" stroke-dasharray="${MDASH[i%4]}"`,say=x=>`gusts up to ${spdU(x.top)} at ${hf(h.time[x.at])}`;
 sheet('Weather models',`<p class="lead2">Gusts over the next 24 hours, from ${r.length} weather centers.</p>
 <svg class="mch" viewBox="0 0 340 172" role="img" aria-label="Gusts over the next 24 hours. ${r.map(x=>`${x.n}: ${say(x)}`).join('. ')}. Caution starts above ${spdU(cap)}."><path d="M6 150H334" stroke="var(--ln)"/><path d="M6 ${Y(cap).toFixed(1)}H334" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4 4"/>
 ${r.map((x,i)=>`<path d="${line(x)}" ${st(i)}/>`).join('')}${[0,6,12,18].filter(q=>h.time[I+q]).map(q=>`<text x="${X(I+q).toFixed(1)}" y="168" text-anchor="${q?'middle':'start'}">${q?hf(h.time[I+q]):'Now'}</text>`).join('')}</svg>
 <div class="list mli">${r.map((x,i)=>`<div class="gr"><svg viewBox="0 0 34 10" aria-hidden="true"><path d="M1 5H33" ${st(i)}/></svg><b>${x.n}<small>${x.c}</small></b><span>${say(x)}</span></div>`).join('')}
 <div class="gr"><svg viewBox="0 0 34 10" aria-hidden="true"><path d="M1 5H33" fill="none" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4 4"/></svg><b>Caution</b><span>gusts above ${spdU(cap)}, for your drone</span></div></div>
 <p class="lead2 mno">Each model is a separate computer forecast. When they agree, the forecast is usually more certain. The rating uses the forecast that Open-Meteo picks as best for this place, so nothing here changes it.</p>`,'models')};

// ---------- Drone ----------
// the cloud line: how much height is left, then what is up there. A few low clouds don't make a ceiling, but the 500 ft rule counts them too
function cloudRow(ob,f,room,txt,low){
 const guess=!ob||ob.base==null,est=low==null||!f.ceil&&low>=30&&low<80?[tone('Unknown',1),'not in this forecast']:[tone(!f.ceil?low>=80?'Low cloud, height unknown':'No low cloud':room>=400?'400 ft usable':room>0?'Stay below '+room+' ft':guess&&low<60?'Low cloud is possible':'Ceiling too low',!f.ceil?low>=80&&guess?1:0:room>=400?guess&&low>=80?1:0:room>0||guess&&low<60?1:2),f.ceil?'ceiling '+txt.toLowerCase()+(guess?', estimate':''):''];
 if(guess)return ob&&ob.hid?[tone('Low cloud, height unknown',1),ob.amt+', no height reported']:est;
 const few=ob.few!=null,lo=few?ob.few:ob.base,old=Date.now()-ob.t>OBSOK?', '+agoT(ob.t):'';if(lo>=1e6)return [tone('No cloud below 12,000 ft',0),''];
 const ft=v=>(r0(v/100)*100).toLocaleString()+' ft',up=few?`${ob.famt} at ${ft(ob.few)}`:'',top=ob.base<1e6?`${ob.amt} at ${ft(ob.base)}`:'',near=few&&r0(ob.few/100)<9;
 return r0(ob.base/100)<9?[est[0],(near?up+', ':'')+top+old]:near?[tone('Stay clear of low clouds',1),up+old]:[tone('400 ft usable',0),(up||top)+old]}
// a redraw keeps the keyboard where it was
function renderDrone(){const el=$('dw'),a=document.activeElement,k=a&&el.contains(a)?a.dataset.do:'';drawDrone();if(k){const b=[...el.querySelectorAll('[data-do]')].find(x=>x.dataset.do==k);if(b)b.focus({preventScroll:true})}}
function drawDrone(){
 const wait=SPOTS.card(),far=SPOTS.whose();if(wait){$('dw').innerHTML=wait;return} // the pin is on its way to another place's weather. far: the weather is not the pin's, so nothing here is green
 const c=W.current,h=W.hourly,i=I,nowM=DWIN.clock(W),light=DWIN.light(W,nowM,loc),down=DWIN.sunset(W,nowM);
 const {ob,bad}=obsNow(),mea=skyAt(i),lowC=lowAt(h,i),use=mea.base!=null||mea.hid?ob||bad:null,cov=DGR.of(loc).st!='out',obsWait=cov&&inNWS(loc)&&!ob&&obsFor==fkey(loc)&&obsSt=='wait'&&Date.now()-obsAt<OBSWAIT;
 const visNo=c.visibility==null&&!(ob&&ob.vis!=null)&&!(bad&&mea.vis<3),vis=ob&&ob.vis!=null||bad&&mea.vis<3?mea.vis:(c.visibility??16093)/1609.34;
 const f=flyAt(i,{...mea,ws:c.wind_speed_10m,g:c.wind_gusts_10m,vis:visNo?undefined:vis,temp:c.temperature_2m,dew:c.dew_point_2m,dark:light,...(obsWait?{solid:false}:{})});
 const ceilTxt=f.base>12000?'Above 12,000 ft':(mea.base!=null?'':'About ')+(r0(f.base/100)*100).toLocaleString()+' ft';
 // Part 107: 3 statute miles visibility and 500 ft below cloud (107.51); daylight, twilight and night (107.29) are in windows.js
 const room=f.ceil?r0(f.base/100)*100-500:400;
 // next 24h, hour by hour, and the first good window in them
 let win='';
 // TFRs at the pin count too: in the rating, and in each hour that one is in effect. Airspace is the same all day, so it is on the card and not in the hours
 const spot=pin||{lat:loc.lat,lng:loc.lon},q=TFR.rate(spot),wn=warnAt(Date.now()),lt=boltAt(spot),ar=airRate(spot),al=DGR.of(loc).st;
 // a forecast from hours ago can't promise a good flight now
 const agoH=(Date.now()-(SAVED?SAVED.t:hourMs({hourly:{time:[c.time]},utc_offset_seconds:W.utc_offset_seconds},0)))/36e5,late={st:agoH>=3?1:0,why:agoH>=3?`This forecast is ${r0(agoH)} hours old`:''};
 // warnings that could not be checked, or lightning when storms are possible: not known is never green
 const ltx=lt.off&&!lt.wait&&!lt.st,chk=al=='err'?`Storm warnings ${ltx&&LT.st!='out'?'and lightning ':''}could not be checked, so watch the sky`:ltx&&LT.st!='out'&&DGR.risk()?'Lightning could not be checked and storms are possible, so watch the sky':'';
 // low cloud or fog in an older reading that the forecast knows nothing of
 const was=bad&&!use&&bad.base!=null&&bad.base<900?`cloud at ${r0(bad.base/100)*100} ft`:bad&&!use&&bad.hid?'cloud of unknown height':bad&&bad.vis!=null&&bad.vis<3&&vis>=3?`${bad.vis.toFixed(1)} mi of visibility`:'',oldw=was?`${bad.s.n} last reported ${was}, ${agoT(bad.t)}, and nothing newer has come, so look at the sky before you fly`:'';
 const now2=[wn,lt].sort((a,b)=>b.st-a.st),sure=Math.max(f.st,wn.st,lt.st,late.st),wx=Math.max(sure,q.wait?0:q.st),st0=Math.max(wx,chk||oldw||far?1:0,ar.wait?0:ar.st),waits=[q.wait&&'TFRs',ar.wait&&'airspace',al=='wait'&&'storm warnings',lt.wait&&'lightning',obsWait&&'the nearest airport’s cloud reading'].filter(Boolean),st=Math.max(st0,waits.length?1:0);
 const seen=!cov||!inNWS(loc)||obsWait||ob&&ob.seen||oldw?'':bad?`The newest airport reading is from ${agoT(bad.t)}, so look at the sky before you fly`:`${ob?'No airport within 25 miles has measured cloud in the last 90 minutes, so that comes':obsSt=='err'||obsSt=='wait'?'The airport reading of cloud and visibility did not load, so those come':'No airport within 25 miles has measured cloud and visibility in the last 90 minutes, so those come'} from the ${BK.on()?'backup forecast, as far as it has them':'forecast'}`;
 // the worst reason comes first; equal ones keep this order
 const why=[[9,far],...now2.map(x=>[x.st,x.why]),[q.st,q.wait?'':q.why],[ar.st,ar.why],[1,chk],[late.st,late.why],...f.R.map(r=>[r.n,r.t]),[1,oldw],[0,st0==1||bad?seen:'']].filter(x=>x[1]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
 const calm='Wind, visibility, cloud and rain are all within limits'+(al=='out'?'. Storm warnings and airspace checks cover the US only, so watch the sky':LT.st=='out'?'. Lightning is not tracked here, so watch the sky':ltx?'. Lightning could not be checked, so watch the sky':waits.length?'':', and no storms are close')+(seen?'. '+seen:'');
 const apr=st0==1&&!waits.length&&!wx&&!chk&&!oldw&&!far&&ar.need&&ar.only,head=waits.length&&st0<2?'Checking…':apr?'FAA approval needed':FLY[st],text=(waits.length&&st0<2?`Still checking ${waits.length>1?waits.slice(0,-1).join(', ')+' and '+waits[waits.length-1]:waits[0]}. `:'')+(st0&&why.length?esc(why.join('. ')):[calm,...f.R.filter(r=>!r.n).map(r=>r.t)].join('. ')); // a good rating keeps saying what was not checked, also when there is something to add
 const need=ar.need?`<span class="apr"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9.500" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>${esc(apr?ar.brief:ar.need)}.${ar.zero?' Flying here takes a separate request to the FAA.':''}</span></span>`:'';
 const hrs={},rateH=k=>hrs[k]||=k==i?(x=>({s:Math.max(sure,x),x,y:Math.max(wn.st,lt.st)}))(TFR.hour(spot,hourMs(W,k))):flyHour(k,spot,lt);
 for(let k=i;k<i+24&&k<h.time.length;k++){const r=rateH(k);if(far)r.s=Math.max(r.s,1); // another place's weather is a caution at best
  win+=`<div class="${h.is_day[k]?'':'n'}"><i class="s${r.s}" title="${hf(h.time[k])}: ${FLY[r.s]}${r.x?' (TFR)':r.y?' (storm)':''}"></i>${(k-i)%3?'':hf(h.time[k])}</div>`}
 const wd=DWIN.next(W,i,24,k=>rateH(k).s==0&&h.temperature_2m[k]!=null),a=wd?wd.ka:-1,b=wd?wd.kb:-1,because=k=>{const r=rateH(k);return !r.s?'':r.y==r.s?warnAt(hourMs(W,k),hourMs(W,k)+36e5).st==r.s?'a storm warning':'lightning':r.x==r.s?'a flight ban':(k==i?f:flyAt(k,skyAt(k))).top};DWIN.seen(wd);
 const part=q.miss||q.wait||al=='err'||al=='wait',winTxt=far?`These hours are for ${esc(loc.name)}, not the pin`:!wd?BK.on()?'No hour is rated good, because wind higher up is not in this forecast':DWIN.none(W,i,24,because):`Next good ${ar.st==2?'weather':'window'}${part&&ar.st!=2?' for weather':''}: ${DWIN.say(wd)}${ar.need&&ar.st<2?', with FAA approval':''}`;
 const alt=[['33 ft',c.wind_speed_10m],['260 ft',h.wind_speed_80m[i]],['400 ft',h.wind_speed_120m[i]]].slice(0,BK.on()?1:3),mxw=Math.max(30,...alt.map(x=>x[1]??0)),visTxt=vis<3?(Math.floor(vis*10)/10).toFixed(1):vis.toFixed(1),dark=wd?DWIN.lights(W,wd,loc):'';
 $('dw').innerHTML=`<div class="status s${st}"><b>${head}</b>${need}<span>${text}.</span><button type="button" class="dfor" data-do="mydrone">For ${esc(droneName())}<i>Change</i></button>${far&&navigator.onLine?'<button type="button" class="dfor" data-do="pinwx">Weather at the pin<i>Try again</i></button>':''}</div>
 <h2>${winTxt}</h2><div class="p dwin"><div class="win" role="img" aria-label="${winTxt}">${win}</div><div class="bf"><span class="lg"><i class="s0"></i>Good</span><span class="lg"><i class="s1"></i>Caution</span><span class="lg"><i class="s2"></i>Not recommended</span><span class="sp"></span><small>Faded is night${q.miss||q.wait?'. TFRs are not in these hours':''}${al=='err'||al=='wait'?'. Warnings are not in these hours':''}${ar.st?'. Airspace is not in these hours':''}</small></div>${far?'':(dark?`<p class="mut dwl">${dark}</p>`:'')+modelRow(a,b)}</div>${window.AERO?AERO.card('d'):''}
 <div class="two"><div><h2>Wind</h2><div class="p"><div class="compass">${c.wind_direction_10m==null?'':compass(c.wind_direction_10m,112)}<div><div class="big">${c.wind_speed_10m==null?'Unknown':spdU(c.wind_speed_10m)}</div><div class="mut" style="margin-top:6px">${c.wind_direction_10m==null?'Direction unknown':`From ${dir(c.wind_direction_10m)} (${r0(c.wind_direction_10m)}°)`}, gusts ${c.wind_gusts_10m==null?'not in this forecast':spdU(c.wind_gusts_10m)}</div></div></div>
 <div class="list" role="list">${alt.map(([l,v])=>`<div class="ab" role="listitem"><span>${l}</span><div class="bar"><i style="width:${v/mxw*100}%"></i></div><b>${v==null?'Unknown':spdU(v)}</b></div>`).join('')}</div>${BK.on()?'<p class="mut obs">Wind higher up is not in this forecast. It is often stronger than at 33 ft.</p>':''}</div></div>
 <div><div class="hh"><h2>Part 107 limits</h2>${INFB('p107')}</div><div class="p"><div class="list" role="list">
 ${visNo?kv('Visibility, 3 mi minimum',tone('Unknown',1),'not in this forecast'):kv('Visibility, 3 mi minimum',tone(ob&&ob.vis>=9.9?'10 mi or more':visTxt+' mi',vis<3?2:0),vis<3?'below minimum':'')}
 ${kv('Cloud, stay 500 ft below',...(BK.on()&&!use?BK.cloud(f,room,ceilTxt,h,i):cloudRow(use,f,room,ceilTxt,lowC)))}
 ${kv('Light',tone(['Daylight','Civil twilight','Night'][light],light?1:0),light==0?down?'sunset '+DWIN.at(down):'the sun does not set today':light==1?'flashing light required':'flashing light and night training required')}
 ${kv('Cloud cover',c.cloud_cover==null?tone('Unknown',1):c.cloud_cover+'%',c.cloud_cover==null?'not in this forecast':'')}
 ${kv('GPS satellites',SATS==null?'Unavailable':tone(SATS+' in view',SATS>=8?0:SATS>=6?1:2))}
 ${kv('Kp index',KP==null?'Unavailable':tone(KP.toFixed(1),KP<4?0:KP<5?1:2),KP==null?'':KP<4?'Good':KP<5?'Fair':KP<7?'Degraded':'Poor')}</div>${ob?`<p class="mut obs">${ob.seen&&ob.vis!=null?'Cloud and visibility':ob.seen?'Cloud':'Visibility'} measured at ${esc(ob.s.n)}, ${mi(ob.s.d)} ${dir(ob.s.b)}, ${ago(ob.t)}. ${ob.seen&&ob.vis!=null?'Later hours are':(ob.seen?'Visibility':'Cloud')+' and later hours are'} the forecast.</p>`:seen||obsWait||bad?`<p class="mut obs">${obsWait?'Checking the nearest airport…':bad?`Measured at ${esc(bad.s.n)}, ${mi(bad.s.d)} ${dir(bad.s.b)}, ${agoT(bad.t)}. No airport close by has a newer reading.`:seen+'. Look at the sky before you fly.'}</p>`:''}</div></div></div>`;
}
// status dot plus text: colour is never the only signal, and white text keeps its contrast on every sky
const tone=(t,s)=>`<i class="dot s${s}" aria-hidden="true"></i>${t}`;

// ---------- (i) notes ----------
// longer explanations live behind an (i) button, so the page itself stays short
const INFB=k=>`<button type="button" class="inf" data-do="info ${k}" aria-label="About this"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/></svg></button>`;
const INFO={
 board:['How the day board works','<p>Drag or tap anywhere on the board to read that hour in the left column. Shaded ends are before sunrise and after sunset.</p><p>Each sport has its own limits for temperature, wind, rain, wet ground, snow, darkness and air quality. A tall bar is good, a shorter one is fair and a thin line is poor. Faded parts are outside the time of day you picked.</p><p>No hour is good while a storm warning, lightning close by, a heat advisory or a flight ban is on. Warnings come from the National Weather Service and cover the US only.</p><p>The limits are common-sense ones for playing outdoors, not league rules. When you hear thunder, go inside.</p>'],
 plans:['Plans and calendar','<p>Plans and calendar events stay on this device, and there is no account. Only the town in an event\'s location is sent, to look up its forecast. A linked Google Calendar comes straight from Google to this device.</p><p>Each one shows the weather for its own hours. A plan at one of your saved places uses that place\'s forecast. A calendar event uses its own location when that names one of your spots, a town with its state or country, or a ZIP code, and says which place its forecast is for. Any other event uses the place at the top of the screen.</p><p>The forecast reaches about 15 days. Later plans show what is usual for the date, from the last five years.</p>'],
 pollen:['Pollen and air','<p>Pollen is a forecast from the Copernicus atmosphere service, in grains per cubic meter of air, and reaches 4 days ahead.</p><p>Air quality is the US index for the worst daytime hour. It is a model estimate, not a reading from a station.</p><p>This is general information, not medical advice.</p>'],
 season:['This is a season estimate','<p>There is no free pollen count for the US, so this shows where each season usually stands on this date at this latitude. Rain and cold move it down a step, and dry wind moves it up.</p><p>It can\'t see what is blooming near you. For a real count, check a local allergy station.</p><p>Air quality, fine particles and ozone are a real forecast for this place, for the worst daytime hour.</p><p>This is general information, not medical advice.</p>'],
 nopollen:['Allergies and air','<p>There is no free pollen data for this place. Air quality, fine particles, ozone and dust are a model forecast for the worst daytime hour.</p><p>This is general information, not medical advice.</p>'],
 p107:['About these limits','<p>Part 107 also limits you to 400 ft above the ground (or within 400 ft of a structure), 100 mph, and keeping the aircraft in sight.</p><p>From sunset to 30 minutes after it, and in the 30 minutes before sunrise, the drone needs a flashing light that can be seen from 3 miles away. Between those times it is night, and you need night training as well (14 CFR 107.29). In Alaska, twilight has its own length. A good window ends at sunset, unless you choose Fly after sunset in Settings, Drone.</p><p>Rain, drizzle, snow or a storm that is here now, or has a chance of 60% or more, means Not recommended. From 30% it is a caution.</p><p>Winds at 260 and 400 ft are model estimates. In the US, cloud height and visibility for now come from the nearest airport within 25 miles that measured them in the last 90 minutes. The sky over your spot can differ, so look up before you fly.</p><p>A ceiling of 500 ft or less means Not recommended, because no height is left under it. Low cloud that was measured also counts for the next hours, until the forecast has it lifting or gone.</p><p>With no airport reading, and for later hours, the cloud ceiling is estimated from the gap between temperature and dew point, about 227 ft per °F, and only when low cloud covers 30% or more. The estimate can be far too high under a flat gray sky, so a low cloud cover that nobody measured is never rated good.</p><p>GPS satellites is a prediction of satellites more than 10° above your horizon, not what your drone has locked.</p>'],
 air:['Airspace data','<p>Airspace data comes from the FAA and the National Park Service and covers the US only. It does not replace an authorization, and it can be out of date.</p><p>The airspace at the pin counts in the rating above. Where an airport’s airspace reaches the ground, you need the FAA’s approval first, and the number on the map is the highest it approves by itself. At 0 ft it approves nothing by itself, so the rating is Not recommended there however good the weather is.</p><p>The weather follows the pin too. When you move it more than a mile from your place, the whole app shows the forecast, warnings, lightning and nearest airport for the pin, and a button takes you back.</p><p>Temporary flight restrictions (TFRs) are the red striped areas. They come from the FAA\'s own list, which this app reads again every few minutes, and the pin and the drone rating are checked against them. Tap one for its times, heights and notice.</p><p>A solid line is in effect, or has no times to go by. A dashed line starts later or is outside its daily hours. Stadium games and races come from the FAA\'s own event feed, as a circle that reaches 3 nautical miles from the stadium, from an hour before to an hour after. Some other notices have no shape, so they are listed under the pin instead. A TFR can have exceptions, and a new one can appear at any time. Confirm at <a href="https://tfr.faa.gov" target="_blank" rel="noopener">tfr.faa.gov</a> right before you fly.</p>'],
 chk:['About this checklist','<p>It follows 14 CFR 107.49 and the preflight lists in FAA Advisory Circular 107-2A. It is a memory aid, not legal advice, and your aircraft manual comes first.</p><p>With goggles on, you can’t watch the sky yourself, so the FAA rules call for a visual observer who can.</p><p>Your ticks stay on this device for 12 hours, or until you clear the list.</p>']};
DO.info=k=>{if(!Object.hasOwn(INFO,k))return;$('infH').textContent=INFO[k][0];$('infB').innerHTML=INFO[k][1];$('infd').showModal()};

// FAA open data (US only). A point or box query against one of the FAA's public map services.
const FAA='https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/';
const box=(w,s,e,n)=>'geometryType=esriGeometryEnvelope&geometry='+[w,s,e,n].join(',');
// nautical miles and compass bearing from the pin
function nm(lat,lon){const R=Math.PI/180,x=(lon-pin.lng)*R*Math.cos(pin.lat*R),y=(lat-pin.lat)*R;return [Math.hypot(x,y)*3440.07,dir((Math.atan2(x,y)/R+360)%360)]}
// Airspace layers, drawn on the Drone map and checked against the pin. Colours follow the usual drone-map scheme:
// blue controlled airspace, red restricted, orange national security, yellow FRIA outline, olive national parks.
// adv() returns [title, what to do, severity]: 0 information, 1 caution, 2 do not fly without permission.
const svc=s=>FAA+s+'/FeatureServer/0',SUA={R:'Restricted area',P:'Prohibited area',W:'Warning area',A:'Alert area',MOA:'Military operations area'};
const mil=(p,part)=>['National security restriction: '+p.Base,(part?'Part-time restriction. ':'')+'No drone flights from '+String(p.Floor).toLowerCase()+' to '+p.Ceiling+' without permission from the facility.',2];
const AIR=[
 {n:'National park',u:'https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2',f:'UNIT_NAME',z:7,c:'#a8931a',o:.3,
  adv:p=>[p.UNIT_NAME,'National Park Service land. Launching, landing or flying a drone here needs a permit from the park.',1]},
 // only surface areas need authorization (107.41); shelves that start above the ground are left out
 {n:'Controlled airspace',u:svc('Class_Airspace'),w:"(CLASS IN ('B','C','D') AND (LOWER_VAL=0 OR LOWER_VAL IS NULL)) OR LOCAL_TYPE='CLASS_E2'",f:'NAME,CLASS',z:7,c:'#2f8fe8',o:.08,line:2,/* light fill and a firm outline, so the grid colours inside stay true */
  adv:p=>[p.NAME,'Class '+p.CLASS+' down to the surface. Get authorization through LAANC or FAADroneZone before you fly.',1]},
 {n:'LAANC altitude grid',u:svc('FAA_UAS_FacilityMap_Data'),f:'CEILING,APT1_FAAID,APT1_LAANC',z:11,max:2000,/* from zoom 11 a screen holds under 2,000 cells even over a big city */
  adv:p=>num(p.CEILING)==null?['UAS Facility Map: no height given','Look the limit up in a LAANC app or FAADroneZone before you fly.',1]:['UAS Facility Map: '+p.CEILING+' ft','The highest altitude the FAA will authorize here without further review'+(p.APT1_FAAID?' ('+p.APT1_FAAID+(p.APT1_LAANC?', LAANC available':', request in FAADroneZone')+')':'')+'.',p.CEILING?1:2]},
 {n:'Restricted airspace',u:svc('Special_Use_Airspace'),w:"LOWER_VAL='0'",f:'NAME,TYPE_CODE,TIMESOFUSE',z:6,c:'#d6453d',o:.3,
  adv:p=>[p.NAME,(SUA[p.TYPE_CODE]||'Special use airspace')+' from the surface. Times of use: '+String(p.TIMESOFUSE||'not published').toLowerCase()+'.',/^[RP]$/.test(p.TYPE_CODE)?2:1]},
 {n:'National security',u:svc('DoD_Mar_13'),f:'Base,Floor,Ceiling',z:7,c:'#e8632b',o:.35,adv:p=>mil(p)},
 {n:'National security, part-time',u:svc('Part_Time_National_Security_UAS_Flight_Restrictions'),f:'Base,Floor,Ceiling',z:7,c:'#e8632b',o:.15,adv:p=>mil(p,1)},
 {n:'FRIA',u:svc('FAA_Recognized_Identification_Areas'),f:'title',z:9,c:'#d9a400',o:0,
  adv:p=>['FRIA: '+p.title,'You may fly without Remote ID only while both you and the drone stay inside this area.',0]}],
 APT={u:svc('US_Airport'),f:'IDENT,NAME,TYPE_CODE,ELEVATION',z:9,max:500};
// LAANC ceiling to colour: red means no automatic approval, green means the full 400 ft; the number is printed on each cell when zoomed in
{const sev=(n,p)=>AIR.find(a=>a.n==n).adv(p)[2]; // self-check: the airspace advice keeps its severities (0 info, 1 caution, 2 restricted)
 console.assert(sev('Controlled airspace',{NAME:'X',CLASS:'D'})==1&&sev('LAANC altitude grid',{CEILING:0})==2&&sev('LAANC altitude grid',{CEILING:200})==1
  &&sev('Restricted airspace',{NAME:'R-1',TYPE_CODE:'R'})==2&&sev('National security',{Base:'X',Floor:'Surface',Ceiling:"400'"})==2&&sev('FRIA',{title:'X'})==0,'airspace advice self-check failed')}
const gridCol=c=>c>=400?'#2e9e4f':c>=300?'#8cbf3f':c>=200?'#e6c229':c>=100?'#f08a24':c>0?'#e25a2c':'#c62f2f';
const aq=(a,geo,n,extra='')=>fetch(a.u+'/query?where='+encodeURIComponent(a.w||'1=1')+'&'+geo+'&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields='+a.f+'&resultRecordCount='+n+extra+'&f=geojson',AbortSignal.timeout?{signal:AbortSignal.timeout(12000)}:{}).then(r=>r.json()).then(j=>{if(!j.features)throw 0;return j.features});

// The pin starts on the chosen place; tapping the airspace map moves it. Every layer is asked what covers that point.
// AIRS is the answer for the pin in short: st is wait, ok, part (some layers are missing) or err; adv the advisories with the worst first; need the approval a drone needs here, and max the height the FAA gives it for without a review
let AIRS={st:'wait',adv:[]};
let pin,pinFor,pinSeq=0,amap,pinMk,chart=false,airH=''; // chart: the sectional is the base map; airH: what the airspace layers say about the pin
// TFRs come from their own list (tfr.js), so they show at once and again whenever that list changes, whatever the airspace layers are doing
function drawAir(){const b=$('air'),o=b.querySelector('.nosh[open]');b.innerHTML=`<div class="list" role="list">${kv('Pin',pin.lat.toFixed(4)+', '+pin.lng.toFixed(4))}${TFR.html(pin)}</div>${airH}${TFR.others()}`;
 if(o&&b.querySelector('.nosh'))b.querySelector('.nosh').open=true} // a fresh list leaves the open part open
TFR.on(()=>{if(pin)drawAir();if(!W)return;if(droneSeen)renderDrone();if(ACT.flies())ACT.render()});
async function checkPin(p){
 pin=p||{lat:loc.lat,lng:loc.lon};const me=++pinSeq,pos=pin.lat.toFixed(4)+', '+pin.lng.toFixed(4);
 const dlon=Math.min(10,.17/Math.cos(pin.lat*Math.PI/180)); // 10 nm east and west: a degree of longitude shrinks toward the poles
 if(pinMk)pinMk.setLatLng(pin);SPOTS.moved();
 airH=`<p class="mut" style="margin:12px 0">Checking airspace at ${pos}…</p>`;AIRS={st:'wait',adv:[]};drawAir();TFR.load();if(W)renderDrone(); // the rating follows the pin
 // every layer answers in its own time. An answer that forbids flying counts at once, so one slow layer can't hold back a known 0 ft
 const res=[...AIR,APT].map(()=>({})),tell=end=>{if(me!==pinSeq)return;
  const ok=k=>res[k].status=='fulfilled',got=AIR.flatMap((a,k)=>ok(k)?res[k].value.map(f=>({a,v:a.adv(f.properties)})):[]).sort((x,y)=>y.v[2]-x.v[2]),adv=got.map(x=>x.v),miss=AIR.filter((a,k)=>!ok(k)&&a.n!='FRIA'); // where Remote ID can be off (FRIA) never stops a flight
  const ctl=ok(1)?res[1].value.map(f=>String(f.properties.CLASS||'').slice(0,2)).sort()[0]:null,cells=ok(2)?res[2].value.map(f=>num(f.properties.CEILING)).filter(v=>v!=null):[]; // the pin can sit on the line between two squares: the lower one counts. B is stricter than C, D and E
  const laanc=ok(2)&&res[2].value.length>0&&res[2].value.every(f=>+f.properties.APT1_LAANC);
  AIRS={st:!end?'wait':miss.length==AIR.length-1?'err':miss.length?'part':'ok',adv,near:got.filter(x=>x.v[2]==1&&/^(Restricted airspace|National security)/.test(x.a.n)).map(x=>x.v[0]),need:ctl||ok(2)&&res[2].value.length?{cls:ctl||'',max:cells.length?Math.min(...cells):null,laanc,unk:!ok(2)}:null};
  if(!end){if(W)renderDrone();return}
  const lost=res.filter(r=>r.status!='fulfilled').length,again='<button class="reset" data-do="pinagain">Check this spot again</button>';
  if(AIRS.st=='err')airH=`<p style="margin:12px 0">Airspace data for ${pos} did not load. The FAA server is shared and is sometimes busy for a minute. Until it loads, pick Sectional chart with the layers button on the map, or look in a LAANC app.<br>${again}</p>`;
  else{const free=ok(1)&&ok(2)&&!adv.some(x=>x[2]); // nothing here asks for caution; an empty result is also what a pin outside the US returns, so it is never worded as permission
   const near=ok(AIR.length)&&res[AIR.length].value.map(f=>({...f.properties,d:nm(f.geometry.coordinates[1],f.geometry.coordinates[0])})).filter(x=>x.d[0]<=10).sort((x,y)=>x.d[0]-y.d[0])[0]; // the box corners reach past 10 nm
   const item=([t,d,s])=>`<div class="adv" role="listitem"><i class="dot s${s||'i'}" role="img" aria-label="${['Information','Caution','Restricted'][s]}"></i><div><b>${esc(t)}</b><small>${esc(d)}</small></div></div>`;
   airH=`<div class="list" role="list">${kv('Other airspace',adv.length?tone(adv.length+(adv.length>1?' advisories':' advisory'),adv[0][2]||'i'):AIRS.st=='ok'?tone('No advisories','i'):tone('Only partly checked',1))}
  ${adv.map(item).join('')}${free?`<div class="adv" role="listitem"><i class="dot si" role="img" aria-label="Information"></i><div><b>No controlled airspace found here in FAA data</b><small>FAA data covers the US only. Outside the US, check with the local aviation authority.</small></div></div>`:''}
  ${kv('Nearest airport or heliport',near?esc(near.NAME)+' ('+esc(near.IDENT)+')':ok(AIR.length)?'None within 10 nm':'Unavailable',near?near.d[0].toFixed(1)+' nm '+near.d[1]:'')}</div>
  ${lost?`<p class="mut" style="margin:10px 0">Some airspace layers did not load, so this list may be incomplete.</p>${again}`:''}`}
  drawAir();if(W){renderDrone();if(ACT.flies())ACT.render()}};
 await Promise.allSettled([...AIR.map(a=>aq(a,'geometryType=esriGeometryPoint&geometry='+pin.lng+','+pin.lat,20,'&returnGeometry=false')),aq(APT,box(pin.lng-dlon,pin.lat-.17,pin.lng+dlon,pin.lat+.17),200)].map((p,k)=>p.then(value=>{res[k]={status:'fulfilled',value};if(k<AIR.length&&value.length)tell()},()=>{res[k]={status:'rejected'}})));
 tell(1);
}
// what the airspace at the pin means for the rating. need: the approval, in words for the card. Unchecked airspace holds the rating at caution, like unchecked TFRs
function airRate(p){if(!TFR.look(p).us)return {st:0,why:''};
 const n=AIRS.need,zero=!!n&&n.max===0,top=AIRS.adv.filter(a=>a[2]==2&&!/^UAS Facility Map/.test(a[0])),err=AIRS.st=='err'||AIRS.st=='part',miss=AIRS.st=='err'?'Airspace could not be checked, so look it up before you fly':AIRS.st=='part'?'Airspace was only partly checked, so look it up before you fly':'';
 if(AIRS.st=='wait'&&!zero&&!top.length)return {st:1,why:'',wait:1};
 const park=AIRS.adv.find(a=>/^National Park Service/.test(a[1])),near=AIRS.near||[],cls=n&&n.cls?`Class ${n.cls} airspace`:'',how=n&&n.max?n.laanc?`LAANC can approve up to ${n.max} ft at once`:`ask in FAADroneZone, for up to ${n.max} ft`:n&&n.unk?'the height limit did not load, and it can be 0 ft':'',
  need=!n?'':zero?`No automatic FAA approval${cls?' in this '+cls:' here'}: the FAA’s map says 0 ft`:`FAA approval needed${cls?' for '+cls:''}${how?': '+how:''}`;
 return {st:zero||top.length?2:n||miss||park||near.length?1:0,need,zero,brief:n?`${cls?cls+'. ':''}${how?how[0].toUpperCase()+how.slice(1):'Ask the FAA for it before you fly'}`:'',only:!miss&&!top.length&&!park&&!near.length,
  why:[...top.slice(0,2).map(a=>a[0]+(/restriction|area/i.test(a[0])?'':/^P-/.test(a[0])?', a prohibited area':', a restricted area')),park?'Flying from national park land needs a permit':'',...near.slice(0,2).map(t=>t+' starts at the ground here, so check its times'),miss].filter(Boolean).join('. ')}}
function initAir(){
 if(amap){amap.invalidateSize();return}
 amap=L.map('amap',{fadeAnimation:false,markerZoomAnimation:false}).setView(pin||[loc.lat,loc.lon],11);WXPRUNE(amap);
 // plain grey base so the airspace colours carry the map; place names are a second tile layer drawn above it
 // The map can start between two pixels, because the words above it have any height. On an iPhone its squares then end up two of the screen's pixels apart, and the dark card shows through as thin lines.
 // So on a sharp screen each square is one point (three of those pixels) larger and lies over the edge of the next. Leaflet's blending would make that edge lighter, so it is switched off here.
 const snug=l=>devicePixelRatio<2?l:l.on('tileloadstart',({tile:t})=>{for(const k of['width','height'])t.style[k]=parseFloat(t.style[k])+1+'px';t.style.mixBlendMode='normal'});
 const esri=n=>snug(L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_'+n+'/MapServer/tile/{z}/{y}/{x}',WXLIVE({maxNativeZoom:16,maxZoom:18,attribution:'Base map: Esri'},250,1)));
 const light=L.layerGroup([esri('Base'),esri('Reference')]).addTo(amap);
 // The FAA publishes the sectional for zoom 8 to 12.
 const sect=snug(L.tileLayer('https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/VFR_Sectional/MapServer/tile/{z}/{y}/{x}',WXLIVE({minZoom:6,minNativeZoom:8,maxNativeZoom:12,maxZoom:18,keepBuffer:1,attribution:'Sectional chart: FAA'},250,1)));
 const tfr=TFR.layer(WXLIVE).addTo(amap);
 APT.layer=L.geoJSON(null,{pointToLayer:(f,ll)=>L.circleMarker(ll,{radius:f.properties.TYPE_CODE=='AD'?6:4,color:'#fff',weight:1.5,fillColor:'#c2185b',fillOpacity:1}),
  onEachFeature:(f,l)=>l.bindPopup(`<b>${esc(f.properties.NAME)}</b> (${esc(f.properties.IDENT)})<br>${f.properties.TYPE_CODE=='HP'?'Heliport':f.properties.TYPE_CODE=='AD'?'Airport':'Landing site'}, elevation ${r0(f.properties.ELEVATION)} ft`)}).addTo(amap);
 const over={'TFRs':tfr,'Airports and heliports':APT.layer};
 AIR.forEach(a=>{over[a.n]=a.layer=L.geoJSON(null,{interactive:false,
  // grid cells are tiles coloured by ceiling with a thin white seam; every other layer is one colour
  style:f=>{const c=f.properties.CEILING;return c==null?{color:a.c,weight:a.line||(a.o?1:2.5),fillColor:a.c,fillOpacity:a.o}:{color:'#fff',opacity:.9,weight:1,fillColor:gridCol(c),fillOpacity:chart?.35:.72}}, // lighter over the sectional, so the chart stays readable
  onEachFeature:(f,l)=>{if(f.properties.CEILING!=null&&amap.getZoom()>=12)l.bindTooltip(String(+f.properties.CEILING||0),{permanent:true,direction:'center',className:amap.getZoom()>=13?'gl b':'gl'})}}).addTo(amap)});
 L.control.layers({'Airspace map':light,'Sectional chart':sect},over).addTo(amap);
 // each layer is fetched for the area on screen, simplified to the current zoom, and only when zoomed in enough to be useful
 let seq=0;
 async function fill(){const me=++seq,b=amap.getBounds(),e=box(b.getWest(),b.getSouth(),b.getEast(),b.getNorth()),z=amap.getZoom(),tol='&geometryPrecision=5&maxAllowableOffset='+(360/2**(z+8)).toFixed(6);let bad=0,hid=0;
  await Promise.all([...AIR,APT].map(async a=>{if(!amap.hasLayer(a.layer))return;if(z<a.z){a.layer.clearLayers();hid++;return}
   try{const f=await aq(a,e,a.max||300,tol);if(me===seq)a.layer.clearLayers().addData(f)}catch(x){bad++}}));
  if(me===seq)$('ms').textContent=bad?'Some FAA layers did not load. Move the map to try again.':(hid?'Zoom in to see every layer. ':'')+(L.Browser.mobile?'Tap the map to move the pin. Drag to move the map.':'Click the map to move the pin and check that spot.')}
 amap.on('moveend overlayadd',fill);fill();
 amap.on('baselayerchange',e=>{chart=e.layer===sect;AIR.forEach(a=>a.layer.setStyle(a.layer.options.style))});
 amap.on('zoomstart',()=>AIR.forEach(a=>a.layer.eachLayer(l=>l.unbindTooltip()))); // numbers sized for the old zoom would pile up until the new cells arrive
 pinMk=L.marker(pin||[loc.lat,loc.lon],{alt:'Pin',keyboard:false}).addTo(amap);
 amap.on('click',e=>{checkPin(e.latlng);const h=TFR.popup(e.latlng,amap);if(h)L.popup({offset:[0,-34],maxWidth:270,minWidth:200,maxHeight:Math.max(120,Math.min(260,amap.getSize().y-176)),autoPanPaddingTopLeft:[14,84],autoPanPaddingBottomRight:[14,14]}).setLatLng(e.latlng).setContent(h).openOn(amap)});
}

// Radar tab: the map fills the screen; radar.js runs the loop, the extra layers and the forecast sheet
function initRadar(){
 if(map){map.invalidateSize();lyApply();return}
 const touch=matchMedia('(pointer:coarse)').matches; // phones zoom with two fingers, so they get no zoom buttons
 map=L.map('map',{fadeAnimation:false,markerZoomAnimation:false,zoomControl:!touch,attributionControl:false}).setView([loc.lat,loc.lon],8);WXPRUNE(map);
 L.control.attribution({position:innerWidth>760?'bottomright':'topleft',prefix:false}).addTo(map);
 setBase(bmKey);
 mk=L.marker([loc.lat,loc.lon],{alt:'Your location',keyboard:false}).addTo(map);drawStrikes();lyInit();
 RX.start();RX.home(8);lyKeys();SPOTS.map(map);
}
// Map colour: four base maps, remembered. Grey and satellite maps get their place names on a layer above the radar, so towns stay readable through rain.
const esriT=(p,o)=>L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/'+p+'/MapServer/tile/{z}/{y}/{x}',WXLIVE({maxZoom:18,keepBuffer:1,updateWhenZooming:false,zIndex:1,...o},250,1));
let bmKey=store('bm')||'streets',bmL=[];
function setBase(k){
 if(!['streets','light','dark','sat'].includes(k))k='streets';bmKey=k;store('bm',k);
 document.querySelectorAll('.bm button').forEach(b=>b.setAttribute('aria-checked',b.dataset.b==k));
 if(!map)return;bmL.forEach(l=>map.removeLayer(l));
 if(!map.getPane('wxlabels')){const p=map.createPane('wxlabels');p.style.zIndex=350;p.style.pointerEvents='none'}
 const lab=p=>esriT(p,{pane:'wxlabels',maxNativeZoom:16,zIndex:1});
 if(k=='streets'){const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',WXLIVE({maxZoom:18,keepBuffer:1,updateWhenZooming:false,zIndex:1,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'},250,1));let er=0;
  // if OpenStreetMap turns the app away, Esri's street map takes its place
  osm.on('tileerror',()=>{if(++er==3&&map.hasLayer(osm)){map.removeLayer(osm);const e=esriT('World_Street_Map',{attribution:'Street map: Esri'});bmL=[e];e.addTo(map)}});bmL=[osm]}
 else if(k=='sat')bmL=[esriT('World_Imagery',{maxNativeZoom:18,attribution:'Imagery: Esri, Maxar, Earthstar Geographics'}),lab('Reference/World_Boundaries_and_Places')];
 else{const n=k=='dark'?'Dark':'Light';bmL=[esriT('Canvas/World_'+n+'_Gray_Base',{maxNativeZoom:16,attribution:'Base map: Esri'}),lab('Canvas/World_'+n+'_Gray_Reference')]}
 bmL.forEach(l=>l.addTo(map));$('map').dataset.bm=k;if(windL&&map.hasLayer(windL))windL._reset()} // the wind streaks change tint with the map
document.querySelectorAll('.bm button').forEach(b=>b.onclick=()=>setBase(b.dataset.b));setBase(bmKey);

// More map layers: satellite clouds, wind, air quality and hurricanes (data and drawing are in layers.js).
// Each toggle is remembered. Data loads only while its layer is on and the map is open; the hurricane center loads whenever the map opens.
const LY=Object.assign({cloud:false,wind:false,aq:false,trop:true},store('lyr')||{}),lyKey={},gBusy={},gErr={};
let SATF=null,satHost=LW,satAt=0,satL,windL,aqL,tropG,WD=null,AQD=null,TROP=null,tropErr=0,tropBusy=0,gridT;
document.querySelectorAll('#rxd [data-l]').forEach(b=>{const k=b.dataset.l;b.setAttribute('aria-checked',LY[k]);
 b.onclick=()=>{LY[k]=!LY[k];store('lyr',LY);b.setAttribute('aria-checked',LY[k]);lyApply(k)}});
const lyKeys=()=>{$('lkx').innerHTML=[...['cloud','wind','aq','trop'].filter(k=>LY[k]&&lyKey[k]).map(k=>lyKey[k]),...RX.keys()].map(t=>`<p class="lk">${t}</p>`).join('');RX.status()};
function lyApply(only){if(!map||!window.WXL)return;const on=k=>!only||only==k;
 if(on('cloud'))clouds();if(on('wind')||on('aq'))grids();if(on('trop'))trop();lyKeys()}
function lyInit(){if(!window.WXL)return;
 map.on('moveend',()=>{if(LY.wind||LY.aq)grids()});
 // a tap on the map reads the wind and air quality at that spot
 map.on('click',e=>{const t=[];
  if(LY.wind&&WD){const w=WXL.windAt(map,WD,e.latlng);if(w)t.push(`<b>Wind</b> ${spdU(w.mph)} from the ${dir(w.from)}${w.gust!=null?`, gusts ${spdU(w.gust)}`:''}`)}
  if(LY.aq&&AQD){const a=WXL.aqAt(map,AQD,e.latlng);if(a!=null)t.push(`<b>Air quality</b> ${r0(a)}: ${WXL.aqBand(a)[1]}`)}
  RX.tap(e.latlng,t)});
 lyApply()}
// clouds: the newest picture from the satellite mosaic that the radar server also lists; it changes about once an hour
function satFrames(j){SATF=((j&&j.satellite&&j.satellite.infrared)||[]).filter(f=>f&&/^\/[\w./-]+$/.test(f.path));satHost=/^https:\/\/([a-z0-9-]+\.)*librewxr\.net$/.test(j&&j.host)?j.host:LW;satAt=Date.now()}
async function clouds(){
 if(!LY.cloud){if(satL&&map.hasLayer(satL))map.removeLayer(satL);return}
 if(SATF&&Date.now()-satAt>40*6e4){satAt=Date.now();try{satFrames(await fetch(LW+'/public/weather-maps.json').then(r=>r.json()))}catch(e){}}
 const f=SATF&&SATF[SATF.length-1];
 if(!f){lyKey.cloud=SATF?'<b>Clouds</b> did not load. Try again later.':'<b>Clouds</b>: loading…';return lyKeys()}
 const u=satHost+f.path+'/256/{z}/{x}/{y}/0/0_0.png';
 if(!satL)satL=L.tileLayer(u,WXLIVE({opacity:.7,maxNativeZoom:7,maxZoom:18,zIndex:4,keepBuffer:0,updateWhenZooming:false,updateWhenIdle:true,className:'wxsat',attribution:'Clouds: NOAA GMGSI'},400));else if(satL._url!=u)satL.setUrl(u);
 if(!map.hasLayer(satL))satL.addTo(map);
 lyKey.cloud=`<b>Clouds</b> from weather satellites at ${tf(f.time*1000)}. Brighter means thicker or higher cloud.`;lyKeys()}
// wind and air quality: a grid of points over the visible map (see layers.js), kept for 20 minutes while the view stays inside it
const fresh=d=>WXL.gridOK(map,d);
function grids(){clearTimeout(gridT);
 if(!LY.wind&&windL&&map.hasLayer(windL))map.removeLayer(windL);
 if(!LY.aq&&aqL&&map.hasLayer(aqL))map.removeLayer(aqL);
 gridT=setTimeout(gridLoad,450)}
async function gridLoad(){
 if(!map||!$('radar').classList.contains('on')||document.hidden)return;
 await Promise.all(['wind','aq'].map(async k=>{if(!LY[k]||gBusy[k])return;
  let d=k=='wind'?WD:AQD;
  if(!fresh(d)){gBusy[k]=1;if(!d){gridKey(k);lyKeys()}
   try{d=await WXL.fetchGrid(k,WXL.gridFor(map,k[0]));if(k=='wind')WD=d;else AQD=d;gErr[k]=0}catch(e){gErr[k]=1}
   gBusy[k]=0}
  gridDraw(k)}));
 lyKeys();if(LY.wind&&WD&&!gErr.wind&&!fresh(WD)||LY.aq&&AQD&&!gErr.aq&&!fresh(AQD))grids()} // the map moved while loading
function gridDraw(k){
 if(!LY[k])return gridKey(k);
 if(k=='wind'&&WD){if(!windL)windL=new(WXL.windLayer())();if(windL.w!==WD)windL.setData(WD);if(!map.hasLayer(windL))windL.addTo(map)}
 if(k=='aq'&&AQD&&(!aqL||aqL.d!==AQD)){if(aqL)map.removeLayer(aqL);
  aqL=L.imageOverlay(WXL.aqImage(AQD),[AQD.g.nw,AQD.g.se],{opacity:.4,interactive:false,className:'wxaq',pane:'tilePane',zIndex:3,alt:''} /* with the map tiles, under the clouds and the radar */);aqL.d=AQD}
 if(k=='aq'&&aqL&&!map.hasLayer(aqL))aqL.addTo(map);
 gridKey(k)}
function gridKey(k){const d=k=='wind'?WD:AQD,nm=k=='wind'?'Wind':'Air quality';
 if(!d){lyKey[k]=gErr[k]?`<b>${nm}</b> did not load${navigator.onLine?'':' because you are offline'}. Move the map to try again.`:`<b>${nm}</b>: loading…`;return}
 lyKey[k]=k=='wind'
  ?`<b>Wind</b> at ${tf(d.t)}. Streaks drift with the wind, and longer streaks mean stronger wind. Tap the map for a reading.`
  :`<b>Air quality</b> index at ${tf(d.t)}, a model estimate:`+WXL.AQB.slice(0,5).map(([m,n,c])=>`<span><i class="sq" style="background:rgb(${c})"></i>${n}</span>`).join('')+'<span>Tap the map for a reading.</span>'}
// hurricane center: storms and outlook areas from the National Hurricane Center, checked when the map opens and every 15 minutes after that
async function trop(){
 if(!tropG)tropG=L.layerGroup();
 if(LY.trop){if(!map.hasLayer(tropG))tropG.addTo(map)}else if(map.hasLayer(tropG))map.removeLayer(tropG);
 if((!TROP||Date.now()-TROP.t>15*6e4)&&!tropBusy){tropBusy=1;tropPanel();
  try{TROP=await WXL.tropics();tropErr=0;WXL.tropDraw(tropG,TROP)}catch(e){tropErr=1}
  tropBusy=0}
 tropPanel();lyKeys()}
function tropPanel(){
 $('trop').innerHTML=WXL.tropHTML(TROP,loc.name.replace(/ \(approx\.\)$/,''),loc.lat,loc.lon,tropErr);
 $('trop').querySelectorAll('.hu').forEach(b=>b.onclick=()=>{const s=TROP.storms[+b.dataset.s];
  if(!LY.trop)document.querySelector('#rxd [data-l=trop]').click();
  RX.expand(false);map.fitBounds(WXL.stormBounds(s))});
 const n=TROP?TROP.storms.length:0,o=TROP?TROP.outlook.length:0;
 lyKey.trop=!TROP?(tropErr?'<b>Hurricanes</b> did not load.':'<b>Hurricanes</b>: loading…')
  :n?`<b>Hurricanes</b>: ${n} active. White areas are forecast cones; dots are forecast positions:`+['Depression','Tropical storm','Hurricane','Major hurricane'].map((x,i)=>`<span><i style="background:${['#6cbcff','#3ddc65','#ffc933','#ff5a4f'][i]}"></i>${x}</span>`).join('')+'<span>Tap a storm below to see it.</span>'
  :`<b>Hurricanes</b>: none active.${o?' Dashed areas are where the Hurricane Center is watching for new storms.':''}`}

// tabs: the URL hash holds the open tab, so Back and bookmarks work. The map tab keeps its old "radar" hash.
const TABS=['today','acts','drone','radar'];
// The map library and the satellite maths are only for Radar and Drone. They load once the forecast is on the page, or at once when one of those tabs opens, so the forecast never waits for them.
const LIB={};let libOK=false;
const libFile=u=>LIB[u]||(LIB[u]=new Promise((ok,no)=>{const css=u.endsWith('css'),e=document.createElement(css?'link':'script');e.onload=ok;e.onerror=()=>{e.remove();delete LIB[u];no(u)}; // one that failed is asked for again next time
 if(css){e.rel='stylesheet';e.href=u;document.querySelector('link[href="app.css"]').before(e)}else{e.src=u;document.head.append(e)}})); // the app's own styles stay last, so they still win
const libs=()=>Promise.all(['lib/leaflet.css','lib/leaflet.js','lib/satellite.min.js'].map(libFile)).then(()=>{libOK=true});
function mapTab(t){const open=()=>{if($(t).classList.contains('on'))t=='radar'?initRadar():initAir()};
 if(libOK)return open();
 libs().then(open,()=>{$(t=='radar'?'rt':'ms').textContent='The map did not load. Open this tab again to retry.'})}
function show(t){if(!TABS.includes(t)||t=='radar'&&document.documentElement.classList.contains('offline'))t='today';
 document.querySelectorAll('nav button').forEach(b=>{const on=b.dataset.t==t;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(on)document.title=b.querySelector('.nl').textContent+' | Weather DX'});
 if(t=='today'&&!$('today').classList.contains('on'))$('today').classList.add('go');
 TABS.forEach(x=>$(x).classList.toggle('on',x==t));RX.shown(t=='radar');slide();if(t=='drone'){if(!droneSeen){droneSeen=true;pinHere();if(W)droneData()}else if(W)renderDrone()}if(t=='radar'||t=='drone')mapTab(t);window.scrollTo(0,0)}
// the background shown again behind the iPhone's clock (see #cap in app.css) is only needed while something is scrolled under it
// The two charts are busy drawings. While Today's loose words slide over one, it fades towards its paper, so they stay easy to read (see html.dim in scenes.css).
const capOn=()=>{const h=document.documentElement,e=scrollY>30&&CHARTS.includes(h.dataset.look)&&document.querySelector('#today.on .lead');$('cap').classList.toggle('on',scrollY>4);h.classList.toggle('dim',!!e&&e.getBoundingClientRect().bottom>0)};addEventListener('scroll',capOn,{passive:true});capOn();
// tab indicator: placed at once the first time and on resize, glides when the tab changes
const NAV=document.querySelector('nav'),IND=NAV.querySelector('.ind');let slidAt=0;
function slide(now){const b=NAV.querySelector('button.on');if(!b)return;
 now=now||!NAV.classList.contains('slid');if(now)NAV.classList.add('still','slid');else slidAt=performance.now();
 IND.style.width=b.offsetWidth+'px';IND.style.transform=`translateX(${b.offsetLeft}px)`;
 if(now){IND.offsetWidth;NAV.classList.remove('still')}}
// the bold label changes the bar's width mid-glide, so a resize then retargets the glide instead of jumping
if(window.ResizeObserver)new ResizeObserver(()=>slide(performance.now()-slidAt>400)).observe(NAV);else addEventListener('resize',()=>slide(1));
// colour key for the airspace map, built from the same table that draws it
$('key').innerHTML=AIR.filter(a=>!/part-time/.test(a.n)).map(a=>a.c?`<span><i style="${a.o?'background:'+a.c:'border:2px solid '+a.c}"></i>${a.n}</span>`
 :`<span>LAANC ceiling, ft:${[0,50,100,200,300,400].map(v=>` <i style="background:${gridCol(v)}"></i>${v}`).join('')}</span>`).join('')+TFR.key()+'<span><i style="background:#c2185b;border-radius:50%"></i>Airport or heliport</span>';
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>location.hash=b.dataset.t);
onhashchange=()=>show(location.hash.slice(1));show(location.hash.slice(1)||SET.tab); // with no tab in the address, the app opens on the tab picked in Settings

// location
// Follow the map: the place becomes the spot under the cross after a drag. It is not added to Saved places.
// first: nobody has picked it (START), so it is not kept
function followLoc(l,first){if(!place(l))return;loc=l;W=null;SAVED=null;store('loc',first?null:l);if(map)mk.setLatLng([l.lat,l.lon]);load()}
window.followLoc=followLoc;
// gps: it came from the phone's position. The same coordinates as a named spot open that spot, so its name is never lost
function setLoc(l,gps){l=place(l&&{...l,f:0});if(!l)return;if(!l.s)l=SPOTS.spotAt(l.lat,l.lon)||l;loc=l;W=null;SAVED=null;sunAnim=true;store('loc',l);SPOTS.keep(l,gps);dlg.close();load()}
// The two lists of places: 'res' in the place search, which opens first on a phone, and 'svl' in Saved places. In both a tap on Delete turns the row into a question, and only its answer deletes.
// ASK: the place (as fkey) that is being asked about
let ASK='';
const nick=l=>l.s?l.name:l.name.split(',')[0],el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(tag=='button')e.type='button';return e};
// draw: makes the list anew. Afterwards the focus goes to the place that has moved up, so several can be deleted in a row
function delBtn(l,draw){const x=el('button','rm del','Delete');x.dataset.k=fkey(l);x.setAttribute('aria-label','Delete '+l.name);x.onclick=()=>askDel(l,draw);return x}
function askDel(l,draw){ASK=fkey(l);draw();document.querySelector('dialog[open] .svq .btn')?.focus()}
function askRow(l,draw){const k=fkey(l),n=window.ACT?ACT.uses(k):0,to=afterDel(l),row=el('div','svq'),p=el('p'),b=el('div','pa'),yes=el('button','btn','Delete'),no=el('button','lk2','Keep');
 p.append(el('b','',`Delete ${l.name}?`),el('small','',['Its saved forecast and warnings are deleted too.',n?n==1?'The plan there stays, with its own forecast.':`The ${n} plans there stay, with their own forecast.`:'',!to?'':to===START?`The app shows ${nick(START)} until you pick a place.`:`The app then shows ${nick(to)}.`].filter(Boolean).join(' ')));p.id=draw===savedList?'svqT':'rsqT';
 row.setAttribute('role','group');yes.setAttribute('aria-describedby',p.id);yes.setAttribute('aria-label','Delete '+l.name);no.setAttribute('aria-label','Keep '+l.name);
 const box=()=>document.querySelector('dialog[open] '+(draw===savedList?'#svl':'#res')),btns=()=>[...(box()?.querySelectorAll('.del')||[])];
 no.onclick=()=>{ASK='';draw();btns().find(x=>x.dataset.k==k)?.focus()};
 yes.onclick=()=>{const at=[...row.parentNode.children].filter(x=>x.matches('.sv,.svq')).indexOf(row);ASK='';fcRemove(l);draw();const d=document.querySelector('dialog[open]'),L=btns();d.querySelector('.svsay').textContent=l.name+' is deleted.';(L[Math.min(at,L.length-1)]||d.querySelector('.act button')).focus()};
 b.append(yes,no);row.append(p,b);return row}
// get: the places to list, asked again after each change. A place that is not saved, such as an answer of the search, has no Delete
function listLocs(get,empty,mine){const box=$('res'),draw=()=>{const a=get();box.setAttribute('aria-live',mine?'off':'polite');box.innerHTML=a.length?mine?'<h3>Your places</h3>':'':`<p class="mut">${empty}</p>`;
 a.forEach(l=>{const k=fkey(l),own=mine||inList(l);if(own&&k==ASK)return box.append(askRow(l,draw));
  const r=el('button','r',l.label||l.name);SPOTS.line(r,l);r.onclick=()=>setLoc(l);if(!own)return box.append(r);const row=el('div','sv');row.append(r,delBtn(l,draw));box.append(row)})};draw()}
const recent=()=>listLocs(fcListed,navigator.onLine?`No saved places. Type a city name, and it will be listed here next time.`:'No saved places yet.',1);
// Saved places menu: each place with how old and how big its saved forecast is, buttons to name and to delete it, and one button that downloads them all
const kb=n=>n<1024?'under 1 KB':r0(n/1024)+' KB';
// where the app goes when the place on screen is deleted: back to the place the pin came from, else to the newest saved place, else to START. null: another place is deleted
function afterDel(l){const k=fkey(l),b=SPOTS.from();return k!=fkey(loc)?null:b&&fkey(b)!=k?b:savedLocs().find(x=>fkey(x)!=k)||START}
// Deletes a place, and with it everything that is kept under it. A plan there has its own copy of the place, so it goes on with its forecast and warnings
function fcRemove(l){const k=fkey(l),to=afterDel(l);store('locs',savedLocs().filter(x=>fkey(x)!=k));ACT.leave(l);
 const all=fcAll();delete all[k];store('fc',all);BK.drop(l);FIELD.forget(k);SPOTS.forget(k);
 if(to){followLoc(to===START?{...START}:to,to===START);if(map)RX.home()}else{SPOTS.draw();if(W)ACT.render()}
 fcForget(l)}
// what else is kept for a place, once nothing needs it any more: warnings, and what the weather service said about the point (rounded, so a place close by may share it)
function fcForget(l){const k=fkey(l),q=x=>(+x.lat).toFixed(2)+','+(+x.lon).toFixed(2);if(MINE(k))return;DGR.forget(k);
 if(!fcPlaces().some(x=>q(x)==q(l)))for(const n of ['pt','stn']){const o=store(n);if(o&&o[q(l)]){delete o[q(l)];store(n,o)}}}
function savedList(){const box=$('svl');box.innerHTML='';let tot=0;const L=fcListed();
 L.forEach(l=>{const s=BK.saved(l),sz=s?JSON.stringify(s).length:0,cur=fkey(l)==fkey(loc),row=el('div','sv'),b=el('button','r',l.name);tot+=sz;if(fkey(l)==ASK)return box.append(askRow(l,savedList));
  SPOTS.line(b,l);b.append(el('small','',cur&&!inList(l)?'Showing now, not one of your saved places':(cur?'Showing now. ':'')+(s&&s.W&&rebase(s.W)?(BK.on(s.W)?'Backup saved ':'Saved ')+agoT(s.t)+', '+kb(sz):s?'Saved forecast has run out':SPOTS.full(fkey(l))?'Forecast not saved, this phone is full':'Forecast not saved yet')));
  b.onclick=()=>{sv.close();if(!cur)setLoc(l)};row.append(b);SPOTS.row(l,row);row.append(delBtn(l,savedList));box.append(row)});
 if(!L.length)box.append(el('p','mut',`No saved places. The app shows ${nick(START)} until you pick one.`));
 const out=L.filter(l=>!BK.saved(l)&&SPOTS.full(fkey(l))).length,no=out?` There was no room for ${out} of the forecasts, so the newest were kept.`:'';if(no)box.append(el('p','lead2 svn',no.trim()+' Delete a place to make room.'));
 $('svt').textContent='Space used on this phone: '+kb(tot)+'.'+no}
function openSaved(k=''){ASK=k;document.querySelectorAll('.svsay').forEach(e=>e.textContent='');if(!dlBusy){net();dlText(document.documentElement.classList.contains('offline'))}savedList();sv.showModal()}
$('bSv').onclick=()=>openSaved();
// Settings sheet
const STG=$('stg');
function paintBar(){ // browser and Android status bar colour: the sky, or the top colour of the chosen look and variant
 const c=getComputedStyle(document.documentElement).getPropertyValue('--base').trim();
 document.querySelector('meta[name=theme-color]').content=c||document.body.style.getPropertyValue('--sky1')||'#12468c'}
function setDlim(){const l=limits(),own=SET.drone=='own',q=n=>STG.querySelector(`[name="${n}"]`);q('drone').value=SET.drone;$('ownD').hidden=!own;if(own){const o=ownDrone();if(document.activeElement!=q('dn'))q('dn').value=o.n;if(document.activeElement!=q('dw'))q('dw').value=spd(o.w);$('dwu').textContent=su()}
 $('dlim').textContent=`${DRONES[SET.drone]?`DJI rates it for wind up to ${spd(topWind())} ${su()}. `:''}Use caution above ${spd(l.c[0])} ${su()} wind or ${spd(l.c[1])} ${su()} gusts. Not recommended above ${spd(l.x[0])} ${su()} wind or ${spd(l.x[1])} ${su()} gusts.${LIMS[SET.drone]?' Small suits drones under 250 g, Large suits heavy camera drones.':' The wind at 400 ft counts too.'}`}
window.WINDSTILL=()=>SET.windfx=='still'; // the wind map's own choice: drifting streaks or still arrows
// Flyway: which sky "Follows the sun" shows, from the same sun times as the Sky look (sunrise colours within 45 minutes of sunrise or sunset)
function flyPhase(){if(!W)return;const c=W.current,d=W.daily,n=+new Date(c.time),
 p=[d.sunrise[T],d.sunset[T]].some(t=>Math.abs(n-new Date(t))<27e5)?'dawn':c.is_day?'day':'night';
 document.documentElement.dataset.sky=p;try{localStorage.setItem('fp',p)}catch(e){}}
// the Flyway and Frog valley drawings are 45 KB, so they load the first time one of those looks is on
function art(f){if(window.frogBuild)return f();let s=$('artjs');if(!s){s=document.createElement('script');s.id='artjs';s.src='art.js';document.head.appendChild(s)}s.addEventListener('load',f)}
// The drawn scenes (Plains, Launch day, First chair, Above the clouds, Isobars) follow the weather and the sun. What the weather is doing now, in the seven kinds they know, by the same codes as the words on Today; lightning within 10 miles counts as a storm.
function wxKind(){const k=W.current.weather_code??3;return k>=95||DGR.sky().lv==2?'storm':isSnow(k)?'snow':k>=51?'rain':k>=45?'fog':k==3?'cloudy':k>=1?'partly':'clear'}
// the numbers behind it, for scenes/kit.js; null until a forecast has loaded
window.SCNOW=()=>{if(!W||!W.current)return null;const c=W.current,d=W.daily,k=c.weather_code,n=+new Date(c.time),r=+new Date(d.sunrise[T]),s=+new Date(d.sunset[T]),y=n<r?s-864e5:s,z=n<r?r:+new Date(d.sunrise[T+1]||0)||r+864e5,has=v=>v==null?undefined:v,o={rise:Math.abs(n-r)<Math.abs(n-s),sun:Math.max(0,Math.min(1,(n-r)/((s-r)||1))),night:Math.max(0,Math.min(1,(n-y)/((z-y)||1))),
 amt:/^(51|56|71|77)$/.test(k)?.3:/^(53|61|66|80|85)$/.test(k)?.5:/^(55|65|67|75|82|86|96|99)$/.test(k)?1:.7,cloud:has(c.cloud_cover),wind:has(c.wind_speed_10m),gust:has(c.wind_gusts_10m),temp:has(c.temperature_2m),pres:has(c.pressure_msl),left:(((c.wind_direction_10m??270)%360)+360)%360<180,dir:has(c.wind_direction_10m),dew:has(c.dew_point_2m),fixed:SCENES.includes(SET.look)&&SET['v'+SET.look]!='auto'};
 for(const q in o)if(o[q]===undefined)delete o[q];return o};
window.SCSET=null;
function scene(){WXTONE(W&&W.current?wxKind():(()=>{try{return localStorage.getItem('fw')}catch(e){return ''}})());const h=document.documentElement;if(!h.dataset.scn){if(window.SCN)SCN.off();return}
 window.SCSET=SET;if(W)try{localStorage.setItem('fw',h.dataset.wx)}catch(e){}
 const add=f=>{const id='scn-'+f;if($(id))return;const s=document.createElement('script');s.id=id;s.src='scenes/'+f+'.js';s.async=false;document.head.appendChild(s)};const ch=CHARTS.includes(SET.look);add('kit');if(ch)add('carto');add(ch?SET.look+'-'+SET['v'+SET.look]:SET.look);if(window.SCN)SCN.show()}
function applySet(redraw){const h=document.documentElement;h.classList.toggle('calm',SET.motion=='calm');h.dataset.look=SET.look;h.dataset.v=SET['v'+SET.look];if(SET.look=='fly'){flyPhase();art(()=>flyBuild())}if(SET.look=='frogd'){flyPhase();if(SET.vfrogd=='photo'){h.dataset.look='frog';h.dataset.v='auto'}else art(()=>frogBuild())}if(SCENES.includes(SET.look)||CHARTS.includes(SET.look))flyPhase();scene();h.dataset.text=SET.text;setIcon(SET.icon);paintBar();setDlim();
 if(!redraw)return;
 if(W){renderAll()}
 ltgDraw();if(map&&window.WXL){tropPanel();lyKeys()}if(map)RX.redraw();if(typeof windL!='undefined'&&windL&&windL._map)windL._reset();slide(1)}
function openSettings(){STG.querySelectorAll('input[type=radio]').forEach(i=>i.checked=SET[i.name]==i.value);
 if(!dlBusy){net();dlText(document.documentElement.classList.contains('offline'))}ASK='';savedList();setDlim();setSum();$('icDd').open=false;icText();wgAsk({});STG.showModal();STG.scrollTop=0}
function icShow(){const i=STG.querySelector('input[name=icon]:checked');if(!i)return;const l=i.closest('label');$('icCur').src=l.querySelector('img').getAttribute('src');$('icName').textContent=l.textContent.trim()}
function icText(){icShow(); // an iPhone keeps the icon it had when the app was added; the Home Screen app also keeps its own settings apart from Safari
 const app=!WXAPP&&document.documentElement.classList.contains('ios-app');$('icFs').disabled=app;
 $('icNote').textContent=WXAPP?'Pick one and the icon on your Home Screen changes right away.':app?'This Home Screen app can\'t change its own icon. Open the site in Safari, pick an icon in Settings there, then delete Weather DX from your Home Screen and add it again from Safari. Deleting it clears the app\'s saved places, settings and downloaded forecasts.'
  :'Your Home Screen keeps the icon the app had when you added it. To change it, pick one here in Safari, then delete Weather DX from your Home Screen and add it again from Safari with Share, then Add to Home Screen. Deleting it clears the app\'s saved places, settings and downloaded forecasts.'}
// the iPhone app can change its own icon; the phone shows its own message when it does
function appIcon(k){if(!WXAPP)return;const h=window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.icon;
 (h?h.postMessage({name:k}):Promise.reject()).then(r=>{if(!r||!r.ok)throw 0}).catch(()=>{$('icNote').textContent='The icon did not change. Try again, or restart the app first.'})}
// Settings in the iPhone app: one background for every Home Screen widget, or each widget's own. The app keeps it where the widgets can read it (ios/Shared/WidgetPick.swift), not in SET.
const WG={look:'own',version:'',sun:''},WGV={sky:'vsky',chart:'vchart',topo:'vtopo',sea:'vsea',night:'vnight',plains:'field',fly:[['app','Like the app'],['original','Original']],frogd:[['drawn','Drawn'],['photo','Realistic']]};
function wgAsk(m){const h=WXAPP&&window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.widget;$('wgG').hidden=!h;if(!h)return;
 h.postMessage(m).then(r=>{Object.assign(WG,{look:r.look,version:r.version,sun:r.sun});wgShow(r.ok)}).catch(()=>wgShow(false))}
function wgShow(ok){const own=WG.look=='own',opt=l=>l.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join(''),names=n=>[...STG.querySelectorAll(`input[name="${n}"]`)].map(i=>[i.value,i.closest('label').querySelector('b').textContent]),v=WGV[WG.look],vs=v?typeof v=='string'?names(v):v:[],L=names('look');
 $('wgL').innerHTML=opt([['own','Picked on each widget'],...L]);$('wgL').value=WG.look;$('wgV').innerHTML=opt(vs);$('wgV').value=vs.some(x=>x[0]==WG.version)?WG.version:(vs[0]||[''])[0];$('wgS').value=WG.sun;
 $('wgVl').hidden=!vs.length;$('wgSl').hidden=own||!(SCENES.includes(WG.look)||/^(fly|frogd)$/.test(WG.look));for(const i of ['wgL','wgV','wgS'])$(i).disabled=!ok;
 $('s-wg').textContent=own?'Picked on each widget':L.find(x=>x[0]==WG.look)?.[1]||'';
 $('wgN').textContent=!ok?'The app can\'t reach its widgets the way it was installed. To pick a background, press and hold a widget and tap Edit Widget.':own?'Each widget shows the theme you picked on it: press and hold it and tap Edit Widget. The palette button on a widget changes it too.':'Every Weather DX widget on your Home Screen shows this one now, also those with a theme of their own. To pick on the widgets again, choose Picked on each widget.'}
function wgPick(n,x){if(n=='wgl')Object.assign(WG,{look:x,version:'',sun:''});else WG[n=='wgv'?'version':'sun']=x;wgAsk(WG.look=='own'?{look:'own'}:{look:WG.look,...(WG.version&&{version:WG.version}),...(WG.sun&&{sun:WG.sun})})}
function resetSet(){if(WG.look!='own')wgPick('wgl','own');if(SET.icon!=SDEF.icon)appIcon(SDEF.icon);SET={...SDEF};store('set',SET);openSettings();applySet(1)}
STG.addEventListener('change',e=>{const i=e.target;if(/^wg[lvs]$/.test(i.name)){wgPick(i.name,i.value);return}
 if(i.name=='dn'||i.name=='dw'){const o=ownDrone();if(i.name=='dn')o.n=i.value.trim().slice(0,30);else{const v=parseFloat(i.value)/WU[SET.wind][0];o.w=v>=5&&v<=60?Math.round(v*10)/10:o.w;i.value=spd(o.w)}store('drone',o);applySet(1);setSum();return}
 if(i.type!='radio'&&i.name!='drone'||!SOK[i.name]||!SOK[i.name].includes(i.value))return;SET[i.name]=i.value;store('set',SET);applySet(1);setSum();if(i.name=='icon'){icText();$('icDd').open=false;appIcon(i.value)}});
$('bSet').onclick=openSettings;
// the short summary beside each group's name in Settings
function setSum(){const n=(k,v)=>STG.querySelector(`input[name="${k}"][value="${v}"]`)?.closest('label')?.querySelector('b')?.textContent||'',t=(id,x)=>{const e=$(id);if(e)e.textContent=x},a=ACT.summary();
 t('lookD',STG.querySelector('input[name=look]:checked')?.closest('label').querySelector('small').textContent||'');t('varD',STG.querySelector(`input[name="v${SET.look}"]:checked`)?.closest('label').querySelector('small').textContent||'');
 t('s-look',n('look',SET.look)+', '+n('v'+SET.look,SET['v'+SET.look]).toLowerCase().replace('ifr','IFR'));t('s-units',`°${SET.temp}, ${su()}, ${SET.rain=='mm'?'mm':'inches'}, ${SET.clock}-hour`);t('s-act',a.sports.length?a.sports.length+(a.sports.length==1?' sport':' sports'):'Not set up');
 t('s-drone',({small:'Small',mid:'Mid-size',large:'Large'}[SET.drone]||droneName())+(SET.dusk=='on'?', after sunset too':''));t('s-map',SET.follow=='on'?'Follows the map':'Stays on my place');t('s-app','Opens on '+{today:'Today',acts:'Activities',drone:'Drone',radar:'Radar'}[SET.tab]);
 $('actSp').textContent=a.sports.length?a.sports.join(', '):'None picked yet';$('actAl').textContent=a.al.length?a.al.join(', '):'Showing everything';$('actCal').textContent=a.cal?a.cal+(a.cal==1?' calendar linked':' calendars linked'):'Not linked'}
window.actSet=setSum;
Object.assign(DO,{reload:()=>load(),skip:()=>$('main').focus(),close:id=>$(id)?.close(),gps:()=>gps(),saved:()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());openSaved()},addplace:()=>{sv.close();$('locBtn').click()},settings:()=>{sv.close();openSettings()},mydrone:()=>{openSettings();const d=$('dgrp');d.open=true;d.scrollIntoView({block:'start'});STG.querySelector('[name=drone]').focus({preventScroll:true})},
 dangers:()=>DGR.more(),reset:()=>resetSet(),download:()=>dlAll(),pinagain:()=>checkPin(pin),tfragain:()=>TFR.load(1),pinhere:()=>{if(amap)checkPin(amap.getCenter())},pinshow:()=>{if(amap)amap.setView(pin,amap.getZoom(),{animate:false})},
 actset:k=>{if(k=='sports'||k=='cal'||k=='allergy')DO.act(k)}});
// a tap on the dimmed area around a sheet closes it, like the Done button
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}));
// Preflight checklist: how many are ticked shows on the closed list
// The ticks are kept on this device for 12 hours from the first one, so a restart at the field doesn't lose them and yesterday's ticks never pass for today's.
const CHK=$('chk'),chkI=()=>[...CHK.querySelectorAll('input')],chkN=()=>{const a=chkI(),n=a.filter(x=>x.checked).length;$('chkN').textContent=n==a.length?'All '+n+' done':n+' of '+a.length+' done'},
 chkGet=()=>{const c=store('chk'),age=c?Date.now()-c.t:-1;return age>=0&&age<432e5&&Array.isArray(c.on)?c:null},
 chkShow=()=>{const c=chkGet();chkI().forEach(x=>x.checked=!!c&&c.on.includes(x.name));chkN()};
CHK.addEventListener('change',()=>{const on=chkI().filter(x=>x.checked).map(x=>x.name),c=chkGet();store('chk',on.length?{t:c?c.t:Date.now(),on}:null);chkN()});
CHK.addEventListener('reset',()=>setTimeout(()=>{store('chk',null);chkN()}));chkShow();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)chkShow()});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',paintBar);
applySet();
// downloads every listed place's forecast in turn, so they are all on the phone before going out of range
let dlBusy=0;
async function dlAll(){if(dlBusy)return;dlBusy=1;$('dlb').disabled=true;
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{}); // asks the browser not to clear saved data when space runs low
 let ps=fcPlaces();const t0=Date.now();let ok=0,n=0,full=0;
 const here=p=>fcPlaces().some(x=>fkey(x)==fkey(p)),off=p=>{ps=ps.filter(x=>x!==p);n--}; // a place that is deleted meanwhile is not downloaded or kept
 for(const p of [...ps]){if(!here(p)){n++;off(p);continue}$('dls').textContent=`Downloading ${++n} of ${ps.length}: ${p.name}…`;const r=await fetchWx(p,fkey(p)==fkey(loc));if(!here(p)){off(p);continue}if(r){if(fcSave(p,r,t0))ok++;else full++}}
 dlBusy=0;$('dlb').disabled=false;
 $('dls').textContent=full?`${ok} of ${ps.length} saved. This phone has no room for the rest, so delete a place to make some.`:ok==ps.length?(ok==1?'Saved. It will open with no signal.':`All ${ok} saved. They will open with no signal.`):ok?`${ok} of ${ps.length} saved. The rest did not download${navigator.onLine?'. Try again in a moment.':' because you are offline.'}`:`Nothing downloaded${navigator.onLine?'. Try again in a moment.':' because you are offline.'}`;
 savedList();
 if(SAVED&&ok)load()}
async function ipLoc(){try{const j=await fetch('https://ipwho.is/').then(r=>r.json());if(!j.success)throw 0;setLoc({lat:j.latitude,lon:j.longitude,name:[j.city,j.region].filter(Boolean).join(', ')+' (approx.)'},1)}catch(x){alert('Your location could not be found. Search for a city instead.')}}
function gps(){!navigator.geolocation?ipLoc():navigator.geolocation.getCurrentPosition(async p=>{const {latitude:lat,longitude:lon}=p.coords,name=await SPOTS.town(lat,lon)||'My location';
 setLoc({lat,lon,name},1)},e=>e&&e.code==1?alert('Location is off for Weather DX. Turn it on in your settings, or search for a city.'):ipLoc(),{enableHighAccuracy:true,timeout:15000,maximumAge:60000})}
$('bGps').onclick=gps;$('bRef').onclick=()=>{sunAnim=true;load()};
$('locBtn').onclick=()=>{ASK='';document.querySelectorAll('.svsay').forEach(e=>e.textContent='');$('q').value='';recent();dlg.showModal()};
let st;$('q').oninput=e=>{clearTimeout(st);st=setTimeout(async()=>{const v=e.target.value.trim();ASK='';if(!v)return recent();if(v.length<2)return;
 try{const j=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&name='+encodeURIComponent(v)).then(r=>r.json());
  const found=(j.results||[]).map(r=>({lat:r.latitude,lon:r.longitude,name:[r.name,r.admin1].filter(Boolean).join(', '),label:[r.name,r.admin1,r.country].filter(Boolean).join(', ')}));
  listLocs(()=>[...SPOTS.match(v),...found],`No place matches “${esc(v)}”. Check the spelling or try a nearby city.`)}
 catch(x){listLocs(()=>SPOTS.match(v),'The search did not load. Check your connection and type again.')}},300)};
