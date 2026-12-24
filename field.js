// For work on fields: when spraying fits its limits, still morning and evening air (an inversion) that lets fine spray drift, and how much rain fell at each named spot.
// Spraying is a sport like the others on Activities, off until the person picks it. An activity or plan with a name like "Spray herbicide" goes by the same limits, so it is never rated as "being outside".
// The starting limits are the EPA's for dicamba over growing soybeans and cotton, among the strictest there are: wind of 3 to 10 mph, not in an inversion, not within 48 hours before expected rain,
// and only from 1 hour after sunrise until 2 hours before sunset. The person can change them ('spray', on the device). The product's label always comes first, and the sheet says so.
// The rain is the Iowa Environmental Mesonet's: weather radar corrected with rain gauges, for each hour and day, lower 48 states only. It is asked for only while the rain gauge is open, and kept for an hour ('gauge').
(function(G){
'use strict';
const HR=36e5,r0=Math.round;

// ---------- limits ----------
// what can be picked, and the starting value. Wind in mph, times in hours
const PICK={lo:[[0,2,3,4,5],3],hi:[[8,10,12,15],10],rain:[[0,1,2,4,6,12,24,48],48],morn:[[0,1,2,3],1],eve:[[0,1,2,3],2]};
const lim=()=>{const o=store('spray')||{},L={};for(const k in PICK)L[k]=PICK[k][0].includes(o[k])?o[k]:PICK[k][1];return L};
// "Spray herbicide" is spraying; "spray paint" and "spray tan" are not
const says=t=>/\b(spray(s|ing|er)?(?!\s*(paint|tan))|herbicides?|pesticides?|fungicides?|insecticides?|weed ?killer|dicamba|glyphosate)\b/i.test(String(t||''));

// ---------- the sun ----------
const lm=t=>Date.parse(t+'Z')/6e4,clock=m=>tf(new Date(m*6e4).toISOString().slice(0,16)); // minutes of the place's own clock
// sunrise and sunset on the day of hour k; null when it is dark or light all day, or not in the forecast
function sun(w,k,n=0){const j=w.daily.time.indexOf(w.hourly.time[k].slice(0,10))+n,r=w.daily.sunrise&&w.daily.sunrise[j],s=w.daily.sunset&&w.daily.sunset[j];if(!r||!s)return null;const a=lm(r),b=lm(s);return b>a&&b-a<1440?[a,b]:null}

// ---------- still air ----------
// An inversion is a lid of warm air over cooler air at the ground: it can carry fine spray for miles. Iowa State University's signs: from about 3 hours before sunset to 2 to 3 hours after sunrise,
// a quarter of the sky or less in cloud, and little wind. true: likely, false: not, null: the forecast doesn't say
function still(X,k){const w=X.w,h=w.hourly,m=lm(h.time[k])+30,S=sun(w,k);if(S&&m>=S[0]+180&&m<S[1]-180)return false;const c=(h.cloud_cover||[])[k],v=h.wind_speed_10m[k];if(v>=7||c>25)return false;return c==null||v==null?null:true}
// for one day: 'An inversion is likely until about 8am and from 5pm on.' or ''. Hours that are over are left out
function air(X,d){const i=X.w.hourly.time.indexOf(d+'T00:00'),now=Date.now(),R=[];if(i<0)return '';let first=-1;
 for(let q=0;q<24&&i+q<X.w.hourly.time.length;q++){if(hourMs(X.w,i+q)+HR<=now)continue;if(first<0)first=q;if(!still(X,i+q))continue;const m=R[R.length-1];if(m&&m.b==q)m.b=q+1;else R.push({a:q,b:q+1})}
 if(!R.length)return '';const t=q=>hf('2000-01-01T'+String(q%24).padStart(2,'0')+':00');
 return 'An inversion is likely '+(R.length==1&&R[0].a==first&&R[0].b==24?first?'for the rest of the day':'all day':R.map(m=>m.a==first?'until about '+t(m.b):m.b==24?'from '+t(m.a)+' on':t(m.a)+' to '+t(m.b)).join(' and '))+'. Fine spray can drift for miles then.'}

// ---------- one hour ----------
// the reasons against spraying in hour k: [how bad, words, order], as rate() in activities.js reads them
function hour(X,k){const L=lim(),h=X.w.hourly,o=[],hit=(n,t,p=0)=>o.push([n,t,p]),v=h.wind_speed_10m[k],g=h.wind_gusts_10m&&h.wind_gusts_10m[k],m=lm(h.time[k]),S=sun(X.w,k);
 if(v==null)hit(1,'Wind is not in this forecast');else if(r0(v)<L.lo)hit(2,'Too still, wind '+spdU(v),2);else if(r0(v)>L.hi)hit(2,'Too much wind, '+spdU(v),2);else if(g==null)hit(1,'Gusts are not in this forecast');else if(g>L.hi*1.5)hit(1,'Gusts '+spdU(g),1);
 const z=still(X,k);if(z)hit(2,'Inversion likely',4);else if(z===null)hit(1,'Inversion not known',1);
 if(S){if(m<S[0]+L.morn*60)hit(2,'Too early, wait until '+clock(S[0]+L.morn*60),3);else if(m+60>S[1]-L.eve*60)hit(2,'Too late, stop at '+clock(S[1]-L.eve*60),3)}else if(!h.is_day[k])hit(2,'After dark',3);
 // rain: falling in this hour, or expected within the hours that were picked. "Expected" is a chance of half or more, or a smaller one with real water in the forecast
 const P=h.precipitation_probability,A=h.precipitation,due=j=>P[j]==null?null:P[j]>=50||P[j]>=30&&(A[j]??0)>=.05;let gap=0;
 for(let j=k;j<=k+L.rain;j++){const x=j<h.time.length?due(j):null;if(x===null){gap=1;break}
  if(x){hit(2,j==k?wetWord(h.weather_code[j]||0)+' likely, '+P[j]+'%':`${wetWord(h.weather_code[j]||0)} due ${when(h.time[j],h.time[k])}, ${P[j]}%`,1);break}}
 if(gap)hit(1,'The forecast ends before '+L.rain+' dry hours');
 return o}

// ---------- the sheet ----------
const NAMES={lo:'Least wind',hi:'Most wind',rain:'Dry time needed after',morn:'Start after sunrise',eve:'Stop before sunset'},hrs=n=>n==1?'1 hour':n+' hours';
const when=(t,from)=>(t.slice(0,10)==from.slice(0,10)?'':new Date(t.slice(0,10)+'T12:00').toLocaleDateString([], {weekday:'short'})+' ')+hf(t); // 'Thu 9pm'
const word=(k,v)=>k=='lo'?v?spdU(v):'No limit':k=='hi'?spdU(v):k=='rain'?v?hrs(v):'Only while it rains':v?hrs(v):k=='morn'?'At sunrise':'At sunset';
const text=X=>`<div class="spl"><p class="lead2"><b>Follow your label.</b> It is the law, it differs for each product, and it can ask for more than this. Measure the wind at the boom: it can differ from the forecast.</p>
 <details${G.FIELD.open?' open':''}><summary>Change the limits</summary><div class="pf two2 spf2">${Object.keys(PICK).map(k=>`<label>${NAMES[k]}<select name="spl" data-spl="${k}" data-k="spl${k}">${PICK[k][0].map(v=>`<option value="${v}"${lim()[k]==v?' selected':''}>${word(k,v)}</option>`).join('')}</select></label>`).join('')}</div>
 <p class="lead2">They start at <a href="https://www.epa.gov/ingredients-used-pesticide-products/registration-dicamba-use-dicamba-tolerant-crops" target="_blank" rel="noopener">the EPA’s limits for dicamba</a> over growing soybeans and cotton, which are among the strictest.</p></details>
 <details><summary>What an inversion is</summary><p>Cool air lies still at the ground under warmer air. Fine spray stays in it and can drift for miles. It is likely from about 3 hours before sunset until 2 or 3 hours after sunrise when the sky is mostly clear and there is little wind. Fog, dew, frost, or smoke and dust that hang in the air are signs of one. The app goes by the hour, the cloud and the wind in the forecast, so look for these signs yourself. From <a href="https://crops.extension.iastate.edu/post/read-your-pesticide-labels-temperature-inversions" target="_blank" rel="noopener">Iowa State University</a>.</p></details></div>`;
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.spl;if(!k||!PICK[k])return;const o=lim();o[k]=+e.target.value;store('spray',o);G.FIELD.open=1;G.ACT.again()});

