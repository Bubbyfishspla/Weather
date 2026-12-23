// Launch day: a rocket stands on its pad by the water. The windsock and the vapour that boils off the tanks follow the wind; the light, the water and the pad follow the sky.
// The pad, the tower and the rocket are drawn on a grid of their own (the rocket's axis at x 648, the water line at y 1190) and scaled to fit the screen: P() turns that grid into screen units.
// Pictures: launch-vapor.webp (five pieces of vapour) and launch-bank-hi/lo.webp (far clouds on the horizon, lit from above or from low down). All are light maps.
(()=>{
const VAP={stream:[0,0,1062,279],drift:[0,283,645,297],pool:[649,283,435,264],jet:[0,584,621,168],vent:[625,584,201,114]},PX=1.5;
// the colours of things in plain light, for each time of day
const DAY={con:'#cfd8dc',con2:'#b2bfc7',con3:'#e8eef0',st:'#c0705c',st2:'#dc937a',st3:'#a35c4d',far:'#a9ccc0',tree2:'#83b59b',tree:'#5f9a86',g1:'#a9cf8f',g2:'#8fbf7c',g3:'#c5dd9f',gt:'#dbeab4',reed:'#6f9f63',cat:'#8a5f45',gl:'#ffffff',b:['#ffffff','#eef3f7','#d3dee8','#b4c5d4'],red:['#ff7a55','#ec5f45','#c4493f'],dk:['#3a4d63','#2b3b50'],mast:'#8fa3b3',bird:['#6d8ba0','#4e6a80','#d99a4e']};
const DAWN={con:'#d6b0a9',con2:'#ba959b',con3:'#efcdb8',st:'#8d5a63',st2:'#b97a72',st3:'#6f4656',far:'#d9afa9',tree2:'#b897a3',tree:'#957a94',g1:'#c0a08c',g2:'#a5847f',g3:'#dcb691',gt:'#f3d3a6',reed:'#8a6872',cat:'#6d4552',gl:'#ffe9c4',b:['#fff6e9','#f6e0d1','#dcbfbf','#b79bb0'],red:['#f07d5e','#da6153','#a8475a'],dk:['#4b3d5e','#3b2f50'],mast:'#8b7390',bird:['#6f5a80','#57456a','#c98a5a']};
const NIGHT={con:'#414b7e',con2:'#323b6d',con3:'#5a6498',st:'#5d4c74',st2:'#8a6b84',st3:'#463b63',far:'#222b5a',tree2:'#1a2249',tree:'#10173a',g1:'#1f2853',g2:'#171f45',g3:'#2b3565',gt:'#3a4578',reed:'#141b3f',cat:'#241d42',gl:'#ffe2ac',b:['#fff3d9','#e0d9d6','#aaabc5','#6c739e'],red:['#ea785e','#bd555b','#7a3a58'],dk:['#282e55','#191f42'],mast:'#56609a',bird:['#5a659c','#434d80','#8d7c8a']};
SCN.reg('launch',{async build(k,s,L){
const{f,mix,pick,lg,rg,poly,line,curve}=k,W=L.W,H=L.H,wide=L.wide,Z=f(L.hz*1.11),night=s.p=='night',dawn=s.p=='dawn',storm=s.w=='storm',fair=/clear|partly/.test(s.w),rain=s.w=='rain',wet=rain||storm,snow=s.w=='snow',fog=s.w=='fog',dark=night||storm,lamps=dark||!fair,v=s.wind,d=s.left?-1:1;
// where the rocket stands. Wide screens have the page in a column of up to 1160 pixels: the rocket goes in the open strip to the right of it, and gap is how wide that strip is
const gap=wide?Math.max(0,W/2-580/L.u):0,sc=wide?(Z-64)/928:Math.min(1.02,(Z-262)/928),X=f(wide?(gap>166?W-gap+62+(gap-166)*.35:W-102):W-156*sc),P=(x,y)=>[X+(x-648)*sc,Z+(y-1190)*sc],XR=648+(W-X)/sc+4,E={...L,hz:Z};
const G=`transform="translate(${X} ${Z}) scale(${f(sc*1e3)/1e3}) translate(-648 -1190)"`;
// the colours of this sky: plain light, then pulled toward the grey of the weather
const[gc,ga]=pick(s,{day:['#ffffff',0],'day-grey':['#8b99a4',.34],'day-fog':['#c3ccd1',.38],'day-rain':['#70808b',.44],'day-snow':['#a5b3c2',.34],'day-storm':['#24333a',.72],dawn:['#ffffff',0],'dawn-grey':['#a097ab',.38],'dawn-fog':['#cdc0c6',.38],'dawn-rain':['#7d7a8d',.46],'dawn-snow':['#aeabc0',.38],'dawn-storm':['#292c38',.72],night:['#ffffff',0],'night-grey':['#1b2342',.24],'night-fog':['#37405c',.34],'night-snow':['#3a456a',.26],'night-storm':['#111722',.42]});
const base=night?NIGHT:dawn?DAWN:DAY,C={},g=(c,t=1)=>mix(c,gc,ga*t);for(const n in base){const t=/^(b|red|dk)$/.test(n)?.62:/^g\d/.test(n)?.86:1;C[n]=Array.isArray(base[n])?base[n].map(c=>g(c,t)):g(base[n])}
const Q=k.skyCols(s),WA=pick(s,{day:['#bfe2ee','#93cae3','#74b3d5'],'day-grey':['#ccd6d9','#aebdc5','#94a6b1'],'day-fog':['#dbe2e3','#c2cdd1','#a9b8be'],'day-rain':['#b4c0c5','#98a8b2','#8091a0'],'day-snow':['#cfd8e0','#b4c2cf','#9babbc'],'day-storm':['#4d5e58','#35464b','#27363c'],
 dawn:['#f8c69f','#dfaea9','#b699b7'],dusk:['#f8bb94','#da9da0','#a98ab0'],'dawn-grey':['#dcc9c2','#bcacb4','#9e94a8'],'dawn-fog':['#e5d8d2','#cfc3c7','#b1aab9'],'dawn-rain':['#b8abaf','#9a949f','#838194'],'dawn-snow':['#d6ced4','#b7b4c5','#9d9eb5'],'dawn-storm':['#575053','#3b3b47','#2a2d39'],
 night:['#3e4a80','#283163','#1b234b'],'night-grey':['#354063','#252e4e','#1b223c'],'night-fog':['#434c69','#323b58','#252d47'],'night-rain':['#2f3956','#212a45','#182038'],'night-snow':['#444f73','#303a5c','#242d4b'],'night-storm':['#2b3544','#1d2533','#141b27']});
const sno=pick(s,{day:['#f5f9fc','#d5dfe9'],dawn:['#f6ecec','#d3cad8'],night:['#626f9d','#444f7c']}),lamp='#ffe7b4',LP=[wide?[550,1056]:[500,1080],[792,1050]],VP=wide?818:716,defs=[],out=[];// VP: how high on the rocket the upper vapour leaves it, clear of the words
let a='';// everything that stands still, back to front

/* ---- the sky ---- */
const sun=dawn?{sunXY:[f(W*(wide?s.rise?.40:.52:s.rise?.27:.37)),f(Z-(wide?26:38))]}:{sun:wide?{}:{x0:.42,x1:.62}},sky=await k.sky(s,storm&&W>1180?{...E,W:1180}:E,{...sun,moon:wide?{}:{x0:.54,x1:.62},few:wide?night?8:7:5,clouds:s.w!='clear',low:Math.min(wide?.72:.64,(wide?572:698)/Z)});out.push(sky);
if(fair){const lo=dawn,m=pick(s,{day:['#a3c2dc','#cbdeed','#eef5fa','#ffffff'],dawn:['#a48fb4','#cf9fae','#f8bd9c','#ffe6bf'],dusk:['#94809f','#c4909f','#f2ab8a','#ffd6a4'],night:['#1b234e','#262f5e','#333c70','#4a5590']}),q=wide?.8:1,n=Math.ceil(W/(1400*q)),low=s.w=='clear'?46:0,w0=Math.min(2100,Math.ceil(W/q*PX)),c=await k.tint('launch-bank-'+(lo?'lo':'hi'),m.map(x=>mix(x,Q[3],.26)),n>1?{times:n}:{crop:[0,0,w0,345]});out.push(k.image(c,0,Z-(222-low)*q,n>1?1400*q*n:w0/PX*q,230*q))}
defs.push(lg('launch-hz',[[0,Q[3],0],[1,Q[3],fair?.75:.55]]));a+=`<rect y="${f(Z-150)}" width="${W}" height="152" fill="url(#launch-hz)"/>`;

/* ---- the far shore ---- */
const lens=(x,y,w,h)=>`M${f(x-w/2)} ${f(y)}q${f(w/2)} ${f(-h)} ${f(w)} 0q${f(-w/2)} ${f(h)} ${f(-w)} 0Z`;
{const r=k.rnd(53);let p=`M-9 ${Z+4}`;for(let x=-10;x<=W+20;x+=26)p+=`Q${f(x+13)} ${f(Z-15-r()*13-7*Math.sin(x*.011+1))} ${f(x+26)} ${f(Z-12-7*Math.sin((x+26)*.011+1))}`;a+=`<path d="${p}V${Z+4}Z" fill="${mix(C.far,Q[3],.25)}"/>`;
 let e='';for(let x=-10;x<W+16;x+=9){const h=8+r()*9+(r()>.93?6:0),w=8+r()*5;e+=`M${f(x-w)} ${Z}a${f(w)} ${f(h)} 0 0 1 ${f(w*2)} 0Z`}
 if(wide)a+=works(gap>170?24:30,Z);a+=`<path d="${e}" fill="${snow?mix(C.tree2,sno[0],.45):C.tree2}"/>`}
// a hangar and a water tower beyond the trees
function works(x,y){const c=mix(C.con,Q[3],.30),c2=mix(C.con2,Q[3],.22),c3=mix(C.con3,Q[3],.3),m=mix(C.mast,Q[3],.2);return`<g transform="translate(${x} ${y})"><path d="M0 0V-46Q34 -66 68 -46V0Z" fill="${c}"/><path d="M68 0V-46Q74 -50 84 -44V0Z" fill="${c2}"/><path d="M-3 -44Q34 -68 71 -44L68 -46Q34 -62 0 -46Z" fill="${snow?sno[0]:c3}"/><path d="M12 0V-34H56V0Z" fill="${c2}"/><path d="M23 0V-34M34 0V-34M45 0V-34" stroke="${c}" stroke-width="1.6"/>${gap>170?`<path d="M104 0L109 -78M126 0L121 -78M106 -30H124M108 -56H122M106 -30L122 -56M124 -30L108 -56" stroke="${m}" stroke-width="1.8" fill="none"/><path d="M98 -88Q98 -106 115 -108Q132 -106 132 -88Q130 -76 115 -74Q100 -76 98 -88Z" fill="${c}"/><path d="M115 -108Q132 -106 132 -88Q130 -76 115 -74Q124 -88 115 -108Z" fill="${c2}"/>`:''}</g>`}

/* ---- the water ---- */
defs.push(lg('launch-w',[[0,WA[0]],[.30,WA[1]],[1,WA[2]]]));const wh=wide?H-Z:f(Math.min(420,H-Z)),wd=f((wide?120:205)*(wide?1:Math.max(.62,sc)));// wh how far down the water is painted, wd from the far shore to the near bank
a+=`<rect y="${Z}" width="${W}" height="${wh+80}" fill="url(#launch-w)"/><path d="M0 ${Z}H${W}V${Z+5}Q${W*.6} ${Z+9} ${W*.3} ${Z+6}T0 ${Z+7}Z" fill="${mix(C.tree,WA[1],.45)}" opacity=".7"/>`;
const rough=storm||v>14,glint=(n,seed,x0,x1,y0,y1,z=1,o)=>{const r=k.rnd(seed);let p='';for(let i=0;i<n;i++){const t=r(),y=y0+t*(y1-y0),x=x0(t)+(x1(t)-x0(t))*r(),w=(12+r()*58)*(.4+t)*z;p+=lens(x,y,w,1.7+t*2.4)}return`<path d="${p}" fill="${o}"/>`};
{const n=Math.round(W/804*46),o0=()=>0,o1=()=>W;
 a+=`<g opacity="${dark?.5:.7}">${glint(n,91,o0,o1,Z+8,Z+wd+30,1.5,mix(WA[2],C.tree,.22))}</g><g opacity="${night?.27:storm?.22:fair?.75:.42}">${glint(n,17,o0,o1,Z+8,Z+wd+20,1,night?mix(C.gl,'#b9c4ee',.6):C.gl)}</g>`;
 // the sun's or the moon's path on the water
 const px=fair&&(dawn?sun.sunXY[0]:night?k.moonAt(s,E,wide?{}:{x0:.54,x1:.62})[0]:0);if(px){const c=night?'#e9e4cf':s.rise?'#fff1c8':'#ffe0ac',w=t=>18+t*(wide?52:84);a+=`<g opacity="${night?.5:.85}">${glint(night?30:44,29,t=>px-w(t),t=>px+w(t),Z+6,Z+wd+10,.72,c)}</g>`}
 if(rough){const r=k.rnd(7);let p='',q='';for(let i=0;i<W/804*42;i++){const t=(i+r())/(W/804*42),y=Z+12+t**1.2*(wd+8),w=(26+r()*34)*(.45+t),x=r()*W,h=w*.13;p+=`M${f(x-w)} ${f(y)}Q${f(x-w*.45)} ${f(y-h*.2)} ${f(x+d*w*.15)} ${f(y-h)}Q${f(x+w*.5)} ${f(y-h*.1)} ${f(x+w)} ${f(y)}Q${f(x)} ${f(y+h*.35)} ${f(x-w)} ${f(y)}Z`;if(i%3==0)q+=`M${f(x+d*w*.15-w*.26)} ${f(y-h*.72)}Q${f(x+d*w*.15)} ${f(y-h*1.5)} ${f(x+d*w*.15+w*.24)} ${f(y-h*.66)}Q${f(x+d*w*.1)} ${f(y-h*.95)} ${f(x+d*w*.15-w*.26)} ${f(y-h*.72)}Z`}
  a+=`<path d="${p}" fill="${mix(WA[2],C.tree,.3)}" opacity=".55"/><path d="${q}" fill="${mix('#ffffff',WA[0],dark?.45:.15)}" opacity="${dark?.6:.8}"/>`}}
// what the water mirrors: squeezed to a third of its height and broken up by the ripples
{const r=k.rnd(41);let p='';for(let i=0;i<40;i++){const t=i/40,y=Z+9+t*wd*1.05;p+=lens(X-150*sc+r()*300*sc,y,(90+r()*260)*sc,2.4+t*5)}
 defs.push(lg('launch-m',[[0,'#fff',.78],[.55,'#fff',.42],[1,'#fff',0]]),`<mask id="launch-k" maskUnits="userSpaceOnUse" x="0" y="${Z}" width="${W}" height="${wd+20}"><rect y="${Z}" width="${W}" height="${wd+14}" fill="url(#launch-m)"/><path d="${p}" fill="#000" opacity=".72"/></mask>`);
 a+=`<g mask="url(#launch-k)" opacity="${rough||rain?.34:fog?.3:.62}"><g transform="translate(0 ${f(Z*1.34+3)}) scale(1 -.34)"><g opacity=".85"><path ${G} d="M330 1194L500 1078Q520 1062 548 1062H${f(XR)}V1194Z" fill="${mix(C.con2,C.tree,.12)}"/></g><use href="#launch-r"/></g></g>`;
 // and the lamps, as broken columns of light
 if(lamps&&!(fog&&!night)){let q='';for(const[x,z]of[[LP[0][0],1],[LP[1][0],1],[716,.55],[784,.55]])for(let i=0;i<11;i++)q+=lens(P(x,0)[0]+(r()-.5)*(3+i*1.6),Z+10+i*wd/11.5+r()*4,(11+i*3.4+r()*10)*z*Math.max(.7,sc),2.2+i*.16);defs.push(lg('launch-s',[[0,lamp,dark?.8:.5],[.5,lamp,dark?.4:.22],[1,lamp,.08]]));a+=`<path d="${q}" fill="url(#launch-s)"/>`}}

/* ---- lamps: their light on the sky, before the things they light ---- */
const mast=(x,y0,y1,l,q,w=1,yl=y1,yq=y1)=>`<path d="M${f(x-3.5*w)} ${f(y1)}L${f(x-1.2*w)} ${f(y0+16*w)}H${f(x+1.2*w)}L${f(x+3.5*w)} ${f(y1)}Z" fill="${C.mast}"/><path d="M${f(x)} ${f(y0-10*w)}V${f(y0+18*w)}" stroke="${mix(C.mast,dark?'#ffffff':'#26313c',.35)}" stroke-width="${f(1.8*w)}"/><path d="M${f(x)} ${f(y0+18*w)}L${f(l)} ${f(yl)}M${f(x)} ${f(y0+18*w)}L${f(q)} ${f(yq)}" stroke="${C.mast}" stroke-width="${f(1.1*w)}" opacity=".6"/>`;
if(dark||fog){defs.push(rg('launch-z',[[0,'#fff8e4',1],[.16,lamp,.8],[.45,lamp,.22],[1,lamp,0]]),rg('launch-y',[[0,'#ffe9bd',night&&fair?.42:.5],[.5,night?'#b9aedb':'#c9c7ae',.15],[1,'#8f8fd0',0]]),rg('launch-x',[[0,'#fff',1],[.25,'#ff8a76',.85],[.5,'#ff5a4a',.25],[1,'#ff5a4a',0]]));
 const[x,y]=P(648,720);a+=`<ellipse cx="${x}" cy="${f(y)}" rx="${f((wide?190:270)*sc)}" ry="${f(560*sc)}" fill="url(#launch-y)" opacity="${fair?.55:.45}"/>`;
 // each beam is a few thin wedges on top of each other, so its sides are soft
 if(night)for(const[lx,ly,ax,ay,w]of[[LP[0][0],LP[0][1]-2,662,236,wide?74:92],[792,1046,612,250,84]]){let b='';for(let i=0;i<14;i++){const h=w*(1.05-i*.072);b+=`<path d="M${lx-2} ${ly}L${f(ax-h)} ${ay}L${f(ax+h)} ${ay-10}L${lx+2} ${ly}Z"/>`}a+=`<g ${G} fill="url(#launch-b)">${b}</g>`}
 const n0=fair?.042:.055;defs.push(lg('launch-b',[[0,'#fff0c8',0],[.3,'#fff0c8',n0*.55],[1,'#fff0c8',n0*1.5]]))}

/* ---- masts ---- */
// the far mast is where lightning strikes; on wide screens it stands in the open space beside the sun's arc
const FM=wide?[f(Math.min(W-420,W/2+(gap>90?116:88)/L.u)),f(Z-104)]:[P(294-(1-sc)*160,0)[0],f(Z-150*sc)],LM=wide&&gap>90&&[f(Math.min(gap-22,176+(gap-176)*.4)),f(Z-250)];
if(storm){const o=wide?{y0:Z*.56}:{y0:Math.max(642,Z*.543),y1:sc>.9?FM[1]-3:Z+4};out.push(k.bolts(s,E,{...o,x:(FM[0]+(wide?-8:20))/W})[0],k.bolts(s,E,{...o,x2:((LM?LM[0]+34:FM[0])+20)/W})[1]);
 // the cloud that lights up with them is moved clear of the words
 const e=sky.find(e=>e.classList.contains('sflash'));if(e){const w=parseFloat(e.style.width.slice(14))/2;e.style.left=k.U((wide?FM[0]+30:W-66)-w);e.style.top=k.U((wide?190:430)-w)}}
a+=mast(FM[0],FM[1],Z-3,FM[0]-26,FM[0]+26,.62);if(LM)a+=mast(LM[0],LM[1],Z+2,LM[0]-54,LM[0]+54,.8);
a+=`<g ${G}>${wide?mast(486,806,1120,438,540,.9,1124,1066):mast(486,690,1120,424,556,1,1133,1066)}${XR>858?mast(842,664,1062,790,900):''}</g>`;

/* ---- the pad ---- */
{const R=f(XR),seam=wet?mix(C.con2,C.con,.3):C.con2;let b=`<path d="M330 1194L500 1078Q520 1062 548 1062H${R}V1194Z" fill="${C.con}"/>`;
 defs.push(lg('launch-p',[[0,C.con3,.55],[.4,C.con3,0]]),lg('launch-q',[[0,C.con2,0],[1,C.con2,.85]]));b+=`<path d="M420 1194L540 1080Q556 1064 584 1062H${R}V1194Z" fill="url(#launch-p)"/><path d="M420 1194L468 1148H${R}V1194Z" fill="url(#launch-q)"/>`;
 // the crawler's road up the ramp, and the slabs' seams
 b+=`<path d="M330 1194L500 1078Q520 1062 548 1062H584Q556 1064 540 1080L420 1194Z" fill="${C.con3}"/><path d="M352 1194L513 1080Q530 1066 552 1063L556 1063Q534 1067 518 1080L366 1194ZM392 1194L531 1079Q546 1066 570 1063L574 1063Q551 1067 536 1080L406 1194Z" fill="${C.con2}" opacity=".5"/>`;
 b+=`<path d="M497 1120H${R}M455 1158H${R}M610 1068L596 1194M690 1068L694 1194M770 1068L792 1194${XR>850?'M850 1068L890 1194':''}" stroke="${seam}" stroke-width="1.5" fill="none" opacity=".55"/>`;
 // on wide screens no words lie on the pad, so its flame trench shows
 if(wide){defs.push(lg('launch-t',[[0,C.dk[1]],[1,mix(C.dk[0],C.con2,.45)]]));b+=`<path d="M598 1194L612 1088H684L698 1194Z" fill="${C.con2}"/><path d="M608 1194L619 1096H677L688 1194Z" fill="url(#launch-t)"/><path d="M619 1096H677L679 1112Q648 1126 617 1112Z" fill="${C.dk[1]}"/>`}
 // stones along the water
 const r=k.rnd(19);let st='',s2='';for(let x=338;x<XR;x+=9+r()*8){const w=7+r()*6,h=5+r()*7,y=1200-h;st+=`M${f(x-w)} 1201Q${f(x-w)} ${f(y)} ${f(x-w*.3)} ${f(y-1)}Q${f(x+w*.8)} ${f(y-1)} ${f(x+w)} 1201Z`;s2+=`M${f(x-w*.78)} ${f(y+h*.42)}Q${f(x-w*.6)} ${f(y-.4)} ${f(x-w*.2)} ${f(y-.8)}Q${f(x+w*.5)} ${f(y-.6)} ${f(x+w*.62)} ${f(y+h*.2)}Q${f(x)} ${f(y+h*.12)} ${f(x-w*.78)} ${f(y+h*.42)}Z`}b+=`<path d="M326 1193H${R}V1201H330Z" fill="${mix(C.con2,C.tree,.45)}"/><path d="${st}" fill="${mix(C.con2,C.tree,.3)}"/><path d="${s2}" fill="${snow?sno[0]:mix(C.con,C.con2,.3)}"/>`;
 // the slab the rocket stands on, with a rail along its edge
 b+=`<path d="M540 1046H${R}V1064H540Z" fill="${C.con3}"/><path d="M540 1058H${R}V1068H540Z" fill="${C.con2}"/>`;let p='';for(let x=756;x<XR;x+=22)p+=`M${x} 1046V1030`;b+=`<path d="M746 1030H${R}M746 1038H${R}${p}" stroke="${C.mast}" stroke-width="1.8" fill="none"/>`;
 // a round fuel tank, where there is room for one
 if(XR>940)b+=`<path d="M868 1046L878 1000M936 1046L926 1000M902 1046V1010M868 1046L926 1004M936 1046L878 1004" stroke="${C.mast}" stroke-width="3.5" fill="none"/><circle cx="902" cy="974" r="42" fill="${C.b[1]}"/><path d="M902 932A42 42 0 0 1 902 1016A60 60 0 0 0 902 932Z" fill="${C.b[2]}"/><path d="M922 937A42 42 0 0 1 922 1011A62 62 0 0 0 922 937Z" fill="${C.b[3]}"/><path d="M861 968H943V976H861Z" fill="${C.red[1]}"/><path d="M944 1046V1000Q944 974 936 974" stroke="${C.st}" stroke-width="3" fill="none"/>`;
 if(snow)b+=`<path d="M330 1192L500 1077Q520 1061 548 1061H584Q556 1064 540 1080L420 1194Z" fill="${sno[0]}"/><path d="M366 1192L518 1080Q534 1067 556 1063L560 1063Q538 1068 524 1080L380 1192Z" fill="${sno[1]}"/><path d="${curve([[536,1050],[552,1040],[590,1043],[640,1039],[700,1043],[752,1040],[806,1043],[870,1039],[XR+20,1042]])}V1058${curve([[XR,1057],[860,1061],[800,1056],[740,1062],[690,1057],[630,1062],[580,1057],[536,1060]]).replace('M','L')}Z" fill="${sno[0]}"/><path d="M500 1122H${R}V1128Q700 1120 497 1128ZM458 1160H${R}V1167Q660 1158 452 1168Z" fill="${sno[0]}" opacity=".8"/>`;
 // wet concrete mirrors what stands on it
 if(wet){defs.push(lg('launch-v1',[[0,C.b[0],dark?.16:.32],[1,C.b[0],0]]),lg('launch-v2',[[0,C.red[0],dark?.14:.24],[1,C.red[0],0]]),lg('launch-v3',[[0,C.st2,dark?.14:.24],[1,C.st2,0]]));b+=`<path d="M608 1068H686L690 1158H604Z" fill="url(#launch-v1)"/><path d="M566 1068H600L590 1140H562ZM696 1068H730L740 1140H708Z" fill="url(#launch-v2)"/><path d="M720 1068H782L792 1150H724Z" fill="url(#launch-v3)"/><path d="M540 1046H${R}V1050H540Z" fill="#fff" opacity="${dark?.35:.6}"/>`}
 a+=`<g ${G}>${b}</g>`}

/* ---- the tower and the rocket: one group, so the water can mirror it ---- */
{const x0=722,x1=778,t=338,e=1046;let v6='',v4='',v2='',pf='',cap='';v6=`M${x0} ${e}V${t}M${x1} ${e}V${t}`;for(let y=t,i=0;y<e-8;y+=44,i++){v4+=`M${x0} ${y}H${x1}`;const y2=Math.min(e,y+44);v2+=`M${x0} ${y}L${x1} ${y2}M${x1} ${y}L${x0} ${y2}`;if(i%4==1){pf+=`M${x0-10} ${y-3}H${x1+16}V${y+3}H${x0-10}Z`;v2+=`M${x0-8} ${y-17}H${x1+14}M${x0-8} ${y}V${y-17}M${x0+18} ${y}V${y-17}M${x1-8} ${y}V${y-17}M${x1+14} ${y}V${y-17}`}cap+=i%4==1?`M${x0-12} ${y-2}Q${x0} ${y-9} ${x0+30} ${y-7}T${x1+18} ${y-2}Z`:`M${x0-3} ${y-1}Q${x0+26} ${y-6} ${x1+3} ${y-1}Z`}
 let b=`<path d="M738 ${e}V${t}H762V${e}Z" fill="${C.st3}" opacity=".45"/><g fill="none" stroke-linecap="square"><path d="${v2}" stroke="${C.st}" stroke-width="2.2"/><path d="${v4}" stroke="${C.st}" stroke-width="4"/><path d="${v6}" stroke="${C.st}" stroke-width="6.5"/><path d="M${x1+1} ${e}V${t}" stroke="${C.st3}" stroke-width="3.500"/><path d="M${x0-1.500} ${e}V${t}" stroke="${C.st2}" stroke-width="2.400"/></g><path d="${pf}" fill="${C.st2}"/>`;
 // the lift, the arms that reach over to the rocket and their hoses
 b+=`<path d="M740 612H760V650H740Z" fill="${C.b[2]}"/><path d="M740 612H746V650H740Z" fill="${C.b[0]}"/><path d="M688 516H724V520H688ZM688 532H724V536H688ZM688 768H724V772H688ZM688 784H724V788H688Z" fill="${C.st}"/><path d="M688 518L706 534L724 518M688 770L706 786L724 770" stroke="${C.st}" stroke-width="2" fill="none"/><path d="M724 556Q700 590 686 566M724 806Q702 846 686 816M722 700Q706 742 686 716" stroke="${C.dk[0]}" stroke-width="2.600" fill="none"/>`;
 b+=`<path d="M${x0-28} ${t-4}H${x1+18}V${t+4}H${x0-28}Z" fill="${C.st2}"/><path d="M${x0-28} ${t+1}H${x1+18}V${t+4}H${x0-28}Z" fill="${C.st3}"/><path d="M${x0-24} ${t+3}V${t+14}M${x0-24} ${t+4}L${x0} ${t+26}" stroke="${C.st}" stroke-width="2.4" fill="none"/><path d="M740 ${t}V290" stroke="${C.mast}" stroke-width="4"/>`;
 // the rocket: a round body in five flat bands of light
 const K=648,h=39,ed=[-1,-.80,-.36,.22,.68,1],B=C.b,wh5=[B[1],B[0],mix(B[0],B[1],.65),B[2],B[3]],rd=[C.red[0],mix(C.red[0],'#ffffff',dark?.08:.16),C.red[0],C.red[1],C.red[2]],dk=[C.dk[0],mix(C.dk[0],'#ffffff',.10),C.dk[0],C.dk[1],C.dk[1]];
 const band=(y0,y1,c)=>c.map((q,i)=>`<path d="M${f(K+ed[i]*h-(i?.5:0))} ${y0}H${f(K+ed[i+1]*h)}V${y1}H${f(K+ed[i]*h-(i?.5:0))}Z" fill="${q}"/>`).join('');
 const pr=t=>Math.sqrt(Math.max(0,1-(1-t)**2))**1.15*h,nose=(u0,u1,c)=>c.map((q,i)=>{const l=[],r=[];for(let j=0;j<=20;j++){const t=u0+(u1-u0)*j/20,y=262+142*t,w=pr(t);l.push([K+ed[i]*w-(i?.4:0),y]);r.push([K+ed[i+1]*w,y])}return`<path d="${poly([...l,...r.reverse()])}" fill="${q}"/>`}).join('');
 // fins, engines and the frame it stands on
 b+=`<path d="M614 1000H682L692 1030H604Z" fill="${C.dk[0]}"/><path d="M656 1000H682L692 1030H660Z" fill="${C.dk[1]}"/><path d="M614 1028H634L640 1046H608ZM638 1028H658L664 1046H632ZM662 1028H682L688 1046H656Z" fill="${mix(C.dk[1],C.mast,.35)}"/><path d="M627 1028H634L640 1046H631ZM651 1028H658L664 1046H655ZM675 1028H682L688 1046H679Z" fill="${C.dk[1]}"/>`;
 b+=`<path d="M609 862C596 900 560 950 556 1022L578 1010L609 988Z" fill="${C.red[0]}"/><path d="M609 862C602 900 586 950 584 1006L609 988Z" fill="${C.red[1]}" opacity=".55"/><path d="M609 862C596 900 560 950 556 1022L561 1019C566 952 598 902 609 872Z" fill="${mix(C.red[0],'#ffffff',dark?.12:.32)}"/><path d="M687 862C700 900 736 950 740 1022L718 1010L687 988Z" fill="${C.red[2]}"/><path d="M687 862C696 900 712 950 714 1007L687 988Z" fill="${mix(C.red[2],C.dk[1],.28)}"/>`;
 b+=band(404,1002,wh5)+nose(0,1,wh5)+nose(0,.30,rd)+band(404,416,rd)+band(850,858,rd)+band(700,732,dk)+band(984,1003,dk);
 // the pattern that shows how it rolls, seams, a cable duct and a hatch
 {const e3=[-1,-.36,.30,1];for(let j=0;j<2;j++)for(let i=0;i<3;i++)if((i+j)%2==0)b+=`<path d="M${f(K+e3[i]*h)} ${470+j*46}H${f(K+e3[i+1]*h)}V${516+j*46}H${f(K+e3[i]*h)}Z" fill="${i>1?C.dk[1]:C.dk[0]}"/>`}
 b+=`<path d="M609 446H687M609 590H687M609 640H687M609 790H687M609 920H687" stroke="${B[3]}" stroke-width="1.4" opacity=".75"/><path d="M662 574V700M662 732V850" stroke="${B[3]}" stroke-width="3.400"/><path d="M661 574V700M661 732V850" stroke="${B[1]}" stroke-width="1.2"/><rect x="622" y="604" width="17" height="24" rx="4" fill="none" stroke="${B[3]}" stroke-width="1.500"/><circle cx="614" cy="${VP}" r="5" fill="${mix(C.dk[1],'#000000',.25)}"/>`;
 b+=`<path d="M651 868C660 910 661 960 658 1030L645 1030C643 960 645 910 651 868Z" fill="${C.red[1]}"/><path d="M651 868C647 910 647 960 649 1030L645 1030C643 960 645 910 651 868Z" fill="${mix(C.red[0],'#ffffff',.12)}"/>`;
 b+=`<path d="M560 1034H606V1048H560ZM690 1034H738V1048H690Z" fill="${C.dk[0]}"/><path d="M560 1042H738V1050H560Z" fill="${C.dk[0]}"/><path d="M560 1034H606V1037H560ZM690 1034H738V1037H690Z" fill="${mix(C.dk[0],'#ffffff',.22)}"/><path d="M574 1048L560 1062H604L596 1048ZM702 1048L694 1062H738L724 1048Z" fill="${C.dk[1]}"/><path d="M596 1048H702L706 1058H592Z" fill="${mix(C.dk[1],'#000000',.35)}"/>`;
 if(snow)b+=`<path d="${cap}" fill="${sno[0]}"/><path d="M${x0-30} ${t-3}Q${x0} ${t-13} 750 ${t-10}T${x1+20} ${t-3}Z" fill="${sno[0]}"/><path d="M609 860C596 898 560 948 555 1022Q552 1000 562 964Q578 916 607 862ZM687 860C700 898 736 948 741 1022Q744 1000 734 964Q718 916 689 862Z" fill="${sno[0]}"/><path d="${poly([[633,285],[636,275],[641,267],[648,260],[655,267],[660,275],[663,285],[657,281],[651,284],[645,280],[639,285]])}" fill="${sno[0]}"/><path d="M558 1036Q582 1026 608 1036ZM688 1036Q714 1026 740 1036Z" fill="${sno[0]}"/>`;
 a+=`<g id="launch-r"><g ${G}>${b}</g></g>`}

/* ---- palms on a spit of land ---- */
{const zz=wide?1.25:1,ox=wide?(gap>90?-18:-60):-20,palm=(x,y,h,sd,l)=>{const q=k.rnd(sd);x=ox+20+x*zz;h*=zz;let t='',o=`M${f(x-h*.035)} ${y}Q${f(x+l*.4-h*.03)} ${f(y-h*.5)} ${f(x+l-h*.018)} ${f(y-h)}H${f(x+l+h*.018)}Q${f(x+l*.4+h*.035)} ${f(y-h*.5)} ${f(x+h*.045)} ${y}Z`;for(let i=0;i<10;i++){const a=-Math.PI*(.0+i/9)+(q()-.5)*.2,w=h*(.32+q()*.10),lx=d*Math.min(1,v/26)*w*.42,ex=x+l+Math.cos(a)*w+lx,ey=y-h+Math.sin(a)*w*.62+w*.36,px=x+l+Math.cos(a)*w*.55+lx*.3;t+=`M${f(x+l)} ${f(y-h)}Q${f(px)} ${f(y-h+Math.sin(a)*w*.98)} ${f(ex)} ${f(ey)}Q${f(px-w*.05)} ${f(y-h+Math.sin(a)*w*.56)} ${f(x+l)} ${f(y-h)}Z`}return o+t};
 const y=Z+6;a+=`<path d="${palm(44,y+8,50,3,-6)}${palm(72,y+9,41,9,6)}${palm(16,y+8,38,15,-4)}${palm(98,y+10,28,21,4)}" fill="${C.tree}"/><path transform="translate(${ox} 0)" d="M0 ${f(Z+24)}V${Z-2}Q${80*zz} ${Z-10} ${150*zz} ${Z+4}Q${200*zz} ${Z+12} ${236*zz} ${Z+20}Q${120*zz} ${Z+30} 0 ${Z+26}Z" fill="${C.tree}"/><path transform="translate(${ox} 0)" d="M0 ${Z}V${Z-2}Q${80*zz} ${Z-10} ${150*zz} ${Z+4}Q${200*zz} ${Z+12} ${236*zz} ${Z+20}Q${170*zz} ${Z+14} ${130*zz} ${Z+9}Q${70*zz} ${Z+1} 0 ${Z+5}Z" fill="${snow?sno[0]:mix(C.tree,C.tree2,.55)}"/>`}
out.push(k.top(k.full(L,a,defs.join('')),P(0,262)[1]<130));

/* ---- vapour ---- */
// each piece is drawn blowing to the left and turned round when the wind goes the other way
const vc=pick(s,{day:['#a9c2d8','#cadbe9','#ebf3f8','#ffffff'],'day-grey':['#93a3b0','#b2bfc9','#d3dbe1','#f1f5f6'],'day-storm':['#2f3d44','#4a5a5f','#74837f','#b3bcae'],dawn:['#ac93b0','#d6aab0','#f9ceb2','#fff3df'],dusk:['#9d84a6','#cc9ba3','#f4bc9c','#ffeacb'],'dawn-grey':['#8f8a9f','#b0a5b1','#d3c5c8','#f2e7e1'],'dawn-storm':['#302f3b','#4d4a55','#7d7478','#beb0a8'],night:['#3b4275','#5f6394','#a29cb6','#f3e6cb'],'night-grey':['#2f3859','#4d5575','#8b8a9d','#dfd3bd'],'night-storm':['#232b39','#3d4654','#6f7378','#bdb6a6']});
const piece=async(n,sx,sy,x,y)=>{const[cx,cy,cw,ch]=VAP[n],c=await k.tint('launch-vapor',vc,{crop:VAP[n]}),w=cw/PX*sx*sc,h=ch/PX*sy*sc,[px,py]=P(d<0?x:1296-x,y);let i=c;if(d>0){i=k.canvas(cw,ch);const q=i.getContext('2d');q.translate(cw,0);q.scale(-1,1);q.drawImage(c,0,0)}const e=k.image(i,d<0?px-w:px,py-h,w,h);e.style.transformOrigin=(d<0?'97%':'3%')+' 82%';return e};
// the stream moves by two copies of it: each drifts a little way downwind and swells while it fades in and out, one half a turn behind the other
const flow=(e,name,t,dx,dy,off)=>{e.style.setProperty('--dx',k.U(dx*d*sc));e.style.setProperty('--dy',k.U(dy*sc));e.style.animation=`${name} ${t}s linear ${k.at(t,off)} infinite`;return e};
const css=document.createElement('style');css.textContent='@keyframes launchflow{0%{opacity:0;transform:translate3d(0,0,0) scale(.86)}25%{opacity:.78}50%{opacity:1}75%{opacity:.78}100%{opacity:0;transform:translate3d(var(--dx),var(--dy),0) scale(1.10)}}@keyframes launchvent{0%{opacity:0;transform:scale(.45)}14%{opacity:.95}62%{opacity:.8}100%{opacity:0;transform:translate3d(var(--dx),var(--dy),0) scale(1.12)}}@keyframes launchring{0%{opacity:0;transform:scale(.12)}12%{opacity:.9}100%{opacity:0;transform:scale(1)}}@keyframes launchdip{0%,62%,100%{transform:none}70%,78%{transform:rotate(calc(var(--q)*46deg))}74%{transform:rotate(calc(var(--q)*39deg))}86%{transform:rotate(calc(var(--q)*-6deg))}}';out.push(css);
{const kind=v<7?'pool':v<16?'drift':'stream',sx=v<7?.78+v*.05:v<16?.78+(v-7)*.034:.74+Math.min(.36,(v-16)*.032),sy=v<7?1:v<16?.98:1,T=v<7?17:v<16?12:8.500,by=v<7?1064:v<16?1066:1078,m=await piece(kind,sx,sy,618,by),n=!s.calm&&await piece(kind,sx,sy,618,by);
 out.push(flow(m,'launchflow',T,v<7?22:v<16?34:52,v<7?-8:-7,T/2));if(n){n.style.opacity=0;out.push(flow(n,'launchflow',T,v<7?22:v<16?34:52,v<7?-8:-7,0))}
 // the same vapour lying round the frame, on both sides: it stays, and hides where the stream begins
 const c=await k.tint('launch-vapor',vc,{crop:VAP.pool}),q=k.canvas(270*PX,96*PX),x=q.getContext('2d');x.scale(PX,PX);const lay=(px,w,h,flip)=>{x.save();x.translate(px,96);if(flip)x.scale(-1,1);x.drawImage(c,0,-h,w,h);x.restore()};lay(0,118,72);lay(270,112,62,1);const[bx,bt]=P(513,970);out.push(k.image(q,bx,bt,270*sc,96*sc));
 out.push(flow(await piece(v<10?'vent':'jet',v<10?.9+v*.03:.55+Math.min(.5,(v-10)*.034),1,616,VP+(v<10?36:44)),'launchvent',v<10?13:9,v<10?16:40,-6,v<10?5:4))}

/* ---- the windsock ---- */
// limp under 5 mph, straight out over 20; its tail hangs lower than its mouth
{const lift=Math.max(0,Math.min(1,(v-3)/17)),R=80,[wx,wy]=P(740,296),l=12,n=5,ps=[[0,0]],as=[];for(let i=0;i<n;i++){const a=(82-80*lift**.85)*(.80+.20*i/(n-1)+(i&&lift<.98?.05*i*(1-lift):0))*Math.PI/180;as.push(Math.min(a,1.52));ps.push([ps[i][0]+Math.cos(as[i])*l*d,ps[i][1]+Math.sin(as[i])*l])}
 const hw=i=>(9.500-i*1.15)*(.66+.34*lift),nr=i=>{const a=as[Math.min(n-1,Math.max(0,i))],b=as[Math.max(0,i-1)],m=(a+b)/2;return[-Math.sin(m)*d,Math.cos(m)]};let b='';for(let i=0;i<n;i++){const[p,q,u,w]=[ps[i],ps[i+1],nr(i),nr(i+1)],A=hw(i),D=hw(i+1),c=i%2?C.b[0]:C.red[0],c2=i%2?C.b[2]:C.red[1];b+=`<path d="${poly([[p[0]-u[0]*A,p[1]-u[1]*A],[q[0]-w[0]*D,q[1]-w[1]*D],[q[0]+w[0]*D,q[1]+w[1]*D],[p[0]+u[0]*A,p[1]+u[1]*A]])}" fill="${c}"/><path d="${poly([[p[0]+u[0]*A*.15,p[1]+u[1]*A*.15],[q[0]+w[0]*D*.15,q[1]+w[1]*D*.15],[q[0]+w[0]*D,q[1]+w[1]*D],[p[0]+u[0]*A,p[1]+u[1]*A]])}" fill="${c2}"/>`}
 const u=nr(0),A=hw(0);b+=`<path d="M${f(-u[0]*A)} ${f(-u[1]*A)}L${f(u[0]*A)} ${f(u[1]*A)}" stroke="${C.dk[0]}" stroke-width="2.200" stroke-linecap="round"/><circle r="3" fill="${C.mast}"/>`;
 out.push(k.anim(k.part(wx-R*sc,wy-R*sc,R*2*sc,R*2*sc,b,{vb:`${-R} ${-R} ${R*2} ${R*2}`}),'sway',{t:v<7?3.600:v<16?1.900:1.100,a:v<7?2.5:v<16?4:3.2}))}

/* ---- lamps ---- */
let glow=[];
if(lamps){const o=dark||fog?1:.75;let b='';const G0=(x,y,q,id='launch-lz',p=1)=>`<circle cx="${x}" cy="${y}" r="${q}" fill="url(#${id})" opacity="${p}"/>`,n=dark||fog;
 if(n)for(const[x,y]of LP)b+=`<path d="M${x-9} ${y+3}H${x+9}L${x+3} ${y+13}H${x-3}Z" fill="${C.dk[1]}"/>`+G0(x,y,fog?64:44);
 for(let i=0;i<4;i++){const y=382+i*176;b+=G0(784,y-10,n?fog?30:22:14)+G0(716,y-10,n?fog?26:18:12)+`<circle cx="784" cy="${y-10}" r="2.600" fill="#fff7dc"/><circle cx="716" cy="${y-10}" r="2.400" fill="#fff7dc"/>`}
 b+=G0(486,wide?800:686,n?18:12,'launch-lr',.9)+(XR>858?G0(842,660,n?18:12,'launch-lr',.9):'');
 const[x0,y0]=P(420,260),w=(XR-420)*sc,h=(1200-260)*sc,z={defs:rg('launch-lz',[[0,'#fff8e4',1],[.14,lamp,.85],[.42,lamp,.24],[1,lamp,0]])+rg('launch-lr',[[0,'#fff',1],[.22,'#ff8a76',.9],[.5,'#ff5a4a',.28],[1,'#ff5a4a',0]]),vb:`420 260 ${f(XR-420)} 940`};
 glow=[k.part(x0,y0,w,h,`<g opacity="${o}">${b}</g>`,z)];
 const[rx,ry]=P(740,282);glow.push(k.anim(k.part(rx-34,ry-34,68,68,`<circle cx="34" cy="34" r="${n?32:20}" fill="url(#launch-lr2)"/>`,{defs:rg('launch-lr2',[[0,'#fff',1],[.16,'#ff8a76',.95],[.45,'#ff5a4a',.32],[1,'#ff5a4a',0]])}),'pulse',{t:2.6}))}
if(fog)out.push(k.fog(s,E,{y:Z-H*.015,amt:.92}));out.push(...glow);
if(storm){const x=FM[0]-(wide?28:0);
 // the first strike shines on the water
 const e=k.part(x-70,Z+4,140,wd,`<path d="${Array.from({length:12},(_,i)=>lens(70+(i%3-1)*9,8+i*wd/12.5,26+i*7,2.2+i*.3)).join('')}" fill="#fff3c4" opacity=".55"/>`,{cls:'sflash'});e.style.setProperty('--t','11s');e.style.setProperty('--dl',k.at(11));e.style.setProperty('--o','.7');out.push(e)}

/* ---- movement on the water ---- */
if(rain){const r=k.rnd(63);let st='';for(let i=0;i<W/804*20;i++){const t=r(),x=r()*W,y=14+t*(wd-24),q=(9+r()*13)*(.5+t*.8);st+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(q)}" ry="${f(q*.26)}"/>${i%2?`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(q*.5)}" ry="${f(q*.13)}"/>`:''}`}
 out.push(k.part(0,Z,W,wd+10,`<g fill="none" stroke="${night?'#aab6dc':'#ffffff'}" stroke-width="1.5" opacity="${night?.45:.6}">${st}</g>`));
 if(!s.calm)[[.12,.35],[.42,.74],[.90,.6]].forEach(([x,y],i)=>{const q=26+y*14,e=k.part((wide?gap>90?i<2?gap*(.2+x*1.4):W-gap*.5:W*x:W*x)-q,Z+wd*y-q*.27,q*2,q*.54,`<ellipse cx="${q}" cy="${f(q*.27)}" rx="${f(q-2)}" ry="${f(q*.27-2)}" fill="none" stroke="${night?'#c3cdec':'#ffffff'}" stroke-width="1.800"/>`);e.style.opacity=0;e.style.animation=`launchring ${3.4+i*.5}s linear ${k.at(3.4+i*.5,i*1.3)} infinite`;out.push(e)})}
else{const n=Math.round(W/804*24),e=k.part(0,Z,W,wd+10,`<g opacity="${night?.5:storm?.35:fair?.95:.55}">${glint(n,rough?5:67,()=>0,()=>W,12,wd-4,rough?1.3:1,night?mix(C.gl,'#b9c4ee',.45):C.gl)}</g>`);out.push(rough?k.anim(e,'bob',{t:2.6,a:2.6}):k.anim(e,'pulse',{t:fog?6:4}))}

/* ---- gulls, far off on fair days ---- */
if(s.w=='clear'&&!night){const c=mix(dawn?'#5d4a6b':'#4d6b84',Q[2],.25),gull=(x,y,z,t)=>`<path transform="translate(${x} ${y}) scale(${z}) rotate(${t})" d="M-13 -1Q-7 -9 0 0Q7 -9 13 -1Q7 -5.500 0 3.200Q-7 -5.500 -13 -1Z"/>`,e=k.part(0,wide?250:Z*.70,150,64,`<g fill="${c}">${gull(24,40,1,-8)}${gull(66,18,.8,6)}${gull(98,38,.66,-4)}${gull(132,24,.5,8)}</g>`),z={t:v<16?95:60,rest:wide?W*.50:128,dy:-34,off:20};out.push(d<0?k.fly(e,{x0:W+20,x1:-170,...z}):k.fly(e,{x0:-170,x1:W+20,...z}))}

/* ---- the near bank ---- */
// how far the two sides of a blade bow out, whichever way it leans
const bend=(l,o)=>l<0?o<0?l*.3-2:l*.2:o<0?l*.2:l*.3+2;
const top0=Z+wd-46,hb=H-top0+2,shore=(y,A,s0)=>x=>y+Math.sin(x*.012+s0)*A+Math.sin(x*.031+s0*2)*A*.4,lean=d*Math.min(.62,v*.027),z0=wide?.8:1;
{let b='';const bank=(y,c,A,n,h,s0,tip)=>{const q=k.rnd(s0),e=shore(y,A,s0),p=[];for(let x=-20;x<=W+44;x+=40)p.push([x,e(x)]);let t='',u='';n=Math.round(n*W/804);for(let i=0;i<n;i++){const x=q()*(W+20)-10,yb=e(x)+4,hh=h*(.45+q()*.75)*(snow?.7:1),l=(lean-.10+q()*.20)*hh,w=i%4?2.4:.3,o=`M${f(x-w)} ${f(yb+3-w)}Q${f(x+bend(l,-1)-(i%4?0:1.2))} ${f(yb-hh*.6)} ${f(x+l)} ${f(yb-hh)}Q${f(x+bend(l,1))} ${f(yb-hh*.5)} ${f(x+w)} ${f(yb+3-w)}Z`;i%4?t+=o:u+=o}
  const body=curve(p)+`V${f(hb+20)}H-20Z`;return snow?`<path d="${t}${u}" fill="${mix(C.reed,'#b59a78',.5)}"/><path d="${body}" fill="${c}"/>`:`<path d="${body}${t}" fill="${c}"/><path d="${u}" fill="${tip}"/>`};
 const S3=snow?[mix(sno[0],sno[1],.75),mix(sno[0],sno[1],.35),sno[0]]:[C.g3,C.g1,C.g2],m=wide?.62:Math.max(.66,sc),y0=52;
 // damp sand where the water meets the grass
 b+=`<path d="${curve(Array.from({length:Math.ceil(W/60)+2},(_,i)=>[i*60-20,shore(y0-7*m,14*m,4)(i*60-20)+3*Math.sin(i*1.7)]))}V${y0+60}H-20Z" fill="${snow?mix(sno[1],WA[1],.4):mix(C.g3,WA[1],.55)}" opacity=".8"/>`;
 b+=bank(y0,S3[0],14*m,150,34*m,4,snow?'':C.gt)+bank(y0+58*m,S3[1],16*m,130,44*m,9,mix(C.g1,C.gt,.4))+bank(y0+168*m,S3[2],14*m,110,58*m,13,mix(C.g2,C.g1,.55));
 out.push(k.part(0,top0,W,hb,b))}
// tall reeds that sway: blades and cattails, grown from one root
const tuft=(w,y,sd,h,c)=>{const q=k.rnd(sd);let o='';for(let i=0;i<11;i++){const x=w*(.5+(i/10-.5)*.52),hh=h*(1-Math.abs(i/5-1)*.6)*(.7+q()*.5),l=(lean+(q()-.5)*.7)*hh;o+=`M${f(x-4)} ${f(y+2)}Q${f(x+bend(l,-1))} ${f(y-hh*.6)} ${f(x+l)} ${f(y-hh)}Q${f(x+bend(l,1))} ${f(y-hh*.4)} ${f(x+5)} ${f(y+2)}Z`}return`<path d="${o}M${f(w*.2)} ${y}Q${f(w*.5)} ${f(y-22)} ${f(w*.8)} ${y}Q${f(w*.5)} ${f(y+9)} ${f(w*.2)} ${y}Z" fill="${c}"/>`};
const reeds=(x,y,h,n,sd,t,gc=C.g1)=>{const q=k.rnd(sd),w=h*1.5;let a1='',a2='',ca='',cl='';for(let i=0;i<n;i++){const x0=w/2+(q()-.5)*h*.34,hh=h*(.5+q()*.48),l=(lean*.9+(q()-.5)*.36)*hh,b=2+q()*1.4,o=`M${f(x0-b)} ${h}Q${f(x0+l*.2-b)} ${f(h-hh*.55)} ${f(x0+l)} ${f(h-hh)}Q${f(x0+l*.2+b)} ${f(h-hh*.52)} ${f(x0+b)} ${h}Z`;i%3?a1+=o:a2+=o;
  if(i%4==1){const c=hh*.92,lx=l*.62,cx=x0+lx,cy=h-c;cl+=`M${f(x0)} ${h}Q${f(x0+lx*.2)} ${f(h-c*.55)} ${f(cx)} ${f(cy)}`;const an=f(lx/c*62);ca+=`<path transform="translate(${f(cx)} ${f(cy)}) rotate(${an})" d="M-3.600 0Q-3.600 -4 0 -4Q3.600 -4 3.600 0V17Q3.600 21 0 21Q-3.600 21 -3.600 17ZM-.7 -14H.7V-3H-.7Z"/>`}}
 return k.anim(k.part(x-w/2,y-h,w,h,`<path d="${cl}" stroke="${C.reed}" stroke-width="2" fill="none"/><path d="${a1}" fill="${C.reed}"/><path d="${a2}" fill="${mix(C.reed,C.g1,.5)}"/><g fill="${C.cat}">${ca}</g>${snow?`<path d="M${f(w*.28)} ${h}Q${f(w/2)} ${f(h-16)} ${f(w*.72)} ${h}Z" fill="${sno[0]}"/>`:tuft(w,h,sd+3,26,gc)}`),'sway',{t,a:Math.min(3.2,.8+v*.09),o:'50% 100%'})};
const bx=wide?gap>90?gap*.62:W*.5:P(452,0)[0],by=Z+(wide?wd+26:wd+52*Math.max(.62,sc)),bz=wide?.98:Math.max(.72,sc)*1.02;
out.push(wide?reeds(gap>90?gap*.18:30,Z+wd+44,150,15,31,5.2):reeds(W-34,Z+wd+62*sc,112*Math.max(.7,sc),14,31,5.2));if(wide?gap>90:1)out.push(wide?reeds(W-gap*.22,Z+wd+56,130,13,57,6.1):reeds(bx+92*bz,by+26*bz,118*bz,11,57,6.1));
/* ---- a wading bird ---- */
{const c=C.bird,w=150*bz,F=d>0?-1:1,box=(b,o)=>k.part(bx-75*bz,by-112*bz,w,124*bz,`<g transform="translate(75 112) scale(${F} 1)">${b}</g>`,{vb:'0 0 150 124',css:o});
 out.push(box(`<path d="M-4 1L-2 -40L1 -40L-1 1ZM6 1L7 -40L10 -40L9 1Z" fill="${mix(c[1],c[2],.35)}"/><path d="M-30 -31C-18 -58 6 -65 18 -56C22 -50 14 -40 0 -37C-10 -35 -20 -33 -30 -31Z" fill="${c[0]}"/><path d="M-30 -31C-22 -46 -8 -54 8 -53C6 -44 -4 -39 -12 -37Z" fill="${c[1]}"/><path d="M-9 2q7 -4 14 0q-7 4 -14 0ZM2 2q7 -4 14 0q-7 4 -14 0Z" fill="${mix(C.g3,C.g2,.5)}" opacity=".6"/>`));
 const hd=box(`<path d="M8 -50C20 -60 8 -76 14 -90C17 -97 25 -98 28 -94L47 -89L28 -88.500C22 -86 18 -80 21 -70C24 -60 20 -48 10 -47Z" fill="${c[0]}"/><path d="M27 -94.500L47 -89L28 -88.500Z" fill="${c[2]}"/><path d="M19 -96L2 -100L19 -92.500Z" fill="${c[1]}"/><circle cx="23.500" cy="-92" r="1.200" fill="${c[1]}"/>`,`transform-origin:${f((75+F*13)/1.5)}% ${f(58/1.24)}%;`);
 // it dips its head now and then; at night and in hard weather it stands still
 if(!dark&&!snow)hd.style.animation=`launchdip 17s ease-in-out ${k.at(17,3)} infinite`;hd.style.setProperty('--q',F);out.push(hd)}
out.push(k.fall(s,L));return out}})})();
