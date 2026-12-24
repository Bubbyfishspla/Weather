// The backup forecast. When the usual forecast service refuses or fails, a place in the US still gets one: the National Weather Service's own hourly grid (grid.js), turned into
// the shape that tidy() in app.js gives every forecast, so each tab works on it. W.src is 'nws' while it is on screen.
// The grid has about 7 days and starts a few hours back. It has no UV, pressure, low cloud, snow on the ground or wind above 33 ft. Those stay null: whatever shows one says that it is not in this forecast,
// and whatever rates by one counts it as unknown, never as fine.
// Kept on the device under 'fcb', apart from the usual forecasts in 'fc', because those know more and reach farther.
(()=>{
const HR=36e5,DAY=864e5,FRESH=3*HR,WAIT=15e3,on=(w=W)=>!!w&&w.src=='nws',iso=ms=>new Date(ms).toISOString().slice(0,16);
const rnd=(v,n)=>v==null?null:+v.toFixed(n);

// ---------- the weather of an hour, as one code ----------
// the forecasters' words as weather codes, the most dangerous first. Three codes: light, moderate and heavy. 79 is sleet
const KIND=[['thunderstorms',95],['hail',96],['freezing_rain',66,66,67],['freezing_drizzle',56,56,57],['sleet',79],['snow',71,73,75],['snow_showers',85,85,86],['rain',61,63,65],['rain_showers',80,81,82],['drizzle',51,53,55],['freezing_fog',48],['ice_fog',48],['fog',45]];
// how sure a word is: 1 for up to 1 in 4, 2 for about 1 in 3, 3 for likely or for part of the hour
const sure=c=>/^(slight_chance|isolated|few)$/.test(c)?1:/^(chance|scattered|patchy)$/.test(c)?2:3;
const dry=c=>c==null?null:c<20?0:c<50?1:c<80?2:3; // the same steps of cloud cover as the usual forecast
// code: the most dangerous thing named, because the drone rating and the sports go by it. lead: what is likelier than that, for the words on Today, or null
function codes(L,pop,cloud,vis,tstm){const N=[];if(tstm>=15&&!L.some(x=>x.w=='thunderstorms'))N.push([95,1]);
 for(const [w,...c] of KIND)for(const x of L){if(x.w!=w)continue;const s=sure(x.c),fog=c[0]<50;
  if(fog?x.c=='patchy'?vis==null||vis>4800:vis!=null&&vis>9600:s==1&&c[0]<90&&![56,66,79].includes(c[0]))continue; // a slight chance counts for thunder and ice only, and fog only where it is hard to see
  N.push([c[Math.min(c.length-1,/heavy/.test(x.i)?2:x.i=='moderate'?1:0)],s])}
 if(!N.length)return [dry(cloud),null];const top=N[0],lead=N.reduce((a,b)=>b[1]>a[1]&&b[0]>50?b:a);return [top[0],lead!==top&&lead[0]!=top[0]?lead[0]:null]}
// "now" is the hour that is under way (k), but a chance of rain is not rain that falls: that takes 50% or more. Day and night change at the minute, not at the hour
function now(w,c,k){const h=w.hourly,p=h.precipitation_probability[k],x=h.lead&&h.lead[k]!=null?h.lead[k]:h.weather_code[k];c.weather_code=x;if(p!=null&&p<50){c.precipitation=0;if(x>=51)c.weather_code=dry(h.cloud_cover[k])}
 c.is_day=day(w,c.time)??c.is_day}
function day(w,t){const d=w.daily,j=d.time.indexOf(t.slice(0,10));return j<0||!d.sunrise||!d.sunset?null:t>=d.sunrise[j]&&t<d.sunset[j]||j>0&&t<d.sunset[j-1]?1:0}
const SEV=c=>c>=95?5:c==56||c==57||c==66||c==67||c==79?4:isSnow(c)?3:c>=61?2:c>=51?1:0;

// ---------- the grid as a forecast ----------
const offset=(z,t)=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t).forEach(x=>p[x.type]=+x.value);return (Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/6e4)*6e4)/1e3};
const UP=-.833*Math.PI/180; // the sun's height at sunrise and sunset
function make(g,l,z,past){if(!window.SunCalc)return null;const t=Date.now(),off=offset(z,t),mid=Math.floor((t+off*1e3)/DAY)*DAY-off*1e3;
 past=past.filter(w=>w&&w.utc_offset_seconds==off);const s0=past.length?mid-DAY:mid,N=24*10,R=(n,d)=>NG.row(g,n,s0,N).map(v=>rnd(v,d)),lt=ms=>iso(ms+off*1e3);
 const h={time:Array.from({length:N},(_,k)=>lt(s0+k*HR)),temperature_2m:R('temperature',1),apparent_temperature:R('apparentTemperature',1),relative_humidity_2m:R('relativeHumidity',0),dew_point_2m:R('dewpoint',1),precipitation_probability:R('probabilityOfPrecipitation',0),precipitation:null,snowfall:null,
  cloud_cover:R('skyCover',0),wind_speed_10m:R('windSpeed',1),wind_gusts_10m:R('windGust',1),wind_direction_10m:R('windDirection',0),visibility:R('visibility',0),ceiling:R('ceilingHeight',0).map(v=>v==null?null:r0(v*3.28084))};
 // rain and snow come as a total for up to 6 hours. It is shared out by the chance of each hour, so a dry hour gets none of it
 const share=n=>{const a=NG.row(g,n,s0,N),o=NG.row(g,n,s0,N,1);for(let k=0;k<N;){if(!(a[k]>0)){k++;continue}const len=Math.max(1,r0(a[k]/o[k]));let e=k+1;while(e<k+len&&e<N&&a[e]===a[k])e++;
   const c=h.precipitation_probability.slice(k,e).map(v=>v>=15?v:0),s=c.reduce((p,q)=>p+q,0),all=o[k]*(e-k);if(s)for(let j=k;j<e;j++)o[j]=all*c[j-k]/s;k=e}return o.map(v=>rnd(v,3))};
 h.precipitation=share('quantitativePrecipitation');h.snowfall=share('snowfallAmount');
 const I0=Math.floor((t-s0)/HR);if(['temperature_2m','relative_humidity_2m','dew_point_2m','cloud_cover','wind_speed_10m','wind_direction_10m'].some(n=>h[n][I0]==null))return null; // it has to know this hour
 // between 50 and 80 degrees "feels like" is the temperature, also when the grid leaves it out
 h.apparent_temperature=h.apparent_temperature.map((v,k)=>v??(h.temperature_2m[k]>50&&h.temperature_2m[k]<80?h.temperature_2m[k]:null));if(h.apparent_temperature[I0]==null)h.apparent_temperature[I0]=h.temperature_2m[I0];
 const L=NG.words(g,s0,N),th=R('probabilityOfThunder',0),C=h.time.map((_,k)=>h.temperature_2m[k]==null?[null,null]:codes(L[k],h.precipitation_probability[k],h.cloud_cover[k],h.visibility[k],th[k]));
 h.weather_code=C.map(c=>c[0]);h.lead=C.map(c=>c[1]);h.is_day=h.time.map((_,k)=>SunCalc.getPosition(new Date(s0+k*HR),l.lat,l.lon).altitude>UP?1:0);
 // the hours before the grid begins, from a forecast that was saved for this place, the newest first
 for(const w of past)for(let k=0;k<I0;k++){if(h.temperature_2m[k]!=null)continue;const j=w.hourly.time.indexOf(h.time[k]);if(j>=0)for(const n in h)if(n!='time'&&n!='is_day'&&w.hourly[n])h[n][k]=w.hourly[n][j]}
 // the days: highs and lows come from the hours shown. The grid's own high or low is used where some of the hours that decide it are missing
 const MX=R('maxTemperature',1),MN=R('minTemperature',1),d={time:[],sunrise:[],sunset:[],daylight_duration:[],temperature_2m_max:[],temperature_2m_min:[],precipitation_probability_max:[],weather_code:[],part:[]};
 for(let i=0;i<N;i+=24){const T=h.temperature_2m.slice(i,i+24),K=T.map((v,q)=>v==null?-1:i+q).filter(k=>k>=0),V=K.map(k=>T[k-i]),of=(a,b)=>T.slice(a,b).every(v=>v!=null),one=(a,x,y)=>a.slice(i+x,i+y).find(v=>v!=null)??null,today=s0+i*HR==mid;
  let hi=V.length?Math.max(...V):null,lo=V.length?Math.min(...V):null,part=0;
  if(!of(10,18)){const m=one(MX,9,19);if(m!=null)hi=Math.max(m,hi??m);else if(today)part=1;else hi=null}
  if(!of(0,8)){const m=one(MN,0,9);if(m!=null)lo=Math.min(m,lo??m)}
  if(s0+i*HR>mid&&(hi==null||T[12]==null))break; // the grid ends here
  const noon=new Date(s0+(i+12)*HR),S=SunCalc.getTimes(noon,l.lat,l.lon),d0=h.time[i],up=SunCalc.getPosition(noon,l.lat,l.lon).altitude>UP,ok=!isNaN(S.sunrise)&&!isNaN(S.sunset);
  d.time.push(d0.slice(0,10));d.sunrise.push(ok?lt(+S.sunrise):d0);d.sunset.push(ok?lt(+S.sunset):up?lt(s0+(i+24)*HR):d0);d.daylight_duration.push(ok?r0((S.sunset-S.sunrise)/1e3):up?86400:0);
  d.temperature_2m_max.push(hi);d.temperature_2m_min.push(lo);d.part.push(part);const P=K.map(k=>h.precipitation_probability[k]).filter(v=>v!=null);d.precipitation_probability_max.push(P.length?Math.max(...P):null);
  // the day's one word: the worst still to come that has at least a 30% chance, fog that lasts, or the usual cloud by day
  const w=K.filter(k=>(!today||k>=I0)&&(h.precipitation_probability[k]??100)>=30).map(k=>h.lead[k]??h.weather_code[k]).filter(c=>c>=51).sort((a,b)=>SEV(b)-SEV(a)||b-a)[0],D=K.filter(k=>k-i>=7&&k-i<20),fog=D.filter(k=>h.weather_code[k]==45||h.weather_code[k]==48),cl=(D.length?D:K).map(k=>h.cloud_cover[k]).filter(v=>v!=null);
  d.weather_code.push(w??(fog.length>=6?45:cl.length?dry(cl.reduce((a,b)=>a+b,0)/cl.length):null))}
 const n=d.time.length*24;for(const k in h)h[k]=h[k].slice(0,n);
 const w=tidy({src:'nws',made:g.made,timezone:z,utc_offset_seconds:off,current:{time:lt(t)},hourly:h,daily:d});return w&&rebase(w)}

