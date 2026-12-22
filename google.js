// Google Calendar for the planner on the Activities tab, read only. The person signs in on Google's own page and this device then reads the events
// straight from Google. Weather DX has no server, so nobody else sees them, and no Google code runs in the page.
// Website: Google gives a page without a server a pass that lasts one hour. It is kept for this tab only, and a tap gets a new one.
// iPhone app: signing in opens the system's own sign-in sheet, and the lasting sign-in stays in the iPhone's Keychain (GoogleSignIn.swift). The page only gets the one hour pass.
(function(G){
'use strict';
// The app's public names at Google, from the Weather DX project in Google Cloud. They are not secrets: every page that uses one shows it.
// An empty name would hide Google Calendar.
const ID={web:'570028100210-gmqoo51stiraijpps2gunmtp4mtbj6ir.apps.googleusercontent.com',app:'570028100210-nda36nam878fcmbkihc6s049jn839eqe.apps.googleusercontent.com'};
// the two smallest permissions that can do this: see events, and see which calendars there are
const P='https://www.googleapis.com/auth/calendar.',EV=P+'events.readonly',LS=P+'calendarlist.readonly',API='https://www.googleapis.com/calendar/v3/';
const DAYS=180,MAXCAL=12,MAXPG=4,MAXOUT=400,DAY=864e5;
const bridge=()=>G.webkit&&G.webkit.messageHandlers&&G.webkit.messageHandlers.google,APP=!!G.WXAPP;
const on=()=>!!(APP?ID.app&&bridge():ID.web&&G.isSecureContext&&/^http/.test(location.protocol));
const fail=why=>Object.assign(new Error(why),{why});

// ---------- the pass ----------
let T=null; // {a: the pass, x: when it ends, s: what the person allowed}
const okT=t=>t&&typeof t.a=='string'&&t.x-Date.now()>6e4?t:null;
const tab=v=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem('gcal')||'null');v?sessionStorage.setItem('gcal',JSON.stringify(v)):sessionStorage.removeItem('gcal')}catch(e){}return null};
const live=()=>okT(T)||(APP?null:T=okT(tab()));
const native=async(o)=>{try{return await bridge().postMessage(o)||{}}catch(e){return {why:'google'}}};
const take=r=>{T={a:String(r.token),x:Date.now()+Math.min(3600,+r.secs||0)*1e3,s:String(r.scope||'').split(' ')};if(!T.s.includes(EV)){return false}return true};
async function pass(fresh){if(fresh)T=null;const t=live();if(t)return t;if(!APP)throw fail('signin');
 const r=await native({do:'token',fresh:!!fresh});if(!r.ok)throw fail(r.why||'google');if(!take(r))throw fail('box');return T}

// ---------- signing in ----------
// the site's own address without a page name, so it matches the ones listed at Google
const home=()=>new URL('./',location.href).href.split(/[?#]/)[0];
const rnd=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
// who: the address used last time, so an update goes straight there and back. quiet: come back without opening the calendar sheet.
async function signIn(who,quiet){
 if(APP){const r=await native({do:'in',id:ID.app,scope:EV+' '+LS,hint:who||''});if(!r.ok)throw fail(r.why||'google');if(!take(r)){await out();throw fail('box')}return true}
 if(navigator.onLine===false)throw fail('net');
 const s='wx.'+rnd();try{localStorage.setItem('gcal-go',JSON.stringify({s,t:Date.now(),q:quiet?1:0}))}catch(e){throw fail('room')}
 location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:ID.web,redirect_uri:home(),response_type:'token',scope:EV+' '+LS,state:s,...(who?{login_hint:who}:{prompt:'select_account'})}));
 return new Promise(()=>{})} // the page is on its way to Google
// Google's answer, which boot.js took out of the address: null if there is none. It only counts if this device asked for it in the last 15 minutes.
function back(){const h=G.GBACK;G.GBACK=null;if(!h)return null;let go=null;try{go=JSON.parse(localStorage.getItem('gcal-go')||'null');localStorage.removeItem('gcal-go')}catch(e){}
 const q=new URLSearchParams(h);if(!on()||!go||typeof go.s!='string'||go.s!==q.get('state')||!(Date.now()-go.t<9e5))return {why:'stray'};
 if(q.get('error')||!q.get('access_token'))return {why:q.get('error')=='access_denied'?'no':'google'};
 if(!take({token:q.get('access_token'),secs:q.get('expires_in'),scope:q.get('scope')})){out();return {why:'box'}}
 tab(T);return {ok:1,quiet:!!go.q}}
// Ends the access and forgets the pass. True when Google has confirmed that Weather DX no longer has any.
async function out(){const t=T||(APP?null:tab());T=null;tab(null);
 if(APP){const r=await native({do:'out'});return !!r.revoked}
 if(!okT(t))return false;
 try{return (await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:t.a}),credentials:'omit',referrerPolicy:'no-referrer'})).ok}catch(e){return false}}

