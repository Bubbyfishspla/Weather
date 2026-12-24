// Night ops: not paper but the moving map on the screen of a dark cockpit. Thin glowing lines lie over a black country where the towns are only their lights.
// The land is made here: a bay, a river, hills, towns and the roads between them are placed by hand and roughened with noise. Every lamp stands on a street, a road or a farm, so the lights thin out from the city into the country the way they do from the air.
// The weather is drawn in light, like the rest: a cloud picture in rows, rain and snow as a thin veil with falling marks, storms as thunderclouds that glow from inside. None of it has the steps or the colours of a radar picture. Every name, height, course and frequency is made up.
(()=>{
const C=SCN.kit.carto,{ml,lim,ease,xy}=C,RAD=Math.PI/180,TAU=Math.PI*2,mix=SCN.kit.mix,T=C.text;
const CY='#48c6ff',WH='#e6f8ff',PK='#ff4fb0',AM='#ffc94a',BL='#5b93ff',MG='#d679ff',GR='#4be38a',RD='#ff5a5a';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

/* ---- where things stand ---- */
// city [x, y], its scale s; ship the own aircraft and r its compass arc. The bay, the river and the motorways are given from the middle of the city, so they go with it on every screen.
function plan(L,p,s){const{W,H,u}=L,Y=p.Y,px=W*u,tab=!L.wide&&px>760,hot=s.temp>99||s.temp<-9,P={};
 if(L.wide){const z=1/u,m=p.words[1][0]+10,G=p.open.gap,g0=G[0]-(hot?92*z:0),gw=G[2]-g0,arc=[W-m-202*z,Y(285),174*z],c=[g0+gw*.5,Y(214)],k=lim(gw/430,.62,1.15);
  Object.assign(P,{z,city:c,k,ship:[arc[0],arc[1]-14*z],r:128*z});
  P.hills=[[-40,Y(120),170*z,150*z,2600],[m*.5,Y(330),90*z,60*z,900],[W+20,Y(250),130*z,170*z,3000],[W-60*z,Y(760),110*z,150*z,2200],[arc[0]+60*z,Y(120),150*z,70*z,900],[g0+20,Y(60),130*z,60*z,1200]];
  P.towns=[[m*.46,Y(520),20*z],[m*.7,Y(716),15*z],[W-m*.52,Y(470),22*z],[W-m*.3,Y(640),13*z],[arc[0]-60*z,Y(452),13*z],[m*.35,Y(250),9*z],[W-m*.6,Y(840),14*z]];
  P.roads=[[[W-m*.7,-20],[W-m*.62,Y(180)],[W-m*.45,Y(330)],[W-m*.52,Y(470)],[W-m*.36,Y(640)],[W-m*.6,Y(840)],[W-m*.5,H+30]],[[W-m*.52,Y(470)],[arc[0]-60*z,Y(452)],[c[0]+90*k,Y(430)],[c[0]+20*k,c[1]+90*k]],[[m*.35,-20],[m*.35,Y(250)],[m*.2,Y(400)],[m*.46,Y(520)],[m*.7,Y(716)],[m*.4,H+20]]];
  const[X,Y0]=P.ship,A=[c[0]+82*k,c[1]+62*k],g1=G[2],l=m*.45,q=W-m*.48,bare=m<110*z,e=Math.min(m*.42,74*z),h=lim(k*1.25,.7,1);
  Object.assign(P,{field:A,tail:80*z,fixes:[[X,Y0-58*z,'VELQO',0,22,5,'start'],[g1-14*z,Y(140),'ZUMEX','5500',0,-28,'middle'],[A[0]+52*k,A[1]-74*k,'QORBI','3000',-15,-4,'end']],space:[[...A,70*k,BL,['30','SFC'],62],[...A,138*k,MG,['60','15'],-125]],
   ports:[[...A,'ZQV',34,16,30,'start'],...bare?[]:[[X-120*z,Y(430),'ZIU',120,24,5,'start'],[l-24*z,Y(566),'XOB',80,24,5,'start'],[q-10*z,Y(560),'QWE',10,24,5,'start']]],vors:bare?[]:[[l-30*z,Y(330),'OQT','113.7']],wind:bare?[G[0]+34*z,Y(92)]:[30*z,Y(96)],plot:bare?[X-14*z,Y(422)]:[l+6*z,Y(214)],data:bare?null:[22*z,Y(650)],tape:bare?null:[q-24*z,Y(232),270*z],moon:[G[0]+(bare?120:34)*z,Y(92)],
   rain:[[c[0]+80*k,Y(140),200*k,80*z],[X-10*z,Y(210),190*z,96*z],[X-60*z,Y(432),300*z,50*z],[q,Y(420),Math.max(60*z,m*.62),170*z],[q,Y(760),Math.max(60*z,m*.5),130*z],[l,Y(440),Math.max(50*z,m*.55),120*z]],cells:[[g1-6*z,Y(210),66*z*h,54*z*h],[g1+44*z,Y(262),44*z*h,34*z*h],[q+10*z,Y(640),e,64*z]],dev:[[X,Y0-58*z],[X-70*z,Y(118)],[g1+30*z,Y(96)],[g1-60*z,Y(112)],[A[0]+52*k,A[1]-74*k]],
   veil:[[c[0],Y(170),260*z,130*z],[X,Y(220),260*z,120*z],[q,Y(300),m,200*z],[l,Y(560),m*.9,170*z],[X-60*z,Y(440),330*z,56*z],[q,Y(820),m*.8,90*z]],clouds:[[c[0]-116*k,c[1]-70*k,72*k,38*k],[l,Y(450),e,34*z],[q,Y(680),e,36*z],[X-10*z,Y(436),88*z,24*z],[l,Y(790),e*.9,30*z]],
   signs:[[c[0]-150*k,Y(130)],[X-30*z,Y(428)],[q,Y(620)],[l,Y(700)],[c[0]+20*k,Y(340)]],traffic:[[[[G[0]-10,Y(330)],[c[0]-30*k,Y(300)],[c[0]+130*k,Y(180)],[g1+40*z,Y(60)]],'+07',1,.14],[[[W+30,Y(400)],[W-m,Y(430)],[X,Y(444)],[X-230*z,Y(452)]],'\u221204',-1,.62],...bare?[]:[[[[l+30*z,-30],[l+4*z,Y(300)],[l+14*z,Y(620)],[l,H+30]],'+22',0,.68]]]});
 }else{const z=tab?1/u:1,arc=p.arc,c=tab?[(p.words[1][2]-(hot?92*z:0)+W-405*z)/2+8*z,Y(212)]:[618,Y(404)],k=tab?.74*z:1;
  Object.assign(P,{z,city:c,k,ship:[arc[0],arc[1]-(tab?14*z:46)],r:tab?128*z:214});
  const q=(x,y,...o)=>[x,Y(y),...o];
  P.hills=tab?[[-30,Y(70),150*z,120*z,2200],[W+20,Y(250),90*z,150*z,2200]]:[q(60,330,150,130,1500),q(250,60,150,90,1700),q(860,760,120,120,3600),q(720,960,92,100,3100),q(830,1120,130,120,3300),q(560,1150,120,60,900),q(30,1010,90,70,900),q(420,1280,240,90,1300),q(120,1480,170,120,2200),q(640,1540,170,130,2600),q(300,880,70,60,500)];
  P.towns=tab?[[W*.12,Y(486),14*z],[W*.86,Y(452),16*z]]:[q(128,716,21),q(690,676,17),q(236,888,11),q(150,1004,11),q(548,1064,14),q(404,92,17),q(140,68,12),q(70,470,9),q(330,1218,12),q(700,1390,18),q(200,1420,14)];
  const[X,Y0]=P.ship,A=[c[0]+82*k,c[1]+64*k];if(tab){const A=[c[0]+4*z,c[1]+92*z],big=px>=1000,R1=Y(big?1150:838),e=64*z,t=v=>big?W*(.54+.46*v):W*(.26+.74*v);Object.assign(P,{field:A,tail:70*z,fixes:[[X,Y0-58*z,'VELQO',0,22,5,'start'],[X-152*z,Y0-148*z,'ZUMEX','5500',0,-28,'middle']],space:[[...A,52*z,BL,0],[...A,104*z,MG,0]],ports:[[...A,'ZQV',34,-14,30,'start'],[t(.65),R1,'ZIU',120,24,5,'start']],vors:[[t(.84),R1-6*z,'OQT','113.7']],wind:[t(big?.08:.1),R1],plot:[t(.41),R1],moon:null,
   rain:[[X-20*z,Y(210),210*z,100*z],[c[0]+20*z,Y(180),100*z,90*z],[t(.46),R1,W*(big?.2:.34),56*z]],cells:[[X-112*z,Y(212),62*z,46*z],[X-60*z,Y(196),30*z,24*z],[t(.74),R1-3*z,24*z,18*z]],dev:[[X,Y0-58*z],[X-30*z,Y0-150*z],[X-120*z,Y(106)],[X-176*z,Y0-120*z],A],veil:[[X-60*z,Y(200),300*z,120*z],[t(.5),R1,W*(big?.25:.42),76*z]],clouds:[[c[0]-20*z,Y(150),60*z,30*z],[X+110*z,Y(140),64*z,30*z],[t(.62),R1,e,24*z]],signs:[[X-110*z,Y(150)],[X+90*z,Y(170)],[t(.55),R1]],traffic:[[[[X+190*z,Y(130)],[X+60*z,Y(150)],[X-120*z,Y(260)]],'\u221204',-1,.3]]})}else Object.assign(P,{field:A,tail:128,fixes:[[X,Y0-100,'VELQO',0,24,5,'start'],[...q(588,712),'ZUMEX','5500',-16,-4,'end'],[...q(676,586),'QORBI','3000',18,8,'start']],
   space:[[...A,74,BL,['30','SFC'],52],[...A,146,MG,['60','15'],-104]],ports:[[...A,'ZQV',34,16,30,'start'],[...q(158,754),'XOB',80,24,5,'start'],[...q(470,112),'QWE',10,24,5,'start'],[...q(640,1012),'ZIU',120,24,5,'start']],
   vors:[[...q(728,650),'OQT','113.7']],wind:q(44,668),data:q(16,944),tape:[W-62,Y(938),276],plot:q(74,822),moon:q(hot?492:432,276),
   rain:[q(560,800,190,96),q(706,640,110,130),q(300,692,190,54),q(660,330,130,74),q(150,776,90,56),q(470,950,130,64)],cells:[q(592,806,78,60),q(668,716,50,58),q(520,880,44,32)],dev:[[X,Y0-100],q(440,786),q(486,672),q(600,640),q(676,586)],
   veil:[q(580,370,250,150),q(400,720,420,76),q(716,860,150,150),q(170,900,210,120),q(300,60,330,90),q(420,1010,200,60)],clouds:[q(486,346,84,46),q(238,704,108,40),q(664,830,88,48),q(330,72,112,48),q(214,942,70,34)],signs:[q(512,300),q(300,704),q(654,866),q(506,1006),q(560,520)],
   traffic:[[[q(436,560),q(560,508),q(690,400),q(830,262)],'+07',1,.36],[[q(840,806),q(700,776),q(560,806),q(460,860),q(330,880),q(214,940)],'\u221204',-1,.33],[[q(454,232),q(442,330),q(424,440),q(438,562)],'+22',0,.55]]});
  P.roads=tab?[]:[[q(128,716),q(190,800),q(236,888),q(200,980),q(150,1004),q(-20,990)],[q(690,676),q(640,790),q(600,900),q(548,1064),q(480,1180),q(330,1218),q(200,1420),q(180,1600)],[q(128,716),q(70,600),q(70,470),q(110,340),q(140,68),q(120,-20)],[q(140,68),q(280,110),q(404,92),q(470,150)],[q(548,1064),q(650,1200),q(700,1390),q(690,1600)],[q(236,888),q(330,960),q(440,1030),q(548,1064)]];
 }
 const[a,b]=P.city,K=P.k,o=l=>l.map(([x,y])=>[a+x*K,b+y*K]);
 P.bay=o([[-150,-520],[-134,-360],[-156,-290],[-118,-214],[-128,-168],[-74,-128],[-34,-96],[8,-66],[26,-34],[46,-40],[84,-60],[128,-34],[146,8],[192,38],[262,20],[304,-40],[330,-140],[342,-260],[372,-520]]);
 P.isle=[a+150*K,b-150*K,54*K,15*K];
 P.river=o([[36,-44],[4,-6],[14,40],[-26,92],[-8,146],[-58,196],[-74,246],[-140,292],[-196,350],[-262,336],[-322,372],[-372,430],[-452,432],[-520,492],[-600,496],[-700,540]]);
 P.ways=[o([[-420,-470],[-300,-330],[-198,-196],[-96,-92],[-4,10],[56,72],[92,160],[80,262],[24,372],[60,500],[150,700],[190,930]]),o([[0,10],[-70,84],[-128,180],[-196,262],[-312,300],[-420,288],[-500,312],[-660,300]]),o([[-4,10],[70,14],[140,56],[200,96],[290,90]])];
 P.ring=o([[-20,-62],[34,-20],[86,-34],[112,14],[98,66],[40,104],[-34,96],[-92,62],[-100,0],[-70,-52]]);P.span=o([[46,-30],[104,-98],[150,-150],[176,-240],[190,-420]]);
 return P}

/* ---- the land and its lamps ---- */
let kept={}; // kept until the screen changes, so a change of weather or light draws faster
function land(L,P){const key=JSON.stringify([L.W,L.H,P.city,P.ship,P.k]);if(kept.key!=key)kept={key,...lay(L,P)};return kept}
function lay(L,P){const n=C.noise(17),n2=C.noise(41),[cx,cy]=P.city,K=P.k,z=P.z,bay=C.bend([...P.bay,P.bay[0]],14).slice(0,-1),riv=C.bend(P.river,12),nb=C.near2([...bay,bay[0]],140),nr=C.near2(riv,150),ways=P.ways.map(l=>C.bend(l,10)),roads=P.roads.map(l=>C.bend(l,12)),ring=C.bend([...P.ring,P.ring[0]],8),span=C.bend(P.span,10),nw=ways.map(l=>C.near2(l,60*K));
 const[ix,iy,ia,ib]=P.isle,wide=x=>ml(9,3.6,lim((cx+40-x)/(620*K)))*K;
 // heights in feet: below 0 is water
 const g=C.grid(L,(x,y)=>{const wx=x+34*C.fbm(n2,x/120/z,y/120/z,2),wy=y+34*C.fbm(n2,x/120/z+9,y/120/z+4,2);let h=0;for(const[a,b,q,r,t]of P.hills){const d=((wx-a)/q)**2+((wy-b)/r)**2;if(d<7)h+=t*Math.exp(-d*.8)}
  const rg=C.ridge(n,x/150/z,y/150/z,4,.55);let v=260+C.fbm(n,x/190/z,y/190/z,3)*240+h*(.42+.72*rg)+rg*170;
  const b=nb(x,y),sd=(C.inPoly(bay,x,y)?1:-1)*b+(C.fbm(n2,x/46/K,y/46/K,3)*15+n(x/13/K,y/13/K)*2.4)*K,i=1-Math.hypot((x-ix)/ia,(y-iy)/ib)+n2(x/22/K,y/22/K)*.24,w=i>0?-9:sd;
  v=w>0?-8*w:v*ease(-w/120/K)+(-w)*2.2;const r=nr(x,y);if(w<=0&&r<140*z){const e=r-wide(x)-1.6*n(x/20/z,y/20/z)*z;v=e<0?Math.min(v,e*9):Math.min(v,v*ease(e/90/z)+e*1.1)}return v},{c:7,M:40});
 // how built up a place is, 0 to about 1.2: the city and the towns, reaching out along the motorways
 const tw=P.towns.map(([x,y,r],i)=>[x,y,r,.8,i]),urb=(x,y)=>{const a=C.fbm(n,x/52/K+3,y/52/K,3),d=Math.hypot(x-cx,(y-cy-8*K)*1.05)/K*(1+.42*a);let v=1.1*Math.exp(-((d/64)**1.3))+.5*Math.exp(-((d/150)**2.4))*lim(.5+1.5*a);for(const f of nw){const m=f(x,y)/K;if(m<50)v+=.5*Math.exp(-m/13)*Math.exp(-d/150)}for(const[tx,ty,r]of tw){const e=Math.hypot(x-tx,y-ty)/r*(1+.5*a);if(e<4)v+=.78*Math.exp(-(e**1.4))}return v};
 const dry=(x,y)=>g.at(x,y)>1,rn=SCN.kit.rnd(4242),B=[],seg=[],add=(x,y,b,c)=>B.push([x,y,b,c]); // a lamp: place, brightness 0 to 1, colour 0 amber, 1 warm, 2 white, 3 cold
 // streets: a grid for the city, turned another way in some quarters, and a small one for every town
 const streets=(x0,y0,R,sp,a,on)=>{const c=Math.cos(a),e=Math.sin(a),m=Math.ceil(R/sp);for(const w of[0,1])for(let i=-m;i<=m;i++){let run=null;const big=i%4==0;for(let t=-R;t<=R;t+=sp*.36){const u=w?i*sp:t,v=w?t:i*sp,k=3*K*n(u/40+w*9,v/40),x=x0+u*c-v*e+k,y=y0+u*e+v*c+k,q=dry(x,y)&&(!on||on(x,y))?urb(x,y):0;if(q>.2){if(!run)seg.push(run=[]);run.push([x,y])}else run=null;if(q>.05&&rn()<Math.min(.95,q*(big?1.15:.8)))add(x+(rn()-.5)*1.4*z,y+(rn()-.5)*1.4*z,lim((big?.34:.12)+q*.36*rn()+(rn()<.04?.5:0)),rn()<.62?0:rn()<.7?1:rn()<.6?2:3)}}};
 const west=(x,y)=>n2(x/88/K+2,y/88/K)+(x-cx)/(300*K)<.04;streets(cx,cy,250*K,8.6*K,.32,west);streets(cx,cy,250*K,8.6*K,-.42,(x,y)=>!west(x,y));for(const[x,y,r,,i]of tw)streets(x,y,r*2.6,9*z,i*.83+.2);
 // the middle of the city: tall buildings, close and white
 for(let i=0;i<150;i++){const a=rn()*TAU,r=rn()**.8*27*K,x=cx-6*K+Math.cos(a)*r*1.15,y=cy+12*K+Math.sin(a)*r;if(dry(x,y))add(x,y,.65+.35*rn(),rn()<.5?2:rn()<.5?1:3)}
 // motorways are strings of lamps, close together near the city; country roads have a few near their towns
 const string=(l,st,b0,near,c,wet)=>{for(const[x,y]of C.even(l,st,false)){if(!wet&&!dry(x,y))continue;const q=lim(urb(x,y)*1.6);if(rn()<ml(near,1,q))add(x+(rn()-.5)*z,y+(rn()-.5)*z,ml(b0,.95,q)*(.75+.25*rn()),rn()<.75?c:1)}};
 ways.forEach(l=>{string(C.beside(l,1.6*K),5.4*z,.34,.62,0,1);string(C.beside(l,-1.6*K),5.4*z,.3,.5,0,1)});string(ring,5.4*K,.34,.6,0,1);string(span,5*K,.62,.9,2,1);roads.forEach(l=>string(l,8*z,.2,.2,1));
 // lamps along the shore of the bay and the river inside the city
 for(const l of[...C.trace(g,-14,{st:5*K,min:80})])for(const[x,y]of l){const d=Math.hypot(x-cx,y-cy)/K;if(d<190&&rn()<.95*Math.exp(-((d/120)**2)))add(x,y,.5+.45*rn(),rn()<.5?2:1)}
 // farms and hamlets
 for(let i=0;i<L.W*L.H/3400;i++){const x=rn()*L.W,y=rn()*L.H;if(!dry(x,y)||g.at(x,y)>1500||rn()>.5+.9*n(x/120/z,y/120/z))continue;const m=rn()<.24?4:1;for(let j=0;j<m;j++)add(x+(rn()-.5)*16*z*(m>1),y+(rn()-.5)*12*z*(m>1),.16+.34*rn(),rn()<.6?1:rn()<.5?0:3)}
 const pt=d=>new Path2D(d),tr=(v,o)=>C.trace(g,v,o),cv=l=>l.map(q=>SCN.kit.curve(q)).join(''),f=SCN.kit.f,G=Array(16).fill('');
 for(const[x,y,b,c]of B){const i=Math.min(3,Math.floor(b*4)),q=f((.72+i*.25)*z);G[c*4+i]+=i<2?`M${f(x-q)} ${f(y-q)}h${f(q*1.8)}v${f(q*1.8)}h${f(-q*1.8)}Z`:`M${f(x-q)} ${f(y)}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0`} // the faint ones are a few pixels, so squares do
 const u=C.grid(L,(x,y)=>dry(x,y)?urb(x,y):0,{c:9,M:20}),ln=['',''];for(let h=200;h<4200;h+=200)ln[h%1000?0:1]+=C.strokes(tr(h,{min:70}),L);
 return{g,shore:pt(C.fill(tr(0,{st:7,min:44}))),levels:[380,1000,1900].map(v=>pt(C.fill(tr(v)))),lines:pt(ln[0]),bold:pt(ln[1]),lanes:pt(cv(roads)),motor:pt(cv([...ways,ring,span])),streets:pt(seg.filter(l=>l.length>1).map(l=>SCN.kit.line([l[0],l[l.length-1]])).join('')),built:pt(C.fill(C.trace(u,.3,{st:8,min:40}))),lamps:G.map(d=>d&&pt(d)),
  glow:haze(L,B,{w:5,gain:.8,most:.7,cols:['#c2621c','#ffb866']}),near:haze(L,B,{c:4,w:1,gain:.42,most:.5}),mist:haze(L,B,{w:6,gain:2.4,most:1,cols:['#c47f3e','#ffe6ba']})}}
// The glow over the lamps: their light on a coarse grid, spread by three soft passes. w cells wide, gain how strong; the colour goes from the first to the second as it gets brighter.
function haze(L,B,{c=5,w=3,gain=1,cols=['#ff9a3c','#ffdf9e'],most=.8}={}){const nx=Math.ceil(L.W/c),ny=Math.ceil(L.H/c);let a=new Float32Array(nx*ny),b=new Float32Array(nx*ny);for(const[x,y,q]of B){const i=Math.floor(x/c),j=Math.floor(y/c);if(i>=0&&j>=0&&i<nx&&j<ny)a[j*nx+i]+=q*q}
 const run=(s,d,n,m,st,o)=>{const k=1/(2*w+1);for(let j=0;j<m;j++){let v=0;const q=j*o;for(let i=0;i<w;i++)v+=s[q+i*st]*k;for(let i=0;i<n;i++){if(i+w<n)v+=s[q+(i+w)*st]*k;if(i-w-1>=0)v-=s[q+(i-w-1)*st]*k;d[q+i*st]=v}}};for(let t=0;t<3;t++){run(a,b,nx,ny,1,nx);run(b,a,ny,nx,nx,1)}
 const cv=SCN.kit.canvas(nx,ny),q=cv.getContext('2d'),im=q.createImageData(nx,ny),[p,r]=cols.map(hex);for(let i=0;i<nx*ny;i++){const v=1-Math.exp(-a[i]*gain),t=v*v;for(let j=0;j<3;j++)im.data[i*4+j]=ml(p[j],r[j],t);im.data[i*4+3]=255*most*v}q.putImageData(im,0,0);return cv}
const LAMP=['#ffb050','#ffd79a','#fff4dc','#d5e8ff'];

/* ---- the screen ---- */
SCN.reg('chart-nightops',{build(k,s,L){
 const{W,H}=L,{f}=k,p=C.page(s,L),tab=!L.wide&&W*L.u>760,big=tab&&W*L.u>=1000;
 // panels hide what is behind them, so only loose words count: on wide screens the map runs on inside the sun's arc and beside the first heading, on tablets between the panels
 if(L.wide){const u=26/L.u,b=p.words.pop(),x=p.words[3][2];p.words[2][1]=p.Y(306);p.words[2][3]=p.Y(362);p.words.push([b[0]+u,b[1],x,H],[x,b[1]+54/L.u,b[2]-u,H])}else if(tab){const b=p.words.pop(),q=1/L.u,y=b[1]+50*q;p.words.push([0,b[1],195*q,y],[W-120*q,b[1],W,y],[0,y+10*q,W,p.Y(796)],[0,p.Y(806),195*q,p.Y(866)],...big?[[W*.54,b[1],W,p.Y(1062)],[0,p.Y(884),W*.52,H],[0,p.Y(1236),W,H]]:[[0,p.Y(884),W,H]])}
 const WB=p.words.slice(L.wide||tab?1:2),P=plan(L,p,s),{z,ship:[X,Y],r}=P,w=s.w,night=s.p=='night',dawn=s.p=='dawn',D=land(L,P),{g}=D,fair=/clear|partly/.test(w),out=[],moves=[]; // out: the weather under the instrument, moves: what moves over it
 // takes a drawing down to keep (0 to 1) behind the words, with a soft edge
 const calm=(c,keep,soft=30,n=6)=>{const q=c.getContext('2d');q.save();q.setTransform(c.width/W,0,0,c.height/H,0,0);q.globalCompositeOperation='destination-out';q.fillStyle=`rgba(0,0,0,${1-keep**(1/n)})`;for(let i=0;i<n;i++){const e=soft*(1-i/(n-1));q.beginPath();for(const[a,b,c,d]of WB)q.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+8);q.fill()}q.restore();return c};

 /* the painted ground: always dark, but it tells the hour. By night only the lamps show, by day the land lifts to slate and the lamps are out */
 const lamps=night?1:dawn?.6:0,Q=night?{c:['#060a13','#0a121c','#0f1b26','#152530'],wat:'#040b1c',sho:'#2a6f9e',cl:'#2c6b74',rd:'#3a4a5c'}:dawn?{c:['#0f1624','#151f2e','#1d2836','#273340'],wat:'#091730',sho:'#4a86b0',cl:'#47727a',rd:'#56657a'}:{c:['#1a2634','#22303f','#2d3d4b','#3a4c57'],wat:'#10233b',sho:'#5f9cc6',cl:'#6d9a9d',rd:'#8a99aa',town:'#46525f'};
 const dull={cloudy:.8,rain:.66,snow:.74,storm:.62}[w]||1,grey=fair?0:night?.2:w=='storm'?.55:w=='snow'?.3:.45;if(grey){const c=w=='storm'?'#0c131c':w=='snow'?'#4d5d6e':'#1e2833';Q.c=Q.c.map(q=>mix(q,c,grey));Q.wat=mix(Q.wat,c,grey*.7)}
 const ground=C.paint(L,x=>{const full=k.canvas(x.canvas.width,x.canvas.height),q=full.getContext('2d');q.scale(full.width/W,full.height/H);
  x.fillStyle=Q.wat;x.fillRect(0,0,W,H);x.strokeStyle=Q.sho;x.lineWidth=11*z;x.globalAlpha=.10;x.stroke(D.shore);x.lineWidth=5*z;x.globalAlpha=.16;x.stroke(D.shore);x.globalAlpha=1;[D.shore,...D.levels].forEach((d,i)=>{x.fillStyle=Q.c[i];x.fill(d)});
  // hills lit from the side of the sun; near sunrise and sunset only a low warm light on the slopes that face it, weaker the farther from it
  const side=s.rise?x=>x/W:x=>1-x/W;x.drawImage(C.shade(g,L,{dir:C.light(s),lift:.055/z,most:night?.55:.6,glow:(night?.13:dawn?.52:.36)*(fair?1:w=='snow'?.8:.45),dark:'#02050b',lite:night?'#6fa4b8':dawn?s.rise?'#ff9f7a':'#ff8a4e':'#cfe0e6',mask:(x,y)=>g.at(x,y)<0?0:dawn?.12+.88*side(x)**1.6:1,u:5}).lastChild,0,0,W,H);
  if(!night&&!dawn){q.fillStyle=Q.town;q.globalAlpha=.7;q.fill(D.built);q.strokeStyle='#8696a5';q.lineWidth=.7*z;q.globalAlpha=.55;q.stroke(D.streets)}
  q.strokeStyle=Q.cl;q.lineWidth=.8*z;q.globalAlpha=.5;q.stroke(D.lines);q.lineWidth=1.3*z;q.globalAlpha=.75;q.stroke(D.bold);q.strokeStyle=Q.sho;q.globalAlpha=.75;q.stroke(D.shore);
  q.strokeStyle=Q.rd;q.lineWidth=z;q.globalAlpha=.55;q.stroke(D.lanes);q.lineWidth=2*z;q.globalAlpha=.62;q.stroke(D.motor);
  if(lamps){const mist=w=='fog';q.globalCompositeOperation='lighter';q.globalAlpha=lamps*(mist?1:dull);if(mist)q.drawImage(D.mist,0,0,W,H);else{q.drawImage(D.glow,0,0,W,H);q.drawImage(D.near,0,0,W,H)}D.lamps.forEach((d,i)=>{if(!d)return;q.fillStyle=LAMP[i>>2];q.globalAlpha=(.34+.22*(i%4))*lamps*(mist?.34:dull);q.fill(d)})}
  x.drawImage(calm(full,.26),0,0,W,H);
  if(dawn){const t=x.createLinearGradient(s.rise?W:0,0,s.rise?W*.1:W*.9,0),c=s.rise?'255,150,110':'255,112,62',v=fair?1:w=='snow'||w=='fog'?.75:.5;[[0,.20],[.26,.08],[.7,0]].forEach(([o,a])=>t.addColorStop(o,`rgba(${c},${a*v})`));x.fillStyle=t;x.fillRect(0,0,W,H)}
  // the top edge runs into the app's own colour behind the clock
  const t=x.createLinearGradient(0,0,0,90*z);t.addColorStop(0,'rgba(10,15,28,.9)');t.addColorStop(1,'rgba(10,15,28,0)');x.fillStyle=t;x.fillRect(0,0,W,90*z)},1.3);
 const gc=ground.lastChild,cz=gc.width/W,strip=k.canvas(gc.width,140*cz);strip.getContext('2d').drawImage(gc,0,0);

 /* drawing tools: a line glows when a wide faint stroke lies under the fine one */
 let nav='',top='',storm='';const glows=[];const R=C.room(p.words),HA='rgba(5,9,17,.88)',path=(d,c,w=1.5,o='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w*z)}" ${o}/>`,disc=(x,y,r,a)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`,ring=(x,y,r)=>`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 1 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2*r)} 0`;
 const put=(x,y,t,o={})=>{const q=(o.size||14)*z,n=String(t).length*q*.56+(o.gap||0)*z*String(t).length;R.take(x+(o.a=='start'?n/2:o.a=='end'?-n/2:0),y-q*.35,n,q*1.1,2*z);return T(x,y,t,{ink:CY,face:'cond',halo:HA,hw:3.6*z,w:600,...o,size:f(q),gap:(o.gap||0)*z})};
 const arc=(q,a,b)=>{const e=t=>xy([X+Math.sin(t*RAD)*q,Y-Math.cos(t*RAD)*q]);return`M${e(a)}A${f(q)} ${f(q)} 0 ${b-a>180?1:0} 1 ${e(b)}`},pol=(a,q)=>[X+Math.sin(a*RAD)*q,Y-Math.cos(a*RAD)*q];
 const kt=v=>Math.round(v*C.KT),wind=kt(s.wind),dir=((Math.round(s.dir/10)*10+359)%360)+1,tas=142,wca=Math.asin(lim(wind*Math.sin(s.dir*RAD)/tas,-.6,.6))/RAD,gs=Math.round(tas*Math.cos(wca*RAD)-wind*Math.cos(s.dir*RAD)),hdg=(Math.round(wca)+360)%360||360,d3=v=>String(v).padStart(3,'0');

 /* the grid of the map */
 {let d='',c='';const st=196*z;for(let x=X-st*5.5;x<W+20;x+=st)if(x>-20)d+=`M${f(x)} -10V${H+10}`;for(let y=Y-st*8.62;y<H+20;y+=st)if(y>-20)d+=`M-10 ${f(y)}H${W+10}`;for(let x=X-st*5.5;x<W+20;x+=st)for(let y=Y-st*8.62;y<H+20;y+=st)c+=`M${f(x-6*z)} ${f(y)}h${f(12*z)}M${f(x)} ${f(y-6*z)}v${f(12*z)}`;nav+=path(d,'#4d7f9c',.8,'opacity=".26"')+path(c,'#7fb4cf',1,'opacity=".5"')}

 /* airspace, airports, beacons */
 const[ax,ay]=P.field;P.space.forEach(([x,y,q,c,t,a])=>{nav+=path(ring(x,y,q),c,6,'opacity=".12"')+path(ring(x,y,q),c,1.4,'opacity=".85"');if(t){const[u,v]=[x+Math.sin(a*RAD)*q,y-Math.cos(a*RAD)*q];nav+=`<g transform="translate(${xy([u,v])})"><path d="M${f(-13*z)} 0H${f(13*z)}" stroke="${c}" stroke-width="${f(1.2*z)}"/></g>`+put(u,v-4*z,t[0],{size:12.5,ink:c})+put(u,v+13*z,t[1],{size:12.5,ink:c})}});
 // how each field is doing, in the colours pilots' apps use: green good, blue low cloud, red poor, magenta very poor. The first is the weather as it is; others may be a step better or worse.
 const GRD=[GR,'#5aa2ff',RD,'#f065ff'],lvl={clear:0,partly:0,cloudy:1,fog:2,rain:s.amt>.7?2:1,snow:2,storm:2}[w],step=[0,w=='cloudy'?-1:0,w=='fog'?1:w=='storm'||w=='rain'||w=='snow'?-1:0,w=='partly'?0:w=='storm'?1:0];
 P.ports.forEach(([x,y,t,a,dx,dy,an],i)=>{const q=(i?8:11)*z,c=GRD[lim(lvl+step[i%4],0,3)],m=q+7*z;nav+=disc(x,y,q,`fill="${HA}" stroke="${CY}" stroke-width="${f(1.7*z)}"`)+`<path d="M0 ${f(-q-4*z)}V${f(q+4*z)}" transform="translate(${xy([x,y])}) rotate(${a})" stroke="${WH}" stroke-width="${f((i?2.6:3.4)*z)}"/>`;R.take(x,y,q*2+8*z,q*2+8*z);
  const[u,v]=[x+dx*z,y+dy*z],e=u+(an=='end'?-1:1)*0;nav+=put(e,v,t,{size:i?14:17,w:700,a:an});const n=t.length*(i?14:17)*z*.58,cx=an=='end'?e-n-9*z:e-9*z;nav+=disc(cx,v-(i?4.6:5.6)*z,8*z,`fill="${c}" opacity=".22"`)+disc(cx,v-(i?4.6:5.6)*z,(i?3.6:4.4)*z,`fill="${c}"`)});
 P.vors.forEach(([x,y,t,n])=>{const h=[0,1,2,3,4,5].map(i=>[x+Math.cos(i*60*RAD)*10*z,y+Math.sin(i*60*RAD)*10*z]);nav+=`<path d="${k.poly(h)}" fill="${HA}" stroke="${CY}" stroke-width="${f(1.6*z)}"/>`+disc(x,y,2.2*z,`fill="${CY}"`)+put(x+17*z,y,t,{size:13.5,w:700,a:'start'})+put(x+17*z,y+14*z,n,{size:12,a:'start'})});

 /* the compass arc around the own aircraft, in track-up fashion with north ahead: the map and the wind both stand the right way up */
 const box=[X,Y-r-3*z],hb=pol(wca,r);
 nav+=path(arc(r,-82,82),CY,8,'opacity=".10"')+path(arc(r,-82,82),WH,1.7)+path(C.ticks(X,Y,r,{every:5,len:[-7*z,-12*z,-17*z],from:-80,to:80}),WH,1.5,'opacity=".9"')+path(arc(r*.5,-82,82),CY,1.2,`stroke-dasharray="${f(3*z)} ${f(6*z)}" stroke-linecap="round" opacity=".85"`);
 for(const[a,t]of[[-60,30],[-30,33],[30,3],[60,6]]){const[u,v]=pol(a,r-(r<170*z?28:32)*z);R.take(u,v,30*z,24*z);nav+=T(u,v,`<tspan dy="${f((r<170*z?5:6)*z)}">${t}</tspan>`,{size:f((r<170*z?15:18)*z),ink:WH,face:'sans',w:600,turn:a,halo:HA,hw:3*z})}
 {const[u,v]=pol(-74,r*.5);nav+=put(u-4*z,v+15*z,'5',{size:13});const[a,b]=pol(80,r);nav+=put(a+2*z,b+19*z,'10 NM',{size:12.5})}
 // the bug on the arc is the heading: it leans into the real wind
 nav+=`<path d="M0 ${f(3*z)}L${f(-9*z)} ${f(-8*z)}H${f(9*z)}Z" transform="translate(${xy(hb)}) rotate(${f(wca)})" fill="${CY}" stroke="${HA}" stroke-width="${f(1.5*z)}"/>`;

 /* the flight plan: from fix to fix, the leg being flown brighter */
 const F=P.fixes,star=(x,y,q,c,o='')=>`<path d="M${f(x)} ${f(y-q)}Q${f(x+q*.16)} ${f(y-q*.16)} ${f(x+q)} ${f(y)}Q${f(x+q*.16)} ${f(y+q*.16)} ${f(x)} ${f(y+q)}Q${f(x-q*.16)} ${f(y+q*.16)} ${f(x-q)} ${f(y)}Q${f(x-q*.16)} ${f(y-q*.16)} ${f(x)} ${f(y-q)}Z" fill="${c}" ${o}/>`;
 const legs=k.line([F[0],...F.slice(1).map(q=>[q[0],q[1]]),[ax,ay]]);nav+=path(legs,PK,12,'opacity=".12" stroke-linejoin="round"')+path(legs,PK,2.6,'opacity=".8" stroke-linejoin="round"');
 {const y0=Y+16*z,y1=Y+P.tail;nav+=`<path d="M${f(X)} ${f(y0)}V${f(y1)}" stroke="url(#npt)" stroke-width="${f(2.6*z)}" stroke-dasharray="${f(2*z)} ${f(7*z)}" stroke-linecap="round"/>`;const a=k.line([[X,Y-18*z],F[0]]);top+=path(a,PK,16,'opacity=".18" stroke-linecap="round"')+path(a,PK,4.2,'stroke-linecap="round"')}
 nav+=path(k.line([[X,F[0][1]-16*z],[X,box[1]+30*z]]),WH,1.5,`stroke-dasharray="${f(8*z)} ${f(7*z)}" opacity=".8"`);
 F.forEach(([x,y,t,h,dx,dy,an],i)=>{top+=star(x,y,(i?11:13)*z,i?PK:'#fff',`stroke="${HA}" stroke-width="${f(3*z)}" paint-order="stroke"`);R.take(x,y,26*z,26*z);nav+=put(x+dx*z,y+dy*z,t,{size:r<170*z?13:15,w:700,ink:i?'#ff9ad0':'#ffd9ee',a:an,gap:.5})+(h?put(x+dx*z,y+(dy+14)*z,h,{size:12,ink:CY,a:an}):'')});

 /* track box */
 {const[x,y]=box,a=32*z,b=13*z;R.take(x,y,a*2+76*z,b*2+8*z);R.take(X,Y,40*z,60*z);top+=`<path d="M${f(x-a)} ${f(y-b)}H${f(x+a)}V${f(y+b)}H${f(x+7*z)}L${f(x)} ${f(y+b+8*z)}L${f(x-7*z)} ${f(y+b)}H${f(x-a)}Z" fill="#060b15" stroke="${WH}" stroke-width="${f(1.6*z)}" stroke-linejoin="round"/>`+T(x,y+6.4*z,'360°',{size:f(18.5*z),ink:WH,face:'sans',w:700})+T(x-a-7*z,y-3*z,'TRK',{size:f(12*z),ink:GR,face:'cond',w:700,a:'end',halo:HA,hw:3*z})+T(x+a+7*z,y-3*z,'MAP',{size:f(12*z),ink:GR,face:'cond',w:700,a:'start',halo:HA,hw:3*z})}

 /* wind: the arrow flies with the real wind, its figures are where it comes from and how fast it is in knots */
 {const[x,y]=P.wind,c=20*z,gusty=s.gust>s.wind+6;top+=(wind<1?disc(x,y,8*z,`fill="none" stroke="${WH}" stroke-width="${f(2*z)}"`):`<g transform="translate(${xy([x,y])}) rotate(${f(s.dir+180)})"><path d="M0 ${f(c)}V${f(-c)}M${f(-7*z)} ${f(-c+10*z)}L0 ${f(-c)}L${f(7*z)} ${f(-c+10*z)}" fill="none" stroke="${CY}" stroke-width="${f(9*z)}" opacity=".14" stroke-linecap="round"/><path d="M0 ${f(c)}V${f(-c)}M${f(-7*z)} ${f(-c+10*z)}L0 ${f(-c)}L${f(7*z)} ${f(-c+10*z)}" fill="none" stroke="${WH}" stroke-width="${f(2.4*z)}" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  nav+=wind<1?put(x+30*z,y+6*z,'CALM',{size:17,w:700,ink:WH,a:'start'}):put(x+31*z,y-2*z,d3(dir)+'°',{size:17,w:700,ink:WH,a:'start'})+put(x+31*z,y+16*z,wind+' KT'+(gusty&&!L.wide?' G'+kt(s.gust):''),{size:15,w:700,ink:CY,a:'start'})+(gusty&&L.wide?put(x+31*z,y+33*z,'G'+kt(s.gust),{size:15,w:700,ink:AM,a:'start'}):'')}

 /* speeds: the ground speed feels the real wind too */
 if(P.data){const[x,y]=P.data;[['GS',gs],['TAS',tas],['HDG',d3(hdg)+'°']].forEach(([t,v],i)=>{nav+=put(x,y+i*34*z,t,{size:11.5,ink:CY,a:'start'})+put(x,y+(i*34+15)*z,v,{size:16,w:700,ink:WH,a:'start'})})}

 /* height: a scale that has 5,500 feet in its window */
 if(P.tape){const[x,y,h]=P.tape,e=.74*z,wd=58*z;let d='',b='';for(let v=-1500;v<=1500;v+=100){const q=y-v*.14*z;if(Math.abs(q-y)>h/2)continue;d+=`M${f(x)} ${f(q)}h${f((v%500?6:11)*z)}`;if(v%500==0&&Math.abs(v)>=500&&Math.abs(q-y)<h/2-6*z)b+=T(x+16*z,q+5*z,5500+v,{size:f(14*z),ink:WH,face:'cond',w:600,a:'start'})}
  nav+=`<path d="M${f(x)} ${f(y-h/2)}H${f(x+wd)}V${f(y+h/2)}H${f(x)}Z" fill="url(#npa)"/>`+path(`M${f(x)} ${f(y-h/2)}V${f(y+h/2)}`+d,WH,1.3,'opacity=".8"')+b+T(x+wd/2+2*z,y-h/2-8*z,'ALT FT',{size:f(11.5*z),ink:CY,face:'cond',w:600,halo:HA,hw:3*z})+`<path d="M${f(x+3*z)} ${f(y)}L${f(x+11*z)} ${f(y-7*z)}V${f(y-14*z)}H${f(x+wd)}V${f(y+14*z)}H${f(x+11*z)}V${f(y+7*z)}Z" fill="#060b15" stroke="${WH}" stroke-width="${f(1.5*z)}" stroke-linejoin="round"/>`+T(x+wd-5*z,y+6*z,'5500',{size:f(16*z),ink:GR,face:'cond',w:700,a:'end'});R.take(x+wd/2,y,wd+6*z,h+20*z)}

 /* the weather of the place, as a station plot in light */
 top+=C.station(...P.plot,s,{r:9*z,ink:WH,paper:'#0a1220',len:46*z,nums:true,size:17*z,lw:2.2*z,hot:AM,halo:HA});

 /* the moon as it is tonight */
 if(night&&P.moon){const[x,y]=P.moon,q=13*z,l=(1-Math.cos(s.moon*TAU))/2,wx=s.moon<.5,a=f(q*Math.abs(1-2*l));nav+=disc(x,y,q,`fill="#0b1424" stroke="#8fb4cc" stroke-width="${f(1.2*z)}"`)+`<path d="M${f(x)} ${f(y-q)}A${f(q)} ${f(q)} 0 0 ${wx?1:0} ${f(x)} ${f(y+q)}A${a} ${f(q)} 0 0 ${l>.5==wx?1:0} ${f(x)} ${f(y-q)}Z" fill="#dfe9ee"/>`+put(x+20*z,y+5*z,Math.round(l*100)+'%',{size:13,ink:'#a9c6d8',a:'start'})}


 /* ---- the weather ---- */
 const n=C.noise(9),n2=C.noise(27),rn=k.rnd(61),vx=-Math.sin(s.dir*RAD),vy=Math.cos(s.dir*RAD),wd=lim(s.wind/40),away=C.softly(WB,.2,40),open=(x,y)=>x>-10&&x<W+10&&y>-10&&y<H&&away(x,y)>.75,amt=w=='storm'?Math.max(.75,s.amt):s.amt;
 // how thick the weather is at a point: patches [x, y, half width, half height] joined into one field and made ragged
 const field=(l,rag,size)=>(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=Math.exp(-e*.7)}return v<.05?0:Math.min(v,1.2)+rag*C.fbm(n,x/size/z,y/size/z,4,.6)};
 // a picture made of blocks, as a radar or a satellite sends it: cw by ch units each with a dark seam between them, coloured by the step its value reaches. lv the steps, cols their colours, al how solid each is.
 const blocks=(l,fn,cw,ch,seam,lv,cols,al,keep)=>{const fade=C.softly(WB,keep,46),x0=Math.max(-30*z,Math.min(...l.map(q=>q[0]-q[2]*2.2))),y0=Math.max(-30*z,Math.min(...l.map(q=>q[1]-q[3]*2.2))),x1=Math.min(W+30*z,Math.max(...l.map(q=>q[0]+q[2]*2.2))),y1=Math.min(H+30*z,Math.max(...l.map(q=>q[1]+q[3]*2.2))),e=Math.min(1.5,L.u*(devicePixelRatio||1)),c=k.canvas((x1-x0)*e,(y1-y0)*e),q=c.getContext('2d');q.scale(e,e);
  for(let j=0;j*ch<y1-y0;j++)for(let i=0;i*cw<x1-x0;i++){const x=x0+(i+.5)*cw,y=y0+(j+.5)*ch,v=fn(x,y);if(v<lv[0])continue;let m=0;while(m<lv.length-1&&v>=lv[m+1])m++;q.globalAlpha=al[m]*fade(x,y);q.fillStyle=cols[m];q.fillRect(i*cw,j*ch,cw-seam*(cw>ch?0:1),ch-seam)}
  return k.top(k.image(c,x0,y0,x1-x0,y1-y0),y0<130*z)};
 const slide=(e,d,t)=>C.creep(e,vx*d*z,vy*d*z,t);
 // single clouds: a fine scalloped line, and the lamps under it are dimmed
 if(w=='partly')P.clouds.slice(0,s.cloud>55?5:s.cloud>32?4:3).forEach(([x,y,a,b],i)=>{const l=C.blob(30+i,x,y,a,b,{n:12,wob:.3}),d=C.scallop(l,9*z),e=C.boxed(l,40*z,`<path d="${d}" fill="${night?'#0a1220':dawn?'#2a3246':'#8fa5b6'}" fill-opacity="${night?.66:dawn?.62:.26}"/>`+path(d,'#b9d3e4',7,'opacity=".08"')+path(d,'#b9d3e4',1.5,'opacity=".8"')),v=(30+70*wd)*z,t=46+i*5;out.push(C.drift(e,vx*v,vy*v,t,t*(i*.37+.1)))});
 // a grey sky: the cloud picture of a satellite, in rows
 if(w=='cloudy')out.push(slide(blocks(P.veil,field(P.veil,.62,150),12*z,6*z,1.3*z,[.42,.62,.86],night?['#253143','#314056','#43536a']:dawn?['#3d4558','#525a6e','#6b7186']:['#46545f','#5c6b78','#798896'],[.78,.86,.92],.3),18+18*wd,50));
 // fog lies in the valleys and over the water, thinner the higher the land
 if(w=='fog'){const u=6,c=k.canvas((W+80)/u,(H+80)/u),q=c.getContext('2d'),im=q.createImageData(c.width,c.height),K=hex(night?'#6f8797':dawn?s.rise?'#a98f96':'#a08a8c':'#a3b3bd'),fade=C.softly(WB,.34,60),m=night?.44:.72;for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const x=i*u-40,y=j*u-40,h=Math.max(0,g.at(x,y))+620*C.fbm(n,x/170/z,y/110/z,3),o=(j*c.width+i)*4;im.data[o]=K[0];im.data[o+1]=K[1];im.data[o+2]=K[2];im.data[o+3]=255*m*ease((1250-h)/1300)*fade(x,y)}q.putImageData(im,0,0);out.push(k.top(C.creep(k.image(c,-40,-40,W+80,H+80),16*z,5*z,40),1))}
 // rain and snow: one soft veil of light, ink [r,g,b], with no steps and no blocks, most (0 to 1) thick
 const thin=(l,fn,ink,most)=>{const u=7*z,fade=C.softly(WB,.2,46),cw=Math.ceil((W+60*z)/u),ch=Math.ceil((H+60*z)/u),c=k.canvas(cw,ch),q=c.getContext('2d'),im=q.createImageData(cw,ch);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const x=(i+.5)*u-30*z,y=(j+.5)*u-30*z,v=fn(x,y);if(v<.3)continue;im.data.set([...ink,255*most*ease((v-.3)/.75)*fade(x,y)],(j*cw+i)*4)}q.putImageData(im,0,0);return k.top(k.image(c,-30*z,-30*z,cw*u,ch*u),1)};
 const marks=(l,fn,lv,st,ink,wid,a,t,len)=>{for(let i=0;i<2;i++){const pts=[],h=C.hatch([-20+i*st*z,0,W,H],(x,y)=>fn(x,y)>lv&&open(x,y)&&R.ok(x,y,8*z,16*z)&&(pts.push([x,y]),1),{a,gap:st*z,len:len*z,rest:len*1.3*z});if(!pts.length)return;const e=C.boxed(pts,(len*2+20)*z,path(h,ink,wid,'stroke-linecap="round"')),q=len*1.6*z,v=a*RAD;out.push(C.drift(e,-Math.sin(v)*q,Math.cos(v)*q,t,t*i/2))}},slant=8-vx*wd*46;
 if(w=='rain'){const fn=field(P.rain,.6,74);out.push(slide(thin(P.rain,fn,night?[52,92,140]:[104,144,186],night?.52:.46),10+10*wd,34));marks(P.rain,fn,.42,ml(30,20,amt),'#a5dcff',1.6,slant,3.4,19)}
 if(w=='snow'){const fn=field(P.rain,.55,86);out.push(slide(thin(P.rain,fn,night?[120,146,178]:[196,214,230],night?.42:.46),10+10*wd,34));
  const st=ml(66,40,amt)*z,all=[];for(let i=0;i<2;i++){let d='';const Z=[];for(let y=-20;y<H;y+=st)for(let x=-20;x<W+20;x+=st*1.5){const a=x+rn()*st*1.3,b=y+rn()*st*.8,q=(3.6+rn()**2*5.4)*z,t=rn()*60;if(fn(a,b)<.34||!open(a,b)||!R.ok(a,b,12*z,12*z,5*z)||all.some(e=>Math.hypot(e[0]-a,e[1]-b)<30*z))continue;Z.push([a,b]);all.push([a,b]);for(const e of[t,t+60,t+120])d+=`M${xy([a-Math.cos(e*RAD)*q,b-Math.sin(e*RAD)*q])}L${xy([a+Math.cos(e*RAD)*q,b+Math.sin(e*RAD)*q])}`}
   if(Z.length)out.push(C.drift(C.boxed(Z,40*z,path(d,'#0a1422',4.4,'stroke-linecap="round" opacity=".55"')+path(d,'#f2faff',1.7,'stroke-linecap="round"')),(vx*(12+70*wd)+8)*z,(30+vy*24*wd)*z,10,i*5))}}
 if(w=='storm'){const wide=field(P.rain,.6,74);out.push(slide(thin(P.rain,wide,night?[44,66,112]:[86,112,150],.56),8+8*wd,30));marks(P.rain,wide,.40,ml(28,22,amt),'#a5dcff',1.6,slant,2.6,21);
  const dv=k.curve(C.bend(P.dev,14));nav+=path(dv,PK,9,'opacity=".12"')+path(dv,'#ff8fcc',2.6,`stroke-dasharray="${f(11*z)} ${f(8*z)}" stroke-linecap="round"`);
  // the storms themselves: dark thunderclouds with a rim of light, the nearest in front, that glow from inside in turn with their bolts
  const side=vx<-.25?-1:1,tone=night?['#6f86ad','#48608a','#2d4066','#1a2744','#0d1528']:dawn?['#c3a3b4','#87809f','#545c80','#303a5a','#1a2238']:['#bccbdd','#8a9fb8','#5a708c','#36485f','#1d2939'],TH=P.cells.map(([x,y,a,b],i)=>{const v=Math.max(a*2,b*2)*1.08,h=v*.80;return{y:y+h*.40,i,...C.thunder('nt'+i,x,y+h*.40,v,h,{side,tone,ink:night?'#9cc6ee':'#0a1220',drop:'#a5dcff',edge:'rgba(140,150,255,.55)',core:'#f6f4ff',lw:(v>90*z?1.7:1.2)*z,seed:7+i*6,fork:i%2?-.11:.12})}}).sort((a,b)=>a.y-b.y);
  storm=TH.map(q=>q.body+q.bolt()).join('');
  TH.forEach((q,i)=>{const[x,y,r]=q.spot,e=r*1.35,b=C.boxed([[x,y]],r*2.4,disc(x,y,e,`fill="url(#npb${i})"`)+q.bolt(),{defs:k.rg('npb'+i,[[0,'#f3efff',.92],[.4,'#b9b4ff',.42],[1,'#8f96ff',0]])});if(!s.calm)glows.push(...C.beacon(b,11,[[[0,.4],[.8,1.5]],[[4,4.6]],[[7.2,7.6],[8,8.7]]][i%3]))})}
 if(w=='fog')P.signs.forEach(([x,y])=>{if(R.ok(x,y,30*z,26*z))top+=C.sign('fog',x,y,11*z,AM,1,2.2*z)});
 // a strong wind: fine streaks that stream with it, each with a bright head
 if(s.wind>=25||s.gust>=38){const A=[-vy,vx];for(let i=0;i<2;i++){let d='',h='';const Z=[],st=112*z;for(let y=-20;y<H;y+=st*.62)for(let x=-20;x<W+20;x+=st){const u=x+rn()*st,v=y+rn()*st*.6,e=(44+rn()*52)*z,l=[];for(let q=0;q<=6;q++){const t=(q/6-.5)*e,m=9*z*n2(u/90/z+t/70/z,v/90/z+i);l.push([u+vx*t+A[0]*m,v+vy*t+A[1]*m])}if(!l.every(([a,b])=>open(a,b)))continue;Z.push(...l);d+=k.curve(l);h+=`M${xy(l[6])}h.1`}if(Z.length)out.push(C.drift(C.boxed(Z,14*z,path(d,'#8fd6ff',1.5,'stroke-linecap="round" opacity=".6"')+path(h,'#f2fbff',3.6,'stroke-linecap="round" opacity=".95"')),vx*120*z,vy*120*z,3.8,i*1.9))}}

 /* what moves on the screen: other aircraft, the search beam ahead (not while rain, snow or storms are drawn, or it would look like a radar that found them), and the next fix, which breathes */
 P.traffic.filter((_,i)=>w!='storm'||i!=1).forEach(([l,t,up,rest],i)=>{const a=110*z,b=40*z,q=8*z,x=a/2,y=b/2,e=k.part(0,0,a,b,`<path d="M${f(x)} ${f(y-q)}L${f(x+q*.78)} ${f(y)}L${f(x)} ${f(y+q)}L${f(x-q*.78)} ${f(y)}Z" fill="${up<0?WH:'#070d17'}" stroke="${WH}" stroke-width="${f(1.8*z)}" stroke-linejoin="round"/>`+T(x+13*z,y+5*z,t,{size:f(13.5*z),ink:WH,face:'cond',w:700,a:'start',halo:HA,hw:3*z})+(up?`<path d="M${f(x+45*z)} ${f(y+6*z*up)}V${f(y-6*z*up)}M${f(x+41.5*z)} ${f(y-2*z*up)}L${f(x+45*z)} ${f(y-6.5*z*up)}L${f(x+48.5*z)} ${f(y-2*z*up)}" fill="none" stroke="${WH}" stroke-width="${f(1.6*z)}" stroke-linecap="round"/>`:''));moves.push(...C.follow(e,a,b,C.bend(l,20),{t:150+i*35,rest,off:rest*(150+i*35),flat:true}))});
 if(!s.calm&&!/rain|snow|storm/.test(w)){const a=17*RAD,q=r-20*z;moves.push(k.anim(k.part(X-r,Y-r,r*2,r*2,`<path d="M0 0L${f(-Math.sin(a)*q)} ${f(-Math.cos(a)*q)}A${f(q)} ${f(q)} 0 0 1 ${f(Math.sin(a)*q)} ${f(-Math.cos(a)*q)}Z" fill="url(#nps)"/>`,{vb:`${f(-r)} ${f(-r)} ${f(r*2)} ${f(r*2)}`,defs:`<linearGradient id="nps" gradientUnits="userSpaceOnUse" x1="${f(-Math.sin(a)*q)}" y1="0" x2="${f(Math.sin(a)*q)}" y2="0">${[[0,0],[.5,.16],[1,0]].map(([o,v])=>`<stop offset="${o}" stop-color="${CY}" stop-opacity="${v}"/>`).join('')}</linearGradient>`}),'sway',{t:8,a:62}))}
 {const[x,y]=F[0],q=30*z;moves.push(k.anim(k.part(x-q,y-q,q*2,q*2,disc(q,q,q,'fill="url(#npw)"')+disc(q,q,19*z,`fill="none" stroke="#ffb3dc" stroke-width="${f(1.4*z)}" opacity=".9"`),{defs:k.rg('npw',[[0,PK,.75],[.5,PK,.22],[1,PK,0]])}),'pulse',{t:3.4}))}

 const defs=C.quiet('npq',WB,L,.2,28)+`<linearGradient id="npt" gradientUnits="userSpaceOnUse" x1="0" y1="${f(Y)}" x2="0" y2="${f(Y+P.tail)}"><stop offset="0" stop-color="${PK}"/><stop offset="1" stop-color="${PK}" stop-opacity="0"/></linearGradient>`+k.lg('npa',[[0,'#0a1322',0],[.2,'#0a1322',.8],[.8,'#0a1322',.8],[1,'#0a1322',0]]);

 /* the own aircraft */
 const own=`<path d="M0 -25L15 17L0 9L-15 17Z" transform="translate(${xy([X,Y])}) scale(${f(z*(r<170*z?9:11.5))/10})"`;top+=own+` fill="none" stroke="${CY}" stroke-width="12" opacity=".16" stroke-linejoin="round"/>`+own+` fill="${WH}" stroke="#04080f" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/>`+path(`M${f(X)} ${f(Y-25*z)}V${f(Y+9*z)}`,'#7fa9bf',1.2);

 return[ground,k.top(k.image(strip,0,0,W,strip.height/cz),1),...out,storm&&k.full(L,`<g mask="url(#npm)">${storm}</g>`,C.quiet('npm',WB,L,.2,28)),...glows,k.top(k.full(L,`<g mask="url(#npq)">${nav}</g>`,defs),1),k.full(L,top),...moves]}});
})();
