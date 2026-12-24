// The nearest airport, for pilots: its own report (the METAR) and its own forecast (the TAF), in plain words and as the raw text. Both come from the National Weather Service, US only.
// The card sits on the Drone tab, closed to one line, and on Today when "Airport card on Today" is on in Settings. The forecast is asked for only while a card is open.
// The raw line is what the airport sent, so it goes first. The service's own decoded fields only fill its gaps: they often come without clouds while the raw line has three layers.
// Nothing is guessed: a category needs both a cloud reading and a visibility, and a forecast with one word that can't be read is shown as raw text only.
(()=>{
const G=window,API='https://api.weather.gov/',HR=36e5,MIN=6e4,LATE=75*MIN,OLD=120*MIN,GONE=12*HR,KT=1.150779;
const CAT=['VFR','MVFR','IFR','LIFR'];
// The FAA's flight categories (Aeronautical Information Manual 7-1-7). c: ceiling in feet, 1/0 when there is none; v: visibility in miles; null: not known.
// With one of the two missing there is no category, unless the other is already in the worst one. least: what the known one makes it at least
function level(c,v){const a=c==null?null:c<500?3:c<1000?2:c<=3000?1:0,b=v==null?null:v<1?3:v<3?2:v<=5?1:0;return {a,b,k:a==null||b==null?a==3||b==3?3:null:Math.max(a,b),least:Math.max(a||0,b||0)}}
// the ceiling is the lowest broken, overcast or hidden sky. Cloud like that without a height: not known, unless a lower one already decides it. A hidden sky without a height is cloud at the ground
function ceil(sky){if(!sky)return null;const C=sky.filter(x=>/^(BKN|OVC|VV)$/.test(x.a)),f=C.map(x=>x.ft??(x.a=='VV'?0:null)).filter(x=>x!=null),lo=f.length?Math.min(...f):null;return C.length>f.length&&!(lo<500&&lo!=null)?null:C.length?lo:1/0}
const lev=o=>level(ceil(o.sky),o.vis?o.vis.v:null);

// ---------- Reading the codes ----------
// a day of the month, an hour and a minute in UTC, as the date closest to ref. NaN when there is no such time
function stamp(dd,hh,mm,ref){dd=+dd;hh=+hh;mm=+mm;let best=NaN;if(!(dd>=1&&dd<=31&&hh<=24&&mm<60)||hh==24&&mm)return best;const r=new Date(ref);
 for(const k of [-1,0,1]){const t=Date.UTC(r.getUTCFullYear(),r.getUTCMonth()+k,dd,hh,mm);if(new Date(t-(hh==24?1:0)).getUTCDate()==dd&&(isNaN(best)||Math.abs(t-ref)<Math.abs(best-ref)))best=t}return best}
const WX=/^(\+|-|VC)?(MI|PR|BC|DR|BL|SH|TS|FZ)?((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS){0,3})$/;
// one item that reports and forecasts share, put into o: wind in mph, visibility in miles, clouds in feet, the weather, wind shear. It answers how many words it took, 0: not one of these
function item(o,T,i){const t=T[i],n=T[i+1]||'';let m;
 if(m=/^(\d{3}|VRB)P?(\d{2,3})(?:G(P?\d{2,3}))?(KT|MPS|KMH)$/.exec(t)){if(m[1]!='VRB'&&+m[1]>360)return 0;const f={KT,MPS:2.236936,KMH:.621371}[m[4]];o.wind={d:m[1]=='VRB'?null:+m[1],v:m[2]*f,g:m[3]?m[3].replace('P','')*f:null};return 1}
 if(m=/^([PM])?(\d{1,2})SM$/.exec(t)){o.vis={v:+m[2],over:m[1]=='P',under:m[1]=='M'};return 1}
 if((m=/^([PM])?(\d{1,2})\/(\d{1,2})SM$/.exec(t))&&+m[3]){o.vis={v:m[2]/m[3],over:m[1]=='P',under:m[1]=='M'};return 1}
 if(/^\d$/.test(t)&&(m=/^(\d)\/(\d{1,2})SM$/.exec(n))&&+m[2]){o.vis={v:+t+m[1]/m[2]};return 2}
 if(/^\d{1,2}$/.test(t)&&n=='SM'){o.vis={v:+t};return 2} // "1 SM", as Charlotte writes it
 if(/^\d{4}$/.test(t)){o.vis=t=='9999'?{v:6,over:true}:{v:t/1609.344};return 1} // meters, from a military field
 if(m=/^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)(CB|TCU|\/\/\/)?$/.exec(t)){(o.sky||=[]).push({a:m[1],ft:m[2]=='///'?null:m[2]*100,c:/^[CT]/.test(m[3]||'')?m[3]:''});return 1}
 if(/^(SKC|CLR|NSC|NCD)$/.test(t)){o.sky=[];o.clr=t;return 1}
 if(t=='CAVOK'){o.vis={v:6,over:true};o.sky=[];o.wx=[];return 1}
 if(t=='NSW'){o.wx=[];return 1}
 if(m=/^WS(\d{3})\/(\d{3})(\d{2,3})KT$/.exec(t)){o.ws={ft:m[1]*100,d:+m[2],v:m[3]*KT};return 1}
 if(t=='WSCONDS'){o.ws={};return 1}
 if((m=WX.exec(t))&&(m[2]||m[3])){(o.wx||=[]).push([m[1]||'',m[2]||'',m[3].match(/../g)||[]]);return 1}
 return 0}
// A report, like "KICT 232153Z 32019G28KT 10SM FEW037 FEW250 M02/M08 A2987 RMK AO2 T10171083". null: not one. Words it doesn't know are left alone, because the raw line stands below
function metar(raw){const m=/^(?:(?:METAR|SPECI) )?(?:COR )?([A-Z][A-Z0-9]{3}) (\d\d)(\d\d)(\d\d)Z (.+)$/.exec(String(raw??'').slice(0,600).replace(/\s+/g,' ').trim());if(!m)return null;
 const [body,...r]=m[5].replace(/=$/,'').split(/(?:^| )RMK\b/),rmk=r.join(' '),T=body.split(' '),o={id:m[1],at:[m[2],m[3],m[4]]},c=(s,v)=>(s=='M'||s=='1'?-1:1)*v;let x;
 for(let i=0;i<T.length;){const t=T[i];if(/^(TEMPO|BECMG|NOSIG)$/.test(t))break;const n=item(o,T,i);if(n){i+=n;continue}i++;
  if(x=/^(\d{3})V(\d{3})$/.exec(t))o.turn=[+x[1],+x[2]];else if(x=/^(M?)(\d\d)\/(?:(M?)(\d\d))?$/.exec(t)){o.tmp=c(x[1],+x[2]);if(x[4])o.dew=c(x[3],+x[4])}
  else if(x=/^A(\d{4})$/.exec(t))o.alt=x[1]/100;else if(x=/^Q(\d{4})$/.exec(t))o.alt=x[1]/33.8639}
 if(x=/\bT([01])(\d{3})([01])(\d{3})\b/.exec(rmk)){o.tmp=c(x[1],x[2]/10);o.dew=c(x[3],x[4]/10)}
 if(x=/\bCIG (\d{3})V(\d{3})\b/.exec(rmk))o.cig=[x[1]*100,x[2]*100];if(/\$\s*$/.test(rmk))o.fix=1;
 return o}
// the service's decoded fields in the same shape. It rounds to 10 meters, so heights go back to the hundred feet and distances to the sixteenth of a mile that airports report in
function decoded(p){const q=k=>{const v=p[k]&&p[k].value;return typeof v=='number'&&isFinite(v)?v:null},o={},w=q('windSpeed'),d=q('windDirection'),v=q('visibility'),b=q('barometricPressure'),L=(Array.isArray(p.cloudLayers)?p.cloudLayers:[]).filter(x=>x&&/^(FEW|SCT|BKN|OVC|VV|CLR|SKC|NSC|NCD)$/.test(x.amount)).slice(0,8);
 if(w!=null){const g=q('windGust');o.wind={d:d,v:w*.621371,g:g>w?g*.621371:null}}
 if(v!=null)o.vis={v:r0(v/1609.344*16)/16};
 if(L.length){o.sky=L.filter(x=>!/^(CLR|SKC|NSC|NCD)$/.test(x.amount)).map(x=>({a:x.amount,ft:x.base&&typeof x.base.value=='number'?r0(x.base.value*.0328084)*100:null,c:''}));if(!o.sky.length)o.clr=L[0].amount}
 for(const x of (Array.isArray(p.presentWeather)?p.presentWeather:[]).slice(0,4))if(x&&typeof x.rawString=='string'&&WX.test(x.rawString))item(o,[x.rawString],0);
 o.tmp=q('temperature')??undefined;o.dew=q('dewpoint')??undefined;if(b>84000&&b<109000)o.alt=b/3386.389;return o}
// one answer of the service as a report: the raw line's values, the decoded ones where it has none
function report(p,s,now=Date.now()){if(!p||typeof p!='object')return null;let t=Date.parse(p.timestamp);const m=metar(p.rawMessage),own=m&&m.id==s.id,x=decoded(p);
 if(own){for(const k in m)if(m[k]!==undefined)x[k]=m[k];if(!m.sky)delete x.clr;const at=stamp(...m.at,isFinite(t)?t:now);if(isFinite(at))t=isFinite(t)?Math.min(t,at):at}
 if(!isFinite(t)||t>now+10*MIN||now-t>GONE)return null;if(!own&&!x.wind&&!x.vis&&!x.sky)return null;
 return {s,t,x,raw:own?String(p.rawMessage).replace(/\s+/g,' ').trim().slice(0,600):'',L:lev(x)}}
// The drone rating reads the same answers: where the decoded cloud or visibility is missing, it gets the raw line's, in the service's own shape
function fill(p){if(!p||typeof p!='object')return p;const none=!Array.isArray(p.cloudLayers)||!p.cloudLayers.length,blind=!p.visibility||p.visibility.value==null;if(!none&&!blind)return p;
 const m=metar(p.rawMessage);if(!m)return p;const o={...p};if(none&&m.sky)o.cloudLayers=m.sky.length?m.sky.map(x=>({amount:x.a,base:{value:x.ft==null?null:x.ft*.3048}})):[{amount:m.clr||'CLR',base:{value:null}}];
 if(blind&&m.vis)o.visibility={value:m.vis.v*1609.344};return o}

// One airport's forecast out of a text of the service, which can hold several. null: this airport is not in it.
// L: its parts as written (FM from, TEMPO at times, PROB a chance, BECMG a change). B: what is expected most of the time, as stretches {a,b,o,k}. bad: words that could not be read
const RANGE=/^(\d\d)(\d\d)\/(\d\d)(\d\d)$/,QUIET=/^(QNH\d{4}INS|T[XN]M?\d\d\/\d{4}Z)$/;
const over=(c,x)=>({wind:x.wind||c.wind,vis:x.vis||c.vis,sky:x.sky||c.sky,clr:x.sky?x.clr:c.clr,wx:x.wx||c.wx,ws:x.ws||c.ws});
function taf(text,id,ref){if(!/^[A-Z][A-Z0-9]{3}$/.test(id))return null;
 const at=new RegExp('(?:^|\\s)(?:(?:TAF\\s+)?(AMD|COR)\\s+)?('+id+')\\s+(\\d\\d)(\\d\\d)(\\d\\d)Z\\s+([\\s\\S]+)$');
 for(const part of String(text??'').slice(0,30000).split('=')){const m=at.exec(part);if(!m)continue;
  const raw=part.slice(m.index+m[0].indexOf(m[2])).split('\n').map((x,i)=>i?'  '+x.trim():x.trim()).filter(x=>x.trim()&&x.trim()!='$$').join('\n').slice(0,3000),made=stamp(m[3],m[4],m[5],ref),o={id,raw,made,amd:m[1]||'',bad:[],L:[],B:[]};let body=m[6].replace(/\$\$\s*$/,'').trim();
  if(/^NIL\b/.test(body))return {...o,nil:1};
  const h=body.split(/\s+/)[0],v=RANGE.exec(h);if(!v||!isFinite(made))return {...o,bad:[h]};
  const from=o.from=stamp(v[1],v[2],0,made),to=o.to=stamp(v[3],v[4],0,from+12*HR);if(!(to>from&&to-from<=31*HR&&Math.abs(from-made)<=12*HR))return {...o,bad:[h]};
  body=body.slice(h.length).trim();if(/^CNL\b/.test(body))return {...o,nil:1};
  body=body.replace(/(^|\s)RMK\b[\s\S]*$/,'').replace(/\s(?:AMD NOT SKED|AMD LTD TO|(?:LAST )?NO AMDS?)\b[\s\S]*?(?=\s(?:FM\d{6}|TEMPO|BECMG|PROB\d\d)\b|$)/g,()=>{o.lim=1;return ''});
  const T=body.trim().split(/\s+/),bad=o.bad;let g={k:'FM',a:from,b:to,o:{}};o.L.push(g);
  for(let i=0;i<T.length&&i<400;){const t=T[i],f=/^FM(\d\d)(\d\d)(\d\d)$/.exec(t);
   if(f){g={k:'FM',a:stamp(f[1],f[2],f[3],from+12*HR),b:to,o:{}};o.L.push(g);i++;continue}
   if(/^(TEMPO|BECMG|PROB[34]0)$/.test(t)){const p=/^P/.test(t)?+t.slice(4):0,tm=p&&T[i+1]=='TEMPO';i+=tm?2:1;const r=RANGE.exec(T[i]||'');if(!r){bad.push(t);continue}
    g={k:p?'PROB':t,p,tm,a:stamp(r[1],r[2],0,from+12*HR),b:stamp(r[3],r[4],0,from+12*HR),o:{}};o.L.push(g);i++;continue}
   const n=item(g.o,T,i);if(n)i+=n;else{if(!QUIET.test(t))bad.push(t);i++}}
  let cur=null,last=0;
  for(const g of o.L){if(!(g.a>=from-HR&&g.b<=to+HR&&g.b>g.a)||g.k=='FM'&&g.a<last){bad.push('time');break}
   if(g.k=='FM'){last=g.a;o.B=o.B.filter(x=>x.a<g.a);for(const x of o.B)x.b=Math.min(x.b,g.a);for(const x of o.L)if(x!==g&&x.k=='FM'&&x.a<g.a)x.b=Math.min(x.b,g.a);cur=g.o;g.lv=lev(cur);o.B.push({a:g.a,b:to,k:g.lv.k})}
   else if(g.k=='BECMG'){const was=lev(cur).k;cur=over(cur,g.o);g.lv=lev(cur);const k=g.lv.k;for(const x of o.B)x.b=Math.min(x.b,g.a);o.B.push({a:g.a,b:g.b,k:was==null||k==null?null:Math.max(was,k)},{a:g.b,b:to,k})}
   else g.lv=lev(over(cur,g.o))}
  o.B=o.B.filter(x=>x.b>x.a).reduce((r,x)=>{const l=r[r.length-1];if(l&&l.k===x.k)l.b=x.b;else r.push({...x});return r},[]);return o}
 return null}

// ---------- Asking the service ----------
const at=()=>loc,key=()=>fkey(at()),ICAO=/^[A-Z][A-Z0-9]{3}$/;
let A={k:'',st:'wait',at:0},F={k:'',st:'wait',at:0},open=false,rawOn=false;
const kept={}; // forecast texts by their id: a text never changes once it is out
// asked for only while a card is on screen: the report for any card, the forecast for an open one
const today=()=>SET.aptday=='on',seen=w=>[...document.querySelectorAll('[data-apt]')].some(e=>e.getClientRects().length&&(!w||e.dataset.apt=='t'||open));
function kick(again){if(seen())load(again);if(seen(1))loadTaf(again)}
// The airport's newest report. "latest" is often one of the readings between two reports, which come every 5 minutes without a raw line and often without wind. Then the last reports are looked through.
// Such a reading is newer than the report, so when its cloud and visibility are worse, they count and the card says so. When they are better, the report stays
async function newest(s){const u=API+'stations/'+s.id+'/observations',p=(await jget(u+'/latest')).properties;if(p&&metar(p.rawMessage))return report(p,s);let j=null;try{j=await jget(u+'?limit=16')}catch(e){}
 const R=(j&&Array.isArray(j.features)?j.features:[]).slice(0,40).map(f=>f&&f.properties).filter(q=>q&&metar(q.rawMessage)).map(q=>report(q,s)).filter(x=>x&&x.raw).sort((a,b)=>b.t-a.t);const q=report(p,s),r=R[0];if(!r||Date.now()-r.t>OLD)return q||r||null;
 return q&&q.t>r.t&&q.L.k!=null&&(r.L.k==null||q.L.k>r.L.k)?{...r,t:q.t,rt:r.t,x:{...r.x,vis:q.x.vis,sky:q.x.sky,clr:q.x.clr,wx:q.x.wx,cig:null},L:q.L}:r}
async function load(again){const l=at(),k=fkey(l);if(A.k!=k)A={k,st:'wait',at:0};else if(A.busy||!again&&Date.now()-A.at<(A.st=='err'?1:5)*MIN)return;const a=A;a.at=Date.now();a.busy=1;let bad=0,near=[];const R=[];
 if(!inNWS(l)){a.st='out';a.busy=0;return put()}
 try{const p=await nwsPoint(l);a.z=p.z;if(p.out)a.st='out';else{near=(await nearStations(l,12)).filter(s=>ICAO.test(s.id));
  // the nearest airport with a fresh report that says enough for a category. Four are asked at most
  for(const s of near.slice(0,4)){if(a!==A)return;try{const r=await newest(s);if(r)R.push(r);if(r&&r.L.k!=null&&Date.now()-r.t<=LATE)break}catch(e){if(e.message!='404')bad++}}
  const ok=r=>Date.now()-r.t<=OLD,r=R.find(r=>ok(r)&&r.L.k!=null)||R.find(ok)||R.sort((x,y)=>y.t-x.t)[0];
  if(r&&!(a.r&&a.r.t>r.t&&a.r.s.id==r.s.id)){a.r=r;a.near=R.filter(x=>x!==r&&x.s.d<r.s.d)[0]||null}
  a.st=a.r?'ok':bad?'err':'none'}}catch(e){a.st=a.r?'ok':'err'}
 a.busy=0;if(a===A)put()}
// Each airport with a forecast has a list of its own at the service, named by its last three letters: KICT is ICT. Which airports have one is asked once a week
async function lists(){const c=store('taf')||{};if(typeof c.s=='string'&&Date.now()-c.t<7*24*HR)return c.s.split(' ');
 try{const o=(await jget(API+'products/types/TAF/locations')).locations,s=Object.keys(o||{}).filter(x=>/^[A-Z0-9]{3}$/.test(x));if(s.length<50)throw 0;store('taf',{t:Date.now(),s:s.join(' ')});return s}catch(e){return typeof c.s=='string'?c.s.split(' '):null}}
async function loadTaf(again){const l=at(),k=fkey(l);if(F.k!=k)F={k,st:'wait',at:0};else if(F.busy||!again&&Date.now()-F.at<(F.st=='err'?1:15)*MIN)return;const f=F;f.at=Date.now();f.busy=1;let bad=0,n=0,got=null;
 try{if(!inNWS(l))f.st='none';else{const near=(await nearStations(l,12)).filter(s=>ICAO.test(s.id)),h=await lists(),C=h?near.filter(s=>h.includes(s.id.slice(1))).slice(0,2):near.slice(0,3);
  for(const s of C){if(f!==F)return;let L;try{L=(await jget(API+'products/types/TAF/locations/'+s.id.slice(1)))['@graph']}catch(e){if(e.message!='404')bad++;continue}
   L=(Array.isArray(L)?L:[]).filter(x=>x&&/^[0-9a-f-]{36}$/i.test(x.id)&&isFinite(Date.parse(x.issuanceTime))).sort((a,b)=>Date.parse(b.issuanceTime)-Date.parse(a.issuanceTime));
   // the newest text that holds this airport decides, also when it says that there is no forecast. An older one never stands in for it
   for(const x of L.slice(0,4)){let t=kept[x.id];if(t==null){if(++n>4)break;try{t=(await jget(API+'products/'+x.id)).productText}catch(e){bad++;break}if(typeof t!='string')continue;if(Object.keys(kept).length>12)for(const q in kept)delete kept[q];kept[x.id]=t}
    const r=taf(t,s.id,Date.parse(x.issuanceTime));if(r){got={s,r};break}}
   if(got||n>4)break}
  if(got){f.s=got.s;f.r=got.r;f.st='ok'}else if(!f.r||!bad)f.st=bad?'err':'none'}}catch(e){if(!f.r)f.st='err'}
 f.busy=0;if(f===F)put()}

// ---------- Words ----------
const zone=()=>(typeof W=='object'&&W&&W.timezone)||A.z||undefined;
const fmt=(ms,o)=>{try{return new Date(ms).toLocaleString('en-US',{...o,timeZone:zone()})}catch(e){return new Date(ms).toLocaleString('en-US',o)}};
const clk=ms=>{const m=new Date(ms).getUTCMinutes()%60&&+fmt(ms,{minute:'numeric'});return SET.clock=='24'?fmt(ms,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):fmt(ms,m?{hour:'numeric',minute:'2-digit',hour12:true}:{hour:'numeric',hour12:true}).toLowerCase().replace(/\s/g,m?'\u00a0':'').replace(/^12am$/,'midnight').replace(/^12pm$/,'noon')};
const wd=ms=>fmt(ms,{weekday:'short'}),day=ms=>fmt(ms,{day:'numeric',month:'numeric'});
// a time with its day where that isn't clear: "10am Thu". Midnight belongs to the evening before it
const when=(ms,ref)=>clk(ms)+(day(ms-1)==day(ref)||day(ms)==day(ref)?'':' '+wd(ms)),span=(a,b)=>{const n=Date.now();return (a<=n?'Now':when(a,n))+' to '+when(b,Math.max(a,n))};
const FR={.0625:'1/16',.125:'⅛',.1875:'3/16',.25:'¼',.3125:'5/16',.375:'⅜',.5:'½',.625:'⅝',.75:'¾',.875:'⅞'},miles=v=>{const a=Math.floor(v),f=FR[v-a];return f?(a||'')+f:String(+v.toFixed(1))};
const visW=v=>v.over?'over '+miles(v.v)+' mi':v.under?'under '+miles(v.v)+' mi':v.v==10?'10 mi or more':miles(v.v)+' mi',ftW=n=>n.toLocaleString('en-US')+' ft';
const AMT={FEW:'a few clouds',SCT:'scattered clouds',BKN:'broken clouds',OVC:'overcast',VV:'sky hidden'},up=s=>s&&s[0].toUpperCase()+s.slice(1),and=L=>L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0]||'';
function skyW(o){if(!o.sky)return '';if(!o.sky.length)return o.clr=='CLR'?'clear below 12,000 ft':o.clr=='SKC'?'clear sky':'no important clouds';
 return o.sky.map(x=>(x.c=='CB'?x.a=='OVC'?'overcast with storm clouds':AMT[x.a].replace('clouds','storm clouds'):x.c=='TCU'?AMT[x.a].replace('clouds','towering clouds'):AMT[x.a])+(x.ft==null?', height not reported':x.a=='VV'?`, seen up to ${ftW(x.ft)}`:x.ft?' at '+ftW(x.ft):' at the ground')).join(', ')}