// ---------- when it is used ----------
let bad='',seen={};
const all=()=>{const o=store('fcb');return o&&typeof o=='object'&&!Array.isArray(o)?o:{}},live=s=>{try{const t=s&&s.W&&s.W.hourly&&tidy(s.W);return !!t&&!!rebase(t)}catch(e){return false}}; // live: it still covers this hour
const mine=l=>{const s=all()[fkey(l)];return s&&+s.t&&on(s.W)&&live(s)?s:null};
// the copy to show for a place: the usual forecast while it is under 3 hours old, then whichever is newer
function saved(l){const g=fcGet(l),b=mine(l);return b&&(!live(g)||Date.now()-g.t>=FRESH&&b.t>g.t)?b:g}
// a usual forecast from the last 3 hours is better than the backup
const fresh=l=>{const g=fcGet(l),k=fkey(l);return !!g&&Date.now()-g.t<FRESH&&live(g)||!!W&&!on()&&!SAVED&&seen.k==k&&fkey(loc)==k&&Date.now()-seen.t<FRESH};
// the backup forecast for a place, or null: outside the US, offline, or when it did not answer either. The service drops a request now and then, so it gets a second try
async function get(l){const k=fkey(l);if(!inNWS(l)||!navigator.onLine)return null;const t0=Date.now();let end;
 const work=async()=>{let g;try{g=await NG.load(l)}catch(e){if(/^no /.test(e.message)||Date.now()-t0>5e3)throw e;await new Promise(r=>setTimeout(r,1200));g=await NG.load(l)}
  if(!g)return null;const s=[mine(l),fcGet(l)].filter(s=>s&&Date.now()-s.t<2*DAY).sort((a,b)=>b.t-a.t).map(s=>tidy(s.W)),z=(await nwsPoint(l)).z||(s[0]||{}).timezone;
  if(!z||Date.now()-g.made>DAY&&live(saved(l)))throw new Error('old'); // forecasters renew it several times a day, so one that stands still for a day is broken
  const w=make(g,l,z,s);if(!w)throw new Error('gaps');return w};
 try{const w=await Promise.race([work(),new Promise((_,no)=>end=setTimeout(()=>no(new Error('late')),WAIT))]);if(bad==k)bad='';return w}catch(e){bad=k;return null}finally{clearTimeout(end)}}