// ---------- rain gauge ----------
const IEM='https://mesonet.agron.iastate.edu/iemre/',KEEP=HR,covers=l=>l.lat>24.5&&l.lat<49.5&&l.lon>-125&&l.lon<-66.5;
const ymd=ms=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ms).forEach(x=>p[x.type]=x.value);return p.year+'-'+p.month+'-'+p.day}; // their days run from midnight to midnight in Iowa
const add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*864e5).toISOString().slice(0,10),okD=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')&&!isNaN(Date.parse(d));
let BUSY=new Set(),BAD=new Set();
const all=()=>{const g=store('gauge')||{},t=ymd(Date.now());return {p:g.p&&typeof g.p=='object'&&!Array.isArray(g.p)?g.p:{},open:g.open===1?1:g.open===0?0:null,since:okD(g.since)&&g.since<=t&&g.since>=add(t,-366)?g.since:t.slice(0,8)+'01'}};
const json=u=>fetch(u,AbortSignal.timeout?{signal:AbortSignal.timeout(20e3)}:{}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
// inches at one place: the last 24 hours, the last 7 days with today, and since a date. The service fills hours to come with a forecast, so only hours that are over count. A value that is missing makes a total a "at least"
async function rain(l,since){const now=Date.now(),t=ymd(now),y=add(t,-1),at='/'+(+l.lat).toFixed(2)+'/'+(+l.lon).toFixed(2)+'/json',from=[since,add(t,-6)].sort()[0];
 const [A,B,C]=await Promise.all([json(IEM+'hourly/'+t+at),json(IEM+'hourly/'+y+at),from<=y?json(IEM+'multiday/'+from+'/'+y+at):{data:[]}]);if(![A,B,C].every(x=>x&&Array.isArray(x.data))||!B.data.length)throw new Error('shape');
 let gap={a:0,w:0,s:0},last=0;const num=v=>typeof v=='number'&&v>=0&&v<40?v:null;
 const H=[...B.data,...A.data].map(x=>[Date.parse(x.valid_utc),num(x.hourly_precip_in)]).filter(([m])=>m<=now),sum=(a,k)=>a.reduce((s,[m,v])=>{if(v==null)gap[k]=1;else last=Math.max(last,m||0);return s+(v??0)},0);
 const h24=sum(H.filter(([m])=>m>now-24*HR),'a'),day=A.data.map(x=>[Date.parse(x.valid_utc),num(x.hourly_precip_in)]).filter(([m])=>m<=now),D=new Map(C.data.map(x=>[x.date,num(x.daily_precip_in)]));
 const total=(d,k)=>{let s=sum(day,k);for(;d<=y;d=add(d,1)){const v=D.get(d);if(v==null)gap[k]=1;else s+=v}return s};
 if(!last)throw new Error('empty');return {t:now,a:h24,w:total(add(t,-6),'w'),s:total(since,'s'),since,last,gap}}
const places=()=>{const S=G.SPOTS.list();return (S.some(l=>fkey(l)==fkey(loc))?S:[loc,...S]).filter(covers)};
const fresh=(x,s)=>x&&Date.now()-x.t<KEEP&&x.since==s;
let run=0;
async function load(){if(run||!navigator.onLine)return;run=1;
 try{for(;;){const g=all(),l=places().find(l=>!fresh(g.p[fkey(l)],g.since)&&!BAD.has(fkey(l)+g.since));if(!l||!showing())break;const k=fkey(l);BUSY.add(k);draw(); // one place after the other, to go easy on a free service
  try{const x=await rain(l,g.since),o=store('gauge')||{},p=all().p,ok=new Set(places().map(fkey));p[k]=x;for(const q in p)if(!ok.has(q))delete p[q];store('gauge',{...o,p})}catch(e){BAD.add(k+g.since)}
  BUSY.delete(k);draw()}}finally{run=0}}
// a place was deleted, and with it what fell there
function forget(k){const g=store('gauge');if(g&&g.p&&g.p[k]){delete g.p[k];store('gauge',g)}}
const sprays=()=>G.ACT.has('spray'),isOpen=()=>all().open??(sprays()?1:0),showing=()=>isOpen()&&$('acts').classList.contains('on')&&!document.hidden;
const cell=(v,g)=>{const mm=SET.rain=='mm',t=mm?r0(v*25.4)+'':v<.005?'0':v.toFixed(2);return `${g?'<small>at least</small>':''}${t}`};
const date=d=>new Date(d+'T12:00').toLocaleDateString([], {month:'short',day:'numeric'});
function body(){const g=all(),L=places(),t=ymd(Date.now()),far=G.SPOTS.list().length+1>L.length&&[loc,...G.SPOTS.list()].some(l=>!covers(l));
 if(!L.length)return '<p class="pe0">There is no rain gauge here. It covers the lower 48 states of the US.</p>';let last=0,miss=0;
 const rows=L.map((l,n)=>{const k=fkey(l),x=g.p[k],ok=x&&Date.now()-x.t<3*HR,bad=BAD.has(k+g.since),nm=esc(l.name.replace(/ \(approx\.\)$/,'').split(l.s?'\u0000':',')[0]),cur=k==fkey(loc);if(ok)last=Math.max(last,x.last);if(bad&&!ok)miss++;
  return `<tr><th scope="row">${cur?`<b>${nm}</b>`:`<button type="button" data-do="field go ${n}" data-k="fg${n}">${nm}</button>`}</th>${ok?`<td>${cell(x.a,x.gap.a)}</td><td>${cell(x.w,x.gap.w)}</td><td>${x.since==g.since?cell(x.s,x.gap.s):'…'}</td>`:`<td colspan="3" class="mut">${bad?'Did not load':navigator.onLine?'Loading…':'You are offline'}</td>`}</tr>`}).join('');
 return `<table class="fgt"><thead><tr><th scope="col">${SET.rain=='mm'?'Millimeters':'Inches'}</th><th scope="col">Last 24 hours</th><th scope="col">Last 7 days</th><th scope="col">Since ${date(g.since).replace(/ /g,'\u00a0')}</th></tr></thead><tbody>${rows}</tbody></table>
 <div class="pa"><label class="fgs">Count since <input type="date" data-fgs min="${add(t,-366)}" max="${t}" value="${g.since}"></label>${miss?'<button type="button" class="lk2" data-do="field again">Try again</button>':''}<button type="button" class="lk2" data-do="field open">Hide</button></div>
 <p class="mut fgn">Measured by weather radar and corrected with rain gauges${last?', up to '+(o=>new Date(last).toLocaleTimeString('en-US',{...o,timeZone:W.timezone}).toLowerCase().replace(/\s/g,'\u00a0'))(SET.clock=='24'?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{hour:'numeric',minute:'2-digit'}):''}. The last hour or two can still change, and a gauge in the field can read differently. Snow counts as melted water.${far?' Places outside the lower 48 states are left out.':''}</p>`}
const inner=()=>isOpen()?body():`<p class="pe0">How much rain fell at ${G.SPOTS.list().length?'each of your spots':'this place'}: the last 24 hours, 7 days, and since a date you pick.</p><div class="pa"><button type="button" class="bt2" data-do="field open">Show the rain</button></div>`;
// the card on Activities, for someone who sprays or has named a spot
function card(){if(!sprays()&&!G.SPOTS.list().length)return '';if(isOpen())setTimeout(load);return `<section class="ac fg${sprays()?' up':''}"><h2>Rain gauge</h2><div class="p" id="fgB">${inner()}</div></section>`}
function draw(){const e=$('fgB');if(!e)return;const f=e.contains(document.activeElement)?document.activeElement:null,k=f&&(f.dataset.k||f.dataset.do);if(f&&f.matches('input'))return void setTimeout(draw,1500);e.innerHTML=inner();if(k)[...e.querySelectorAll('button')].find(b=>(b.dataset.k||b.dataset.do)==k)?.focus({preventScroll:true})}
document.addEventListener('change',e=>{if(!e.target.matches||!e.target.matches('[data-fgs]'))return;const v=e.target.value,t=ymd(Date.now());if(!okD(v)||v>t||v<add(t,-366))return;store('gauge',{...(store('gauge')||{}),since:v});e.target.blur();draw();load()});
document.addEventListener('DOMContentLoaded',()=>{DO.field=(x,n)=>{if(x=='open'){store('gauge',{...(store('gauge')||{}),open:isOpen()?0:1});draw();load()}if(x=='again'){BAD.clear();draw();load()}if(x=='go'){const l=places()[+n];if(l)setLoc(l)}};});
{const back=()=>{if(showing()&&$('fgB')){draw();load()}};document.addEventListener('visibilitychange',back);addEventListener('hashchange',()=>setTimeout(back))} // the card is drawn before its tab is opened, and asks for the rain only once it is on the screen
G.FIELD={forget,says,hour,air,still,text,card,lim,open:0,_:{rain,all}};
})(window);
