// First chair: a two-seat chairlift running up to its top station, with one close peak right behind it. The sky, rain, snow, fog and lightning come from kit.js.
// Riders go up and empty chairs come back. The lift stands still and empty in a thunderstorm or a very strong wind, as real ones do; at night the chairs run empty while a groomer works the snow.
(()=>{
// Colours for each kind of sky. a, b snow in light and lower down; sh snow in shade; pi groomed snow, co its ribs; tr tracks; p1, p2 firs, cp, cs the snow on them; fa, fb far woods; st, sl steel; ro rope; wd, we the hut; gl its windows; ms, mr snow and rock on the peak, darkest first; hz haze at its foot
const day={a:'#ffffff',b:'#dce9f7',sh:'#c7daef',pi:'#f3f8fe',co:'#cbdcef',tr:'#a4c0df',p1:'#3b6d74',p2:'#2f5c66',cp:'#ffffff',cs:'#cfe0f2',fa:'#86adbf',fb:'#b0cddb',st:'#40566b',sl:'#71899f',ro:'#50677c',wd:'#8d6250',we:'#744d40',gl:'#e4f1f8',ms:['#a5c1e4','#bfd5ee','#dfebf8','#f6fafe','#ffffff'],mr:['#7d95b2','#8fa5be','#a9bacf','#c0ccdb'],hz:'#dcebf7'},
dawn={a:'#fdeae5',b:'#d5c5e6',sh:'#c0afdc',pi:'#fde5de',co:'#dcc2da',tr:'#b39ecd',p1:'#5f5b96',p2:'#4f4a84',cp:'#ffe3d8',cs:'#c9b8df',fa:'#a196ca',fb:'#c3b2d8',st:'#4a4576',sl:'#7d73a6',ro:'#554f82',wd:'#855a80',we:'#6b476f',gl:'#ffe0a8',ms:['#9793cd','#aaa1d5','#ccaed5','#f4bcbf','#ffccad','#ffe4c4'],mr:['#8580b6','#9a87b4','#c493ab','#eaa39c'],hz:'#f0d3dd'},
dusk={a:'#fde0d0',b:'#cbb0d8',sh:'#b397cc',pi:'#fddcc9',co:'#d8b5cf',tr:'#a98fc4',p1:'#54497f',p2:'#453b6f',cp:'#ffd6bd',cs:'#bfa3d2',fa:'#957fb6',fb:'#c0a0c6',st:'#433968',sl:'#7c6797',ro:'#4e4474',wd:'#8a4f68',we:'#6d3e5c',gl:'#ffdc98',ms:['#9d94cb','#ab98cd','#cf9fc0','#f6ae9f','#ffc48e','#ffdfaa'],mr:['#8e84b8','#9f80ae','#c98397','#ef9781'],hz:'#f3c6bd'},
night={a:'#5464a1',b:'#36447a',sh:'#2f3c70',pi:'#5a6aa6',co:'#45548e',tr:'#33416f',p1:'#121b3e',p2:'#0d1533',cp:'#6777b1',cs:'#3d4b82',fa:'#25316a',fb:'#32407b',st:'#101836',sl:'#2f3b70',ro:'#8390c4',wd:'#29224a',we:'#1d1839',gl:'#ffdc94',ms:['#2b386f','#3c4b86','#5666a3','#7785c0','#98a5d6'],mr:['#1a2350','#232e60','#313d74','#424f88'],hz:'#3c4a83'},
grey={a:'#eef2f6',b:'#d0dae4',sh:'#c1cdd9',pi:'#e6ecf2',co:'#c6d1dc',tr:'#abb9c8',p1:'#4a6973',p2:'#3d5a65',cp:'#f7fafc',cs:'#d0dae4',fa:'#93a7b5',fb:'#b2c0cb',st:'#46586a',sl:'#74879a',ro:'#5a6c7c',wd:'#7f6458',we:'#675047',gl:'#ffe6b4',ms:['#b2c0cf','#c0ccd8','#d0d9e2','#dee5eb','#e9eef2'],mr:['#8193a5','#8c9dae','#99a9b8','#a7b5c2'],hz:'#d6dfe6'},
storm={a:'#4c5c67',b:'#313f48',sh:'#303f48',pi:'#50606b',co:'#3e4e58',tr:'#2f3e47',p1:'#14232a',p2:'#0f1b21',cp:'#74868f',cs:'#42545d',fa:'#22323a',fb:'#2f4148',st:'#0d171d',sl:'#33434c',ro:'#5b6b74',wd:'#1e2b31',we:'#162026',gl:'#ffdf95',ms:['#22323b','#2f414a','#3f525b','#51656f','#667a84'],mr:['#121d25','#19272f','#22323b','#2d3f48'],hz:'#3a4c54'};
const J={j1:'#e4574f',j2:'#1f8f9e',j3:'#7b57b8',j4:'#f0a93a',h1:'#ffffff',h2:'#2f4358',b1:'#f5b63d',b2:'#7b57b8',lg:'#3b4f66',lh:'#2f4055',gg:'#ff8a5c'};
let live=[];
// The chairs are moved from here, not by a style, so the style that stops all movement can't reach them: when Motion is changed in Settings or on the phone, the scene is drawn again.
const root=document.documentElement,again=()=>{if(root.dataset.look=='chair')SCN.show()};let was=root.classList.contains('calm');
matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',again);new MutationObserver(()=>{const n=root.classList.contains('calm');if(n!=was){was=n;again()}}).observe(root,{attributes:true,attributeFilter:['class']});

SCN.reg('chair',{async build(k,s,L0){
 const{f,curve,line,poly,mix,pick,lg,rg,part,put}=k,{W,H,u}=L0,wide=L0.wide||H<1250,cx=W*(.5+.1*Math.min(1,Math.max(0,(1250-W)/250))),fair=/clear|partly/.test(s.w),nt=s.p=='night',wet=s.w=='rain',sn=s.w=='snow',st=s.w=='storm',fog=s.w=='fog',halt=st||s.gust>45,crew=!nt&&!halt,r=k.rnd(29);
 // An upright phone is laid out for a horizon at 1071 whatever its height, since the app's words count from the top. Computers, and tablets either way up, get the wide drawing, laid out from the middle of the page (cx), or a little right of it where the page is narrow and its words take up the left.
 const oy=wide?0:Math.max(-70,L0.hz-1071)*Math.min(1,Math.max(0,(1420-H)/170)),L={...L0,wide,hz:wide?576:f(1071+oy)};
 // ---- colours: a set for the sky, then a veil of the weather's own grey over it, thicker on the peak than on what is near
 let P=st&&!nt?storm:nt?night:fair?(s.p=='dawn'?s.rise?dawn:dusk:day):grey;
 const V=pick(s,{day:0,dawn:0,dusk:0,night:0,'day-grey':0,'day-fog':['#dfe5e8',.10,.64],'day-rain':['#8b9cab',.34,.40],'day-snow':['#cbd5e0',.12,.52],'day-storm':0,
  'dawn-grey':['#d9bfc6',.38,.34],'dawn-fog':['#ead9d6',.34,.66],'dawn-rain':['#9f95a8',.46,.52],'dawn-snow':['#dccfd9',.34,.62],'dawn-storm':['#3b3440',.34,.34],
  'night-grey':['#27304f',.34,.40],'night-fog':['#3c4660',.26,.62],'night-rain':['#20294a',.44,.52],'night-snow':['#3b4670',.22,.52],'night-storm':['#141b2c',.52,.58]});
 const veil=(v,c,t)=>Array.isArray(v)?v.map(q=>mix(q,c,t)):mix(v,c,t);
 if(V)P=Object.fromEntries(Object.entries(P).map(([n,v])=>[n,veil(v,V[0],/^(ms|mr|hz)$/.test(n)?V[2]:/^f[ab]$/.test(n)?(V[1]+V[2])/2:n=='gl'?0:V[1])]));
 const C=Object.fromEntries(Object.entries(J).map(([n,v])=>[n,mix(v,P.st,s.p=='dawn'?.16:fair?0:.14)]));
 // ---- which side the light comes from: the sun early or late in the day, the moon at night
 const SX=wide?cx-34:574,SY=wide?98:550+oy,z=wide?.82:1;                              // the summit, and the size of the peak
 const right=nt?true:s.p=='dawn'?!s.rise:s.sun>.62,low=fair&&(nt||s.p=='dawn'||s.sun<.2||right),lt=right?-1:1; // lt 1: lit from the left
 // ---- the sky
 const L2=wide?{...L,hz:f(L.hz*.80)}:L,o=wide?{sun:s.p=='dawn'?{x0:.02,x1:.98}:0,moon:{x0:(cx+116)/W,x1:(cx+142)/W,top:.18}}:{sun:s.p=='dawn'?{x0:-.03,x1:1.03}:{x0:.40,x1:.84,top:.27},moon:{x0:.77,x1:.83,top:.25}};
 const windy=s.wind>=14||s.gust>=24;o.few=(wide?nt?8:7:5)+(windy?2:0);
 if(s.w=='clear')o.clouds=false;
 if(wide&&!nt&&s.p!='dawn'){const t=s.sun;o.sunXY=[t>.62?cx+70+130*t:cx-212+100*t,L2.hz-34-(L2.hz*.75-34)*Math.sin(Math.PI*t)**.8]} // on either side of the peak, never behind it
 const sky=await k.sky(s,L2,o),side=cx>690,bx=side?Math.max(4,cx-716):cx-196,bolts=wide?k.bolts(s,L,{x:bx/W,x2:side?Math.min(.975,(cx+660)/W):(cx+130)/W,y0:side?96:56,y1:384}):[k.bolts(s,L,{x:.885,y0:L.hz*.43,y1:L.hz*.72})[0],k.bolts(s,L,{x2:.13,y0:634+oy,y1:884+oy})[1]];
 if(st&&sky.at(-1).classList.contains('sflash')){ // the cloud that lights up belongs where the first strike comes from: at the left edge of a wide page, and at the right of a phone, clear of the words
  sky.pop();const c=await k.tint('ceiling',[[0,'#3c4c50'],[.4,'#7d8c80'],[.7,'#cfd2b0'],[1,'#fdf9dc']],{times:2}),m=wide?.82:1,S=1.25/m,lo=wide?L2.hz*.72:L.hz*.64,w=290,x=wide?bx+50:W*.95,y=wide?150:lo-215,e=k.canvas(w*2*S,w*2*S),g=e.getContext('2d'),R=e.width/2;g.drawImage(c,(x+1400*m-w)*S,(y-w-(lo-700*m))*S,w*2*S,w*2*S,0,0,e.width,e.height);
  g.globalCompositeOperation='destination-in';const a=g.createRadialGradient(R,R,0,R,R,R);a.addColorStop(0,'rgba(0,0,0,.95)');a.addColorStop(.3,'rgba(0,0,0,.6)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,e.width,e.height);
  const i=k.image(e,x-w,y-w,w*2,w*2,'sflash');i.style.setProperty('--t','11s');i.style.setProperty('--dl',k.at(11));i.style.setProperty('--o','1');sky.push(k.top(i,1))}
 // ---- the peak: a picture of its light in two sets of colours, snow, and rock over it where the rock mask says
 const K=1.3,ih=704,x0=wide?0:Math.round((760+167.5-SX)*K),iw=wide?2366:Math.round(W*K)+2,pn=low?'chair-low':'chair-peak',ly=low&&right?ih:0;
 const crop=[x0,ly,iw,ih],pk=await k.tint(pn,P.ms,{crop}),rk=await k.tint(pn,P.mr,{crop}),mk=await k.tint('chair-peak',['#000000','#000000'],{crop:[x0,ih,iw,ih]});
 {const g=rk.getContext('2d');g.globalCompositeOperation='destination-in';g.drawImage(mk,0,0);const q=pk.getContext('2d');q.globalAlpha=sn?.62:1;q.drawImage(rk,0,0)}
 const peak=k.image(pk,wide?SX-927.5*z:0,SY,iw/K*z,ih/K*z);if(fog)peak.style.opacity=.7;

 // ---- the lift: two ropes over your shoulder to the wheel at the top. q is how near a point is (.262 at the station), side 0 the way up and 1 the way back
 const G=wide?{x:cx-713,y:540,ax:2263,ay:784,g:240,s:1.16}:{x:33,y:1242+oy,ax:1059,ay:1294,g:270,s:1.62},Q0=.262,at=(q,b=0)=>[G.x+(G.ax+G.g*b)*q,G.y-G.ay*q],exit=b=>(W-G.x+6)/(G.ax+G.g*b-75*G.s);
 const rope=b=>{const[a,c]=[at(Q0,b),at(exit(b)+.12,b)],l=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=(a[1]-c[1])/l,ny=(c[0]-a[0])/l,w0=.75,w1=1.7;return poly([[a[0]-nx*w0,a[1]-ny*w0],[c[0]-nx*w1,c[1]-ny*w1],[c[0]+nx*w1,c[1]+ny*w1],[a[0]+nx*w0,a[1]+ny*w0]])};

 // ---- a fir with snow on its boughs, tier over tier: the snow of every tier first, then the dark hems that hang out under it, which lie over the snow of the tier below
 const bare=wet?.25:sn?.07:.13,fir=(x,y,h,seed)=>{const q=k.rnd(seed*97+5),n=Math.max(5,Math.min(7,Math.round(h/18))),w=h*.24,e=p=>f(p[0])+' '+f(p[1]),back=a=>a.slice().reverse().map(e).join('L');let T=`M${f(x-h*.018)} ${f(y+h*.01)}V${f(y-h*.2)}H${f(x+h*.018)}V${f(y+h*.01)}Z`,S='',D='',h1='',h2='';
  for(let i=n;i>0;i--){const t=i/n,yb=y-h*.07-(1-t)*h*.80,ww=w*(t**.85)*(.9+q()*.2),th=h*.30*(.55+.45*t),ap=yb-th,m=Math.max(3,Math.round(2+t*4)),pt=[],sp=[];
   for(let j=0;j<=m*2;j++){const v=j/(m*2)*2-1,a=Math.abs(v),py=yb-(1-a)*th*.12+(j%2?-h*.020:h*.012)+q()*h*.012-(a>.95?h*.012:0);pt.push([x+v*ww,py]);sp.push([x+v*ww*.87,py-th*bare*(1-a**3)*(.85+q()*.3)-h*.004])}
   const side=(r,b,c)=>`Q${f(x+r*b*.35)} ${f(ap+(c-ap)*.62)} ${f(x+r*b)} ${f(c)}`,all=(a,b)=>`M${f(x)} ${f(ap)}${side(1,b,a[m*2][1])}L${back(a)}Q${f(x-b*.35)} ${f(ap+(a[0][1]-ap)*.62)} ${f(x)} ${f(ap)}Z`;
   T+=all(pt,ww);S+=all(sp,ww*.87);D+=lt>0?`M${f(x)} ${f(ap)}${side(1,ww*.87,sp[m*2][1])}L${back(sp.slice(m))}Z`:`M${f(x)} ${f(ap)}${side(-1,ww*.87,sp[0][1])}L${sp.slice(0,m+1).map(e).join('L')}Z`;
   const hem=(a,b)=>`M${pt.slice(a,b).map(e).join('L')}L${back(sp.slice(a,b))}Z`;h1+=lt>0?hem(0,m+1):hem(m,m*2+1);h2+=lt>0?hem(m,m*2+1):hem(0,m+1)}
  return`<path d="M${f(x-h*.02)} ${f(y-h*.012)}Q${f(x+lt*h*.30)} ${f(y-h*.04)} ${f(x+lt*h*.52)} ${f(y+h*.022)}Q${f(x+lt*h*.22)} ${f(y+h*.05)} ${f(x-lt*h*.10)} ${f(y+h*.025)}Z" fill="${P.sh}" opacity=".8"/><path d="${T}" fill="${P.p2}"/><path d="${S}" fill="${P.cp}"/><path d="${D}" fill="${P.cs}"/><path d="${h1}" fill="${P.p1}"/><path d="${h2}" fill="${P.p2}"/>`};
 const woods=(list,seed)=>list.map(([x,y,h],i)=>fir(x,y,h,seed+i)).join('');
 // far woods: plain pointed shapes in two rows
 const spruce=(x,y,h)=>{const w=h*.20;let l='',rr='';for(let i=1;i<=4;i++){const t=i/4,yy=y-h*(1-t),b=w*t;rr+=`L${f(x+b)} ${f(yy)}L${f(x+b*.62)} ${f(yy-h*.02)}`;l=`L${f(x-b*.62)} ${f(yy-h*.02)}L${f(x-b)} ${f(yy)}`+l}return`M${f(x)} ${f(y-h)}${rr}${l}Z`.replace(/L[^L]+Z$/,'Z')};

 // ---- the ground
 const crest=wide?[[-1140,322],[-960,346],[-780,378],[-620,390],[-470,386],[-330,378],[-215,362],[-150,350],[-90,346],[-20,352],[60,380],[180,414],[330,434],[480,440],[620,430],[780,402],[960,358],[1140,326]].map(([x,y])=>[x+cx,y]):[[-30,1014],[90,1000],[190,970],[262,934],[320,920],[392,920],[446,936],[520,972],[620,1006],[720,1024],[834,1030]].map(([x,y])=>[x,y+oy]);
 const cy=x=>{for(let i=1;i<crest.length;i++)if(x<=crest[i][0]){const[a,b]=[crest[i-1],crest[i]],t=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*(t*t*(3-2*t))}return crest.at(-1)[1]};
 const[sx,sy]=at(Q0),gz=wide?.86:1,mx=(sx+at(Q0,1)[0])/2;                             // the station: where the ropes end, and its size
 let A='',D='';
 D+=lg('chz',[[0,P.hz,0],[.6,P.hz,fog?.9:.72],[1,P.hz,.96]]);const hy=wide?250:770+oy,hb=wide?440:1040+oy;A+=`<rect y="${hy}" width="${W}" height="${hb-hy}" fill="url(#chz)"/>`;
 {let far='',near='';const w0=wide?.86:1,clear=x=>x>mx-128*gz&&x<mx+100*gz;for(let x=-10;x<W+14;x+=(12+r()*8)*w0)if(!clear(x))far+=spruce(x,cy(x)+8,(62+r()*34)*w0);for(let x=-4;x<W+14;x+=(17+r()*13)*w0)if(!clear(x))near+=spruce(x,cy(x)+9,(38+r()*34)*w0);
  A+=`<path d="${far}" fill="${P.fb}"/><path d="${near}" fill="${P.fa}"/>`}
 // the drive house stands over the wheel, on one leg
 A+=`<g transform="translate(${f(mx)} ${f(sy)}) scale(${gz})"><path d="M-9 -14H9L13 60H-13Z" fill="${P.st}"/><path d="M-62 -12Q-68 -40 -40 -42H40Q68 -40 62 -12Z" fill="${P.st}"/><path d="M-62 -12Q-65 -27 -56 -35H-10V-12Z" fill="${P.sl}" opacity=".55"/><path d="M-50 -27H-18V-19H-50ZM18 -27H50V-19H18Z" fill="${P.gl}" opacity="${nt||st||!fair?.95:.55}"/><path d="M-59 -34Q-56 -49 -30 -${sn?55:51}Q0 -${sn?60:55} 34 -${sn?55:51}Q57 -48 59 -34Q44 -40 24 -38T-22 -39T-59 -34Z" fill="${P.cp}"/></g>`;
 A+=`<path d="${rope(0)}${rope(1)}" fill="${P.ro}"/>`;

 // one tower, near enough to see its wheels. Its far arm lies under the chairs that come back; its mast and other arm over them
 const TQ=wide?.366:.405,tz=TQ*G.s,[ta,ty]=at(TQ),[tb]=at(TQ,1),tm=(ta+tb)/2,tg=wide?458:1078+oy;let T1='',T2='';
 {const wh=b=>{const[p,q]=[at(TQ-.02,b),at(TQ+.02,b)],a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI,x=b?tb:ta;return`<g transform="translate(${f(x)} ${f(ty)}) rotate(${f(a)}) scale(${tz.toFixed(3)})"><path d="M-46 15H46" stroke="${P.st}" stroke-width="7" stroke-linecap="round"/>`+[-40,-24,-8,8,24,40].map(v=>`<circle cx="${v}" cy="9" r="7.500" fill="${P.st}"/><circle cx="${v}" cy="9" r="3" fill="${P.sl}"/>`).join('')+`</g>`},y0=ty+22*tz,y1=ty+38*tz,e=15*tz;
  const c=(wet?3:sn?9:6)*tz,arm=(a,b)=>`<path d="M${f(a)} ${f(y0)}H${f(b)}V${f(y1)}H${f(a)}Z" fill="${P.st}"/><path d="M${f(a==tm?tm-.8:tm+.8)} ${f(y0+1)}H${f(a==tm?b:a)}V${f(y0-c)}Q${f((a+b)/2)} ${f(y0-c*1.7)} ${f(tm)} ${f(y0-c*1.8)}Z" fill="${P.cp}"/>`,strut=x=>`<path d="M${f(x)} ${f(y0+2)}L${f(x)} ${f(ty+14*tz)}" stroke="${P.st}" stroke-width="${f(9*tz)}"/>`;
  T1=strut(tb)+arm(tm,tb+e)+wh(1);T2=strut(ta)+arm(ta-e,tm)+wh(0)}
 const mast=(a,b)=>{const w=y=>(7+5*(y-ty)/(tg-ty))*tz*1.25,q=(l,v,c)=>`<path d="M${f(tm+l*w(a))} ${f(a)}L${f(tm+v*w(a))} ${f(a)}L${f(tm+v*w(b))} ${f(b)}L${f(tm+l*w(b))} ${f(b)}Z" fill="${c}"/>`;return q(-1,1,P.st)+q(lt>0?-.72:.3,lt>0?-.3:.72,P.sl)},cut=wide?404:890+oy;
 T2+=mast(ty+24*tz,cut+12);A+=T1;

 // ---- what stands in front of the chairs: the snow, the hut, the near trees
 const shift=q=>q.map(([x,y,...h])=>[x,y+oy,...h]),wl=q=>q.map(([x,y])=>[x+cx,y]);let B='',N='',E=lg('chg',[[0,P.a],[.42,mix(P.a,P.b,.4)],[1,P.b]]);
 B+=`<path d="${curve(crest)}L${W+40} ${H+20}L-40 ${H+20}Z" fill="url(#chg)"/>`;
 if(wide)B+=`<path d="${curve(wl(lt>0?[[-60,349],[60,380],[180,414],[330,434],[480,440],[620,430],[780,402],[1140,326]]:[[-130,347],[-215,362],[-330,378],[-470,386],[-620,390],[-780,378],[-1140,322]]))}L${lt>0?W+40:-40} 560${curve(wl(lt>0?[[1140,560],[760,560],[420,520],[160,452],[-60,349]]:[[-1140,560],[-760,540],[-480,500],[-280,430],[-130,347]])).replace(/^M/,'L')}Z" fill="${P.sh}" opacity="${fair?.62:.4}"/>`;
 else B+=`<path d="${curve(shift(lt>0?[[420,921],[446,936],[520,972],[620,1006],[720,1024],[834,1030]]:[[300,923],[262,934],[190,970],[90,1000],[-30,1014]]))}L${lt>0?834:-30} ${1200+oy}${curve(shift(lt>0?[[834,1200],[740,1172],[630,1120],[545,1056],[470,980],[420,921]]:[[-30,1190],[60,1150],[140,1080],[214,1000],[300,923]])).replace(/^M/,'L')}Z" fill="${P.sh}" opacity="${fair?.62:.4}"/>`;
 // groomed ribs that roll over the crest and bend out of sight behind the near bank
 const pl=wide?wl([[-152,354],[-196,400],[-262,452],[-300,520],[-280,600],[-170,700]]):shift([[262,944],[222,1004],[168,1064],[146,1130],[172,1204],[226,1290]]),pr=wide?wl([[-20,356],[34,400],[96,452],[190,520],[360,600],[620,700]]):shift([[424,934],[446,1004],[474,1064],[528,1130],[614,1204],[722,1290]]);
 B+=`<path d="${curve(pl)}L${f(pr.at(-1)[0])} ${f(pr.at(-1)[1])}${curve(pr.slice().reverse()).replace(/^M/,'L')}Z" fill="${P.pi}"/>`;
 {let a='',b='';for(let j=1;j<26;j++){const d=curve(pl.map((p,i)=>[p[0]+(pr[i][0]-p[0])*j/26,p[1]+(pr[i][1]-p[1])*j/26]));j%5?a+=d:b+=d}B+=`<g fill="none" stroke="${P.co}" opacity="${sn?.3:.62}"><path d="${a}" stroke-width="1.1"/><path d="${b}" stroke-width="2"/></g>`}
 // the bank you stand on, in untouched snow, and one snowboard's turns down it
 const bank=wide?wl([[-1140,560],[-860,600],[-560,622],[-200,610],[160,628],[520,650],[860,628],[1140,580]]):shift([[-30,1186],[100,1172],[240,1184],[400,1212],[560,1226],[700,1212],[834,1184]]);
 E+=lg('chb',[[0,P.a],[.4,P.a],[1,P.b]]);B+=`<path d="${curve(bank.map(([x,y])=>[x,y-9]))}L${W+40} ${H}L-40 ${H}Z" fill="${P.sh}" opacity=".5"/><path d="${curve(bank)}L${W+40} ${H+20}L-40 ${H+20}Z" fill="url(#chb)"/>`;
 const roll=(q,c,op)=>`<path d="${curve(q)}L${W+40} ${H+20}L-40 ${H+20}Z" fill="${c}" opacity="${op}"/>`,low1=wide?wl([[-1140,740],[-700,712],[-260,744],[240,772],[700,742],[1140,724]]):shift([[-30,1392],[160,1352],[340,1374],[500,1424],[680,1462],[834,1452]]);
 B+=roll(low1,P.b,.55)+roll(low1.map(([x,y],i)=>[x,y+30+i%2*4]),P.a,.75);
 if(!sn){const carve=(o,w,op)=>{const p=[],m=16,n=3.2;for(let i=0;i<=n*m;i++){const t=i/(n*m),e=t**1.5;p.push([(wide?cx+330:610)-190*e+Math.sin(i/m*Math.PI*2+.6)*(16+96*e)+o*(1+2.2*e),(wide?640:1226+oy)+(wide?280:470)*e])}return`<path d="${curve(p)}" fill="none" stroke="${P.tr}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`};B+=carve(0,4.5,.5)+carve(4,2,.45)}
 // the hut beside the wheel
 {const x=mx-100*gz,y=cy(x)+12*gz,on=nt||st||!fair||s.p=='dawn',c=sn?1.35:wet?.7:1;
  if(on)E+=rg('chl',[[0,P.gl,nt||st?.55:.28],[1,P.gl,0]]);
  B+=`<g transform="translate(${f(x)} ${f(y)}) scale(${gz})"><path d="M${lt>0?34:-36} -1L${lt*92} 7L${lt*70} 15H${lt>0?-34:38}V-1Z" fill="${P.sh}" opacity=".85"/><path d="M20 -78H31V-104H20Z" fill="${P.st}"/><path d="M18 -102H33V-${f(103+5*c)}Q25 -${f(108+5*c)} 18 -${f(103+5*c)}Z" fill="${P.cp}"/><path d="M-38 4V-58L0 -90L38 -58V4Z" fill="${P.wd}"/><path d="M${lt>0?'4 4V-87L0 -90L38 -58V4':'-4 4V-87L0 -90L-38 -58V4'}Z" fill="${P.we}" opacity=".55"/><path d="M-38 -44H38M-38 -30H38M-38 -16H38" stroke="${P.we}" stroke-width="1.6" opacity=".6"/>
   <path d="M-29 -46H-3V-20H-29Z" fill="${P.we}"/><path d="M-26.500 -43.500H-5.500V-22.500H-26.500Z" fill="${P.gl}"/><path d="M-16 -43.500V-22.500M-26.500 -33H-5.500" stroke="${P.we}" stroke-width="2"/><path d="M9 4V-44H29V4Z" fill="${P.st}"/><path d="M12.500 -40H25.500V-24H12.500Z" fill="${P.gl}" opacity=".9"/>
   ${on?`<circle cx="-16" cy="-32" r="52" fill="url(#chl)"/>`:''}
   <path d="M-52 -46L0 -90L52 -46L46 -40L0 -78L-46 -40Z" fill="${P.we}"/><path d="M-54 -47Q-50 -54 -42 -${f(57+4*c)}L-8 -${f(86+6*c)}Q0 -${f(91+7*c)} 8 -${f(86+6*c)}L42 -${f(57+4*c)}Q50 -54 54 -47Q48 -44 42 -48L4 -80Q0 -83 -4 -80L-42 -48Q-48 -44 -54 -47Z" fill="${P.cp}"/><path d="M${lt>0?`4 -80Q0 -83 0 -${f(89+7*c)}Q4 -${f(90+6*c)} 8 -${f(86+6*c)}L42 -${f(57+4*c)}Q50 -54 54 -47Q48 -44 42 -48Z`:`-4 -80Q0 -83 0 -${f(89+7*c)}Q-4 -${f(90+6*c)} -8 -${f(86+6*c)}L-42 -${f(57+4*c)}Q-50 -54 -54 -47Q-48 -44 -42 -48Z`}" fill="${P.cs}"/>
   <path d="M-46 8Q-30 -4 -8 1T44 6Q30 14 0 13T-46 8Z" fill="${P.a}"/></g>`}
 // the tower's foot
 B+=`<path d="M${f(tm)} ${tg-2}L${f(tm+lt*150*tz)} ${f(tg+16*tz)}L${f(tm+lt*146*tz)} ${f(tg+27*tz)}L${f(tm-lt*8*tz)} ${f(tg+8*tz)}Z" fill="${P.sh}" opacity=".85"/><ellipse cx="${f(tm)}" cy="${tg+2}" rx="${f(44*tz)}" ry="${f(10*tz)}" fill="${P.sh}"/>`+mast(cut,tg)+`<path d="M${f(tm-30*tz)} ${f(tg+5*tz)}Q${f(tm-16*tz)} ${f(tg-15*tz)} ${f(tm)} ${f(tg-14*tz)}T${f(tm+32*tz)} ${f(tg+5*tz)}Q${f(tm)} ${f(tg+13*tz)} ${f(tm-30*tz)} ${f(tg+5*tz)}Z" fill="${P.cp}"/>`;
 // firs, big enough to be near
 if(wide){const l=[],q=k.rnd(61),m=cx-596;for(const e of[0,1]){const F=[[26,560,140],[100,584,112],[62,664,214],[134,700,150],[4,800,318],[96,868,262]];for(let d=190;d<m;d+=62)F.push([d+q()*30,540+q()*330,0]);for(const[d,y,h]of F)l.push([e?W-d:d,y,(h||(y-540)*.5+110)*(.92+q()*.16)])}N=woods(l.sort((a,b)=>a[1]-b[1]),3)}
 else B+=woods(shift([[8,1034,122],[54,1026,92],[98,1026,132],[142,1010,84],[178,1000,96],[634,1042,96],[670,1052,126],[712,1056,100],[750,1064,138],[792,1066,112]]),3),N=woods([[-2,1250+oy,112],[784,1264+oy,124],[738,Math.max(1716+oy,H-32),176],[790,Math.max(1704+oy,H-44),258],[12,Math.max(1720+oy,H-28),204]],31);

 // ---- a chair for two, seen from behind; empty, or with a snowboard and skis. Its clamp, the point that runs on the rope, is at 0,0
 const rider=(x,j,h,g,skis)=>{const d=mix(j,P.st,.30),hd=mix(h,P.st,.24);return(skis?`<path d="M${x-22} 170C${x-22} 192 ${x-20} 212 ${x-19} 232L${x-6} 232C${x-4} 210 ${x-3} 190 ${x-3} 170ZM${x+3} 170C${x+3} 192 ${x+6} 212 ${x+8} 232L${x+21} 232C${x+23} 210 ${x+22} 190 ${x+21} 170Z" fill="${C.lg}"/><path d="M${x-20} 238H${x-7}L${x-10} 268Q${x-14} 273 ${x-18} 268ZM${x+8} 238H${x+21}L${x+20} 268Q${x+16} 273 ${x+12} 268Z" fill="${C.b2}"/><path d="M${x-22} 226H${x-3}L${x-5} 243H${x-22}ZM${x+5} 226H${x+24}V243H${x+7}Z" fill="${C.lh}"/>`
   :`<path d="M${x-22} 170C${x-24} 194 ${x-20} 210 ${x-15} 230L${x-2} 230C${x-3} 210 ${x-3} 192 ${x-2} 170ZM${x+4} 170C${x+6} 190 ${x+3} 212 ${x+1} 230L${x+14} 230C${x+18} 210 ${x+22} 190 ${x+22} 170Z" fill="${C.lg}"/><path d="M${x-17} 226H${x}V240L${x-17} 239ZM${x} 227H${x+17}V241L${x} 240Z" fill="${C.lh}"/><path d="M${x-40} 238Q${x-42} 229 ${x-33} 230L${x+30} 239Q${x+38} 241 ${x+35} 248Q${x+33} 252 ${x+26} 251L${x-34} 243Q${x-39} 242 ${x-40} 238Z" fill="${C.b1}"/>`)
  +`<path d="M${x-27} 174V130C${x-27} 111 ${x-17} 102 ${x} 102S${x+27} 111 ${x+27} 130V174Z" fill="${j}"/><path d="M${x+(lt>0?27:-27)} 174V130C${x+(lt>0?27:-27)} 111 ${x+(lt>0?17:-17)} 102 ${x} 102C${x+(lt>0?14:-14)} 112 ${x+(lt>0?10:-10)} 140 ${x+(lt>0?13:-13)} 174Z" fill="${d}"/><path d="M${x-10} 106Q${x} 114 ${x+10} 106L${x+9} 95H${x-9}Z" fill="${d}"/>
   <path d="M${x-16} 88C${x-16} 74 ${x-10} 66 ${x} 66S${x+16} 74 ${x+16} 88C${x+16} 96 ${x+12} 100 ${x} 100S${x-16} 96 ${x-16} 88Z" fill="${h}"/><path d="M${x+(lt>0?16:-16)} 88C${x+(lt>0?16:-16)} 74 ${x+(lt>0?10:-10)} 66 ${x} 66C${x+(lt>0?9:-9)} 72 ${x+(lt>0?9:-9)} 92 ${x+(lt>0?3:-3)} 100C${x+(lt>0?12:-12)} 100 ${x+(lt>0?16:-16)} 96 ${x+(lt>0?16:-16)} 88Z" fill="${hd}"/><path d="M${x-16.300} 85.500H${x+16.300}V90.500H${x-16.300}Z" fill="${g}"/>`};
 const pairs=[0,rider(-31,C.j1,C.h1,C.b1,0)+rider(31,C.j2,C.h2,C.gg,1),rider(-31,C.j3,C.h2,C.b1,0)+rider(31,C.j4,C.h1,C.j1,1),rider(-31,C.j2,C.h1,C.j3,1)+rider(31,C.j1,C.h2,C.b1,0)];
 const seat=n=>{const c=n?0:wet?0:1;return`<path d="M-8 -6H8V8H-8Z" fill="${P.st}"/><path d="M0 4V46M-66 178V60Q-66 46 -52 46H52Q66 46 66 60V178" fill="none" stroke="${P.st}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-54 41.500H54" stroke="${P.cp}" stroke-width="${wet?2.4:sn?7:4.5}" stroke-linecap="round"/>${n?pairs[n]:''}
  <path d="M-66 178H66" stroke="${P.st}" stroke-width="8" stroke-linecap="round"/><path d="M-60 134H60M-60 148H60M-60 162H60" stroke="${P.sl}" stroke-width="9" stroke-linecap="round"/><path d="M-24 128V178M24 128V178" stroke="${P.st}" stroke-width="4"/>${c?`<path d="M-58 126.500H58" stroke="${P.cp}" stroke-width="${sn?8:5}" stroke-linecap="round"/>`:''}`};
 const hold=(e,fr,t,off=0,x={})=>{live.push(e.animate(fr,{duration:t*1e3,iterations:Infinity,delay:-(((Date.now()/1e3+off)%t)*1e3),...x}));return e};
 // one chair: drawn at a middle size, then moved, sized and tipped by a transform about its clamp
 const run=(b,q,n,off)=>{const zz=.62*G.s,e=part(-75*zz,-8*zz,150*zz,280*zz,seat(n),{vb:'-75 -8 150 280',css:'will-change:transform;transform-origin:50% 2.857%'}),pose=(q,a)=>{const[x,y]=at(q,b);return`translate(${f(x*u*10)/10}px,${f(y*u*10)/10}px) scale(${(q/.62).toFixed(4)}) rotate(${a.toFixed(2)}deg)`};
  if(s.calm||halt){e.style.transform=pose(q,b?1:-1.5);if(!s.calm)hold(e,[-1.6,1.6].map(a=>({transform:pose(q,a),easing:'ease-in-out'})),2.9+q,q*7,{direction:'alternate'});return e}
  // true perspective: even steps along the rope, which are long near you and short far away
  const zn=1/exit(b),zf=1/Q0,v=(wide?.021:.030)*(nt?.7:1),t=(zf-zn)/v,m=Math.round(t/1.1),w=Math.round(t/6.5),fr=[];
  for(let i=0;i<=m;i++){const p=b?1-i/m:i/m;fr.push({transform:pose(1/(zn+(zf-zn)*p),Math.sin(i/m*w*2*Math.PI)*.9+(b?.6:-.6)),opacity:p>.985?0:1})}
  return hold(e,fr,t,off*t)};
 const up=s.calm||halt?[[wide?.345:.36,crew?2:0],[wide?Math.min(.6,(W-62-G.x)/G.ax):.636,crew?1:0]]:[[0,2],[0,3],[0,1]],back=s.calm||halt?[[wide?.47:.446,0]]:[[0,0],[0,0]];
 const ups=up.map(([q,n],i)=>run(0,q,crew?n:0,i/3)),backs=back.map(([q],i)=>run(1,q,0,.12+i/2));
 // the wheel the rope turns round, seen from just below: a round part, pressed flat
 const wr=at(Q0,1)[0]/2-sx/2,wd=k.part(0,0,wr*2,wr*2,`<circle cx="50" cy="50" r="44" fill="none" stroke="${P.st}" stroke-width="12"/><path d="M50 6V94M6 50H94M19 19L81 81M81 19L19 81" stroke="${P.st}" stroke-width="7"/>`,{vb:'0 0 100 100'}),wheel=put(part(mx-wr,sy-wr,wr*2,wr*2,null,{css:'transform:scaleY(.26)'}),s.calm||halt?wd:k.anim(wd,'spin',{t:nt?26:18}));

 // ---- at night a groomer crosses slowly with its lamps on, leaving fresh ribs behind it
 let crewcat=[];if(nt&&!st){const w=620,y=wide?421:1196+oy,e=part(0,y,w,70,`<path d="M20 45H452M10 50H452M0 55H450M14 60H448" stroke="url(#cht)" stroke-width="2"/><path d="M446 22L620 2V66L446 40Z" fill="url(#chm)"/><path d="M388 26L262 14V58L388 40Z" fill="url(#chn)"/>
   <ellipse cx="418" cy="55" rx="52" ry="5" fill="${P.b}" opacity=".7"/><path d="M386 54Q378 54 378 45T388 35H440Q451 36 451 45T440 54Z" fill="#0b1230"/><g fill="#33406f"><circle cx="389" cy="45" r="5"/><circle cx="405" cy="46" r="5"/><circle cx="421" cy="46" r="5"/><circle cx="438" cy="45" r="5"/></g><path d="M384 36V26Q384 23 388 23H410V8Q410 5 414 5H432L444 24V36Z" fill="#b8475a"/><path d="M414 9H431L439 23H414Z" fill="#ffe0a0"/><path d="M424 9V23" stroke="#b8475a" stroke-width="2.4"/><path d="M412 4H434V1H412Z" fill="#7f3048"/><circle cx="434" cy="4" r="3.400" fill="#fff6d8"/><circle cx="411" cy="5" r="2.800" fill="#ffd9a0"/><path d="M449 40L460 36Q456 48 462 58H456Q451 50 449 46Z" fill="#0b1230"/><path d="M380 42L364 48V56H372L382 48Z" fill="#0b1230"/>`,
   {defs:lg('chm',[[0,'#ffeab8',.72],[1,'#ffeab8',0]],0,0,1,0)+lg('chn',[[0,'#ffeab8',.34],[1,'#ffeab8',0]],1,0,0,0)+`<linearGradient id="cht" gradientUnits="userSpaceOnUse" x1="0" x2="440" y1="0" y2="0"><stop offset="0" stop-color="${P.pi}" stop-opacity="0"/><stop offset="1" stop-color="${mix(P.pi,'#ffffff',.18)}" stop-opacity=".9"/></linearGradient>`}),t=(W+w+20)/(wide?15:12);
  crewcat=[k.fly(e,{x0:-w,x1:W+20,dy:wide?6:10,t,rest:wide?cx-20:30,off:(w+(wide?cx-20:30))/((W+w)/t)})]}
 // ---- snow blown off the summit on a windy day
 let plume=[];if(windy&&!st&&!wet&&!fog){const w=300*z,h=130*z,c=nt?'178,190,230':s.p=='dawn'?'255,240,232':'255,255,255',g=k.canvas(w*1.4,h*1.4),q=g.getContext('2d'),v=k.rnd(77);q.scale(1.4*z,1.4*z);
  for(let i=0;i<300;i++){const t=v()**1.15,x=6+t*262,y=58-t*16+34*t*t+(v()+v()+v()-1.5)*(8+t*46),n=3+t*24*(.5+v()*.7),a=q.createRadialGradient(x,y,0,x,y,n);a.addColorStop(0,`rgba(${c},${(.30*(1-t)**1.1+.03).toFixed(3)})`);a.addColorStop(1,`rgba(${c},0)`);q.fillStyle=a;q.fillRect(x-n,y-n,n*2,n*2)}
  const d=s.left?-1:1,po=(m,a,o)=>({transform:`translate(${f(m*d*z*u)}px,0) scale(${d*a},${a})`,opacity:o});
  // two copies take turns drifting downwind, so it seems to stream
  plume=(s.calm?[0]:[0,1]).map(i=>{const e=k.image(i?(()=>{const x=k.canvas(g.width,g.height);x.getContext('2d').drawImage(g,0,0);return x})():g,SX,SY-54*z,w,h,'','transform-origin:0 42%;will-change:transform,opacity');if(s.calm){Object.assign(e.style,po(0,1,.95));return e}return hold(e,[po(-10,.86,0),po(6,.95,.95),po(30,1.08,.8),po(56,1.2,0)],9,i*4.5)})}

 // still drawings no larger than they need to be, since every layer costs memory, and on whole pixels, so that two of them meet without a step
 const px=v=>Math.round(v*u)/u,win=(x,y,w,h,b,d)=>{const X=px(x),Y=px(y),w1=px(x+w)-X,h1=px(y+h)-Y;return part(X,Y,w1,h1,b,{defs:d,vb:[X,Y,w1,h1].map(v=>+v.toFixed(3)).join(' ')})},band=(y,y1,b,d)=>win(0,y,W,y1-y,b,d),ry=Math.max(0,G.y-G.ay*(W-G.x)/G.ax-6),by=sy-100*gz,ny=wide?330:1060+oy;
 setTimeout(()=>{live=live.filter(a=>a.effect.target.isConnected||(a.cancel(),0))},2e3); // movement of an earlier drawing ends with it
 return[sky,bolts,peak,fog?k.fog(s,L,{y:wide?380:900+oy,amt:.8}):null,plume,k.top(band(ry,hb+4,A,D),ry<130),wheel,backs,win(0,ty-50*tz,W,cut+12-ty+50*tz,T2),ups,band(by,H,nt?B:B+N,E),crewcat,nt?band(ny,H,N):null,fog?k.fog(s,L,{y:wide?430:985+oy,amt:.34}).slice(0,1):null,k.fall(s,L)]}})})();