const FALL={DZ:'drizzle',RA:'rain',SN:'snow',SG:'snow grains',IC:'ice crystals',PL:'ice pellets',GR:'hail',GS:'small hail',UP:'rain or snow of an unknown kind',BR:'mist',FG:'fog',FU:'smoke',VA:'volcanic ash',DU:'dust',SA:'sand',HZ:'haze',PY:'spray',PO:'dust whirls',SQ:'squalls',FC:'funnel cloud',SS:'sandstorm',DS:'dust storm'};
// one weather code in words: ['-','FZ',['RA']] is light freezing rain
function wxW([q,d,P]){if(P.includes('FC'))return q=='+'?'tornado or waterspout':'funnel cloud';const f=and(P.map(x=>FALL[x])),hv=q=='+'?'heavy ':q=='-'?'light ':'',near=q=='VC'?' nearby':'';
 return (d=='TS'?'thunderstorm'+(f?' with '+hv+f:''):d=='SH'?hv+(P.every(x=>x=='RA')||P.every(x=>x=='SN')?(f?f+' ':'')+'showers':'showers of '+f):hv+({FZ:'freezing ',BL:'blowing ',DR:'low drifting ',MI:'shallow ',BC:'patches of ',PR:'partial '}[d]||'')+f)+near}
const fallW=o=>(o.wx||[]).map(wxW).join(', ');
const windW=w=>w.v<.6?'calm':w.d==null?spdU(w.v)+' from changing directions':spdU(w.v)+' from '+dir(w.d),gust=w=>w.g?', gusts '+spdU(w.g):'';
const name=s=>s.n.replace(/^(.{3,}?)(?: - |, )(?=\1)/,''),far=s=>`${mi(s.d)} ${dir(s.b)}`; // "Hickory, Hickory Regional Airport" says it twice
const badge=(k,t)=>`<b class="cat fc${k??'u'}">${t||(k==null?'Unknown':CAT[k])}</b>`;

