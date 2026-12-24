// The flight record: what the app showed for one flight, kept on this device, to save as a PDF or send.
// It is a copy of the moment the button was pressed: the time, the spot, the rating and its reasons, the weather, the airport's reading, the airspace, the flight bans and the ticks of the checklist. The person adds the rest.
// Nothing in it is sent anywhere until the person sends it. It says what was not checked, in the same words as the card.
(()=>{
const KEEP=60,LEN=600,cut=(s,n=LEN)=>String(s??'').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ').trim().slice(0,n),one=s=>cut(s,2500).replace(/\s+/g,' ');
const list=()=>{const a=store('recs');return Array.isArray(a)?a.filter(x=>x&&typeof x=='object'&&typeof x.id=='string'&&Number.isFinite(x.t)&&Array.isArray(x.auto)):[]};
const zone=W=>{try{return new Date().toLocaleTimeString([],{timeZone:W.timezone,timeZoneName:'short'}).split(' ').pop()}catch(e){return ''}};
const when=(t,z,o)=>{try{return new Date(t).toLocaleString([],{timeZone:z,...o,...(o.hour?H():{})})}catch(e){return new Date(t).toLocaleString()}};
const full=(t,z)=>when(t,z,{weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}),short=(t,z)=>when(t,z,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
// ---------- what goes in by itself ----------
function snap(){const c=W.current,h=W.hourly,i=I,z=W.timezone,card=document.querySelector('#dw .status'),txt=s=>one(card?.querySelector(s)?.textContent),o=OBS&&obsFor==fkey(loc)?OBS:null,f=(v,g)=>v==null?'not in the forecast':g(v);
 const st=TFR.state(),tf=TFR.rate(pin||{lat:loc.lat,lng:loc.lon}),ar=airRate(pin||{lat:loc.lat,lng:loc.lon}),al=DGR.of(loc),lt=boltAt(pin||{lat:loc.lat,lng:loc.lon}),tk=chkI(),on=tk.filter(x=>x.checked);
 const R=[];const add=(k,v)=>{v=one(v);if(v)R.push([k,v])},sec=n=>R.push([n]);
 sec('Rating in the app');add('Rating',card?txt('b'):'Not rated');add('Why',txt('.apr')+(txt('.apr')?' ':'')+one(card?.querySelector(':scope>span:not(.apr)')?.textContent));add('Limits used','For '+droneName());
 sec('Weather');add('Source',`${BK.on()?'Backup forecast from the National Weather Service':'Open-Meteo forecast'} for ${loc.name}, ${agoT(SAVED?SAVED.t:(BK.saved(loc)||{}).t||Date.now())}. Not measured at the site.`);
 add('Wind',`${f(c.wind_speed_10m,spdU)}${c.wind_direction_10m==null?'':` from ${dir(c.wind_direction_10m)} (${r0(c.wind_direction_10m)}°)`}, gusts ${f(c.wind_gusts_10m,spdU)}`);add('Wind higher up',`${f(h.wind_speed_80m[i],spdU)} at 260 ft, ${f(h.wind_speed_120m[i],spdU)} at 400 ft`);
 add('Sky',`${WC(c.weather_code,c.is_day)[1]}, ${c.cloud_cover==null?'cloud not in the forecast':c.cloud_cover+'% cloud'}`);add('Temperature',`${deg(c.temperature_2m)}, dew point ${f(c.dew_point_2m,deg)}`);add('Chance of rain this hour',f(h.precipitation_probability[i],v=>v+'%'));
 add('Sun',`Sunrise ${tf2(W.daily.sunrise[T])}, sunset ${tf2(W.daily.sunset[T])}`);
 add('Nearest airport',o?`${o.s.n} (${o.s.id}), ${o.s.d} mi ${dir(o.s.b)}, measured ${short(o.t,z)}: ${o.vis==null?'no visibility':'visibility '+o.vis.toFixed(1)+' mi'}, ${o.hid?'cloud of unknown height':o.base==null?'no cloud reading':o.base>=1e6?'no ceiling':'ceiling '+(r0(o.base/100)*100).toLocaleString('en-US')+' ft'}`:'No reading');
 sec('Airspace and warnings');add('Airspace',!TFR.look(pin||{lat:loc.lat,lng:loc.lon}).us?'Not checked outside the US':AIRS.st=='wait'?'Was still being checked':[ar.need,ar.why].filter(Boolean).join('. ')||(AIRS.st=='ok'?'No controlled or restricted airspace found at the ground':'Could not be checked'));
 add('Flight bans (TFRs)',st=='wait'?'Were still being checked':(tf.why||'None at the pin')+(st=='ok'?`. FAA list read ${short(TFR.at()||Date.now(),z)}`:'. The FAA list was not complete or not up to date'));
 add('Weather warnings',al.st=='out'?'Not available here':al.list.length?al.list.map(a=>a.event).join(', '):al.st=='ok'?'None in effect':'Could not be checked');add('Lightning',lt.why||(lt.off?'Could not be checked':'None within 30 miles in the last 30 minutes'));
 sec('Preflight checklist');add('Ticked',`${on.length} of ${tk.length}`);if(on.length&&on.length<tk.length)add('Not ticked',tk.filter(x=>!x.checked).map(x=>one(x.parentElement.textContent)).join('; '));
 return R}
const tf2=t=>t?tf(t):'not in the forecast';
const FIELDS=[['job','Job or client'],['pilot','Pilot'],['crew','Crew or visual observer'],['auth','FAA approval number'],['craft','Aircraft and batteries'],['off','Takeoff',1],['on','Landing',1],['notes','Notes',2]];
// ---------- the sheets ----------
let NEW=null;
function start(){if(!W||!pin)return sheet('Flight record',`<p class="lead2">A record needs the forecast and the pin on the map. ${noFx?'The forecast did not load.':'They are still loading.'} Try again in a moment.</p>`);
 const last=list()[0]||{},at={lat:+pin.lat.toFixed(5),lon:+pin.lng.toFixed(5)},sp=SPOTS.spotAt(pin.lat,pin.lng);
 NEW={id:'r'+Date.now().toString(36),t:Date.now(),z:W.timezone,zs:zone(W),at,spot:one(sp?sp.name:loc.name),auto:snap(),u:{pilot:last.u&&last.u.pilot||'',crew:last.u&&last.u.crew||'',craft:droneName().replace(/^a (small|mid-size|large) drone$/,'')}};edit(NEW,1)}
function edit(r,fresh){NEW=r;sheet(fresh?'New flight record':'Edit record',`<p class="lead2">${fresh?'The time, the spot, the weather, the airspace and your checklist are filled in as they are now. Add what you want to keep with them.':esc(full(r.t,r.z))}</p>
 <form class="pf recf" data-form="rec">${FIELDS.map(([k,n,ty])=>`<label>${n}${ty==2?`<textarea name="${k}" rows="3" maxlength="${LEN}">${esc(r.u[k]||'')}</textarea>`:`<input name="${k}" ${ty?'type="time"':'maxlength="120" autocomplete="off"'} value="${esc(r.u[k]||'')}">`}</label>`).join('')}<p class="lead2" id="recE" role="status"></p><div class="pa"><button class="btn">Save record</button></div></form>`,'','Cancel')}
function save(f){const r=NEW;if(!r)return;const u={};FIELDS.forEach(([k,,ty])=>{const v=cut(f.elements[k].value,ty==2?LEN:120);if(v)u[k]=v});r.u=u;const all=[r,...list().filter(x=>x.id!=r.id)].sort((a,b)=>b.t-a.t);
 if(all.length>KEEP){$('recE').textContent=`${KEEP} records are all that fit here. Send or save the oldest, then remove it.`;return}
 if(store('recs',all)===null){$('recE').textContent='This device has no room left. Remove a saved place or an old record first.';return}
 NEW=null;draw();view(r.id,1)}
const rows=r=>[['Flight'],['Time',full(r.t,r.z)+(r.zs?' '+r.zs:'')],['Spot',`${r.spot}, ${r.at.lat.toFixed(5)}, ${r.at.lon.toFixed(5)}`],...FIELDS.map(([k,n,ty])=>r.u[k]?[n,ty==1?tf('2000-01-01T'+r.u[k]):r.u[k]]:0).filter(Boolean),...r.auto];
let gone='';
function view(id,done){const r=list().find(x=>x.id==id);if(!r)return;const R=rows(r),share=canSend();gone='';
 sheet('Flight record',`${done?'<p class="lead2" role="status">Saved on this device.</p>':''}<div class="pa recb"><button type="button" class="btn" data-do="rec send ${esc(r.id)}" data-k="s">${share?'Send or save PDF':'Save PDF'}</button><button type="button" class="reset" data-do="rec copy ${esc(r.id)}" data-k="c">Copy as text</button></div><p class="lead2" id="recS" role="status"></p>
 ${R.map(([k,v])=>v===undefined?`<h3>${esc(k)}</h3>`:`<div class="recr"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}
 <p class="mut fine">${esc(FOOT)}</p><div class="pa recb"><button type="button" class="reset" data-do="rec edit ${esc(r.id)}">Edit what you added</button><button type="button" class="reset" data-do="rec del ${esc(r.id)}" data-k="d">Remove</button></div>`,'rec')}
const FOOT='Made with Weather DX. The weather comes from a forecast and the nearest airport, not from the site, and the airspace from public FAA data. This is a personal note, not an authorization or an official log.';
const text=r=>['Flight record',...rows(r).map(([k,v])=>v===undefined?'\n'+k.toUpperCase():k+': '+v),'',FOOT].join('\n').trim();
const fname=r=>'flight-'+new Date(r.t).toISOString().slice(0,10)+'-'+(r.spot.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'record')+'.pdf';
// ---------- a small PDF ----------
// Letter pages in Helvetica, which every reader has. Letters that font lacks become a question mark
const WIN={'€':128,'‚':130,'„':132,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'™':153,'−':45,'″':34,'′':39,'≤':60,'≥':62};
const bytes=s=>[...s].map(c=>{const n=WIN[c]??c.codePointAt(0);return n<32?32:n<256?n:63});
const WD='278278355556556889667191333333389584278333278278556556556556556556556556556556278278584584584556015667667722722667611778722278500667556833722778667778722667611722667944667667611278278278469556333556556500556556278556556222222500222833556556556556333500278556500722500500500334260334584'; // the width of each letter from space to ~, in thousandths
const wide=(s,z)=>bytes(s).reduce((w,n)=>w+(n>31&&n<127?+WD.substr((n-32)*3,3)||1015:556),0)/1000*z;
function pdf(r){const L=54,R0=558,TOP=738,BOT=60,P=[[]];let y=TOP;const put=(s,x,z,b,g)=>P[P.length-1].push(`BT /F${b?2:1} ${z} Tf ${g||0} g ${x} ${y.toFixed(1)} Td <${bytes(s).map(n=>n.toString(16).padStart(2,'0')).join('')}> Tj ET`);
 const room=h=>{if(y-h<BOT){P.push([]);y=TOP}},wrap=(s,z,w)=>s.split('\n').flatMap(l=>{const o=[''];for(let q of l.split(/\s+/)){while(wide(q,z)>w){let n=q.length;while(n>1&&wide(q.slice(0,n),z)>w)n--;if(o[o.length-1])o.push('');o[o.length-1]=q.slice(0,n);q=q.slice(n);o.push('')}const t=(o[o.length-1]+' '+q).trim();if(wide(t,z)>w)o.push(q);else o[o.length-1]=t}return o});
 put('Flight record',L,22,1);y-=30;
 for(const [k,v] of rows(r)){if(v===undefined){room(64);y-=10;put(k,L,12.5,1);y-=6;P[P.length-1].push(`.8 G .6 w ${L} ${y.toFixed(1)} m ${R0} ${y.toFixed(1)} l S`);y-=15;continue}
  const a=wrap(k,10,118),b=wrap(v,10,R0-L-130),n=Math.max(a.length,b.length);for(let j=0;j<n;j++){room(14);if(a[j])put(a[j],L,10,0,.35);if(b[j])put(b[j],L+130,10);y-=13.5}y-=2.5}
 y-=10;for(const l of wrap(FOOT,8.5,R0-L)){room(12);put(l,L,8.5,0,.35);y-=11.5}
 const O=[],n=P.length,kids=P.map((_,k)=>`${5+k*2} 0 R`).join(' ');O.push('<</Type/Catalog/Pages 2 0 R>>',`<</Type/Pages/Count ${n}/Kids[${kids}]>>`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>','<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
 P.forEach((p,k)=>{const s=[...p,`BT /F1 8.500 Tf .35 g ${R0-50} 36 Td (Page ${k+1} of ${n}) Tj ET`].join('\n');O.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6+k*2} 0 R>>`,`<</Length ${s.length}>>\nstream\n${s}\nendstream`)});
 let out='%PDF-1.4\n';const X=O.map((o,k)=>{const a=out.length;out+=`${k+1} 0 obj\n${o}\nendobj\n`;return a}),at=out.length;out+=`xref\n0 ${O.length+1}\n0000000000 65535 f \n${X.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${O.length+1}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`;return out}
