// Plains: a red tractor and a stack of round hay bales stand at the far edge of a field that fans out to the bottom of the screen, under whatever the sky is doing.
// Four kinds of field, chosen in the settings: wheat (cut, golden rows), grass (no rows), corn and sunflower (rows of plants, bigger the nearer they are).
// The land is drawn once on a canvas, so thousands of blades and leaves cost no page elements. Only the plants in the two bottom corners, a band of light, some birds and the tractor's exhaust move.
(()=>{
const TAU=Math.PI*2,k_=(a,b)=>SCN.kit.mix(a,b,.5);
/* ---- colours ---- */
// hills, trees, the field, the verge, tractor and hay, for the skies that were drawn by hand. The ones in between are mixed from these.
const N='hill0 hill1 tree tree1 f0 f1 f2 tuft verge ink tire tire2 hub hub2 red0 red1 red2 glass metal roof roof2 hay0 hay1 hay2 hayl shade'.split(' ');
const set=(h,o={})=>(h.split(' ').forEach((c,i)=>o[N[i]]='#'+c),o);
const DAWN=set('d9b3b4 bf97a8 9b7893 b98c9c eebf88 e2ab76 c98d64 ffe0b0 cda184 4a3450 4b3a54 66506c fbe0bd dcb396 dd6656 c04e50 944050 ffe1c4 8a7084 fbe3c6 dcb7a2 f8cf8c e3ab6c c08658 a06a4c b57e5e'),
 DAY=set('b9d3b4 9cc09a 7fa687 97b994 f1d37c e6c263 d3aa4d fae9ae a8c47c 33424f 36414d 4c5966 f4e6c0 d9c596 e2604c c94a3c a03530 cfe8f3 6c7a87 f4ecd8 d8ccb0 f3d886 e2bd62 c69a45 b0843a b98f3c'),
 GREY=set('b9c8bf a3b7ab 84998e 98ab9f dcc88f cfb879 b89f62 ebdcae a5b58b 33424f 36414d 4c5966 f4e6c0 d9c596 c96252 b04f45 8b3c39 d6e2e6 6c7a87 f4ecd8 d8ccb0 e2cc8f cdb170 ad9053 927540 a18b57'),
 RAIN=set('9fb1ae 8b9f9b 6f8582 809593 c0b182 b2a16f a28e60 d3c69b 8fa27f 33424f 36414d 4c5966 e3d8b8 d9c596 b9584c 9e4740 7c3634 c4d2d8 6c7a87 e2dcca c2bba6 c9b67f b39c63 93794a 7b633c 87744a'),
 SNOW=set('d3dce6 c0cbd8 8fa0ac a9b7c3 f4f7fa e4eaf1 ccd6e2 c9b483 dfe6ee 33424f 36414d 4c5966 f4e6c0 d9c596 cc5f52 b14d46 8c3b3b dbe7ee 6c7a87 f4ecd8 d8ccb0 e2cc8f cbb075 a98f59 8e7447 c0ccd9',{cap:'#ffffff'}),
 NIGHT=set('2b3565 232c59 182049 232d5a 2f3968 28315d 1e264d 46517f 263060 0c1230 0e1433 1b2249 5d6795 454f7c 7a3f5c 5f3450 402545 ffdf9c 333c68 4a5484 363f6d 4d5785 3b4571 2a325f 1c2349 171e44',{lamp:.75}),
 STORM=set('2f413f 263634 1b2928 25353a 69633d 5d5736 4a452c 827a4d 46543a 10191d 141d21 253236 a59c78 7f785b 9c4238 7f342f 5c2627 e9dfa0 3c4a4b 9a9478 6f6b56 a3935b 857545 605432 463d26 35331f',{lamp:.5});
const blend=(k,a,b,t)=>{const o={...a,...b};for(const n of N)o[n]=k.mix(a[n],b[n],t);return o};
const objects=(k,s)=>{const SN={...NIGHT,...set('4b5788 3f4a7a 232c58 303b6b 5a679b 4f5c8c 3f4a78 8a83a0 4f5c8c'),shade:'#36416e',cap:'#97a4cf'};
 for(const n of N.slice(9))SN[n]=NIGHT[n];SN.shade='#38436f';
 return k.pick(s,{dawn:DAWN,'dawn-grey':blend(k,DAWN,GREY,.55),'dawn-rain':blend(k,RAIN,DAWN,.3),'dawn-snow':blend(k,SNOW,DAWN,.3),day:DAY,'day-grey':GREY,'day-rain':RAIN,'day-snow':SNOW,'day-storm':STORM,night:NIGHT,'night-snow':SN,'night-storm':{...blend(k,NIGHT,STORM,.18),lamp:.7}})};
// plants, in full daylight: greens from lit to shaded, stem, petals, seed head, corn tassel, husk, silk, soil, dry stalks, meadow flowers
const PLANT={g0:'#bcd675',g1:'#98bd55',g2:'#73a046',g3:'#527f39',st:'#a5bb60',p0:'#ffde5c',p1:'#f8c232',p2:'#dd9822',d0:'#6a4322',d1:'#96672f',d2:'#aa9c48',t0:'#f0dc9c',t1:'#d3b368',hu:'#cbdd90',si:'#a8663f',so:'#a3a058',w0:'#f0e2b2',w1:'#d2bd7c',e0:'#f3cf74',e1:'#d9a140',e2:'#b27a2c',y0:'#d9bd84',y1:'#b8945c',y2:'#8d6c44',fw:'#fffdf4',fr:'#e8694f',fb:'#7d97e2',fy:'#ffd95e'};
// how each sky changes them: how much colour is left, how bright red, green and blue are, and a haze colour with its strength
const LIGHT={dawn:[.9,1.10,.95,.80,'#f2a877',.20],'dawn-grey':[.66,1.03,.95,.90,'#d0ab9c',.20],'dawn-rain':[.55,.92,.89,.88,'#ab9c98',.18],'dawn-snow':[.9,1.02,.95,.93,'#e6bfc0',.14],day:0,'day-grey':[.72,.97,.98,1,'#cfd3c9',.12],'day-rain':[.62,.90,.92,.93,'#a9b8a8',.12],'day-snow':[.92,.97,.98,1,'#dfe6ee',.08],'day-storm':[.55,.52,.53,.45,'#2b3224',.12],night:[.55,.37,.46,.74,'#20305c',.16],'night-snow':[.5,.42,.47,.76,'#2c3666',.18],'night-storm':[.5,.33,.39,.56,'#1c2440',.18]};
const shine=(k,c,l)=>{if(!l)return c;const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),g=v[0]*.3+v[1]*.59+v[2]*.11;return k.mix('#'+v.map((x,i)=>Math.round(Math.max(0,Math.min(255,(g+(x-g)*l[0])*l[i+1]))).toString(16).padStart(2,'0')).join(''),l[4],l[5])};

/* ---- drawing on a canvas ---- */
const fl=(g,d,c,o=1)=>{g.globalAlpha=o;g.fillStyle=c;g.fill(typeof d=='string'?new Path2D(d):d);g.globalAlpha=1};
const sk=(g,d,c,w,o=1)=>{g.globalAlpha=o;g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke(typeof d=='string'?new Path2D(d):d);g.globalAlpha=1};
const oval=(p,x,y,a,b=a,t=0)=>{p.moveTo(x+a*Math.cos(t),y+a*Math.sin(t));p.ellipse(x,y,a,b,t,0,TAU)};
// a long leaf along a bend (foot, two handles, tip): a lit half, a shaded half and a pale rib
const blade=(g,q,w,a,b,c)=>{const M=[],A=[],B=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t,X=[0,1].map(j=>u*u*u*q[j]+3*u*u*t*q[j+2]+3*u*t*t*q[j+4]+t*t*t*q[j+6]),D=[0,1].map(j=>3*u*u*(q[j+2]-q[j])+6*u*t*(q[j+4]-q[j+2])+3*t*t*(q[j+6]-q[j+4])),l=Math.hypot(...D)||1,z=w*(t<.3?.5+.5*t/.3:((1-t)/.7)**.75),nx=D[1]/l*z,ny=-D[0]/l*z,s=ny<0?1:-1;M.push(X);A.push([X[0]+nx*s,X[1]+ny*s]);B.push([X[0]-nx*s,X[1]-ny*s])}
 const P=(E)=>{const p=new Path2D();M.forEach((m,i)=>i?p.lineTo(...m):p.moveTo(...m));[...E].reverse().forEach(m=>p.lineTo(...m));p.closePath();return p};fl(g,P(B),b);fl(g,P(A),a);if(c){const p=new Path2D();M.forEach((m,i)=>i?p.lineTo(...m):p.moveTo(...m));sk(g,p,c,Math.max(.8,w*.16),.8)}};