// ---------- The card ----------
const AGE=t=>{const m=Math.max(0,Math.floor((Date.now()-t)/MIN));return m<1?'just now':m<120?m+' min ago':agoT(t)};
const chev=o=>`<svg class="ic${o?' up':''}" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9.500l6 6 6-6"/></svg>`,line=(t,b)=>`<div class="aptx"><p>${t}</p>${b||''}</div>`,AGAIN='<button type="button" class="lk2" data-do="apt again">Try again</button>';
// what puts it in its category, from the reading itself
function reason(r){const {a,b,k,least}=r.L,x=r.x,c=ceil(x.sky),cw=c==null?'':c?`ceiling is ${ftW(c)}`:'cloud is at the ground',vw=x.vis?`visibility is ${visW(x.vis)}`:'';
 if(k==null)return (!x.sky&&!x.vis?'The report has no cloud and no visibility':a==null?'The report has no cloud height':'The report has no visibility')+', so it has no category.'+(least?` The ${a==null?vw:cw}, which alone makes it ${CAT[least]} or worse.`:'');
 return k?`The ${and([a==k&&cw,b==k&&vw].filter(Boolean)).replace(' and vis',' and the vis')}.`:'No ceiling at 3,000 ft or lower, and visibility over 5 mi.'}
function readings(r){const x=r.x,c=ceil(x.sky),low=x.sky&&x.sky.find(y=>/^(BKN|OVC|VV)$/.test(y.a)&&(y.ft??0)==c),none='Not reported',w=x.wind;
 return `<div class="list" role="list">${kv('Ceiling',c==null?none:c==1/0?'None':c?ftW(c):'At the ground',x.cig?`varies, ${ftW(x.cig[0]).slice(0,-3)} to ${ftW(x.cig[1])}`:low?AMT[low.a]:'')}
 ${low&&x.sky.length==1&&!low.c?'':kv('Clouds',x.sky?up(skyW(x)):none)}${kv('Visibility',x.vis?up(visW(x.vis)):none)}${x.wx&&x.wx.length?kv('Weather',up(fallW(x))):''}
 ${kv('Wind',w?up(w.v<.6?'calm':spdU(w.v)):none,w&&w.v>=.6?(w.d==null?'from changing directions':`from ${dir(w.d)}, ${w.d}°`)+gust(w)+(x.turn?`, turning between ${x.turn[0]}° and ${x.turn[1]}°`:''):'')}
 ${kv('Temperature',x.tmp==null?none:deg(x.tmp*1.8+32),x.dew==null?'dew point not reported':'dew point '+deg(x.dew*1.8+32))}
 ${kv('Altimeter',x.alt?SET.pres=='hPa'?r0(x.alt*33.8639)+' hPa':x.alt.toFixed(2)+' inHg':none)}</div>`}
