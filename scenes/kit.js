// Scenes: what the drawn looks (Plains, Launch day, First chair, Above the clouds, Isobars and the eight charts) share. Loaded the first time one of them is on; each scene is in its own file beside this one, and the charts share carto.js too.
// It reads the weather and the sun once, in one way, so every scene is cloudy when it is cloudy, wet when it rains and dark at night, and it draws the sky, clouds, rain, snow, fog and lightning they stand under.
// Sizes are in units: an upright screen is 804 units wide (two per point on an iPhone), a wide one is 900 units high. --u is one unit in pixels.
// Only transforms and opacity move, always on elements of their own, and nothing moves with Reduced motion: every moving thing has a resting place (--x) that makes a finished picture.
(()=>{
const H=document.documentElement,box=document.getElementById('scn'),cap=document.getElementById('cap'),SC={},f=n=>+n.toFixed(1);
let key='',next='',run=0,shown='';
// the file and the name a picture goes by: the look, and for the two charts also the paper it is drawn on
const nameOf=()=>{const{look,v}=H.dataset;return window.CHARTS&&CHARTS.includes(look)?look+'-'+v:look};

const DARK=matchMedia('(prefers-color-scheme:dark)');

/* ---- the weather and the sun ---- */
// p dawn (within 45 minutes of sunrise or sunset), day or night; rise true near sunrise; sun 0 at sunrise to 1 at sunset; night 0 at sunset to 1 at sunrise; moon 0 new, .5 full, 1 new
// w clear, partly, cloudy, fog, rain, snow or storm; amt how hard it rains or snows, 0 to 1; cloud %, wind and gust mph, left true when the wind blows things to the left; field the Plains field type
function state(){const p=H.dataset.p,c=window.SCNOW?SCNOW():null,d=new Date(),s={p,w:H.dataset.wx||'partly',look:H.dataset.look,v:H.dataset.v,dark:DARK.matches,calm:H.classList.contains('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches,rise:d.getHours()<12,sun:.4,night:.4,amt:.6,cloud:45,wind:6,gust:9,left:false,temp:60,pres:1015,dir:270,dew:50,
  moon:((d/864e5-10962.6)/29.530588%1+1)%1,field:(window.SCSET||{}).field||'wheat',...c};
 if(p=='day')s.sun=Math.min(.94,Math.max(.06,s.fixed?.42:s.sun));if(p=='dawn')s.sun=s.rise?0:1;if(p=='night'&&s.fixed)s.night=.4;
 return s}
// the screen: W and H in units, hz where the horizon lies, u pixels per unit
function layout(){const w=innerWidth,h=box.offsetHeight||innerHeight,wide=w/h>=.8,HH=wide?900:804*h/w;return{wide,W:f(wide?900*w/h:804),H:f(HH),hz:f(HH*(wide?.64:.613)),u:wide?h/900:w/804}}

/* ---- small tools ---- */
const rnd=s=>()=>(s=s*16807%2147483647)/2147483647; // the same picture every time
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const line=p=>'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L'),poly=p=>line(p)+'Z';
const curve=(p,closed)=>{const n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];let d='M'+f(p[0][0])+' '+f(p[0][1]);for(let i=0;i<(closed?n:n-1);i++){const[a,b,c,e]=[g(i-1),g(i),g(i+1),g(i+2)];d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`}return d+(closed?'Z':'')};
const stops=st=>st.map(s=>`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`).join('');
const lg=(id,st,x1=0,y1=0,x2=0,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`,rg=(id,st,a='')=>`<radialGradient id="${id}" ${a}>${stops(st)}</radialGradient>`;
const el=(cls,css='',html='')=>{const e=document.createElement('div');if(cls)e.className=cls;e.style.cssText=css;if(html)e.innerHTML=html;return e};
const U=n=>`calc(var(--u)*${f(n)})`;
// a drawing that fills the screen and stays still
const full=(L,body,defs='')=>el('scl','',`<svg viewBox="0 0 ${L.W} ${L.H}" preserveAspectRatio="none"><defs>${defs}</defs>${body}</svg>`);
// a drawing of its own size: x,y is its top left corner and w,h its size, in units; the drawing inside uses the box vb, or 0 0 w h. Things that move are made with this.
const part=(x,y,w,h,body,{defs='',vb,cls='',css=''}={})=>el('scp '+cls,`left:${U(x)};top:${U(y)};width:${U(w)};height:${U(h)};${css}`,typeof body=='string'?`<svg viewBox="${vb||`0 0 ${f(w)} ${f(h)}`}"><defs>${defs}</defs>${body}</svg>`:'');
const put=(e,...c)=>{c.forEach(x=>e.append(x));return e};
// how far into its loop something is right now, so a redraw never makes it jump
const at=(t,off=0)=>`${f(-((Date.now()/1e3+off)%t))}s`;
// moves e (made with part, at x 0) across from x0 to x1 in t seconds, over and over; dy how far it climbs or sinks on the way; rest where it stands with Reduced motion; off shifts its start
const fly=(e,{x0,x1,dy=0,t=60,rest=0,off=0})=>{e.classList.add('sfly');for(const[k,v]of[['--a',U(x0)],['--b',U(x1)],['--c',U(dy)],['--x',U(rest)],['--t',f(t)+'s'],['--dl',at(t,off)]])e.style.setProperty(k,v);return e};
// adds a small motion that repeats: bob (up and down), sway (leans, a degrees), spin, pulse (fades), blink (a strobe light). o is where it turns: '50% 100%' is its foot.
const anim=(e,name,{t=6,a=4,o='50% 50%',off=0}={})=>{e.classList.add('s'+name);e.style.setProperty('--t',f(t)+'s');e.style.setProperty('--dl',at(t*2,off));e.style.setProperty('--am',name=='bob'?U(a):a+'deg');e.style.transformOrigin=o;return e};

/* ---- pictures: light maps ---- */
// A picture in this folder holds only how lit each point is (grey) and its shape (alpha). tint() gives it colours, darkest first, so one small file serves every sky. stops: ['#..',...] evenly spread, or [[0..1,'#..'],...]
const PIC={};
const pic=n=>PIC[n]||(PIC[n]=fetch('scenes/'+n+'.webp').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='scenes/'+n+'.webp'})).catch(e=>{delete PIC[n];throw e}));
const lut=c=>{const s=Array.isArray(c[0])?c:c.map((x,i)=>[i/(c.length-1),x]),o=new Uint8Array(768);for(let i=0;i<256;i++){const t=i/255;let k=1;while(k<s.length-1&&s[k][0]<t)k++;const[a,b]=[s[k-1],s[k]],q=Math.max(0,Math.min(1,(t-a[0])/((b[0]-a[0])||1))),x=hex(a[1]),y=hex(b[1]);for(let j=0;j<3;j++)o[i*3+j]=x[j]+(y[j]-x[j])*q}return o};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
// name, colours, the part of the picture to use [x,y,w,h] in its own pixels (all of it when left out), and how many times to repeat it sideways
async function tint(name,colours,{crop,times=1}={}){const i=await pic(name),[x,y,w,h]=crop||[0,0,i.width,i.height],c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true}),o=lut(colours);g.drawImage(i,x,y,w,h,0,0,w,h);
 const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let k=0;k<a.length;k+=4)if(a[k+3]){const v=a[k]*3;a[k]=o[v];a[k+1]=o[v+1];a[k+2]=o[v+2]}g.putImageData(d,0,0);
 const r=canvas(w*times,h),q=r.getContext('2d');for(let k=0;k<times;k++)q.drawImage(c,k*c.width,0);return r}