/* ---- the plants. Each stands on 0,0 and is drawn at the size it has at the bottom of the screen ---- */
// corn: a stalk with long bent leaves, an ear or two and a tassel
function corn(g,C,r,h=250){const bx=(r()-.5)*22,X=t=>bx*t*t,L=[];for(let i=0;i<10;i++){const t=.10+i*.088,side=(i%2?1:-1),len=(92-86*Math.abs(t-.44))*(.84+r()*.32),up=len*(.5+.55*t),x=X(t),y=-h*t;L.push([[x,y,x+side*len*.22,y-up*.95,x+side*len*.72,y-up*(1+.1*r()),x+side*len,y-up*(.15+.45*r()*t)+len*.12],8.5+3*r(),i])}
 L.filter((_,i)=>i%3==0).forEach(([q,w])=>blade(g,q,w,C.g2,C.g3,C.g1));
 fl(g,`M-6 4Q${bx*.2-5} ${-h*.5} ${bx-2.5} ${-h}H${bx+2.5}Q${bx*.2+5} ${-h*.5} 6 4Z`,C.g2);sk(g,`M-2.500 0Q${bx*.2-2} ${-h*.5} ${bx-.5} ${-h}`,C.st,2.6);
 for(const[t,z]of[[.40,1],[.50,-1]].slice(0,r()<.6?2:1)){const x=X(t)+z*9,y=-h*t;g.save();g.translate(x,y);g.rotate(z*.34);fl(g,'M-8 8Q-11 -18 0 -38Q11 -18 8 8Q0 13 -8 8Z',C.hu);fl(g,'M1 10Q9 -14 0 -38Q11 -18 8 8Q5 10 1 10Z',C.g1);sk(g,'M-3 6Q-5 -14 -1 -32',C.g0,1.4,.8);sk(g,'M0 -37Q-5 -46 -9 -44M0 -37Q0 -48 3 -50M0 -37Q6 -45 10 -43',C.si,2.6);g.restore()}
 L.filter((_,i)=>i%3).forEach(([q,w,i])=>blade(g,q,w,i%2?C.g0:C.g1,i%2?C.g1:C.g2,C.hu));
 // the tassel
 const p=new Path2D(),d=new Path2D();for(let i=0;i<9;i++){const a=(i-4)*.21+(r()-.5)*.1,l=52-Math.abs(i-4)*5,ex=bx+Math.sin(a)*l*1.1,ey=-h-Math.cos(a)*l+Math.abs(a)*9,mx=bx+Math.sin(a)*l*.35,my=-h-l*.62;p.moveTo(bx,-h+4);p.quadraticCurveTo(mx,my,ex,ey);for(let j=3;j<9;j++){const t=j/8.5,u=1-t;oval(d,u*u*bx+2*u*t*mx+t*t*ex,u*u*(-h+4)+2*u*t*my+t*t*ey,2.5,1.9)}}sk(g,p,C.t1,2.6);fl(g,d,C.t0)}
// a sunflower's leaf: heart shaped, one half in the light
const heart=(g,x,y,a,z,C,dark)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z*(Math.cos(a)<0?-1:1));fl(g,'M0 0C10 -30 38 -36 62 -26C80 -18 92 -6 102 6C86 10 60 6 0 0Z',dark?C.g2:C.g0);fl(g,'M0 0C12 24 40 32 62 24C80 18 92 12 102 6C80 0 40 -3 0 0Z',dark?C.g3:C.g1);sk(g,'M0 0Q50 -3 98 6M22 -1L40 -20M44 -1L62 -18M24 1L42 18M46 1L64 16',dark?C.g1:C.hu,1.8,.75);g.restore()};
// the flower: two rings of petals round a seed head. sx narrows it when it looks aside
function flower(g,C,r,q,sx=1,rot=0){g.save();g.rotate(rot);g.scale(sx,1);
 const ring=(n,o,l0,w,c,cr)=>{for(let i=0;i<n;i++){const a=(i+o)/n*TAU+(r()-.5)*.13,l=q*l0*(.90+r()*.18),b=(r()-.5)*q*.10,W=q*w;g.save();g.rotate(a);fl(g,`M${q*.30} ${-W*.55}C${q*.52} ${-W*1.25} ${l*.84} ${-W+b} ${l} ${b}C${l*.84} ${W+b} ${q*.52} ${W*1.25} ${q*.30} ${W*.55}Z`,c);sk(g,`M${q*.38} 0Q${l*.7} ${b*.4} ${l*.90} ${b*.9}`,cr,q*.022,.7);g.restore()}};
 ring(17,0,1,.135,C.p1,C.p2);ring(16,.5,.90,.13,C.p0,C.p1);
 const e=new Path2D();oval(e,0,0,q*.45);fl(g,e,C.d0);const d=new Path2D(),d2=new Path2D();for(let i=8;i<190;i++){const a=i*2.39996,t=Math.sqrt(i/190)*q*.43;oval(i<62?d2:d,Math.cos(a)*t,Math.sin(a)*t,q*(i<62?.018:.022))}
 const c=new Path2D();oval(c,0,0,q*.24);fl(g,c,C.d2,.55);fl(g,d,C.d1);fl(g,d2,C.d2);const h=new Path2D();oval(h,-q*.06,-q*.08,q*.20,q*.14,-.5);fl(g,h,C.p0,.16);g.restore()}
function sunflower(g,C,r,h=165,q=60){const bx=(r()-.5)*26;fl(g,`M-6 4Q${bx*.1-6} ${-h*.5} ${bx-4} ${-h}H${bx+4}Q${bx*.1+6} ${-h*.5} 6 4Z`,C.g2);sk(g,`M-2 0Q${bx*.1-2} ${-h*.5} ${bx-1} ${-h}`,C.st,3.2);
 [[.20,2.7,.80],[.26,.45,.84],[.46,3.42,.86],[.52,-.30,.82],[.70,2.95,.72],[.74,.20,.70]].forEach(([t,a,z],i)=>heart(g,bx*t*t,-h*t,a+(r()-.5)*.3,z*(.85+r()*.25),C,i<2));
 g.translate(bx,-h);const p=new Path2D();for(let i=0;i<11;i++){const a=i/11*TAU+.2;p.moveTo(Math.cos(a-.2)*q*.4,Math.sin(a-.2)*q*.4);p.lineTo(Math.cos(a)*q*1.02,Math.sin(a)*q*1.02);p.lineTo(Math.cos(a+.2)*q*.4,Math.sin(a+.2)*q*.4)}fl(g,p,C.g2);flower(g,C,r,q,.82+r()*.18,(r()-.5)*.5)}