// ---------- reading ----------
async function get(path,q){let again=APP;
 for(;;){const t=await pass(),c=new AbortController(),timer=setTimeout(()=>c.abort(),2e4);let r,j;
  try{r=await fetch(API+path+'?'+new URLSearchParams(q),{headers:{Authorization:'Bearer '+t.a},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:c.signal});j=await r.json().catch(()=>null)}catch(e){throw fail('net')}finally{clearTimeout(timer)}
  if(r.ok&&j)return j;
  if(r.status==401){if(again){again=false;if(T===t)await pass(true);continue}T=null;tab(null);throw fail('signin')}
  const why=j&&j.error&&JSON.stringify(j.error)||'';
  throw fail(/accessNotConfigured|SERVICE_DISABLED/.test(why)?'off':/insufficient|SCOPE/i.test(why)?'box':r.status==404||r.status==403&&!/rate|quota/i.test(why)?'gone':'busy')}}
const clean=(s,n)=>G.ICS.clean(s,n);
// one event as {id, t: title, loc, all, s, e}, the same shape as in calendar.js, or null for one that isn't a plan
function event(x){if(!x||x.status=='cancelled'||!x.start||!x.end)return null;
 if((Array.isArray(x.attendees)?x.attendees:[]).some(a=>a&&a.self&&a.responseStatus=='declined'))return null;
 const o={id:'g'+String(x.id||'').slice(0,200),t:clean(x.summary,120)||'Busy',loc:clean(x.location,200)},okD=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d));
 if(x.start.date){if(!okD(x.start.date)||!okD(x.end.date))return null;const e=new Date(Date.parse(x.end.date)-DAY).toISOString().slice(0,10);return {...o,all:1,s:x.start.date,e:e<x.start.date?x.start.date:e}} // Google's last day is the day after
 const s=Date.parse(x.start.dateTime),e=Date.parse(x.end.dateTime);return isFinite(s)&&isFinite(e)?{...o,all:0,s,e:Math.max(s,e)}:null}
async function events(id,from,to){const a=[];let page='';
 for(let n=0;n<MAXPG;n++){const j=await get('calendars/'+encodeURIComponent(id)+'/events',[['singleEvents','true'],['orderBy','startTime'],['maxResults','250'],['maxAttendees','1'],['eventTypes','default'],['eventTypes','fromGmail'],['timeMin',new Date(from).toISOString()],['timeMax',new Date(to).toISOString()],['fields','nextPageToken,items(id,iCalUID,status,summary,location,start,end,attendees(self,responseStatus))'],...(page?[['pageToken',page]]:[])]);
  if(Array.isArray(j.items))a.push(...j.items);page=j.nextPageToken;if(!page||a.length>=MAXOUT*2)break}
 return a}
// Everything on the calendars that are ticked in Google Calendar, for the next 6 months. Public holidays, birthdays and calendars that only show busy times are left out.
async function read(){const t=await pass(),d=new Date();d.setHours(0,0,0,0);const from=+d,to=from+DAYS*DAY;
 let cals=[{id:'primary',primary:true}],who='';
 if(t.s.includes(LS)){const j=await get('users/me/calendarList',[['minAccessRole','reader'],['maxResults','250'],['fields','items(id,summary,summaryOverride,primary,selected)']]);
  const l=(Array.isArray(j.items)?j.items:[]).filter(c=>c&&typeof c.id=='string'&&(c.primary||c.selected)&&!/#(holiday|contacts|weather|weeknum)@group\.v\.calendar\.google\.com$/.test(c.id)).sort((a,b)=>!!b.primary-!!a.primary).slice(0,MAXCAL);
  if(l.length)cals=l;const p=l.find(c=>c.primary);if(p&&p.id.includes('@'))who=p.id.slice(0,254)}
 const all=await Promise.all(cals.map(c=>events(c.id,from,to).catch(e=>{if(e.why=='gone'&&!c.primary){c.gone=1;return []}throw e})));
 // an invite can sit on two of someone's calendars: it shows once
 const seen=new Set(),ev=[],key=x=>x.all?Date.parse(x.s+'T00:00'):x.s;
 all.flat().forEach(x=>{const o=event(x);if(!o)return;const k=(x.iCalUID||x.id)+'|'+o.s;if(seen.has(k))return;seen.add(k);ev.push(o)});
 return {who,cals:cals.filter(c=>!c.primary&&!c.gone).map(c=>clean(c.summaryOverride||c.summary,60)).filter(Boolean),only:!t.s.includes(LS),ev:ev.sort((a,b)=>key(a)-key(b)).slice(0,MAXOUT)}}

G.GCAL={on,app:APP,live:()=>APP||!!live(),signIn,back,out,read,event};
})(typeof window!='undefined'?window:globalThis);