// a tinted picture placed on the screen
const image=(c,x,y,w,h,cls='',css='')=>put(part(x,y,w,h,null,{cls,css}),c);

/* ---- the sky ---- */
const SKY={'dawn-fair':['#86a9cf','#c7bfd6','#f8cdb6','#ffdcaa'],'dusk-fair':['#7190c8','#c3a9cd','#f6b19a','#ffd092'],'dawn-grey':['#a0a7bc','#bdb8c6','#d6c5c5','#ecd7c6'],'dawn-fog':['#b9bccb','#cfc9d1','#e2d3d0','#f0dfd2'],'dawn-rain':['#8a92a7','#a3a3b3','#b9b0b6','#ccbfb9'],'dawn-snow':['#b0b6ca','#c9c8d6','#dcd4db','#ebdfdb'],'dawn-storm':['#151b27','#272d3b','#403f4b','#64595a'],
 'day-clear':['#4fa8e4','#83c4ef','#bfe1f6','#eef6ea'],'day-fair':['#62b2e6','#93cbee','#c6e4f5','#eaf5f3'],'day-grey':['#aab7c3','#c1cbd3','#d3dbe0','#e3e8e6'],'day-fog':['#bcc6cd','#ced6da','#dce2e4','#e8ebe9'],'day-rain':['#8d9dab','#a5b4bf','#b7c4cc','#c8d2d4'],'day-snow':['#b3bfcf','#c5cfdb','#d5dde6','#e4e9ee'],'day-storm':['#121a22','#1f2c35','#33474b','#55665a'],
 'night-fair':['#0d1433','#18214e','#2a3568','#465187'],'night-grey':['#131930','#1e2742','#2b3555','#3c4668'],'night-fog':['#1b2238','#28314a','#38415d','#4a5370'],'night-rain':['#10162b','#1a213a','#262f4b','#353e5b'],'night-snow':['#1b2340','#293354','#3a4569','#50597e'],'night-storm':['#0b0f1b','#141a2a','#20293b','#313b4e']};