// in winter: a bent, dry sunflower and a broken corn stalk, each with snow on it
function drySun(g,C,r,h=165,q=36){const z=r()<.5?-1:1;g.scale(z,1);sk(g,`M0 4Q-2 ${-h*.6} 6 ${-h}Q12 ${-h-24} 34 ${-h-14}`,C.y2,7);sk(g,`M-1.500 0Q-4 ${-h*.6} 4 ${-h}`,C.y1,2.6);
 for(const[t,s,l]of[[.35,1,46],[.52,-1,42],[.70,1,34]]){blade(g,[0,-h*t,s*l*.4,-h*t-14,s*l*.8,-h*t+4,s*l*.8,-h*t+l*.6],8,C.y1,C.y2);sk(g,`M${s*l*.12} ${-h*t-6}Q${s*l*.45} ${-h*t-13} ${s*l*.68} ${-h*t-3}`,C.cap,4.5)}
 g.translate(40,-h+2);g.rotate(.5);const p=new Path2D();for(let i=0;i<15;i++){const a=i/15*TAU,l=q*(1+r()*.22);p.moveTo(Math.cos(a-.15)*q*.7,Math.sin(a-.15)*q*.55);p.lineTo(Math.cos(a+.1)*l,Math.sin(a+.1)*l*.8);p.lineTo(Math.cos(a+.3)*q*.7,Math.sin(a+.3)*q*.55)}fl(g,p,C.y1);const e=new Path2D();oval(e,0,0,q*.84,q*.68);fl(g,e,C.y2);const d=new Path2D();for(let i=4;i<60;i++){const a=i*2.4,t=Math.sqrt(i/60);oval(d,Math.cos(a)*t*q*.72,Math.sin(a)*t*q*.56,q*.045)}fl(g,d,C.y1,.8);g.rotate(-.5);fl(g,`M${-q*.86} ${-q*.36}Q${-q*.6} ${-q*1.08} ${q*.04} ${-q*1.02}Q${q*.62} ${-q*.94} ${q*.78} ${-q*.24}Q${q*.42} ${-q*.62} ${q*.1} ${-q*.56}T${-q*.42} ${-q*.42}T${-q*.86} ${-q*.36}Z`,C.cap)}
function dryCorn(g,C,r,h=215){const z=r()<.5?-1:1;g.scale(z,1);const bx=14;fl(g,`M-6 4Q-3 ${-h*.5} ${bx-3} ${-h}L${bx+4} ${-h+6}Q5 ${-h*.5} 6 4Z`,C.y1);sk(g,`M3 0Q4 ${-h*.5} ${bx+1} ${-h+4}`,C.y2,2.4);
 for(let i=0;i<7;i++){const t=.24+i*.105,s=i%2?1:-1,l=(74-30*t)*(.8+r()*.4),x=bx*t*t,y=-h*t;blade(g,[x,y,x+s*l*.35,y-l*.45,x+s*l*.8,y-l*.25,x+s*l*.78,y+l*.55],7,i%3?C.y0:C.y1,i%3?C.y1:C.y2);if(i%2==0)sk(g,`M${x+s*l*.18} ${y-l*.22}Q${x+s*l*.42} ${y-l*.38} ${x+s*l*.62} ${y-l*.18}`,C.cap,4.4)}
 g.translate(bx,-h);const p=new Path2D();for(let i=0;i<6;i++){const a=(i-2.5)*.26;p.moveTo(0,4);p.quadraticCurveTo(Math.sin(a)*14,-22,Math.sin(a)*40,-34+Math.abs(a)*16)}sk(g,p,C.y0,2.6)}
// a stalk of ripe wheat: a leaf, and an ear of paired grains with long bristles, hanging over a little
function ear(g,C,x,y,h,lean,z,r,snow){const tx=x+lean,ty=y-h,a=Math.atan2(lean*1.7,h);sk(g,`M${x} ${y}Q${x+lean*.15} ${y-h*.55} ${tx} ${ty}`,C.e2,4*z);sk(g,`M${x-.8} ${y}Q${x+lean*.15-.8} ${y-h*.55} ${tx-.6} ${ty}`,C.e0,1.8*z);if(r()<.6){const s=r()<.5?-1:1,v=y-h*(.3+r()*.3);blade(g,[x+lean*.2,v,x+s*14*z,v-46*z,x+s*34*z,v-58*z,x+s*58*z,v-34*z],4.4*z,C.e0,C.e1)}
 g.save();g.translate(tx,ty);g.rotate(a);g.scale(z,z);const b=new Path2D(),D=[new Path2D(),new Path2D(),new Path2D()];for(let i=0;i<9;i++){const v=-i*9,w=7.4*(1-i*.055);for(const e of[-1,1]){const u=v-(e>0?4:0);b.moveTo(e*w,u-6);b.quadraticCurveTo(e*w*1.7,u-34,e*w*2.1,u-62-r()*10);oval(D[e<0?0:1],e*w*.74,u,4.6,7.8,e*.45)}oval(D[2],0,v-2,3.6,6.6)}oval(D[0],0,-82,3.8,7.4);b.moveTo(0,-84);b.lineTo(0,-126);
 sk(g,b,C.e0,1.2,.75);const o=new Path2D();oval(o,0,-38,11,48);fl(g,o,C.e2);fl(g,D[1],C.e1);fl(g,D[0],C.e0);fl(g,D[2],k_(C.e0,C.e1));if(snow)fl(g,'M-10 -70Q-6 -92 2 -92Q9 -90 10 -72Q5 -66 1 -69T-10 -70Z',C.cap);g.restore()}

