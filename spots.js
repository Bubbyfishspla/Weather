// Named spots, and the weather at the drone pin.
// A spot is a saved place under the person's own name, such as "North 80": {lat, lon, name, s: 1, near: 'Ames, Iowa'}. It lives in the same list as the towns ('locs'), so one tap opens its own forecast, warnings and lightning.
// The pin: once it is more than a mile from the place on screen, the whole app moves to it, the way "Follow the map" does on Radar, and a row on top of the tabs leads back.
// Three rules hold for the pin:
//  - another place's rating is never shown as the pin's: while the weather there loads there is no rating, and when it can't load the card says whose weather it is and is a caution at best
//  - the place the person came from is kept on the device ('pinat'), so the way back is there after a restart too
//  - neither the map nor the page under the finger moves
// It reads the page's values (loc, pin, W and so on) only when a function runs, never at load.
(function(G){
'use strict';
const FAR=1,PAUSE=800,SOON=15e3; // miles; the wait after a tap, so that several taps are one request
const dist=(a,b)=>WXL.miles(+a.lat,+(a.lng??a.lon),+b.lat,+(b.lng??b.lon)),say=d=>(d<9.95?d.toFixed(1):r0(d))+' mi';
const clean=s=>String(s??'').replace(/[\u0000-\u001f\u007f\s]+/g,' ').trim();
const at=l=>(+l.lat).toFixed(2)+', '+(+l.lon).toFixed(2);
// the small second line of a spot, and a place's name in a sentence
const sub=l=>l.near?'near '+l.near:at(l),short=l=>l.s?l.name:l.name.replace(/ \(approx\.\)$/,'').split(',')[0];

// ---------- the nearest town ----------
// [town, state], or [] when there is no answer. The point is rounded to about 100 meters before it is sent
const TW=new Map();
async function town(lat,lon){const k='lat='+(+lat).toFixed(3)+'&lon='+(+lon).toFixed(3);if(TW.has(k))return TW.get(k);
 try{const g=await fetch('https://nominatim.openstreetmap.org/reverse?format=json&'+k,AbortSignal.timeout?{signal:AbortSignal.timeout(9000)}:{}).then(r=>{if(!r.ok)throw 0;return r.json()}),a=g&&g.address||{},t=[a.city||a.town||a.village||a.hamlet||a.suburb||a.municipality||a.county,a.state||a.country].map(x=>typeof x=='string'?clean(x).slice(0,60):'');
  const o=t[0]?t.filter(Boolean):[];TW.set(k,o);return o}catch(e){return []}}
// what a place already knows about where it is, so that nothing is looked up twice
const nearOf=l=>l.near||(l.s||/^Drone pin|°/.test(l.name)||!l.name.includes(',')?'':l.name.replace(/ \(approx\.\)$/,''));

// ---------- the list ----------
// It holds FCMAX places. Past that the oldest town goes, never a spot that somebody named
function fit(a){a=a.slice();while(a.length>FCMAX){let k=a.length-1;while(k>0&&a[k].s)k--;a.splice(k,1)}return a}
// a list that does not fit on a full phone takes the room of the oldest forecast
function put(a){for(;;){if(store('locs',a)!==null)return true;const all=fcAll(),k=Object.keys(all).sort((x,y)=>all[x].t-all[y].t)[0];if(!k)return false;delete all[k];if(store('fc',all)===null)return false}}
// The place joins the list at the top. Only the same coordinates replace each other, so two places may share a name. One exception: "Use my location" gives slightly other
// coordinates each time, so a new one in the same town replaces the one before it that also came from there ('gpk'), but nothing that was searched for or named
function keep(l,gps){const k=fkey(l),g=store('gpk'),was=Array.isArray(g)?g.filter(x=>typeof x=='string'):[];
 const ok=put(fit([l,...savedLocs().filter(x=>fkey(x)!=k&&!(gps&&!x.s&&x.name==l.name&&was.includes(fkey(x))))]));if(gps)store('gpk',[k,...was.filter(x=>x!=k)].slice(0,FCMAX));store('pinat',null);return ok}
// a place was deleted (k as fkey): it is no longer the way back from the pin, nor one that came from the phone's location, nor one that found no room
function forget(k){const r=store('pinat'),g=store('gpk');if(r&&(r.k==k||r.back&&fkey(r.back)==k))store('pinat',null);if(Array.isArray(g)&&g.includes(k))store('gpk',g.filter(x=>x!=k));room([k],[])}
const spotAt=(lat,lon)=>savedLocs().find(x=>x.s&&fkey(x)==fkey({lat,lon}));
// forecasts that were left out because the phone's storage is full ('fcx'), so the list can say so
let NO=null;const none=()=>NO||=new Set((a=>Array.isArray(a)?a:[])(store('fcx')));
function room(kept,out){const n=none(),had=n.size;kept.forEach(k=>n.delete(k));out.forEach(k=>n.add(k));if(n.size||had)store('fcx',[...n].slice(-FCMAX))}
// for the place search: the saved places whose name or town has what was typed
const match=v=>{v=v.toLowerCase();return savedLocs().filter(l=>l.s&&(l.name+' '+(l.near||'')).toLowerCase().includes(v)).slice(0,5)};

// ---------- naming a spot ----------
let DR=null; // the spot being named: {lat, lon, near, how, old}. how: pin, here (Radar's place), map (a press on the Radar map) or list
function save(lat,lon,how='here'){lat=+(+lat).toFixed(5);lon=+((((+lon+180)%360)+360)%360-180).toFixed(5);if(!isFinite(lat)||!isFinite(lon)||Math.abs(lat)>90)return;
 const k=fkey({lat,lon}),old=savedLocs().find(x=>fkey(x)==k)||(fkey(loc)==k?loc:null),d=DR={lat,lon,how,old,near:old?nearOf(old):''},named=old&&old.s;
 const tell=x=>{const e=$('spN');if(e)e.textContent=x+(named?'':' It joins your saved places, with its own forecast and warnings.')};
 sheet(named?'Rename this spot':how=='list'?'Name this place':'Save this spot',`<form class="pf" data-form="spot"><label>Name<input name="n" required maxlength="30" value="${named?esc(old.name):''}" autocomplete="off" enterkeyhint="done" placeholder="For example, practice field"></label><p class="lead2" id="spN" role="status"></p><div class="pa"><button class="btn">Save</button>${savedLocs().some(x=>fkey(x)==k)?'<button type="button" class="lk2" data-do="delspot">Delete</button>':''}</div></form>`,'','Cancel');
 const i=$('shtB').querySelector('input');i.focus();i.select();
 if(d.near)return tell('Near '+d.near+'.');tell('Finding the nearest town…');
 town(lat,lon).then(t=>{if(d!==DR)return;d.near=t.join(', ');tell(d.near?'Near '+d.near+'.':`At ${at(d)}. The nearest town could not be looked up.`)})}
function form(f){const n=clean(f.elements.n.value).slice(0,30).trim(),d=DR;if(!d)return;if(!n){f.elements.n.value='';f.elements.n.reportValidity();return}
 const l={lat:d.lat,lon:d.lon,name:n,s:1,...(d.near?{near:d.near}:{})},k=fkey(l),all=savedLocs(),was=all.find(x=>fkey(x)==k),here=k==fkey(loc),no=x=>{$('spN').textContent=x};
 if(!(was&&was.s)&&all.filter(x=>x.s).length>=FCMAX)return no(`You have ${FCMAX} named spots, and that is all that fit. Delete one in Saved places first.`);
 if(!(was&&!here&&d.how=='list'?put(all.map(x=>x===was?l:x)):keep(l)))return no('This phone has no room left to keep it.');
 DR=null;renamePlans(k,n);$('sht').close();$('spsay').textContent=`Saved as ${n}.`;
 // the place on screen only gets its new name; any other spot opens, so its forecast is on the phone from now on
 if(here){Object.assign(loc,l);if(!d.near)delete loc.near;delete loc.f;names()}
 else if(d.how=='pin')to(l);else if(d.how!='list')setLoc(l);
 if(sv.open){savedList();[...$('svl').querySelectorAll('.ren')].find(b=>b.dataset.k==k)?.focus()}draw()}
// a plan keeps its place's name, so it changes with it
function renamePlans(k,n){const a=store('plans');if(!Array.isArray(a))return;let c=0;a.forEach(p=>{if(p&&p.at&&isFinite(p.at.lat)&&isFinite(p.at.lon)&&fkey(p.at)==k&&p.at.name!=n){p.at.name=n;c=1}});if(c){store('plans',a);ACT.readAll();if(W)ACT.render()}}
// the place on screen has another name: said wherever it stands
function names(){store('loc',loc);showName(loc.name,loc);$('h1').textContent='Weather for '+loc.name;RX.data()}
const PEN='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500ZM13.800 7.200l3 3"/></svg>';
// a line under a place's name in a list, and in Saved places the button that names it
function line(el,l){if(!l.s)return;const m=document.createElement('small');m.textContent=sub(l);el.appendChild(m)}
function row(l,el){const x=document.createElement('button');x.type='button';x.className='rm ren';x.dataset.k=fkey(l);x.innerHTML=PEN;x.title=l.s?'Rename':'Give it a name';x.setAttribute('aria-label',(l.s?'Rename ':'Give a name to ')+l.name);x.onclick=()=>save(l.lat,l.lon,'list');el.appendChild(x)}

// ---------- the pin ----------
// T1: the pause after a tap is running. seen: the pin position that was dealt with last. miss: its weather did not load
let T1=0,seen='',miss=0;
const back=()=>{const r=store('pinat');return r&&r.k==fkey(loc)?place(r.back):null};
const gap=()=>pin&&pinFor===loc?dist(pin,loc):0,far=()=>{const d=gap();return d>FAR?d:0};
function stop(){clearTimeout(T1);T1=0}
// called by checkPin() each time the pin is set
function moved(){const k=pin.lat.toFixed(5)+','+pin.lng.toFixed(5),d=far();if(!d){stop();miss=0;seen=k;draw();return}
 if(k==seen)return;seen=k; // a check made again is not a move
 if(!navigator.onLine&&!BK.saved({lat:pin.lat,lon:pin.lng})){stop();miss=1;draw();return}
 wait()}
function wait(ms=PAUSE){stop();T1=setTimeout(go,ms);const e=$('dw');if(!e.style.minHeight)e.style.minHeight=e.offsetHeight+'px';hold();draw()} // the cards keep their height while they are empty
function go(){stop();if(!far())return draw();const b=back(),from=b||{...loc},p={lat:+pin.lat.toFixed(5),lon:+pin.lng.toFixed(5)};miss=0;
 // close to where the person came from, the app goes back to that place; on a saved spot it takes the spot
 const l=b&&dist(pin,b)<=FAR?b:savedLocs().find(x=>fkey(x)==fkey(p))||{...p,name:'Drone pin',f:1};
 store('pinat',l===b?null:{k:fkey(l),back:from});to(l);if(!l.f||l===b)return;
 town(l.lat,l.lon).then(t=>{if(loc!==l||l.s)return;if(t.length)l.near=t.join(', ');l.name='Drone pin, '+(t.length?'near '+t[0]:at(l));names()})}
// the app moves to a place and the pin stays where it was put, so neither map is asked to look elsewhere while someone is on it
function to(l){pinFor=l;hold();followLoc(l);if(map)RX.home()}
// load() asks this when a forecast did not load and there is no saved one. For the pin, the place before it comes back, with the pin where it is: the card then says how far away its weather is
function lost(){const b=back();if(!b)return false;store('pinat',null);miss=1;to(b);return true}
// while the weather at the pin is on its way there is nothing to rate. '' when the card can be drawn
function card(){if(T1)return '<div class="msg" role="status">Getting the weather at the pin…</div>';$('dw').style.minHeight='';return ''}
// what the card says when the weather on it is another place's
const whose=()=>{const d=far();return d?`This weather is for ${loc.name}, ${say(d)} from the pin. ${navigator.onLine?'The weather at the pin did not load':'You are offline, so the weather at the pin can’t load'}`:''};
addEventListener('online',()=>{if(far())wait(300);else draw()});addEventListener('offline',()=>draw());

// The cards above the map change their height while the new weather comes in. For a while after a tap the page is scrolled by as much, so the map stays under the finger. Safari does not do this by itself.
let until=0,top0=0,y0=0;const mapTop=()=>$('amap').getBoundingClientRect(),html=document.documentElement;
function hold(){const r=mapTop(),on=$('drone').classList.contains('on')&&r.height&&r.bottom>0&&r.top<innerHeight;until=on?Date.now()+SOON:0;top0=r.top;y0=scrollY;html.classList.toggle('pinhold',!!on)}
const held=()=>{if(until&&Date.now()<until&&$('drone').classList.contains('on'))return true;if(until){until=0;html.classList.remove('pinhold')}return false};
if(G.ResizeObserver){const o=new ResizeObserver(()=>{if(!held())return;const d=mapTop().top-top0;if(Math.abs(d)>=1){scrollBy(0,d);y0=scrollY}});['locBtn','dgr','off','pinbar','dw'].forEach(i=>{const e=document.getElementById(i);if(e)o.observe(e)})}
// only what the person scrolled counts here, not what the cards grew by
addEventListener('scroll',()=>{if(!held())return;top0-=scrollY-y0;y0=scrollY;const r=mapTop();if(r.bottom<0||r.top>innerHeight){until=0;html.classList.remove('pinhold')}},{passive:true});

// ---------- what is on screen ----------
const was={};const set=(id,h)=>{const e=$(id);if(!e||was[id]===h)return;was[id]=h;const f=document.activeElement,k=f&&e.contains(f)?f.dataset.do:'';e.innerHTML=h;e.hidden=!h;if(k)([...e.querySelectorAll('[data-do]')].find(x=>x.dataset.do==k)||$('main')).focus({preventScroll:true})};
const MARK='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11Z"/><circle cx="12" cy="10" r="2.300"/></svg>';
const part=(a,b,btn)=>`<span>${a?`<b>${esc(a)}</b>`:''}${b?`<small>${esc(b)}</small>`:''}</span>${btn}`,but=(d,t)=>`<button type="button" class="reset" data-do="${d}">${esc(t)}</button>`;
function draw(){if(!$('pinbar'))return;const b=back(),d=far(),g=gap(),here=short(loc),name=loc.s?loc.name:'Drone pin';
 if(noFx&&!W)$('dw').style.minHeight='';
 // the way back, on top of Today, Activities and Drone
 set('pinbar',b?`${MARK}<span>This is the weather at <b>${loc.s?esc(loc.name):'your drone pin'}</b>, ${say(dist(loc,b))} from ${esc(short(b))}.</span>${but('pinback','Back to '+b.name)}`:'');
 // the row under the airspace map
 if(pin){const sp=spotAt(pin.lat,pin.lng),[t,s]=T1?['Drone pin','Getting the weather here…']:d?[sp?sp.name:'Drone pin',`${say(d)} from ${here}. The weather above is for ${here}.`]:b?[name,'The whole app now shows the weather here.']:g<.1?[sp?sp.name:here,sp?sub(sp):'The weather above is for this place.']:[sp?sp.name:'Drone pin',`${say(g)} from ${here}, close enough for the same weather.`];
  set('pinrow',part(t,s,but('savespot pin',sp?'Rename':'Save this spot'))+(b&&!T1?but('pinback','Back to '+b.name):''))}
 // the place that Radar shows, in its open panel
 set('rxspot',part('',loc.s?sub(loc)[0].toUpperCase()+sub(loc).slice(1)+'.':b?`The weather at your drone pin, ${say(dist(loc,b))} from ${short(b)}.`:'Keep this place under your own name.',but('savespot here',loc.s?'Rename':'Save this spot'))+(b?but('pinback','Back to '+b.name):'')+(map?`<small class="hint">${matchMedia('(pointer:coarse)').matches?'Press and hold the map':'Right-click the map'} to save another spot.</small>`:''));
 // a spot that was named without a connection gets its town later
 if(loc.s&&!loc.near&&navigator.onLine&&!fill.has(fkey(loc))){const l=loc;fill.add(fkey(l));town(l.lat,l.lon).then(t=>{if(!t.length||loc!==l||l.near)return;l.near=t.join(', ');put(savedLocs().map(x=>x.s&&fkey(x)==fkey(l)?{...x,near:l.near}:x));names()})}}
const fill=new Set();
// a long press on the Radar map (a right click on a computer) names that spot
function onMap(m){if(G.WXAPP&&m.tapHold)m.tapHold.enable();m.on('contextmenu',e=>{const x=e.latlng.wrap();save(x.lat,x.lng,'map')});draw()}

// ---------- the place of a plan ----------
// The choices are the place on screen, the named spots, the saved towns and a search for another town. PS is the form's own list, in the order of the numbers in the menu
let PS=null,added=null,ask=0;
const opt=(l,i,on)=>`<option value="${i}"${on?' selected':''}>${esc(l.s&&l.near?l.name+', near '+l.near:l.name)}</option>`;
function options(ps,k){PS=ps;added=null;const o=(f)=>ps.map((l,i)=>[l,i]).filter(([l,i])=>i&&f(l)).map(([l,i])=>opt(l,i,fkey(l)==k)).join(''),grp=(n,h)=>h?`<optgroup label="${n}">${h}</optgroup>`:'';
 return opt(ps[0],0,fkey(ps[0])==k)+grp('Your spots',o(l=>l.s))+grp('Saved places',o(l=>!l.s))+'<option value="find">Another town…</option>'}
const finder='<div class="spf" id="spf" hidden><label>Search for a town<input type="search" id="spq" autocomplete="off" placeholder="For example, Denver"></label><div id="spr" aria-live="polite"></div></div>';
function find(s){const on=s.value=='find',b=$('spf');if(!b)return;b.hidden=!on;s.setCustomValidity(on?'Pick a town below, or another place.':'');if(on)$('spq').focus()}
let sT;function look(v){clearTimeout(sT);const n=++ask,box=$('spr');v=v.trim();if(v.length<2){box.innerHTML='';return}
 sT=setTimeout(async()=>{let r=null;try{const j=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&name='+encodeURIComponent(v)).then(r=>r.json());r=(Array.isArray(j.results)?j.results:[]).map(x=>x&&place({lat:x.latitude,lon:x.longitude,name:clean([x.name,x.admin1||x.country].filter(y=>typeof y=='string').join(', '))})).filter(Boolean)}catch(e){}
  if(n!=ask||!$('spr'))return;box.innerHTML=r&&r.length?'':`<p class="lead2">${!r?navigator.onLine?'The search did not load. Try again.':'Search needs a connection.':`No town matches “${esc(v)}”.`}</p>`;
  (r||[]).forEach(l=>{const e=document.createElement('button');e.type='button';e.className='r';e.textContent=l.name;e.onclick=()=>pick(l);box.appendChild(e)})},300)}
function pick(l){const s=$('shtB').querySelector('select[name=at]');if(!s||!PS)return;let i=PS.findIndex(x=>fkey(x)==fkey(l));if(i<0){i=PS.push(l)-1;added=l;s.querySelector('[value=find]').insertAdjacentHTML('beforebegin',opt(l,i))}s.value=String(i);find(s);s.focus()}
document.addEventListener('change',e=>{if(e.target.matches('form[data-form=plan] select[name=at]'))find(e.target)});
document.addEventListener('input',e=>{if(e.target.id=='spq')look(e.target.value)});
// Enter in the search box is not "Add plan"
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='spq'){e.preventDefault();$('spr').querySelector('.r')?.focus()}});
// a town picked for a plan joins the saved places, because warnings are only looked up for places on that list
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!='plan'||!added||!PS||PS[+f.elements.at.value]!==added)return;const a=savedLocs();if(!a.some(x=>fkey(x)==fkey(added)))put(fit([...a.slice(0,1),added,...a.slice(1)]))},true);

document.addEventListener('DOMContentLoaded',()=>{FORM.spot=form;
 Object.assign(DO,{delspot:()=>{const k=DR&&fkey(DR);if(!k)return;$('sht').close();if(sv.open){ASK=k;savedList()}else openSaved(k);$('svl').querySelector('.svq .btn')?.focus()},savespot:w=>w=='pin'&&pin?save(pin.lat,pin.lng,'pin'):save(loc.lat,loc.lon,'here'),pinwx:()=>wait(0),
  pinback:()=>{const b=back();if(!b)return;stop();store('pinat',null);b.f?followLoc(b):setLoc(b);if(map)RX.home();$('locBtn').focus({preventScroll:true})}})});
G.SPOTS={list:()=>savedLocs().filter(l=>l.s),save,from:back,forget,town:async(a,b)=>(await town(a,b)).join(', '),sub,line,row,fit,put,keep,room,full:k=>none().has(k),match,spotAt,moved,draw,card,whose,far,lost,map:onMap,options,finder};
})(window);