const CL={'dawn-fair':['#c2a0b6','#d9aeb5','#f2c0ab','#ffdab6','#fff0d8'],'dusk-fair':['#a88bb2','#c896ae','#eea896','#ffc89a','#ffe9c2'],'day-fair':['#a9c3da','#c3d7e8','#dfebf5','#f5fafd','#ffffff'],'night-fair':['#1a214c','#232b5a','#2f386b','#414b80','#5b669c'],
 'dawn-grey':['#8f90a7','#a8a2b4','#c0b2bc','#d8c4c4','#eedacf'],'dawn-fog':['#b3b2c1','#c3bdc8','#d3c8cd','#e2d4d2','#f0e1d9'],'dawn-rain':['#7d8299','#918fa4','#a6a1af','#b9b0b6','#cdc1be'],'dawn-snow':['#a2a6bd','#b6b6ca','#cac5d3','#ddd4db','#efe4e2'],'dawn-storm':['#141a25','#1d2330','#292e3b','#383a46','#565257'],
 'day-grey':['#94a4b3','#a9b7c4','#bfcad4','#d3dce3','#e6ecf0'],'day-fog':['#b4c0c8','#c3cdd3','#d1d9dd','#dfe5e7','#ecf0f0'],'day-rain':['#8495a4','#95a5b3','#a7b5c1','#b7c4ce','#cbd5dc'],'day-snow':['#a4b1c3','#b6c2d1','#c8d2de','#dae2ea','#edf1f5'],'day-storm':['#141d26','#1b2730','#25343c','#324449','#4c6165'],
 'night-grey':['#11172c','#192138','#232b47','#2f3857','#3f4968'],'night-fog':['#1b2238','#242c44','#2f3851','#3c4560','#4b5470'],'night-rain':['#0e1426','#151c31','#1e263e','#29324c','#37405a'],'night-snow':['#1d2542','#27304f','#333d60','#424d73','#556189'],'night-storm':['#090d17','#0f1521','#171e2c','#222b3a','#323d4d']};
