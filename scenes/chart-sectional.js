// Sectional: the flight chart that pilots of small aircraft use, on light paper or, with the phone in dark mode, in the night colours of a cockpit screen.
// The land is made here: ridges, a lake and a river are placed by hand, noise roughens them and running water carves them, so contour lines, streams, summits and shading all belong to one another.
// The weather is drawn over it the way weather charts do it. Every place, height and frequency is made up.
(()=>{
const C=SCN.kit.carto,{ml,lim,ease,xy}=C,RAD=Math.PI/180,mix=SCN.kit.mix,T=C.text;

/* ---- colours ---- */
// c the height tints from low to high; cl contour lines; dk and lt shade and light on slopes; wat, sho, riv water, its shore and rivers; b the chart blue, m its magenta, i ink; rim the paper colour round lettering
const LIGHT={c:['#d3e3bd','#e1eaca','#efefd2','#f4e9c5','#f1daa8','#e5c287','#d6a96d','#c59259'],cl:'#9a6330',dk:'#4d3d52',lt:'#fffbe8',most:.42,glow:.5,wat:'#b7dbee',sho:'#2a70b0',riv:'#4a8cc4',b:'#17539f',m:'#a8186e',i:'#1f2937',town:'#f7dc4e',tl:'#8a7430',road:'#6d6257',rf:'#fdf6e3',rim:'rgba(247,244,228,.85)',way:'#7db4de',grid:'#3c4a5c',cut:'#ffffff',
 cloud:'#ffffff',edge:'#4d6680',wet:'#5d7fa0',drop:'#24466e',flake:'#2f5d9c',snow:'#f8fbff',mist:'#fbfcfa',fogi:'#5b4a86',cb:['#fffdf5','#e6ebef','#b9c4cf','#8292a4','#526275'],streak:'#ffffff',hot:'#b3261e'};
const DARK={c:['#12262b','#162d30','#1c3435','#263c39','#33463c','#435040','#535a45','#64664c'],cl:'#b08a5c',dk:'#02080e',lt:'#a9c4b4',most:.55,glow:.22,wat:'#0d3a5e',sho:'#4f9fe0',riv:'#3f86c0',b:'#7db8ff',m:'#f07cc0',i:'#dfe8f2',town:'#8f7a26',tl:'#d9bd5a',road:'#8d9aa5',rf:'#22333c',rim:'rgba(16,30,36,.85)',way:'#3f7fb8',grid:'#8fa3b5',cut:'#0c1a22',
 cloud:'#8fa5b5',edge:'#a9bccb',wet:'#5b87ad',drop:'#a9cdea',flake:'#d6e6ff',snow:'#8fa5bb',mist:'#6d8794',fogi:'#c3b2f2',cb:['#c3d2dc','#94a8b7','#63798b','#3d5164','#22323f'],streak:'#cfe4f2',hot:'#ff9d8a'};
const LV=[1150,1700,2600,3700,5000,6500,8000];
// what each sky does to the land: a grey, and how much of it
const GREY={clear:['#ffffff',0],partly:['#e8ecec',.06],cloudy:['#c3cbce',.36],fog:['#dde4e4',.30],rain:['#b4c3c8',.38],snow:['#e6ecf3',.26],storm:['#a2acb4',.42]},GREYD={clear:['#000000',0],partly:['#1c2830',.1],cloudy:['#27333b',.42],fog:['#38464e',.35],rain:['#1c2c36',.45],snow:['#35444f',.35],storm:['#10181f',.45]};

/* ---- where things stand ---- */
// All the places of the picture: z the scale of its marks; ridges [line, height, width]; A and B the two airports with their rings rA and rB; rose the beacon, plot the station plot, mef the big figures, moa the military area, obs towers [x, y, height, height above ground], dots small towns.
// For the weather, all as patches [x, y, half width, half height]: clouds single ones, deck a grey sky, rain, cells storms in their box with the label sig, mist fog, wind streaks; signs and turb places for weather signs.
function plan(L,p,s){const{W,H,u}=L,Y=p.Y,hot=s.temp>99||s.temp<-9;
 if(L.wide){const z=1/u,G=p.open.gap,g=(G[0]+G[2])/2,l=p.open.left[2]/2,r=(p.open.rim[0]+W)/2,a=p.words[3][2]+84*z,R=Math.min(118*z,(G[2]-G[0])/2-12);
  const P=(o,l)=>l.map(([x,y])=>[o+x*z,Y(y)]),mw=Math.max(40*z,Math.min(p.open.left[2]/2,150*z));
  return{z,ridges:[[P(g,[[190,-160],[60,10],[10,130],[70,260],[-10,400],[60,560],[0,740],[90,1000]]),8600,150*z],[P(g,[[10,130],[-90,70],[-190,20]]),4400,95*z],[P(g,[[70,260],[-60,330],[-130,420]]),3600,95*z],[[[W+90,-90],[W-mw*.6,60],[W-mw*.9,200],[W-mw*.1,330],[W+90,420]].map(([x,y])=>[x,y*z]),6600,115*z],[P(0,[[-60,60],[30,40],[60,130],[20,220]]),2200,80*z]],
   lake:P(r,[[-86,640],[-40,618],[-6,640],[30,600],[70,622],[52,672],[74,716],[30,760],[-6,738],[-52,752],[-74,700]]),river:P(0,[[r/z-80,690],[r/z-180,730],[g/z+140,770],[g/z-60,800],[l/z+140,770],[l/z,742],[-90,760]]),
   A:[a,Y(420)],B:[r,Y(508)],rose:[g,Y(212),R],plot:[l+8*z,Y(330)],town:[l,Y(590)],dam:[r-80*z,Y(690)],rA:84*z,rB:Math.min(76*z,Math.max(52*z,r-p.open.rim[0]+4)),
   hwy:P(l,[[-60,-40],[-52,120],[-62,300],[-46,470],[-4,590],[16,720],[-10,960],[6,1500]]),roads:[P(l,[[0,590],[120,640],[300,600]]),P(r,[[0,508],[-30,420],[-10,300],[20,180],[0,-20]])],rail:P(0,[[-30,650],[l/z,632],[l/z+200,660]]),pow:P(r,[[-78,694],[-60,800],[10,850],[40,1060],[20,1500]]),
   grid:[g-R-34*z,Y(452)],air:[[[g+40*z,-30],[g,Y(212)],[g-60*z,H]],[[g,Y(212)],[W+30,Y(300)]]],
   mef:[[g+R+30*z,Y(120)],[l,Y(214)]],clouds:[[g+126*z,Y(300),104,54],[l+4*z,Y(470),72,42],[r-4*z,Y(330),78,44],[g-126*z,Y(112),90,46],[a+290*z,Y(424),104,30]],
   deck:[[g+20*z,Y(150),430*z,190*z],[l-20*z,Y(330),210*z,170*z],[r,Y(330),330*z,190*z],[r+20*z,Y(800),240*z,120*z],[l,Y(840),180*z,90*z]],rain:[[g+90*z,Y(210),190*z,150*z],[a+210*z,Y(400),270*z,90*z],[r,Y(420),150*z,190*z],[l-20*z,Y(330),120*z,130*z]],
   cells:[[r-4*z,Y(330),74*z,104*z],[r+36*z,Y(250),46*z,44*z],[g+150*z,Y(290),60*z,60*z]],box:[[r-66*z,Y(200)],[r+80*z,Y(180)],[r+84*z,Y(452)],[r-60*z,Y(462)]],sig:[r,Y(156)],mist:[[l,Y(560),120*z,240*z],[a+230*z,Y(430),340*z,72*z],[r,Y(600),150*z,240*z]],
   ifr:[l+2*z,Y(700)],signs:[[l+20*z,Y(430)],[a+300*z,Y(396)],[r-20*z,Y(384)],[r+20*z,Y(790)]],turb:[[g+R+46*z,Y(282)],[g-R-46*z,Y(300)],[l,Y(270)]],wind:[[g,Y(210),190*z,150*z],[l,Y(420),70*z,240*z],[r,Y(420),70*z,240*z],[a+220*z,Y(420),230*z,30*z]],
   moa:[[r-80*z,H+30],[r-84*z,Y(802)],[W+30,Y(782)]],plotB:[-42,-40],obs:[[l-34*z,Y(800),1764,312],[r-30*z,Y(112),6890,205]],dots:[[l-46*z,Y(470),'Hexlow'],[r+13*z,Y(180),'Fennock']]}}
 const tab=!L.wide&&W*u>760,big=tab&&W*u>=1000,yy=tab?v=>(v-60)*.66+20:Y,P=l=>l.map(([x,y])=>[x,yy(y)]),q=(x,y,...o)=>[x,yy(y),...o],dn=tab?Y(836)-yy(806):0,D=l=>P(l).map(([x,y])=>[x,y+dn]); // dn: on tablets the lake, river and roads lie lower, in the open row between two panels
 const zt=tab?1.02/u:1,gx=tab?(312/u+p.arc[0]-p.arc[2])/2:0;return{z:zt,ridges:[[P([[900,-120],[742,20],[676,190],[716,350],[704,450],[800,540],[900,640]]),9600,190],[P([[676,190],[560,120],[470,60],[380,-40]]),4800,120],[P([[716,350],[600,395],[520,470]]),6200,120],
   [P([[-60,640],[40,700],[120,690],[180,650]]),1500,85],[P([[900,1240],[760,1200],[640,1230],[560,1290]]),1500,110],[P([[-60,1420],[80,1400],[200,1460],[320,1440]]),1300,110],[P([[900,980],[800,1000],[745,1040]]),2100,80]],
  lake:D([[520,800],[565,770],[602,786],[640,752],[676,742],[690,768],[655,800],[668,836],[640,868],[604,846],[566,868],[528,852]]),
  river:D([[528,838],[470,856],[404,838],[340,850],[256,818],[165,838],[80,806],[-70,826]]),
  A:big?[W*.665,Y(1136)]:tab?[W*.33,Y(524)]:q(250,930),B:big?[W*.89,Y(1108)]:tab?[W*.76,Y(524)]:q(690,640),rose:tab?[p.arc[0],Y(232),118*zt]:q(610,398,126),plot:tab?[gx+10*zt,Y(170)]:q(488,962),town:[338,yy(806)+dn],dam:[528,yy(838)+dn],rA:tab?64*zt:100,rB:tab?60*zt:86,
  hwy:D([[-30,906],[80,880],[170,872],[262,840],[338,810],[380,850],[392,930],[388,1010],[404,1100],[380,1230],[420,1400],[400,1800]]),
  roads:[(tab?D:P)([[338,806],[372,740],[440,716],[508,712],[560,690],[612,694],[664,664],[690,640]]),D([[388,1010],[300,1036],[180,1040],[60,1066],[-20,1064]]),D([[404,1100],[560,1064],[680,1060],[820,1090]]),D([[338,806],[300,730],[250,690],[220,650],[210,560],[120,470],[-20,430]])],
  rail:D([[-20,776],[90,770],[200,784],[338,796],[430,808],[500,886],[590,908],[690,886],[820,866]]),pow:D([[528,846],[588,958],[704,1010],[830,1030]]),
  grid:[448,yy(664)],air:[[[644,-20],[610,yy(398)],[546,yy(1110)]],[[610,yy(398)],[W+20,yy(560)]]],
  mef:[tab?[gx+30*zt,Y(276)]:hot?q(514,546):q(456,334),q(56,890),q(660,980)],clouds:tab?[[742,Y(276),84,42],[366,Y(132),72,36],[404,Y(322),76,28]]:[q(742,506,92,48),q(136,744,98,44),q(664,1000,104,42),q(400,92,96,44),q(420,1040,84,30)],
  deck:[q(650,330,250,240),q(700,700,190,110),q(140,776,270,66),q(560,960,300,90),q(380,60,300,60)],rain:[q(610,850,230,140),q(710,650,110,120),q(300,770,180,66),q(770,500,70,80)],
  cells:tab?[[W-50*zt,Y(146),42*zt,34*zt],[W*.60,Y(522),19*zt,16*zt],[W*.55,Y(526),14*zt,12*zt]]:[q(676,862,100,60),q(742,800,50,40),q(560,820,40,30)],box:tab?[[W-104*zt,Y(88)],[W-5*zt,Y(84)],[W-5*zt,Y(224)],[W-100*zt,Y(228)]]:P([[540,790],[792,740],[800,1040],[574,1062]]),sig:tab?[W-58*zt,Y(244)]:q(640,1016),mist:[q(200,860,260,170),q(560,950,250,120)],ifr:q(650,1022),signs:[q(424,884),q(180,764),q(744,872),q(44,934)],
  turb:[q(446,440),q(716,512),q(566,1000),q(330,700)],wind:[q(620,420,170,170),q(180,800,170,130),q(590,900,190,130)],moa:P([[840,900],[606,926],[582,1042],[840,1082]]),obs:[q(44,730,1764,312),q(300,1080,1509,285),q(520,1390,2240,190)],dots:[q(180,1040,'Hexlow'),q(508,712,'Fennock'),q(560,1064,'Wennick')]}}

/* ---- the land ---- */
// heights in feet on a grid of points, 8 units apart
let kept={}; // the land is kept until the screen changes, so a change of weather or light draws faster
function land(L,pl){const key=JSON.stringify([L.W,L.H,pl.ridges,pl.river,pl.lake]);if(kept.key!=key)kept={key,...carve(L,pl)};return kept}
function carve(L,pl){const n=C.noise(11),n2=C.noise(23),riv=C.bend(pl.river,12),x9=pl.river[0][0],wl=x=>900-Math.abs(x9-x)*.3,lake=C.bend([...pl.lake,pl.lake[0]],9).slice(1).map(([x,y])=>[x+9*n(x/19,y/19),y+9*n(y/19+5,x/19)]);
 const flat=l=>{const a=new Float64Array(l.length*2);l.forEach((p,i)=>{a[i*2]=p[0];a[i*2+1]=p[1]});return a},near=(a,x,y)=>{let b=1e12;for(let i=2;i<a.length;i+=2){const u=a[i-2],w=a[i-1],dx=a[i]-u,dy=a[i+1]-w;let t=((x-u)*dx+(y-w)*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const e=x-u-dx*t,f=y-w-dy*t,d=e*e+f*f;if(d<b)b=d}return Math.sqrt(b)};
 const RD=pl.ridges.map(([l,a,w])=>{const X=l.map(p=>p[0]),Y=l.map(p=>p[1]),m=w*2.4+30;return[flat(l),a,w,Math.min(...X)-m,Math.max(...X)+m,Math.min(...Y)-m,Math.max(...Y)+m]}),rv=flat(pl.river),rf=flat(riv);
 const g=C.grid(L,(x,y)=>{const wx=x+40*C.fbm(n2,x/150,y/150,2),wy=y+40*C.fbm(n2,x/150+9,y/150+4,2);let h=0,m=0;
  for(const[l,a,w,x0,x1,y0,y1]of RD){if(x<x0||x>x1||y<y0||y>y1)continue;const d=near(l,wx,wy)/w;if(d>2.4)continue;if(!m)m=.86+.34*C.fbm(n,x/110+3,y/110,2);const e=a*Math.exp(-(d**1.3)*1.25);h=Math.max(h,e*m)+Math.min(h,e)*.18}
  const r=near(rv,x,y);let z=940+1.05*Math.min(r,600)+h+C.fbm(n,x/170,y/170,4)*(260+h*.10);
  if(r<170){const d=near(rf,x,y),w=wl(x);z=d<6.4?w-10:Math.max(ml(w,z,ease(d/130)),w+d*.2)}return z},{c:8,M:56});
 const{v,nx,ny,x0,y0,c}=g,N=nx*ny,fix=new Uint8Array(N),X=o=>x0+o%nx*c,Y=o=>y0+Math.floor(o/nx)*c,bx=[0,1].flatMap(i=>[Math.min,Math.max].map(m=>m(...lake.map(p=>p[i]))));
 for(let o=0;o<N;o++){const i=o%nx,j=(o-i)/nx,a=X(o),b=Y(o);if(!i||!j||i==nx-1||j==ny-1||v[o]<wl(a)-5)fix[o]=1;if(a>bx[0]&&a<bx[1]&&b>bx[2]&&b<bx[3]&&C.inPoly(lake,a,b)){v[o]=905;fix[o]=1}}
 // running water: from each point it goes to the lowest neighbour (rc), and the more land drains through a point (A) the deeper it cuts. J makes it wander a little.
 const rc=new Int32Array(N),A=new Float32Array(N),ord=new Int32Array(N),K=new Uint16Array(N),B=new Int32Array(65537),D=[-1,1,-nx,nx,-nx-1,-nx+1,nx-1,nx+1],J=new Float32Array(1021),rn=SCN.kit.rnd(77);J.forEach((_,i)=>J[i]=.7+.6*rn());
 const flow=()=>{B.fill(0);for(let o=0;o<N;o++){K[o]=65535-Math.max(0,Math.min(65535,v[o]*5));B[K[o]+1]++}for(let i=0;i<65536;i++)B[i+1]+=B[i];for(let o=0;o<N;o++)ord[B[K[o]]++]=o;A.fill(1);
  for(let z=0;z<N;z++){const o=ord[z];rc[o]=-1;if(fix[o])continue;let b=0;for(let e=0;e<8;e++){const r=o+D[e],q=(v[o]-v[r])*(e<4?1:.7071)*J[(o*8+e)%1021];if(q>b){b=q;rc[o]=r}}if(rc[o]>=0)A[rc[o]]+=A[o]}};
 for(let it=0;it<8;it++){flow();for(let z=N-1;z>=0;z--){const o=ord[z],r=rc[o];if(r<0)continue;const f=.05*Math.sqrt(A[o]);v[o]=(v[o]+f*v[r])/(1+f)}
  if(it%2){const t=v.slice();for(let o=nx;o<N-nx;o++)if(!fix[o])v[o]=t[o]*.68+.08*(t[o-1]+t[o+1]+t[o-nx]+t[o+nx])}}
 flow();
 // streams, and the summits from the highest down
 const seen=new Uint8Array(N),streams=[],tops=[],wob=e=>[X(e)+7*n2(X(e)/26,Y(e)/26),Y(e)+7*n2(Y(e)/26+7,X(e)/26)];for(const o of ord){if(A[o]<100||seen[o]||rc[o]<0||v[o]<905)continue;const l=[];let e=o;while(e>=0&&!seen[e]){seen[e]=1;l.push(wob(e));if(fix[e])break;e=rc[e]}if(e<0)continue;l.push(wob(e));if(l.length>8)streams.push(l.filter((_,i)=>i%2==0||i==l.length-1))}
 for(const o of ord){if(v[o]<1500||tops.length>40)break;if(fix[o]||D.some(d=>v[o+d]>v[o])||tops.some(t=>Math.hypot(t[0]-X(o),t[1]-Y(o))<64))continue;tops.push([X(o),Y(o),Math.round(v[o])])}
 return{g,riv,lake,streams,tops}}

/* ---- the chart ---- */
SCN.reg('chart-sectional',{build(k,s,L){
 const{W,H}=L,p=C.page(s,L);const tab=!L.wide&&W*L.u>760,big=tab&&W*L.u>=1000; // tablets held upright, and the large ones, whose page has two columns
 // panels hide what is behind them, so only the edges of the words count: on wide screens the strip beside the first heading is free, on tablets the row between a heading and its link
 if(L.wide){const u=26/L.u,b=p.words.pop(),x=p.words[3][2],h=p.words[0];h[0]=p.words[1][0];h[2]=p.words[2][2];p.words.push([b[0]+u,b[1],x,H],[x,b[1]+54/L.u,b[2]-u,H])}else if(tab){const b=p.words.pop(),q=1/L.u,y=b[1]+50*q;p.words.push([0,b[1],195*q,y],[W-120*q,b[1],W,y],[0,y+10*q,W,p.Y(796)],[0,p.Y(806),195*q,p.Y(866)],...big?[[W*.54,b[1],W,p.Y(1062)],[0,p.Y(884),W*.52,H],[0,p.Y(1236),W,H]]:[[0,p.Y(884),W,H]])}
 const pl=plan(L,p,s),R=C.room(p.words),R0=C.room(p.words),dark=s.dark,w=s.w,night=s.p=='night',dawn=s.p=='dawn',f=k.f,{A,B,rose,z}=pl,cv=(l,z)=>k.curve(l,z),{g,riv,lake,streams,tops}=land(L,pl);
 // the colours of this hour and this sky
 const Q={...(dark?DARK:LIGHT)},[gc,ga]=(dark?GREYD:GREY)[w],tone=c=>{c=mix(c,gc,ga);if(night)c=dark?mix(c,'#060c18',.28):mix(c,'#7c90c0',.28);if(dawn)c=dark?mix(c,'#4a2f3c',.24):mix(c,s.rise?'#ffbfae':'#ffb06a',.2);if(dark&&s.p=='day')c=mix(c,'#3d7470',.13);return c};
 Q.c=Q.c.map((c,i)=>{if(w=='snow'){const h=i?LV[i-1]:700,line=ml(3000,1100,s.amt);c=mix(c,Q.snow,Math.min(1,(dark?.5:.88)*ease((h-line+900)/1800)+(dark?.04:.12)))}return tone(c)});Q.wat=tone(Q.wat);
 const lit=c=>dark?c:night?mix(c,'#8493b4',.16):c;Q.town=lit(tone(Q.town));Q.rf=lit(Q.rf);Q.cut=lit(Q.cut);Q.cloud=dark?Q.cloud:night?mix(Q.cloud,'#7f8cab',.42):dawn?mix(Q.cloud,s.rise?'#ffd3c4':'#ffd0a0',.4):Q.cloud;
 let sv='',nm=''; // still line work, and the lettering over it
 const o0={ink:Q.i,face:'cond',halo:Q.rim,hw:4*z},put=(x,y,t,w,h,o={})=>{const S=(o.size||16)*z;R.take(x+(o.a=='start'?w/2:o.a=='end'?-w/2:0)*z,y-S*.35,w*z,h*z);nm+=T(x,y,t,{...o0,...o,size:f(S),gap:(o.gap||0)*z})};
 const path=(d,st,w,o='')=>`<path d="${d}" fill="none" stroke="${st}" stroke-width="${f(w*z)}" ${o}/>`,disc=(x,y,r,a)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`;
 const every=(l,st,fn)=>{let d='';C.even(l,st*z,false).forEach((q,i,a)=>{const n=a[Math.min(a.length-1,i+1)],m=a[Math.max(0,i-1)],r=Math.atan2(n[1]-m[1],n[0]-m[0]),c=Math.cos(r)*z,e=Math.sin(r)*z;d+=fn((m,n)=>xy([q[0]+c*m-e*n,q[1]+e*m+c*n]),i,a.length)});return d};
 R.take(rose[0],rose[1],rose[2]*2+8,rose[2]*2+8);R.take(A[0],A[1],76*z,76*z);R.take(B[0],B[1],56*z,56*z);R.take(...pl.plot,130*z,130*z);R.take(...pl.town,110*z,76*z);R.take(B[0],B[1]+50*z,150*z,44*z);pl.mef.forEach(([x,y])=>R.take(x-10*z,y-18*z,84*z,48*z));if(!L.wide&&!tab)R.boxes.push([0,p.Y(1390),372,H],[582,p.Y(1390),W,H],[0,p.Y(1486),W,H]); // on phones the next heading stands there

 /* the grid of the sheet with its minute ticks, and airways */
 {const[gx,gy]=pl.grid,t=.012,st=14.6*z;let d=`M${f(gx-gy*t)} -10L${f(gx+(H-gy)*t)} ${H+10}M-10 ${f(gy+gx*t)}L${W+10} ${f(gy-(W-gx)*t)}`;for(let i=-150;i<150;i++){const q=(i%10==0?13:i%5==0?9:5.5)*z,e=i*st,y=gy+e,u=gx+e;if(i&&y>-20&&y<H+20)d+=`M${f(gx+e*t-q)} ${f(y)}h${f(q*2)}`;if(i&&u>-20&&u<W+20)d+=`M${f(u)} ${f(gy-e*t-q)}v${f(q*2)}`}sv+=path(d,Q.grid,1.1,'opacity=".5"')}
 sv+=path(pl.air.map(l=>k.line(l)).join(''),Q.way,9,'opacity=".42"');
 /* roads, railroad, power line */
 const hwy=C.bend(pl.hwy),rail=C.bend(pl.rail);
 sv+=path(pl.roads.map(l=>cv(C.bend(l))).join(''),Q.road,1.5,'opacity=".85"')+path(cv(rail)+every(rail,15,P=>`M${P(0,4)}L${P(0,-4)}`),Q.i,1.3)+path(cv(hwy),Q.road,5.6)+path(cv(hwy),Q.rf,3);
 sv+=path(k.line(pl.pow)+every(pl.pow,46,(P,i,n)=>i&&i<n-1?`M${P(-2,6)}L${P(-2,-6)}M${P(2,6)}L${P(2,-6)}`:''),Q.i,1.1,'opacity=".8"');
 /* the town and its streets, the dam */
 {const[x,y]=pl.town,b=C.blob(4,x,y,46*z,30*z,{n:13,wob:.34,turn:-12});sv+=`<path d="${cv(b,1)}" fill="${Q.town}" stroke="${Q.tl}" stroke-width="${1.2*z}"/>`;let d='';for(let i=-3;i<=3;i++)for(const[a,c,e,h]of[[-44,i*9,44,i*9],[i*12,-32,i*12,32]]){const n=[];for(let j=0;j<=20;j++){const u=ml(a,e,j/20)*z,v=ml(c,h,j/20)*z,q=[x+u*.98+v*.2,y-u*.2+v*.98];if(C.inPoly(b,...q))n.push(q)}if(n.length>1)d+=k.line([n[0],n[n.length-1]])}sv+=path(d,Q.tl,.8,'opacity=".7"')}
 sv+=path(`M${f(pl.dam[0]-3*z)} ${f(pl.dam[1]-15*z)}l${6*z} ${28*z}`,Q.i,4.5);

 sv+=path(cv(lake,1),Q.sho,1.6,'opacity=".7"'); // the lake's shore once more, so it shows through rain and cloud

 /* rings, compass rose, airports */
 const defs=C.quiet('ssq',p.words,L,.22,28)+(L.wide?C.quiet('ssd',p.words.slice(1),L,.5,54):'')+k.rg('ssm',[[0,Q.m,0],[.78,Q.m,0],[.99,Q.m,.36],[1,Q.m,.36]]);
 sv+=disc(...B,pl.rB,'fill="url(#ssm)"')+disc(...A,pl.rA,`fill="none" stroke="${Q.b}" stroke-width="${2.6*z}" stroke-dasharray="${11*z} ${7*z}"`);
 {const[x,y,r]=rose,t=8,a=(t-90)*RAD,u=Math.cos(a),v=Math.sin(a),P=(m,n)=>xy([x+u*m*z-v*n*z,y+v*m*z+u*n*z]),q=r/z;sv+=disc(x,y,r,`fill="none" stroke="${Q.b}" stroke-width="${2*z}"`)+path(C.ticks(x,y,r,{every:5,len:[-8*z,-14*z,-20*z],turn:t})+`M${P(q-60,0)}L${P(q-22,0)}M${P(q-32,-6)}L${P(q-20,0)}L${P(q-32,6)}`,Q.b,1.9);
  nm+=C.figures(x,y,r-33*z,{short:1,turn:t,size:f(18*z),w:700,ink:Q.b,halo:Q.rim,hw:3*z});const hx=[0,1,2,3,4,5].map(i=>[x+Math.cos(i*60*RAD)*15*z,y+Math.sin(i*60*RAD)*15*z]);sv+=`<path d="${k.poly(hx)}" fill="${Q.rim}" stroke="${Q.b}" stroke-width="${2.6*z}"/>`+disc(x,y,3.4*z,`fill="${Q.b}"`)}
 // an airport: a disc with its runways cut out, four ticks where there is fuel, a star for its turning light
 const field=([x,y],r,ink,ways)=>{const P=(a,q)=>xy([x+Math.cos(a*RAD)*q*z,y+Math.sin(a*RAD)*q*z]),d=[0,90,180,270].map(a=>`M${P(a,r*.9)}L${P(a,r+6)}`).join(''),st=Array.from({length:10},(_,i)=>{const t=(i*36-90)*RAD,q=(i%2?2.6:6.6)*z;return[x+(r*.86+7)*z+Math.cos(t)*q,y-(r*.86+7)*z+Math.sin(t)*q]});
  return path(d,Q.rim,10)+path(d,ink,6.5)+disc(x,y,r*z,`fill="${ink}" stroke="${Q.rim}" stroke-width="${1.5*z}"`)+path(ways.map(([a,q])=>`M${P(a-90,r*q)}L${P(a+90,r*q)}`).join(''),Q.cut,r*.2,'stroke-linecap="square"')+`<path d="${k.poly(st)}" fill="${ink}" stroke="${Q.rim}" stroke-width="${2*z}" paint-order="stroke"/>`};
 sv+=field(A,22,Q.b,[[72,.62],[20,.5]])+field(B,16,Q.m,[[118,.62]]);
 const ab=Q.b,X=v=>v*z;if(L.wide){const x=A[0]+X(146),y=A[1]-X(10);put(x,y,'SORRELVALE (QSV)',190,20,{size:16,w:700,ink:ab});put(x+X(8),y+X(18),'CT – 118.4 ★ ATIS 124.9',180,18,{size:14,ink:ab})}
 else if(!tab||big){put(A[0],A[1]+X(52),'SORRELVALE (QSV)',190,20,{size:17,w:700,ink:ab});put(A[0],A[1]+X(71),'CT – 118.4 ★ ATIS 124.9',180,18,{size:15,ink:ab});put(A[0],A[1]+X(89),'1214 L 72 122.95',150,18,{size:15,ink:ab})}
 if(L.wide)[['PINEFELL',14.5,700],['(QPF) 4186',12.5,600],['L 48 122.8',12.5,600]].forEach(([t,h,w],i)=>put(B[0],B[1]+X(39+i*15.5),t,92,15,{size:h,w,ink:Q.m}));else if(!tab||big){put(B[0],B[1]+X(41),'PINEFELL (QPF)',152,20,{size:15.5,w:700,ink:Q.m});put(B[0],B[1]+X(58),'4186 L 48 122.8',130,18,{size:14.5,ink:Q.m})}

 /* the course */
 const crs=Math.round(Math.atan2(B[0]-A[0],A[1]-B[1])/RAD+360)%360;sv+=path(k.line([A,B]),Q.m,3.4,'opacity=".9" stroke-linecap="round"');

 /* the names */
 if(L.wide)put(pl.town[0],pl.town[1]-X(40),'OATMOOR',90,20,{size:15,w:700,gap:1});else if(tab)put(pl.town[0]+X(54),pl.town[1]+X(16),'OATMOOR',100,20,{size:15,w:700,gap:1,a:'start'});else put(388,pl.town[1]-28,'OATMOOR',100,20,{size:17,w:700,gap:1.2,a:'start'});
 {const l=pl.lake,x=l.reduce((a,p)=>a+p[0],0)/l.length,y=l.reduce((a,p)=>a+p[1],0)/l.length;nm+=C.along(C.bend([[x-80*z,y+22*z],[x-20*z,y+8*z],[x+70*z,y-22*z]]),'Lake Marren',{italic:1,size:f(16*z),ink:Q.sho,gap:.4,face:'sans',halo:Q.wat,hw:3*z})}
 /* summits and the big figures of highest ground */
 let dots='';tops.filter(([x,y])=>x>12&&x<W-12&&y>8&&y<H).slice(0,18).forEach(([x,y,h],i)=>{const w=(i?50:70)*z,q=[[x+w/2+8*z,y],[x-w/2-8*z,y],[x,y-17*z],[x,y+17*z]].find(q=>q[0]>w/2+4&&q[0]<W-w/2-4&&R.ok(x,y,8,8,14)&&R.ok(q[0],q[1],w,20*z,6)&&R0.ok(q[0],q[1],w,20*z,18));if(!q)return;R.take(x,y,10*z,10*z);const r=(i?2.4:3.6)*z;dots+=`M${f(x-r)} ${f(y)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;put(q[0],q[1]+(i?5:7)*z,h,w/z,20,{size:i?15:21,w:i?600:800})});
 nm+=`<path d="${dots}" fill="${Q.i}"/>`;
 pl.mef.forEach(([x,y],i)=>{const n=Math.ceil(((i?i==1?2550:3400:tops[0][2])+200)/100),o={...o0,w:700,ink:Q.b};nm+=T(x,y,Math.floor(n/10),{...o,size:f(44*z),a:'end',hw:5*z})+T(x+2*z,y-14*z,n%10,{...o,size:f(26*z),a:'start'})});

 /* the beacon's box, airway numbers, a military area, towers, small towns */
 {const[x,y]=[rose[0],rose[1]+43*z];nm+=`<rect x="${f(x-57*z)}" y="${f(y-18*z)}" width="${f(114*z)}" height="${f(37*z)}" rx="${f(3*z)}" fill="${Q.rim}" stroke="${Q.b}" stroke-width="${f(1.7*z)}"/>`+T(x,y-2*z,'TALLOW',{...o0,halo:0,size:f(15*z),w:700,ink:Q.b,gap:f(z)})+T(x,y+13*z,'113.2 Ch 79 QTL',{...o0,halo:0,size:f(12*z),ink:Q.b})}
 {const n=Math.hypot(B[0]-A[0],B[1]-A[1]),t=Math.atan2(B[1]-A[1],B[0]-A[0]),c=Math.cos(t),e=Math.sin(t),P=(d,h)=>xy([A[0]+c*d+e*h,A[1]+e*d-c*h]);let d='';for(let i=1;i<9;i++)d+=`M${P(n*i/9,6*z)}L${P(n*i/9,-6*z)}`;sv+=path(d,Q.m,2);const[x,y]=P(n*(L.wide?.63:tab?.36:.735),11*z).split(' ');R.take(+x,+y,76*z,54*z);nm+=T(+x,+y,`${String(crs).padStart(3,'0')}°  ${Math.round(n/z/9.2)} NM`,{...o0,ink:Q.m,size:f(15*z),w:700,turn:t/RAD})}
 pl.air.forEach((a,i)=>{const n=a.length,[u,v]=[a[n-2],a[n-1]],h=Math.hypot(v[0]-u[0],v[1]-u[1]),dx=(v[0]-u[0])/h,dy=(v[1]-u[1])/h,t=Math.atan2(dy,dx)/RAD,b=Math.round((t+442)%360)||360,up=t>90||t<-90?t+180:t>60?t-180:t,P=(d,e)=>[u[0]+dx*d+dy*e,u[1]+dy*d-dx*e];
  const c=P(rose[2]+34*z,17*z);if(R.ok(...c,40*z,20*z)){R.take(...c,40*z,20*z);nm+=T(...c,String(b).padStart(3,'0')+'°',{...o0,ink:Q.b,size:f(14*z),turn:up})}
  for(const d of[190,500,560,440,380,620]){const e=P(d*z,18*z);if(e[0]>30&&e[0]<W-30&&e[1]<H&&R.ok(...e,56*z,24*z,2)&&C.near([A,B],...e)>24*z){R.take(...e,56*z,24*z);nm+=T(...e,i?'V 988':'V 914',{...o0,ink:Q.b,size:f(15*z),w:700,turn:up});break}}});
 sv+=path(k.line(pl.moa)+every(pl.moa,9,P=>`M${P(0,0)}L${P(0,-9)}`),Q.m,1.5,'opacity=".75"')+path(k.line(pl.moa),Q.m,2.2,'opacity=".9"');
 {const q=R.fit(L.wide?[[pl.B[0]+4*z,pl.moa[1][1]+24*z]]:[[747,pl.moa[1][1]+22],[746,pl.moa[1][1]+44],[700,pl.moa[2][1]-14]],102*z,18*z);if(q)nm+=T(q[0],q[1]+5*z,'HERON 2 MOA',{...o0,ink:Q.m,size:f(13.5*z),w:700})}
 pl.obs.forEach(([x,y,h,a])=>{const q=[[x+34*z,y],[x-34*z,y]].find(q=>q[0]>24*z&&q[0]<W-24*z&&R.ok(q[0],q[1],44*z,34*z));if(!q||!R.ok(x,y,12*z,24*z))return;R.take(x,y,18*z,26*z);sv+=path(`M${f(x-6*z)} ${f(y+9*z)}L${f(x)} ${f(y-10*z)}L${f(x+6*z)} ${f(y+9*z)}`,Q.b,2.2)+disc(x,y+7*z,2.2*z,`fill="${Q.b}"`);put(q[0],q[1]-z,h,44,16,{size:14.5,w:700,ink:Q.b});put(q[0],q[1]+14*z,`(${a})`,44,16,{size:13,ink:Q.b})});
 pl.dots.forEach(([x,y,t])=>{const w=(t.length*8.4+4)*z,q=[[x,y+17*z],[x-w/2-10*z,y],[x+w/2+10*z,y],[x,y-15*z]].find((q,i)=>(i||R0.ok(q[0],q[1],w,17*z,20))&&q[0]>w/2+3&&q[0]<W-w/2-3&&R.ok(q[0],q[1],w,17*z,2));sv+=disc(x,y,4.6*z,`fill="${Q.town}" stroke="${Q.i}" stroke-width="${1.5*z}"`);if(q)put(q[0],q[1]+5*z,t,w/z,17,{size:14.5})});
 if(!L.wide&&!tab){nm+=T(A[0]-52,A[1]-48,'[37]',{...o0,ink:Q.b,size:15,w:700});const y=pl.obs[2][1]+44;sv+=`<rect x="505" y="${f(y-9)}" width="44" height="18" rx="9" fill="none" stroke="${Q.i}" stroke-width="2.4"/>`;put(527,y+26,'racetrack',70,16,{size:13.5})}

 /* contour figures break the lines they belong to */
 const ln=[],hv=[];for(let h=500;h<11000;h+=500){const l=C.trace(g,h);if(h%2500)ln.push(...l);else{const sp=C.spots(l,R,{w:42*z,h:18*z,gap:260,most:3,ok:(x,y)=>R0.ok(x,y,40*z,18*z,14)&&pl.air.every(a=>C.near(a,x,y)>26*z)&&Math.abs(Math.hypot(x-B[0],y-B[1])-pl.rB)>26*z});hv.push(C.strokes(l,L,{hole:(x,y)=>sp.some(q=>Math.hypot(x-q[0],y-q[1])<23*z)}));sp.forEach(q=>nm+=T(q[0],q[1],h,{size:f(13.5*z),turn:q[2],ink:Q.cl,w:600,face:'cond'}))}}

 /* the painted ground */
 // takes a drawing down to keep (0 to 1) behind the words, with a soft edge
 const calm=(c,keep,soft=28,n=6)=>{const q=c.getContext('2d');q.save();q.setTransform(c.width/W,0,0,c.height/H,0,0);q.globalCompositeOperation='destination-out';q.fillStyle=`rgba(0,0,0,${1-keep**(1/n)})`;for(let i=0;i<n;i++){const e=soft*(1-i/(n-1));q.beginPath();for(const[a,b,c,d]of p.words)q.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+8);q.fill()}q.restore();return c};
 const ground=C.paint(L,x=>{x.fillStyle=Q.c[0];x.fillRect(0,0,W,H);LV.forEach((h,i)=>{x.fillStyle=Q.c[i+1];x.fill(new Path2D(C.fill(C.trace(g,h))))});
  x.drawImage(calm(C.shade(g,L,{dir:C.light(s),lift:.02*(dawn?1.2:1),most:Q.most*(night?.8:1)*(/clear|partly/.test(w)?1:.7),glow:Q.glow*(night?.5:1)*(/clear|partly/.test(w)?1:.6),dark:dawn&&!dark?'#5a3a5c':Q.dk,lite:dawn?dark?'#d9a98a':'#ffe2ac':Q.lt,u:4}).lastChild,.5),0,0,W,H);
  // where a sentence runs over high ground the paper is lightened under it (on phones the words lie on low ground)
  if(L.wide||tab){x.fillStyle=Q.c[1];x.globalAlpha=.095;for(let i=0;i<8;i++){const e=70*z*(1-i/7);x.beginPath();for(const[a,b,c,d]of p.words.slice(1,4))x.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+10);x.fill()}x.globalAlpha=1}
  // away from the words the sheet dims at night and under a storm, and takes the sun's colour from its side near sunrise and sunset
  const dim=dark?night?.22:0:night?.27:w=='storm'?.16:w=='rain'?.06:0;if(dim||dawn){const c=k.canvas(W/4,H/4),q=c.getContext('2d');q.scale(c.width/W,c.height/H);if(dim){const r=q.createRadialGradient(W*.45,H*.52,H*.12,W*.45,H*.52,H*.75);r.addColorStop(0,`rgba(16,26,60,${dim*.55})`);r.addColorStop(1,`rgba(16,26,60,${dim*1.25})`);q.fillStyle=r}else{const a=s.rise?W:0,r=q.createRadialGradient(a,H*.18,0,a,H*.18,H*.7),c=dark?'255,150,90':s.rise?'255,150,120':'255,140,50',v=(dark?.26:.34)*(/clear|partly/.test(w)?1:.45);r.addColorStop(0,`rgba(${c},${v})`);r.addColorStop(1,`rgba(${c},0)`);q.fillStyle=r}q.fillRect(0,0,W,H);x.drawImage(calm(c,.42,120,14),0,0,W,H)}
  const c=k.canvas(x.canvas.width,x.canvas.height),q=c.getContext('2d');q.scale(c.width/W,c.height/H);q.strokeStyle=Q.cl;q.globalAlpha=.6;q.lineWidth=.9*z;q.stroke(new Path2D(C.strokes(ln,L)));q.lineWidth=1.8*z;hv.forEach(d=>q.stroke(new Path2D(d)));q.globalAlpha=1;q.strokeStyle=Q.riv;q.lineWidth=1.2*z;q.stroke(new Path2D(streams.map(l=>k.curve(l)).join('')));
  const rp=new Path2D(cv(riv)),lk=new Path2D(cv(lake,1));q.strokeStyle=Q.sho;q.lineWidth=5.4*z;q.stroke(rp);q.strokeStyle=Q.wat;q.lineWidth=2.6*z;q.stroke(rp);q.fillStyle=Q.wat;q.strokeStyle=Q.sho;q.lineWidth=2*z;q.fill(lk);q.stroke(lk);x.drawImage(calm(c,.3),0,0,W,H)});
 const gc0=ground.lastChild,cz=gc0.width/W,strip=k.canvas(gc0.width,140*cz);strip.getContext('2d').drawImage(gc0,0,0);

 /* ---- the weather ---- */
 const under=[],out=[],rn=k.rnd(31),wet=w=='rain'||w=='storm',away=C.softly(p.words.slice(L.wide||W*L.u>760?1:2),0,56);
 const vx=-Math.sin(s.dir*RAD),vy=Math.cos(s.dir*RAD),wd=lim(s.wind/40);let wx='',top=''; // where the wind blows to; under and out: the weather below and above the lettering; wx and top its still marks
 // several patches joined into one field of heights, ragged by noise and kept away from the words; a line through it is the edge of an area
 const area=(l,{seed=3,rag=.22,size=90,c=14,shy=1}={})=>{const n=C.noise(seed);return C.grid(L,(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=Math.exp(-e*.7)}if(v<.06)return-1;const a=C.fbm(n,x/size/z,y/size/z,3);return Math.min(v,1.25)+rag*a-(shy?(1-away(x+60*a,y-60*a))*1.3:0)},{c})};
 const loops=(g,v,min=120)=>C.trace(g,v,{st:14*z,min:min*z}),[lx,ly]=C.light(s),sun=(dawn?30:20)*z;
 const cloud=(d,fill,o)=>`<path d="${d}" transform="translate(${f(-lx*sun)} ${f(-ly*sun)})" fill="#1c2c44" fill-opacity="${dark?.4:.15}"/><path d="${d}" fill="${Q.cloud}" fill-opacity="${fill}" stroke="${Q.edge}" stroke-width="${f(1.9*z)}" stroke-opacity="${o}"/>`;
 // patches of cloud, each drifting a little way on the wind and fading, in turns
 if(w=='partly'){const n=s.cloud>55?5:s.cloud>32?4:3;pl.clouds.slice(0,n).forEach(([x,y,a,b],i)=>{const l=C.blob(20+i,x,y,a,b,{n:12,wob:.3}),e=C.boxed(l,44*z,cloud(C.scallop(l,10*z),dark?.34:.74,.8)),v=(34+70*wd)*z,t=44+i*5;under.push(C.drift(e,vx*v,vy*v,t,t*(i*.37+.1)))})}
 if(/cloudy|rain|snow|storm/.test(w)){const g=area(pl.deck,{seed:12,rag:.34,size:120,shy:!L.wide}),l=loops(g,.5,200).filter(q=>q.length>14),d=l.map(q=>C.scallop(q,13*z)).join(''),r=l.flat();if(r.length){const v=(14+16*wd)*z,b=cloud(d,dark?.24:w=='cloudy'?.56:.4,w=='cloudy'?.85:.5),e=C.boxed(r,40*z,L.wide?`<g mask="url(#ssd)">${b}</g>`:b);under.push(k.top(C.creep(e,vx*v,vy*v,46),1))}}
 // how much sky is covered, as pilots write it (the words printed over the weather only ever say what the forecast says)
 if(w=='cloudy'){const q=R.fit(L.wide?[[rose[0]+rose[2]+44*z,rose[1]+70*z]]:[[250,p.Y(702)],[90,p.Y(800)],[420,p.Y(700)]],76*z,20*z,2);if(q)top+=T(q[0],q[1]+6*z,s.cloud>87?'OVC':'BKN',{...o0,size:f(17*z),w:700})}
 // fog lies in the valleys: whiter the lower the land
 if(w=='fog'){const u=5,a=k.canvas((W+60)/u,(H+60)/u),q=a.getContext('2d'),im=q.createImageData(a.width,a.height),n=C.noise(8),c=[1,3,5].map(i=>parseInt(mix(Q.mist,dawn?'#ffd8c0':'#8fa0bc',dawn?.3:night&&!dark?.3:0).slice(i,i+2),16));for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){const x=i*u-30+u/2,y=j*u-30+u/2,h=g.at(x,y)+900*C.fbm(n,x/130/z,y/90/z,3),o=(j*a.width+i)*4;im.data[o]=c[0];im.data[o+1]=c[1];im.data[o+2]=c[2];im.data[o+3]=255*ease((3600-h)/2300)*(dark?.5:.74)*(dark?ml(.34,1,away(x,y)):1)}q.putImageData(im,0,0);
  out.push(k.top(C.creep(k.image(a,-30,-30,W+60,H+60),(12+vx*10)*z,vy*10*z,38),1));
  const l=loops(area(pl.mist,{seed:6,rag:.22,size:210}),.42,300);top+=path(l.map(q=>cv(q,1)).join(''),Q.fogi,2.4)+path(l.map(q=>every([...q,q[0]],12,P=>`M${P(0,0)}L${P(7,-13)}`)).join(''),Q.fogi,1.3,'opacity=".7"');
  top+=T(...pl.ifr,'IFR',{...o0,size:f(30*z),w:800,ink:Q.fogi,gap:f(3*z)});pl.signs.forEach(([x,y])=>top+=R0.ok(x,y,36*z,30*z)?C.sign('fog',x,y,13*z,Q.fogi,1,2.8*z):'')}
 // rain: one even wash, as with a brush, inside a dotted edge, with slanted marks that fall in turns. It has no steps from light to heavy, so it can't pass for a radar picture; where it rains harder the marks stand closer.
 const falls=(g,lv,n,st,a,ink,wid,t)=>{const inn=(x,y)=>x>-10&&x<W+10&&y>-10&&y<H&&g.at(x,y)>lv&&away(x,y)>.6,len=st*z,sl=a*RAD;for(let i=0;i<2;i++){const pts=[],h=C.hatch([-20+i*n*z,0,W,H],(x,y)=>inn(x,y)&&(pts.push([x,y]),1),{a,gap:n*z,len,rest:len*1.1});if(!pts.length)return;const e=C.boxed(pts,len+30*z,`<path d="${h}" fill="none" stroke="${ink}" stroke-width="${f(wid*z)}" stroke-linecap="round"/>`),q=len*1.5;under.push(C.drift(e,-Math.sin(sl)*q,Math.cos(sl)*q,t,t*i/2))}};
 if(wet){const g=area(pl.rain,{seed:15,rag:.3,size:110,shy:!L.wide}),d=loops(g,.46).map(q=>cv(q,1)).join('');wx+=`<path d="${d}" fill="${Q.wet}" fill-opacity="${f(dark?.22:.20)}" stroke="${Q.drop}" stroke-opacity=".7" stroke-width="${f(1.8*z)}" stroke-dasharray="${f(2*z)} ${f(6*z)}" stroke-linecap="round"/>`;
  const slant=8-vx*wd*46;falls(g,.6,ml(36,24,s.amt),20,slant,Q.drop,2.2,w=='storm'?2.6:3.4);
  if(w=='rain')pl.signs.slice(0,3).forEach(([x,y])=>wx+=R0.ok(x,y,36*z,36*z)?C.sign('rain',x,y,15*z,Q.drop,s.amt):'')}
 // snow: the high ground is white (see Q.c), and stars come down over it
 if(w=='snow'){const g=area([...pl.rain,...pl.deck.slice(0,2)],{seed:9,rag:.3,size:120,shy:!L.wide}),l=loops(g,.46);wx+=`<path d="${l.map(q=>cv(q,1)).join('')}" fill="${Q.snow}" fill-opacity="${dark?.13:.34}" stroke="${Q.flake}" stroke-opacity=".6" stroke-width="${f(1.8*z)}" stroke-dasharray="${f(9*z)} ${f(6*z)}"/>`;
  const st=ml(84,56,s.amt)*z;for(let i=0;i<3;i++){let d='';const P=[];for(let y=-20;y<H;y+=st)for(let x=-20;x<W+20;x+=st*1.7){const a=x+rn()*st*1.4,b=y+rn()*st*.8,q=(4+rn()**2*7)*z,t=rn()*60,o=g.at(a,b)>.52&&away(a,b)>.6;if(!o)continue;P.push([a,b]);for(const e of[t,t+60,t+120])d+=`M${xy([a-Math.cos(e*RAD)*q,b-Math.sin(e*RAD)*q])}L${xy([a+Math.cos(e*RAD)*q,b+Math.sin(e*RAD)*q])}`}
   if(P.length)under.push(C.drift(C.boxed(P,50*z,`<path d="${d}" fill="none" stroke="${Q.flake}" stroke-width="${f(2.2*z)}" stroke-linecap="round"/>`),(vx*(12+80*wd)+10)*z,(34+vy*30*wd)*z,9,i*3))}}
 // thunderstorms: thunderclouds drawn by hand in the chart's own ink, the largest in front, in a hatched and dashed area with a label that says what it is
 if(w=='storm'){const o={...o0,w:700,halo:0},side=vx<-.25?-1:1,ht=C.hatch([0,Math.min(...pl.box.map(q=>q[1])),W+40*z,Math.max(...pl.box.map(q=>q[1]))],(x,y)=>C.inPoly(pl.box,x,y),{a:42,gap:13*z,len:30*z,rest:0}),tone=Q.cb.map((c,i)=>night?mix(c,dark?'#0e1a2c':'#56658c',dark?.22:.40-.05*i):dawn?mix(c,s.rise?'#ffc3b0':'#ffc48e',.42-.09*i):c);
  top+=`<path d="${k.poly(pl.box)}" fill="${Q.i}" fill-opacity=".05"/>`+path(ht,Q.i,.9,'opacity=".28"')+path(k.poly(pl.box),Q.rim,6)+path(k.poly(pl.box),Q.i,2.6,`stroke-dasharray="${f(14*z)} ${f(8*z)}"`);
  const T3=pl.cells.map(([x,y,a],i)=>{const v=a*2.25,h=v*.80;return{y:y+h*.42,...C.thunder('st'+i,x,y+h*.42,v,h,{side,tone,ink:dark?'#0a141c':'#2f3d50',drop:Q.drop,edge:dark?'#6f8fd0':'#33415c',core:dark?'#fdfbff':'#fffef6',lw:(i?1.5:2.1)*z,seed:5+i*4,fork:i==1?-.12:.12})}}).sort((a,b)=>a.y-b.y);
  T3.forEach(q=>top+=q.body+q.bolt());
  {const[x,y]=pl.sig,a=52*z;top+=`<rect x="${f(x-a)}" y="${f(y-18*z)}" width="${f(a*2)}" height="${f(42*z)}" rx="${f(3*z)}" fill="${dark?Q.c[0]:'#fbf8ea'}" stroke="${Q.i}" stroke-width="${f(1.6*z)}"/>`}
  top+=T(...pl.sig,'TS AREA',{...o,size:f((L.wide?14:17)*z),w:800})+T(pl.sig[0],pl.sig[1]+17*z,'EXAMPLE',{...o,size:f((L.wide?12.5:14.5)*z),gap:f(z)});
  // the cloud lights up from inside, together with its bolt
  if(!s.calm)T3.slice(-2).forEach((q,i)=>{const[x,y,r]=q.spot,g='ssl'+i,e=r*1.1;out.push(...C.beacon(C.boxed([[x,y]],r*2.2,disc(x,y,e,`fill="url(#${g})"`)+q.bolt(),{defs:k.rg(g,[[0,'#fffdf2',.9],[.45,'#eef0ff',.4],[1,'#dfe6ff',0]])}),9,i?[[0,.4],[.8,1.5]]:[[4.6,5.3]]))})}
 // a strong wind: long streaks that run with it, and the sign for turbulence with the real gust
 if(s.wind>=25||s.gust>=38){const n=C.noise(4),A=Math.atan2(vy,vx);for(let i=0;i<2;i++){let d='',P=[];pl.wind.forEach(([x,y,a,b],j)=>{for(let m=0;m<(L.wide?3:4);m++){const u=x+(rn()*2-1)*a*.8,v=y+(rn()*2-1)*b*.8,e=(90+rn()*90)*z,l=[];for(let q=0;q<=8;q++){const t=(q/8-.5)*e,h=16*z*n(j+m*3.1+t/90/z,i+.5);l.push([u+vx*t-vy*h,v+vy*t+vx*h])}if(l.some(([x,y])=>away(x,y)<.6))continue;P.push(...l);const[X,Y]=l[8];d+=cv(l)+`M${xy([X-(vx*9-vy*6)*z,Y-(vy*9+vx*6)*z])}L${xy([X,Y])}L${xy([X-(vx*9+vy*6)*z,Y-(vy*9-vx*6)*z])}`}});if(P.length)under.push(C.drift(C.boxed(P,20*z,path(d,Q.streak,5.5,'stroke-linecap="round" stroke-linejoin="round" opacity=".7"')+path(d,Q.i,1.9,'stroke-linecap="round" stroke-linejoin="round" opacity=".6"')),vx*150*z,vy*150*z,3.6,i*1.8))}
  const q=R.fit(pl.turb,50*z,56*z);if(q){const[x,y]=[q[0],q[1]-8*z];top+=`<path d="M${f(x-22*z)} ${f(y+8*z)}h${f(12*z)}l${f(10*z)} ${f(-20*z)}l${f(10*z)} ${f(20*z)}h${f(12*z)}" fill="none" stroke="${Q.rim}" stroke-width="${f(8*z)}"/>`+path(`M${f(x-22*z)} ${f(y+8*z)}h${f(12*z)}l${f(10*z)} ${f(-20*z)}l${f(10*z)} ${f(20*z)}h${f(12*z)}`,Q.i,3.2)+T(x,y+26*z,`G ${Math.round(s.gust*C.KT)} KT`,{...o0,size:f(14*z),w:700})}}
 // the station plots with the real weather. Temperature (top left), dew point (bottom left), pressure (top right) and the sign (left) each have a second place, for when the wind barb would run through the first.
 const sp={ink:Q.i,paper:dark?'#12262b':'#fff'},wb=s.wind*C.KT>=2.5?(s.dir%360+360)%360:180,on=(a,b)=>wb>a&&wb<b,U=(window.SCSET||{}).temp=='C'?v=>Math.round((v-32)*5/9):Math.round,[px,py]=pl.plot,fig=(t,x,y,a,c)=>T(px+x*z,py+y*z,t,{...o0,face:'sans',size:f(20*z),w:700,hw:5*z,a,ink:c||Q.i}),pb=on(195,300)?[-52,-34]:pl.plotB||[52,-34];
 const plots=C.station(px,py,{...s,w:w=='fog'?'fog':''},{...sp,r:12*z,len:54*z,lw:2.6*z})+(wet||w=='snow'?C.sign(w,px+(on(250,290)?30:-30)*z,py,9*z,Q.i,s.amt):'')+(on(258,348)?fig(U(s.temp),-1,-19,'middle',Q.hot):fig(U(s.temp),-18,-15,'end',Q.hot))+(on(200,258)?fig(U(s.dew),2,33,'middle'):fig(U(s.dew),-18,27,'end'))+fig(String(Math.round(s.pres*10)%1000).padStart(3,'0'),on(258,348)?22:18,on(12,78)?27:-15,'start')
  +C.station(B[0]+pb[0]*z,B[1]+pb[1]*z,{...s,w:on(195,300)&&w!='fog'?'':w},{...sp,r:8*z,len:38*z,lw:2.2*z});out.push(k.full(L,L.wide?top+plots:`<g mask="url(#ssq)">${top}${plots}</g>`));
 /* the wind sock at the main field: it stands out straight at 17 mph */
 {const[x,y]=[A[0]-46*z,A[1]+2*z],q=lim(s.wind/17,.22,1),n=5,l=40*z*q;let d='';for(let i=0;i<n;i++){const a=i/n*l,b=(i+1)/n*l,u=(6.5-3.6*i/n)*z,v=(6.5-3.6*(i+1)/n)*z;d+=`<path d="M${f(a)} ${f(-u)}L${f(b)} ${f(-v)}V${f(v)}L${f(a)} ${f(u)}Z" fill="${i%2?dark?'#f4efe2':'#fff':'#f0701e'}"/>`}
  const e=k.part(x-50*z,y-50*z,100*z,100*z,`<g transform="translate(${f(50*z)} ${f(50*z)}) rotate(${f(Math.atan2(vy,vx)/RAD)})"><path d="M0 ${f(-6.5*z)}L${f(l)} ${f(-2.9*z)}V${f(2.9*z)}L0 ${f(6.5*z)}Z" stroke="${Q.i}" stroke-width="${f(2.2*z)}" stroke-linejoin="round"/>${d}<circle r="${f(3*z)}" fill="${Q.i}"/></g>`);out.push(s.wind<3?e:k.anim(e,'sway',{t:ml(4,1.5,wd),a:ml(5,3,wd)}))}
 /* night: the town's lights and the turning light of the main field, white one way and green the other */
 if(night){const[x,y]=pl.town,q=k.rnd(8);let d='';for(let i=0;i<34;i++){const a=q()*6.28,r=Math.sqrt(q());d+=`M${xy([x+Math.cos(a)*r*42*z,y+Math.sin(a)*r*25*z])}h.1`}out.push(C.boxed([[x,y]],80*z,disc(x,y,80*z,'fill="url(#sst)"')+path(d,'#7a4a00',6,'stroke-linecap="round" opacity=".35"')+path(d,'#fff6d0',3.2,'stroke-linecap="round"'),{defs:k.rg('sst',[[0,'#ffd36a',dark?.75:.7],[.45,'#ffb84a',dark?.32:.3],[1,'#ff9f3a',0]])}));
  const r=112*z,b=(a,c)=>`<path d="M${f(r)} ${f(r)}L${xy([r+Math.cos((a-11)*RAD)*r,r+Math.sin((a-11)*RAD)*r])}A${f(r)} ${f(r)} 0 0 1 ${xy([r+Math.cos((a+11)*RAD)*r,r+Math.sin((a+11)*RAD)*r])}Z" fill="url(#ss${c})"/>`,G=(i,c)=>k.rg('ss'+i,[[0,c,.95],[.4,c,.5],[1,c,0]],`gradientUnits="userSpaceOnUse" cx="${f(r)}" cy="${f(r)}" r="${f(r)}"`);
  out.push(k.anim(k.part(A[0]-r,A[1]-r,r*2,r*2,b(-150,'w')+b(30,'g'),{defs:G('w',dark?'#ffffff':'#fffef2')+G('g',dark?'#46ff9a':'#1fe07a')}),'spin',{t:12}))}
 /* the aircraft, seen from above, on its way along the course: turned a little into the wind, and slower against it */
 {const tas=120,a=(crs-s.dir)*RAD,drift=Math.asin(lim(s.wind*Math.sin(a)/tas,-.5,.5)),gs=lim(tas*Math.cos(drift)-s.wind*Math.cos(a),50,190),w=56*z,o=`stroke="${dark?'#0b1720':'#1f2937'}" stroke-width="1.5" stroke-linejoin="round"`,
  body=`<path d="M31 4C34 4 35.600 9 35.600 18L34.400 44L33 55H29L27.600 44L26.400 18C26.400 9 28 4 31 4Z" fill="#fff" ${o}/><path d="M3 21Q3 18.600 5.500 18.400L26 17H36L56.500 18.400Q59 18.600 59 21L58 25.500L36 28H26L4 25.500Z" fill="#fff" ${o}/><path d="M20 49L29 47.500H33L42 49L41.500 54L33 54.500H29L20.500 54Z" fill="#fff" ${o}/><path d="M3 21Q3 18.600 5.500 18.400L13 17.900V26.500L4 25.500ZM59 21Q59 18.600 56.500 18.400L49 17.900V26.500L58 25.500ZM29.600 47H32.400V56H29.600Z" fill="${dark?'#e65aab':'#c2187f'}"/><path d="M27.800 15.500Q31 13 34.200 15.500L33.800 18.600H28.200Z" fill="#33506b"/><path d="M22 4.500H40" stroke="#1f2937" stroke-width="1.600" opacity=".55"/>`+(night?'<circle cx="4" cy="21" r="3.200" fill="#ff4a4a"/><circle cx="58" cy="21" r="3.200" fill="#3fe07a"/><circle cx="31" cy="56" r="2.600" fill="#fffbe0"/>':'');
  out.push(...C.follow(k.part(0,0,w,w,body,{vb:'0 0 62 62',css:'transform-origin:50% 50%;'}),w,w,[A,B],{t:78*tas/gs,rest:L.wide?.43:tab?.64:.42,lean:-drift/RAD}))}
 return[ground,k.top(k.image(strip,0,0,W,strip.height/cz),1),...under,wx&&k.top(k.full(L,L.wide?`<g mask="url(#ssd)">${wx}</g>`:wx),1),k.top(k.full(L,`<g mask="url(#ssq)">${sv}${nm}</g>`,defs),1),...out]}});
})();