/* ---- the field ---- */
// The ground runs from a point V above the horizon (where all rows meet) down; k is how near a point is: about .1 at the horizon and 1 at the bottom of an upright screen.
function field(K,s,L,g,P,C,env){const r=K.rnd(41),{W,H,hz}=L,{f,rnd}=K,{V,D,lean,snow,wet,sky,quiet}=env,VX=W/2,ky=y=>(y-V)/D,B=H+10,kind=s.field;
 const strip=(a,c,W2,top)=>{const n=16,A=[],Z=[];for(let i=0;i<=n;i++){const y=top+(i/n)**1.6*(B-top),q=ky(y),w=Math.sin(i*1.7+a*.01)*3.2*q;A.push([VX+a*q+w,y]);Z.push([VX+c*q+w,y])}return K.line(A)+'L'+Z.reverse().map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z'};
 const rows=(W2,top,c0,c1,c2)=>{const m=Math.ceil(W/2/(W2*ky(top)))+1;let a='',b='',e='';for(let i=-m;i<=m;i++){const x=i*W2;a+=strip(x-W2*.40,x+W2*.06,W2,top);b+=strip(x+W2*.40,x+W2*.60,W2,top);e+=strip(x+W2*.30,x+W2*.40,W2,top)}fl(g,`M-5 ${top}H${W+5}V${B}H-5Z`,c1);fl(g,a,c0,.75);fl(g,e,c2,.45);fl(g,b,c2,.85)};
 // water stands in the furrows: long narrow pools that follow the row, with the sky in them and rings where drops fall
 const puddles=(W2,n,lo)=>{if(!wet)return;const q=rnd(23),a=new Path2D(),b=new Path2D(),c=new Path2D();for(let i=0;i<n;i++){const z=lo+((i+q())/n)**1.3*(ky(H)-lo),m=Math.ceil(W/2/(W2*z)),o=(Math.round((q()*2-1)*m)+.5)*W2,ln=(90+q()*90)*z**1.25,y=V+D*z,X=v=>VX+o*ky(v);
  for(const[p,u,j]of[[a,1.2,1.5],[b,1,0]]){const A=[],B=[];for(let e=0;e<=6;e++){const t=e/6,v=y+(t-.5)*ln*(u>1?1.08:1)+j*z,w=15*ky(v)*u*Math.sqrt(Math.max(0,Math.sin(Math.PI*t)))*(.7+.55*q());A.push([X(v)-w,v]);B.push([X(v)+w*(.75+.5*q()),v])}p.addPath(new Path2D(K.curve([...A,...B.reverse()],1)))}
  if(i%2)oval(c,X(y)-3*z,y+ln*.08,8*z,2.8*z);if(i%3==0)oval(c,X(y-ln*.2)+4*z,y-ln*.2,5*z,1.8*z)}fl(g,a,P.f2,env.dim?.4:.55);fl(g,b,K.mix(sky,'#ffffff',env.dim?.10:.22),env.dim?.5:.66);sk(g,c,'#ffffff',1.1,env.dim?.2:.7)};
 // soft haze that lies over what is far, so rows behind the words keep to close tones
 const far=(quiet?s.w=='rain'?.74:.66:.30)*(s.p=='night'?.72:1),hazeOf=q=>far*Math.max(0,Math.min(1,(.84-q)/.33))**.8;
 const haze=(a,b,c)=>{const o=1-(1-hazeOf(a))/(1-hazeOf(b));if(o<=0)return;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=o;g.fillStyle=c;g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore()};
 // rows of plants, painted from the far edge to the near one. mk draws one plant; it is kept in a few versions and sizes and stamped
 const crop=(mk,{W2,h,step,w,top,cols,hz:hc,wob=.10,skip=0})=>{const sizes=[.34,.74,1.15],set=sizes.map((z,i)=>Array.from({length:5},(_,n)=>{const c=K.canvas(w*2*z*env.q,(h+20)*z*env.q),x=c.getContext('2d');x.scale(z*env.q,z*env.q);x.translate(w,h);mk(x,cols[i],rnd(n*977+13));return c}));
  g.imageSmoothingQuality='high';let z=(top-V)/(D-h),last=z,row=0;while(V+D*z-h*z<H+20){haze(last,z,hc);last=z;const S=set[z<.30?0:z<.68?1:2],m=Math.ceil(W/2/(W2*z))+1;for(let i=-m;i<=m;i++){if(r()<skip)continue;const q=z*(1+(r()-.5)*step*.7),x=VX+(i+(r()-.5)*wob)*W2*q,y=V+D*q,c=S[r()*5|0],e=q*(.93+r()*.14);g.save();g.translate(x,y);g.transform(1,0,lean*(.8+r()*.4),1,0,0);g.scale(r()<.5?-e:e,e);g.drawImage(c,-w,-h,w*2,h+20);g.restore()}z*=1+step*z**.35;row++}};
 const tufts=(W2,n,c,o,z)=>{let d='';for(let i=0;i<n;i++){const y=hz+4+r()**1.25*(H-hz),q=ky(y),m=W/2/(W2*q)+1,x=VX+(Math.round((r()*2-1)*m)+(r()*.76-.38))*W2*q;if(x<-20||x>W+20)continue;const h=(3+26*q)*z,l=(r()-.5)*h*.5-lean*h;d+=`M${f(x)} ${f(y)}q${f(-l*.3)} ${f(-h*.6)} ${f(l)} ${f(-h)}`}sk(g,d,c,2.2,o)};
 if(kind=='corn'||kind=='sunflower'){const c=kind=='corn',W2=c?214:204,top=hz+20;
  if(snow){rows(W2,hz-6,P.f0,P.f1,P.f2);const cut=[];// what the harvest left: short cut stalks in rows, and in the sunflowers the dry heads
   if(c){for(let z=ky(hz+12);z<ky(H+40);z*=1.075){const m=Math.ceil(W/2/(W2*z))+1;for(let i=-m;i<=m;i++){const q=z*(1+(r()-.5)*.06),x=VX+(i+(r()-.5)*.10)*W2*q,y=V+D*q;if(x<-20||x>W+20)continue;const h=(26+r()*22)*q,l=(r()-.5)*.3*h,w=7*q;cut.push([x,y,h,l,w])}}
    let a='',b='',e='',d='';for(const[x,y,h,l,w]of cut){a+=`M${f(x-w/2)} ${f(y)}L${f(x-w/2+l)} ${f(y-h)}L${f(x+w/2+l)} ${f(y-h-w*.7)}L${f(x+w/2)} ${f(y)}Z`;b+=`M${f(x+w*.1)} ${f(y)}L${f(x+w*.1+l)} ${f(y-h-w*.3)}L${f(x+w/2+l)} ${f(y-h-w*.7)}L${f(x+w/2)} ${f(y)}Z`;e+=`M${f(x-w*1.6)} ${f(y+w*.3)}Q${f(x)} ${f(y-w*1.5)} ${f(x+w*1.6)} ${f(y+w*.3)}Z`;d+=`M${f(x+w*.6)} ${f(y+w*.2)}l${f(h*.7)} ${f(h*.16)}`}
    sk(g,d,P.f2,2.2,.7);fl(g,a,C.y0);fl(g,b,C.y1,.8);fl(g,e,P.f0)}
   else crop((x,cc,q)=>drySun(x,cc,q),{W2,h:235,step:.26,w:90,top,cols:[C,C,C],hz:P.f1,skip:.35});return}
  rows(W2,hz+14,K.mix(C.g1,C.g2,.5),K.mix(C.g2,C.so,.4),K.mix(C.so,C.g3,c?.45:.3));puddles(W2,W/40,.2);
  crop(c?corn:sunflower,{W2,h:c?320:245,step:c?.085:.13,w:c?130:110,top,cols:env.cols,hz:env.hazy,wob:c?.16:.2});return}
 if(kind=='grass'){grass(K,s,L,g,P,C,env,ky);return}
 // wheat: cut rows, each a ridge with a lit side, a flat top and a furrow, and stubble on it
 const W2=232;rows(W2,hz-6,P.f0,P.f1,P.f2);puddles(W2,W/40,.17);
 tufts(W2,W*.55,P.f2,snow?.35:.38,.8);tufts(W2,W*.95,P.tuft,snow?.55:.5,1)}

// a grassy plain: long swells of tall grass, one behind the other, combed by the wind, with pale seed heads and a few patches of flowers. No rows.
function grass(K,s,L,g,P,C,env,ky){const r=K.rnd(59),{W,H,hz}=L,{f,mix}=K,{lean,snow,quiet,wet}=env,n=8,ys=[...Array(n)].map((_,i)=>hz+3+(i/(n-1))**1.6*(H-hz-40));
 const TOP=ys.map((y0,i)=>{const q=ky(y0),am=4+q*30,p1=i*2.1+r()*2,p2=r()*9,w1=150+q*230;return x=>y0+Math.sin(x/w1+p1)*am+Math.sin(x/(w1*.38)+p2)*am*.25});
 ys.forEach((y0,i)=>{const q=ky(y0),am=4+q*30,w1=150+q*230,top=TOP[i],next=ys[i+1]??H+60,dy=next-y0,h=(10+92*q)*(snow?.62:1);
  // how lively the tones are here: close ones where words lie on a phone
  const e=quiet?.42+.58*Math.max(0,Math.min(1,(q-.5)/.2)):.85,G0=snow?P.f0:C.g0,G1=snow?P.f1:C.g1,G2=snow?P.f2:C.g2,mid=mix(G0,G1,.6),m=c=>mix(mid,c,e),pts=[];
  for(let x=-20;x<=W+20;x+=24)pts.push([x,top(x)]);const G=g.createLinearGradient(0,y0-am,0,next+am);G.addColorStop(0,m(G0));G.addColorStop(.45,m(mix(G0,G1,.7)));G.addColorStop(1,m(mix(G1,G2,snow?.9:.75)));fl(g,K.curve(pts)+`L${W+30} ${H+30}L-30 ${H+30}Z`,G);
  // one row of blades: x along the swell, t how far down its slope
  const lay=(num,c,o,t,lw,hh)=>{let d='';for(let j=0;j<num;j++){const x=-30+(j+r())*(W+60)/num,y=top(x)+t*dy+(r()-.5)*dy*.12,z=hh*(.65+r()*.6),l=(r()-.45)*z*.45-lean*z*(1.7+r());d+=`M${f(x-lw)} ${f(y+3)}Q${f(x-lw*.5+l*.12)} ${f(y-z*.62)} ${f(x+l)} ${f(y-z*(1-Math.abs(l/z)*.22))}Q${f(x+lw*.8+l*.2)} ${f(y-z*.5)} ${f(x+lw)} ${f(y+3)}Z`}fl(g,d,c,o)},N=W/(3.2+q*17),lw=.8+q*3.2;
  if(snow){const D=['','',''];let base='';for(let j=0,m=W/(26+q*120);j<m;j++){const x=r()*W,y=top(x)+r()**1.6*dy*.8+2,k=4+r()*6|0,z=h*(.6+r()*.7),w=z*.5;for(let v=0;v<k;v++){const a=(v+r())/k-.5,l=a*z*1.1-lean*z*1.3,zz=z*(1-Math.abs(a)*.7)*(.75+r()*.4),X=x+a*w*.5;D[r()*3|0]+=`M${f(X-lw*.5)} ${f(y)}Q${f(X+l*.15)} ${f(y-zz*.6)} ${f(X+l)} ${f(y-zz)}Q${f(X+l*.25+lw*.6)} ${f(y-zz*.5)} ${f(X+lw*.6)} ${f(y)}Z`}base+=`M${f(x-w)} ${f(y+z*.09)}Q${f(x-w*.3)} ${f(y-z*.16)} ${f(x+w*.2)} ${f(y-z*.05)}T${f(x+w)} ${f(y+z*.09)}Z`}
   D.forEach((d,j)=>fl(g,d,C['y'+j],j>1?.7:.9));fl(g,base,G0);return}
  for(let j=0;j<4;j++){const t=j*.25;lay(N*.8,m(mix(G1,G2,.35+t*.7)),.75,t+.02,lw,h);lay(N,m(mix(G0,G1,.35+t*.8)),.85,t+.08,lw,h*.95);lay(N*.6,m(mix(G0,'#ffffff',.06)),.75-.25*t,t+.14,lw*.8,h*.9)}
  // seed heads on thin stalks: thickest along the crest, and in drifts
  let a='',b='';for(let j=0;j<N*.75;j++){const x=-20+r()*(W+40);if(Math.sin(x/w1*2.3+i*1.7)+r()*1.1<.1)continue;const y=top(x)+r()**2*dy*.7,z=h*(1.05+r()*.5),l=(r()-.4)*z*.25-lean*z*(2+r()*.6),u=z*.25,X=x+l,Y=y-z;a+=`M${f(x)} ${f(y)}Q${f(x+l*.15)} ${f(y-z*.62)} ${f(X)} ${f(Y)}`;const v=l*.34;b+=`M${f(X-v*.5)} ${f(Y+u*.8)}Q${f(X-u*.24)} ${f(Y-u*.1)} ${f(X+v*.6)} ${f(Y-u*.8)}Q${f(X+u*.26)} ${f(Y+u*.05)} ${f(X-v*.5)} ${f(Y+u*.8)}Z`}sk(g,a,m(C.w1),.8+q*1.3,.55);fl(g,b,m(C.w0),.55+.4*e);
  // flowers grow in patches
  if(i>1)['fw','fy','fb','fr'].forEach((c,ci)=>{const pn=Math.round((W/800)*(ci<2?1.4:.8)+r()*.5);for(let v=0;v<pn;v++){const cx=r()*W,d=new Path2D(),st=new Path2D(),e2=new Path2D();for(let j=0;j<4+r()*5;j++){const x=cx+(r()+r()-1)*(40+210*q),y=top(x)+r()*dy*.6,z=h*(.62+r()*.4),X=x-lean*z*1.6,u=1.4+q*6.5;st.moveTo(x,y);st.quadraticCurveTo(x,y-z*.6,X,y-z);if(c=='fr'){oval(d,X-u*.4,y-z,u*.8,u*.8,.2);oval(d,X+u*.45,y-z-u*.1,u*.8,u*.75,-.2);oval(e2,X,y-z+u*.1,u*.3)}else{const k=c=='fw'?8:6;for(let p=0;p<k;p++){const a=p/k*TAU+x;oval(d,X+Math.cos(a)*u*.62,y-z+Math.sin(a)*u*.5,u*.44,u*(k>6?.24:.34),a)}oval(e2,X,y-z,u*.34)}}
   sk(g,st,m(C.g2),.8+q*1.4,.7);fl(g,d,m(C[c]),.95);fl(g,e2,m(c=='fw'?C.fy:c=='fb'?C.fw:c=='fr'?C.d0:C.p2),.9)}});
  // after rain, water stands in the dips; the next swell hides its near side
  if(wet&&i>1&&i<n-1)for(let v=0;v<Math.ceil(W/900);v++){const x=((i*.37+.06)%1+v)*W/Math.ceil(W/900),w=34+q*110,hh=dy*.22,y=TOP[i+1](x)-hh*.3,p=new Path2D(),l=new Path2D();const e=[];for(let j=0;j<12;j++){const a=j/12*TAU,u=.82+.3*r();e.push([x+Math.cos(a)*w*u,y+Math.sin(a)*hh*u])}p.addPath(new Path2D(K.curve(e,1)));fl(g,p,mix(env.sky,'#ffffff',env.dim?.06:.18),env.dim?.55:.75);for(const[a,b,c]of[[-.3,-.45,.22],[.28,-.30,.16],[0,-.05,.30]])oval(l,x+a*w,y+b*hh,w*c,hh*c*.6);sk(g,l,'#ffffff',1.1,env.dim?.16:.6)}})}

/* ---- hay and tractor, as drawings (svg) of their own ---- */
const f=n=>+n.toFixed(1);
// a round bale, seen a little from the left
const bale=(k,P,x,y,q,s)=>{const w=k.rnd(s),dx=-q*.62,dy=-q*.05,rx=q*.90;let sp='';for(let a=0;a<TAU*4.6;a+=.24){const t=a/(TAU*4.6),j=1+Math.sin(a*2.3+s)*.025;sp+=(a?'L':'M')+f(x+Math.cos(a+s)*rx*t*.93*j)+' '+f(y+Math.sin(a+s)*q*t*.93*j)}
 let st='',wi='';for(let i=0;i<9;i++){const a=-2.95+i*.33+w()*.12,x0=x+Math.cos(a)*rx,y0=y+Math.sin(a)*q;st+=`M${f(x0+dx*.08)} ${f(y0+dy*.1)}L${f(x0+dx*(.55+w()*.35))} ${f(y0+dy*(.5+w()*.4))}`}for(let i=0;i<16;i++){const a=w()*6.283,l=4+w()*7;wi+=`M${f(x+Math.cos(a)*rx*.97)} ${f(y+Math.sin(a)*q*.97)}l${f(Math.cos(a+.6)*l)} ${f(Math.sin(a+.6)*l)}`}
 const X=x+dx,Y=y+dy,A=(a,b)=>`M${f(x+dx*a)} ${f(y+dy*a-q)}A${f(rx)} ${q} 0 0 0 ${f(x+dx*a)} ${f(y+dy*a+q)}`;
 return`<path d="M${f(x)} ${f(y-q)}L${f(X)} ${f(Y-q)}A${f(rx)} ${q} 0 0 0 ${f(X)} ${f(Y+q)}L${f(x)} ${f(y+q)}Z" fill="${P.hay1}"/><path d="M${f(x)} ${f(y+q)}L${f(X)} ${f(Y+q)}A${f(rx)} ${q} 0 0 1 ${f(X-rx*.94)} ${f(Y+q*.34)}L${f(x-rx*.94)} ${f(y+q*.34)}Z" fill="${P.hay2}" opacity=".8"/><path d="${st}" stroke="${P.hayl}" stroke-width="2" opacity=".55" stroke-linecap="round"/><path d="${A(.36)}${A(.72)}" fill="none" stroke="${P.hay0}" stroke-width="2.4" opacity=".8"/><ellipse cx="${x}" cy="${y}" rx="${f(rx)}" ry="${q}" fill="${P.hay0}"/><ellipse cx="${x}" cy="${y}" rx="${f(rx-1.5)}" ry="${q-1.5}" fill="none" stroke="${P.hay1}" stroke-width="3"/><path d="${sp}" fill="none" stroke="${P.hayl}" stroke-width="2.1" opacity=".72" stroke-linecap="round"/><path d="${wi}" stroke="${P.hay0}" stroke-width="2" stroke-linecap="round"/>`+(P.cap?`<path d="M${f(x+rx*.80)} ${f(y-q*.60)}Q${f(x+rx*.45)} ${f(y-q*1.12)} ${f(x)} ${f(y-q*1.09)}L${f(X)} ${f(Y-q*1.08)}Q${f(X-rx*.55)} ${f(Y-q*1.02)} ${f(X-rx*.82)} ${f(Y-q*.52)}Q${f(X-rx*.5)} ${f(Y-q*.66)} ${f(X-rx*.3)} ${f(Y-q*.72)}T${f(x-rx*.30)} ${f(y-q*.82)}T${f(x+rx*.24)} ${f(y-q*.76)}T${f(x+rx*.80)} ${f(y-q*.60)}Z" fill="${P.cap}"/>`:'')};
// three of them, two below and one on top; 0,0 is the ground under the middle
const stack=(k,P)=>`<ellipse cx="0" cy="0" rx="150" ry="11" fill="${P.shade}" opacity=".6"/>`+bale(k,P,-32,-50,50,3)+bale(k,P,68,-47,50,8)+bale(k,P,20,-133,50,14);
// the tractor, facing right: no maker's shape, colours or badge. 0,0 is the ground under its back
const wheel=(P,x,y,q,n,h)=>{let l='',b='';for(let i=0;i<n;i++){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a),p=(u,v)=>f(c*u-s*v)+' '+f(s*u+c*v);l+=`M${p(-q*.075+q*.22,-q*1.045)}L${p(q*.075+q*.22,-q*1.045)}L${p(q*.075+q*.18,-q*.84)}L${p(-q*.075+q*.18,-q*.84)}Z`}for(let i=0;i<5;i++)b+=`<circle cx="${f(Math.cos(i*1.257)*q*h*.58)}" cy="${f(Math.sin(i*1.257)*q*h*.58)}" r="${f(q*.045)}"/>`;const e=q*h*.86;
 return`<g transform="translate(${x} ${y})"><path d="${l}" fill="${P.tire}"/><circle r="${q}" fill="${P.tire}"/><circle r="${f(q*.84)}" fill="${P.tire2}"/><circle r="${f(q*.76)}" fill="${P.tire}"/><circle r="${f(q*h)}" fill="${P.hub2}"/><circle r="${f(e)}" fill="${P.hub}"/><path d="M0 ${f(-e)}A${f(e)} ${f(e)} 0 0 1 0 ${f(e)}A${f(q*h*1.05)} ${f(q*h*1.05)} 0 0 0 0 ${f(-e)}Z" fill="${P.hub2}" opacity=".8"/><circle r="${f(q*h*.36)}" fill="${P.hub2}"/><g fill="${P.tire2}">${b}<circle r="${f(q*h*.15)}"/></g></g>`};