// which of those sets a sky uses
const mood=s=>{const p=s.p=='dawn'&&!s.rise&&/clear|partly/.test(s.w)?'dusk':s.p;return p+'-'+(s.w=='clear'?p=='day'?'clear':'fair':s.w=='partly'?'fair':s.w=='cloudy'?'grey':s.w)};
// a colour per kind of sky: pick(s,{'day':..,'day-rain':..}) takes the closest name there is, from day-rain to day-grey to day
const near1=(m,n)=>{let[p,w]=n.split('-');const a=p=='dusk'?'dawn':p;for(const k of[n,w=='clear'&&p+'-fair',/rain|snow|fog/.test(w)&&p+'-grey',a+'-'+w,w=='clear'&&a+'-fair',/rain|snow|fog/.test(w)&&a+'-grey',w=='storm'&&a!='night'&&'day-storm',p,a,'day'])if(k&&m[k]!=null)return m[k]};
const pick=(s,m)=>near1(m,mood(s));
const skyCols=s=>near1(SKY,mood(s));
// where the sun or moon stands, from the time of day: across the sky from left to right, highest in the middle
function sunAt(s,L,{x0=L.wide?.36:.34,x1=L.wide?.60:.80,top=.30}={}){const t=s.sun;return[f(L.W*(x0+(x1-x0)*t)),f(L.hz-34-(L.hz*(1-top)-34)*Math.sin(Math.PI*t)**.8)]}
function moonAt(s,L,{x0=L.wide?.43:.62,x1=L.wide?.56:.84,top=.24}={}){const t=Math.min(1,Math.max(0,s.night));return[f(L.W*(x0+(x1-x0)*t)),f(L.hz*(top+.14*(1-Math.sin(Math.PI*t))))]}
function moonSvg(q,ph){const lit=(1-Math.cos(ph*2*Math.PI))/2,wax=ph<.5,k=f(q*Math.abs(1-2*lit)),big=lit>.5; // the lit side: a half circle, and an edge that bulges out or in
 const d=`M0 ${-q}A${q} ${q} 0 0 ${wax?1:0} 0 ${q}A${k} ${q} 0 0 ${big==wax?1:0} 0 ${-q}Z`;
 return`<circle r="${q}" fill="#2c3563"/><path d="${d}" fill="#f6efd2"/><clipPath id="mnc"><path d="${d}"/></clipPath><g fill="#d9cfb0" opacity=".75" clip-path="url(#mnc)"><circle cx="${f(-q*.3)}" cy="${f(-q*.22)}" r="${f(q*.2)}"/><circle cx="${f(q*.1)}" cy="${f(q*.36)}" r="${f(q*.15)}"/><circle cx="${f(q*.3)}" cy="${f(-q*.4)}" r="${f(q*.12)}"/></g>`}
const ATLAS=[[0,0,749,300],[0,304,662,258],[666,304,567,230],[0,566,477,192],[481,566,395,151],[880,566,306,123],[0,762,227,78],[231,762,176,62]]; // eight clouds, large to small, 1.5 pixels a unit
// fair-weather clouds: which one, middle and base (0 to 1 of the screen and of the sky), size
const TALL=[[7,.10,.597,.9],[7,.87,.603,1.1],[7,.67,.590,.9],[6,.42,.522,1],[5,.96,.528,.9],[5,.05,.485,1],[4,.70,.438,.95],[3,.31,.366,.95],[3,1,.347,1],[2,.04,.233,1],[1,.65,.220,1]],
 WIDE=[[7,.08,.72,.8],[7,.30,.75,.9],[7,.55,.73,.7],[6,.72,.70,.9],[6,.92,.72,.8],[6,.44,.62,.8],[5,.18,.58,.8],[5,.80,.55,.8],[4,.62,.47,.8],[4,.02,.44,.8],[3,.36,.38,.75],[3,.95,.33,.8],[2,.16,.25,.75],[1,.70,.20,.75]];