function reportHTML(){const r=A.r,age=Date.now()-r.t,old=age>OLD,nr=A.near;
 return `<div class="apth"><p><b>${esc(name(r.s))}</b><span>${esc(r.s.id)}, ${far(r.s)}</span></p>${INFB('apt')}</div>
 <div class="aptc">${old?badge(null,'Too old'):badge(r.L.k)}<p>${old?`The last report is from ${AGE(r.t)}. It is too old to use.`:reason(r)}</p></div>
 ${age>LATE&&!old?`<p class="aptl">${tone(`This report is ${Math.floor(age/MIN)} minutes old. A new one usually comes every hour.`,1)}</p>`:''}
 ${r.rt&&!old?`<p class="aptl">Ceiling, visibility and weather are from a newer reading, ${AGE(r.t)}, because it is worse than the last report.</p>`:''}${old?'':readings(r)}
 <p class="aptr"><span>Raw report, ${AGE(r.rt||r.t)}</span><code>${r.raw?esc(r.raw):'The airport sent this reading without a raw line.'}</code></p>
 ${r.x.fix&&!old?'<p class="mut">The airport’s sensors are marked as due for maintenance.</p>':''}${nr?`<p class="mut">${esc(name(nr.s))} (${esc(nr.s.id)}) is closer, but ${Date.now()-nr.t>LATE?`its last report is from ${AGE(nr.t)}`:'its report says too little for a category'}.</p>`:''}`}