// kept for when there is no signal, without what the grid never has
function keep(l,d){const o=all(),k=fkey(l),h={...d.W.hourly},ok=new Set(fcPlaces().map(fkey));for(const n in h)if(h[n].every(v=>v==null))delete h[n];if(d.AL&&inNWS(l))DGR.keep(l,d.AL,Date.now());
 o[k]={loc:{lat:l.lat,lon:l.lon,name:l.name},t:Date.now(),W:{...d.W,hourly:h},AQ:d.AQ,KP:d.KP};for(const x in o)if(!ok.has(x))delete o[x];return store('fcb',o)!==null}
function drop(l){const o=all();if(!(fkey(l) in o))return;delete o[fkey(l)];store('fcb',o)}
// the box above the tabs. The forecasters' own time is added when it is far back
const box=()=>'<b>Backup forecast</b> from the National Weather Service, because the usual one did not answer.'+(W.made&&Date.now()-W.made>12*HR?` Its forecasters last changed it ${whenT(W.made)}.`:'');

// ---------- what is not in it ----------
const list=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// the same for a usual forecast that arrived with gaps, which it hardly ever does
const came=no=>'The forecast came without '+list(no);
// for one hour of the drone rating. x: what an airport measured. The forecast ceiling counts where nothing was measured, and little cloud makes no ceiling
function air(h,k,x){const o={},no=[],v=(n,q=k)=>h[n]?h[n][q]:null;if(v('wind_speed_120m')==null)no.push('wind higher up');if(v('wind_gusts_10m')==null)no.push('gusts');
 const vis=x.vis!=null||v('visibility')!=null,fog=v('weather_code')==45||v('weather_code')==48;if(!vis)no.push('visibility');
 if(x.base==null&&!x.hid){if(v('ceiling')!=null){o.base=v('ceiling');o.est=1}else if(v('cloud_cover')!=null&&v('cloud_cover')<50&&!fog)o.base=1e6;else no.push('cloud height')}
 if(no.length){const t=list(no);o.miss=(fog&&!vis?'Fog is possible. ':'')+`${t[0].toUpperCase()+t.slice(1)} ${no.length>1||no[0]=='gusts'?'are':'is'} not in this forecast`}
 return o}