// The sky as a list of layers, back to front: colour, stars, sun or moon, clouds. o.sun and o.moon change where they stand (see sunAt), o.low is how far down a grey sky hangs (0 to 1 of the sky), o.few leaves out this many of the lowest clouds, o.cols other sky colours, o.clouds false for none.
async function sky(s,L,o={}){const c=o.cols||skyCols(s),m=mood(s),out=[],r=rnd(9),fair=/clear|partly/.test(s.w);
 out.push(top(el('scl','',''),1));out[0].style.background=`linear-gradient(${c[0]},${c[1]} ${f(L.hz/L.H*36)}%,${c[2]} ${f(L.hz/L.H*72)}%,${c[3]} ${f(L.hz/L.H*100)}%)`;
 if(s.p=='night'&&fair){let a='',b='';for(let i=0;i<(L.wide?260:190);i++){const y=r()**1.3*L.hz*.84,e=`<circle cx="${f(r()*L.W)}" cy="${f(y)}" r="${f(.7+r()**4*2)}" opacity="${f(.25+r()*.6*(1-y/L.hz*.6))}"/>`;i%6?a+=e:b+=e}out.push(top(full(L,`<g fill="#e9ecff">${a}</g>`),1),top(anim(full(L,`<g fill="#fff">${b}</g>`),'pulse',{t:5}),1));
  const[x,y]=o.moonXY||moonAt(s,L,o.moon),q=L.wide?26:30;out.push(top(el('scp',`left:${U(x-190)};top:${U(y-190)};width:${U(380)};height:${U(380)};background:radial-gradient(closest-side,rgba(239,234,255,.5),rgba(207,210,255,.24) 20%,transparent)`),1),top(part(x-q,y-q,q*2,q*2,moonSvg(q,s.moon),{vb:`${-q} ${-q} ${q*2} ${q*2}`}),1))}
 if(s.p!='night'&&fair){const[x,y]=o.sunXY||sunAt(s,L,o.sun),d=s.p=='dawn',R=d?420:250,g=d?s.rise?'rgba(255,246,218,1),rgba(255,233,182,.8) 14%,rgba(255,214,164,.36) 44%,transparent':'rgba(255,240,206,1),rgba(255,214,150,.8) 14%,rgba(255,178,128,.38) 44%,transparent':'#fffef4,#fffef4 10%,rgba(255,251,224,.94) 13%,rgba(255,249,216,.42) 28%,transparent';
  out.push(top(el('scp',`left:${U(x-R)};top:${U(y-R)};width:${U(R*2)};height:${U(R*2)};background:radial-gradient(closest-side,${g})`),y-R<150));if(d)out.push(el('scp',`left:${U(x-44)};top:${U(y-44)};width:${U(88)};height:${U(88)};border-radius:50%;background:#fffaf0`))}
 if(o.clouds===false)return out;const pal=near1(CL,m);
 if(s.w=='clear'){const n=L.wide?[[7,.24,.86,.7],[7,.52,.90,.55],[7,.80,.87,.65]]:[[7,.36,.905,.6],[7,.62,.92,.5],[7,.52,.88,.4]];return out.concat(await fleet(s,L,n,pal,o))}
 if(s.w=='partly')return out.concat(await fleet(s,L,(L.wide?WIDE:TALL).slice(o.few||0).filter((_,i)=>s.cloud>34||i%2==0),pal,o));
 // a grey sky: one long picture that repeats, drifting on the wind
 const low=L.hz*(o.low||(L.wide?.72:.64)),k=Math.max(L.wide?.82:1,(low+12)/700),tw=1400*k,th=700*k,n=s.calm&&L.W<=tw?1:Math.ceil(L.W/tw)+1,im=await tint('ceiling',pal,{times:n}),t=tw/(2.4+s.wind*.22),e=top(image(im,0,low-th,tw*n,th),1);
 out.push(s.left?fly(e,{x0:0,x1:-tw,t}):fly(e,{x0:-tw,x1:0,t}));
 if(s.w=='storm')out.push(...await lit(s,L,low,th,k));return out}