// "IFR until 10am Thu, then VFR", and what may be worse in between
function story(t,now){const B=t.B.filter(x=>x.b>now),n=k=>k==null?'Unknown':CAT[k],M=B.slice(0,4),s=B.length==1?`${n(B[0].k)} until ${when(B[0].b,now)}`:M.map((x,i)=>n(x.k)+(i<M.length-1||B.length>4?` until ${when(x.b,now)}`:'')).join(', then ')+(B.length>4?', then it changes again':'');
 const W2=t.L.filter(g=>/TEMPO|PROB/.test(g.k)&&g.b>now&&g.lv.k!=null&&t.B.some(x=>x.a<g.b&&x.b>g.a&&x.k!=null&&x.k<g.lv.k)).slice(0,3).map(g=>`${g.p?`A ${g.p}% chance of ${CAT[g.lv.k]}`:`${CAT[g.lv.k]} at times`}, ${g.a<=now?'now':when(g.a,now)} to ${when(g.b,Math.max(g.a,now))}.`);
 return [s+'.',...W2]}
function bar(t,now,say){const a=Math.max(now,t.from),b=t.to,N=(b-a)/HR,X=ms=>((ms-a)/(b-a)*100).toFixed(2),seg=(x,c)=>`<i class="fc${x.k??'u'}${c}" style="left:${X(Math.max(a,x.a))}%;width:${(X(Math.min(b,x.b))-X(Math.max(a,x.a))).toFixed(2)}%">${c?'':`<b>${x.k==null?'?':CAT[x.k]}</b>`}</i>`;
 const near=t.from<=now?13:0,step=N>27||SET.clock=='24'||SET.text!='m'?6:3;let tk=t.from<=now?'<span style="left:0">Now</span>':'';
 for(let h=Math.ceil(a/HR)*HR;h<=b;h+=HR){const p=+X(h),hr=+fmt(h,{hour:'2-digit',hourCycle:'h23'});if(hr%step||p<near||p>97)continue;tk+=`<span style="left:${p}%">${clk(h).replace('midnight','12am').replace('noon','12pm')}</span>`}
 return `<div class="aptb" role="img" aria-label="${say}"><div>${t.L.filter(g=>/TEMPO|PROB/.test(g.k)&&g.b>a&&g.lv.k!=null).map(g=>seg({a:g.a,b:g.b,k:g.lv.k},' may')).join('')}${t.B.filter(x=>x.b>a).map(x=>seg(x,'')).join('')}</div><p>${tk}</p></div><p class="mut aptk">Taller is worse. Striped is at times, or only a chance.</p>`}
