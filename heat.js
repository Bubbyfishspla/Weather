// Heat rules for outdoor sports: how long, in what gear and with which breaks, from the forecast wet bulb globe temperature (WBGT), which counts heat, humidity, wind and sun.
// Off until the person turns it on, in a sport's sheet or in Settings, and only then is the National Weather Service's hourly grid (grid.js) asked for. WBGT is only ever read from there, never worked out here.
// The levels are the Georgia High School Association's, by-law 2.67, "Practice Policy for Heat and Humidity" (2026-2027), read on ghsa.net and checked against a school district's copy on December 23, 2026.
// They can lower a rating and never raise it: with no WBGT for a place or an hour that is said, and the sport keeps its ordinary limits. Warnings and lightning come before heat in every line.
(()=>{
const G=window,HR=36e5,N=240,KEEP=6*HR,P={},RULE='https://www.ghsa.net/sites/default/files/documents/sports-medicine/HeatHumidity.pdf';
let on=false;
const SPORT=/^(football|soccer|run|track|tennis|lacrosse|hockey|baseball|softball|rugby|ultimate|cricket|volley|basket|pickle)$/,BAND=/^own:.*\b(marching|band|drum ?line|colou?r guard|cheer\w*|drill team)\b/i;
const has=id=>SPORT.test(id)||BAND.test(id);

// ---------- the five levels ----------
// under 82, 82.0 to 86.9, 87.0 to 89.9, 90.0 to 92.0, over 92.0. How bad each is for a rating: an hour with no gear and 20 minutes of breaks is no practice day, so from 90 it is Poor
const level=w=>w<82?0:w<87?1:w<90?2:w<=92?3:4,BAD=[0,0,1,2,2];
const num=w=>SET.temp=='C'?((w-32)*5/9).toFixed(1)+'°C':String(w),band=n=>[`under ${num(82)}`,`${num(82)} to ${num(86.9)}`,`${num(87)} to ${num(89.9)}`,`${num(90)} to ${num(92)}`,`over ${num(92)}`][n];
// in one line. f: 1 for football, 2 for football next to other sports, 0 for no football: the gear part of the rule is football's alone
const line=(n,f)=>['normal practice, 3 breaks of 3 minutes an hour','care with hard or long drills, 3 breaks of 4 minutes an hour',
 `two hours at most, ${['','helmet, shoulder pads and shorts, ','football in helmet, shoulder pads and shorts, '][f]}4 breaks of 4 minutes an hour`,`one hour at most, ${['','no gear, ','no football gear, '][f]}20 minutes of breaks`,'no outdoor workouts'][n];
// in full, for the sheet
const full=(n,f)=>['Normal practice. At least 3 breaks of 3 minutes an hour.','Take care with hard or long drills, and watch players at risk. At least 3 breaks of 4 minutes an hour.',
 `Two hours at most. ${f?'Helmet, shoulder pads and shorts, and no gear for conditioning. ':''}At least 4 breaks of 4 minutes an hour.`,`One hour at most. ${f?'No gear and no conditioning. ':''}20 minutes of breaks in that hour.`,'No outdoor workouts, walk-throughs included. Wait for a cooler hour.'][n];
const cap=t=>t[0].toUpperCase()+t.slice(1),foot=id=>id=='football'?1:0,dot=n=>`<i class="dot s${BAD[n]}" aria-hidden="true"></i>`;

// ---------- the forecast ----------
// P: one entry for each place. st: wait, ok, none (this office leaves WBGT out), out (not covered), err. A row of °F to one decimal, an hour each from t0; t: when it was read
async function ask(l,p){p.busy=1;p.tried=Date.now();
 try{const g=await NG.load(l),o=g&&g.p.wetBulbGlobeTemperature,now=Date.now();
  if(!g){p.st='out';p.row=null}else if(g.made&&now-g.made>36*HR)throw new Error('old');
  // the unit has to be there: a value in °C taken for °F would look like a cool day
  else{const t0=Math.floor(now/HR-24)*HR,r=o&&/deg[CF]$/.test(o.uom)?NG.row(g,'wetBulbGlobeTemperature',t0,N).map(v=>v!=null&&v>-80&&v<130?Math.round(v*10)/10:null):[];Object.assign(p,{t:g.t,t0,row:r,end:t0+r.reduce((m,v,i)=>v==null?m:i,-1)*HR,st:r.some(v=>v!=null)?'ok':'none'})}}
 catch(e){p.st='err';setTimeout(draw,31e4)}
 p.busy=0;draw()}
function of(l){if(!inNWS(l))return {st:'out',row:null};const k=(+l.lat).toFixed(2)+','+(+l.lon).toFixed(2),p=P[k]||={st:'wait',t:0,tried:0,row:null},now=Date.now();
 if(!p.busy&&navigator.onLine&&now-p.tried>(p.st=='out'?24*HR:p.st=='err'?3e5:HR))ask(l,p);
 if(p.st=='wait'&&!navigator.onLine)return {st:'err',row:null};
 return p.st=='err'&&p.row&&now-p.t<KEEP?{...p,st:'ok'}:now-p.t>KEEP&&p.st=='ok'?{st:p.busy?'wait':'err',row:null}:p}
const at=(p,t)=>p.st=='ok'&&p.row?p.row[Math.round((t-p.t0)/HR)]??null:null,wb=(X,k)=>at(of(X.l||loc),hourMs(X.w,k));
// what is said where the number would have been
function gap(X,k){const p=of(X.l||loc);return p.st=='wait'?'Loading WBGT…':p.st=='err'?'WBGT is not available here right now':p.st!='ok'?'WBGT is not available here':hourMs(X.w,k)>p.end?'WBGT is not available this far ahead':'WBGT is not available for this hour'}
// the day and an open sport sheet are drawn again when the numbers arrive
function draw(){if(!on||typeof W=='undefined'||!W)return;ACT.render();const d=$('sht');if(d.open&&/^sp:/.test(d.dataset.k))DO.act('sport',encodeURIComponent(d.dataset.k.slice(3)))}
addEventListener('online',()=>{let n=0;for(const k in P)if(P[k].st=='err')P[k].tried=0,n++;if(n)draw()});

// ---------- for the ratings (activities.js) ----------
// one more reason for an hour, in the shape rate() uses: [how bad, words, order], with the number and the level on it. The 3 puts it behind storms and ice, ahead of "feels like"
function hour(id,X,k){const w=wb(X,k);if(w==null)return null;const n=level(w);return BAD[n]?Object.assign([BAD[n],`WBGT ${num(w)}: ${line(n,foot(id))}`,3],{w,n}):null}
const isD=x=>x[2]==9; // a warning or lightning
const order=L=>L.some(x=>x.w!=null)?[...L.filter(isD),...L.filter(x=>!isD(x))]:L;
// the reason for a stretch of hours: the worst heat in it, not the most common, with any warning first; the breaks and the gear stand in the line below it. w: the reason picked, L: the reasons of each hour
function lead(w,L){if(!w)return '';if(!isD(w)&&w.w==null&&!/^(Too hot,|Hot,|After dark)/.test(w[1]))return w[1];const A=L.flat(),H=A.filter(x=>x.w!=null&&x[0]>=w[0]).sort((a,b)=>b.w-a.w)[0];if(!H)return w[1];
 const D=isD(w)?w:A.filter(isD).sort((a,b)=>b[0]-a[0])[0];return (D?D[1]+'. ':'')+H[1].split(',')[0]}
// a reason in a few words for the list of hours, the same for a whole level so that hours can share a line
const brief=x=>x.w!=null?`WBGT ${band(x.n)}: ${line(x.n,0).split(',')[0]}`:x[1].split(',')[0];
// one plan in a line to read out: warnings, the worst level of its hours, then when storms start and what else holds the rating down. Storms that are there at the start come before the heat.
// With no WBGT it says so, next to the ordinary reasons. R: the ratings of its hours
function plan(id,X,a,b,R){const h=X.w.hourly,all=Array.from({length:Math.max(0,b-a)},(_,j)=>a+j),left=all.filter(k=>hourMs(X.w,k)+HR>Date.now()),K=left.length?left:all,ok=K.map(k=>wb(X,k)).filter(v=>v!=null),m=ok.length?Math.max(...ok):null,n=m==null?-1:level(m);
 if(m==null&&of(X.l||loc).st=='wait')return '';if(!(m>=70)&&Math.max(...K.map(k=>h.apparent_temperature[k]??0))<70)return ''; // on a cool day the heat has nothing to say
 const A=R.flatMap(r=>r[1]).sort((x,y)=>y[0]-x[0]||(y[2]||0)-(x[2]||0)),D=[...new Set(A.filter(isD).map(x=>x[1]))].slice(0,2),s=K.find(k=>h.weather_code[k]>=95&&((h.precipitation_probability[k]??0)>=25||(h.precipitation[k]??0)>0)),o=[...D],bad=BAD[n]||0,hot=x=>/^(Too hot|Hot),/.test(x[1]);
 if(s===K[0]&&!/Thunderstorm|Lightning|Tornado/.test(D.join()))o.push('Thunderstorms');
 if(m!=null)o.push(`WBGT ${num(m)}. ${cap(line(n,foot(id)))}`);else{const q=A.find(hot);if(q)o.push(q[1])}
 if(s>K[0])o.push('Storms after '+hf(h.time[s]));
 {const q=A.find(x=>!isD(x)&&x.w==null&&!/^(After dark|Thunderstorms)/.test(x[1])&&!(s!=null&&/rain/i.test(x[1]))&&(m!=null||!hot(x)));if(q&&(q[0]>bad||q[0]==bad&&!hot(q)))o.push(q[1])}
 if(ok.length<K.length)o.push(m==null?gap(X,K[0]):'No WBGT for part of it');
 return o.join('. ')}

// ---------- on the screen ----------
// the line under the sports on the day board: a number every third hour, and for the hour being read its number on the left and its rule in words
function row(X,k0,n,ids){const V=Array.from({length:n},(_,j)=>wb(X,k0+j)),f=ids.includes('football')?ids.length>1?2:1:0;
 if(V.every(v=>v==null))return {g:'<small>WBGT</small>',p:`<span class="no">${gap(X,k0+Math.floor(n/2))}</span>`};
 const T=[];V.forEach((v,j)=>{const s=v==null?-1:BAD[level(v)],m=T[T.length-1];if(m&&m.s==s)m.b=j+1;else T.push({s,a:j,b:j+1})});
 const L=[...new Set(V.map(v=>v==null?-1:level(v)))];
 return {g:'<small>WBGT</small><b data-g="wb"></b>',p:`<div class="htw">${L.map(q=>`<span class="vt" data-lv="${q}">${q<0?gap(X,k0+V.findIndex(v=>v==null)):dot(q)+cap(line(q,f))}</span>`).join('')}</div>
  <div class="htn" aria-hidden="true">${V.map((v,j)=>j%3==1&&v!=null?`<span style="left:${(j+.5)/n*100}%">${parseFloat(num(v))}</span>`:'').join('')}</div><div class="tk" aria-hidden="true">${T.map(m=>m.s<0?'':`<i class="s${m.s}" style="left:${m.a/n*100}%;width:${(m.b-m.a)/n*100}%"></i>`).join('')}</div>`}}
// fills that line for the hour being read, and returns it in words for the hour slider
function read(el,X,k){const b=el.querySelector('[data-g=wb]');if(!b)return '';const v=wb(X,k),n=v==null?-1:level(v);let t='';b.textContent=v==null?'':num(v);
 el.querySelectorAll('.htw>span').forEach(s=>{const y=+s.dataset.lv==n;s.classList.toggle('on',y);if(y)t=s.textContent});return v==null?'':`, WBGT ${num(v)}: ${t}`}
const swit=(id,note)=>`<button type="button" class="htsw" role="switch" aria-checked="${on}" data-do="act heat ${encodeURIComponent(id)}" data-k="heat"><span><b>Heat rules</b><small>${note}</small></span><i class="rxsw" aria-hidden="true"></i></button>`;
// the part of a sport's sheet: the switch, then each hour with its number and what the rule asks. K: the hours in the time of day picked that are not over
function panel(id,X,K){if(!has(id))return '';const f=foot(id),T=[];
 const top=swit(id,`Practice time${f?', gear':''} and breaks for each hour, by heat, humidity, wind and sun together (WBGT).`);if(!on)return `<div class="hrule">${top}</div>`;
 K.forEach(k=>{const v=wb(X,k),n=v==null?-1:level(v),m=T[T.length-1];if(m&&m.n==n&&m.b==k)m.b=k+1,m.v.push([k,v]);else T.push({n,a:k,b:k+1,v:[[k,v]]})});
 const t=k=>X.w.hourly.time[k],hrs=m=>t(m.b)?hf(t(m.a))+' to '+hf(t(m.b)):'from '+hf(t(m.a)),none=T.every(m=>m.n<0);
 return `<div class="hrule">${top}${none?K.length?`<p class="htno" role="status">${gap(X,K[0])}${/…$/.test(gap(X,K[0]))?'':'. The limits above still count.'}</p>`:'':`<div class="list hrl">${T.map(m=>`<div class="gr">${m.n<0?'<i></i>':dot(m.n)}<b>${hrs(m)}</b><span>${m.n<0?gap(X,m.a)+'.':`<strong>${full(m.n,f)}</strong> WBGT ${m.v.map(([k,v])=>`<span class="htnb">${num(v)} at ${hf(t(k))}</span>`).join(', ')}`}</span></div>`).join('')}</div>`}
  <p class="lead2">Forecast. A meter on the field decides, and it can read a few degrees higher. This is <a href="${RULE}" target="_blank" rel="noopener">Georgia high schools’ rule</a> for practice. Your state or league may differ. It can lower a rating here, never raise it.</p>
  <details><summary>The five levels</summary>${[0,1,2,3,4].map(n=>`<p><b>WBGT ${band(n)}</b><br>${full(n,f)}</p>`).join('')}<p>Over ${num(86)}, have ice towels, ice water to spray and a cold tub ready for anyone who shows signs of heat illness. Take breaks out of the sun, with all the water players want.</p></details></div>`}
// the same switch in Settings
const mark=()=>$('actHt')?.setAttribute('aria-checked',on);
G.HEAT={has,on:id=>on&&has(id),set:v=>{on=!!v;mark()},mark,hour,order,lead,brief,plan,row,read,panel,_:{level,line,full,of}};
})();
