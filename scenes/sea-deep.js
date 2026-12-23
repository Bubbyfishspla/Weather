// Deep water: a chart of the sea floor far from any coast, as ocean survey ships make them. Always dark, drawn in lines of teal light.
// The floor is made here: a rise with a canyon, a ridge cut by faults, volcanoes and a trench are placed by hand and roughened with noise. Contour steps, shading, depths and the echo profile are all read from those same heights.
// The weather lies over it as a thin layer of light: flow lines, swell and the signs weather maps use. Every place, name and depth is made up.
(()=>{
const C=SCN.kit.carto,{ml,lim,ease,xy}=C,RAD=Math.PI/180,TAU=Math.PI*2,mix=SCN.kit.mix,T=C.text;
/* ---- colours ---- */
// the depth of every step in metres, and the colours between them from the bottom of the trench up to the top of a seamount
const LV=[8000,7000,6000,5400,4800,4400,4000,3600,3200,2800,2400,2000,1600,1200,900];
const SEA=['#02060d','#030b16','#041120','#05192b','#07223a','#0a2d49','#0e3a5a','#13496b','#1a5b7c','#23708c','#2f889b','#40a0a8','#55b7b3','#6fcbbd','#8fddc8','#a9e6d2'];
const INK='#c9f3ee',NAME='#9fdfe0',SND='#79bcc6',TEAL='#3ee0c8',BLUE='#5ab8ff',CAB='#c79be8',HOT='#ffb35c';
// what the sky does to the colours: a tint and how much of it
const SKY={clear:['#0b5a78',0],partly:['#0b3f58',.06],cloudy:['#1d4059',.34],fog:['#3c5664',.34],rain:['#1c3a4e',.34],snow:['#2b4766',.32],storm:['#05090d',.40]};

/* ---- where things stand, in the units of the 804 x 1748 test phone ---- */
// a tablet held upright packs its page closer at the top, so heights are squeezed to match
const SQ=[[0,0],[206,78],[410,262],[560,398],[636,500],[1088,830],[1748,1500]];
function plan(L,p,s){if(L.wide)return wide(L,p);const tab=L.W*L.u>760,Y=tab?v=>{let i=1;while(i<SQ.length-1&&SQ[i][0]<v)i++;const[a,b]=[SQ[i-1],SQ[i]];return p.Y(b[1]+(a[1]-b[1])*(b[0]-v)/(b[0]-a[0]))}:p.Y,P=(x,y,...o)=>[x,Y(y),...o],m=a=>a.map(q=>P(...q)),W=L.W,names=[[m([[486,458],[556,524],[660,548],[784,506]]),'OSTERLEE SEAMOUNT',{size:16.5,gap:4}],[m([[480,1030],[590,978],[694,914]]),'MARROW TRENCH',{size:14,gap:2.2}],[m([[236,884],[250,980],[266,1088]]),'TAMSIN FRACTURE ZONE',{size:11.5,gap:1.4}],[m([[226,672],[340,664],[470,668]]),'SALLOW PLAIN',{size:16,gap:9}],[m([[610,800],[700,782],[800,764]]),'WINDLASS RISE',{size:13,gap:3}]];
 return{z:tab?.92:1,...tab?{names:[[[[506,p.Y(274)],[612,p.Y(311)],[730,p.Y(276)]],'OSTERLEE SEAMOUNT',{size:14,gap:2.2}]],nav:[W-13,p.Y(210)],moon:[392,p.Y(300)],bare:1}:{names,strip:P(568,652,222,78),AB:[s.temp>99||s.temp<-9?P(494,322):P(462,306),P(800,470)],key:P(20,878,13,150),scale:P(300,1072,190),nav:P(793,836),deep:P(757,936),moon:P(540,1072)},
  rise:[...P(-60,-40),360,250,2300],
  ridge:{o:P(402,846),a:-11,cut:[-196,-14,170],off:[34,-30,26,-34],w:80,top:2500},
  great:P(640,394,124,4500),
  mounts:[P(500,262,36,2500),P(420,150,32,2300),P(300,96,24,1500),P(708,66,50,2900),P(764,598,36,2600),P(592,560,20,1000),P(610,1420,44,2300),P(450,1500,34,1900),P(310,1620,40,2300)],
  canyon:m([[-40,24],[50,66],[150,52],[236,92],[270,160],[322,226],[404,250],[428,330],[410,420],[440,510],[520,580],[600,650]]),
  gully:[m([[60,-20],[90,20],[150,52]]),m([[190,-10],[210,40],[236,92]]),m([[-20,170],[60,150],[120,110],[150,52]]),m([[200,250],[262,232],[322,226]])],
  trench:m([[880,880],[772,940],[650,1010],[510,1096],[340,1216],[180,1330],[80,1470],[40,1640],[60,1840]]),
  lanes:[178,3,48,[-150,150],[0,-4]],lead:[m([[-96,1022],[60,985]]),m([[690,700],[904,618]])],
  cable:m([[-20,1064],[60,1010],[110,900],[176,770],[280,700],[420,690],[540,712],[640,664],[720,650],[830,560]]),
  drifter:m([[300,1014],[322,1000],[346,1010],[352,1028],[336,1032],[334,1012],[362,996],[396,1002],[410,1022],[394,1034],[384,1016],[410,996],[446,1000],[470,1016],[500,1006],[524,990]]),
  tab,buoy:tab?[392,p.Y(178)]:P(104,748),
  vents:[-86,84,262],wreck:P(720,560),grid:P(134,402,268),
  warn:tab?[676,p.Y(112)]:P(662,470),float:P(150,1000),whale:m([[870,530],[800,560],[720,604],[640,626],[560,646],[470,700],[330,706],[200,690],[60,660],[-60,640]]),
  clouds:[P(716,300,74,34),P(454,930,96,38),P(136,846,66,32),P(560,90,96,34),P(666,860,62,28)],deck:[P(660,330,230,230),P(660,760,230,120),P(140,800,190,120),P(420,60,420,90),P(420,980,220,60)],
  wet:[P(650,420,200,200),P(690,760,150,150),P(420,880,260,120),P(130,900,170,110)],mist:[P(620,250,280,190),P(330,60,440,130),P(180,760,250,130),P(560,700,260,90)],
  signs:m([[592,924],[728,322],[470,790],[188,1016],[560,470]]),eye:P(662,330),mass:[P(700,250,170,130),P(760,420,120,150),P(560,170,170,90)]}}

// on a computer: the great seamount stands in the gap between the temperature and the sun's arc, the trench runs down the left margin and the ridge, with the ship, down the right one
function wide(L,p){const{W,H}=L,Y=p.Y,z=1/L.u,[g0,,g1]=p.open.gap,gw=g1-g0,m=p.words[1][0]+10,x=(g0+g1)/2,r=W-m*.47,bare=m<100,sx=p.words[3][2]+26*z,k=Math.min(1,m/150),v=p.Y(462),mid=(v+H)/2;
 return{z,bare,rise:[W*.10,-50,400*z,230*z,2300],tw:Math.min(56,m*.30/z),
  ridge:{o:[r,mid],a:83,cut:[-250,-96,70,220].map(q=>q),off:[14,-16,15,-15,12],w:62,top:2500},
  great:[x,Y(208),Math.min(112*z,gw*.265),4500],
  mounts:[[g0+gw*.10,Y(96),30*z,2300],[g1+60*z,Y(84),34*z,2500],[g1+190*z,Y(70),26*z,1800],[g0-60*z,Y(404),24*z,1500],[m*.5,Y(150),34*k*z,2300],[W*.55,H-120*z,50*z,2600]],
  canyon:[[W*.13,-40],[W*.17,Y(40)],[g0-140*z,Y(66)],[g0-30*z,Y(92)],[g0+6*z,Y(170)],[g0-8*z,Y(260)],[g0+26*z,Y(340)],[g0+90*z,Y(420)],[g0+130*z,Y(520)],[g0+240*z,Y(640)]],
  gully:[[[W*.10,-20],[W*.125,Y(30)],[W*.17,Y(40)]],[[W*.21,-20],[W*.215,Y(30)],[g0-140*z,Y(66)]],[[g0-120*z,Y(200)],[g0-50*z,Y(140)],[g0-6*z,Y(150)]]],
  trench:[[-70*z,Y(290)],[m*.30,Y(400)],[m*.50,Y(540)],[m*.46,H*.82],[m*.7,H+60]],
  lanes:[0,2,Math.min(44,m*.34/z),[-88,150],[0,0]],lead:[[[r-m*.05,H+96*z]],[[r+m*.1,Y(200)],[r-m*.2,Y(60)],[r-m*.4,-96*z]]],
  cable:[[W+20,Y(300)],[W-m*.9,Y(400)],[W-m*1.4,Y(455)],[W*.6,Y(456)],[W*.3,Y(456)],[m,Y(458)],[m*.7,Y(500)],[-20,Y(560)]],
  drifter:bare?null:[[0,0],[22,-14],[46,-4],[52,14],[36,18],[34,-2],[62,-18],[96,-12],[104,10]].map(([a,b])=>[m*.5+(a-52)*k*z,Y(330)+b*z]),
  buoy:bare?[W-m-70*z,Y(420)]:[r-7*z,Y(150)],strip:[sx,Y(394),Math.min(230*z,W-m-sx-(bare?160*z:190*z)),58*z],AB:[[x-150*z*Math.min(1,gw/400/z),Y(140)],[x+150*z*Math.min(1,gw/400/z),Y(272)]],
  key:bare?null:[16*z,H-190*z,12*z,150*z],scale:bare?null:[W-m-150*z,Y(436),140*z],nav:bare?[W-13*z,Y(200)]:[W-15*z,H-130*z],deep:bare?null:[m*.47,Y(600)],
  names:[[[[x-gw*.36,Y(290)],[x,Y(348)],[x+gw*.36,Y(290)]],'OSTERLEE SEAMOUNT',{size:Math.min(16,gw/z/23),gap:Math.min(3.4,gw/z/120)}],...bare?[]:[[[[m*.80,Y(470)],[m*.86,Y(580)],[m*.80,Y(700)]],'MARROW TRENCH',{size:13,gap:2.4}],[[[W-m*.12,Y(500)],[W-m*.10,Y(610)],[W-m*.12,Y(720)]],'WINDLASS RISE',{size:12.5,gap:3}],[[[8*z,Y(226)],[m*.45,Y(218)],[m*.94,Y(226)]],'SALLOW PLAIN',{size:Math.min(12.5,m/z/11.5),gap:1.2}]]],
  vents:bare?[]:[-170,-10,160],wreck:bare?null:[W-m*.72,Y(268)],grid:[x,Y(214),268*z],moon:[W-m-190*z,Y(432)],float:bare?null:[W-m*.2,Y(330)],warn:[x-gw*.30,Y(104)],
  whale:[[W+70*z,Y(84)],[g1+60*z,Y(84)],[x+90*z,Y(80)],[x-60*z,Y(84)],[g0+14*z,Y(130)],[g0-4*z,Y(240)],[g0+26*z,Y(370)],[g0+90*z,Y(480)]],
  clouds:[[x+118*z,Y(128),66*z,30*z],[m*.5,Y(480),Math.min(60*z,m*.42),26*z],[r,Y(400),Math.min(60*z,m*.42),28*z],[x-gw*.27,Y(318),Math.min(56*z,gw*.14),24*z],[W*.66,Y(424),90*z,24*z]],
  deck:[[x+10*z,Y(200),220*z,190*z],[W-m*.4,Y(330),170*z,330*z],[m*.3,Y(620),130*z,240*z],[W*.68,Y(420),260*z,70*z],[W*.8,Y(70),260*z,60*z]],
  wet:[[x+30*z,Y(214),190*z,170*z],[W-m*.45,Y(420),130*z,280*z],[m*.5,Y(330),120*z,190*z]],mist:[[x,Y(170),290*z,170*z],[m*.3,Y(140),190*z,240*z],[W-m*.4,Y(320),160*z,270*z],[W*.68,Y(425),300*z,70*z]],
  signs:[[x+146*z,Y(100)],[r-8*z,Y(286)],[m*.36,Y(384)],[x-134*z,Y(256)],[m*.26,Y(86)]],eye:[x+36*z,Y(180)],mass:[[x+70*z,Y(130),150*z,100*z],[x+130*z,Y(260),90*z,130*z],[W-m*.35,Y(250),130*z,200*z]]}}

/* ---- the sea floor ---- */
let kept={}; // kept until the screen changes, so a change of weather or light draws faster
function floor(L,G){const key=JSON.stringify([L.W,L.H,G.great]);if(kept.key!=key)kept={key,...make(L,G)};return kept}
function make(L,G){const n=C.noise(17),n2=C.noise(41),z=G.z,R=G.ridge,ca=Math.cos(R.a*RAD),sa=Math.sin(R.a*RAD),ce=G.canyon[G.canyon.length-1],cy=C.near2(C.bend(G.canyon,14),90*z),gu=G.gully.map(l=>C.near2(C.bend(l,14),40*z)),tr=C.near2(C.bend(G.trench,40*z),260*z),M=[[...G.great,1],...G.mounts.map(q=>[...q,0])];
 // where a point lies along the ridge (u) and across it (v), and how far it is from the nearest fault
 const at=(x,y)=>{const dx=x-R.o[0],dy=y-R.o[1],w=C.fbm(n,x/90/z,y/90/z,2),u=dx*ca+dy*sa+w*9*z;let v=-dx*sa+dy*ca,i=0,e=1e3;R.cut.forEach((c,j)=>{if(u>c*z)i=j+1;e=Math.min(e,Math.abs(u-c*z))});return[u,v-R.off[i]*z+w*10*z,e/z,i]};
 const g=C.grid(L,(x,y)=>{let h=-5050+C.fbm(n2,x/210/z,y/210/z,3)*260;const[a,b,c,d,e]=G.rise;h+=e*Math.exp(-(((x-a)/c)**2+((y-b)/d)**2)*(1+.3*n(x/120/z,y/120/z)));
  // the ridge: steep near its rift, gentle farther off, cut and shifted by faults
  const[u,v,q]=at(x,y),av=Math.abs(v)/z,far=Math.exp(-((av/(R.w*2.3))**2.4));h+=R.top*Math.exp(-((av/R.w)**.95))*(.9+.25*C.fbm(n,u/110/z,v/60/z,2));h-=1150*Math.exp(-((av/9)**2));h-=far*620*Math.exp(-((q/7)**2));
  // the trench, with a low swell on its near side
  const t=tr(x,y)/z;h-=4300*Math.exp(-((t/(G.tw||62))**1.7))*(1+.12*C.fbm(n2,x/90/z,y/90/z,2));h+=260*Math.exp(-(((t-150)/60)**2));
  // seamounts, each a star of rift arms with gullies between them; the great one has a crater with a young cone in it
  for(const[a,b,r,H,big]of M){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy);if(d>r*3.4)continue;const o=Math.atan2(dy,dx),arm=big?.16*Math.cos(3*o+1.1)+.07*Math.cos(5*o+.4):.13*Math.cos(3*o+a),k=r*(1+arm+(big?.30:.34)*C.fbm(n,Math.cos(o)*1.7+a/60,Math.sin(o)*1.7+b/60,3)+.09*C.fbm(n2,x/26/z,y/26/z,2)),e=d/k;let q=H*(big?Math.max(0,1-e/2.05)**1.55*.55+.45*Math.exp(-e*e*1.5):Math.exp(-(e**1.35)*1.35));
   if(big){const c=d/(r*.27);q=Math.min(q,H*.80);if(c<1.3)q-=900*ease((1.12-c)/.5)-560*Math.exp(-(((dx-r*.05)/(r*.085))**2+((dy+r*.03)/(r*.085))**2))}else{q=Math.min(q,H*.84);if(r>30*z&&d<r*.30)q-=330*ease((r*.26-d)/(r*.14))}h+=q}
  // the canyon, deep where it leaves the rise and a shallow channel at its far end
  const cc=cy(x,y)/z,dn=lim(Math.hypot(x-ce[0],y-ce[1])/(560*z));h-=lim(dn*7)*(330+1240*dn)*Math.exp(-((cc/ml(8,17,dn))**2));h+=lim(dn*5)*110*Math.exp(-(((cc-26)/10)**2));gu.forEach(f=>{const d=f(x,y)/z;if(d<36)h-=620*Math.exp(-((d/8)**2))});return h},{c:7*z,M:36});
 // The fine grain of the floor, for the shading only: long low hills beside the ridge and scree on the mounts. It is sharp where the ship has sounded and dim elsewhere.
 const[cx,ln,gap,[u0,u1]]=G.lanes,hw=ln*gap/2*z,sw=(x,y)=>{const dx=x-R.o[0],dy=y-R.o[1],u=dx*ca+dy*sa,v=-dx*sa+dy*ca-G.lanes[4][1]*z;return lim((Math.min(u-u0*z,u1*z-u,hw-Math.abs(v))/z+4)/5)};
 const fine=C.grid(L,(x,y)=>{const[u,v,q]=at(x,y),av=Math.abs(v)/z,h=g.at(x,y),far=Math.exp(-((av/230)**2.2)),w=sw(x,y);return h+far*lim(q/14)*ml(230,390,w)*C.ridge(n2,u/190/z,v/14/z,2)*(av<12?.2:1)+(h>-4500?1:.35)*110*C.fbm(n,x/16/z,y/16/z,3)+(w>0?w*(150*n(u/22/z,v/6/z)+90*n2(x/7/z,y/7/z)):0)},{c:4*z,M:16});
 const steps=LV.map(v=>C.trace(g,-v,{st:7*z,min:44*z}).map(l=>l.map((q,i)=>{const n=l.length,a=l[(i+n-1)%n],b=l[(i+1)%n];return[(a[0]+b[0]+q[0]*2)/4,(a[1]+b[1]+q[1]*2)/4]}))).map(ls=>{const d=new Path2D();for(const l of ls){const n=l.length;l.forEach((q,i)=>{const b=l[(i+1)%n];if(!i)d.moveTo((q[0]+l[n-1][0])/2,(q[1]+l[n-1][1])/2);d.quadraticCurveTo(q[0],q[1],(q[0]+b[0])/2,(q[1]+b[1])/2)});d.closePath()}return[d,ls]}); // each step as a shape to fill, and as points
 return{g,fine,at,steps,ca,sa,hw}}

/* ---- the chart ---- */
SCN.reg('sea-deep',{async build(k,s,L){
 const{f}=k,{W,H}=L,p=C.page(s,L),G=plan(L,p,s),z=G.z,{g,fine,steps,ca,sa,at}=floor(L,G),w=s.w,day=s.p=='day',dusk=s.p=='dawn',night=s.p=='night',fair=/clear|partly/.test(w),out=[],lt=C.light(s),l0=Math.hypot(lt[0],lt[1]),ux=lt[0]/l0,uy=lt[1]/l0;
 const tab=!L.wide&&W*L.u>760,WB=L.wide||tab?p.words.slice(1,-1):p.words.slice(2),RW=L.wide?[[p.words[4][0],0,p.words[4][2],p.words[0][3]],...p.words.slice(1)]:p.words,R=C.room(RW),R0=C.room(RW),moon=(1-Math.cos(s.moon*TAU))/2;
 const inW=(x,y,m=8)=>!R0.ok(x,y,m*2,m*2);

 /* the painted floor */
 const[tc,ta]=SKY[w],col=SEA.map((c,i)=>{const t=i/15;if(day)c=mix(c,i<4?'#0a3a5c':i<9?'#1c86a6':'#7be0d6',(fair?1:.35)*(i<3?.10:i<9?.22:.16));if(night)c=mix(c,i<8?'#010610':'#0a2a55',i<8?.36:.44);if(dusk)c=mix(c,s.rise?'#4a3a72':'#4a2f52',.10+.10*t);return mix(c,tc,ta*(w=='storm'?.35+.65*t:.45+.55*t))});
 const warm=s.rise?'#ffa9b4':'#ffb45e',edge=dusk?mix('#7ff5e2',warm,fair?.95:.55):night?'#86bfff':'#9dfff0',glow=night?.34+.36*moon:fair?1:.72;
 // takes a drawing down to keep (0 to 1) behind the words, with a soft edge
 const calm=(c,keep,soft=30,n=6)=>{const q=c.getContext('2d');q.save();q.setTransform(c.width/W,0,0,c.height/H,0,0);q.globalCompositeOperation='destination-out';q.fillStyle=`rgba(0,0,0,${1-keep**(1/n)})`;for(let i=0;i<n;i++){const e=soft*(1-i/(n-1));q.beginPath();for(const[a,b,c,d]of WB)q.rect(a-e,b-e,c-a+e*2,d-b+e*2);q.fill()}q.restore();return c};
 const ground=C.paint(L,q=>{q.fillStyle=col[0];q.fillRect(0,0,W,H);q.lineJoin='round';
  steps.forEach(([d],i)=>{q.save();q.translate(-ux*5*z,-uy*5*z);q.strokeStyle='#00040a';for(const[w,a]of[[14,.14],[6,.24]]){q.lineWidth=w*z;q.globalAlpha=a;q.stroke(d)}q.restore();q.fillStyle=col[i+1];q.fill(d)});
  q.drawImage(calm(C.shade(fine,L,{dir:lt,lift:.016/z,dark:'#00030a',lite:dusk?warm:night?'#7fa8e8':'#9ff0e8',most:fair?.78:.6,glow:(dusk?.6:night?.10+.2*moon:.46)*(fair?1:.55),u:2.4,mask:(x,y)=>{const h=g.at(x,y);return ml(.15,1,ease((h+7600)/2200))*(dusk?ml(.55,1,ease((h+4700)/1900)):1)}}).lastChild,.45),0,0,W,H);
  // the lit rim of every step, brightest where it faces the light and faint behind the words
  const calmer=C.softly(WB,0,34*z);steps.forEach(([,ls],i)=>{const B=[0,1,2,3,4].map(()=>new Path2D());for(const l of ls){const n=l.length;let was=-1;for(let j=0;j<n;j++){const a=l[(j+n-1)%n],e=l[j],b=l[(j+1)%n],dx=b[0]-a[0],dy=b[1]-a[1];if(e[0]<-9||e[0]>W+9||e[1]<-9||e[1]>H+9){was=-1;continue}const m=Math.max(0,Math.min(4,Math.floor(((dx*uy-dy*ux)/(Math.sqrt(dx*dx+dy*dy)||1)+1)*2.5*ml(.52,1,calmer(e[0],e[1])))));if(m!=was)B[m].moveTo((a[0]+e[0])/2,(a[1]+e[1])/2);B[was=m].quadraticCurveTo(e[0],e[1],(e[0]+b[0])/2,(e[1]+b[1])/2)}}
   q.strokeStyle=mix(col[i+1],edge,.66);B.forEach((d,j)=>{q.globalAlpha=[.12,.18,.36,.68,1][j]*glow;q.lineWidth=[.8,.8,1,1.3,1.7][j]*z;q.stroke(d)})});q.globalAlpha=1});
 const gc=ground.lastChild,cs=k.canvas(gc.width,150*gc.height/H);cs.getContext('2d').drawImage(gc,0,0);
 out.push(ground,k.top(k.image(cs,0,0,W,cs.height*H/gc.height),1)); // only the top strip is repeated behind the clock

 /* ---- chart work ---- */
 let sv='',nm='';const HL='rgba(3,16,28,.8)',line=(d,st,w,o='')=>d?`<path d="${d}" fill="none" stroke="${st}" stroke-width="${f(w*z)}" ${o}/>`:'',claim=(l,w,st=14)=>{for(const q of C.even(l,st*z,false)||[])R.take(...q,w*z,w*z)};
 const o0={ink:INK,halo:HL,hw:3.5*z,face:'sans',w:600},put=(x,y,t,o={})=>{const S=(o.size||12)*z,w=t.length*(S*.6+(o.gap||0)*z),a=o.a=='start'?x+w/2:o.a=='end'?x-w/2:x;R.take(a,y-S*.35,w,S*1.2,2);return T(x,y,t,{...o0,...o,size:f(S),gap:f((o.gap||0)*z)})};
 if(p.arc)claim(Array.from({length:40},(_,i)=>{const t=Math.PI*(1+i/39);return[p.arc[0]+Math.cos(t)*p.arc[2],p.arc[1]+Math.sin(t)*p.arc[2]]}),22);if(p.arc)claim([[p.arc[0]-370*z,p.arc[1]],[p.arc[0]+370*z,p.arc[1]]],14);
 // the grid of latitude and longitude, with a tick for every tenth of the way
 const MIN=[];{const[gx,gy,gs]=G.grid;let d='',t='';for(let i=-9;i<9;i++){const x=gx+i*gs,y=gy+i*gs;if(x>-9&&x<W)d+=`M${f(x)} -5V${H+5}`;if(y>-9&&y<H)d+=`M-5 ${f(y)}H${W+5}`;
   for(let j=0;j<10;j++){const u=x+j*gs/10,v=y+j*gs/10,e=(j?j==5?9:6:14)*z;if(u>0&&u<W)t+=`M${f(u)} ${H}v${f(-e)}`;if(v>0&&v<H)t+=`M0 ${f(v)}h${f(e)}M${W} ${f(v)}h${f(-e)}`}
   if(y>20&&y<H-20)MIN.push([y,(((60-i*20)%60+60)%60||'00')+'′'])}
  sv+=line(d,NAME,.8,'opacity=".17"')+line(t,NAME,1.1,'opacity=".7"')}
 // names, spread along their shapes
 const NB=[],WH=C.bend(G.whale,12*z),wr=L.wide?.60:.27;R.take(...WH[Math.round(wr*(WH.length-1))],58*z,44*z);
 for(const[q,t,o]of G.names){const l=C.bend(q,10*z);nm+=C.along(l,t,{face:'sans',w:500,italic:1,ink:NAME,halo:HL,...o,size:f(o.size*z),gap:f(o.gap*z),hw:3.5*z});claim(l,o.size*1.25);NB.push(...l)}
 // the great seamount's top, the deepest place, vents on the rift and a wreck
 {const[x,y,r]=G.great,h=Math.round(-g.at(x-r*.34,y-r*.2)/2)*2;nm+=T(x-r*.42,y-r*.44,h,{...o0,size:f(14*z),w:700,...night||w=='storm'||w=='cloudy'?{}:{ink:'#06293a',halo:'rgba(190,245,228,.55)'},hw:3*z});R.take(x,y,r*.9,r*1.1);
  if(G.deep){const[a,b]=G.deep;let lo=0;for(let i=-3;i<4;i++)lo=Math.min(lo,g.at(a+i*8*z,b+i*4*z));nm+=line(`M${f(a-6*z)} ${f(b)}h${f(12*z)}M${f(a)} ${f(b-6*z)}v${f(12*z)}`,TEAL,1.6)+put(a,b+20*z,String(Math.round(-lo)).replace(/(\d{3})$/,' $1'),{size:14,w:700,ink:'#e6fffb'})+put(a,b+34*z,'ORRIN DEEP',{size:10,gap:.6,ink:NAME});R.take(a,b,20*z,20*z)}}
 G.vents.forEach(u=>{let x,y,lo=1e9;for(let v=-70;v<=70;v+=2){const a=[G.ridge.o[0]+(u*ca-v*sa)*z,G.ridge.o[1]+(u*sa+v*ca)*z],h=g.at(...a)+at(...a)[1]**2/z/z;if(h<lo){lo=h;[x,y]=a}}if(inW(x,y))return;NB.push([x,y]);R.take(x,y,20*z,24*z);sv+=`<g transform="translate(${xy([x,y])}) scale(${f(z)})"><path d="M-6 6L-2.500 -2H2.500L6 6Z" fill="${HOT}"/><path d="M0 -4Q-4 -8 0 -11T0 -18M4 -5Q1 -8 4.500 -11" fill="none" stroke="${HOT}" stroke-width="1.300" stroke-linecap="round" opacity=".8"/></g>`});
 if(G.wreck){const[x,y]=G.wreck;R.take(x,y,38*z,22*z);sv+=`<g transform="translate(${xy([x,y])}) scale(${f(z)})" stroke="${INK}" fill="none" stroke-width="1.200"><ellipse rx="17" ry="9" stroke-dasharray=".1 3.300" stroke-linecap="round" stroke-width="1.500"/><path d="M-11 0H11M-5 -3.500V3.500M0 -5V5M5 -3.500V3.500"/></g>`}
 // the survey: lanes of the sounder, the ship's track through them and a tick for every hour
 const[,ln,gap,[u0,u1],[,v0]]=G.lanes,Q=(u,v)=>[G.ridge.o[0]+(u*ca-(v+v0)*sa)*z,G.ridge.o[1]+(u*sa+(v+v0)*ca)*z];
 let track=[...G.lead[0]];for(let i=ln-1;i>=0;i--){const v=(i-(ln-1)/2)*gap,e=(ln-1-i)%2;track.push(Q(e?u1-22:u0+22,v),Q(e?u0+22:u1-22,v));if(i)track.push(Q(e?u0-16:u1+16,v-gap*.18),Q(e?u0-16:u1+16,v-gap*.82))}track=C.bend([...track,...G.lead[1]],9*z);
 {let e='',tk='';for(let i=0;i<=ln;i++){const v=(i-ln/2)*gap;e+=`M${xy(Q(u0,v))}L${xy(Q(u1,v))}`}e+=`M${xy(Q(u0,-ln*gap/2))}L${xy(Q(u0,ln*gap/2))}M${xy(Q(u1,-ln*gap/2))}L${xy(Q(u1,ln*gap/2))}`;
  C.even(track,58*z,false).forEach((q,i,a)=>{const b=a[i+1]||a[i-1],m=Math.hypot(b[0]-q[0],b[1]-q[1]),x=(b[1]-q[1])/m*5*z,y=-(b[0]-q[0])/m*5*z;if(i&&a[i+1])tk+=`M${f(q[0]-x)} ${f(q[1]-y)}L${f(q[0]+x)} ${f(q[1]+y)}`});
  sv+=line(e,TEAL,.9,'opacity=".42"')+line(k.curve(track),BLUE,1.5,'opacity=".85"')+line(tk,BLUE,1.3,'opacity=".85"')}
 // a cable, drawn wavy as charts do, and the path of a drift buoy with a dot for every day
 {const l=C.even(C.bend(G.cable,3*z),2.6*z,false);sv+=line(k.line(C.beside(l,0).map((e,i)=>[e[0],e[1]+Math.sin(i*1.02)*2.2*z])),CAB,1.1,'opacity=".6"');claim(G.cable,12);
  if(G.drifter){const d=C.bend(G.drifter,4*z);sv+=line(k.curve(d),TEAL,1.2,'opacity=".8"')+`<path d="${C.even(d,30*z,false).map(q=>`M${xy(q)}h.1`).join('')}" stroke="${INK}" stroke-width="${f(4.4*z)}" stroke-linecap="round"/>`;claim(d,14)}}
 // the echo profile from A to B
 if(G.strip){const[x,y,w,h]=G.strip,[A,B]=G.AB,n=72,X=i=>x+w*i/n,V=v=>y+6*z+(h-12*z)*lim((-v-300)/5200),pt=[];for(let i=0;i<=n;i++)pt.push([X(i),V(g.at(ml(A[0],B[0],i/n),ml(A[1],B[1],i/n)))]);
  const lay=[7,14,22].map((o,j)=>pt.filter((_,i)=>i%3==0).map(([a,b],i)=>[a,Math.min(y+h-2*z,b*(1-.3*j/3)+(y+h*.72)*.3*j/3+o*z)]));R.take(x+w/2,y+h/2,w+6*z,h+20*z);
  nm+=line(k.line([A,B]),INK,1.1,`stroke-dasharray="${f(8*z)} ${f(4*z)}" opacity=".75"`)+[A,B].map(q=>`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(3*z)}" fill="${INK}"/>`).join('')+`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#020b16" fill-opacity=".95"/><path d="${k.line(pt)}L${f(x+w)} ${f(y+h)}H${f(x)}Z" fill="url(#dpr)"/>`+line(lay.map(l=>k.curve(l)).join(''),TEAL,.8,'opacity=".3"')+line([2000,4000].map(v=>`M${f(x)} ${f(V(-v))}h${f(w)}`).join(''),NAME,.7,`stroke-dasharray="${f(2*z)} ${f(4*z)}" opacity=".5"`)+line(k.line(pt),TEAL,1.7)+`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${NAME}" stroke-width="${f(1.1*z)}" opacity=".8"/>`;
  nm+=T(A[0]-9*z,A[1]+4*z,'A',{...o0,size:f(14*z),w:700})+T(B[0]-8*z,B[1]+17*z,'B',{...o0,size:f(14*z),w:700})+T(x+7*z,y+15*z,'A',{...o0,size:f(12*z),w:700,a:'start'})+T(x+w-(h<70*z?34:7)*z,y+15*z,'B',{...o0,size:f(12*z),w:700,a:'end'})+[2000,4000].map(v=>T(x+w-4*z,V(-v)-2.5*z,v,{...o0,size:f(8.5*z),a:'end',ink:SND})).join('')}
 // the key of depths
 if(G.key){const[x,y,w,h]=G.key,n=LV.length+1,e=h/n;for(let i=0;i<n;i++)nm+=`<rect x="${f(x)}" y="${f(y+i*e)}" width="${f(w)}" height="${f(e+.5)}" fill="${SEA[n-1-i]}"/>`;nm+=`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${NAME}" stroke-width="${f(z)}"/>`;R.take(x+w,y+h/2,w*2+44*z,h+26*z);
  let d='';[[1,'1000'],[4,'2000'],[9,'4000'],[13,'6000'],[15,'8000']].forEach(([i,t])=>{d+=`M${f(x+w)} ${f(y+i*e)}h${f(4*z)}`;nm+=T(x+w+7*z,y+i*e+3.5*z,t,{...o0,size:f(9.5*z),w:500,a:'start',ink:SND})});nm+=line(d,NAME,1)+T(x,y-7*z,'METRES',{...o0,size:f(8.5*z),a:'start',ink:SND,gap:f(.8*z)})}
 // the scale
 if(G.scale){const[x,y,w]=G.scale;R.take(x+w/2,y,w+24*z,34*z);nm+=`<path d="M${f(x)} ${f(y)}h${f(w)}v${f(4*z)}h${f(-w)}Z" fill="#04182a" stroke="${INK}" stroke-width="${f(z)}"/><path d="M${f(x)} ${f(y)}h${f(w/4)}v${f(4*z)}h${f(-w/4)}ZM${f(x+w/2)} ${f(y)}h${f(w/4)}v${f(4*z)}h${f(-w/4)}Z" fill="${INK}"/>`;nm+=['0','50','100 NM'].map((t,i)=>T(x+w*i/2,y-4*z,t,{...o0,size:f(9.5*z),a:i?i==2?'end':'middle':'start'})).join('')}
 nm+=T(...G.nav,'NOT FOR NAVIGATION',{...o0,size:f(9.5*z),turn:-90,gap:f(1.5*z),o:.85});R.take(...G.nav,16*z,170*z);for(let i=-3;i<4;i++)NB.push([G.nav[0],G.nav[1]+i*26*z]);if(G.key)for(let i=0;i<7;i++)NB.push([G.key[0]+20*z,G.key[1]+i*25*z]);if(G.deep)NB.push(G.deep,[G.deep[0],G.deep[1]+24*z]);if(G.float)R.take(...G.float,24*z,96*z);R.take(...G.buoy,140*z,130*z);R.take(...G.moon,30*z,30*z);
 for(const[y,t]of MIN)for(const[a,b]of[[19*z,'start'],[W-19*z,'end']])if(R.ok(a+(b=='end'?-14:14)*z,y-9*z,34*z,14*z))nm+=put(a,y-5*z,t,{size:11,a:b,ink:SND,w:500});
 G.signs.forEach(q=>{R.take(...q,30*z,30*z);for(const a of[-18,18])NB.push([q[0]+a*z,q[1]],[q[0],q[1]+a*z])});claim(track,13,16);if(G.AB)claim(G.AB,14);if(!L.wide&&!tab)R.boxes.push([0,p.Y(1392),W,H]);
 // figures along the contour lines, then soundings where there is room
 {let d='';steps.forEach(([,l],i)=>{if(![3,5,8,11].includes(i))return;for(const q of C.spots(l,R,{w:34*z,h:15*z,gap:250*z,most:3,ok:(x,y)=>x>30*z&&x<W-30*z}))d+=T(q[0],q[1]+3.5*z,LV[i],{size:f(10*z),turn:q[2],ink:TEAL,w:600,halo:HL,hw:4*z})});sv+=d}
 const cast=(list,z,o='')=>{let X=[],Z=[],t='';for(const[x,y,q]of list)for(let i=0;i<q.length;i++){X.push(f(x+(i-q.length/2)*z*.60));Z.push(f(y));t+=q[i]}return`<text x="${X.join(' ')}" y="${Z.join(' ')}" font-size="${f(z)}" ${o}>${t}</text>`};
 {const r=k.rnd(503),pt=[],st=40*z;for(let j=0;j<H/st*1.6+1;j++)for(let i=0;i<W/st+1;i++){const x=(i+(j%2)/2)*st+(r()-.5)*24*z,y=j*st*.62+(r()-.5)*16*z,b=(r()+r())*9*z+ml(16,5,lim(Math.abs(g.at(x+14*z,y)-g.at(x-14*z,y))/700))*z;if(x<34*z||x>W-34*z||y<14*z||!R.ok(x,y,32*z,13*z,3*z))continue;R.take(x,y,32*z,13*z,b);pt.push([x,y+4*z,String(Math.round(-g.at(x,y)/10)*10-(r()*4|0))])}
  sv+=`<g fill="${SND}" font-family="${C.FACE.sans}" font-weight="500" font-style="italic">${cast(pt,11*z)}</g>`}
 const quiet=C.quiet('dq',WB,L,.16,30);out.push(k.top(k.full(L,`<g mask="url(#dq)">${sv}</g>`,quiet),1));


 /* ---- the weather and what moves ---- */
 const vx=-Math.sin(s.dir*RAD),vy=Math.cos(s.dir*RAD),blow=lim((s.wind-2)/34),rn=k.rnd(31),away=C.softly(WB,0,50*z),near=C.softly(WB,.5,120*z),free=(x,y)=>x>8&&x<W-8&&away(x,y)>.7,amt=w=='storm'?Math.max(.75,s.amt):s.amt,PALE=night?'#a9cdf0':'#d3f4f7',BX=[G.buoy[0]-66*z,G.buoy[1]-60*z,G.buoy[0]+74*z,G.buoy[1]+60*z],inB=(x,y)=>x>BX[0]&&x<BX[2]&&y>BX[1]&&y<BX[3],strip=(x,y)=>{const[a,b,c,d]=G.strip||[-99,-99,0,0];return x>a-14&&x<a+c+14&&y>b-14&&y<b+d+14};
 let ws='',wx='',sky=[];const mv=[]; // ws and wx: the weather's still marks, under and over the names; sky: layers under them; mv: what moves over all
 // several patches joined into one field, ragged by noise and kept off the words; a line through it is the edge of an area of weather
 const area=(l,{seed=3,rag=.24,size=100,shy=1.2}={})=>{const n=C.noise(seed);return C.grid(L,(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=Math.exp(-e*.7)}if(v<.06)return-1;const a=C.fbm(n,x/size/z,y/size/z,3);return Math.min(v,1.25)+rag*a-(1-away(x+50*z*a,y-50*z*a))*shy},{c:12*z})},loops=(g,v,min=120)=>C.trace(g,v,{st:14*z,min:min*z}),cv=l=>l.map(q=>k.curve(q,true)).join('');

 // the wind and the current it drives: fine lines that follow the real direction, bent a little by the sea
 if(s.wind>=3){const n=C.noise(5),th=Math.atan2(vy,vx),sep=ml(96,50,blow)*z,len=ml(90,330,blow)*z,PT=[],ls=[],dir=(x,y)=>th+.75*n(x/250/z,y/250/z);let d='',hd='';
  for(let t=0;t<900&&ls.length<ml(16,64,blow)*(w=='storm'?.4:1)*(W*H/(804*1748*z*z));t++){let x=rn()*W,y=rn()*H;if(!free(x,y)||inB(x,y))continue;const l=[[x,y]],m=len*(.6+rn()*.7)/9/z;let ok=1;for(let i=0;i<m;i++){const a=dir(x,y);x+=Math.cos(a)*9*z;y+=Math.sin(a)*9*z;if(!free(x,y)||inB(x,y)||strip(x,y))break;l.push([x,y])}
   if(l.length<6)continue;for(let i=0;i<l.length&&ok;i+=3)if(PT.some(q=>Math.abs(q[0]-l[i][0])<sep&&Math.hypot(q[0]-l[i][0],q[1]-l[i][1])<sep*.8))ok=0;if(!ok)continue;l.forEach((q,i)=>i%2||PT.push(q));ls.push(l);d+=k.curve(l);const[a,b]=l[l.length-1],e=dir(a,b),P=(m,n)=>xy([a+(Math.cos(e)*m-Math.sin(e)*n)*z,b+(Math.sin(e)*m+Math.cos(e)*n)*z]);hd+=`M${P(-7,4)}L${P(0,0)}L${P(-7,-4)}`}
  wx+=line(d+hd,PALE,ml(1.1,1.5,blow),`stroke-linecap="round" stroke-linejoin="round" opacity="${ml(.34,.6,blow).toFixed(2)}"`);
  // glints that run along those lines, in two sets that take turns
  const sl=ml(26,78,blow)*z,t=ml(9,3.4,blow);for(let i=0;i<2;i++){let g='';const P=[];for(const l of ls)for(let j=2+i*5+(rn()*4|0);j<l.length-4;j+=11){g+=k.curve(l.slice(j,j+3+(blow*3|0)));P.push(l[j])}if(P.length)mv.push(C.drift(C.boxed(P,60*z,line(g,'#f2feff',ml(1.8,2.6,blow),'stroke-linecap="round" opacity=".85"')),Math.cos(th)*sl,Math.sin(th)*sl,t,i*t/2))}}
 // Swell: trains of wave fronts that lie across the wind. Under a thunderstorm they are steep and run out from it on all sides.
 {const n=C.noise(9),[ex,ey]=G.eye,st=w=='storm',GR=[['',[]],['',[]]];
  if(st)for(let r=270*z,j=0;r<780*z;r+=(j%4==3?270:26)*z,j++){let l=[];const end=()=>{if(l.length>14){GR[j&1][0]+=k.curve(l);GR[j&1][1].push(...l)}l=[]};for(let a=0;a<TAU;a+=9*z/r){const q=r+16*z*n(a*3,j*.5),x=ex+Math.cos(a)*q,y=ey+Math.sin(a)*q;x>-10&&x<W+10&&y>-10&&y<H&&away(x,y)>.8&&!inB(x,y)&&!strip(x,y)&&n(a*1.6,(j>>2)*2.3+.4)>-.16+(j%4==0||j%4==3?.12:0)?l.push([x,y]):end()}end()}
  else if(s.wind>=8){const cs=[];for(let t=0;t<260&&cs.length<ml(4,13,blow)*(W*H/(804*1748*z*z));t++){const x=rn()*W,y=rn()*H;if(free(x,y)&&!inB(x,y)&&!strip(x,y)&&cs.every(q=>Math.hypot(q[0]-x,q[1]-y)>190*z))cs.push([x,y])}
   cs.forEach(([x,y],c)=>{const N=4+(blow*3|0),sp=ml(15,24,blow)*z,ln=ml(46,88,blow)*z;for(let j=0;j<N;j++){let l=[];const h=ln*(1-Math.abs(j-(N-1)/2)/N*.9),e=(j-(N-1)/2)*sp;for(let i=-6;i<=6;i++){const u=i/6*h,v=e-u*u/ln*.22+5*z*n(u/60/z+c*7,j*.4),X=x-vy*u+vx*v,Z=y+vx*u+vy*v;if(free(X,Z)&&!inB(X,Z))l.push([X,Z])}if(l.length>4){GR[c&1][0]+=k.curve(l);GR[c&1][1].push(...l)}}})}
  const t=st?6.5:ml(12,7,blow),m=st?30*z:ml(14,34,blow)*z,q=st?[-.62*.8,.8]:[vx,vy];GR.forEach(([d,P],i)=>P.length&&sky.push(C.drift(C.boxed(P,10*z,line(d,PALE,st?7:5,`stroke-linecap="round" opacity="${st?.12:.09}"`)+line(d,PALE,st?1.7:1.4,`stroke-linecap="round" opacity="${st?.5:ml(.4,.6,blow).toFixed(2)}"`)),q[0]*m,q[1]*m,t,i*t/2)))}

 const shx=-ux*15*z,shy=-uy*15*z,cloud=(d,a,o=.85)=>`<path d="${d}" transform="translate(${f(shx)} ${f(shy)})" fill="#00060e" fill-opacity=".42"/><path d="${d}" fill="${dusk?mix('#a8c4ea',warm,.3):'#9cccea'}" fill-opacity="${a*(night?.7:1)}" stroke="${dusk?mix('#e2f6f8',warm,.5):night?'#a4bfd8':'#e2f6f8'}" stroke-width="${f(1.9*z)}" stroke-opacity="${o}"/>`;
 // Clear water: shafts of light come down from the surface, from the side of the sun; by night a weaker one from the moon.
 if(fair&&!(night&&(moon<.12||w=='partly'))){const sx=W*(.5+ux*.42),c=night?'#a9c8ff':dusk?warm:'#a8fbff',o=(night?.20*moon:dusk?.26:.25)*(w=='clear'?1:.6),HH=L.wide?H*.95:p.Y(960);[[-.16,.05,.20],[.04,.045,.26],[.24,.07,.17]].slice(w=='partly'?1:0,night||w=='partly'?2:3).forEach(([dx,wd,q],i)=>{const x=sx+dx*W*(L.wide?.6:1)-ux*30*z,e=-ux*HH*.42+dx*W*.35,a=W*wd*(L.wide?.6:1),pt=[[x-a,-20],[x+a,-20],[x+e+a*3,HH],[x+e-a*3,HH]];
   sky.push(k.anim(C.boxed(pt,30*z,`<g mask="url(#ds${i})">${[0,.13,.26,.38,.5,.6,.68].map(t=>`<path d="${k.poly([[x-a*(1-t),-20],[x+a*(1-t),-20],[x+e+a*3*(1-t),HH],[x+e-a*3*(1-t),HH]])}" fill="url(#dh${i})"/>`).join('')}</g>`,{defs:C.quiet('ds'+i,WB,L,.3,L.wide?90*z:40)+`<linearGradient id="dh${i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${f(HH)}"><stop offset="0" stop-color="${c}" stop-opacity="${(o*q*1.05).toFixed(3)}"/><stop offset=".5" stop-color="${c}" stop-opacity="${(o*q*.5).toFixed(3)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`}),'pulse',{t:9+i*3,off:i*4}))})}
 // a few clouds: patches with a scalloped edge and their shade on the water, each drifting a little on the wind
 if(w=='partly'){const n=s.cloud>55?5:s.cloud>30?4:3;for(const i of[0,1]){let d='';const P=[];G.clouds.slice(0,n).forEach(([x,y,a,b],j)=>{if(j%2==i){const l=C.blob(20+j,x,y,a,b,{n:12,wob:.3});d+=C.scallop(l,9.5*z);P.push(...l)}});const v=(30+60*blow)*z,t=42+i*9;sky.push(C.drift(C.boxed(P,44*z,cloud(d,.24)),vx*v,vy*v,t,t*(i*.5+.1)))}}
 // a grey sky: the edge of the cloud deck
 if(w=='cloudy'){const l=loops(area(G.deck,{seed:12,rag:.42,size:130,shy:L.wide?0:.3}),.46,220).filter(q=>q.length>14);if(l.length)sky.push(C.creep(C.boxed(l.flat(),40*z,`<g mask="url(#dc)">${cloud(l.map(q=>C.scallop(q,12.5*z)).join(''),dusk?.13:.15,.95)}</g>`,{defs:C.quiet('dc',WB,L,L.wide?.12:.34,60*z)}),vx*(12+14*blow)*z,vy*(12+14*blow)*z,44))}
 const signs=(w,n,r,c)=>G.signs.slice(0,n).map(([x,y])=>R0.ok(x,y,34*z,34*z)?`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*1.6*z)}" fill="#03141f" opacity=".72"/>`+C.sign(w,x,y-(w=='rain'?r*.25*z:0),r*z,c,amt,r*.2*z):'').join('');
 // fog: the floor under it loses its sharp lines, and a pale stipple lies over it
 if(w=='fog'){const g=area(G.mist,{seed:6,rag:.3,size:170,shy:.2}),u=6*z,a=k.canvas(W/u,H/u),q=a.getContext('2d'),n=C.noise(8);q.imageSmoothingQuality='high';q.drawImage(gc,0,0,a.width,a.height);const im=q.getImageData(0,0,a.width,a.height),D=im.data,c=(night?[92,122,150]:dusk?s.rise?[164,142,152]:[160,142,132]:[134,168,178]);
  for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){const x=(i+.5)*u,y=(j+.5)*u,o=(j*a.width+i)*4,e=ease(g.at(x,y)*1.5+.12),t=.62*e*near(x,y)*(.82+.3*n(x/120/z,y/60/z));for(let m=0;m<3;m++)D[o+m]=ml(D[o+m],c[m],t);D[o+3]=255*Math.min(1,e*1.25)*ml(.5,.9,near(x,y)*2-1)}q.putImageData(im,0,0);sky.push(k.top(k.image(a,0,0,W,H),1));
  const r=k.rnd(71);for(const i of[0,1]){let d1='',d2='';const P=[];for(let j=0;j<6500;j++){const x=r()*W,y=r()*H,v=g.at(x,y);if(v<.34+r()*.62||!free(x,y)||inB(x,y))continue;(v>.9?d1+=`M${xy([x,y])}h.1`:d2+=`M${xy([x,y])}h.1`);P.push([x,y])}if(P.length)sky.push(C.creep(C.boxed(P,20*z,line(d1,'#e8f6f8',2.5,'stroke-linecap="round" opacity=".55"')+line(d2,'#e8f6f8',1.9,'stroke-linecap="round" opacity=".5"')),(i?-10:14)*z,(i?5:-4)*z,26,i*9))}
  wx+=signs('fog',5,14,'#eaf7f8')}
 // rain: a lighter area with rings that open on the water, and rows of fine strokes that fall through it
 const falls=(ins,P0,o)=>{const a=(vx<0?1:-1)*Math.abs(vx)*ml(6,34,blow),e=Math.sin(a*RAD),c=Math.cos(a*RAD),gp=ml(27,17,amt)*z,len=ml(13,21,amt)*z,t=ml(5.4,3.4,amt);for(let i=0;i<2;i++){const P=[],d=C.hatch([i*gp,i*11*z,W+i*gp,H],(x,y)=>free(x,y)&&!inB(x,y)&&!strip(x,y)&&ins(x,y)&&rn()>.3&&(P.push([x,y]),1),{a,gap:gp,len,rest:len*1.5});if(P.length)mv.push(C.drift(C.boxed(P,len,line(d,'#d6f6fb',ml(1.4,2.1,amt),`stroke-linecap="round" stroke-dasharray="${f(len*.62)} ${f(5*z)} .1 ${f(4*z)}" opacity="${o}"`)),-e*26*z,c*26*z,t,i*t/2))}};
 if(w=='rain'){const g=area(G.wet,{seed:15,rag:.34,size:120,shy:.35}),r=k.rnd(37),pt=[],ins=(x,y)=>g.at(x,y)>.5;ws+=[.44,.78,1.02].map((v,i)=>`<path d="${cv(loops(g,v))}" fill="#8fdcea" fill-opacity="${ml(.08,.13,amt).toFixed(3)}"${i?'':` stroke="#a5e6f0" stroke-width="${f(1.7*z)}" stroke-opacity=".8"`}/>`).join('');
  for(let i=0;i<900&&pt.length<34;i++){const x=r()*W,y=r()*H;if(ins(x,y)&&free(x,y)&&!inB(x,y)&&!strip(x,y)&&NB.every(q=>Math.hypot(q[0]-x,q[1]-y)>30*z)&&pt.every(q=>Math.hypot(q[0]-x,q[1]-y)>54*z))pt.push([x,y])}
  for(const i of[0,1]){const P=pt.filter((_,j)=>j%2==i);if(P.length)mv.push(C.drift(C.boxed(P,34*z,line(P.map(([x,y],j)=>[7,14,j%3?0:22].map(q=>q?`M${xy([x-q*z,y])}a${f(q*z)} ${f(q*z*.78)} 0 1 0 ${f(q*2*z)} 0a${f(q*z)} ${f(q*z*.78)} 0 1 0 ${f(-q*2*z)} 0`:'').join('')).join(''),'#e4fbff',1.5,'opacity=".85"')),0,0,4.4,i*2.2))}
  falls(ins,0,.5);wx+=signs('rain',3,15,'#dff9ff')}
 // snow: stars near the top that turn into pale specks and sink, as they do in the sea
 if(w=='snow'){const g=area([...G.wet,...G.mist.slice(0,2)],{seed:9,rag:.34,size:130,shy:.35}),r=k.rnd(53),st=ml(48,33,amt)*z;ws+=`<path d="${cv(loops(g,.42))}" fill="#dcecff" fill-opacity=".12" stroke="#dcecff" stroke-opacity=".6" stroke-width="${f(1.6*z)}" stroke-dasharray="${f(2*z)} ${f(7*z)}" stroke-linecap="round"/>`;
  for(const i of[0,1,2]){let d='',e='',P=[];for(let y=-10;y<H;y+=st*1.7)for(let x=-10;x<W+10;x+=st*1.7){const a=x+r()*st*1.5,b=y+r()*st*1.5,q=(3.4+r()**2*6)*z,o=r()*60,t=(b-p.Y(L.wide?120:300))/((L.wide?480:560)*z)+r()*.5-.25;if(g.at(a,b)<.44||!free(a,b)||inB(a,b)||strip(a,b))continue;P.push([a,b]);if(t<.5)for(const v of[o,o+60,o+120])d+=`M${xy([a-Math.cos(v*RAD)*q,b-Math.sin(v*RAD)*q])}L${xy([a+Math.cos(v*RAD)*q,b+Math.sin(v*RAD)*q])}`;else e+=`M${xy([a,b])}h.1`}
   if(P.length)mv.push(C.drift(C.boxed(P,46*z,line(d,'#f2f8ff',1.9,'stroke-linecap="round" opacity=".9"')+line(e,'#dfeefa',[5,3.4,2.6][i],`stroke-linecap="round" opacity="${[.42,.7,.85][i]}"`)),(vx*(8+50*blow)+6)*z,(30+vy*14*blow)*z,13,i*4.33))}
  wx+=signs('snow',3,15,'#ffffff')}
 // a thunderstorm: closed rings of falling pressure round a dark scalloped mass, lit from inside now and then
 if(w=='storm'){const[ex,ey]=G.eye,n=C.noise(33),l=loops(area(G.mass,{seed:21,rag:.4,size:90,shy:.6}),.5,160);let d='';for(const[r,q]of[[56,1],[92,.9],[132,.8],[178,.66],[230,.5]]){const l=[];for(let a=0;a<TAU;a+=.12)l.push([ex+Math.cos(a)*r*z*(1.12+.16*n(Math.cos(a)*1.3+r/80,Math.sin(a)*1.3)),ey+Math.sin(a)*r*z*(.92+.16*n(Math.cos(a)*1.3+9+r/80,Math.sin(a)*1.3))]);d+=line(C.strokes([l],L),'#ffc9a0',r<60?2.6:1.9,`opacity="${q}"`)}
  sky.unshift(k.top(k.full(L,`<g mask="url(#dm)">`+l.map(q=>{const e=C.scallop(q,15*z);return`<path d="${e}" transform="translate(${f(shx)} ${f(shy)})" fill="#000206" fill-opacity=".4"/><path d="${e}" fill="#000307" fill-opacity=".56" stroke="#b9cfd8" stroke-opacity=".85" stroke-width="${f(2.2*z)}"/>`}).join('')+'</g>',C.quiet('dm',WB,L,.4,50*z)),1));
  const R1=250*z,e=k.part(ex-R1,ey-R1,R1*2,R1*2,null,{cls:'sflash',css:'background:radial-gradient(closest-side,rgba(214,255,246,.55),rgba(110,240,220,.22) 42%,transparent)'});e.style.setProperty('--t','14s');e.style.setProperty('--dl',k.at(14));e.style.setProperty('--o','.5');sky.push(e);
  const m=area(G.mass,{seed:21,rag:.4,size:90,shy:.6});falls((x,y)=>m.at(x,y)>.62,0,.45);ws+=d;wx+=signs('storm',4,16,'#ffd166')}
 // what a marine map writes beside such a system, only when the real wind is that strong
 {const kt=Math.max(s.wind,s.gust*.85)*C.KT,t=kt>=48?'STORM':kt>=34?'GALE':'';if(t){const[x,y]=G.warn;wx+=`<rect x="${f(x-36*z)}" y="${f(y-15*z)}" width="${f(72*z)}" height="${f(24*z)}" rx="${f(3*z)}" fill="#1c0b06" fill-opacity=".85" stroke="#ff8d5c" stroke-width="${f(1.6*z)}"/>`+T(x,y+3.5*z,t,{...o0,size:f(15*z),w:800,ink:'#ffb08c',gap:f(1.5*z),halo:0})}}
 // by night living light glows here and there, more of it when the sea is rough
 if(night){const r=k.rnd(19),N=ml(56,140,blow)*(W*H/(804*1748*z*z));for(let i=0;i<(w=='rain'?1:2);i++){let d='';const P=[];for(let j=0;j<900&&P.length<N;j++){const x=r()*W,y=r()*H;if(!free(x,y)||inB(x,y)||strip(x,y)||g.at(x,y)>-3300)continue;const m=1+(r()*4|0);for(let q=0;q<m;q++){const a=x+(r()-.5)*44*z*(q?1:0),b=y+(r()-.5)*36*z*(q?1:0);d+=`M${xy([a,b])}h.1`;P.push([a,b])}}if(!i&&fair)wx+=`<g transform="translate(${xy(G.moon)})">${k.moonSvg(f(11*z),s.moon)}</g>`;
   const c=i%2?'#6fd0ff':'#5dffd8';if(P.length)mv.push(k.anim(C.boxed(P,16*z,[[24,.05],[18,.07],[13,.10],[9,.16],[6,.3]].map(([w,o])=>line(d,c,w,`stroke-linecap="round" opacity="${o}"`)).join('')+line(d,'#e6fff8',3.4,'stroke-linecap="round"')),'pulse',{t:4.6+i*1.7,off:i*2}))}}
 // two whales, far off, and a float that sinks and rises to measure the water
 if(!/rain|snow|storm/.test(w)){const w1=64*z,b=(x,y,q)=>`<g transform="translate(${x} ${y}) scale(${q})"><path d="M0 -22C5 -19 6.500 -10 5.500 -2C4.600 8 2 15 1 20C4 21 8 23 10 27C5 26 2 25 0 24C-2 25 -5 26 -10 27C-8 23 -4 21 -1 20C-2 15 -4.600 8 -5.500 -2C-6.500 -10 -5 -19 0 -22Z"/><path d="M5 -9C10 -7 13 -2 14 4C10 1 7 -1 5 -2ZM-5 -9C-10 -7 -13 -2 -14 4C-10 1 -7 -1 -5 -2Z"/></g>`;
  mv.push(...cruise(k,k.part(0,0,w1,w1,`<g fill="${night?'#0a2338':'#0b2c42'}" stroke="${PALE}" stroke-width="1" opacity=".85">${b(24,30,1)}${b(47,46,.6)}</g>`,{vb:'0 0 64 64',css:'transform-origin:50% 50%;'}),w1,w1,WH,{t:340,rest:wr,n:40}))}
 if(G.float){const[x,y]=G.float;wx+=line(`M${f(x)} ${f(y-44*z)}V${f(y+44*z)}`,TEAL,1,`stroke-dasharray="${f(2*z)} ${f(4*z)}" opacity=".7"`)+line([-44,-22,0,22,44].map(v=>`M${f(x-4*z)} ${f(y+v*z)}h${f(8*z)}`).join(''),TEAL,1,'opacity=".7"');mv.push(k.anim(k.part(x-9*z,y-20*z,18*z,34*z,`<path d="M9 1V10M5.500 10H12.500V27Q9 31 5.500 27Z" fill="${HOT}" stroke="#2a1400" stroke-width="1.200"/><path d="M9 1V10" stroke="${INK}" stroke-width="1.300"/>`,{vb:'0 0 18 34'}),'bob',{t:15,a:28*z}))}

 if(tab)sky.push(C.lift(L,[p.words[2]],'#031c2c',day?.62:.4,26)); // the seamount stands right behind the sun's times
 const under=out.length+sky.length;out.push(...sky,k.top(k.full(L,(ws&&`<g mask="url(#dw)">${ws}</g>`)+`<g mask="url(#dq)"${w=='fog'?' opacity=".8"':''}>${nm}</g>`+wx+C.station(...G.buoy,s,{r:11*z,ink:'#dcfbf7',paper:'#05202f',nums:true,size:f(18*z),len:54*z,lw:2.4*z,halo:HL}),quiet+(ws&&C.quiet('dw',WB,L,.42,50*z))+k.lg('dpr',[[0,'#2fa7ad',.95],[.55,'#125a78',.9],[1,'#06233a',.9]])),1),...mv);

 /* the survey ship: slowly along its track, with the sounder's fan of light under it and a ping now and then. It goes under the names and the frame of the echo profile. */
 {const w=150*z,B='0 0 150 150',ship=k.part(0,0,w,w,`<path d="M75 78L6 60Q0 75 6 90Z M75 78L144 60Q150 75 144 90Z" fill="url(#dfn)"/><circle cx="75" cy="78" r="62" fill="url(#dgl)"/><path d="M70 104Q66 120 58 138M80 104Q84 120 92 138" stroke="${PALE}" stroke-width="1.300" fill="none" opacity=".5"/><path d="M75 50Q82.500 60 82.500 72V101Q75 104.500 67.500 101V72Q67.500 60 75 50Z" fill="#f4fbfb" stroke="#04182a" stroke-width="1.400"/><path d="M70 72H80V86H70Z" fill="#c4dde2" stroke="#04182a" stroke-width=".8"/><path d="M71.500 74.500H78.500V77.500H71.500Z" fill="#123a50"/><circle cx="75" cy="94" r="4.200" fill="none" stroke="#e8742c" stroke-width="1.400"/><path d="M75 57V68" stroke="#5b7f8c" stroke-width="1.200"/>${night?'<circle cx="67.500" cy="74" r="2.200" fill="#ff5a5a"/><circle cx="82.500" cy="74" r="2.200" fill="#46f0a0"/><circle cx="75" cy="66" r="2" fill="#fff8d8"/>':''}`,{vb:B,css:'transform-origin:50% 50%;',defs:k.rg('dfn',[[0,'#d8fff6',.95],[.5,'#5ff0d8',.5],[1,'#3ee0c8',.12]],'gradientUnits="userSpaceOnUse" cx="75" cy="78" r="72"')+k.rg('dgl',[[0,'#7dffe6',.42],[1,'#3ee0c8',0]])});
  const ping=C.spread(k.part(-20*z,-20*z,190*z,190*z,'<circle cx="95" cy="98" r="88" fill="none" stroke="#8ffbe8" stroke-width="1.400" opacity=".7"/><circle cx="95" cy="98" r="70" fill="none" stroke="#8ffbe8" stroke-width="1" opacity=".4"/>',{vb:'0 0 190 190'}),9);ship.append(ping);
  out.splice(under,0,...cruise(k,ship,w,w,track,{t:300,rest:.52}))}
 return out}});
// sends a part along a line like C.follow, with more steps, for a track with tight turns; before and after its run it is off the screen
let nth=0;
function cruise(k,e,w,h,pts,{t=200,rest=.5,off=0,n=90}={}){const len=pts.reduce((a,p,i)=>i?a+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0),P=C.even(pts,len/n,false),name='dw'+(++nth%900);let last=null;const F=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let r=Math.atan2(b[1]-a[1],b[0]-a[0])/RAD+90;if(last!=null){while(r-last>180)r-=360;while(r-last<-180)r+=360}last=r;return`translate3d(${k.U(p[0]-w/2)},${k.U(p[1]-h/2)},0) rotate(${k.f(r)}deg)`}),st=document.createElement('style');
 st.textContent=`@keyframes ${name}{${F.map((q,i)=>`${(i/(F.length-1)*100).toFixed(2)}%{transform:${q}}`).join('')}}`;e.style.transform=F[Math.round(rest*(F.length-1))];e.style.animation=`${name} ${t}s linear ${k.at(t,off)} infinite`;e.style.willChange='transform';return[st,e]}
})();