function groups(t,now){return `<ul class="aptg">${t.L.filter(g=>g.b>now).map(g=>{const o=g.o,w=o.wind,main=g.k=='FM',S=[fallW(o)||(o.wx?'no rain, snow or fog':''),o.vis?'visibility '+visW(o.vis):main?'no visibility given':'',skyW(o)||(main?'no clouds given':''),w?'wind '+windW(w)+gust(w):'',o.ws?o.ws.ft?`wind shear, ${spdU(o.ws.v)} from ${dir(o.ws.d)} at ${ftW(o.ws.ft)}`:'wind shear is possible':''].filter(Boolean).map(up).join('. ');
  return `<li${main?'':' class="in"'}>${badge(g.lv.k)}<div><b>${main?up(span(g.a,g.b)):g.k=='BECMG'?`Changing, ${span(g.a,g.b).replace(/^N/,'n')}`:`${g.p?g.p+'% chance':'At times'}${g.tm?', at times':''}, ${span(g.a,g.b).replace(/^N/,'n')}`}</b><p>${S||'No details given'}.</p></div></li>`}).join('')}</ul>`}
function tafHTML(){const now=Date.now(),t=F.k==key()?F.r:null,st=F.k==key()?F.st:'wait',H='<h3>Airport forecast</h3>';
 if(!t)return H+(st=='err'?line(F.busy?'Checking again…':'The airport forecast did not load.',AGAIN):line(st=='none'?'No airport within 25 miles has a forecast of its own.':'Loading the airport forecast…'));
 const s=F.s,other=!A.r||A.r.s.id!=s.id,who=other?`<p class="mut">From ${esc(name(s))} (${esc(s.id)}), ${far(s)}${A.r&&s.d>=A.r.s.d?', the nearest airport that has one':''}.</p>`:'',raw=`<pre class="aptw" tabindex="0" aria-label="Raw forecast">${esc(t.raw)}</pre>`;
 if(t.nil)return H+who+line(`${esc(s.id)} has no forecast right now.`)+raw;
 if(t.bad.length)return H+who+line('Part of this forecast could not be read, so only the raw text is shown.')+raw;
 if(t.to<=now)return H+who+line(`The last forecast ran out at ${when(t.to,now)}, and no newer one has come.`)+raw;
 const late=now-t.made>8*HR,S=story(t,now);
 return `${H}${who}<p class="aptl">${late?tone(`Written ${agoT(t.made)}. A new one usually comes every 6 hours.`,1):`Written ${AGE(t.made)}${t.amd=='AMD'?', an update to an earlier one':t.amd=='COR'?', a correction':''}.`}${t.lim?' It is not kept up to date around the clock.':''}</p>
 <p class="apts"><b>${S[0]}</b> ${S.slice(1).join(' ')}</p>${bar(t,now,S.join(' '))}${groups(t,now)}
 <button type="button" class="lk2" data-do="apt raw" aria-expanded="${rawOn}">${rawOn?'Hide':'Show'} the raw forecast</button>${rawOn?raw:''}`}
