// Danger first: weather warnings, lightning, and what could not be checked, on top of every tab with the worst on top.
// The warnings have their own request and their own copy on this device, so they show whether or not the forecast loads. Lightning comes from app.js (LT) and lightning.js (GLM).
// Three rules hold here and in everything that asks this file about an hour:
//  - silence is never an all clear: a warning list or lightning data that failed or stopped is said in words, where the answer would have been
//  - a danger that was there when the data stopped stays until newer data says otherwise
//  - a warning counts from its start to its end, and only for the place it was asked for
(function(G){
'use strict';
const MIN=6e4,GAP=15*MIN,OLD=5*MIN,HOLD=120*MIN,KEEP=21; // KEEP: the 20 saved places and the one on screen

// ---------- the warnings ----------
// A: the list for the place on screen. st: wait, ok, err (the last try failed), out (not a US place). t: when the last good list came
let A={k:'',st:'wait',t:0,list:[],busy:0,tried:0};const P={};
const str=(v,n)=>typeof v=='string'?v.slice(0,n):'';
// only text and times that read as times get in, and test messages stay out
function clean(x){if(!x||typeof x!='object')return null;const o={event:str(x.event,80).trim()};if(!o.event||/^test\b/i.test(o.event)||x.status&&x.status!='Actual'||x.messageType=='Cancel')return null;
 for(const k of ['onset','ends','expires'])o[k]=isNaN(Date.parse(x[k]))?null:String(x[k]).slice(0,40);
 const v=x.v||String(x.parameters&&x.parameters.VTEC||''),m=/\.([A-Z]{4}\.[A-Z]{2}\.[A-Z]\.\d{4})\./.exec(v);o.v=x.v?str(x.v,20):m?m[1]:''; // the warning's own number, which stays the same when it is updated
 o.open=x.open===true||!o.ends&&/-000000T0000Z/.test(v); // until further notice: 'expires' is then only when the next update is due
 o.headline=str(x.headline,600);o.description=str(x.description,9000);o.instruction=str(x.instruction,4000);return o}
const from=a=>Date.parse(a.onset)||0,to=a=>a.open?1/0:Date.parse(a.ends||a.expires)||1/0,on=(a,t=Date.now())=>t>=from(a)&&t<to(a);
// the order: a warning that needs an inside room at once, lightning (1), the other warnings, distant lightning (3), watches, advisories, anything else
const FIRST=/^(Tornado|Extreme Wind|Tsunami|Fire|Volcano|Law Enforcement|Shelter In Place|Civil Danger|Nuclear Power Plant|Radiological Hazard|Hazardous Materials) Warning$|^Evacuation/;
const RANK=['Tornado','Extreme Wind','Flash Flood','Severe Thunderstorm','Hurricane','Typhoon','Storm Surge','Tropical Storm','Snow Squall','Dust Storm','Blizzard','Ice Storm','Winter Storm','Extreme Heat','Extreme Cold','High Wind'];
const level=a=>FIRST.test(a.event)&&on(a)?0:/Warning$|Emergency$|^Evacuation/.test(a.event)?2:/Watch$/.test(a.event)?4:/Advisory$/.test(a.event)?5:6;
const rank=a=>{const i=RANK.findIndex(r=>a.event.startsWith(r));return i<0?99:i};
function sorted(l,t=Date.now()){const seen=new Set();const id=a=>a.event+a.onset+to(a)+a.headline+a.description;return l.filter(a=>to(a)>t&&!seen.has(id(a))&&seen.add(id(a)))
 .sort((a,b)=>level(a)-level(b)||on(b,t)-on(a,t)||rank(a)-rank(b)||to(a)-to(b))}
async function ask(l){const u='https://api.weather.gov/alerts/active?point='+(+l.lat).toFixed(3)+','+(+l.lon).toFixed(3),one=async()=>{const j=await jget(u);if(!j||!Array.isArray(j.features))throw new Error('not a warning list');return j.features.slice(0,40).map(f=>clean(f&&f.properties)).filter(Boolean)};
 return one().catch(()=>new Promise(r=>setTimeout(r,1500)).then(one))} // the service drops a request now and then, so it gets a second try
// kept on the device under 'al', so a warning that was known still shows with no signal, until its own end
function keep(l,list,t){if(!MINE(fkey(l)))return;const all=store('al')||{},ks=Object.keys(all).filter(k=>k!=fkey(l)).sort((a,b)=>all[b].t-all[a].t).slice(0,KEEP-1),o={[fkey(l)]:{t,list}};ks.forEach(k=>o[k]=all[k]);store('al',o)}
const kept=k=>{const s=(store('al')||{})[k];return s&&Array.isArray(s.list)&&+s.t&&Date.now()-s.t<2*864e5?{t:+s.t,list:s.list.map(clean).filter(Boolean)}:null};
function forget(k){const all=store('al')||{};delete all[k];store('al',all);delete P[k]}
async function load(l,now){const k=fkey(l),t=Date.now();
 if(A.k!=k){A={k,st:'wait',t:0,list:[],busy:0,tried:0};const s=kept(k);if(s){A.t=s.t;A.list=s.list}put()}
 if(!inNWS(l)){if(A.st!='out'){A.st='out';A.list=[];put()}return}
 if(A.busy||!now&&t-A.tried<(A.st=='ok'?110e3:50e3))return;
 const a=A;a.busy=1;a.tried=t;setTimeout(()=>a===A&&put(),5100);
 try{const list=await ask(l);if(a!==A)return;a.list=list;a.t=Date.now();a.st='ok';keep(l,list,a.t)}catch(e){if(a!==A)return;a.st='err'}
 a.busy=0;put();
 // the box that says which places are asked about takes in a strip of Canada and Mexico. The service itself knows its points, and without a forecast it also gives the place's time zone
 if(a.pt===undefined){a.pt=null;try{const p=await nwsPoint(l);a.pt=p;if(a===A)put()}catch(e){}}}
// the warnings of another saved place, or of a plan's own place. Any other place, such as a calendar event's, is not sent anywhere
async function other(l){const k=fkey(l),p=P[k]||=(s=>s?{t:s.t,st:'ok',list:s.list}:{t:0,st:'wait',list:[]})(kept(k));
 if(!inNWS(l)||!MINE(k)||p.busy||Date.now()-Math.max(p.t,p.tried||0)<10*MIN)return;
 p.busy=1;p.tried=Date.now();try{p.list=await ask(l);p.t=Date.now();p.st='ok';keep(l,p.list,p.t)}catch(e){p.st='err'}p.busy=0;if(typeof W!='undefined'&&W)ACT.render()}
// what is known about the warnings here. ok: a list from the last 15 minutes. wait: none yet, or an old one while a new one is on its way. err: it could not be checked. out: not covered
function known(){if(A.st=='out'||A.pt&&A.pt.out&&!A.list.length)return 'out';const t=Date.now();if(A.t&&t-A.t<=GAP)return 'ok';return navigator.onLine&&(A.busy&&t-A.tried<3e4||A.st=='wait'&&!A.tried)?'wait':'err'}
const lost=()=>known()=='err';
// {st, list} for a place: ok, wait, err, out, or no when nobody asked for it
function of(l){const k=fkey(l);if(k==A.k)return {st:known(),list:A.list};if(!inNWS(l))return {st:'out',list:[]};
 if(!MINE(k))return {st:'no',list:[]};other(l);const p=P[k];return {st:p.t&&Date.now()-p.t<HOLD?'ok':p.st=='wait'?'wait':'err',list:p.list}}

// ---------- lightning ----------
// LAST: the newest look at the strikes around a place, with the danger as it was then. It is what counts when the data stops.
let LAST=null;
function seen(){const k=fkey(loc);if(LT.st!='ok'||LT.k!=k||!LT.newest)return;const lv=LT.all.n10?2:LT.now.n30?1:0;
 if(LAST&&LAST.k==k&&(LAST.t>LT.newest||LAST.t==LT.newest&&LAST.lv>lv))return; // the same files again: a first look reads only some of them, so a fuller one replaces it, never a thinner one
 LAST={k,t:LT.newest,lv,b:LT.all.n10?LT.all.best:LT.now.best||LT.all.best,last10:LT.all.last10}}
// st: ok, old (it stopped with strikes close by), wait, err, na (this browser can't), out (not covered). lv: 2 within 10 miles in the last 30 minutes, 1 within 30 miles in the last 10
function sky(){const s=LT.st,t=Date.now(),k=fkey(loc),busy=ltBusy&&t-ltAt<3e4;if(LT.k!=k)return {st:'wait',lv:0};if(s=='out'||s=='na')return {st:s,lv:0};
 const L=LAST&&LAST.k==k?LAST:null;
 if(s=='ok'&&t-LT.newest<=OLD){const lv=LT.all.n10&&t<LT.all.last10+18e5?2:LT.now.n30?1:0;
  if(lv||!LT.part)return {st:'ok',lv,b:LT.now.best||LT.all.best,close:LT.now.best&&LT.now.best.mi<=10,clear:LT.all.last10+18e5,last10:LT.all.last10,t:LT.newest};
  return {st:LT.part=='wait'&&busy?'wait':'err',lv:0,t:L?L.t:0}} // part of the files: enough to see a strike, not enough to say there is none
 if(L&&t-L.t<HOLD&&L.lv)return {st:'old',lv:L.lv,b:L.b,t:L.t,last10:L.last10};
 return {st:busy||s=='wait'&&t-(LT.at||0)<3e4?'wait':'err',lv:0,t:L?L.t:0}}
// could a storm be near? Then a gap in the data is said louder
function risk(){if(LAST&&LAST.k==fkey(loc)&&LAST.lv&&Date.now()-LAST.t<HOLD)return true;if(A.list.some(a=>/Thunderstorm|Tornado/.test(a.event)&&on(a)))return true;
 return !W||W.hourly.weather_code.slice(I,I+4).some(c=>c==null||c>=95)}

// ---------- times ----------
// in the clock of the place on screen: the forecast's time zone, or a saved forecast's. With neither, a warning's own offset is used, for the lightning too
function say(ms,iso,o){const z=W?W.timezone:((fcGet(loc)||{}).W||{}).timezone||A.pt&&A.pt.z,m=/([+-])(\d\d):?(\d\d)$/.exec(iso||A.list.map(a=>a.ends||a.expires).find(Boolean)||'');if(z)return new Date(ms).toLocaleString([],{timeZone:z,...o});
 return m?new Date(ms+(m[1]=='-'?-1:1)*(+m[2]*60+ +m[3])*MIN).toLocaleString([],{timeZone:'UTC',...o}):new Date(ms).toLocaleString([],o)}
const clock=(ms,iso)=>say(ms,iso,{hour:'numeric',minute:'2-digit',...H()}).toLowerCase().replace(/\s/g,'\u00a0'); // the time never breaks over two lines
function when(ms,iso){const t=Date.now(),d=x=>say(x,iso,{year:'numeric',month:'numeric',day:'numeric'});
 return (d(ms)==d(t)||ms>t&&ms-t<5*36e5?'':d(ms)==d(t+864e5)?'tomorrow at ':ms-t<6*864e5?say(ms,iso,{weekday:'long'})+' at ':say(ms,iso,{month:'short',day:'numeric'})+' at ')+clock(ms,iso)}
const span=a=>{const b=to(a),end=b<1/0?'until '+when(b,a.ends||a.expires):a.open?'until further notice':'with no end time given';return on(a)?end:`from ${when(from(a),a.onset)}${b<1/0?' '+end:''}`};

// ---------- the block on top of every tab ----------
const TRI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 21.800 20.500H2.200Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.800v4.700M12 17.400h.01" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
 ASK='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.300" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.300 9.600a2.800 2.800 0 1 1 4.200 2.500c-1 .6-1.500 1.100-1.500 2.200M12 17.200h.01" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
 CHEV='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>',NWS='<a href="https://www.weather.gov" target="_blank" rel="noopener">weather.gov</a>';
// what to do at once, in the National Weather Service's own advice (weather.gov/safety); its full text is under the tap
const DOIT={'Evacuation - Immediate':'Leave now, by the route that local officials give.','Tornado Warning':'Take shelter now: lowest floor, an inside room, away from windows.','Extreme Wind Warning':'Take shelter now, in an inside room away from windows.','Severe Thunderstorm Warning':'Go inside and stay away from windows.','Flash Flood Warning':'Get to higher ground. Never walk or drive through water.','Snow Squall Warning':'Stay off the road until it has passed.','Dust Storm Warning':'Stay off the road until it has passed.'};
function bolt(){const s=sky(),far=b=>b?`${mi(b.mi)} ${dir(b.bearing)}`:'',at=b=>b?`${far(b)} at ${clock(b.t)}`:'';if(!s.lv)return null;
 const rough=/\(approx\.\)/.test(loc.name)?' Your location is approximate, so distances may be off by a few miles.':'',miss='Satellite positions can be off by about 5 miles, and some strikes are missed. If you can hear thunder, you are close enough to be struck.';
 if(s.st=='old'){const busy=ltBusy&&Date.now()-ltAt<2e4;
  return {c:s.lv==2?1:3,k:'lt',ic:BOLT,t:busy?`Lightning ${mi(s.b?s.b.mi:0)} away at ${clock(s.t)}`:`Lightning data stopped at ${clock(s.t)}`,l:busy?'Checking for newer strikes…':`${s.b?`The closest strike seen was ${mi(s.b.mi)} away. `:''}${s.lv==2?'Don’t go back out on what this app shows.':'Watch the sky and listen for thunder.'}`,
   b:`<p>${s.b?`The closest strike seen was ${at(s.b)}. `:''}Nothing newer has loaded${navigator.onLine?', so there may be more':' because you are offline, so there may be more'}. ${s.lv==2?'Wait until you have heard no thunder for 30 minutes.':'If you hear thunder, go inside.'}</p><p>${miss}</p>`}}
 if(s.lv==2)return {c:1,k:'lt',ic:BOLT,t:s.close?`Lightning ${mi(s.b.mi)} away`:'Lightning close by in the last 30 minutes',l:`Stay indoors or in a hard-top car until ${clock(s.clear)}, longer if it strikes again.`,
  b:`<p>${s.close?`Nearest strike ${far(s.b)}, ${ago(s.b.t)}. `:`No strikes within 10 mi for ${Math.floor((Date.now()-s.last10)/MIN)} min${s.b&&LT.now.best?`. The nearest now is ${far(s.b)}, ${ago(s.b.t)}`:''}. `}The time is 30 minutes after the last strike within 10 mi, and it moves with each new one.${rough}</p><p>${miss}</p>`};
 return {c:3,k:'lt',ic:BOLT,t:`Lightning ${mi(s.b.mi)} away`,l:'Be ready to go indoors. It can strike 10 miles ahead of a storm.',b:`<p>Nearest strike ${far(s.b)}, ${ago(s.b.t)}.${rough}</p><p>${miss}</p>`}}
// what is not known, in one or two lines
function gaps(){const s=sky(),loud=risk(),o=[],net=navigator.onLine,st=known(),l=st=='err',late=st=='wait'&&Date.now()-A.tried>5e3,b=s.st=='err'||s.st=='na',then=t=>t?` The last check was ${when(t)}.`:'';
 if(l&&b&&!loud)return [{c:9,k:'gap',t:'Warnings and lightning could not be checked.',l:net?'Trying again every minute.':'You are offline.'}];
 if(l)o.push({c:loud?3:9,k:'gapw',ic:ASK,t:'Weather warnings could not be checked',l:(A.t?`The last check was ${when(A.t)}, so a newer one may be missing.`:'There may be one that is not shown here.')+(net?'':' You are offline.'),b:`<p>Look at ${NWS} or your local news. This app tries again every minute.</p>`});
 if(b)o.push({c:loud?3:9,k:'gapl',ic:ASK,t:s.st=='na'?'Lightning can’t be checked in this browser':'Lightning could not be checked',l:loud?'Storms are possible, so watch the sky. When you hear thunder, go inside.':s.st=='na'?'Update it to turn this on.':net?'Trying again every minute.':'You are offline.',b:`<p>${s.st=='na'?'Lightning needs a newer version of iOS or Chrome.':'The satellite data did not load.'+then(s.t)}</p>`});
 if(late)o.push({c:9,k:'gapc',t:'Checking weather warnings…',l:A.t?`The last check was ${when(A.t)}.`:''});
 return o}
// The weather service sends its text in lines of up to 69 letters. Kept as they are, a phone breaks each of them a second time in the middle of a sentence.
// flow() joins those lines again, for the screen only. A line break stays where somebody meant it: at an empty line, a list item, a label such as HAZARD, a table, after "include..." or a colon, and where the next word would easily have fitted (names one under another).
const WIDE=69,EASY=55,ITEM=/^([*•]|[-–] |\.[A-Z][A-Z \/]*\.\.\.|(HAZARD|SOURCE|IMPACTS?)\.\.\.)/,LABEL=/^[A-Z][\w \/-]{2,28}\.\.\.\S/,TABLE=/\S {3,}\S|^[-=_*]{4,}$/;
function meant(a,b){const n=a.length+1+b.split(' ')[0].length,led=/(\.\.\.|:)$/.test(a);
 if(ITEM.test(b)||TABLE.test(a)||TABLE.test(b)||led&&n<=WIDE)return true; // a: the line before, b: the line after
 if(/[.!]$/.test(a)&&!led&&(LABEL.test(b)||/^\d{1,2}[.)] /.test(b)))return true;
 return n<=EASY&&!/,$/.test(a)&&!/^[a-z]/.test(b)}
const flow=t=>t.replace(/\r\n?/g,'\n').split(/\n\s*\n/).map(p=>{const L=p.split('\n').map(l=>l.trim()).filter(Boolean);
 return L.reduce((o,l,i)=>o+(!i?'':meant(L[i-1],l)?'\n':/[a-z]-$/.test(L[i-1])&&/^(?!(and|or|to)\b)[a-z]/.test(l)?'':' ')+l,'')}).filter(Boolean).join('\n\n'); // "well-" and "fitting" are one word again
function rows(){const o=sorted(A.list).map((a,i)=>({c:level(a),k:'w'+(a.v||a.event+a.onset),ic:TRI,t:a.event,l:on(a)&&DOIT[a.event]?`${DOIT[a.event]} In effect ${span(a)}.`:span(a)[0].toUpperCase()+span(a).slice(1)+'.',b:`<p>${esc([a.headline,a.description,a.instruction].map(flow).filter(Boolean).join('\n\n'))}</p>`})),b=bolt();
 return [...o,...(b?[b]:[]),...gaps()].sort((x,y)=>x.c-y.c)} // sort keeps the order of equals
const LOOK=c=>c<3?'d3':c<5?'d2':c<9?'d1':'d0',FOLD=4;
const rowHTML=(r,x='')=>`<details class="dg ${LOOK(r.c)}${x}" data-k="${esc(r.k)}"><summary>${r.ic}<span class="dgt"><b>${esc(r.t)}</b><span>${esc(r.l)}</span></span>${CHEV}</summary><div class="dgb">${r.b}</div></details>`;
let html='',all=0,known0=null;
function draw(flick){const el=$('dgr');if(!el)return;const R=rows(),real=R.filter(r=>r.c<9),more=R.filter((r,i)=>r.c>=4&&r.c<9&&i>=FOLD),names=more.map(r=>r.t);
 const h=R.map((r,i)=>r.c==9?`<p class="dg d0${r.ic?'':' one'}"><b>${esc(r.t)}${/[.…]$/.test(r.t)?'':'.'}</b> <span>${r.l}</span></p>`
  :rowHTML(r,i>=FOLD&&r.c>=4?' xt':'')).join('')
  +(more.length||real.length&&R.length>1?`<button type="button" class="dgm" data-do="dangers" aria-expanded="${!!all}"><span class="dgp"${more.length?'':' hidden'}>${all?'Show fewer':`${more.length} more: ${esc(names.slice(0,2).join(', '))}${names.length>2?' and others':''}`}</span><span class="dgx">${all?'Show fewer':R.length-1+' more'}</span></button>`:'');
 el.classList.toggle('all',!!all);el.classList.toggle('few',!more.length);
 if(h!==html){html=h;const open=[...el.querySelectorAll('details[open]')].map(d=>d.dataset.k),f=document.activeElement,fk=f&&el.contains(f)?f.closest('[data-k]')?.dataset.k||'more':'';
  el.innerHTML=h;el.querySelectorAll('details').forEach(d=>{if(open.includes(d.dataset.k))d.open=true});
  if(fk)((fk=='more'?el.querySelector('.dgm'):[...el.querySelectorAll('details')].find(d=>d.dataset.k==fk)?.firstElementChild)||el.querySelector('summary')||$('main')).focus({preventScroll:true})}
 {const n=$('ncov'),w=known()=='out',l=LT.st=='out';if(n){n.hidden=!w&&!l;n.textContent=w||l?`${w&&l?'Storm warnings and lightning are':w?'Storm warnings are':'Lightning is'} not available for this place, so follow your own weather service.`:''}} // not covered: said once, at the end of Today's sentences
 el.hidden=!R.length;el.classList.toggle('quiet',!real.length);
 if(flick)el.querySelector('[data-k=lt]')?.classList.add('new');
 // a warning that wasn't there before is read out once, also the ones in effect when a place is opened
 const now=new Set(R.filter(r=>r.c<3&&r.k!='lt').map(r=>r.k)),had=known0&&known0.k==A.k?known0.s:new Set(),n=R.filter(r=>now.has(r.k)&&!had.has(r.k)),say=$('dgsay');
 if(n.length)say.textContent=n.map(r=>r.t+'. '+r.l).join(' ');else if(!now.size)say.textContent='';
 known0={k:A.k,s:now}}

// ---------- keeping up ----------
// the rest of the page reads the warnings from AL. It is drawn again only when something that counts has changed: a new list, a warning that starts or ends, lightning closer or farther
let was='';
function put(){AL=sorted(A.list);draw();const s=sky(),k=A.k+known()+AL.map(a=>a.event+from(a)+on(a)+to(a)).join()+s.st+s.lv+(s.lv==2?s.clear||0:'');if(k===was)return;was=k;
 offBanner();if(G.RX)RX.data();if(!W)return;ACT.render();renderDrone()}
// once a minute, and when the app comes back on screen or gets a connection
function tick(now){if(document.hidden)return;load(loc,now===1);put()}

// ---------- what a danger means for one hour ----------
// Asked by Activities for each sport, plan and everyday card. Answers with [how bad, words, 9] lists: 2 poor, 1 fair; the 9 puts it ahead of reasons like the temperature.
// Warnings that only matter on water, on snow or for fires count there alone, and a freeze warning is for plants.
const STORM=/^(Tornado|Severe Thunderstorm|Extreme Wind|High Wind|Dust Storm|Blowing Dust|Ice Storm|Blizzard|Winter Storm|Lake Effect Snow|Snow Squall|Hurricane|Hurricane Force Wind|Typhoon|Tropical Storm|Storm Surge|Flash Flood|Tsunami|Ashfall|Volcano|Fire|Civil Danger|Law Enforcement|Shelter In Place|Nuclear Power Plant|Radiological Hazard|Hazardous Materials) Warning$|^Evacuation/,
 HARSH=/^(Extreme|Excessive) (Heat|Cold) Warning$|^Wind Chill Warning$/,
 SOME=/^(Heat|Excessive Heat|Cold Weather|Wind Chill|Winter Weather|Freezing Rain|Wind|Lake Wind|Dense Fog|Freezing Fog|Dust|Blowing Dust|Dense Smoke|Ashfall) Advisory$|^(Tornado|Severe Thunderstorm|High Wind|Winter Storm|Hurricane|Typhoon|Tropical Storm|Extreme Heat|Excessive Heat|Extreme Cold|Storm Surge) Watch$|^Air Quality Alert$/,
 HOT=/Heat (Warning|Advisory|Watch)$/,WATER=/^(Flood|Coastal Flood|Lakeshore Flood|High Surf|Gale|Storm|Special Marine|Hazardous Seas|Heavy Freezing Spray) Warning$|^Tsunami (Advisory|Watch)$|^(Small Craft|Flood|Flash Flood|Coastal Flood|Lakeshore Flood|High Surf|Brisk Wind) Advisory$|^(Rip Current|Beach Hazards) Statement$/,WATCHW=/^(Gale|Storm|Hazardous Seas|Hurricane Force Wind|Flood|Flash Flood|Coastal Flood|Lakeshore Flood) Watch$/,TRAIL=/Flood (Warning|Advisory|Watch)$/,FIRE=/^(Red Flag Warning|Fire Weather Watch|Extreme Fire Danger)$/,SLIDE=/^Avalanche (Warning|Watch|Advisory)$/;
function means(e,id){
 if(id=='car')return /^Evacuation/.test(e)?1:STORM.test(e)||/^Extreme Cold Warning$/.test(e)?2:SOME.test(e)&&!HOT.test(e)&&e!='Air Quality Alert'||/^Flood (Warning|Advisory)$/.test(e)?1:0;
 if(id=='window')return STORM.test(e)&&!/Winter|Snow|Ice/.test(e)||/^(Air Quality Alert|Dense Smoke Advisory|Dust Advisory|Blowing Dust Advisory|Ashfall Advisory)$/.test(e)?2:0;
 if(/^(ski|board|xc)$/.test(id)&&/^(Winter Storm|Lake Effect Snow) Warning$/.test(e))return 1;
 if(id=='line'&&HOT.test(e))return 0; // laundry and watering don't mind the heat
 if(STORM.test(e)||HARSH.test(e))return 2;if(id=='yard'&&(HOT.test(e)&&!/Watch$/.test(e)))return 2;if(id=='yard'&&FIRE.test(e))return 1;
 if(/^(swim|paddle|sail|fish)$/.test(id)&&WATER.test(e))return 2;if(/^(swim|paddle|sail|fish)$/.test(id)&&WATCHW.test(e))return 1;if(/^(ski|board|xc|hike|climb)$/.test(id)&&SLIDE.test(e))return /Warning/.test(e)?2:1;
 if(/^(hike|camp|mtb|horse|run|bike)$/.test(id)&&TRAIL.test(e)||/^(camp|grill)$/.test(id)&&FIRE.test(e))return id=='grill'&&/^(Red Flag Warning|Extreme Fire Danger)$/.test(e)?2:1;
 return SOME.test(e)?1:0}
function hour(l,t0,t1,id){const o=[],mine=fkey(l)==fkey(loc),now=Date.now();if(t1<=now)return o;
 if(id!='car'&&id!='window'){const s=mine?sky():there(l);if(s.lv==2&&t0<(s.st=='ok'?s.clear:now+36e5))o.push([2,s.st=='ok'?s.close?`Lightning ${mi(s.b.mi)} away`:'Lightning close by':`Lightning data stopped at ${clock(s.t)}`,9]);else if(s.lv==1&&t0<now+36e5)o.push([1,`Lightning ${s.b?mi(s.b.mi):'30 mi'} away`,9])}
 for(const a of of(l).list){if(from(a)>=t1||to(a)<=Math.max(t0,now))continue;const n=means(a.event,id);if(n)o.push([n,a.event,9])}
 return o.sort((a,b)=>b[0]-a[0])}
// lightning at a plan's own place, when that lies in the area whose strikes are loaded; st no: it was not looked at
function there(l){if(LT.st!='ok'||!LT.newest||Date.now()-LT.newest>OLD||!GLM.covers||!GLM.covers(l.lat,l.lon))return {st:'no',lv:0};
 const a=GLM.near(l.lat,l.lon,30,LT.newest),b=GLM.near(l.lat,l.lon,10,LT.newest);return {st:'ok',lv:a.n10?2:b.n30?1:0,b:b.best||a.best,close:b.best&&b.best.mi<=10,clear:a.last10+18e5}}
// is this a moment to be inside? {until (none when nobody can say), why}, or evac when officials want people out
const SHELTER=/^(Tornado|Severe Thunderstorm|Extreme Wind|Dust Storm|Snow Squall|Shelter In Place|Hazardous Materials|Radiological Hazard|Nuclear Power Plant) Warning$/;
function inside(){const s=sky(),out=AL.find(a=>on(a)&&/^Evacuation/.test(a.event)),w=AL.filter(a=>on(a)&&SHELTER.test(a.event)),why=[...(s.lv==2?[s.st=='ok'?s.close?`Lightning ${mi(s.b.mi)} away`:'Lightning close by':`Lightning data stopped at ${clock(s.t)}`]:[]),...w.map(a=>a.event)];
 if(out)return {evac:1,until:'',end:to(out),why:[out.event,...why]};
 if(!why.length)return null;const e=Math.max(...(s.lv==2?[s.st=='ok'?s.clear:1/0]:[]),...w.map(to));return {until:e<1/0?clock(e):'',end:e,why}}
// any other warning in effect that makes this no time to be outdoors: a hurricane, a blizzard, a flash flood, extreme heat or cold
function hard(){const a=AL.find(a=>on(a)&&means(a.event,'out')==2);return a?{event:a.event,span:span(a)}:null}
// the same rows for the Radar tab's open panel, which covers the block
const rowsHTML=()=>rows().map(r=>r.c<9?rowHTML(r):`<p class="mut">${esc(r.t)}${/[.…]$/.test(r.t)?'':'.'} ${esc(r.l)}</p>`).join('');

G.DGR={more:()=>{all=all?0:1;draw()},risk,load,tick,draw,put,seen,sky,of,hour,inside,lost,kept,forget,keep,ask,clock,live:()=>known()=='ok',hard,there,rowsHTML,out:()=>known()=='out',checked:()=>A.st=='ok'?A.t:0,_:{clean,sorted,level,means,span,rows,flow}};
})(window);