async function fleet(s,L,list,pal,o){const lo=s.p=='dawn'?'clouds-lo':'clouds-hi';return Promise.all(list.map(async([i,x,y,z],n)=>{const a=ATLAS[i],w=a[2]/1.5*z*(L.wide?.86:1),h=a[3]/1.5*z*(L.wide?.86:1),far=y**1.5,hazy=near1(SKY,mood(s))[3],c=await tint(lo,pal.map(q=>mix(q,hazy,.42*far)),{crop:a}),yy=L.hz*y-h,v=(1.6+s.wind*.16)*(1.5-y)*1.6,span=L.W+w+80,t=span/v,rest=L.W*x-w/2,e=image(c,0,yy,w,h);
 // it starts from its place in the finished picture and carries on round
 return top(s.left?fly(e,{x0:L.W+40,x1:-w-40,t,rest,off:(L.W+40-rest)/v}):fly(e,{x0:-w-40,x1:L.W+40,t,rest,off:(rest+w+40)/v}),yy<130)}))}
// under a thunderstorm part of the cloud lights up from inside, together with the strikes (see bolts)
async function lit(s,L,low,th,k){const w=(L.wide?205:290)*k,x=L.W*(L.wide?.48:.86),y=low-th*(L.wide?.46:.36),S=1.25/k,c=await tint('ceiling',[[0,'#3c4c50'],[.4,'#7d8c80'],[.7,'#cfd2b0'],[1,'#fdf9dc']],{times:Math.max(1,Math.ceil((x+w)*S/1750))}),q=canvas(w*2*1.25,w*2*1.25),g=q.getContext('2d'),R=q.width/2;g.drawImage(c,(x-w)*S,(y-w-(low-th))*S,w*2*S,w*2*S,0,0,q.width,q.height);
 g.globalCompositeOperation='destination-in';const a=g.createRadialGradient(R,R,0,R,R,R);a.addColorStop(0,'rgba(0,0,0,.95)');a.addColorStop(.3,'rgba(0,0,0,.6)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,q.width,q.height);
 const e=image(q,x-w,y-w,w*2,w*2,'sflash');e.style.setProperty('--t','11s');e.style.setProperty('--dl',at(11));e.style.setProperty('--o','1');return[top(e,y-w<130)]}
// lightning from the cloud to the ground: two strikes that take turns, one every five seconds or so. x,x2 are where they meet the horizon (0 to 1 of the width); y1 the ground, in units. glow is how wide the light around them is (0 to 1). With Reduced motion the first one stands still.
function bolts(s,L,{x=.73,x2=.30,y0=L.hz*(L.wide?.44:.52),y1=L.hz+4,glow=1}={}){if(s.w!='storm')return[];
 return[[x,11,0,5,1],[x2,11,5.6,23,0]].map(([q,t,off,seed,o])=>{const r=rnd(seed*7919),w=420,h=y1-y0,n=12,p=[];for(let i=0;i<=n;i++){const v=i/n;p.push([w/2+70-90*v+(i&&i<n?(r()-.5)*56:0),v*h+(i&&i<n?(r()-.5)*h*.03:0)])}
  const side=(i,dx,len,m)=>{const a=[p[i]];for(let j=1;j<=m;j++){const v=j/m;a.push([p[i][0]+dx*v+(r()-.5)*26,p[i][1]+len*h*v+(r()-.5)*12])}return line(a)},c1=side(4,130,.30,6),c2=side(6,-128,.34,6);
  const b=[[28,.10],[14,.24],[6,1]].map(([z,a])=>`<g fill="none" stroke="${z>6?'#fff3b8':'#fffdf0'}" stroke-opacity="${a}" stroke-linejoin="round" stroke-linecap="round"><path d="${line(p)}" stroke-width="${z}"/><path d="${c1}" stroke-width="${z*.5}"/><path d="${c2}" stroke-width="${z*.45}"/></g>`).join('');
  const e=part(L.W*q-w/2,y0,w,h,`<ellipse cx="${w/2+28}" cy="${h*.46}" rx="${w*.5*glow}" ry="${h*.5}" fill="url(#bg${seed})"/>`+b,{defs:rg('bg'+seed,[[0,'#fff7cf',.55],[.4,'#eee6ae',.2],[1,'#c8cf9a',0]]),cls:'sflash'});
  e.style.setProperty('--t',t+'s');e.style.setProperty('--dl',at(t,t-off));e.style.setProperty('--o',o);return e})}

/* ---- rain, snow and fog ---- */
const DOTS={};
function tile(kind,seed,n,w,h){const k=kind+seed+n;if(DOTS[k])return DOTS[k];const c=canvas(w*1.5,h*1.5),g=c.getContext('2d'),r=rnd(seed);g.scale(1.5,1.5);
 for(let i=0;i<n;i++){const x=r()*w,y=r()*h;for(const oy of[0,-h])for(const ox of[0,-w]){if(kind=='rain'){const l=26+i*37%40;g.lineWidth=i%3?1.6:2.7;g.lineCap='round';g.strokeStyle=`rgba(255,255,255,${i%3?.62:.75})`;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox,y+oy+l);g.stroke()}else{const z=1.6+((i*53)%100/100)**2.6*(kind=='flake'?6.4:3);g.fillStyle=`rgba(255,255,255,${z>4.4?.8:.95})`;g.beginPath();g.arc(x+ox,y+oy,z,0,7);g.fill()}}}
 return DOTS[k]=c.toDataURL()}
