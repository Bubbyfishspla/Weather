// IFR enroute: the low-altitude chart for flying on instruments. White paper with no land on it, only the roads of the sky: beacons with their compass rings, airways from one to the next, fixes, heights and miles.
// One route is marked with a green highlighter, as a pilot does it, and a small twin flies along it. The weather is drawn over it in fine line, the way pilots' weather charts show it. Every name, number and frequency is made up.
(()=>{
const C=SCN.kit.carto,{ml,lim,ease,xy}=C,{f}=SCN.kit,RAD=Math.PI/180,T=C.text,hyp=Math.hypot;
/* ---- colours ---- */
// i black ink, b blue, g the green of the rings, n brown, mk the marker, sea and dry the two faint tints
const INK={paper:'#fafbf8',i:'#15232e',b:'#0b5ea6',g:'#00745e',n:'#8a5a2c',mk:'#3fdc9a',sea:'#e8f2f8',shore:'#7fa9c4',dry:'#f1e6d3',grid:'#8ba0ae',big:'#d9cfbd',red:'#c2261f',ice:'#1f6fb5',wet:'#33628f',mist:'#6a3f9c',cloud:'#4b6a80',turb:'#9a5a12',wind:'#2c6f93'};
const MORSE={Q:'--.-',D:'-..',W:'.--',P:'.--.',Y:'-.--',X:'-..-',L:'.-..'};

/* ---- where things stand ---- */
// z is the scale of the marks. vor: beacons [x, y, ring, name, frequency, code, middle of the data box from the beacon]. ways: airways [number, ink, points]. route: the marked way.
// fix: points along a leg [number of the leg, 0 to 1 along it, name, 1 when it is one to report at, side of its name, extra marks: h holding pattern, d distance arrow, x height flag]. port: airports [x, y, kind, lines of words, where they stand].
// bound: the edge between two control centres. area: airspace kept for the military. coast: a shore, land above it. dry: shapes without control. mora: safe height for a whole square of the grid. zone: the edge of a time zone. cop: the point on a leg where one beacon is given up for the next.
function plan(L,p,s){const{W,H,u}=L,Y=p.Y,hot=s.temp>99||s.temp<-9,q=(x,y,...o)=>[x,Y(y),...o],m=l=>l.map(v=>q(...v)),px=W*u;
 /* computers: the big ring stands in the gap between the temperature and the sun's arc; the route comes down through it, runs along the free strip and goes down the right margin */
 if(L.wide){const z=1/u,G=p.open.gap,g=(G[0]+G[2])/2,mw=p.open.left[2],l=mw/2,r=(p.open.rim[0]+W)/2,e=p.words[3][2],a=(o,x,y,...v)=>[o+x*z,Y(y),...v],A=(o,v)=>v.map(q=>a(o,...q)),h=lim(mw/2-22*z,1,54*z),t=lim(mw/136/z,.35,1.6),bare=mw<96*z,
   D=a(g,0,196,Math.min(122*z,(G[2]-G[0])/2-14*z)),K=a(e,136,452,30*z),B=a(r,0,432,h),P=a(l,0,476,h),d=D[2]/z;
  return{z,vor:[[...D,'DUNMARROW','114.9','QDW',[Math.min(d,(G[2]-G[0])/2/z-70),d+11]],[...K,'PELLORY','110.6','QPL',[84,-54]],[...B,'WIXOMBE','116.3','QWX',bare?null:[0,h/z+36]],[...P,'TARNLEE','112.8','QXL',bare?null:[0,h/z+36]]],
   ways:[['V 812','i',[a(g,-130,-60),D,K,B,[r+10*z,H+60]]],['V 867','i',[[-40*z,Y(560)],P,D,a(g,190,-60)]],['V 840','i',[a(l,22*t,-40),P,[l-14*t*z,H+60]]],['T 941','b',[a(G[0],30,-60),a(G[0],44,470),[e-60*z,H+60]]],['T 903','b',[a(K[0],-10,-60),K,[e+150*z,H+60]]]],
   route:[a(g,-130,-60),D,K,B,[r+10*z,H+60]],rest:[2,.25],
   fix:[[2,.52,'ZUVOB',1,1,'d'],[3,.30,'KIQOM',0,1,''],[7,.68,'YOQEZ',0,1,'h'],[8,.30,'GIBWO',0,1,'']],
   port:[a(e,300,482,'b',['HOBLYN','1214 L 72'],[52,-9]),...bare?[]:[a(l,36*t,660,'g',['Tansy','4186 48'],[0,24]),a(r,-37*t,676,'n',['Oxcote','1509 31'],[0,24])]],ils:[...a(e,300,482),-86,84],
   plot:bare?a(G[2],-40,134):a(r,-10,300),len:bare?36:42,bound:[a(0,-20,262),a(l,30,238),a(l,110,250),a(G[0],-70,226),a(G[0],16,120),a(G[0],22,-60)],names:[['CORVANE',.10,1],['MERIDEW',.10,-1]],
   area:bare?[]:[a(r,-60*t,84),a(r,-10*t,64),[W+30*z,Y(64)],[W+30*z,Y(222)],a(r,-52*t,212),a(r,-64*t,150)],an:['LYNX 3','MOA','8000 – 180'],
   coast:[a(0,-60,770),a(l,0,756),a(l,120,800),a(g,-60,850),a(g,200,880),a(e,240,840),a(r,-100,790),a(r,0,806),a(W,80,770)],
   dry:[[a(0,-60,540),a(0,20,548),a(l,10,600),a(l,18,680),a(0,20,730),a(0,-60,740)],[a(g,120,-60),a(g,150,10),a(g,220,40),a(g,330,30),a(g,380,-60)],[a(W,60,560),a(W,-20,580),a(r,-20*t,640),a(r,0,730),a(W,60,760)]],
   mora:[],zone:[a(r,-130*t,800),a(r,0,782),[W+40*z,Y(806)]],cop:[3,.6],remote:null,
   clouds:[bare?a(G[0],62,140,32*z,40*z):a(G[2],-44,130,46*z,44*z),a(l,34*t,748,54*z,36*z),a(r,38*t,590,42*z,38*z),a(l,-30*t,56,48*z,34*z),a(r,-34*t,790,40*z,34*z)],deck:[a(g,20,150,430*z,190*z),a(l,-20,330,210*z,170*z),a(r,0,330,330*z,190*z),a(r,20,800,240*z,120*z),a(l,0,840,180*z,90*z)],
   rain:[a(g,70,220,210*z,150*z),a(e,230,440,290*z,80*z),a(r,0,440,150*z,210*z),a(l,-20,330,120*z,130*z),a(l,0,700,110*z,110*z)],cells:[a(r,0,560,62*z,84*z),a(G[2],-46,170,50*z,66*z),a(e,330,450,80*z,30*z)],
   warn:[a(r,-62*t,476),a(r,40*t,462),[W+20*z,Y(480)],[W+20*z,Y(744)],a(r,-54*t,752)],mist:[a(l,0,520,120*z,280*z),a(e,230,440,340*z,72*z),a(g,40,220,230*z,120*z),a(r,0,600,150*z,260*z)],ice:[a(g,90,210,170*z,130*z),a(e,260,440,220*z,60*z),a(r,0,480,130*z,190*z)],
   jet:[...a(g,0,212),330],turb:[a(e,250,440,230*z,50*z),a(l,0,540,90*z,130*z)],
   tag:[a(G[2],-45,120),a(G[2],-45,226),a(G[2],-44,262),a(l,36*t,776),a(l,-30*t,80),a(r,34*t,610),a(e,300,400),a(l,36*t,330)],sig:a(G[2],-44,254),signs:[a(l,38*t,300),a(r,34*t,640),a(G[2],-45,216),a(l,36*t,744),a(G[2],-45,96),a(l,-34*t,640),a(r,-36*t,600),a(l,-34*t,60)]}}
 /* tablets held upright: the big ring stands behind the sun's arc, and the route runs along the free row beside the first heading */
 if(px>760){const z=1.02/u,big=px>=1000,A=p.arc[0],a=(x,y,...v)=>[x*W,Y(y),...v],D=[A,Y(214),112*z],K=a(big?.42:.64,524,20*z),P=a(big?.30:.30,524,20*z),B=big?a(.80,1122,46*z):a(.36,828,20*z),gx=(312/u+A-p.arc[2])/2,i=v=>v*z;
  return{z,vor:[[...D,'DUNMARROW','114.9','QDW',[i(-6)/z,42]],[...K,'PELLORY','110.6','QPL',null],[...P,'WIXOMBE','116.3','QWX',null],[...B,'TARNLEE','112.8','QXL',big?[0,74]:null]],
   ways:[['V 812','i',[a(-.05,540),P,K,D,a(.93,-60)]],['V 867','i',[a(.60,-60),D,a(1.05,300)]],['V 840','i',[a(.38,-60),big?a(.40,410):a(.43,410),K,B,a(big?.70:.30,1460)]],['T 941','b',[a(1.05,big?1085:806),B,big?a(-.05,860):a(-.05,842)]]],route:[a(-.05,540),P,K,D,a(.93,-60)],rest:[1,big?.5:.3],
   fix:[...big?[]:[[1,.5,'ZUVOB',1,1,'']],[7,.5,'YOQEZ',0,1,'']],port:big?[a(.60,1126,'b',['HOBLYN','1214 L 72'],[0,32]),a(.93,1130,'g',['Tansy','4186 48'],[0,24])]:[a(.60,850,'b',['HOBLYN','1214 L 72'],[52,-9]),a(.88,850,'g',['Tansy','4186 48'],[-48,-9])],ils:big?[...a(.60,1126),62,90]:[...a(.60,850),-88,84],
   plot:[gx+12*z,Y(160)],bound:[a(-.05,440),a(.3,410),a(.62,412),a(1.05,380)],names:[],area:[],an:[],coast:[a(-.1,big?1240:880),a(.2,big?1230:864),a(.5,big?1262:880),a(.8,big?1250:868),a(1.1,big?1270:884)],
   dry:[[a(-.1,-60),a(.22,-60),a(.18,30),a(.08,84),a(-.1,96)],[a(1.1,110),a(.95,130),a(.92,230),a(.96,320),a(1.1,340)]],mora:[],remote:null,
   clouds:[[gx+24*z,Y(270),70*z,38*z],a(.84,120,86*z,42*z),a(.50,524,80*z,20*z)],deck:[a(.75,190,330*z,150*z),a(.4,524,300*z,50*z),a(.6,840,300*z,50*z)],rain:[a(.74,220,290*z,140*z),a(.55,524,280*z,40*z),a(.6,840,280*z,40*z)],cells:[a(.87,160,70*z,50*z),a(.60,270,48*z,40*z)],warn:[a(.62,110),a(.97,96),a(.98,328),a(.60,320)],
   mist:[a(.7,220,300*z,130*z)],ice:[a(.74,210,220*z,120*z)],jet:[A,Y(214),340],turb:[a(.76,230,190*z,90*z)],tag:[[gx+28*z,Y(268)],[gx+28*z,Y(300)],[gx+10*z,Y(300)],a(.92,290),a(.62,290),a(.92,120),a(.55,836)],sig:a(.90,300),signs:[a(.90,250),a(.60,270),a(.47,524),a(.76,836),[gx,Y(250)]]}}
 const D=hot?q(640,402,150):q(612,404,158),B=q(664,752,60),P=q(212,884,80);
 return{z:1,vor:[[...D,'DUNMARROW','114.9','QDW',[125,162]],[...B,'PELLORY','110.6','QPL',[82,-84]],[...P,'WIXOMBE','116.3','QWX',[-50,112]]],
  ways:[['V 812','i',[q(-40,1000),P,B,q(850,640)]],['V 867','i',[q(716,-40),D,B,q(666,1250),q(680,1800)]],['V 840','i',[q(860,268),D,P,q(150,1250),q(120,1800)]],['T 941','b',[q(414,-40),q(436,816),q(420,1250),q(470,1800)]]],
  route:[q(-40,1000),P,B,D,q(716,-40)],
  fix:[[1,.497,'ZUVOB',1,-1,'dh'],[1,.75,'KIQOM',0,1,'x'],[4,.575,'FEXUQ',1,1,''],[0,.42,'YOQEZ',0,1,''],[10,.34,'JUZQA',0,1,'']],
  port:[q(334,972,'b',['HOBLYN','1214 L 72'],[0,32]),q(752,724,'g',['Tansy','4186 48'],[0,24]),q(48,806,'n',['Oxcote','1509 31'],[6,24])],ils:[334,Y(972),50,100],
  plot:q(566,958),bound:m([[-20,716],[250,652],[566,668],[830,606]]),names:[['CORVANE',.17,1],['MERIDEW',.17,-1],['CORVANE',.62,1],['MERIDEW',.62,-1]],
  area:m([[728,884],[850,850],[850,1040],[704,1040],[704,960]]),an:['LYNX 3','MOA','8000 – 180'],
  coast:m([[-60,1096],[60,1088],[150,1112],[240,1182],[330,1206],[430,1192],[520,1220],[600,1290],[700,1300],[860,1262]]),
  dry:[m([[-60,-60],[236,-60],[210,30],[150,96],[70,120],[-60,132]]),m([[-60,690],[70,700],[124,760],[112,850],[60,900],[-60,930]]),m([[860,500],[790,506],[752,540],[748,600],[790,650],[860,660]])],mora:[q(82,786,'9'),q(503,1026,'4')],remote:q(186,740,'CORVANE','Tansy 127.35'),zone:m([[264,-40],[252,110],[216,240],[110,360],[-20,430]]),cop:[5,.31],
  // the weather, as patches [x, y, half width, half height], and where its lettering may stand
  clouds:[q(508,884,102,42),q(330,96,104,42),q(738,834,58,30),q(566,718,74,28),q(66,868,56,30)],deck:[q(400,840,330,170),q(720,560,150,170),q(120,720,160,90),q(600,120,260,90)],
  rain:[q(500,870,240,130),q(690,690,150,150),q(300,960,190,90),q(740,960,110,110)],cells:[q(580,836,122,54),q(692,874,54,50),q(462,902,44,32)],
  warn:m([[404,784],[640,742],[784,852],[742,1052],[420,1066],[352,930]]),mist:[q(260,890,300,150),q(600,960,250,110)],ice:[q(560,900,220,130),q(700,700,110,110)],jet:q(420,850,500),turb:[q(560,880,200,110)],
  tag:m([[560,1010],[250,1020],[600,870],[330,900],[560,800],[330,760],[100,1010],[740,820]]),top:q(722,829),sig:q(540,719),signs:m([[380,890],[500,800],[620,850],[270,760],[590,1010],[740,810],[60,1000],[420,1015]])}}

SCN.reg('chart-ifr',{build(k,s,L){
 const{W,H}=L,p=C.page(s,L),tab=!L.wide&&W*L.u>760;
 // panels hide what is behind them, so only the edges of the words count: on wide screens the strip beside the first heading is free, on tablets the rows between panels
 if(L.wide){const u=26/L.u,b=p.words.pop(),x=p.words[3][2],h=p.words[0];h[0]=p.words[1][0];h[2]=p.words[2][2];p.words.push([b[0]+u,b[1],x,H],[x,b[1]+54/L.u,b[2]-u,H])}else if(tab){const b=p.words.pop(),q=1/L.u,y=b[1]+50*q,big=W*L.u>=1000;p.words.push([0,b[1],195*q,y],[W-120*q,b[1],W,y],[0,y+10*q,W,p.Y(796)],[0,p.Y(806),195*q,p.Y(866)],...big?[[W*.54,b[1],W,p.Y(1062)],[0,p.Y(884),W*.52,H],[0,p.Y(1236),W,H]]:[[0,p.Y(884),W,H]])}
 const pl=plan(L,p,s),z=pl.z,Q={...INK},w=s.w,night=s.p=='night',dawn=s.p=='dawn',R=C.room(p.words);
 let ln='',nm='',mk='',gr=''; // still lines, the lettering over them, the marker under them, and what is printed faintest
 // by night the inks are deeper, so they hold on the dimmed paper
 if(night){Q.big='#7d8cb0';Q.grid='#5f7196';Q.b='#084a86';Q.g='#005a49';Q.n='#6f441c';Q.wind='#12425f'}
 const rim=night?'rgba(222,227,236,.8)':'rgba(250,251,248,.9)',box0=night?'#eef1f6':'#ffffff',o0={ink:Q.i,face:'cond',halo:rim,hw:4*z,w:600};
 const path=(d,st,w,o='')=>`<path d="${d}" fill="none" stroke="${st}" stroke-width="${f(w*z)}" ${o}/>`,disc=(x,y,r,a)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`,fil=(d,c,o='')=>`<path d="${d}" fill="${c}" ${o}/>`;
 // a leg between two points: at(d,h) is the point d along it and h to the side that reads as up; up is how far lettering along it is turned
 const leg=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=hyp(dx,dy),c=dx/n,e=dy/n,t=Math.atan2(e,c)/RAD,fl=t>90.5||t<=-89.5?-1:1;return{a,b,n,c,e,t,fl,up:fl<0?t+(t>0?-180:180):t,at:(d,h=0)=>[a[0]+c*d+e*h*fl,a[1]+e*d-c*h*fl],crs:Math.round(t+450)%360||360}};
 const rings=pl.vor.map(v=>[v[0],v[1],v[2]+8*z]);
 // is a box w by h, turned by t degrees, free? It is asked in small squares along its length.
 const sq=(x,y,w,h,t)=>{const n=Math.max(1,Math.ceil(w/h)),c=Math.cos(t*RAD),e=Math.sin(t*RAD),g=n>1?(w-h)/(n-1):0;return Array.from({length:n},(_,i)=>{const d=i*g-(n>1?(w-h)/2:0);return[x+c*d,y+e*d]})};
 const R0=C.room(p.words),onArc=(x,y,m)=>p.arc&&(Math.abs(y-p.arc[1])<m&&Math.abs(x-p.arc[0])<p.arc[2]+44||y<p.arc[1]&&Math.abs(hyp(x-p.arc[0],y-p.arc[1])-p.arc[2])<m);
 const free=(x,y,w,h,t=0,pad=2,edge=22)=>sq(x,y,w,h,t).every(([a,b])=>a>h*.6+12*z&&a<W-h*.6-12*z&&b>-20&&b<H&&R.ok(a,b,h,h,pad)&&(!edge||R0.ok(a,b,h,h,edge*z)&&!onArc(a,b,h/2+(h>40*z?22:8)*z))&&rings.every(r=>hyp(a-r[0],b-r[1])>r[2]+h/2));
 const take=(x,y,w,h,t=0)=>sq(x,y,w,h,t).forEach(([a,b])=>R.take(a,b,h,h));
 // a line of lettering turned by t whose middle is x,y
 const tl=(x,y,t,turn=0,o={})=>{const S=(o.size||15)*z,a=(turn+90)*RAD;nm+=T(x+Math.cos(a)*S*.35,y+Math.sin(a)*S*.35,t,{...o0,...o,size:f(S),turn,gap:(o.gap||0)*z})};
 const box=(x,y,w,h,t,st,o='')=>`<rect x="${f(-w/2)}" y="${f(-h/2)}" width="${f(w)}" height="${f(h)}" transform="translate(${xy([x,y])}) rotate(${f(t)})" fill="${box0}" stroke="${st}" stroke-width="${f(1.3*z)}" ${o}/>`;

 const legs=[];pl.ways.forEach(([n,c,P],j)=>P.slice(1).forEach((b,i)=>legs.push({...leg(P[i],b),way:n,ink:c,j,i})));

 // where the aircraft stands when nothing moves, kept free of lettering: [x, y, share of the way]
 const Lg=pl.route.slice(1).map((b,i)=>leg(pl.route[i],b)),len=Lg.reduce((a,l)=>a+l.n,0),[ri,rt]=pl.rest||[2,.3],rest=[...Lg[ri].at(Lg[ri].n*rt),(Lg.slice(0,ri).reduce((a,l)=>a+l.n,0)+Lg[ri].n*rt)/len];R.take(...rest,52*z,52*z);

 /* things with a place of their own */
 if(!L.wide&&!tab){R.boxes.push([0,p.Y(1386),W,H]);if(w=='storm')R.boxes.push([20,p.Y(488),500,p.Y(552)])} // on phones the next heading and its buttons stand there
 take(...pl.plot,132*z,126*z);take(...pl.note,136*z,14*z,pl.turn||0);if(pl.remote)R.take(pl.remote[0],pl.remote[1],104*z,44*z);pl.port.forEach(([x,y,c,t,[dx,dy]])=>{R.take(x,y,28*z,28*z);R.take(x+dx*z,y+(dy+7)*z,78*z,34*z)});pl.vor.forEach((v,i)=>{const w=(i?116:130)*z;v[6]&&R.take(lim(v[0]+v[6][0]*z,w/2+16*z,W-w/2-18*z),v[1]+v[6][1]*z,w,(i?42:50)*z)});

 /* airways, and over them the green marker: a broad stroke with darker edges and a few dry streaks */
 for(const c of'ib')ln+=path(legs.filter(l=>l.ink==c).map(l=>k.line([l.a,l.b])).join(''),Q[c],c=='i'?2:2.2);
 pl.route.slice(1).forEach((b,i)=>{const l=leg(pl.route[i],b),e=8*z,d=(h,g)=>k.line([l.at(-e-g,h*z),l.at(l.n+e+g,h*z)]);mk+=path(d(0,0),Q.mk,20,'opacity=".40"')+path(d(9,2)+d(-9,-2),Q.mk,2,'opacity=".55"')+path(d(3.4,-5)+d(-4.6,3),'#ffffff',1.2,'opacity=".28"')});

 /* the edge between two control centres: a blue line with square teeth */
 {const l=C.even(pl.bound,1,false),st=30*z;let d='';for(let i=0;i<l.length-1;i++){const q=l[i],n=l[i+1],m=hyp(n[0]-q[0],n[1]-q[1])||1,o=((i/st|0)%2?1:-1)*4*z,x=q[0]+(n[1]-q[1])/m*o,y=q[1]-(n[0]-q[0])/m*o;if(i%st<1||i%st>st-2||i%8==0)d+=(d?'L':'M')+xy([x,y])}ln+=path(d,Q.b,2,'stroke-linejoin="round"');
  const B=C.even(pl.bound,12*z,false);pl.names.forEach(([t,v,h])=>{const i=Math.round(v*(B.length-1)),a=B[i],b=B[Math.min(B.length-1,i+1)],l=leg(a,b),q=l.at(0,h*17*z);if(free(...q,t.length*13*z,16*z,l.up,0,6)){take(...q,t.length*13*z,16*z,l.up);tl(...q,t,l.up,{ink:Q.b,size:14,w:600,gap:4})}});B.forEach(q=>R.take(...q,12*z,12*z))}

 /* fixes: a triangle on the line and a name of five letters beside it */
 const tri=(x,y,r,full)=>`<path d="M${xy([x,y-r*1.1])}L${xy([x+r,y+r*.72])}L${xy([x-r,y+r*.72])}Z" fill="${full?Q.i:Q.paper}" stroke="${Q.i}" stroke-width="${f(1.8*z)}" stroke-linejoin="round"/>`;
 pl.fix.forEach(([i,t,name,full,side,x])=>{const l=legs[i],d=l.n*t,q=l.at(d);if(q[0]<14||q[0]>W-14||!R.ok(...q,16*z,16*z))return;R.take(...q,26*z,26*z);const c=l.at(d,side*30*z),v=Math.abs(l.e)>.75,X=v?q[0]+side*42*z:c[0],Yy=v?q[1]:c[1];
  if(x.includes('h')){const g=30*z,n=62*z,r=f(g/2),P=(a,b)=>xy(l.at(d-a,b)),s1=l.fl>0?0:1;ln+=path(`M${P(0,0)}A${r} ${r} 0 0 ${s1} ${P(0,g)}L${P(n,g)}A${r} ${r} 0 0 ${s1} ${P(n,0)}M${P(n*.42,g+5*z)}L${P(n*.6,g)}L${P(n*.42,g-5*z)}`,Q.i,1.7);take(...l.at(d-n/2,g/2+3*z),n+g,g,l.up)}
  ln+=tri(...q,8.5*z,full);if(x.includes('d')){const a=l.at(d+13*z),b=l.at(d+34*z),P=(m,n)=>xy(l.at(d+m*z,n*z));ln+=path(`M${P(15,0)}L${P(31,0)}`,Q.paper,5)+path(`M${P(15,0)}L${P(31,0)}`,Q.i,1.5)+fil(`M${P(36,0)}L${P(27,4.6)}L${P(27,-4.6)}Z`,Q.i)}
  if(free(X,Yy,62*z,18*z,0,0,0)){R.take(X,Yy,62*z,18*z);tl(X,Yy,name,0,{size:15.5,w:700,gap:.6});if(x.includes('x')){const a=X-44*z;nm+=fil(`M${f(a-8*z)} ${f(Yy-9*z)}h${f(16*z)}v${f(11*z)}h${f(-16*z)}Z`,Q.i)+path(`M${f(a-8*z)} ${f(Yy-9*z)}v${f(20*z)}`,Q.i,1.6);tl(a,Yy-3.4*z,'X',0,{ink:Q.paper,halo:0,size:11,w:700})}}});

 /* course figures where each leg leaves a beacon, then its number in a box, the lowest heights to fly, and the miles */
 for(const v of pl.vor)for(const l of legs)for(const[e,d,b]of[[l.a,1,l.crs],[l.b,-1,(l.crs+180)%360]])if(e[0]==v[0]&&e[1]==v[1])for(const m of[27,42,58,76]){const h=l.at(d>0?v[2]+m*z:l.n-v[2]-m*z,11*z);if(m*z+v[2]<l.n*.7&&free(...h,30*z,14*z,l.up,0,.01)){take(...h,30*z,14*z,l.up);tl(...h,String(b||360).padStart(3,'0'),l.up,{ink:Q[l.ink],size:13.5});break}}
 const T0=[.5,.45,.55,.4,.6,.35,.65,.3,.7,.25,.75,.2,.8,.15,.85,.1,.9],spot=(l,w,h,off=0)=>{for(const t of T0){const q=l.at(l.n*t,off);if(free(...q,w,h,l.up,0))return[...q,l.n*t]}};
 legs.forEach((l,i)=>{const c=Q[l.ink],q=spot(l,54*z,44*z);if(q){take(q[0],q[1],84*z,44*z,l.up);nm+=box(q[0],q[1],48*z,17*z,l.up,c);tl(q[0],q[1],l.way,l.up,{ink:c,halo:0,w:700,size:13.5});tl(...l.at(q[2],18*z),[52,60,47,71,55,64][i%6]+'00'+(l.ink=='b'?'G':''),l.up,{ink:c,size:15.5,w:700});tl(...l.at(q[2],-17.500*z),'*'+[41,46,38,59,42,50][i%6]+'00',l.up,{ink:c,size:13})}
  const d=spot(l,28*z,18*z);if(d){take(d[0],d[1],28*z,18*z,l.up);nm+=box(d[0],d[1],26*z,16*z,l.up,c);tl(d[0],d[1],Math.round(l.n/7.4/z),l.up,{ink:c,halo:0,size:13.5,w:600})}});

 /* where one beacon is given up for the next: the line steps aside and back */
 if(pl.cop){const l=legs[pl.cop[0]],d=l.n*pl.cop[1],P=(m,n)=>xy(l.at(d+m*z,n*z)),e=`M${P(-11,-9)}L${P(0,-9)}L${P(0,9)}L${P(11,9)}`;if(free(...l.at(d),24*z,24*z,0,0,0)){take(...l.at(d),30*z,30*z);ln+=path(e,Q[l.ink],1.9,'stroke-linejoin="round"')}}
 /* the edge of a time zone: a line of dots with the hours on each side */
 if(pl.zone){const B=C.bend(pl.zone,9*z);gr+=path(B.map(q=>`M${xy(q)}h.1`).join(''),Q.cloud,3.4,'stroke-linecap="round"');for(const[t,h]of[['+6=UTC',-1],['+7=UTC',1]])for(let i=2;i<B.length-1;i++){const l=leg(B[i-1],B[i+1]),q=l.at(9*z,h*14*z);if(q[1]>58*z&&free(...q,56*z,14*z,l.up,0,14)){take(...q,56*z,14*z,l.up);tl(...q,t,l.up,{ink:Q.cloud,size:11.5,w:600});break}}B.forEach(q=>R.take(...q,8*z,8*z))}

 /* airports: a ring with its star; blue and green have a way down on instruments, brown has none. The feather is the beam that leads to the runway. */
 {const[x,y,a,n]=pl.ils,P=(d,h)=>xy([x+Math.sin(a*RAD)*d*z+Math.cos(a*RAD)*h*z,y-Math.cos(a*RAD)*d*z+Math.sin(a*RAD)*h*z]);ln+=fil(`M${P(16,0)}L${P(n,-9)}L${P(n-10,0)}Z`,Q.b,'opacity=".85"')+path(`M${P(16,0)}L${P(n,-9)}L${P(n-10,0)}L${P(n,9)}Z`,Q.b,1.5,'stroke-linejoin="round"');take(...P(n/2,0).split(' ').map(Number),n*z,20*z,a-90)}
 pl.port.forEach(([x,y,c,t,[dx,dy]])=>{const st=Array.from({length:10},(_,i)=>{const a=(i*36-90)*RAD,q=(i%2?2.7:6.8)*z;return[x+10*z+Math.cos(a)*q,y-10*z+Math.sin(a)*q]});ln+=disc(x,y,(c=='b'?9:7.500)*z,`fill="${Q.paper}" stroke="${Q[c]}" stroke-width="${f((c=='b'?4:3)*z)}"`)+(c=='n'?'':`<path d="${k.poly(st)}" fill="${Q[c]}" stroke="${Q.paper}" stroke-width="${f(2*z)}" paint-order="stroke"/>`);
  t.forEach((v,i)=>tl(x+dx*z,y+(dy+i*15.5)*z,v,0,{ink:Q[c],size:i?13.5:15.5,w:i?600:700}))});

 /* airspace kept for the military: brown, with its hatched edge inside */
 if(pl.area.length){const A=C.even([...pl.area,pl.area[0]],7*z,false);let d='';A.forEach((q,i)=>{const n=A[Math.min(A.length-1,i+1)],m=A[Math.max(0,i-1)],h=hyp(n[0]-m[0],n[1]-m[1])||1,a=(n[0]-m[0])/h,b=(n[1]-m[1])/h;d+=`M${xy(q)}l${f((-b*9+a*5)*z)} ${f((a*9+b*5)*z)}`});gr+=fil(k.poly(pl.area),Q.dry,'opacity=".35"');ln+=path(d,Q.n,1.1,'opacity=".8"')+path(k.poly(pl.area),Q.n,1.8);
  const x=pl.area.reduce((a,q)=>a+Math.min(W-8,q[0]),0)/pl.area.length+4*z,y=pl.area.reduce((a,q)=>a+q[1],0)/pl.area.length;pl.an.forEach((t,i)=>tl(x,y+(i-1)*18*z,t,0,{ink:Q.n,size:i==2?13:15.5,w:700}));R.take(x,y,90*z,64*z)}

 /* beacons and their compass rings, each with its box: name, frequency, code, and the code as the dots and dashes you hear */
 pl.vor.forEach(([x,y,r,name,fr,id,at],i)=>{const g=Q.g,big=i==0,hx=q=>[0,1,2,3,4,5].map(i=>[x+Math.cos(i*60*RAD)*q*z,y+Math.sin(i*60*RAD)*q*z]);
  ln+=disc(x,y,r,`fill="none" stroke="${g}" stroke-width="${f((big?1.6:1.4)*z)}"`)+path(C.ticks(x,y,r,{every:big?1:5,len:big?[-5*z,-14*z,-20*z]:[-5*z,-9*z,-13*z]}),g,big?.7:1.1)+path(C.ticks(x,y,r,{every:big?5:10,len:big?[-10*z,-15*z,-21*z]:[-9*z,-9*z,-13*z]}),g,1.5);
  nm+=C.figures(x,y,r-(big?37:23)*z,{short:1,size:f((big?21:12.5)*z),w:700,ink:g,face:'sans',halo:rim,hw:3*z,skip:big?at&&at[1]*z<r?a=>a>90&&a<270&&a!=180:()=>false:r<40*z?()=>true:a=>a%90});
  ln+=path(`M${xy([x,y-r-16*z])}V${f(y-r)}M${f(x-5*z)} ${f(y-r-4*z)}L${xy([x,y-r-17*z])}`,g,1.4)+fil(`M${xy([x,y-r-17*z])}L${f(x+5*z)} ${f(y-r-4*z)}H${f(x)}Z`,g);
  if(big)ln+=disc(x,y,r+4.500*z,`fill="none" stroke="${g}" stroke-width="${f(.7*z)}"`)+disc(x,y,r*.46,`fill="none" stroke="${g}" stroke-width="${f(1.6*z)}" stroke-dasharray="${f(.1)} ${f(6*z)}" stroke-linecap="round"`);
  // the sign for the beacon itself: a six-sided box with three filled blocks
  const h=hx(big?13:10),b=(a,q)=>{const c=Math.cos(a*RAD),e=Math.sin(a*RAD),n=(big?11.3:8.700)*z,u=(big?6:4.600)*z,v=(big?7:5.500)*z;return k.poly([[n,-u],[n+v,-u],[n+v,u],[n,u]].map(([m,o])=>[x+c*m-e*o,y+e*m+c*o]))};
  nm+=`<path d="${k.poly(h)}" fill="${Q.paper}" stroke="${Q.i}" stroke-width="${f(1.8*z)}"/>`+fil(b(-90)+b(30)+b(150),Q.i)+disc(x,y,2.4*z,`fill="${Q.i}"`);
  if(!at)return;const bw=(big?126:112)*z,bh=(big?46:38)*z,e=3.4*z,X=lim(x+at[0]*z,bw/2+18*z,W-bw/2-20*z),Yy=y+at[1]*z;nm+=fil(`M${f(X-bw/2+e)} ${f(Yy+bh/2)}h${f(bw-e)}v${f(-bh+e)}h${f(e)}v${f(bh)}h${f(-bw)}Z`,Q.i)+box(X,Yy,bw,bh,0,Q.i);
  const S=big?15.5:13.5;tl(X,Yy-bh*.2,name,0,{halo:0,w:700,size:S,gap:.6});tl(X-bw/2+6*z,Yy+bh*.24,fr+' '+id,0,{halo:0,size:S-1.500,a:'start',w:600});let d='';[...id].forEach((c,i)=>{let a=X+bw/2-(big?37:35)*z;for(const e of MORSE[c]){const l=e=='-'?6.500:1.600;d+=`M${f(a)} ${f(Yy+bh*(.1+i*.14))}h${f(l*z)}`;a+=(l+2.600)*z}});nm+=path(d,Q.i,2)});

 if(pl.remote){const[x,y,a,b]=pl.remote,w=96*z,h=36*z,st=6*z;let d='';for(const[u,v,c,e]of[[x-w/2,y-h/2,1,0],[x+w/2,y-h/2,0,1],[x+w/2,y+h/2,-1,0],[x-w/2,y+h/2,0,-1]])for(let i=0,n=(c?w:h)/st;i<n;i++)d+=(d?'L':'M')+xy([u+c*i*st+(i%2?0:e*-2.6*z),v+e*i*st+(i%2?0:c*-2.6*z)])+'L'+xy([u+c*(i+1)*st+(i%2?0:e*-2.6*z),v+e*(i+1)*st+(i%2?0:c*-2.6*z)]);nm+=`<path d="${d}Z" fill="${Q.paper}" stroke="${Q.b}" stroke-width="${f(1.3*z)}"/>`;tl(x,y-7.500*z,a,0,{ink:Q.b,halo:0,size:13.5,w:700,gap:.8});tl(x,y+8*z,b,0,{ink:Q.b,halo:0,size:13})}
 nm+=C.station(...pl.plot,s,{r:11*z,ink:Q.i,paper:Q.paper,len:(pl.len||56)*z,nums:true,size:f(17*z),lw:2.4*z,halo:rim,hot:'#b3261e'});

 /* the weather takes the room that is left, so no name on the chart moves when it changes */
 const wx=weather(k,s,L,p,pl,Q,R,{path,disc,fil,o0,rim,night,leg,legs});

 /* small wind barbs in rows across the open places, the wind aloft at each point of the grid */
 {const n=C.noise(17),g=(L.wide?70:67)*z;for(let y=g*.5;y<H;y+=g)for(let x=g*.5;x<W;x+=g){if(!free(x,y,34*z,34*z,0,0,8)||legs.some(l=>C.near([l.a,l.b],x,y)<17*z))continue;const v=s.wind*(1.08+.2*n(y/260,x/260+4));if(v*C.KT<2.5){nm+=disc(x,y,4.5*z,`fill="none" stroke="${Q.wind}" stroke-width="${f(1.4*z)}"`);continue}nm+=C.barb(x+Math.sin(s.dir*RAD)*-14*z,y+Math.cos(s.dir*RAD)*14*z,s.dir+16*n(x/300,y/300),v,{len:30*z,ink:Q.wind,lw:1.6*z});R.take(x,y,34*z,34*z)}}

 /* faintest print: the grid with its minutes, and the safe height for a whole square of it */
 {const[gx,gy]=[W*.605,p.Y(1078)],t=-.013,st=L.wide?18*z:16.2*z;let d=`M${f(gx-gy*t)} -10L${f(gx+(H-gy)*t)} ${H+10}M-10 ${f(gy+gx*t)}L${W+10} ${f(gy-(W-gx)*t)}`;for(let i=-120;i<120;i++){const q=(i%10==0?11:i%5==0?7:4)*z,e=i*st;if(i&&gy+e>-20&&gy+e<H+20)d+=`M${f(gx+e*t-q)} ${f(gy+e)}h${f(q*2)}`;if(i&&gx+e>-20&&gx+e<W+20)d+=`M${f(gx+e)} ${f(gy-e*t-q)}v${f(q*2)}`}gr+=path(d,Q.grid,1,'opacity=".75"')}
 pl.mora.forEach(([x,y,t])=>gr+=T(x,y,t,{size:f(62*z),ink:Q.big,face:'sans',w:700,a:'end'})+T(x+2*z,y-20*z,'5',{size:f(35*z),ink:Q.big,face:'sans',w:700,a:'start'}));

 // the edge of the sheet is a scale of miles
 let edge='';{let d='',e='';const st=7.4*z,o=p.Y(60)%st;for(const[a,q]of[[0,1],[W,-1]]){d+=`M${f(a+q*10*z)} -5V${H+5}M${f(a+q*7.500*z)} -5V${H+5}`;for(let i=0;o+i*st<H;i++){const y=f(o+i*st);d+=`M${f(a+q*10*z)} ${y}h${f(q*(i%10==0?8:i%5==0?5:3)*z)}`;if((i/10|0)%2&&i%10==0)e+=`M${f(a+q*2.500*z)} ${y}h${f(q*5*z)}v${f(st*10)}h${f(-q*5*z)}Z`}}edge=fil(`M0 -5H${f(10*z)}V${H+5}H0ZM${W} -5H${f(W-10*z)}V${H+5}H${W}Z`,box0)+fil(e,Q.i,'opacity=".75"')+path(d,Q.i,.9)}

 const defs=C.quiet('ifq',p.words,L,.22,28),sh=C.bend(pl.coast,12);
 // How much light falls on a point when the lamp is held over the words: 1 on them, 0 far away, with no edge anywhere. calm(c,keep,soft) takes a tint down to keep (0 to 1) there.
 const loose=L.wide||tab?p.words.slice(1,4):p.words,lamp=soft=>{const u=8,c=k.canvas(W/u,H/u),q=c.getContext('2d'),im=q.createImageData(c.width,c.height),sx=W/c.width,sy=H/c.height;for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const x=(i+.5)*sx,y=(j+.5)*sy;let v=1;for(const[a,b,e,d]of loose){const h=hyp(Math.max(a-x,0,x-e),Math.max(b-y,0,y-d))/soft;v*=1-Math.exp(-h*h)}im.data[(j*c.width+i)*4+3]=255*(1-v)}q.putImageData(im,0,0);return c};
 const calm=(c,keep,soft)=>{const q=c.getContext('2d');q.save();q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-out';q.globalAlpha=1-keep;q.drawImage(lamp(soft),0,0,c.width,c.height);q.restore();return c};
 const small=fn=>{const c=k.canvas(W/4,H/4),q=c.getContext('2d');q.scale(c.width/W,c.height/H);fn(q);return c};
 const dusk=([a,b])=>hyp(W/2+(L.wide?(s.rise?1:-1)*W*.30:s.rise?20:68)-a,p.Y(L.wide?520:tab?300:860)-b);
 const ground=C.paint(L,x=>{x.fillStyle=Q.paper;x.fillRect(0,0,W,H);
  // a shape whose tint is strongest along its own edge and fades inward
  const vig=(P,base,c,w0,a)=>{const S=new Path2D(P);x.save();x.fillStyle=base;x.fill(S);x.clip(S);x.strokeStyle=c;x.lineJoin='round';for(let i=0;i<9;i++){x.lineWidth=w0*z*(1-i/9.5);x.globalAlpha=a;x.stroke(S)}x.restore()};
  for(const P of pl.dry)vig(k.curve(P,1),'rgba(236,220,194,.30)','#d3b184',76,.055);
  vig(k.curve(sh)+`L${W+80} ${H+80}L-80 ${H+80}Z`,Q.sea,'#8fb9d3',60,.05);x.strokeStyle=Q.shore;x.lineWidth=1.3*z;x.stroke(new Path2D(k.curve(sh)));
  // the big ring stands on a breath of green
  for(const[X,Z,r]of pl.vor){const g=x.createRadialGradient(X,Z,r*.3,X,Z,r);g.addColorStop(0,'rgba(0,150,110,0)');g.addColorStop(1,'rgba(0,150,110,.10)');x.fillStyle=g;x.beginPath();x.arc(X,Z,r,0,7);x.fill()}
  if(night)x.drawImage(calm(small(q=>{q.fillStyle='rgba(48,68,130,.56)';q.fillRect(0,0,W,H);const g=q.createRadialGradient(W*.46,H*.5,H*.1,W*.46,H*.5,H*.7);g.addColorStop(0,'rgba(40,56,112,0)');g.addColorStop(1,'rgba(30,44,100,.26)');q.fillStyle=g;q.fillRect(0,0,W,H)}),.26,130*z),0,0,W,H);
  if(night){const c=lamp(150*z),q=c.getContext('2d');q.globalCompositeOperation='source-in';q.fillStyle='rgba(255,240,212,.07)';q.fillRect(0,0,c.width,c.height);x.drawImage(c,0,0,W,H)}
  if(dawn){const a=s.rise?1:-1,o=[W/2+a*1500*z,-200*z],r0=dusk(o);
   x.drawImage(calm(small(q=>{const X=W/2+a*W*.5,g=q.createRadialGradient(X,H*.12,0,X,H*.12,H*.72),c=s.rise?'255,168,118':'255,140,66',v=/clear|partly/.test(w)?.66:.32;g.addColorStop(0,`rgba(${c},${v})`);g.addColorStop(.5,`rgba(${c},${v*.42})`);g.addColorStop(1,`rgba(${c},0)`);q.fillStyle=g;q.fillRect(0,0,W,H);for(let i=0;i<3;i++){q.fillStyle='rgba(74,92,168,.16)';q.beginPath();q.rect(-9,-9,W+18,H+18);q.arc(...o,r0+i*62*z,0,7);q.fill('evenodd')}}),.42,120*z),0,0,W,H)}});
 // the line between light and dark on the ground, and the two steps of twilight after it
 if(dawn){const a=s.rise?1:-1,ox=W/2+a*1500*z,oy=-200*z,r0=dusk([ox,oy]),P=(r,t)=>[ox-a*Math.cos(t)*r,oy+Math.sin(t)*r],c='#4a5aa0';for(let i=0;i<3;i++){const r=r0+i*62*z;let d='';for(let t=0;t<1.2;t+=.01)d+=(d?'L':'M')+xy(P(r,t));gr+=path(d,c,i?1.1:2.2,i?`stroke-dasharray="${i>1?`${2*z} ${6*z}`:`${9*z} ${6*z}`}"`:'');if(!i){let e='';for(let t=0;t<1.2;t+=9*z/r){const q=P(r,t),n=P(r+8*z,t+4*z/r);e+=`M${xy(q)}L${xy(n)}`}gr+=path(e,c,1.1)}}}
 /* by night the beacons and the marked way glow */
 const glow=[];if(night){mk=[58,51,44,38,32,27].map(v=>path(k.line(pl.route),'#c9ffe6',v,'opacity=".09" stroke-linejoin="round"')).join('')+mk.replaceAll(Q.mk,'#5dffbb');
  pl.vor.forEach(([x,y,r],i)=>{const e=r*1.35;glow.push(k.anim(k.top(k.el('scp',`left:${k.U(x-e)};top:${k.U(y-e)};width:${k.U(e*2)};height:${k.U(e*2)};background:radial-gradient(closest-side,rgba(226,255,242,.75),rgba(190,255,226,.30) 34%,rgba(170,255,220,.16) 66%,rgba(190,255,228,.62) 74%,rgba(150,255,210,.20) 82%,transparent)`),y-e<150),'pulse',{t:7,off:i*2.3}))})}

 /* the aircraft: a small twin seen from above, on its way along the marked route, turned a little into the wind */
 const tas=150,lean=Lg.reduce((a,l)=>a+l.n*Math.asin(lim(s.wind*Math.sin((s.dir-l.t-90)*RAD)/tas,-.4,.4))/RAD,0)/len,pw=64*z,o=`stroke="#15232e" stroke-width="1.5" stroke-linejoin="round"`;
 const body=`<path d="M34 3.500C37 3.500 38.600 9 38.600 17L38 44L36 60H32L30 44L29.400 17C29.400 9 31 3.500 34 3.500Z" fill="#fff" ${o}/><path d="M2.500 31.500L5 28.600L29 23H39L63 28.600L65.500 31.500L65 33.600L39 35.500H29L3 33.600Z" fill="#fff" ${o}/><path d="M2.500 31.500L5 28.600L11 27.200V34.200L3 33.600ZM65.500 31.500L63 28.600L57 27.200V34.200L65 33.600Z" fill="#00865f"/><path d="M17.400 19.500Q19.500 14.500 21.600 19.500V35.600L19.500 38.500L17.400 35.600ZM46.400 19.500Q48.500 14.500 50.600 19.500V35.600L48.500 38.500L46.400 35.600Z" fill="#fff" ${o}/><path d="M22 56L31 53H37L46 56L45.500 60.500L37 61.500H31L22.500 60.500Z" fill="#fff" ${o}/><path d="M33 47H35L35.600 63H32.400Z" fill="#00865f"/><path d="M30.600 12.500Q34 9.500 37.400 12.500L37 16.500Q34 15 31 16.500Z" fill="#2d5168"/><path d="M12.500 15.500H26.500M41.500 15.500H55.500" stroke="#15232e" stroke-width="1.500" opacity=".5"/>`+(night?'<circle cx="3.500" cy="31" r="3.200" fill="#ff4a4a"/><circle cx="64.500" cy="31" r="3.200" fill="#24d06c"/><circle cx="34" cy="62" r="2.600" fill="#fffbe0"/>':'');
 const plane=C.follow(k.part(0,0,pw,pw,body,{vb:'0 0 68 68',css:'transform-origin:50% 50%;'}),pw,pw,trip(pl.route,z),{t:len/z/(7+4*lim(1-s.wind/60)),rest:rest[2],lean});
 return[k.top(ground,1),...wx.under,...glow,k.top(k.full(L,`<g mask="url(#ifq)">${gr}${mk}${ln}${nm}</g>${edge}`,defs),1),...wx.over,...plane]}});
// the route with its corners rounded, so that the aircraft turns rather than snaps round at a beacon
const trip=(P,z)=>{const o=[P[0]];for(let i=1;i<P.length-1;i++){const[a,b,c]=[P[i-1],P[i],P[i+1]],r=34*z,u=hyp(a[0]-b[0],a[1]-b[1]),v=hyp(c[0]-b[0],c[1]-b[1]),p=[b[0]+(a[0]-b[0])*r/u,b[1]+(a[1]-b[1])*r/u],q=[b[0]+(c[0]-b[0])*r/v,b[1]+(c[1]-b[1])*r/v];for(let j=0;j<=6;j++){const t=j/6,h=e=>(1-t)*(1-t)*p[e]+2*t*(1-t)*b[e]+t*t*q[e];o.push([h(0),h(1)])}}o.push(P[P.length-1]);return o};

/* ---- the weather, in the language of pilots' weather charts ---- */
// under lies below the airways and their lettering, over above them
function weather(k,s,L,p,pl,Q,R,{path,disc,fil,o0,rim,night,leg,legs}){
 const{W,H}=L,z=pl.z,w=s.w,under=[],over=[],rn=k.rnd(31),wd=lim(s.wind/40),vx=-Math.sin(s.dir*RAD),vy=Math.cos(s.dir*RAD),wide=L.wide||W*L.u>760,away=C.softly(p.words.slice(wide?1:2),0,56),R0=C.room(p.words);let u='',t='';
 // several patches joined into one field, ragged by noise and kept away from the words; a line through it is the edge of an area
 const area=(l,{seed=3,rag=.22,size=90,c=12,shy=1}={})=>{const n=C.noise(seed);return C.grid(L,(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=Math.exp(-e*.7)}if(v<.06)return-1;const a=C.fbm(n,x/size/z,y/size/z,3);return Math.min(v,1.25)+rag*a-(shy?(1-away(x+60*a,y-60*a))*1.3:0)},{c})};
 const loops=(g,v,min=120,st=12)=>C.trace(g,v,{st:st*z,min:min*z}),cv=l=>l.map(q=>k.curve(q,1)).join('');
 // whole lines that fill closed shapes, a degrees from level and gap apart, and end exactly on the edge
 const rows=(ls,a,gap,off=0)=>{const c=Math.cos(a*RAD),e=Math.sin(a*RAD),g=gap*z,P=ls.map(l=>l.map(([x,y])=>[x*c+y*e,y*c-x*e])),Y=P.flat().map(q=>q[1]);let d='';if(!Y.length)return d;for(let v=(Math.ceil(Math.min(...Y)/g)+off)*g;v<Math.max(...Y);v+=g){const X=[];for(const l of P)for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>v)!=(l[j][1]>v))X.push(l[j][0]+(v-l[j][1])/(l[i][1]-l[j][1])*(l[i][0]-l[j][0]));X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>3)d+=`M${xy([X[i]*c-v*e,X[i]*e+v*c])}L${xy([X[i+1]*c-v*e,X[i+1]*e+v*c])}`}return d};
 const tag=(x,y,v,o={})=>T(x,y+(o.size||15)*z*.35,v,{...o0,w:700,...o,size:f((o.size||15)*z),gap:(o.gap||0)*z});
 const place=(l,a,b)=>{const q=l.find(([x,y])=>x>a/2*z+14*z&&x<W-a/2*z-14*z&&R.ok(x,y,a*z,b*z,2)&&legs.every(l=>C.near([l.a,l.b],x,y)>Math.min(a,b)*.5*z+3));if(q)R.take(q[0],q[1],a*z,b*z);return q};
 const signs=(kind,n,c,l=pl.signs)=>{for(const[x,y]of l){if(!n)break;if(x<30*z||x>W-30*z||!R.ok(x,y,38*z,34*z)||!R0.ok(x,y,38*z,34*z,14*z)||legs.some(l=>C.near([l.a,l.b],x,y)<20*z))continue;n--;R.take(x,y,38*z,34*z);t+=C.sign(kind,x,y,13*z,white,s.amt,(kind=='fog'?7:8)*z)+C.sign(kind,x,y,13*z,c,s.amt,2.8*z)}};
 const white=night?'#dfe5f0':'#ffffff';
 /* cloud: scalloped edges, light level lines and the short word pilots use for how much of the sky it covers. No heights: the app doesn't know them. */
 const cloud=(ls,r,o=1)=>{const d=ls.map(q=>C.scallop(q,r*z)).join('');return fil(d,white,`opacity="${.72*o}"`)+fil(d,Q.cloud,`opacity="${.09*o}"`)+path(rows(ls,-32,8.5),Q.cloud,.9,`opacity="${.45*o}"`)+path(d,Q.cloud,2.3,`opacity="${o<1?.6:1}"`)};
 if(w=='partly')pl.clouds.slice(0,s.cloud>55?5:s.cloud>32?4:3).forEach(([x,y,a,b],i)=>{const l=C.blob(20+i,x,y,a,b,{n:12,wob:.28}),e=C.boxed(l,34*z,cloud([l],10)+tag(x,y,s.cloud>50?'BKN':s.cloud>25?'SCT':'FEW',{ink:Q.cloud,gap:.8})),v=(26+60*wd)*z,m=48+i*5;R.take(x,y,44*z,42*z);under.push(C.drift(e,vx*v,vy*v,m,m*(i*.37+.1)))});
 if(/cloudy|rain|snow|storm/.test(w)){const g=area(pl.deck,{seed:12,rag:.3,size:120}),l=loops(g,.5,220).filter(q=>q.length>14);if(l.length){const v=(10+14*wd)*z;under.push(k.top(C.creep(C.boxed(l.flat(),36*z,cloud(l,14,w=='cloudy'?1:.5)),vx*v,vy*v,46),1))}
  if(w=='cloudy'){const q=place(pl.tag,60,70);if(q)t+=tag(...q,s.cloud>87?'OVC':'BKN',{ink:Q.cloud,size:19,gap:1.4})}}
 /* fog: a closed violet line, dots that thicken towards the middle, the sign of three bars */
 if(w=='fog'){const g=area(pl.mist,{seed:6,rag:.3,size:170}),l=loops(g,.42,240);u+=fil(cv(l),Q.mist,'opacity=".06"')+path(cv(l),Q.mist,2.6)+path(l.map(q=>{let d='';C.even([...q,q[0]],16*z,false).forEach((a,i,A)=>{const b=A[Math.min(A.length-1,i+1)],m=hyp(b[0]-a[0],b[1]-a[1])||1;d+=`M${xy(a)}l${f(-(b[1]-a[1])/m*8*z)} ${f((b[0]-a[0])/m*8*z)}`});return d}).join(''),Q.mist,1.2,'opacity=".7"');
  for(let i=0;i<2;i++){let a='',b='';const P=[];for(let y=0,j=0;y<H;y+=11*z,j++)for(let x=(j%2)*7*z;x<W;x+=14*z){if((rn()<.5)==!i)continue;const v=g.at(x,y);if(v<.5||rn()>(v-.34)*1.5)continue;const X=x+(rn()-.5)*5*z,Y=y+(rn()-.5)*5*z,e=`M${xy([X,Y])}h.1`;P.push([X,Y]);v>.85?a+=e:b+=e}if(P.length)under.push(C.creep(C.boxed(P,12*z,path(a,Q.mist,3.6,'stroke-linecap="round" opacity=".55"')+path(b,Q.mist,2.6,'stroke-linecap="round" opacity=".5"')),(i?-16:16)*z,(i?4:-5)*z,26,i*7))}
  const q=place(pl.tag,86,54);if(q)t+=tag(q[0],q[1]-9*z,'IFR',{ink:Q.mist,size:30,w:800,gap:3})+tag(q[0],q[1]+17*z,'IN FOG',{ink:Q.mist,size:13,gap:1.6});signs('fog',4,Q.mist)}
 // marks that fall inside an area, in two sets that take turns
 const falls=(g,lv,n,st,ink,wid,tm)=>{const a=(8-vx*wd*46)*RAD,len=st*z;for(let i=0;i<2;i++){const P=[],d=C.hatch([i*n*z,0,W,H],(x,y)=>x>-9&&x<W+9&&y>-9&&g.at(x,y)>lv&&away(x,y)>.6&&(P.push([x,y]),1),{a:a/RAD,gap:n*z,len,rest:len*1.3});if(P.length)under.push(C.drift(C.boxed(P,len+30*z,path(d,ink,wid,'stroke-linecap="round"')),-Math.sin(a)*len*1.5,Math.cos(a)*len*1.5,tm,tm*i/2))}};
 /* rain: one outline in blue ink, filled with slanted lines at one distance. It has no steps from light to heavy, so it can't pass for a radar picture; where it rains harder more marks fall */
 if(w=='rain'){const g=area(pl.rain,{seed:15,rag:.3,size:110}),a=loops(g,.42),sl=98+vx*wd*46;u+=fil(cv(a),Q.wet,'opacity=".07"')+path(rows(a,sl,13),Q.wet,.9,'opacity=".55"')+path(cv(a),Q.wet,2.4);
  falls(g,.6,ml(54,34,s.amt),17,Q.wet,2.3,3.4);signs('rain',4,Q.wet)}
 /* snow: stars, and the area where ice builds up on a wing, with its sign */
 const icing=(x,y,r,c)=>path(`M${f(x-r)} ${f(y-r*.5)}C${f(x-r)} ${f(y+r*.95)} ${f(x+r)} ${f(y+r*.95)} ${f(x+r)} ${f(y-r*.5)}M${f(x-r*.32)} ${f(y-r*1.05)}V${f(y+r*1.15)}M${f(x+r*.32)} ${f(y-r*1.05)}V${f(y+r*1.15)}`,c,2.8,'stroke-linecap="round"');
 if(w=='snow'){const g=area(pl.ice,{seed:9,rag:.28,size:130}),a=loops(g,.48),gs=area(pl.deck,{seed:12,rag:.3,size:120});u+=fil(cv(a),Q.ice,'opacity=".09"')+path(rows(a,0,13),Q.ice,.8,'opacity=".35"')+path(cv(a),Q.ice,2.6,`stroke-dasharray="${f(12*z)} ${f(7*z)}"`);
  const q=place(pl.tag,88,44);if(q){const[x,y]=q,c=icing(x-23*z,y,14*z,Q.ice);t+=icing(x-23*z,y,14*z,white).replace(/stroke-width="[\d.]+"/,`stroke-width="${f(8*z)}"`)+c+tag(x+21*z,y,'ICE',{ink:Q.ice,size:17,gap:.8})}
  const st=ml(74,50,s.amt)*z,all=[];for(let i=0;i<3;i++){let d='';const P=[];for(let y=-20;y<H;y+=st)for(let x=-20;x<W+20;x+=st*1.6){const a=x+rn()*st*1.3,b=y+rn()*st*.8,q=(4.5+rn()**2*6)*z,o=rn()*60;if(gs.at(a,b)<.4||away(a,b)<.6||all.some(v=>hyp(v[0]-a,v[1]-b)<21*z))continue;all.push([a,b]);P.push([a,b]);for(const e of[o,o+60,o+120])d+=`M${xy([a-Math.cos(e*RAD)*q,b-Math.sin(e*RAD)*q])}L${xy([a+Math.cos(e*RAD)*q,b+Math.sin(e*RAD)*q])}`}if(P.length)under.push(C.drift(C.boxed(P,50*z,path(d,Q.ice,2.2,'stroke-linecap="round"')),(vx*(12+80*wd)+10)*z,(34+vy*30*wd)*z,9,i*3))}}
 /* thunderstorms: the bold scalloped line that pilots' weather charts put round an area of thunderclouds, hatched in the same ink, with small engraved clouds in it, inside a dashed area with a label that says what it is */
 if(w=='storm'){const ink=Q.i,tone=(night?['#eef2fa','#dbe2ef','#bcc7db','#8e9cb8','#5d6c8c']:['#ffffff','#f3f6f9','#d9e1e9','#a8b5c4','#6c7d92']),side=vx<-.25?-1:1;u+=fil(k.poly(pl.warn),ink,'opacity=".05"')+path(k.poly(pl.warn),ink,2.4,`stroke-dasharray="${f(14*z)} ${f(8*z)}"`);
  const g=area(pl.cells.map(([x,y,a,b])=>[x,y,a*1.12,b*1.2]),{seed:21,rag:.22,size:70,c:8}),l=loops(g,.44,60).filter(q=>q.length>8),d=l.map(q=>C.scallop(q,11*z)).join('');u+=fil(d,white,'opacity=".72"')+fil(d,'#3c4a78','opacity=".16"')+path(rows(l,-40,7),ink,1,'opacity=".5"')+path(d,ink,3.2);
  const[x,y,a,b0]=pl.cells[0],bw=L.wide?82:96,q=place([pl.sig,...pl.tag],bw,46);if(q){t+=`<rect x="${f(q[0]-bw/2*z)}" y="${f(q[1]-23*z)}" width="${f(bw*z)}" height="${f(46*z)}" fill="${white}" stroke="${ink}" stroke-width="${f(1.8*z)}"/>`+tag(q[0],q[1]-9.500*z,'TS AREA',{ink,size:bw<90?14.5:16.5,w:800,halo:0,gap:.6})+tag(q[0],q[1]+10*z,'EXAMPLE',{ink,size:bw<90?12.5:14.5,halo:0,gap:.8})}
  // the clouds, in fine line. The first two light up from inside now and then, together with their bolt.
  pl.cells.slice(0,2).forEach(([x,y,a,b],i)=>{const v=(i?92:120)*z*Math.min(1,Math.max(.72,(a+b)/(i?100:150)/z)),h=v*.8;if(x<v*.4||x>W+v*.2)return;const c=C.thunder('it'+i,x,y+h*.62,v,h,{side,tone,ink,drop:Q.wet,edge:ink,core:'#fffef4',lw:1.5*z,seed:9+i*5,fork:i?-.1:.12,fall:.32});t+=c.body+c.bolt();R.take(x,y,v*.6,h*1.1);
   if(!s.calm){const[X,Y,r]=c.spot,e=r*1.2;over.push(...C.beacon(C.boxed([[X,Y]],v*.95,disc(X,Y,e,`fill="url(#ifl${i})"`)+c.bolt(),{defs:k.rg('ifl'+i,[[0,'#fffef2',.95],[.45,'#eceeff',.45],[1,'#dfe4ff',0]])}),9,i?[[4.6,5.3]]:[[0,.4],[.8,1.5]]))}});
  const c3=pl.cells[2];if(c3&&R.ok(c3[0],c3[1],30*z,30*z)){t+=C.sign('storm',c3[0],c3[1],13*z,white,1,8*z)+C.sign('storm',c3[0],c3[1],13*z,ink,1,3*z);R.take(c3[0],c3[1],36*z,36*z)}
  const h=place([...pl.top?[pl.top]:[],[x+a*.2,y-b0-14*z],[x-a*.6,y+b0+8*z],...pl.tag],66,18);if(h)t+=tag(...h,'TSRA',{ink,size:14});falls(g,.5,30,14,Q.wet,1.8,2.6)}
 /* strong wind: a broad arrow like the ones that mark a jet stream, and rough air in brown */
 if(s.wind>=25||s.gust>=38){const[x,y,n]=pl.jet,c=[];for(let i=0;i<=24;i++){const d=(i/24-.5)*n*z,h=Math.sin(i/24*Math.PI)*46*z*(vx<0?1:-1);c.push([x+vx*d-vy*h,y+vy*d+vx*h])}const a=C.beside(c,15*z),b=C.beside(c,-15*z),e=c[24],g=leg(c[22],e),on=(i,m,o)=>{const v=leg(c[Math.max(0,i-1)],c[Math.min(24,i+1)]),q=v.t*RAD,[X,Y]=c[i];return[X+Math.cos(q)*m*z-Math.sin(q)*o*z,Y+Math.sin(q)*m*z+Math.cos(q)*o*z]},P=(m,o)=>on(24,m,o);
  // the feathers at its tail count its speed as a wind barb does: a flag 50, a whole one 10
  let ft='',fl='',kt=Math.round(s.gust*C.KT/10)*10,i=2;const sd=vx<0?1:-1;for(;kt>=50;kt-=50,i+=2)fl+=k.poly([on(i,-7,sd*15),on(i,-10,sd*44),on(i,12,sd*15)]);for(;kt>=10;kt-=10,i++)ft+=k.line([on(i,0,sd*15),on(i,-9,sd*42)]);
  under.push(k.full(L,`<g mask="url(#ifw)">${path(k.poly([...a,P(0,15),P(-4,34),P(46,0),P(-4,-34),P(0,-15),...b.reverse()]),Q.b,2.2,'stroke-linejoin="round"').replace('fill="none"','fill="#bcdcf4" fill-opacity=".7"')}${path(ft+fl,Q.b,2.4,'stroke-linejoin="round" stroke-linecap="round"').replace('fill="none"',`fill="${Q.b}"`)}</g>`,C.quiet('ifw',p.words,L,.15,40)));
  for(let j=0;j<2;j++){let d='';const V=[];for(let i=4+j*2;i<21;i+=4)if(away(...c[i])>.7){V.push(c[i]);d+=k.line([on(i,-6,-8),on(i,4,0),on(i,-6,8)])}if(V.length)under.push(C.drift(C.boxed(V,18*z,path(d,Q.b,2.6,'stroke-linecap="round" stroke-linejoin="round"')),vx*60*z,vy*60*z,4,j*2))}
  const m=loops(area(pl.turb,{seed:4,rag:.3,size:110}),.5);u+=path(cv(m),Q.turb,2.6,`stroke-dasharray="${f(16*z)} ${f(8*z)}"`);const q=place(pl.tag,76,52);if(q){const[x,y]=q,d=`M${f(x-22*z)} ${f(y+2*z)}h${f(12*z)}l${f(10*z)} ${f(-20*z)}l${f(10*z)} ${f(20*z)}h${f(12*z)}`;t+=path(d,white,8)+path(d,Q.turb,3.2)+tag(x,y+17*z,`G ${Math.round(s.gust*C.KT)} KT`,{ink:Q.turb,size:14})}}
 if(u)under.unshift(k.top(k.full(L,u),1));if(t)over.push(k.full(L,t));return{under,over}}
})();