// ---------- sending ----------
const native=()=>WXAPP&&window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.share||null,file=r=>new File([Uint8Array.from(pdf(r),c=>c.charCodeAt(0))],fname(r),{type:'application/pdf'});
const canSend=()=>{if(native())return true;try{return matchMedia('(pointer:coarse)').matches&&!!navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.pdf',{type:'application/pdf'})]})}catch(e){return false}};
const tell=t=>{const e=$('recS');if(e)e.textContent=t};
async function send(id){const r=list().find(x=>x.id==id);if(!r)return;
 if(native()){try{const a=await native().postMessage({name:fname(r),data:btoa(pdf(r))});tell(a&&a.ok?'':'The PDF could not be opened. Copy it as text instead.')}catch(e){tell('The PDF could not be opened. Copy it as text instead.')}return}
 const f=file(r);if(canSend()){try{await navigator.share({files:[f],title:'Flight record'});return}catch(e){if(e&&e.name=='AbortError')return}}
 const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);tell('Saved as '+f.name+'.')}
async function copy(id){const r=list().find(x=>x.id==id);if(!r)return;try{await navigator.clipboard.writeText(text(r));tell('Copied.')}catch(e){const t=document.createElement('textarea');t.value=text(r);$('shtB').append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}t.remove();tell(ok?'Copied.':'It could not be copied here.')}}
function del(id){if(gone!=id){const b=$('shtB').querySelector('[data-k=d]');gone=id;b.textContent='Remove it for good?';b.classList.add('sure');return}store('recs',list().filter(x=>x.id!=id));gone='';$('sht').close();draw();$('recNew').focus({preventScroll:true})}
// ---------- the card on the Drone tab ----------
function draw(){const e=$('recL');if(!e)return;const a=list();e.innerHTML=a.length?`<div class="list" role="list">${a.slice(0,open?KEEP:3).map(r=>`<div role="listitem"><button type="button" class="recq" data-do="rec view ${esc(r.id)}"><span><b>${esc(r.u.job||r.spot)}</b><small>${esc(short(r.t,r.z))}${r.u.job?', '+esc(r.spot):''}</small></span><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></button></div>`).join('')}</div>${a.length>3&&!open?`<button type="button" class="lk2" data-do="rec all">All ${a.length} records</button>`:''}`:''}
let open=0;
document.addEventListener('DOMContentLoaded',()=>{FORM.rec=save;DO.rec=(k,id)=>{k=='new'?start():k=='view'?view(id):k=='edit'?(r=>r&&edit(structuredClone(r)))(list().find(x=>x.id==id)):k=='send'?send(id):k=='copy'?copy(id):k=='del'?del(id):k=='all'&&(open=1,draw())};draw()});
window.REC={draw,pdf,text,list,rows};
})();