// falling rain (rain, storm) or snow, in two depths. Put it last, or before things that stand very close. Its slant and speed follow the wind.
function fall(s,L){const wet=s.w=='rain'||s.w=='storm',sn=s.w=='snow';if(!wet&&!sn)return[];const w=500,h=620,a=Math.max(-1,Math.min(1,s.wind/34))*(s.left?1:-1),amt=s.w=='storm'?Math.max(.7,s.amt):s.amt;
 const one=(n,seed,t,z,op)=>{const e=el('sfall',`background-image:url(${tile(wet?'rain':z>1?'flake':'dot',seed,Math.round(n*(.45+.75*amt)),w,h)});background-size:${U(w*z)} ${U(h*z)};height:${U(L.H+h*z)};opacity:${op}`);e.style.setProperty('--h',U(h*z));e.style.setProperty('--t',f(t)+'s');e.style.setProperty('--dl',at(t));const o=el('scl sfo',`transform:skewX(${f(a*(wet?22:16))}deg)`);o.append(e);return top(o,1)};
 return wet?[one(46,77,s.w=='storm'?1.1:1.5,.8,(s.p=='night'||s.w=='storm')?.28:.52),one(30,31,s.w=='storm'?.8:1.05,1.25,(s.p=='night'||s.w=='storm')?.34:.60)]:[s.p=='night'&&el('scl',`background:linear-gradient(transparent ${L.wide?12:f(L.hz/L.H*100)}%,rgba(14,20,50,.30) ${L.wide?36:f(L.hz/L.H*100+6)}%)`),one(95,91,21,.8,s.p=='night'?.32:.85),one(60,47,13,1.25,s.p=='night'?.28:.95)]}
// fog over the land: a veil that is thickest at the horizon, and banks that drift through it. amt 0 to 1; y the middle of it, in units. Put it in front of what should fade and behind what is near.
function fog(s,L,{y=L.hz,amt=1}={}){const c=hex(near1({'dawn':'#f3e4dc','day':'#eef1f0','night':'#59627e'},s.p)).join(),v=el('scl',`opacity:${amt};background:linear-gradient(transparent ${f((y-L.H*.26)/L.H*100)}%,rgba(${c},.80) ${f((y-L.H*.03)/L.H*100)}%,rgba(${c},.62) ${f((y+L.H*.05)/L.H*100)}%,transparent ${f((y+L.H*.34)/L.H*100)}%)`);
 return[v,...[[.1,-40,190,1,0],[.62,30,230,1.2,70],[.35,96,170,1.5,120]].map(([x,dy,t,z,off],i)=>{const w=760*z,h=130*z;return fly(el('scp',`left:0;top:${U(y+dy-h/2)};width:${U(w)};height:${U(h)};opacity:${amt*.8};background:radial-gradient(closest-side,rgba(${c},.95),rgba(${c},.5) 45%,transparent)`),{x0:i%2?L.W:-w,x1:i%2?-w:L.W,t,rest:L.W*x-w*.3,off})})]}