const tractor=P=>{const p=(d,c,a='')=>`<path d="${d}" fill="${c}"${a}/>`,l=(d,c,w,a='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"${a}/>`,o=x=>` opacity="${x}"`,cap=d=>P.cap?p(d,P.cap):'';
 return`<ellipse cx="92" cy="1" rx="124" ry="9" fill="${P.shade}" opacity=".65"/>`+p('M-2 -40H34V-30H-2Z',P.metal)+p('M40 -52H176L184 -40V-32H60Z',P.ink)+p('M92 -62H168V-44H92Z',P.metal)+l('M100 -58V-46M110 -58V-46M120 -58V-46M130 -58V-46',P.ink,3)
 // the cab, with a seat and a wheel
 +p('M28 -96L35 -154H92L100 -82H34Z',P.glass,o(P.lamp?.95:.85))+p('M38 -148L36 -128L62 -150H40Z','#fff',o(.35))+p('M52 -88V-108Q52 -118 60 -118H64V-88ZM52 -88H74V-82H52Z',P.ink,o(.7))+l('M92 -86L82 -106',P.ink,3.5)+l('M75 -103L89 -110',P.ink,4)+l('M30 -92L37 -154M98 -84L91 -154M62 -86V-154',P.red2,5)
 +p('M22 -158Q22 -166 32 -167H94Q106 -166 108 -157L107 -152H23Z',P.roof)+p('M22 -157H108L107 -152H23Z',P.roof2)+cap('M24 -164Q30 -176 48 -174T84 -174Q104 -174 106 -163Q88 -167 64 -166T24 -164Z')
 // the bonnet, its grille and the exhaust
 +p('M96 -62V-100Q96 -106 103 -106H172Q188 -104 192 -88L194 -62Z',P.red0)+p('M96 -62V-76H193L194 -62Z',P.red1)+p('M176 -105Q189 -102 192 -88L194 -62H180Z',P.red2)+l('M182 -92H190M182 -84H191M183 -76H192M183 -68H193',P.ink,2.6,o(.8))+l('M106 -94H166',P.hub,4)+l('M108 -86H128M108 -80H128M134 -86H154M134 -80H154',P.red2,2.4)+cap('M98 -104Q112 -114 140 -112T186 -101Q168 -105 142 -104T98 -104Z')
 +l('M131 -106V-146',P.metal,7)+l('M131 -112V-134',P.ink,10)+l('M127.500 -146Q128 -153 138 -156',P.metal,6)+wheel(P,44,-49,49,20,.56)+wheel(P,164,-29,29,16,.54)
 +p('M-8 -66Q0 -108 46 -108Q84 -106 97 -70L88 -68Q76 -97 45 -98Q8 -97 1 -62Z',P.red0)+p('M-8 -66Q-4 -88 10 -99L16 -93Q4 -82 1 -62Z',P.red2)+cap('M4 -94Q20 -114 46 -113T84 -96Q66 -107 45 -107T4 -94Z')+`<circle cx="188" cy="-97" r="4.5" fill="${P.lamp?'#fff3c4':P.hub}"/>`};

/* ---- the scene ---- */
SCN.reg('plains',{async build(k,s,L){const{W,H,hz,wide}=L,P={...objects(k,s)},snow=!!P.cap,wet=s.w=='rain'||s.w=='storm',dark=s.p=='night'||s.w=='storm',fair=/clear|partly/.test(s.w),dir=s.left?-1:1,q=Math.min(1.6,Math.max(1,L.u*(window.devicePixelRatio||1)));
 const lt=k.pick(s,LIGHT),C={};for(const n in PLANT)C[n]=shine(k,PLANT[n],lt);if(s.p=='night')Object.assign(C,k.pick(s,{night:{p0:'#807c58',p1:'#6a6447',p2:'#524a3a',d0:'#262440',d1:'#3d3850',d2:'#3e4452',t0:'#74776f',t1:'#575a5e',w0:'#7c8290',w1:'#5c6378',e0:'#7d7d80',e1:'#5e5f6c',e2:'#444658',si:'#4d4256'}}));else if(dark)for(const n of['p0','p1'])C[n]=k.mix(C[n],'#2b3224',.14);C.cap=P.cap;
 const kind=/grass|corn|sunflower/.test(s.field)?s.field:'wheat',st={...s,field:kind},tall=kind=='corn'||kind=='sunflower';
 // far plants wear closer tones: words lie over them on a phone
 const calm=t=>{const o={...C};for(const[a,b]of[['g3','g1'],['g2','g1'],['d0','p2'],['d1','p2'],['si','t1']])o[a]=k.mix(C[a],C[b],t);return o};
 if(!snow&&kind!='wheat')P.shade=k.mix(C.g3,C.g2,.35);
 const env={dim:dark,V:hz-(tall?70:104),D:wide?tall?520:560:tall?740:781,lean:dir*-Math.min(.2,s.wind/130),snow,wet,q,quiet:!wide,sky:k.skyCols(s)[2],cols:[calm(wide?.35:.75),calm(wide?.2:s.w=='rain'?.85:.65),C],hazy:kind=='sunflower'?k.mix(C.p1,C.g0,.45):k.mix(C.g0,C.g1,.35)};if(s.p=='night')env.hazy=k.mix(env.hazy,P.f1,.6);
 // where the tractor and the hay stand: on a phone as in the drawing, on a computer in the margins beside the page, on a tablet (no margins) where no words are
 const px=innerWidth,side=((px-(px<1180?980:px<1600?1160:1320))/2+16)/L.u,z=wide?Math.max(.72,Math.min(1,(side-6)/208)):1,slim=wide&&side<110,TX=!wide?100:slim?W*.545+176/L.u:Math.max(10*z,side/2-93*z),TY=hz+20*z,hz2=wide?Math.max(.68,Math.min(1,(side-6)/236)):1,HX=wide?Math.min(W-118*hz2,W-side/2-8*hz2):672,HY=hz+26*hz2;
 const draw=(w,h,z,fn)=>{const c=k.canvas(w*z,h*z),g=c.getContext('2d');g.scale(z,z);fn(g);return c};

 // the land: hills, a line of trees, the field and its far edge
 const y0=hz-90,r=k.rnd(41),land=draw(W,H-y0,q,g=>{g.translate(0,-y0);
  const hill=(b,a,w1,w2,p,col)=>{const pt=[];for(let x=-30;x<=W+60;x+=30)pt.push([x,b+Math.sin(x/w1+p)*a+Math.sin(x/w2+p*2)*a*.5]);fl(g,k.curve(pt)+`V${hz+30}H-30Z`,col)};
  hill(hz-36,8,108,61,1.2,P.hill0);hill(hz-16,4,120,53,4,P.hill1);
  const a=new Path2D(),b=new Path2D();for(let x=r()*30;x<W+20;){const n=2+r()*12|0,h=8+r()*10;for(let i=0;i<n;i++){const v=h*(.6+r()*.6)*(i%5==2?1.25:1);oval(a,x,hz-6-v*.4,5+r()*3,v*.62);oval(b,x-1.5,hz-8-v*.6,3+r()*2,v*.34);x+=6+r()*4}x+=20+r()*r()*230}fl(g,a,P.tree);fl(g,b,P.tree1,.7);
  const verge=(y,b)=>{let d=`M-10 ${y-2}H${W+10}V${y+b}Q${W/2} ${y+b+7} -10 ${y+b}Z`;for(let x=-10;x<W+10;x+=5){const h=5+r()*8;d+=`M${f(x-3)} ${y+4}L${f(x+(r()-.5)*5)} ${f(y-h+2)}L${f(x+3)} ${y+4}Z`}fl(g,d,P.verge)};
  const F=draw(W,H-y0,q,o=>{o.translate(0,-y0);field(k,st,L,o,P,C,env)}),lay=()=>g.drawImage(F,0,y0,W,H-y0);
  // corn and sunflowers start just in front of the tractor, which stands on a mown strip
  if(tall&&!snow){verge(hz,5);const G=g.createLinearGradient(0,hz,0,hz+44);G.addColorStop(0,P.verge);G.addColorStop(1,k.mix(P.verge,C.g2,.7));fl(g,`M-5 ${hz-1}H${W+5}V${hz+60}H-5Z`,G);lay()}else{lay();if(kind!='grass')verge(hz,5)}});
 const lamp=P.lamp?`<path d="M190 -99L470 -128V6L190 -94Z" fill="url(#plains-l)" opacity="${P.lamp}"/><circle cx="189" cy="-97" r="26" fill="url(#plains-q)"/>`:'';
 const things=[k.part(TX-40*z,TY-180*z,520*z,195*z,tractor(P)+lamp,{vb:'-40 -180 520 195',defs:P.lamp?k.lg('plains-l',[[0,'#ffe9ae',.62],[1,'#ffe9ae',0]],0,0,1,0)+k.rg('plains-q',[[0,'#fff6d6',.95],[.25,'#ffe7ae',.55],[1,'#ffe7ae',0]]):''}),k.part(HX-155*hz2,HY-190*hz2,310*hz2,205*hz2,stack(k,P),{vb:'-155 -190 310 205'})];

 // the nearest plants, in the two bottom corners: they lean and sway with the wind
 const near=[],np=s.w=='partly'?1:2,ZN={corn:[320,150,1.42,.92,62,46],sunflower:[250,120,1.5,1.05,96,92],wheat:[330,190,1,.82,62,46],grass:[300,270,1,.86,62,46]}[kind],zn=wide?ZN[3]:ZN[2]*Math.max(.5,Math.min(1,(H-1150)/560)),nx=wide?side*(slim?.3:kind=='sunflower'?.58:.42):ZN[4],nd=wide?Math.min(ZN[5],side*.5):ZN[5];
 for(const e of[0,1])for(let n=0;n<np;n++){const h=ZN[0]*zn,w=ZN[1]*zn+(np==1?nd:0),x0=e?W-nx+(n?nd:0):nx-(n?nd:0);
  const c=draw(w*2,h+20,q,g=>{g.translate(w,h);for(let j=0;j<(np==1?2:1);j++){const m=np==1?1-j:n,rr=k.rnd(301+e*70+m*31);g.save();g.translate((m?1:0)*(e?nd:-nd)*(np==1?1:0),0);g.scale(zn*(m?.84:1),zn*(m?.84:1));g.transform(1,0,env.lean*(snow?.6:kind=='grass'?1.7:1),1,0,0);clump(k,kind,g,P,C,rr,snow,env);g.restore()}});
  const p=k.image(c,x0-w,H+(wide?26:34)-h,w*2,h+20);near[n?'unshift':'push'](k.anim(p,'sway',{t:Math.max(2.6,5.2-s.wind*.07)+n*.7+e*.4,a:Math.min(2.4,.5+s.wind*.06),o:'50% 100%',off:e*1.7+n*2.3}))}

 // things that pass now and then
 const air=[];
 if(fair){const w=Math.max(620,W*.62),c=s.p=='night'?'150,168,236':s.p=='dawn'?'255,236,190':'255,250,214',o=s.p=='night'?.16:.34,t=(W+w)/(16+s.wind*2.2);
  air.push(k.fly(k.el('scp',`left:0;top:calc(var(--u)*${f(hz+12)});width:calc(var(--u)*${f(w)});height:calc(var(--u)*${f(wide?270:330)});background:radial-gradient(closest-side,rgba(${c},${o}),rgba(${c},${o*.6}) 45%,transparent)`),{x0:s.left?W:-w,x1:s.left?-w:W,t:t*1.25,rest:W*.18}))}
 if(fair&&s.p!='night'){const b=[[0,20,1],[26,10,.9],[50,2,.8],[30,30,.85],[62,26,.75],[84,14,.7]].map(([x,y,z])=>`M${f(x-9*z)} ${f(y-4*z)}Q${f(x-4*z)} ${f(y-6*z)} ${x} ${y}Q${f(x+4*z)} ${f(y-6*z)} ${f(x+9*z)} ${f(y-3*z)}`).join('');
  air.push(k.fly(k.part(0,wide?hz-(slim?204:172):Math.max(668,hz-236),100,40,`<path d="${b}" fill="none" stroke="${s.p=='dawn'?'#6d5270':'#4d6578'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`),{x0:s.left?W+20:-120,x1:s.left?-120:W+20,dy:-46,t:W/9,rest:wide?W*(slim?.45:.80):W*.60}))}
 if(wet)for(const[e,n]of[[0,1.7],[1,2.3]]){const h=Math.min(H-hz-30,wide?300:430),q2=k.rnd(61+e*8);let d='';for(let i=0;i<W/32;i++){const x=q2()*W,y=q2()**.8*(h-14)+8,u=(2+y/h*5.5);d+=`M${f(x-u*1.7)} ${f(y)}a${f(u*1.7)} ${f(u*.55)} 0 1 0 ${f(u*3.4)} 0a${f(u*1.7)} ${f(u*.55)} 0 1 0 ${f(-u*3.4)} 0M${f(x-u*.5)} ${f(y-u*.5)}l${f(-u*.7)} ${f(-u*1.3)}M${f(x+u*.5)} ${f(y-u*.5)}l${f(u*.7)} ${f(-u*1.2)}M${f(x)} ${f(y-u*.8)}v${f(-u*1.5)}`}
  air.push(k.anim(k.part(0,hz+34,W,h,`<path d="${d}" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="${dark?.18:.38}"/>`),'pulse',{t:n,off:e}))}
 // a thin puff from the exhaust now and then, fading out at both ends of its way
 if(s.w!='storm'){const w=150*z,h=64*z,c=s.p=='night'?'#a3abd6':snow?'#7d8a99':'#7f8893',e=s.left?-1:1,mask=`linear-gradient(${s.left?270:90}deg,transparent,#000 14%,transparent)`,p=k.part(TX+(s.left?-8:134)*z,TY-216*z,w,h,null,{css:`overflow:hidden;-webkit-mask-image:${mask};mask-image:${mask}`});
  things.push(k.put(p,k.fly(k.part(0,0,90*z,h,`<g fill="${c}">${[[6,54,4.5,.30],[14,50,6.5,.27],[25,44,9,.23],[39,36,11,.18],[55,28,12.5,.13],[72,20,13,.09]].map(([x,y,r,o])=>`<circle cx="${e>0?x:90-x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}</g>`,{vb:'0 0 90 64'}),{x0:e>0?-90*z:w,x1:e>0?430*z:-460*z,dy:-26*z,t:19,rest:e>0?4*z:w-94*z})))}
 // strikes come down between the tractor and the hay, clear of the words. The ground at the foot of each lights up with it.
 const X1=wide?.552:.525,X2=wide?.562:.51,bolts=k.bolts(s,L,{x:X1,x2:X2,y0:hz*(wide?.44:.60),glow:wide?.26:1});
 if(s.w=='storm')[[X1,11,1],[X2,5.4,0]].forEach(([x,off,o])=>{const e=k.el('scp sflash',`left:calc(var(--u)*${f(W*x-300)});top:calc(var(--u)*${f(hz-68)});width:calc(var(--u)*560);height:calc(var(--u)*140);background:radial-gradient(closest-side,rgba(246,242,196,.28),rgba(246,242,196,.08) 55%,transparent);--t:11s;--o:${o}`);e.style.setProperty('--dl',k.at(11,off));air.push(e)});
 return[await k.sky(s,L,{few:wide?5:2,sun:s.p!='dawn'?void 0:wide?{x0:.515,x1:.535}:{x0:.475,x1:.585}}),bolts,k.image(land,0,y0,W,H-y0),things,s.w=='fog'?k.fog(s,L,{amt:.82}):[],air,near,k.fall(s,L)]}});
// what grows in the corners
function clump(k,kind,g,P,C,r,snow,env){
 if(kind=='corn')return snow?dryCorn(g,C,r,225):corn(g,C,r);
 if(kind=='sunflower')return snow?drySun(g,C,r,185,32):sunflower(g,C,r,170,64);
 const S=[];if(kind=='wheat'){if(snow)C={...C,e0:C.y0,e1:C.y1,e2:C.y2};for(let i=0;i<10;i++){const x=(i-4.5)*17+(r()-.5)*12;S.push([x,0,120+r()*92-Math.abs(i-4.5)*7,(x*.34)+(r()-.5)*26,.86+r()*.22])}S.sort((a,b)=>b[2]-a[2]).forEach(a=>ear(g,{...C,cap:P.cap},...a,r,snow));return}
 for(let i=0;i<34;i++){const x=(r()-.5)*170,h=(110+r()*120)*(1-Math.abs(x)/330),l=x*.35+(r()-.5)*60;blade(g,[x,0,x+l*.1,-h*.5,x+l*.4,-h*.95,x+l*1.5,-h*(.92-r()*.2)],4.6,snow?C.y0:i%3?C.g0:C.g1,snow?C.y1:i%3?C.g1:C.g2,0)}
 for(let i=0;i<9;i++){const x=(r()-.5)*150,h=190+r()*70-Math.abs(x)*.5,l=x*.3+(r()-.5)*30;sk(g,`M${x} 0Q${x+l*.2} ${-h*.6} ${x+l} ${-h}`,snow?C.y1:C.w1,2);const d=new Path2D();for(let j=0;j<11;j++)for(const e of[-1,1]){const t=1-j*.024;oval(d,x+l*t*t+e*(1.5+j*.34),-h*t+e*1.5,2,4.4,e*.5)}fl(g,d,snow?C.y0:C.w0)}
 if(!snow)for(let i=0;i<5;i++){const x=(r()-.5)*150,h=120+r()*70,c=['fw','fr','fb','fw','fy'][i];sk(g,`M${x} 0L${x*1.1} ${-h}`,C.g2,2);const d=new Path2D();for(let j=0;j<8;j++){const a=j/8*TAU;oval(d,x*1.1+Math.cos(a)*7,-h+Math.sin(a)*6,5,3.4,a)}fl(g,d,C[c]);const e=new Path2D();oval(e,x*1.1,-h,3.8);fl(g,e,c=='fr'?C.d0:c=='fy'?C.p2:C.fy)}}
})();
