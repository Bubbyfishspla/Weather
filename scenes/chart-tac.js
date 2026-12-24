// Terminal: the close-up flight chart of the airspace over a big city by the sea, always on light, warm paper.
// One town map is drawn by hand below. Every screen looks at it through its own window, with the main airport in an open place, so nothing on it moves when the weather changes.
// Round the airport lie the rings of its airspace, each with its ceiling over its floor. Every place, height and frequency is made up.
(()=>{
const{abs,cos,sin,max,min,hypot,floor,ceil,atan2,round,exp,sqrt,PI}=Math,K=SCN.kit,C=K.carto,{ml,lim,ease,xy}=C,TAU=PI*2,RAD=PI/180,mix=K.mix,f=K.f,cv=(l,z)=>K.curve(l,z),P=d=>new Path2D(d);

/* ---- colours ---- */
const Q0={paper:'#f5eedb',city:'#f8e189',st:'#a98c3c',park:'#cfe0a8',hill:['#dfeac6','#d6e2b4','#ece3b4','#ead09c'],cl:'#a8703a',wat:'#c5e4f4',lin:'#7dbce0',sho:'#1677b5',road:'#7c6a5c',rf:'#fff9ea',b:'#0f5ea8',m:'#b0127a',i:'#1b2232',rim:'rgba(250,245,230,.9)',fly:'#4aa9e2',bld:'#d9b25a',rain:'#3f78a8',drop:'#17456e',flake:'#35649c',cb:['#ffffff','#e2edf5','#b2c9de','#7595b8','#46648c'],warn:'#b3261e',fog:'#5b4a86'};

// what each sky does to the sheet: a grey, and how much of it
const GREY={clear:['#ffffff',0],partly:['#eef0ee',.06],cloudy:['#bcc6cb',.36],fog:['#e0e6e6',.34],rain:['#9db0ba',.36],snow:['#f3f6fa',.42],storm:['#8b98a4',.4]};

/* ---- the town, in units of its own ---- */
const A0=[455,885]; // the main airport
const loc=(a,b)=>[A0[0]+a*.985-b*.174,A0[1]+a*.174+b*.985]; // a along the long runways, b to the right of them
const NORTH=[[-620,800],[-450,800],[-330,782],[-220,790],[-120,764],[-40,742],[20,744],[70,728],[108,700],[152,684],[200,664],[240,640],[288,642],[330,654],[380,642],[420,612],[474,592],[528,574],[566,552],[606,540],[618,508],[590,476],[546,446],[524,398],[488,362],[476,312],[500,262],[522,206],[514,150],[486,90],[468,20],[478,-60],[462,-170]],
 SOUTH=[[-620,884],[-450,884],[-330,862],[-220,884],[-120,864],[-40,872],[20,884],[62,874],[110,852],[160,840],[206,852],[246,846],[276,862],[284,900],[292,944],[336,974],[440,986],[560,976],[616,956],[646,916],[656,850],[654,770],[662,700],[676,660],[690,630],[714,608],[756,604],[806,622],[880,650],[960,672],[1050,700],[1130,742],[1186,800],[1214,870],[1204,950],[1230,1040],[1250,1130],[1234,1230],[1262,1340],[1250,1460],[1280,1600],[1270,1760],[1290,2300]],
 CITY=[[[-420,-90],[396,-90],[378,20],[396,110],[366,200],[388,280],[362,360],[404,430],[470,470],[492,520],[440,580],[380,624],[280,640],[200,650],[120,684],[40,712],[-60,722],[-160,742],[-260,700],[-300,560],[-260,420],[-330,300],[-380,120]],
  [[700,622],[790,636],[900,676],[1040,716],[1130,770],[1176,880],[1154,1000],[1190,1100],[1120,1220],[1000,1260],[900,1340],[800,1310],[720,1400],[600,1380],[520,1300],[400,1330],[300,1270],[180,1300],[80,1240],[-40,1260],[-140,1180],[-240,1200],[-300,1080],[-260,980],[-160,900],[20,896],[160,850],[270,870],[290,960],[600,990],[650,900],[660,720]]],
 PLAT=[[-142,-70],[-96,-78],[118,-78],[150,-58],[156,10],[146,62],[118,84],[90,130],[-60,130],[-90,92],[-134,84],[-150,30]].map(p=>loc(...p)),
 PARKS=[[762,872,58,112,24],[214,330,120,56,-8],[96,1090,86,60,10],[1040,900,90,60,24],[-150,480,110,90,-8],[330,1180,60,60,10],[868,1180,130,56,10],[-80,1060,60,44,10],[1010,1130,54,54,10],[70,160,64,64,-8],[330,40,44,70,-8],[545,1140,70,40,10]],
 HILLS=[[440,-110,50,110,820],[424,30,30,50,420],[452,120,40,44,760],[436,190,34,34,560],[452,262,24,34,500],[430,318,26,30,380],[482,402,34,40,700],[546,478,40,20,420],[-420,380,150,200,900],[-430,1300,170,220,1300],[-260,1560,190,200,900],[60,1500,170,120,520],[420,1560,180,120,460],[240,2060,300,170,700]],
 WAYS=[[[398,-160],[404,-40],[392,90],[404,220],[420,330],[446,410],[500,452],[560,478],[602,512],[638,545],[676,581],[710,613],[724,680],[704,770],[694,860],[706,960],[672,1062],[646,1180],[664,1350],[640,1620],[640,2300]],
  [[-620,960],[-400,952],[-200,958],[0,934],[120,962],[250,1000],[380,1016],[520,1016],[640,1004],[704,958],[800,936],[950,930],[1096,962],[1180,1080],[1190,1240],[1200,1500],[1220,2300]],
  [[70,-160],[92,60],[96,200],[122,420],[150,560],[152,680],[157,766],[162,846],[168,960],[196,1120],[180,1300],[222,1500],[210,2300]],
  [[-620,560],[-400,600],[-200,622],[-20,640],[150,618],[270,604],[380,560],[440,480],[446,410]],
  [[722,680],[830,704],[930,756],[1010,860],[1004,990],[912,1084],[780,1116],[655,1100]],
  [[-250,-160],[-232,200],[-204,560],[-196,780],[-184,876],[-200,958],[-172,1200],[-200,1500],[-190,2300]]],
 RAIL=[[[-620,1030],[-300,1016],[-60,996],[90,1010],[230,1044],[400,1064],[560,1062],[660,1024],[684,930],[674,820],[680,700]],[[250,-160],[238,120],[214,320],[236,500],[224,646]]],
 JOIN=[[704,958],[168,958],[446,412],[722,680],[-200,958],[655,1099],[152,622],[1003,990]],
 ISLES=[[252,742,44,17,5,-14],[716,424,50,25,8,-22],[614,300,11,7,3,0],[636,322,6,5,4,0],[1330,760,30,18,6,20],[1356,1010,16,26,7,0],[770,520,9,6,9,0]];
// how aircraft come in on a wide screen, for each of the four ways to land
const LAND2={28:[[668,712],[694,780],[688,846],[650,876],[600,869],[520,855]],10:[[250,712],[226,756],[236,796],[290,812],[400,832]],19:[[560,704],[480,706],[425,730],[405,790],[384,900]],1:[[640,1062],[520,1068],[400,1062],[362,1030],[368,973],[384,890]]};
const GRID=(x,y)=>x>640&&y<1010+(x-640)*.2?24:y<760?-8:10; // the way the streets run, by quarter
let base; // made once: nothing in it depends on the screen or the weather
function town(){if(base)return base;const n=C.noise(17),n2=C.noise(41);
 const quiet=(x,y)=>min(ease((hypot(x-A0[0],y-A0[1])-170)/60),ease((hypot(x-656,y-780)-90)/60)); // made ground keeps its straight edges
 const rough=(l,a,z,k=()=>1)=>C.bend(l,7).map((p,i,A)=>{const u=A[max(0,i-1)],v=A[min(A.length-1,i+1)],m=hypot(v[0]-u[0],v[1]-u[1])||1,h=(C.fbm(n,p[0]/z,p[1]/z,4,.6)*a+n2(p[0]/11,p[1]/11)*a*.12)*k(...p);return[p[0]-(v[1]-u[1])/m*h,p[1]+(v[0]-u[0])/m*h]});
 const north=[[-620,-170],...rough(NORTH,20,46,quiet)],south=[...rough(SOUTH,18,46,quiet),[-620,2300]],isles=ISLES.map(([x,y,a,b,s,t])=>rough([...C.blob(s,x,y,a,b,{turn:t,wob:.34})],5,16)),box=(x,y,l,w,t)=>[[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]].map(([a,b])=>[x+a*cos(t*RAD)-b*sin(t*RAD),y+a*sin(t*RAD)+b*cos(t*RAD)]);
 const piers=[[640,700,46,9],[634,722,50,9],[630,744,54,10],[628,768,52,10],[632,794,44,9]].map(([x,y,l,w])=>box(x,y,l,w,14)).concat([box(646,872,20,30,8)]);
 const shapes=[north,south,...isles,PLAT,...piers].map(l=>P(K.poly(l))),city=CITY.map(l=>C.bend([...l,l[0]],16).slice(1).map(([x,y])=>[x+16*n(x/60,y/60)+9*(round(n2(x/34,y/34)*2)),y+16*n(x/60+9,y/60)+9*(round(n2(x/34+5,y/34)*2))])),parks=PARKS.map(q=>box(...q));
 // small maps that answer: is this point land, is it city
 const X0=-620,Y0=-170,c=5,w=408,h=496,ask=fn=>{const a=K.canvas(w,h),q=a.getContext('2d',{willReadFrequently:true});q.scale(1/c,1/c);q.translate(-X0,-Y0);fn(q);const d=q.getImageData(0,0,w,h).data;return(x,y)=>{const i=floor((x-X0)/c),j=floor((y-Y0)/c);return i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>127}};
 const isLand=ask(q=>shapes.forEach(s=>q.fill(s))),isCity=ask(q=>{q.save();q.clip(P(K.poly(north)+K.poly(south)));city.forEach(l=>q.fill(P(K.poly(l))));q.restore();q.globalCompositeOperation='destination-out';[...parks,PLAT].forEach(l=>q.fill(P(K.poly(l))))});
 // streets: lines in two directions for each quarter, some of them broken; every fifth is wider
 let st='',av='';const lamps=[],r=K.rnd(5);for(const t of[24,-8,10]){const a=cos(t*RAD),b=sin(t*RAD);for(const[ux,uy,sp]of[[a,b,15],[-b,a,21]])for(let i=-90;i<90;i++){const wide=i%5==0;let run=null,last,miss=0;for(let v=-1500;v<1500;v+=6){const o=i*sp,x=400+ux*v-uy*o,y=850+uy*v+ux*o,on=isCity(x,y)&&GRID(x,y)==t&&(wide||miss<=0);if(miss>0)miss-=6;else if(!wide&&on&&r()<.018)miss=30+r()*50;
   if(on){run=run||[x,y];last=[x,y];if(r()<(wide?.4:.11))lamps.push([x,y,wide?1:0])}if((!on||v>1490)&&run){const d=`M${xy(run)}L${xy(last)}`;if(hypot(run[0]-last[0],run[1]-last[1])>9)wide?av+=d:st+=d;run=null}}}}
 // the tall blocks of downtown, each [x, y, width, depth, height]
 const blocks=[],rb=K.rnd(12);for(let i=-5;i<8;i++)for(let j=-6;j<6;j++){const a=24*RAD,u=i*15+(rb()-.5)*3,v=j*21,x=762+u*cos(a)-v*sin(a),y=752+u*sin(a)+v*cos(a),d=hypot(u*.9,v*.7);if(rb()<.86-d/130&&isCity(x,y)&&WAYS.every(l=>C.near(l,x,y)>11))blocks.push([x,y,7+rb()*4,8+rb()*8,2+rb()*(1-d/110)*9])}
 return base={shapes,city:city.map(l=>P(K.poly(l))),parks:parks.map(l=>P(K.poly(l))),coast:P([north,south,...isles].map(l=>K.poly(l)).join('')),isLand,st:P(st),av:P(av),lamps,ways:WAYS.map(l=>C.bend(l,9)),rail:RAIL.map(l=>C.bend(l,9)),blocks}}

/* ---- the window each screen has on the town ---- */
// at the airport's place; Z the size of the town, z of its marks and lettering; map() turns a place in the town into one on the screen, back() the other way
function view(L,p,s){const{W,H,u}=L,tab=!L.wide&&W*u>760;let at,Z=1,q=1,z=1,rings;
 if(L.wide){z=1/u;const g=p.open.gap,gw=g[2]-g[0];Z=lim(gw/470,.6,.98);at=[(g[0]+g[2])/2-8*Z,p.Y(212)];rings=[126*Z,max(218*Z,gw/2+6),at[0]-p.open.left[2]*.42,(p.open.rim[0]+W)/2-at[0],W*.72]}
 else if(tab){z=1.02/u;Z=.74;at=[p.arc[0],p.Y(232)];rings=[126*Z,212*Z,330*Z,470*Z,640*Z]}
 else{at=[A0[0],p.Y(A0[1])];q=(p.Y(1046)-p.Y(624))/422;rings=[140,250,392,552,742]}
 return{at,Z,q,z,rings,tab,map:([x,y])=>[at[0]+(x-A0[0])*Z,at[1]+(y-A0[1])*Z*q],back:(x,y)=>[(x-at[0])/Z+A0[0],(y-at[1])/Z/q+A0[1]]}}

let kept={};
SCN.reg('chart-tac',{build(k,s,L){
 const{W,H}=L,p=C.page(s,L),V=view(L,p,s),Wd=L.wide||V.tab?p.words.slice(1):p.words,{at,Z,z,map,back,rings}=V,B=town(),w=s.w,night=s.p=='night',dawn=s.p=='dawn',Q={...Q0},wide=L.wide;
 const[gc,ga]=GREY[w],tone=(c,sea)=>{c=mix(c,gc,night?ga*.6:ga);if(night)c=mix(c,'#7f8fbe',.22);if(dawn&&!sea)c=mix(c,s.rise?'#ffc3ae':'#ffb26e',/clear|partly/.test(w)?.2:.12);return c},wh=w=='snow'?.45+.35*s.amt:0;
 for(const n of['paper','city','park','wat'])Q[n]=tone(mix(Q[n],'#ffffff',n=='wat'?0:wh*(n=='city'?.8:1)),n=='wat');Q.hill=Q.hill.map(c=>tone(mix(c,'#ffffff',wh)));Q.bld=tone(mix(Q.bld,'#ffffff',wh*.7));if(wh)Q.st='#8493a3';if(w=='rain'||w=='storm'){Q.st='#6f6238';Q.road='#4d4a50'}Q.rf=tone(Q.rf);if(night){Q.b='#0a438c';Q.rim='rgba(232,232,232,.85)'}
 const T=(x,y,t,o={})=>C.text(x,y,t,{ink:Q.i,face:'cond',halo:Q.rim,hw:4*z,w:600,...o,size:f((o.size||15)*z),gap:(o.gap||0)*z}),rd='stroke-linecap="round"',ln=(c,w)=>`stroke="${c}" stroke-width="${f(w*z)}"`,path=(d,c,w,o='')=>`<path d="${d}" fill="none" ${ln(c,w)} ${o}/>`,rect=(x,y,w,h,o)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${o}/>`,disc=(x,y,r,a)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`;
 const calm=(c,keep,soft=28,n=6)=>{const q=c.getContext('2d');q.save();q.setTransform(c.width/W,0,0,c.height/H,0,0);q.globalCompositeOperation='destination-out';q.fillStyle=`rgba(0,0,0,${1-keep**(1/n)})`;for(let i=0;i<n;i++){const e=soft*(1-i/(n-1));q.beginPath();for(const[a,b,c,d]of Wd)q.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+8);q.fill()}q.restore();return c};
 const key=[W,H].join();if(kept.key!=key){const n=C.noise(23);kept={key,g:C.grid(L,(x,y)=>{const[X,Y]=back(x,y);let h=0;for(const[a,b,c,d,e]of HILLS){const v=((X-a)/c)**2+((Y-b)/d)**2;if(v<7)h=max(h,e*exp(-v*.8))+min(h,e*exp(-v*.8))*.4}return h*(1+.5*C.fbm(n,X/52,Y/52,4,.55))+70*C.fbm(n,X/90+3,Y/90,3)},{c:7})};let a='',b='';for(let h=100;h<1500;h+=100){const d=C.strokes(C.trace(kept.g,h),L);h%500?a+=d:b+=d}kept.fine=P(a);kept.bold=P(b);kept.hill=[130,280,520,860].map(h=>P(C.fill(C.trace(kept.g,h))))}
 const g=kept.g,lw=v=>v*z/Z,inTown=q=>{q.translate(...at);q.scale(Z,Z*V.q);q.translate(-A0[0],-A0[1])};
 const pol=(b,r)=>[at[0]+sin(b*RAD)*r,at[1]-cos(b*RAD)*r];
 /* the rings of the airspace: arcs [from, to, radius] in degrees round the main airport, joined by straight lines */
 const [r1,r2,r3,r4,r5]=rings,SEC=[[[214,512,r1]],[[138,266,r2],[266,296,r2*1.17],[296,461,r2],[101,138,r2*.8]],[[104,318,r3],[318,340,r3*.86],[340,464,r3]],[[0,360,r4]],[[0,360,r5]]],arcs=l=>{let d='';l.forEach(([a,b,r],i)=>{const n=ceil((b-a)/170);d+=(i?'L':'M')+xy(pol(a,r));for(let j=1;j<=n;j++)d+=`A${f(r)} ${f(r)} 0 0 1 ${xy(pol(a+(b-a)*j/n,r))}`});return d+'Z'},CUT=[[24,r2,r3],[112,r2,r3],[205,r2,r3],[300,r2,r3*.93],[62,r3,r4],[8,r3,r4],[262,r3,r4],[152,r3,r4],[38,r4,r5],[284,r4,r5],[100,r4,r5]];
 const ringd=SEC.map(arcs),cuts=CUT.map(([b,a,c])=>`M${xy(pol(b,a))}L${xy(pol(b,c))}`).join('');
 /* the painted ground */
 const sun=C.light(s),low=dawn?2.6:night?0:1.2,dull=/clear|partly/.test(w)?1:.5,sheet=(c,fn)=>{const q=c.getContext('2d');q.scale(c.width/W,c.height/H);q.lineJoin='round';fn(q);return c};
 const ground=C.paint(L,x=>{const blank=()=>k.canvas(x.canvas.width,x.canvas.height),stroke=(q,l,ink,w,o=1)=>{q.strokeStyle=ink;q.globalAlpha=o;q.lineWidth=lw(w);l.forEach(d=>q.stroke(d));q.globalAlpha=1};
  x.fillStyle=Q.wat;x.fillRect(0,0,W,H);x.lineJoin='round';
  // the water takes the sky's colour from the sun's side
  if(dawn){const a=s.rise?W:0,b=H*(s.rise||wide?.2:.46),r=x.createRadialGradient(a,b,0,a,b,H*.6),c=s.rise?'255,190,164':'255,196,122';r.addColorStop(0,`rgba(${c},${.9*dull})`);r.addColorStop(.45,`rgba(${c},${.5*dull})`);r.addColorStop(1,`rgba(${c},0)`);x.fillStyle=r;x.fillRect(0,0,W,H)}
  x.fillStyle=Q.b;x.globalAlpha=dawn?.028:.045;ringd.forEach(d=>x.fill(P(d)));x.globalAlpha=1; // each step of the airspace is a little bluer than the one outside it
  x.save();inTown(x);const near=B.shapes.slice(0,3+ISLES.length);[[40,.1],[25,.14],[12,.22]].forEach(([w,a])=>stroke(x,near,Q.lin,w,a));stroke(x,B.shapes,Q.sho,4.4);x.fillStyle=Q.paper;B.shapes.forEach(l=>x.fill(l));x.restore();
  // what lies on the land is cut to the shore
  x.save();const m=x.getTransform();inTown(x);x.clip(B.coast);x.setTransform(m);
  kept.hill.forEach((d,i)=>{x.fillStyle=Q.hill[i];x.fill(d)});
  x.drawImage(C.shade(g,L,{dir:sun,lift:.05*(dawn?1.3:1),most:.36*(dull+.3),glow:.5*dull,dark:dawn?'#6b3f4c':'#5a4a3c',lite:dawn?'#ffe2b0':'#fffbe8',u:6}).lastChild,0,0,W,H);
  x.strokeStyle=Q.cl;x.globalAlpha=.5;x.lineWidth=.8*z;x.stroke(kept.fine);x.lineWidth=1.5*z;x.stroke(kept.bold);x.globalAlpha=1;
  inTown(x);x.fillStyle=Q.city;B.city.forEach(l=>x.fill(l));x.fillStyle=Q.park;B.parks.forEach(l=>x.fill(l));stroke(x,B.parks,'#8fae62',1);x.restore();
  x.save();inTown(x);x.fillStyle=mix(Q.paper,'#dfe3da',.6);B.shapes.slice(2+ISLES.length).forEach(l=>x.fill(l));x.restore();
  x.drawImage(calm(sheet(blank(),r=>{inTown(r);stroke(r,[B.st],Q.st,.8,.55);stroke(r,[B.av],Q.st,1.3,.8);
   // downtown's tall blocks throw their shadows away from the sun
   for(const[X,Y,a,b,h]of B.blocks){r.save();r.translate(X,Y);if(low&&dull==1){const c=-sun[0]*h*low,e=-sun[1]*h*low;r.fillStyle='rgba(70,46,60,.3)';r.beginPath();for(const t of[0,.34,.67,1]){r.save();r.translate(c*t,e*t);r.rotate(24*RAD);r.rect(-a/2,-b/2,a,b);r.restore()}r.fill()}r.rotate(24*RAD);r.fillStyle=Q.bld;r.strokeStyle='#7d6330';r.lineWidth=lw(.8);r.fillRect(-a/2,-b/2,a,b);r.strokeRect(-a/2,-b/2,a,b);r.restore()}
   // railroads, motorways and where they meet
   let tk='';B.rail.forEach(l=>C.beside(l,3.6).forEach((q,i)=>{if(i%2)return;const o=l[i];tk+=`M${xy(q)}L${xy([o[0]*2-q[0],o[1]*2-q[1]])}`}));stroke(r,[...B.rail.map(l=>P(cv(l))),P(tk)],Q.i,1.2,.9);
   const ws=B.ways.map(l=>P(cv(l))),loops=P(JOIN.map(([x,y])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>`M${x} ${y+b*13}Q${x+a*2} ${y+b*2} ${x+a*13} ${y}`).join('')+`M${x-6} ${y+3}a6.7 6.7 0 1 0 3 -9M${x+6} ${y-3}a6.7 6.7 0 1 0 -3 9`).join(''));
   stroke(r,[loops],Q.road,3.6);stroke(r,[loops],Q.rf,1.5);stroke(r,ws,Q.road,6);stroke(r,ws,Q.rf,3.2)}),.32),0,0,W,H);
  // away from the words the sheet dims at night and under a storm
  const dim=night?.5:w=='storm'?.2:w=='rain'?.08:0;if(dim){x.drawImage(calm(sheet(k.canvas(W/4,H/4),q=>{q.fillStyle=night?`rgba(12,20,58,${dim})`:`rgba(28,34,60,${dim})`;q.fillRect(0,0,W,H)}),night?.3:.4,110,14),0,0,W,H)}
  // at night the streets and motorways are strings of lights
  if(night){x.drawImage(calm(sheet(blank(),q=>{inTown(q);q.lineCap='round';const e=['','',''];for(const[X,Y,i]of B.lamps)e[i]+=`M${f(X)} ${f(Y)}h.1`;B.ways.forEach(l=>C.even(l,11,false).forEach(p=>e[2]+=`M${xy(p)}h.1`));const F=w=='fog'?.5:1,E=e.map(P);for(const[i,c,w,o]of[[1,'#ffb545',9,.24],[2,'#ff9a3c',11,.3],[0,'#ffe3a0',1.9,.9],[1,'#fff2c8',2.7,1],[2,'#ffe9b0',3,1]])stroke(q,[E[i]],c,w,o*F)}),.18),0,0,W,H)}
 });
 // its top once more, for behind the clock
 const gr=ground.lastChild,gz=gr.width/W,strip=k.canvas(gr.width,140*gz);strip.getContext('2d').drawImage(gr,0,0);
 let sv='',nm='';const M=(x,y)=>map([x,y]),R=C.room(p.words.map(([a,b,c,d])=>[a-6*z,b-9*z,c+6*z,d+9*z])),hot=s.temp>99||s.temp<-9,up=!wide&&!V.tab; // up is an upright phone
 const A=p.arc,cross=(x,y,w,h)=>A&&(abs(y-A[1])<h/2+7||y<A[1]+4&&abs(hypot(x-A[0],y-A[1])-A[2])<max(w,h)/2*.9+8),free=(x,y,w,h,e=3)=>x-w/2>5&&x+w/2<W-5&&y>12&&y<H-6&&R.ok(x,y,w,h,e)&&!cross(x,y,w,h);
 const tag=(x,y,l,ink,lh=16)=>l.forEach(([t,size=14,w=600],i)=>nm+=T(x,y+i*lh*z,t,{size,w,ink}));
 // a soft edge runs along the inside of each line
 sv+=ringd.map((d,i)=>`<path d="${d}" fill="none" stroke="${Q.b}" stroke-width="${f((i?14:11)*z)}" stroke-opacity=".1"/>`).join('')+path(ringd.join(''),Q.b,3.6)+path(cuts,Q.b,2.4);
 /* the main airport, drawn in its own frame: a along the long runways */
 {const ways=[[-116,-42,104,-42,'10L','28R'],[-92,42,128,42,'10R','28L'],[-70,102,-70,-62,'1','19'],[22,104,112,-6,'5','23']],bar=([a,b,c,d])=>`M${a} ${b}L${c} ${d}`;let tx='',keys='',num='';
  for(const[b,x0,x1,e]of[[-42,-116,104,13],[42,-92,128,-13]]){tx+=`M${x0} ${b+e}H${x1}`;for(let x=x0+2;x<=x1;x+=(x1-x0-4)/6)tx+=`M${f(x)} ${b+e}l${x<0?4:-4} ${-e}`}tx+='M-57 96V-56M-57 84H-70M-57 20H-70M-57 -20H-70M31 94L104 5M-46 -29V29M66 -29V29M31 94H10V29';
  for(const[a,b,c,d,m,n]of ways){const h=hypot(c-a,d-b),u=(c-a)/h,v=(d-b)/h,t=atan2(v,u)/RAD;for(const[x,y,e,l]of[[a,b,1,m],[c,d,-1,n]]){for(const o of[-2.4,-.8,.8,2.4])keys+=`M${f(x+u*3*e-v*o)} ${f(y+v*3*e+u*o)}l${f(u*7*e)} ${f(v*7*e)}`;num+=`<text transform="translate(${f(x-u*8*e)} ${f(y-v*8*e)}) rotate(${f(t+90*e)})" y="3.4">${l}</text>`}}
  sv+=`<g transform="translate(${xy(at)}) rotate(10) scale(${Z.toFixed(3)})"><path d="M-122 -58H110V-26H134V58H100L118 -4L104 -14L70 40V58H8L-6 112H-84V58H-100V-24H-122Z" fill="${night?'#8fa3c4':'#dcebf3'}" stroke="${Q.b}" stroke-opacity=".25"/><path d="${tx}" fill="none" stroke="${Q.b}" stroke-width="1.5" opacity=".75"/><path d="M-34 -9H54V9H-34ZM-24 -20H-14V20H-24ZM0 -20H10V20H0ZM24 -20H34V20H24Z" fill="${night?'#ffe9b4':'#fff'}" stroke="${Q.b}" stroke-width="1.3"/><path d="${ways.map(bar).join('')}" fill="none" stroke="#fff" stroke-width="13"/><path d="${ways.map(bar).join('')}" fill="none" stroke="${Q.b}" stroke-width="10"/><path d="${ways.map(([a,b,c,d])=>bar([a+(c-a)*.09,b+(d-b)*.09,a+(c-a)*.93,b+(d-b)*.93])).join('')}" fill="none" stroke="#fff" stroke-width="1.1" stroke-dasharray="7 5"/><path d="${keys}" stroke="#fff" stroke-width=".9"/><g font-family="${C.FACE.cond}" font-size="10" font-weight="700" fill="${Q.b}" stroke="#eef4f2" stroke-width="2.5" paint-order="stroke" text-anchor="middle">${num}</g></g>`;R.take(...at,272*Z,226*Z)}

 /* marks: a small field, a landmark's flag, a tower, tanks and the like */
 const field=([x,y],r,ink,ways)=>{const P=(a,q)=>xy([x+cos(a*RAD)*q*z,y+sin(a*RAD)*q*z]);R.take(x,y,(r*2+16)*z,(r*2+16)*z);return path([0,90,180,270].map(a=>`M${P(a,r*.9)}L${P(a,r+5)}`).join(''),ink,5.5)+disc(x,y,r*z,`fill="${ink}" ${ln(Q.rim,1.5)}`)+path(ways.map(([a,q])=>`M${P(a-90,r*q)}L${P(a+90,r*q)}`).join(''),'#fff',r*.2,'stroke-linecap="square"')};
 const flag=([x,y],t,side)=>{x+=5*z;const w=t.length*8.3*z,sd=side||(x+w+24*z<W?1:-1);if(!free(x+sd*(w/2+16*z),y-10*z,w+30*z,26*z,0))return;R.take(x,y-9*z,18*z,30*z);nm+=path(`M${xy([x,y])}V${f(y-22*z)}`,Q.m,1.8)+`<path d="M${xy([x,y-22*z])}l${f(14*z)} ${f(5*z)}l${f(-14*z)} ${f(5*z)}Z" fill="${Q.m}" ${ln(Q.rim,1)} paint-order="stroke"/>`;const X=x+(sd>0?17:-5)*z;R.take(X+sd*w/2,y-9*z,w,16*z);nm+=T(X,y-6*z,t,{size:13,w:700,ink:Q.m,a:sd>0?'start':'end'})};
 const tower=([x,y],h,a,n=1)=>{const w=(n>1?26:16)*z,q=[[x+w/2+22*z,y],[x-w/2-22*z,y]].find(q=>free(...q,42*z,32*z,1));if(!q||!free(x,y,w,24*z,1))return;R.take(x,y,w,26*z);let d='';for(let i=0;i<n;i++){const X=x+(i-(n-1)/2)*11*z;d+=`M${f(X-5*z)} ${f(y+9*z)}L${f(X)} ${f(y-10*z)}L${f(X+5*z)} ${f(y+9*z)}`}nm+=path(d,Q.rim,5)+path(d,Q.b,2);R.take(...q,42*z,32*z);nm+=T(q[0],q[1]-z,h,{size:14,w:700,ink:Q.b})+T(q[0],q[1]+13*z,`(${a})`,{size:12.5,ink:Q.b})};
 // where things stand in each layout. Weather lies in patches [x, y, half width, half height].
 const on=l=>l.map(([x,y,a,b])=>[...M(x,y),a*Z,(b||a)*Z]),pts=l=>l.map(q=>map(q));
 const pl=up?{info:[701,p.Y(226)+76],data:[466,p.Y(688)],plot:M(640,990),fields:[M(62,686),M(752,1012)],rose:[...M(228,990),82],mef:[[34,1000,1,2],[634,404,1,6],[752,1180,0,9]].map(([x,y,...n])=>[...M(x,y),...n]),fly:!hot&&[M(440,344),8,150],grid:M(592,1074),
  route:pts([[500,-60],[522,40],[552,150],[560,214],[532,280],[522,340],[560,392],[606,440],[648,490],[690,548],[760,566],[840,590]]),land:{28:[[870,700],[866,800],[836,880],[790,903],[700,887],[600,869],[540,858]],10:[[-60,690],[-20,740],[40,768],[120,783],[250,806],[400,832]],19:[[690,380],[650,470],[622,560],[575,640],[500,672],[440,700],[412,760],[398,830],[384,900]],1:[[760,1070],[600,1071],[440,1072],[372,1064],[358,1030],[368,973],[384,890]]},hold:[...M(150,838),62,27],shelf:[[20,(r1+r2)/2+18,15],[282,(r1+r2)/2,'SFC'],[-4,(r2+r3)/2+4,20],[38,(r3+r4)/2,40],[16,(r3+r4)/2+10,30],[-78,(r2+r3)/2+20,20],[66,(r2+r3)/2,20],[22,(r4+r5)/2,60],[118,(r2+r3)/2,25],[80,(r3+r4)/2,40]],
  clouds:on([[704,446,74,36],[330,712,88,34],[754,866,56,40],[110,820,60,34],[690,120,80,40]]),deck:on([[790,60,230,170],[720,340,240,170],[770,620,130,130],[470,690,200,56],[700,900,130,110],[250,760,130,44]]),rain:on([[716,320,130,90],[690,480,130,90],[600,640,130,70],[430,740,150,80],[250,830,130,90],[90,900,130,110],[560,60,120,60]]),
  cells:on([[700,488,36,30],[750,574,40,34],[698,672,46,38],[736,780,54,46]]),box:pts([[640,356],[800,350],[800,900],[664,900],[640,700]]),front:pts([[566,366],[602,430],[622,520],[610,620],[626,720],[640,820],[652,926]]),sig:M(742,922),signs:pts([[574,726],[752,574],[56,800],[668,470]])}:wide?(()=>{const Y=p.Y,[g0,,g1]=p.open.gap,e0=p.open.left[2],e1=p.open.rim[0],l=e0/2,r=(e1+W)/2,m=W-e1,few=m<100*z,x0=p.words[3][2]+136*z,x1=W-m+14*z,v=lim(m/136/z,.8,1.6);
  return{info:few?[g1-70*z,Y(62)+46*z]:[r,Y(76)+54*z],iz:min(1,(few?134:m/z-6)/178),data:g1-g0>330*z&&[at[0]-26*z,Y(80)],plot:[g1-88*z,Y(322)],fields:few?[]:[[l,Y(420)],[e1+40*z,Y(608)]],rose:e0>100*z&&[l,Y(690),min(82*z,l-8*z)],mef:[[l-10*z,Y(110),1,2],[r,Y(240),0,9],[g0+48*z,Y(214),0,7]],fly:!few&&[[l,Y(226)],0,130],grid:[g0+6*z,Y(438)],
   route:pts([[1010,600],[1140,676],[1230,760],[1266,860],[1252,950],[1282,1040],[1298,1130],[1284,1230],[1310,1340],[1300,1460],[1330,1620],[1340,1900]]),land:LAND2,hold:[g0+64*z,Y(350),50,20],shelf:[[[l-26*z,Y(330)],20],[[l+24*z,Y(796)],30],[[r-30*z,Y(330)],20],[[r+30*z,Y(440)],40],[[r-34*z,Y(700)],25],[[r+36*z,Y(806)],40],[[g1-32*z,Y(150)],15],[[g0+32*z,Y(296)],'SFC'],[[e1-300*z,Y(432)],20]],
   clouds:[[g0+70*z,Y(130),54*z,24*z],[g1-54*z,Y(260),50*z,24*z],[r,Y(430),58*z,28*z],[l,Y(560),56*z,28*z],[e1-180*z,Y(430),70*z,18*z]],deck:[[g1+40*z,Y(90),300*z,150*z],[r,Y(280),230*z,260*z],[r+20*z,Y(760),170*z,150*z],[l-10*z,Y(640),130*z,190*z]],rain:[[g1-50*z,Y(190),200*z,150*z],[l,Y(420),130*z,240*z],[r,Y(400),150*z,280*z],[e1-240*z,Y(430),240*z,50*z]],
   ...few?{cells:[0,1,2].map(i=>[x0+(x1-x0)*(i+.5)/3,Y(433),(x1-x0)/6,19*z]),box:[[x0-126*z,Y(408)],[x1,Y(408)],[x1,Y(458)],[x0-126*z,Y(458)]],sig:[x0-64*z,Y(432)],front:[[g1-22*z,Y(176)],[g1-40*z,Y(250)],[g1-26*z,Y(372)]]}:{cells:[[r+4*z,Y(236),38*v*z,40*z],[r+18*v*z,Y(310),30*v*z,40*z],[r-6*z,Y(382),34*v*z,42*z],[r+10*v*z,Y(446),32*v*z,34*z]],box:[[e1+4*z,Y(192)],[W-5*z,Y(188)],[W-5*z,Y(500)],[e1+6*z,Y(496)]],sig:[r,Y(524)],front:[[g1-26*z,Y(66)],[g1-44*z,Y(160)],[g1-28*z,Y(250)],[g1-52*z,Y(372)]]},
   signs:[[g0+46*z,Y(180)],[g1-38*z,Y(232)],[l,Y(150)],[r,Y(470)]]}})():(()=>{const Y=p.Y,t=p.open.right[0],[ax,,q]=p.arc;
  return{info:[W-72*z,Y(92)+50*z],iz:.74,data:[ax-60*z,Y(118)],plot:[t+56*z,Y(262)],fields:[],mef:[[t+44*z,Y(140),1,2]],grid:[t+20*z,Y(412)],route:pts([[620,420],[700,540],[790,580],[900,640]]),land:LAND2,hold:[t+50*z,Y(362),36,16],shelf:[[[W-34*z,Y(236)],20],[[t+40*z,Y(196)],20]],
   clouds:[[t+60*z,Y(150),50*z,22*z],[ax+q*.6,Y(290),56*z,24*z],[W-60*z,Y(230),46*z,24*z]],deck:[[W-60*z,Y(140),200*z,110*z],[ax,Y(340),220*z,60*z]],rain:[[ax+40*z,Y(200),220*z,110*z],[t+40*z,Y(330),90*z,90*z],[ax,Y(410),300*z,50*z]],
   cells:[[W-52*z,Y(212),32*z,34*z],[W-38*z,Y(262),30*z,34*z],[W-54*z,Y(306),30*z,26*z]],box:[[W-98*z,Y(180)],[W-4*z,Y(180)],[W-4*z,Y(332)],[W-94*z,Y(332)]],sig:[ax-60*z,Y(118)],front:[[W-128*z,Y(150)],[W-108*z,Y(240)],[W-122*z,Y(334)]],signs:[[t+40*z,Y(130)],[W-60*z,Y(250)]]}})();
 /* the grid of the sheet, with a tick each minute */
 {const[gx,gy]=pl.grid,t=.012,st=14.6*z;let d=`M${f(gx-gy*t)} -10L${f(gx+(H-gy)*t)} ${f(H+10)}M-10 ${f(gy+gx*t)}L${f(W+10)} ${f(gy-(W-gx)*t)}`;for(let i=-150;i<150;i++){const q=(i%10==0?12:i%5==0?8.5:5)*z,e=i*st,y=gy+e,u=gx+e;if(i&&y>-20&&y<H+20)d+=`M${f(gx+e*t-q)} ${f(y)}h${f(q*2)}`;if(i&&u>-20&&u<W+20)d+=`M${f(u)} ${f(gy-e*t-q)}v${f(q*2)}`}sv=path(d,Q.i,1,'opacity=".42"')+sv}
 if(w=='storm'){const[x,y,a,b]=pl.hold;R.take(x,y,a*2*z+20*z,b*2*z+20*z);R.take(...pl.sig,120*z,44*z);for(const c of pl.cells)R.take(c[0],c[1],c[2]*2.6,c[3]*2.4);for(const q of C.even(pl.front,14*z,false))R.take(...q,26*z,20*z)}
 /* the information box: the real weather in the code pilots use, with a letter that changes with the hour. No airport sends it, so EXAMPLE stands across its head, at 11 px or more on every screen. */
 const kt=v=>round(v*C.KT),two=v=>String(v).padStart(2,'0'),dg=v=>{const c=round((v-32)*5/9);return(c<0?'M':'')+two(abs(c))},kw=kt(s.wind),kg=kt(s.gust),dir10=round(s.dir/10)*10%360||360;
 // aircraft land into the wind: head is the way to land that points most nearly into it
 const head=s.wind<3?280:[280,100,10,190].reduce((a,b)=>cos((b-s.dir)*RAD)>cos((a-s.dir)*RAD)+.02?b:a);
 const sg=s.amt>.8?'+':s.amt<.35?'-':'',code=[kw<1?'00000KT':(kw<4?'VRB':String(dir10).padStart(3,'0'))+two(kw)+(kg>=kw+10?'G'+two(kg):'')+'KT',[{fog:'FG',rain:sg+'RA',snow:sg+'SN',storm:'TSRA'}[w],s.cloud<7?'CLR':s.cloud<32?'FEW':s.cloud<57?'SCT':s.cloud<88?'BKN':'OVC'].filter(Boolean).join('  '),`${dg(s.temp)}/${dg(s.dew)}  A${round(s.pres*2.953)}`,`LDG RWY ${head==10?'1':head==190?'19':head/10+(head==100?'L 10R':'L 28R')}`];
 let box='';{const[x,y]=pl.info,z=V.z*(pl.iz||1),a=88*z,h=108*z,T=(x,y,t,o)=>C.text(x,y,t,{face:'cond',a:'start',...o,size:f(o.size*z),gap:o.gap*z});R.take(x,y,a*2,h,4);const X=x-a+11*z,S=max(24,11.4/z/L.u),tight=S>25.5;box=rect(x-a,y-h/2,a*2,h,`fill="#fffaf0" ${ln(Q.b,1.8)}`)+rect(x-a,y-h/2,a*2,30*z,`fill="${Q.b}"`)+T(tight?x:X,y-h/2+23*z,'EXAMPLE',{size:S,w:800,ink:'#fff',gap:tight?.4:1.2,a:tight?'middle':'start'})+(tight?'':T(x+a-11*z,y-h/2+22*z,String.fromCharCode(65+new Date().getHours()),{size:17,w:800,ink:'#fff',a:'end',gap:0}))+code.map((t,i)=>T(X,y-h/2+(47+i*17.5)*z,t,{size:15,w:600,ink:Q.i,gap:.4})).join('')}
 /* the lettering of the airspace: ceiling over floor, one in each part */
 const shelf=(b,r,lo)=>{for(const[u,v]of[[0,0],[6,0],[-6,0],[10,8],[-10,8],[14,-8],[-14,-8],[20,0],[-20,0]]){const q=b[1]?[b[0]+u*1.5*z,b[1]+v*2*z]:pol(b+u,r+v*z);if(!free(...q,40*z,46*z,3)||C.near(pl.route,...q)<24*z)continue;R.take(...q,36*z,46*z,2);const o={size:18,w:700,ink:Q.b};nm+=T(q[0],q[1]-4*z,70,o)+path(`M${f(q[0]-13*z)} ${f(q[1])}h${f(26*z)}`,Q.b,2)+T(q[0],q[1]+17*z,lo,o);return}};
 if(pl.data)R.take(...pl.data,220*z,46*z);R.take(...pl.plot,120*z,120*z);if(pl.rose)R.take(pl.rose[0],pl.rose[1]-10*z,pl.rose[2]*2,pl.rose[2]*2);pl.fields.forEach(q=>R.take(...q,60*z,60*z));
 pl.shelf.forEach(q=>q[2]?shelf(...q):shelf(q[0],0,q[1]));
 /* the airports' names and rings, and the beacon with part of its rose */
 if(pl.data&&(!V.tab||w!='storm'))tag(pl.data[0],pl.data[1]-3*z,[['MERROW INTL (QMW)',18,700],['CT – 120.5 ★ ATIS 135.1',14.5]],Q.b,18);
 const[B2,B3]=pl.fields;if(B2){sv+=disc(...B2,50*z,`fill="none" ${ln(Q.m,2.2)}`)+disc(...B2,84*z,`fill="none" ${ln(Q.m,2.2)}`)+disc(...B2,79*z,`fill="none" ${ln(Q.m,9)} stroke-opacity=".13"`)+disc(...B3,54*z,`fill="none" ${ln(Q.b,2.4)} stroke-dasharray="${f(9*z)} ${f(6*z)}"`)+field(B2,14,Q.m,[[35,.62],[128,.5]])+field(B3,13,Q.b,[[62,.62]]);
 tag(B2[0],B2[1]+35*z,[['TILLING (QTG)',13.5,700]],Q.m);tag(B3[0],B3[1]+35*z,[['ASHBY ROW',13.5,700]],Q.b)}
 if(pl.rose){const[x,y,r]=pl.rose,t=8,fr=-64,to=62,A=(a,q)=>xy([x+sin((a+t)*RAD)*q,y-cos((a+t)*RAD)*q]);let d='';for(let a=fr;a<=to;a+=5)d+=`M${A(a,r)}L${A(a,r-(a%30==0?17:a%10==0?12:7)*z)}`;sv+=path(`M${A(fr,r)}A${f(r)} ${f(r)} 0 0 1 ${A(to,r)}${d}M${A(0,20*z)}L${A(0,r-19*z)}`,Q.b,1.9);for(const a of r<70*z?[-60,0,60]:[-60,-30,0,30,60]){const[u,v]=A(a,r-28*z).split(' ');nm+=T(+u,+v+5*z,(a+360)%360/10||36,{size:14,w:700,ink:Q.b})}
  const hx=[0,1,2,3,4,5].map(i=>[x+cos(i*60*RAD)*13*z,y+sin(i*60*RAD)*13*z]);sv+=`<path d="${k.poly(hx)}" fill="${Q.rim}" ${ln(Q.b,2.4)}/>`+disc(x,y,3*z,`fill="${Q.b}"`);nm+=rect(x-52*z,y+17*z,104*z,33*z,`fill="${Q.rim}" ${ln(Q.b,1.6)}`)+T(x,y+31*z,'CINDER',{size:13.5,w:700,ink:Q.b,halo:0,gap:1})+T(x,y+45*z,'114.9 Ch 96 QCN',{size:11.5,ink:Q.b,halo:0})}
 /* the flyway: two broad arrows, one each way, with the heights suggested there */
 if(pl.fly){const[[x,y],t,len]=pl.fly,h=len/2*z,a=11*z,one=(X,d)=>`<path d="M${f(X-a*.62)} ${f(y+d*h)}V${f(y-d*h*.62)}H${f(X-a*1.3)}L${f(X)} ${f(y-d*h)}L${f(X+a*1.3)} ${f(y-d*h*.62)}H${f(X+a*.62)}V${f(y+d*h)}Z"/>`;R.take(x-9*z,y,82*z,len*z);sv+=`<g transform="rotate(${t} ${xy([x,y])})" fill="${Q.fly}" fill-opacity=".62" stroke="#fff" stroke-width="${f(1.8*z)}" stroke-linejoin="round">${one(x-16*z,-1)+one(x+16*z,1)}</g>`;nm+=T(x-36*z,y+4*z,'VFR FLYWAY BLW 5500',{size:12.5,w:700,ink:Q.b,turn:t-90})}
 /* towers, landmarks and names */
 for(const[x,y,h,a,n]of[[772,836,1164,1130,3],[26,1052,318,290,2],[388,1062,286,240,1],[474,120,1190,214,1],[300,90,540,410,1],[1090,800,644,610,1],[-250,1240,1586,205,2]])tower(M(x,y),h,a,n);
 pl.mef.forEach(([x,y,a,b])=>{if(!free(x,y-8*z,50*z,40*z,2))return;R.take(x,y-8*z,56*z,42*z);const o={size:40,w:700,ink:Q.b,hw:5*z};nm+=T(x,y+6*z,a,{...o,a:'end'})+T(x+2*z,y-7*z,b,{...o,size:24,a:'start'})});
 /* bridges, tanks, the stadium, a lighthouse and the names */
 // a point t of the way over a bridge and w to its side; its two edges, and the ties across it
 const span=(p,q)=>{const[a,b]=M(...p),[c,d]=M(...q),m=hypot(c-a,d-b);return(t,w)=>xy([a+(c-a)*t-(d-b)/m*w*z,b+(d-b)*t+(c-a)/m*w*z])},cross2=(P,t,w)=>`M${P(t,w)}L${P(t,-w)}`,ties=(P,w,n)=>{let q='';for(let i=1;i<n;i++)q+=cross2(P,i/n,w);return q},sides=(P,w)=>`M${P(0,w)}L${P(1,w)}M${P(0,-w)}L${P(1,-w)}`;
 const G=span([604,514],[711,613]),D=span([152,692],[161,842]),E=span([-196,782],[-184,874]),towers=path(cross2(G,.24,9)+cross2(G,.76,9),Q.rim,9)+path(cross2(G,.24,8)+cross2(G,.76,8),Q.i,5);
 sv+=path(sides(G,5),Q.i,1.8)+path(ties(G,5,16),Q.i,.9)+towers+path(sides(D,4.5)+sides(E,4.5),Q.i,1.5)+path(ties(D,6,11)+ties(E,6,7),Q.i,1);
 {const r=4.6*z,q=M(752,650);nm+=`<path d="${[0,1,2,3,4,5].map(i=>{const[a,b]=M(668+i%2*13,868+(i>>1)*13);return`M${xy([a-r,b])}a${r} ${r} 0 1 0 ${f(2*r)} 0a${r} ${r} 0 1 0 ${f(-2*r)} 0`}).join('')}" fill="${Q.rim}" ${ln(Q.i,1.3)}/>`;R.take(...M(675,881),30*Z,42*Z);
  if(free(...q,28*z,20*z)){R.take(...q,28*z,20*z);nm+=`<g transform="translate(${xy(q)}) rotate(24)">${rect(-13*z,-9*z,26*z,18*z,`rx="${f(9*z)}" fill="${Q.rim}" ${ln(Q.i,1.8)}`)}${rect(-8.5*z,-4.5*z,17*z,9*z,`rx="${f(4.5*z)}" fill="${Q.park}" ${ln(Q.i,1)}`)}</g>`;flag(M(752,640),'STADIUM')}
  const lt=M(770,520);if(free(...lt,20*z,20*z)){nm+=`<path d="${k.poly([...Array(10)].map((_,i)=>{const a=i*36*RAD,r=(i%2?3:7.5)*z;return[lt[0]+sin(a)*r,lt[1]-cos(a)*r]}))}" fill="${Q.m}" ${ln(Q.rim,2)} paint-order="stroke"/>`;R.take(...lt,18*z,18*z)}}
 for(const[x,y,t]of[[236,740,'FORT ISLE'],[640,722,'PIERS'],[716,424,'ROOK I.']])flag(M(x,y),t,-1);
 const wname=(l,t,o)=>{l=pts(l);const m=C.even(C.bend(l),12*z,false);if(m.length*12<t.length*(o.size*.6+o.gap)||m.some(q=>q[0]<10||q[0]>W-10||q[1]<10||q[1]>H||!R.ok(...q,14*z,18*z)))return;nm+=C.along(C.bend(l),t,{italic:1,ink:Q.sho,halo:Q.wat,face:'sans',w:600,...o,size:f(o.size*z),gap:f(o.gap*z),hw:f(4*z)});m.forEach(q=>R.take(...q,14*z,18*z))};
 wname([[574,84],[668,70],[776,72]],'TAMSIN SOUND',{size:20,gap:3.5});
 if(up){wname([[174,809],[240,794],[306,783]],'Merrow Bay',{size:16,gap:.8});nm+=T(...M(402,1087),'PORT MERROW',{size:20,w:700,gap:5,hw:5})}
 sv+=path(cv(pl.route),Q.m,2.2,`stroke-dasharray="${f(12*z)} ${f(5*z)} ${f(3*z)} ${f(5*z)}" opacity=".85"`);

 /* ---- the weather ---- */
 const under=[],out=[],rn=k.rnd(31),wet=w=='rain'||w=='storm',away=C.softly(up?p.words.slice(2):Wd,0,50),vx=-sin(s.dir*RAD),vy=cos(s.dir*RAD),wd=lim(s.wind/40);let top='';
 // patches joined into one field, ragged by noise and kept off the words
 const area=(l,{seed=3,rag=.3,size=90,c=14,shy=1.3}={})=>{const n=C.noise(seed);return C.grid(L,(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=exp(-e*.7)}return v<.06?-1:min(v,1.25)+rag*C.fbm(n,x/size/z,y/size/z,3)-(1-away(x,y))*shy},{c})},loops=(g,v,min=110)=>C.trace(g,v,{st:14*z,min:min*z});
 const lx=-sun[0]*(dawn?30:20)*z,ly=-sun[1]*(dawn?30:20)*z,edge=night?'#3d4d78':'#5b7490',white=night?'#aab4cc':dawn?s.rise?'#fff0e8':'#ffecd6':'#ffffff',shade=night?'#0a1030':'#26364e';
 if(w=='partly'){const n=s.cloud>55?5:s.cloud>32?4:3;pl.clouds.slice(0,n).forEach(([x,y,a,b],i)=>{const r=k.rnd(60+i*13),c=[];for(let j=0;j<9;j++){const t=(j+.5)/9*2-1,h=sqrt(1-t*t);c.push([x+t*a*.86,y+(r()-.5)*b*.9*h,b*(.34+.42*h+.16*r())])}
   const all=(d,o='')=>`<g ${o}>${c.map(([X,Y,R])=>`<circle cx="${f(X+d*lx)}" cy="${f(Y+d*ly)}" r="${f(R)}"/>`).join('')}</g>`,curl=c.filter((_,j)=>j%2).map(([X,Y,R])=>`M${xy([X-R*.62,Y+R*.18])}A${f(R*.62)} ${f(R*.62)} 0 0 1 ${xy([X+R*.44,Y-R*.4])}`).join('');
   const e=C.boxed(c,(b+34*z),all(1.5,`fill="${shade}" opacity=".2"`)+all(0,`fill="${edge}" ${ln(edge,3)}`)+all(0,`fill="${white}"`)+path(curl,edge,1.3,'opacity=".55" '+rd),{css:'opacity:.9'}),v=(40+80*wd)*z,t=46+i*5;under.push(C.drift(e,vx*v,vy*v,t,t*(i*.37+.1)))})}
 // a joined deck of cloud that comes in from the sea, in layers like cut paper
 if(/cloudy|rain|snow|storm/.test(w)){const g=area(pl.deck,{seed:12,rag:.34,size:120}),F=w=='cloudy'?1:.55;let d='',P=[];[[.4,17],[.72,15],[1.02,13]].forEach(([v,r],i)=>{const l=loops(g,v,160).filter(q=>q.length>12);if(!l.length)return;P.push(...l.flat());const e=l.map(q=>C.scallop(q,r*z)).join('');d+=`<path d="${e}" transform="translate(${f(lx*.5)} ${f(ly*.5)})" fill="${shade}" fill-opacity="${.13*F}"/><path d="${e}" fill="${mix(white,'#9aa8b6',[.42,.26,.1][i])}" fill-opacity="${.56*F}" ${ln(edge,1.7)} stroke-opacity="${.75*F}"/>`});if(P.length){const v=(14+16*wd)*z;under.push(C.creep(C.boxed(P,44*z,d),vx*v,vy*v,46))}}
 // marks that fall in turns, well inside an area
 const falls=(g,lv,sx,sy,mark,ink,wid,t,dx,dy,n=2)=>{const P=[[],[],[]],D=['','',''];let c=0;for(let y=-10;y<H;y+=sy*z)for(let x=-10;x<W;x+=sx*z){const a=x+rn()*sx*z,b=y+rn()*sy*z,i=c++%n;if(g.at(a,b)<lv||away(a,b)<.7)continue;P[i].push([a,b]);D[i]+=mark(a,b)}for(let i=0;i<n;i++)if(P[i].length)under.push(C.drift(C.boxed(P[i],24*z,`<path d="${D[i]}" fill="none" stroke="${ink}" stroke-width="${f(wid*z)}" ${rd}/>`),dx*z,dy*z,t,i*t/n))},slant=8*RAD-vx*wd*46*RAD;
 if(w=='rain'){const g=area(pl.rain,{seed:15,rag:.42,size:80}),o=.5+.5*s.amt;d0=loops(g,.44).map(q=>cv(q,1)).join('');
  // one even wash whose edge has dried darker, as watercolour does. It has no steps from light to heavy, so it can't pass for a radar picture.
  if(d0)under.push(K.top(K.full(L,`<path d="${d0}" fill="${Q.rain}" fill-opacity="${f(.13+.07*o)}"/>`+path(d0,Q.rain,7,'opacity=".12"')+path(d0,Q.rain,1.8,'opacity=".6"')),1));const l=22*z,a=-sin(slant)*l,b=cos(slant)*l;falls(g,.45,ml(40,26,s.amt),34,(x,y)=>`M${xy([x,y])}l${f(a)} ${f(b)}`,Q.drop,2,3,a*1.3/z,b*1.3/z);
  // rings where drops meet the bay
  let d='';const P=[];for(let i=0;i<400&&P.length<20;i++){const x=rn()*W,y=rn()*H;if(g.at(x,y)<.4||away(x,y)<.8||B.isLand(...back(x,y))||!R.ok(x,y,20*z,14*z)||P.some(q=>hypot(q[0]-x,q[1]-y)<46*z))continue;P.push([x,y]);for(const r of[5,10])d+=`M${xy([x-r*z,y])}a${f(r*z)} ${f(r*.7*z)} 0 1 0 ${f(r*2*z)} 0a${f(r*z)} ${f(r*.7*z)} 0 1 0 ${f(-r*2*z)} 0`}if(P.length)under.push(k.anim(C.boxed(P,14*z,path(d,'#fff',1.7)),'pulse',{t:3}))}
 if(w=='snow'){const g=area([...pl.rain,...pl.deck.slice(0,3)],{seed:9});falls(g,.3,ml(74,48,s.amt),ml(50,36,s.amt),(x,y)=>{const q=(3.5+rn()**2*6.5)*z,t=rn()*60*RAD;return[0,1,2].map(i=>{const c=cos(t+i*TAU/6)*q,e=sin(t+i*TAU/6)*q;return`M${xy([x-c,y-e])}L${xy([x+c,y+e])}`}).join('')},Q.flake,2,10,vx*(12+60*wd)+8,34+vy*20*wd,3)}
 // sea fog lies on the water and spills over the coast: v is a small blurred picture of where the water is
 if(w=='fog'){const u=6,a=k.canvas((W+80)/u,(H+80)/u),q=a.getContext('2d'),im=q.createImageData(a.width,a.height),n=C.noise(8),aw=a.width,ah=a.height;let v=new Float32Array(aw*ah);for(let j=0;j<ah;j++)for(let i=0;i<aw;i++)v[j*aw+i]=B.isLand(...back(i*u-40,j*u-40))?0:1;
  for(let m=0;m<6;m++){const t=v,d=m&1?aw:1,e=5;v=new Float32Array(aw*ah);for(let o=0;o<aw*ah;o++){let b=0;for(let x=-e;x<=e;x++)b+=t[lim(o+x*d,0,aw*ah-1)];v[o]=b/(e*2+1)}}
  const c=[1,3,5].map(i=>parseInt(mix(dawn?s.rise?'#fff1ea':'#fff0de':'#fbfcfc','#8c98b8',night?.42:0).slice(i,i+2),16));
  for(let o=0;o<aw*ah;o++){const x=o%aw*u-40,y=(o/aw|0)*u-40,b=v[o]*1.15+.34*C.fbm(n,x/150/z,y/80/z,3)+.05;im.data.set([...c,255*ease((b-.26)/.55)*.88],o*4)}q.putImageData(im,0,0);
  out.push(k.top(C.creep(k.image(a,-40,-40,aw*u,ah*u),(14+vx*8)*z,(4+vy*6)*z,38),1));
  // thin layers drift through it; the bridge towers stand out of it
  const P=[[],[]],D=['',''];for(let y=20*z;y<H;y+=17*z)for(let x=0;x<W;x+=64*z){const X=x+rn()*50*z,l=(18+rn()*34)*z,i=rn()<.5?0:1;if(v[lim(((y+40)/u|0)*aw+((X+40)/u|0),0,aw*ah-1)]<.55||away(X,y)<.8||away(X+l,y)<.8||rn()<.3)continue;P[i].push([X,y],[X+l,y]);D[i]+=`M${f(X)} ${f(y)}h${f(l)}`}
  D.forEach((d,i)=>P[i].length&&out.push(C.drift(C.boxed(P[i],10*z,path(d,night?'#dfe6f4':'#8796ad',1.9,rd+' opacity=".7"')),(i?-30:30)*z,0,17,i*8)));
  top+=towers;pl.signs.forEach(q=>top+=C.sign('fog',...q,13*z,Q.fog,1,2.8*z))}
 // thunderstorms: a line of thunderclouds drawn in the sheet's own blue, one in front of the other, in a dashed area with a label that says what it is; ahead of it runs its gust front
 if(w=='storm'){top+=`<path d="${k.poly(pl.box)}" fill="${Q.b}" fill-opacity=".10"/>`+path(k.poly(pl.box),Q.rim,5)+path(k.poly(pl.box),Q.i,2.4,`stroke-dasharray="${f(13*z)} ${f(7*z)}"`);
  const side=vx<-.25?-1:1,tone=Q.cb.map((c,i)=>night?mix(c,'#3a4a80',.42-.04*i):dawn?mix(c,s.rise?'#ffc9b8':'#ffc890',.42-.09*i):c),flat=V.wide&&pl.cells[0][3]<24*z,CB=pl.cells.map(([x,y,a,b],i)=>{const v=(flat?70*z:min(a*2.9,(W-x)*1.9+40*z)),h=v*(flat?.62:.78);return C.thunder('ct'+i,x,y+(flat?b*.5:b*.9),v,h,{side,tone,ink:'#1f3a60',drop:Q.drop,edge:'#1f3a60',core:'#fffdf0',lw:(flat?1.1:1.7)*z,seed:12+i*3,fork:i%2?-.11:.12,fall:flat?.3:.40})});
  CB.forEach((q,i)=>top+=q.body+(i%2?'':q.bolt()));
  {const[x,y]=pl.sig,a=58*z,o={halo:0,w:700,ink:Q.i};top+=rect(x-a,y-19*z,a*2,40*z,`fill="#fffaf0" ${ln(Q.i,1.8)}`)+T(x,y-3*z,'TS LINE',{...o,size:15,gap:1})+T(x,y+13*z,'EXAMPLE',{...o,size:14,gap:1})}
  const l=C.bend(pl.front,10*z),m=l.map((q,i)=>{const a=l[max(0,i-1)],b=l[min(l.length-1,i+1)],h=hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/h,-(b[0]-a[0])/h]});let d='';l.forEach((q,i)=>{if(i%5!=2||i>l.length-3)return;const c=l[i+1],b=l[i-1],n=m[i];d+=`M${xy(b)}L${xy([q[0]-n[0]*11*z,q[1]-n[1]*11*z])}L${xy(c)}Z`});
  out.push(C.creep(C.boxed(l,20*z,path(cv(l),Q.rim,7,'opacity=".7"')+path(cv(l),Q.b,3)+`<path d="${d}" fill="${Q.b}"/>`),-7*z,2*z,11));
  // two of the clouds take turns to light up from inside, together with their bolts
  if(!s.calm)[1,CB.length-1].forEach((n,i)=>{const[x,y,r]=CB[n].spot,e=r*1.2;out.push(...C.beacon(C.boxed([[x,y]],r*2.4,disc(x,y,e,`fill="url(#ctl${i})"`)+CB[n].bolt(),{defs:k.rg('ctl'+i,[[0,'#fffdf4',.9],[.45,'#e9f0ff',.42],[1,'#d6e4ff',0]])}),9,i?[[4.6,5.3]]:[[0,.4],[.8,1.5]]))});
  const[X,Y,b,h]=pl.hold;top+=rect(X-b*z,Y-h*z,b*2*z,h*2*z,`rx="${f(h*z)}" fill="none" ${ln(Q.b,1.8)}`)}
 // a strong wind: white crests on the water
 if(s.wind>=18&&w!='fog'){const P=[[],[]],D=['',''],n=ml(46,34,wd);for(let y=0;y<H;y+=n*z)for(let x=0;x<W;x+=n*1.2*z){const a=x+rn()*n*z,b=y+rn()*n*z,i=rn()<.5?0:1;if(away(a,b)<.8||[[0,0],[16,0],[-16,0],[0,16],[0,-16]].some(([c,d])=>B.isLand(...back(a+c*z,b+d*z)))||!R.ok(a,b,16*z,16*z))continue;const c=(8+rn()*7)*z;P[i].push([a,b]);D[i]+=`M${xy([a-vy*c-vx*5*z,b+vx*c-vy*5*z])}Q${xy([a+vx*6*z,b+vy*6*z])} ${xy([a+vy*c-vx*5*z,b-vx*c-vy*5*z])}`}
  D.forEach((d,i)=>P[i].length&&under.unshift(C.drift(C.boxed(P[i],22*z,path(d,Q.sho,4.2,rd+' opacity=".45"')+path(d,'#fff',2.4,rd)),vx*46*z,vy*46*z,4.4,i*2.2)))}
 top+=box+C.station(...pl.plot,s,{ink:Q.i,paper:'#fffaf0',r:12*z,len:52*z,lw:2.6*z,nums:true,size:19*z,hot:Q.warn,halo:Q.rim});
 if(up&&(night||w=='storm'))out.push(C.lift(L,p.words.slice(4,8),Q.paper,night?.46:.34,26));else if(V.tab&&night)out.push(C.lift(L,[[0,p.Y(340),p.words[1][2],p.words[1][3]],p.words[2],p.words[3]],Q.paper,.34,30*z));
 out.push(k.full(L,`<g mask="url(#ctq)">${top}</g>`));
 /* night: runway lights, and the airport's turning light, white and green */
 const spot=(x,y,r,c,a)=>k.part(x-r,y-r,r*2,r*2,null,{css:`background:radial-gradient(closest-side,rgba(${c},${a}),rgba(${c},${a*.35}) 40%,transparent)`});
 if(night||w=='fog'||w=='storm'){const e=['','',''],dot=(i,a,b)=>{e[i]+=`M${xy([a,b])}h.1`},lit=night?1:.75;for(const b of[-42,42]){const x0=b<0?-116:-92;for(let a=0;a<=220;a+=13)dot(0,x0+a,b-6),dot(0,x0+a,b+6)}for(let b=-60;b<100;b+=13)dot(0,-76,b),dot(0,-64,b);
  // approach lights, only for the runways in use
  const ap=head==280?[[104,-42,1,0],[128,42,1,0]]:head==100?[[-116,-42,-1,0],[-92,42,-1,0]]:head==190?[[-70,-62,0,-1]]:[[-70,102,0,1]];for(const[a,b,u,v]of ap){for(let i=1;i<8;i++)for(const o of i==4?[-10,-5,0,5,10]:[-2.5,2.5])dot(1,a+u*i*9+v*o,b+v*i*9+u*o);for(const o of[-6,-2,2,6])dot(2,a+v*o,b+u*o)}
  const r=230*Z;out.push(k.part(at[0]-r,at[1]-r,r*2,r*2,`<g transform="rotate(10)" fill="none" ${rd} opacity="${lit}">${night?'<ellipse rx="190" ry="140" fill="url(#cta)"/>':''}<path d="${e[0]}" stroke="#ffcf70" stroke-width="5" opacity=".35"/><path d="${e[0]}" stroke="#fffbe6" stroke-width="2"/><path d="${e[1]}" stroke="#ffffff" stroke-width="8" opacity=".3"/><path d="${e[1]}" stroke="#ffffff" stroke-width="3.2"/><path d="${e[2]}" stroke="#35e08a" stroke-width="3.2"/></g>`,{vb:`${-230} ${-230} 460 460`,defs:k.rg('cta',[[0,'#ffe2a8',.3],[.6,'#ffd08a',.12],[1,'#ffc070',0]])}));
  if(night){const[x,y]=map(loc(128,-66));out.push(...C.beacon(spot(x,y,64*z,'255,253,240',.95),10,[[0,.8]]));if(!s.calm)out.push(...C.beacon(spot(x,y,64*z,'60,240,150',.95),10,[[5,5.8]]))}}
 /* the wind sock on the field: it stands out straight at 17 mph */
 {const[x,y]=map(loc(-16,72)),q=lim(s.wind/17,.24,1),l=36*z*q;let d='';for(let i=0;i<5;i++){const a=i/5*l,b=(i+1)/5*l,u=(6-.66*i)*z,v=(5.34-.66*i)*z;d+=`<path d="M${f(a)} ${f(-u)}L${f(b)} ${f(-v)}V${f(v)}L${f(a)} ${f(u)}Z" fill="${i%2?'#fff':'#f0641e'}"/>`}
  const e=k.part(x-46*z,y-46*z,92*z,92*z,`<g transform="translate(${f(46*z)} ${f(46*z)}) rotate(${f(atan2(vy,vx)/RAD)})"><path d="M0 ${f(-6*z)}L${f(l)} ${f(-2.7*z)}V${f(2.7*z)}L0 ${f(6*z)}Z" ${ln(Q.i,2)} stroke-linejoin="round"/>${d}<circle r="${f(2.8*z)}" fill="${Q.i}"/></g>`);out.push(s.wind<3?e:k.anim(e,'sway',{t:ml(4,1.5,wd),a:ml(5,3,wd)}))}
 /* the aircraft: jets that come in one behind another, or wait in a loop while a storm is near, and a small plane on the shore route */
 const pic=(b,w)=>k.part(0,0,w,w,b,{vb:'0 0 60 60',css:'transform-origin:50% 50%;'}),ol=`stroke="${Q.i}" stroke-width="2.2" stroke-linejoin="round"`,jet=`<path d="M30 3C33 3 34.4 8 34.4 14V22L57 38V43L34.4 36V47L42 53V56.5L30 53.5L18 56.5V53L25.6 47V36L3 43V38L25.6 22V14C25.6 8 27 3 30 3Z" fill="#fff" ${ol}/><path d="M41 26V33H45V29ZM19 26V33H15V29Z" fill="${Q.i}"/><path d="M28.2 44H31.8V54H28.2Z" fill="${Q.m}"/><path d="M27 9Q30 6 33 9L32.6 12H27.4Z" fill="#33506b"/>`+(night?'<circle cx="4" cy="40" r="4" fill="#ff4a4a"/><circle cx="56" cy="40" r="4" fill="#3fe07a"/><circle cx="30" cy="5" r="4.5" fill="#fffbe0"/>':'');
 if(w=='storm'){const[X,Y,b,h]=pl.hold,l=[];for(const[c,a0]of[[b-h,-90],[h-b,90]])for(let a=0;a<=180;a+=30)l.push([X+(c+cos((a0+a)*RAD)*h)*z,Y+sin((a0+a)*RAD)*h*z]);l.push(l[0]);for(let i=0;i<3;i++){const[st,e]=C.follow(pic(jet,28*z),28*z,28*z,l,{t:48,rest:i/3+.04,off:i*16});st.textContent=st.textContent.replace(/;opacity:[01]/g,'');out.push(st,e)}}
 else{const l=C.bend(pts(pl.land[head/10]),14*z),n=up?4:3,t=n*24;for(let i=0;i<n;i++)out.push(...C.follow(pic(jet,30*z),30*z,30*z,l,{t,rest:.14+i*.74/n,off:t*i/n}));
  const v=lim(1-s.wind/90,.6,1);out.push(...C.follow(pic(`<path d="M30 5C33 5 34 9 34 14V18H56V26L34 27L32.6 45H40V50H20V45H27.4L26 27L4 26V18H26V14C26 9 27 5 30 5Z" fill="#fff" ${ol}/><path d="M4 18H13V26.4L4 26ZM56 18H47V26.4L56 26Z" fill="${Q.m}"/><path d="M20 6H40" stroke="${Q.i}" stroke-width="2"/>`+(night?'<circle cx="5" cy="22" r="4" fill="#ff4a4a"/><circle cx="55" cy="22" r="4" fill="#3fe07a"/>':''),30*z),30*z,30*z,C.bend(pl.route,14*z),{t:120/v,rest:up?.55:.5}))}
 return[ground,k.top(k.image(strip,0,0,W,strip.height/gz),1),...under,k.top(k.full(L,`<g mask="url(#ctq)">${sv}${nm}</g>`,C.quiet('ctq',Wd,L,.22,28)),1),...out]}});
})();