const cloud=(f,room,txt,h,i)=>f.ceil?[tone(room>=400?'400 ft usable':room>0?'Stay below '+room+' ft':'Ceiling too low',room>=400?0:room>0?1:2),'ceiling '+txt.toLowerCase()+', forecast']:f.base==1e6?[tone('No ceiling forecast',0),'']:[tone('Unknown',1),'not in this forecast'];
// did it rain in the n hours before hour k? Nobody knows when those hours are missing
const lost=(h,k,n)=>{for(let j=k-n;j<k;j++)if(j<0||h.precipitation[j]==null&&(h.precipitation_probability[j]==null||h.precipitation_probability[j]>=30))return true;return false};
// what one hour of any forecast leaves out, of the things that sports, jobs and roads go by. A chance of rain or an amount will do. The backup always gives a kind of weather, with its own words for doubt
const gone=(h,k)=>{const no=n=>!h[n]||h[n][k]==null;return [no('wind_speed_10m')&&'wind',no('wind_gusts_10m')&&'gusts',no('precipitation_probability')&&no('precipitation')&&'rain',no('weather_code')&&'storms'].filter(Boolean)};
// the same in words. A usual forecast says "came without", because "storms are not in this forecast" would read as good news
const miss=(no,w)=>{const t=list(no);return on(w)?`${t[0].toUpperCase()+t.slice(1)} ${no.length>1||no[0]=='gusts'?'are':'is'} not in this forecast`:came(no.map(x=>x=='rain'||x=='storms'?x.replace(/s$/,'')+' chances':x))};
// the same for a sport (sp, from activities.js): [how bad, words] for what it needs and nobody can say
function play(sp,h,k,w){const o=[],T0=h.temperature_2m[k],P=h.precipitation_probability&&h.precipitation_probability[k],mm=h.precipitation&&h.precipitation[k],no=on(w)?[['wind_speed_10m','wind'],['wind_gusts_10m','gusts'],['precipitation_probability','rain']].filter(([n])=>!h[n]||h[n][k]==null).map(x=>x[1]):gone(h,k);
 if(no.length)o.push([1,miss(no,w)]);if(!on(w)&&P==null&&mm>=.02)o.push([sp.r==2?2:1,wetWord((h.weather_code||[])[k])+' likely']); // an amount without a chance
 if(sp.fog&&(h.visibility||[])[k]==null&&((h.weather_code||[])[k]==45||(h.weather_code||[])[k]==48))o.push([1,'Fog possible']);
 if((h.snow_depth||[])[k]==null){if(sp.sn==2)o.push([1,'Snow depth is not in this forecast']);else if(sp.sn==1&&T0<=38)o.push([1,'Snow on the ground is not in this forecast'])}
 if(sp.wet&&lost(h,k,Math.ceil(sp.wet*(T0<45?1.5:1))))o.push([1,'Earlier rain is not in this forecast']);if(sp.ice&&T0<=33&&lost(h,k,8))o.push([1,'Ice possible']);return o}
// could the sun burn that day? With clear sky the UV index reaches 3 once the sun stands about 35 degrees high
const burn=(l,d)=>90-Math.abs(l.lat-23.44*Math.sin((Date.parse(d+'T12:00Z')-Date.parse(d.slice(0,4)+'-03-21T12:00Z'))/DAY/365.25*2*Math.PI))>=35;

window.BK={on,get,make,now,day,came,saved,fresh,keep,drop,box,air,cloud,lost,gone,miss,play,burn,note:l=>seen={k:fkey(l),t:Date.now()},failed:l=>bad==fkey(l)&&inNWS(l)};
})();
