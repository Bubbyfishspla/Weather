// Which place an event's forecast is for. Weather is much the same across a town, so only the part of a location that names the town, or
// the ZIP code of a US address, is looked up: a street and the event's name never leave the device. The lookup is Open-Meteo's own town search, the one the place search uses.
// Each answer is kept on the device ('plc'), so nothing is asked twice. A location with no town and region in it, such as a room or a meeting link, is not looked up at all.
(function(G){
'use strict';
const US='AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming';
const CA='AB Alberta,BC British Columbia,MB Manitoba,NB New Brunswick,NL Newfoundland and Labrador,NS Nova Scotia,NT Northwest Territories,NU Nunavut,ON Ontario,PE Prince Edward Island,QC Quebec,SK Saskatchewan,YT Yukon';
const REG=new Map(),low=s=>String(s).toLowerCase();
[[CA,'CA'],[US,'US']].forEach(([l,cc])=>l.split(',').forEach(x=>{const v={cc,st:x.slice(3)};REG.set(x.slice(0,2),v);REG.set(low(x.slice(3)),v)}));
// names as people write them: "St. Louis" and "Saint Louis", with or without accents
const norm=s=>low(String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'')).replace(/[.'’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^st /,'saint ').replace(/^ft /,'fort ').replace(/^mt /,'mount ');
let LAND=null;
function country(s){if(!LAND){LAND=new Map();for(const lang of new Set(['en',(navigator.language||'en')]))try{const D=new Intl.DisplayNames([lang],{type:'region',fallback:'none'});for(let a=65;a<91;a++)for(let b=65;b<91;b++){const c=String.fromCharCode(a,b);let n;if(/^(AN|BU|CS|CT|DD|DY|EU|EZ|FQ|FX|HV|JT|MI|NH|NQ|NT|PC|PU|PZ|QO|RH|SU|TP|UK|UN|VD|WK|XA|XB|YD|YU|ZR|ZZ)$/.test(c))continue;/* no longer countries, but some browsers still name them after today's */try{n=D.of(c)}catch(e){}if(n&&!LAND.has(norm(n)))LAND.set(norm(n),c)}}catch(e){}
  Object.entries({usa:'US',us:'US','united states of america':'US',uk:'GB','great britain':'GB',england:'GB',scotland:'GB',wales:'GB','northern ireland':'GB',uae:'AE',holland:'NL','the netherlands':'NL','czech republic':'CZ',turkey:'TR','south korea':'KR',vietnam:'VN',russia:'RU',taiwan:'TW'}).forEach(([k,v])=>LAND.set(k,v))}
 return LAND.get(norm(String(s).replace(/\./g,'')))||''}
// a part of an address without its postal code or state letters: "10115 Berlin", "London SW1A 2AA", "Sydney NSW 2000"
const bare=s=>s.split(' ').filter(w=>!/\d/.test(w)).join(' ').replace(/( [A-Z]{2,3})+$/,'').trim();
const digit=/\d/;

// The town, region and ZIP code in an address as {cc, st, zip, towns}, or null when it doesn't name them
const MEMO=new Map();
function parse(raw){raw=String(raw||'').slice(0,300);if(MEMO.has(raw))return MEMO.get(raw);const r=work(raw);if(MEMO.size>600)MEMO.clear();MEMO.set(raw,r);return r}
function work(raw){
 const p=raw.replace(/\b(https?:\/\/|www\.)\S+|\S+@\S+/gi,' ').replace(/[\r\n;|·•]+/g,',').replace(/\s+/g,' ').split(',').map(x=>x.trim().replace(/^[()\-–—\s]+|[()\s]+$/g,'')).filter(Boolean);if(!p.length)return null;
 let last=p[p.length-1],cc='',m;
 // the country at the end: its own part, or straight after a ZIP code
 if((m=/^(.*\b\d{5}(?:-\d{4})?) (?:United States(?: of America)?|U\.?S\.?A?\.?)$/i.exec(last))){cc='US';p[p.length-1]=m[1]}
 else if(p.length>1&&(last=='CA'?REG.get(p[p.length-2].slice(0,2))?.cc=='CA':!REG.has(/^[A-Z]{2}$/.test(last)?last:low(last))||REG.get(last)===undefined&&p.length>2&&REG.has(p[p.length-2].split(' ')[0]))){const c=last=='CA'?'CA':country(last);if(c){cc=c;p.pop()}}
 last=p[p.length-1];const before=p.length>1?p[p.length-2]:'',plain=t=>t&&!digit.test(t)?[t]:[];
 if(!cc||cc=='US'){
  // "Springfield, IL 62701", "Springfield IL 62701", "Springfield, Illinois"
  if((m=/^(?:(.*?) )?([A-Z]{2})(?: (\d{5})(?:-\d{4})?)?$/.exec(last))&&REG.get(m[2])?.cc=='US'){const towns=plain(m[1]||before);return m[3]||towns.length?{cc:'US',st:REG.get(m[2]).st,ab:m[2],zip:m[3]||'',towns}:null}
  if((m=/^(.*?)(?: (\d{5})(?:-\d{4})?)?$/.exec(last))&&REG.get(low(m[1]))?.cc=='US'&&before)return plain(before).length||m[2]?{cc:'US',st:REG.get(low(m[1])).st,zip:m[2]||'',towns:plain(before)}:null;
  if(cc=='US'&&(m=/\b(\d{5})(?:-\d{4})?$/.exec(last)))return {cc,st:'',zip:m[1],towns:[]}}
 if(!cc||cc=='CA'){if((m=/^(?:(.*?) )?([A-Z]{2})(?: [A-Z]\d[A-Z] ?\d[A-Z]\d)?$/.exec(last))&&REG.get(m[2])?.cc=='CA'){const towns=plain(m[1]||before);return towns.length?{cc:'CA',st:REG.get(m[2]).st,ab:m[2],zip:'',towns}:null}
  if(REG.get(low(last))?.cc=='CA'&&plain(before).length)return {cc:'CA',st:REG.get(low(last)).st,zip:'',towns:[before]}}
 if(!cc)return null;
 // elsewhere the town is in the last part, or the one before it when that part is only a postal code; the first of several parts is a venue or a street, so it is never sent
 for(let i=p.length-1;i>=0&&i>=p.length-2;i--){const t=i==0&&p.length>1?'':bare(p[i]);if(t)return {cc,st:'',zip:'',towns:[t]}}
 return null}

// ---------- the answers kept on the device ----------
const KEEP=200,MISS=30*864e5;let C=null,down=0,line=Promise.resolve();const busy=new Map();
const all=()=>{if(!C){C={};const s=store('plc');if(s&&typeof s=='object')Object.entries(s).slice(-KEEP).forEach(([k,v])=>{if(Array.isArray(v)&&isFinite(v[0])&&(v.length==1||Math.abs(v[1])<=90&&Math.abs(v[2])<=180&&typeof v[3]=='string'))C[k.slice(0,120)]=v.length==1?[+v[0]]:[+v[0],+v[1],+v[2],v[3].slice(0,80)]})}return C};
const key=q=>q.zip?q.cc+' '+q.zip:q.cc+' '+low(q.st)+' '+low(q.towns.join('/')).slice(0,90);
// a town that is already open or saved needs no lookup
function own(q,raw){for(const l of [loc,...savedLocs()]){if(!l||!l.name)continue;const [t,r]=(l.s?[l.name,(l.near||'').split(',')[1]||'']:l.name.split(',')).map(norm);
  // a spot that the person named counts when a part of the location is that name, numbers and all, and the location names no other state
  if(l.s){if(t.length>3&&String(raw).split(/[,\n]/).some(x=>norm(x)==t)&&(!q||!q.st||!r||r==norm(q.st)))return l;continue}
  if(q){if(q.st&&r==norm(q.st)&&q.towns.some(x=>norm(x)==t))return l}
  else if(t.length>3&&String(raw).split(/[,\n]/).some(x=>!digit.test(x)&&norm(x)==t))return l}
 return null}
// {lat, lon, name} for a location, null when it has none that can be found, or undefined when it has not been looked up yet
function get(raw){if(!raw)return null;const q=parse(raw),o=own(q,raw);if(o)return {lat:o.lat,lon:o.lon,name:o.name};if(!q)return null;
 const v=all()[key(q)];if(v&&(v.length>1||Date.now()-v[0]<MISS))return v.length>1?{lat:v[1],lon:v[2],name:v[3]}:null;
 return !navigator.onLine||Date.now()-down<3e5?null:undefined}
async function search(name,cc){const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name,count:10,language:'en',format:'json',countryCode:cc}),{credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin',...(AbortSignal.timeout?{signal:AbortSignal.timeout(1e4)}:{})});
 if(!r.ok)throw 0;const j=await r.json();
 return (Array.isArray(j.results)?j.results:[]).filter(x=>x&&typeof x.name=='string'&&/^(PPL|ADM)/.test(x.feature_code||'PPL')&&Math.abs(x.latitude)<=90&&Math.abs(x.longitude)<=180&&(!x.country_code||x.country_code==cc))}
async function find(q){const is=(x,t)=>norm(x.name)==norm(t),st=x=>!q.st||!x.admin1||norm(x.admin1)==norm(q.st);
 // a ZIP code names one spot, so it goes first
 if(q.zip){const a=(await search(q.zip,q.cc)).filter(st),r=a.find(x=>q.towns.some(t=>is(x,t)))||a[0];if(r)return r}
 for(const t of q.towns){const full=norm(t).replace(/^(saint|fort|mount) /,(_,w)=>w[0].toUpperCase()+w.slice(1)+' '),names=/^(st|ft|mt)\.? /i.test(t)?[t.replace(/^\S+ /,full.split(' ')[0]+' '),t]:[t];
  for(const n of names){const r=(await search(n+(q.st?', '+(q.ab||q.st):''),q.cc)).filter(st).find(x=>is(x,t));if(r)return r}}
 return null}
// looks a location up, one at a time, and calls back when there is an answer
function ask(raw,done){const q=parse(raw);if(!q)return;const k=key(q);if(busy.has(k))return;
 busy.set(k,1);line=line.then(async()=>{if(!navigator.onLine||Date.now()-down<3e5)return;
  try{const r=await find(q),c=all(),name=r&&[r.name,r.admin1&&r.admin1!=r.name?r.admin1:r.country].filter(Boolean).join(', ').replace(/[\u0000-\u001f]/g,' ').slice(0,80);
   c[k]=r?[Date.now(),+(+r.latitude).toFixed(3),+(+r.longitude).toFixed(3),name]:[Date.now()];const ks=Object.keys(c);if(ks.length>KEEP)delete c[ks[0]];store('plc',c)}
  catch(e){down=Date.now()}}).finally(()=>{busy.delete(k);done()})}
G.PLC={get,ask,parse,forget:()=>{C={};try{localStorage.removeItem('plc')}catch(e){}}};
addEventListener('online',()=>{down=0});
})(typeof window!='undefined'?window:globalThis);