/* ---- the words that say it is a drawing ---- */
// The charts and Isobars look like maps of the real weather, so a small label in the corner above the tab bar says that they are drawn. It stands over the page, not in the picture, so no card covers it. The other scenes are plainly pictures and have none.
const NOTE={chart:s=>/rain|snow|storm/.test(s.w)?['Drawn, not radar.','Not for navigation']:['Drawn.','Not for navigation'],sea:()=>['Drawn.','Not for navigation'],iso:()=>['Drawn, not the','real pressure map']};
const tell=s=>{let e=document.getElementById('scnote');const t=NOTE[s.look]?.(s);if(!t)return e?.remove();if(!e){e=el('');e.id='scnote';e.setAttribute('aria-hidden','true');document.body.append(e)}if(e.textContent!=t.join(' '))e.replaceChildren(...t.flatMap((x,i)=>{const b=document.createElement('span');b.textContent=x;return i?[' ',b]:[b]}))};

/* ---- putting a scene on the page ---- */
// marks a layer that reaches the top of the screen, so it is drawn once more behind the iPhone's clock (see #cap in app.css)
function top(e,yes){if(yes)e.dataset.cap=1;return e}
// a copy of a layer, with only the top of its pictures
function twin(e){const c=e.cloneNode(true),a=e.querySelectorAll('canvas');c.querySelectorAll('canvas').forEach((x,i)=>{const o=a[i];x.width=o.width;x.height=o.height;x.getContext('2d').drawImage(o,0,0)});return c}
const K={rnd,f,mix,stops,line,poly,curve,lg,rg,el,U,full,part,put,fly,anim,at,pic,tint,image,canvas,top,mood,pick,skyCols,sky,fleet,bolts,fall,fog,sunAt,moonAt,moonSvg,ATLAS};
async function show(force){const look=nameOf(),d=SC[look];if(shown&&shown!=look){shown='';clear()}if(!H.dataset.scn||!d)return;const s=state(),L=layout();
 // redrawn only when something it shows has changed
 const k=JSON.stringify([look,s.p,s.w,s.rise,Math.round(s.sun*24),Math.round(s.night*12),Math.round(s.amt*4),Math.round(s.cloud/20),Math.round(s.wind/5),Math.round(s.gust/8),Math.round(s.pres/4),s.left,s.field,s.calm,CHARTS.includes(s.look)&&[s.dark,Math.round(s.dir/15),Math.round(s.temp),Math.round(s.dew),K.carto&&Math.round(K.carto.pushed()/4)],L.wide,Math.round(L.W/12),Math.round(L.H/24),Math.round(L.u*50)]);
 if((k==key||k==next)&&!force)return;const my=++run;next=k;let ls;
 await new Promise(r=>document.hidden?setTimeout(r):requestAnimationFrame(()=>setTimeout(r))); // the forecast's words are on the screen before the picture is drawn
 if(my!=run)return;try{ls=(await d.build(K,s,L)).flat().filter(Boolean)}catch(e){if(my==run)key=next='';if(e)console.warn('scene',e);return}
 if(my!=run||nameOf()!=look)return;key=k;next='';shown=look;for(const e of[box,cap.firstElementChild])e.style.setProperty('--u',L.u+'px');box.replaceChildren(...ls);tell(s);
 let c=cap.querySelector('.scc');if(!c){c=el('scc');cap.firstElementChild.append(c)}c.replaceChildren(...(cap.offsetHeight?ls.filter(e=>e.dataset.cap).map(twin):[]));H.dataset.drawn=k}
const clear=()=>{key=next='';box.replaceChildren();cap.querySelector('.scc')?.remove();document.getElementById('scnote')?.remove()};
DARK.addEventListener('change',()=>show()); // Sectional and Harbor follow the phone's light or dark setting
let rs=0;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>show(),180)});
window.SCN={reg:(n,d)=>{SC[n]=d;if(nameOf()==n)show()},has:n=>!!SC[n],show,off:()=>{run++;key=next=shown='';clear()},kit:K,state,layout};
})();
