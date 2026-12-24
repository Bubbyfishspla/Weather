// Two drive times of the person's own, such as "To work 7:40 am" and "Pickup 3:15 pm". Each has one line all day long: how cold it is then, what is on the road, and how to drive.
// The lines stand on Today, and as cards under Everyday on Activities. Once a drive is over, its line is about the next one. Kept on the device only ('drives'); the weather is the one of the place on screen.
// How the roads look comes from roads() in activities.js, the same as for its own drive card, warnings and lightning included.
(function(G){
'use strict';
const DAYS={all:['Every day',[0,1,2,3,4,5,6]],wk:['Weekdays',[1,2,3,4,5]],we:['Weekends',[0,6]]},pad=n=>String(n).padStart(2,'0'),okT=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s||'');
Object.setPrototypeOf(DAYS,null);
const list=()=>{const a=store('drives');return (Array.isArray(a)?a:[]).filter(x=>x&&okT(x.t)).slice(0,2).map((x,i)=>({n:String(x.n||'').replace(/\s+/g,' ').trim().slice(0,30)||['First drive','Second drive'][i],t:x.t,d:DAYS[x.d]?x.d:'all'}))};
const on=(x,d)=>DAYS[x.d][1].includes(new Date(d+'T12:00Z').getUTCDay()),min=x=>+x.t.slice(0,2)*60+ +x.t.slice(3),at=x=>tf('2000-01-01T'+x.t).replace(/\s/g,'\u00a0');
const add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*864e5).toISOString().slice(0,10);
// the clock at the place on screen, as [day, minutes]
const clock=()=>{const t=new Date(Date.now()+(W.utc_offset_seconds||0)*1e3).toISOString();return [t.slice(0,10),+t.slice(11,13)*60+ +t.slice(14,16)]};
const LATE=20; // minutes: someone who is a little late still sees this drive
// the day of the next drive, or null when it has no forecast
function next(x){const [d,m]=clock();for(let n=0;n<8;n++){const q=add(d,n);if(on(x,q)&&(n||min(x)+LATE>m))return q}return null}
// what one drive looks like on day d: {s, t: words, a: what to do}; null without a forecast for it
function look(x,d){const h=W.hourly,i=h.time.indexOf(d+'T00:00'),q=Math.floor(min(x)/60),late=min(x)%60>=30,k=i+Math.min(23,late?q+1:q);if(i<0||h.temperature_2m[i+q]==null||h.temperature_2m[k]==null)return null;
 const r=G.ACT.roads({w:W,aq:AQ,l:loc},d,late&&q<23?[q,q+1]:[q],{own:1,away:q>=11}),z=r.z,stop=z&&z[0]>1;
 return {s:stop?2:r.s,a:r.evac?'Do what officials say':stop?'Avoid driving':['Clear','Take care','Go slow'][r.s],t:deg(h.temperature_2m[k])+', '+(r.evac?'evacuation':stop?(r.s?low(r.w)+', ':'')+z[1]:low(r.w))}}
const low=t=>/^[A-Z][a-z]/.test(t)&&!/(Warning|Advisory|Watch|Statement)/.test(t)?t[0].toLowerCase()+t.slice(1):t;
const WORD=['Good','Fair','Poor'],name=(d,t)=>d==t?'':d==add(t,1)?'tomorrow':new Date(d+'T12:00Z').toLocaleDateString([], {weekday:'long',timeZone:'UTC'});
// the card on Today: one line for each drive
const inner=()=>{const [t]=clock();return list().map(x=>{const d=next(x),r=d&&look(x,d),day=d?name(d,t):'';return `<button type="button" data-do="drive edit"><i class="dot s${r?r.s:3}" ${r?`role="img" aria-label="${WORD[r.s]}"`:'aria-hidden="true"'}></i><span><b>${esc(x.n)} ${at(x)}</b>${day?` <small>${day}</small>`:''}<br>${r?esc(r.t)+(r.s?', '+low(r.a):''):'No forecast for it yet'}.</span></button>`}).join('')};
const card=()=>list().length?`<div class="p drv" id="drv" role="group" aria-label="Your drives">${inner()}</div>`:'';
// the cards on Activities for day d, in the shape of its everyday jobs; [] when no drive falls on that day
const jobs=d=>{const [t,m]=clock();return list().filter(x=>on(x,d)&&(d!=t||min(x)+LATE>m)).map(x=>{const r=look(x,d);return r?{k:'car',n:x.n+', '+at(x),s:r.s,a:r.a,w:r.t}:null}).filter(Boolean)};
function edit(){const L=list();sheet('Your drive times',`<p class="lead2">Each drive gets a line on Today with the weather and the road at that time. It uses the place open in the app. Your times stay on this device.</p><form class="pf" data-form="drives">${[0,1].map(i=>{const x=L[i]||{n:'',t:'',d:'wk'};return `<fieldset><legend>${i?'Second drive':'First drive'}</legend>
  <label>Name<input name="n${i}" maxlength="30" value="${esc(L[i]?x.n:'')}" placeholder="${i?'For example, pickup':'For example, to work'}" autocomplete="off"></label><div class="two2"><label>Time<input type="time" name="t${i}" value="${x.t}"></label><label>Days<select name="d${i}">${Object.keys(DAYS).map(k=>`<option value="${k}"${x.d==k?' selected':''}>${DAYS[k][0]}</option>`).join('')}</select></label></div></fieldset>`}).join('')}
  <div class="pa"><button class="btn">Save</button>${L.length?'<button type="button" class="lk2" data-do="drive clear">Remove both</button>':''}</div></form>`,'','Cancel')}
const save=a=>{store('drives',a);$('sht').close();if(W)renderToday();G.ACT.render()};
document.addEventListener('DOMContentLoaded',()=>{FORM.drives=f=>{const v=n=>f.elements[n].value;save([0,1].filter(i=>okT(v('t'+i))).map(i=>({n:v('n'+i).trim().slice(0,30),t:v('t'+i),d:v('d'+i)})))};
DO.drive=x=>{if(x=='edit')edit();if(x=='clear')save([])};});
// the line is looked at again each minute, so it moves on when a drive is over
const tick=()=>{const e=$('drv');if(!e||document.hidden||typeof W=='undefined'||!W)return;const h=inner();if(e.was!==h&&!e.contains(document.activeElement))e.innerHTML=e.was=h};setInterval(tick,6e4);document.addEventListener('visibilitychange',tick);
G.DRV={list,next,look,card,jobs,edit};
})(window);