// w: 'd' on the Drone tab, 't' on Today
// a number stays on one line with its unit
const inner=w=>draw(w).replace(/([\d⅛¼⅜½⅝¾⅞]) (ft|mi|mph|kn|km\/h|m\/s|min|inHg|hPa)\b/g,'$1\u00a0$2');
function draw(w){const mine=A.k==key(),st=mine?A.st:'wait',r=mine?A.r:null,no=st=='out'?'There is no airport reading here. It covers the US only.':st=='none'?'There is no airport reading here: none within 25 miles sends one.':'';
 if(w=='d'&&no)return line(no);
 const old=r&&Date.now()-r.t>OLD,now=r?`${esc(r.s.id)} ${old?badge(null,'Too old'):badge(r.L.k)} <span class="${Date.now()-r.t>LATE?'late':''}">${AGE(r.t)}${Date.now()-r.t>LATE&&!old?', late':''}</span>`:st=='err'?'did not load':'checking…',up=w=='t'||open;
 const head=w=='t'?'':`<button type="button" class="aptt" data-do="apt open" aria-expanded="${open}"><span><b>Airport report</b> ${now}</span>${chev(open)}</button>`;if(!up)return head;
 return head+`<div class="apti"><div>${no?line(no):r?reportHTML():st=='err'?line(A.busy?'Checking again…':'The airport report did not load.',AGAIN):line('Checking the nearest airport…')}</div>${no?'':`<div>${tafHTML()}</div>`}<p class="mut aptf">Not an official briefing. Pilots: get one at 1800wxbrief.com</p></div>`}
