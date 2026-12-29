// Finds where the person is, from the phone's own position and nothing else.
// It used to guess a city from the internet address when the phone was slow or could not tell. A phone's connection can come out a whole state away, so somebody in Hawaii
// was shown a city in California. Now a place is only ever called theirs when the phone says so; otherwise the app stays where it was and says that it could not find them.
// Three rules:
//  - the first answer is not taken as it comes: it is often old or rough, so the app listens for some seconds and keeps the closest one. A position that was measured over a minute ago (before a flight, say) never counts
//  - one that is good to more than half a mile or so is marked "(approx.)", which danger.js reads too
//  - a place that came from the phone is checked again when the app opens or comes back, if the phone already allows it. A place that was picked by hand is never moved. 'me' remembers which it is
// In the iPhone app window.WXGEO says what iOS allows: ask (a question is on screen), ok, rough (Precise Location is off) or off. WeatherDXApp.swift sets it.
(function(G){
'use strict';
const GOOD=25,FINE=100,ROUGH=1000; // meters: close enough to stop at once; close enough to wait only a little longer; from here on it is called approximate
const OLD=6e4,AGAIN=3e5,STALE=432e5; // milliseconds: when a position is too old, when a place is checked again, when it is called the last known one
// how long it listens, in milliseconds: on after a good first answer, on after a rough one, before it also asks for a quicker kind, in all without an answer, and while the browser's question may still be open
const T={settle:5e3,longer:12e3,second:6e3,giveup:2e4,asking:12e4,unsure:45e3};
const SAME=1,MOVED=160; // miles: near enough for the same weather. Meters: a shorter way than this is not a move
const app=()=>G.WXAPP&&G.WXGEO,rough=l=>/\(approx\.\)$/.test(l.name),plain=l=>l.name.replace(/ \(approx\.\)$/,''),short=l=>l.s?l.name:plain(l).split(',')[0];
const meters=(a,b)=>WXL.miles(a.lat,a.lon,b.lat,b.lon)*1609.34,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const DEV=()=>matchMedia('(pointer:coarse)').matches?'phone':'device';
// 40 ft, 0.8 mi or 12 m, 1.3 km. Rounded up, so it never sounds closer than it is
function within(m){const metric=SET.wind=='kmh'||SET.wind=='ms',up=(v,n)=>Math.ceil(v/n)*n;if(metric)return m<1000?up(m,m<100?5:50)+' m':(up(m/1000,.1)).toFixed(1)+' km';const ft=m*3.28084;return ft<1000?up(ft,ft<100?10:50)+' ft':up(ft/5280,.1).toFixed(1)+' mi'}

// ---------- which place is the phone's own ----------
// 'me' is {k: the place as fkey(), t: when the phone last said so}, or 0 once somebody picked or deleted a place by hand
function follows(){const m=store('me');if(m&&typeof m=='object')return m.k==fkey(loc);if(m===0)return false;
 if(!place(store('loc')))return !savedLocs().length; // nobody has picked a place yet
 const g=store('gpk');return rough(loc)||Array.isArray(g)&&g[0]==fkey(loc)} // from before 'me' was kept
const mark=l=>store('me',{k:fkey(l),t:Date.now()});
// called by setLoc() for a place that was picked by hand. The way back from the drone pin leads to the same place, so that still counts as the phone's
function picked(l){const m=store('me');if(!(m&&m.k==fkey(l)))store('me',0)}
function forget(k){const m=store('me');if(m&&m.k==k)store('me',0)}

// ---------- listening to the phone ----------
let J=null,missed='',found=null,last=0; // J: the search under way. missed: the place (fkey) whose check failed. found: what is said for some seconds after a tap
// resolves to {lat, lon, acc}, or to a word: off (not allowed), none (this browser has no position), or lost (no answer in time)
function listen(j){return new Promise(done=>{const geo=navigator.geolocation;if(!geo||!geo.watchPosition)return done('none');
 let best=null,min=1/0,first=0,t0=Date.now(),bad=0,ids=[],over=0,allowed=app()?0:j.perm=='granted';
 const end=r=>{if(over)return;over=1;clearInterval(timer);ids.forEach(i=>geo.clearWatch(i));done(r)};j.stop=()=>end('stop');
 const ok=p=>{const c=p&&p.coords,lat=c&&+c.latitude,lon=c&&+c.longitude,age=Date.now()-p?.timestamp;if(!c||!isFinite(lat)||!isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
  if(!allowed&&!app()){allowed=1;t0=Date.now()}
  if(age>OLD&&age<3e10)return; // measured before now, perhaps somewhere else. Some browsers count their time from another year, and those are taken as new
  const acc=isFinite(c.accuracy)&&c.accuracy>=0?+c.accuracy:1e5,n={lat,lon,acc};first||=Date.now();min=Math.min(min,acc);
  if(!best||acc<=min*1.2||meters(n,best)>acc+best.acc)best=n;look()};
 const no=e=>{if(e&&e.code==1)return app()&&G.WXGEO=='ask'?0:end('off');if(!app())allowed=1;bad++;second()}; // any other trouble can pass, so it goes on listening
 const ask=high=>ids.push(geo.watchPosition(ok,no,{enableHighAccuracy:high,maximumAge:0,timeout:T.giveup,wxPrecise:!!j.tap}));
 // some phones say nothing indoors when asked for their best, and answer at once from the Wi-Fi around them
 const second=()=>{if(ids.length<2)ask(false)};
 const look=()=>{const now=Date.now();if(app()&&G.WXGEO=='ask'){first=0;if(now-j.t<T.asking){t0=now;return}} // iOS is asking the person something: the time counts from their answer
  if(best&&best.acc<=GOOD||best&&app()&&G.WXGEO=='rough')return end(best);
  const w=now-t0;if(best&&(first?now-first>=(best.acc<=FINE?T.settle:T.longer):w>T.longer))return end(best);
  if(best)return;if(w>T.second)second();if(w>(allowed||app()?bad>1?T.second+T.settle/2:T.giveup:j.perm=='prompt'?T.asking:T.unsure))end('lost')};
 const timer=setInterval(look,250);
 // the website can't see the browser's question, only that the answer changed
 if(j.pq)j.pq.onchange=()=>{if(j.pq.state=='granted'){allowed=1;t0=Date.now()}else if(j.pq.state=='denied')end('off')};
 ask(true)})}
async function permission(){if(G.WXAPP){for(let i=0;i<20&&!G.WXGEO;i++)await sleep(100);return {state:{ok:'granted',rough:'granted',off:'denied'}[G.WXGEO]||'prompt'}}
 try{return await navigator.permissions.query({name:'geolocation'})}catch(e){return {state:''}}}

// ---------- the search ----------
const stop=()=>{const j=J;J=null;j&&j.stop&&j.stop()};
async function find(tap){if(J){if(!tap||J.tap)return;stop()}
 const j=J={tap,was:loc,t:Date.now()},mine=()=>J===j&&loc===j.was;last=j.t;found=null;if(tap){document.querySelectorAll('dialog[open]').forEach(d=>d.close());missed='';paint('Locating…')}
 try{const q=await permission();j.perm=q.state;if(q.addEventListener)j.pq=q;
  // unasked, it only looks where that brings no question on screen. The iPhone app asks for it by itself when it first opens
  if(!tap){if(!(j.perm=='granted'||G.WXAPP&&j.perm=='prompt')){if(j.perm=='denied'&&place(store('loc')))missed=fkey(loc);return}if(!mine())return;j.show=1;paint()}
  const p=await listen(j);if(!mine())return;
  if(typeof p=='string'){missed=place(store('loc'))&&(!tap||follows())?fkey(loc):'';if(tap)tell(p);return}
  p.lat=+p.lat.toFixed(5);p.lon=+p.lon.toFixed(5);const d=meters(j.was,p),un=!place(store('loc')),better=rough(j.was)&&p.acc<ROUGH;
  if(!tap&&!un&&!better&&d<=Math.max(MOVED,p.acc)){missed='';mark(loc);return}
  // the name waits at most 5 seconds. Without one a short way keeps the name it had
  const town=await Promise.race([SPOTS.town(p.lat,p.lon),sleep(5e3)]);if(!mine())return;
  const l={lat:p.lat,lon:p.lon,name:(town||(!un&&!j.was.s&&d<SAME*1609&&!better?plain(j.was):'My location'))+(p.acc>=ROUGH?' (approx.)':'')};
  while(!tap&&document.querySelector('dialog[open]')){await sleep(500);if(!mine())return} // nothing changes under somebody's hands
  J=null;missed='';go(j,l,d,un);
  if(tap){found={k:fkey(loc),t:'within '+within(p.acc)};const f=found;setTimeout(()=>{if(found===f){found=null;paint()}},7e3);paint(`Found you: ${loc.name}, ${found.t}.`);if(p.acc>=ROUGH)tell('rough',within(p.acc))}
 }finally{if(J===j)J=null;if(!J)paint()}}
// the app moves to where the phone is
function go(j,l,d,un){const w=j.was,k=fkey(w),near=!un&&d<=SAME*1609,listed=savedLocs().some(x=>fkey(x)==k&&!x.s);
 // so short a way has the same weather: the forecast that is on the phone comes along, and stays if the new one doesn't load
 if(near&&fkey(l)!=k){const all=fcAll(),s=all[k];if(s&&!all[fkey(l)]){all[fkey(l)]={...s,loc:l};store('fc',all)}}
 if(listed&&rough(w))store('locs',savedLocs().filter(x=>fkey(x)!=k)); // a guess that turned out wrong doesn't stay on the list
 if(j.tap){setLoc(l,1);return mark(loc)}
 // nobody tapped, so no place joins the list. Only the entry for the place it was takes the new point, when that is the same town or was a guess
 const s=SPOTS.spotAt(l.lat,l.lon);if(!s&&listed&&(rough(w)||plain(w)==plain(l)))SPOTS.keep(l,1);
 sunAnim=true;followLoc(s||l);mark(loc);if(map&&!near)RX.home()}
// when the app opens or comes back on screen
const auto=()=>{if(!J&&navigator.onLine&&follows())return find(false)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>AGAIN)auto()});
addEventListener('online',()=>auto());
addEventListener('wxgeo',()=>{if((G.WXGEO=='ok'||G.WXGEO=='rough')&&missed)auto()});

// ---------- what is on screen ----------
const busy=()=>!!J&&(J.tap||!!J.show);
function paint(say){const b=$('bGps');b.classList.toggle('finding',busy());b.setAttribute('aria-busy',busy());if(say)$('wsay').textContent=say;showName(loc.name,loc)}
// for the place button: [large, small] while it looks, and a few words after the state's name once it is known how sure the place is
const label=()=>busy()?['Locating…','Showing '+short(loc)+' for now']:null;
function note(){const k=fkey(loc),m=store('me');return found&&found.k==k?found.t:missed==k||m&&m.k==k&&Date.now()-m.t>STALE?'last known place':''}
const HOW=()=>G.WXAPP?'In the Settings of your '+(/iPad/.test(navigator.userAgent)?'iPad':'iPhone')+', open Weather DX, then Location':/iPhone|iPad/.test(navigator.userAgent)?'In the Settings of your phone, open Privacy &amp; Security, Location Services, then Safari Websites':'In your browser’s settings for this site, open Location';
function tell(why,far){const here=esc(short(loc)),un=!place(store('loc')),stay=un?'':`<p class="lead2">Weather DX still shows ${here}.</p>`,set=G.WXAPP?'<button type="button" class="btn" data-do="geoset">Open Settings</button>':'',other='<button type="button" class="bt2" data-do="wheresearch">Search for a place</button>',again='<button type="button" class="btn" data-do="whereagain">Try again</button>';
 const [t,h]=why=='off'?['Location is off',`<p>Weather DX is not allowed to see where you are. ${HOW()}, and allow it.</p>${stay}<div class="pa">${set||again}${other}</div>`]
 :why=='rough'?['This is only roughly where you are',`<p>Your ${DEV()} gave a position that is good to about ${far}, so the weather and the distances may be off. ${HOW()}, and turn on Precise Location.</p><div class="pa">${set}${again}</div>`]
 :why=='none'?['Your place can’t be found here',`<p>This browser does not give a position.</p>${stay}<div class="pa">${other}</div>`]
 :['Your place could not be found',`<p>Your ${DEV()} did not give its position. By a window or outdoors it usually does.</p>${stay}<div class="pa">${again}${other}</div>`];
 $('wsay').textContent='';sheet(t,h)}
document.addEventListener('DOMContentLoaded',()=>{Object.assign(DO,{whereagain:()=>{$('sht').close();find(true)},wheresearch:()=>{$('sht').close();$('locBtn').click()},geoset:()=>{$('sht').close();G.webkit?.messageHandlers?.geo?.postMessage({settings:true})}})});
G.WHERE={T,find:()=>find(true),auto,busy,label,note,picked,forget,stop};
})(window);