const card=w=>{if(w=='t'&&!today())return '';setTimeout(kick);return w=='t'?`<section class="aptd"><h2>Airport report</h2><div class="p apt" data-apt="t">${inner('t')}</div></section>`:`<div class="p apt" data-apt="d">${inner('d')}</div>`};
// a redraw keeps the keyboard where it was, and an unchanged card is left alone
function put(){for(const e of document.querySelectorAll('[data-apt]')){const h=inner(e.dataset.apt);if(e.was===h)continue;const f=e.contains(document.activeElement)?document.activeElement.dataset.do:'';e.innerHTML=e.was=h;if(f)[...e.querySelectorAll('[data-do]')].find(b=>b.dataset.do==f)?.focus({preventScroll:true})}}
DO.apt=x=>{if(x=='open')open=!open;if(x=='raw')rawOn=!rawOn;put();kick(x=='again');if(x=='again')put()};
// without a forecast the tabs show a message; the airport still answers, so its card goes under it
const alone=()=>{for(const [id,w] of [['today','t'],['dw','d']]){const h=card(w);if(h)$(id).insertAdjacentHTML('beforeend',h)}};
const tick=()=>{if(!document.hidden&&seen()){kick();put()}};setInterval(tick,MIN);document.addEventListener('visibilitychange',tick);addEventListener('hashchange',()=>setTimeout(tick)); // the age is right again on every return, and another tab is a new address
INFO.apt=['Airport report and forecast',`<p>The report is what the nearest airport measured, usually once an hour and sooner when the weather changes. The forecast is written by the National Weather Service for the few miles around one airport, for the next 24 to 30 hours.</p><p>Pilots sort both into four categories, by the worse of the ceiling and the visibility:</p><p class="aptn">${badge(0)} ceiling above 3,000 ft and visibility over 5 miles</p><p class="aptn">${badge(1)} ceiling 1,000 to 3,000 ft, or visibility 3 to 5 miles</p><p class="aptn">${badge(2)} ceiling under 1,000 ft, or visibility under 3 miles</p><p class="aptn">${badge(3)} ceiling under 500 ft, or visibility under 1 mile</p><p>The ceiling is the lowest broken or overcast cloud, in feet above the airport. A category is not a drone rating and does not mean that it is safe to fly.</p>`];
G.AERO={card,put,kick,alone,fill,_:{metar,taf,report,level,ceil,lev,stamp,wxW,state:()=>({A,F})}};
})();
