// Harbor: the everyday paper chart of a harbor approach, with depths, buoys, lights and a compass rose. Every place, depth and light on it is made up.
// The coast is drawn by hand as a few points and roughened with noise; the sea floor falls away from it, with a dredged channel and a shoal. The weather is told the way charts and weather maps tell it.
(()=>{
const TAU=Math.PI*2,RAD=Math.PI/180,ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
/* ---- colours: the printed sheet, and the same sheet on a dark bridge ---- */
const PAPER={
 light:{dark:0,sea:['#f4f7f2','#dcebf3','#c0dcee','#9fcbe4'],dry:'#c0d19c',land:'#f3e2ae',block:'#dfc385',ink:'#1b2c3a',fine:'#5f7f97',hill:'#b08d52',mag:'#b81f77',red:'#d1224f',green:'#1c8a4b',shore:'#2a3238',halo:'#f4f7f2',name:'#1f4260',snd:'#2f4a5a',in:'#c99f55',yel:'#e2a400',road:'#a98a55',pencil:'#5a5f66',tuft:'#5f8a4c',wave:'#4f8db5'},
 dark:{dark:1,sea:['#08182a','#0c2338','#113049','#18405c'],dry:'#2a3a2c',land:'#322e1d',block:'#4a4229',ink:'#c3d3df',fine:'#52748d',hill:'#7a6b41',mag:'#e06aae',red:'#ff6f86',green:'#54c98a',shore:'#a89f7c',halo:'#08182a',name:'#a9c6da',snd:'#8fb0c4',in:'#1d1a0e',yel:'#ffd166',road:'#8a7c52',pencil:'#8fa2ae',tuft:'#6d8a5a',wave:'#4a86b0'}};

// what the sky does to the sheet: how grey the water and the land go, and how white the land goes under snow
const SKY={clear:[0,0],partly:[.10,0],cloudy:[.85,0],fog:[.8,.25],rain:[.58,0],snow:[.50,.62],storm:[.72,0]};

/* ---- the lie of the land, in the units of the 804 x 1748 test phone ---- */
// on a tablet held upright the page is packed closer at the top, so heights are squeezed to match
function plan(L,p,s){if(L.wide)return wide(L,p,s);
 const K=[[0,0],[206,78],[410,262],[560,398],[636,500],[1088,830],[1748,1500]],Y=L.W*L.u>760?v=>{let i=1;while(i<K.length-1&&K[i][0]<v)i++;const[a,b]=[K[i-1],K[i]];return p.Y(b[1]+(a[1]-b[1])*(b[0]-v)/(b[0]-a[0]))}:p.Y,P=(x,y)=>[x,Y(y)],m=a=>a.map(q=>P(...q));
 return{
  coast:m([[900,206],[846,226],[800,238],[752,248],[704,252],[668,272],[628,284],[596,306],[560,328],[528,362],[494,386],[484,406],[508,426],[548,434],[600,446],[640,458],[660,490],[694,516],[730,528],[756,558],[768,600],[762,640],[748,676],[742,712],[736,750],[722,794],[694,828],[665,862.700],[633,901.300],[602,938.600],[566,982],[540,1012],[500,1036],[452,1056],[418,1066],[372,1070],[328,1064],[280,1070],[228,1054],[180,1036],[130,1002],[86,968],[52,932],[20,908],[-30,894],[-120,880],[-140,1960],[940,1960]]),
  river:m([[396,1030],[394,1090],[372,1140],[330,1190],[318,1250],[350,1320],[420,1390],[452,1480],[440,1600],[480,1800]]),
  isles:[[92,806,44,27,3,-18],[158,776,8,6,8,0],[462,440,6,4,5,30]].map(([x,y,...q])=>[...P(x,y),...q]),
  shoal:[...P(640,622),96,44],bay:(x,y)=>ease((y-Y(556))/100),chan:m([[-80,664],[60,683.700],[200,703.400],[340,723],[470,741.300],[540,784],[584,827],[624,868]]),basin:[...P(616,868),38],
  front:[P(722,794),P(566,982)],moles:[m([[738,742],[690,752],[640,776],[604,806]]),m([[556,994],[528,962],[518,915],[530,872],[546,848]])],
  rose:[...P(296,908),112],lh:P(500,402),wx:P(660,350),mast:P(753,390),
  marks:[P(728,777.600),P(772,783.800)],at:[56,196,424],range:[1,4],dred:[2,4],sr:92,ln:[...P(538,512),'start'],
  town:[[8,-13],[196,-13],[262,-34],[250,-150],[120,-172],[8,-86]],
  hills:[[690,318,130,60,150],[800,560,60,120,120],[640,1270,190,130,240],[110,1230,150,120,210],[250,1560,240,150,260],[720,1600,160,170,300]].map(([x,y,a,b,h])=>[...P(x,y),a,b,h]),
  roads:[m([[522,410],[566,398],[612,404],[668,398],[730,414],[776,474],[790,560],[786,660],[772,730],[752,800]]),m([[752,800],[716,880],[668,948],[618,1010],[560,1056],[470,1100],[380,1120],[250,1104],[130,1066],[40,1000],[-30,960]]),m([[700,908],[752,1000],[760,1130],[700,1290],[720,1420],[830,1560]])],
  names:[[m([[556,436],[640,439],[738,472]].map(([x,y])=>[x,y-8])),'LANTERN HEAD',{size:17,gap:2,w:600}],[m([[226,656],[380,664],[566,696]]),'HOLLIN BAY',{size:25,gap:11,italic:1}],[m([[664,556],[704,560],[752,584]]),'THIMBLE COVE',{size:12.500,gap:.6,italic:1,w:600}]],
  labs:[[...P(92,810),'PENNY I.',{size:12,w:600}],[...P(648,664),'SPINDLE LEDGE',{size:12,w:600,slant:12}],[...P(736,1018),'QUILLBY',{size:19,face:'serif',w:600,gap:2}],[...P(436,1048),'OTTERBY R',{size:12,w:600,slant:12}]],
  wreck:P(566,640),anch:m([[436,850],[508,862],[500,985],[434,1002]]),cable:[m([[74,838],[86,870],[78,905],[92,962]]),m([[96,836],[108,870],[100,905],[116,980]])],
  marksL:[[...P(652,1066),'SPIRE'],[...P(704,489),'TANK']],arrows:[[...P(118,664),0],[...P(122,732),180]],bar:L.W*L.u>760?null:P(314,192),
  rain:[m([[438,262],[600,232],[770,246],[815,420],[806,690],[740,850],[600,968],[400,1034],[210,1036],[50,960],[6,800],[70,650],[250,636],[420,600],[452,470],[404,350]])],
  squall:m([[610,214],[720,206],[830,300],[830,620],[770,860],[640,990],[440,1050],[230,1070],[40,1040],[-30,960],[110,900],[270,826],[410,720],[520,600],[580,470],[560,340]]),line:m([[96,880],[240,802],[376,700],[486,584],[548,462],[530,340],[580,206]]),
  fogs:[[...P(150,740),430,190],[...P(470,480),300,165]],signs:m([[722,712],[592,702],[150,966],[446,806]]),
note:P(27,1002)}}

const sheet=(k,s)=>{const o={...PAPER[s.dark?'dark':'light']},[g,w]=SKY[s.w],d=o.dark,G=d?['#101a24','#17232e','#21303c','#2b3d4a']:s.w=='storm'?['#e2e6e5','#ccd4d8','#b3bfc6','#98a8b2']:s.w=='fog'?['#dfe5e4','#c9d3d7','#b1c0c8','#9bafba']:['#eaedea','#d8dfe2','#c3ced5','#abbcc6'];
 o.sea=o.sea.map((c,i)=>k.mix(c,G[i],g));o.halo=o.sea[0];const l=c=>k.mix(k.mix(c,d?'#26282a':'#d9d6cc',g*.45),d?'#3f4b5a':'#fbfdfd',w);for(const q of['land','dry','block'])o[q]=l(o[q]);if(s.w=='snow'){o.in=d?'#5d6f82':'#ffffff';o.hill=d?'#8a98a6':'#93a3ad'}return o};

// the same harbor laid out for a computer: the headland stands in the gap between the temperature and the sun's arc, the town in the right margin, open sea and the rose in the left one
function wide(L,p,s){const{W,H}=L,Y=p.Y,z=1/L.u,g0=p.open.gap[0],g1=p.open.gap[2],gw=g1-g0,X=t=>g0+gw*t,m=p.words[1][0]+10,e=W-m,q=a=>a.map(([x,y])=>[x,y]),r=Math.max(40,Math.min(112,(m-16*z)/2-13)),
 A=[e+26,Y(408)],B=[e+44,Math.max(600,Y(560))],c0=[X(-.36),Y(92)],c1=[X(.62),Y(372)],i0=[g1-16*z,Y(406)],i1=[e-70*z,Y(436)],k=(i1[1]-i0[1])/(i1[0]-i0[0]),on=x=>[x,i1[1]+(x-i1[0])*k],o=(t,d)=>{const x=c0[0]+(c1[0]-c0[0])*t,y=c0[1]+(c1[1]-c0[1])*t,h=Math.hypot(c1[0]-c0[0],c1[1]-c0[1]);return[x-(c1[1]-c0[1])/h*d,y+(c1[0]-c0[0])/h*d]};
 const bare=m<110,G={
  coast:[[X(.44),-140],[X(.46),-20],[X(.48),Y(40)],[X(.45),Y(86)],[X(.41),Y(122)],[X(.375),Y(160)],[X(.375),Y(184)],[X(.41),Y(202)],[X(.47),Y(208)],[X(.55),Y(224)],[X(.63),Y(232)],[X(.69),Y(254)],[X(.78),Y(262)],[X(.9),Y(270)],[g1+18*z,Y(296)],[g1+46*z,Y(350)],[g1+96*z,Y(382)],[e-250*z,Y(390)],[e-120*z,Y(386)],[e-20,Y(388)],[e+12,Y(394)],A,[(A[0]*2+B[0])/3,(A[1]*2+B[1])/3],[(A[0]+B[0]*2)/3,(A[1]+B[1]*2)/3],B,[e+34,B[1]+44],[e+6,B[1]+84],[e-90,B[1]+120],[W*.68,B[1]+150],[W*.52,H-70],[W*.42,H+20],[W*.40,H+160],[W+160,H+160],[W+160,-140]],
  river:[[e-10,B[1]+92],[e+34,B[1]+104],[e+70,B[1]+134],[e+84,B[1]+180],[W-m*.42,H-60],[W-m*.36,H+80]],
  isles:[[m*.52,Y(236),Math.min(46,m*.27),25,3,-18],[m*.52+Math.min(60,m*.37),Y(206),8,6,8,0],[X(.29),Y(198),6,4,5,30]],
  shoal:[X(.88),Y(314),66,24],bay:(x,y)=>ease((x-X(.02))/(gw*.22))*ease((y-Y(170))/80),chan:[c0,o(.3,0),o(.6,0),o(.85,0),c1,i0,[(i0[0]+i1[0])/2,(i0[1]+i1[1])/2],i1,on(e-20)],basin:[e-10,Y(452),44],
  front:[A,B],moles:[[[e-170*z,Y(386)],[e-140*z,Y(404)],[e-100*z,Y(413)]],[[B[0]-2,B[1]-6],[e-30,B[1]-10],[e-76*z,B[1]-50],[e-104*z,Y(490)],[e-100*z,Y(458)]]],
  rose:[(m-16*z)/2+5,Y(330)+r+128,r],lh:[X(.392),Y(182)],wx:[X(.68),Y(122)],mast:[Math.max(X(.90),X(.68)+90),Y(186)],marks:[on(e+52),on(e+86)],at:gw<440?[X(.12),X(.55)]:[X(.10),X(.32),X(.545)],range:[5,7],dred:[5,8],sr:70,ln:[X(.355),Y(92),'end'],
  town:[[6,-13],[190,-13],[214,-30],[222,-m],[2,-m],[4,-60]],
  hills:[[X(.72),Y(108),130,52,150],[e-200*z,Y(200),230,100,220],[W-40,Y(230),90,130,240],[W-30,H-90,130,130,280],[W*.66,H+10,260,90,220]],
  roads:[[[X(.405),Y(176)],[X(.5),Y(184)],[X(.7),Y(190)],[X(.88),Y(204)],[g1+60*z,Y(286)],[e-200*z,Y(346)],[e+20,Y(372)],[e+76,Y(430)],[e+86,B[1]-60],[e+88,B[1]+40],[W-m*.2,H-90],[W-m*.1,H+30]],[[e+82,Y(430)],[W-20,Y(400)],[W+40,Y(390)]]],
  names:[[[[X(.45),Y(200)],[X(.64),Y(215)],[X(.86),Y(244)]],'LANTERN HEAD',{size:16,gap:1.600,w:600}],[[o(.42,74),o(.63,74),o(.84,74)],'HOLLIN BAY',{size:17,gap:4,italic:1}],[[[X(.66),Y(268)],[X(.80),Y(279)],[X(.97),Y(294)]],'THIMBLE COVE',{size:11.500,gap:.4,italic:1,w:600}]],
  labs:[[m*.52,Y(240),'PENNY I.',{size:11.500,w:600}],[X(.86),Y(314)+38,'SPINDLE LEDGE',{size:11.500,w:600,slant:12}],[W-Math.min(76,m*.45),B[1]+34,'QUILLBY',{size:18,face:'serif',w:600,gap:1.500}],[e+70,B[1]+96,'OTTERBY R',{size:11.500,w:600,slant:12}]],
  wreck:[X(.70),Y(296)],anch:[[24,Y(330)+6],[m-34,Y(322)],[m-26,Y(330)+88],[20,Y(330)+94]],cable:[[[m*.40,Y(210)],[m*.34,Y(130)],[m*.44,Y(60)],[m*.40,-10]],[[m*.56,Y(210)],[m*.50,Y(130)],[m*.60,Y(60)],[m*.56,-10]]],
  marksL:[[W-m*.55,Y(392),'SPIRE'],[W-m*.62,Y(300),'TANK']],arrows:[[...o(.60,37),0],[...o(.80,-36),180]],bar:[26,H-42],note:[27,H-150],rest:.3,
  rain:[[[X(.28),Y(84)],[X(.5),Y(52)],[X(.8),Y(58)],[g1+80*z,Y(66)],[e-200*z,Y(56)],[e,Y(60)],[W-20,Y(90)],[W+30,Y(240)],[W+20,640],[W-m*.4,790],[e-60,840],[W*.62,800],[X(.7),Y(470)],[X(.3),Y(404)],[X(.06),Y(330)],[X(.10),Y(200)]],[[-30,430],[50,404],[m-20,440],[m+20,600],[m,760],[m*.5,830],[-30,820]]],
  squall:[[X(.74),Y(66)],[g1+90*z,Y(56)],[e-100*z,Y(70)],[W-10,Y(60)],[W+40,Y(300)],[W+30,700],[W-m*.4,850],[e-80,870],[W*.6,830],[X(.55),Y(470)],[X(.52),Y(380)],[X(.62),Y(300)],[X(.64),Y(200)],[X(.60),Y(120)]],line:[[X(.40),Y(480)],[X(.44),Y(384)],[X(.53),Y(300)],[X(.54),Y(200)],[X(.50),Y(120)],[X(.56),Y(40)]],
  fogs:[[X(.22),Y(270),gw*.5,140*z],[30,560,m*1.1,240]],signs:bare?[[g1+20*z,Y(92)],[g1+170*z,Y(456)],[e-190*z,Y(456)]]:[[g1-6*z,Y(92)],[W-m*.3,B[1]+150],[W-m*.42,Y(180)],[g1+170*z,Y(456)]]};
 if(bare){G.isles.splice(0,2);G.labs=G.labs.slice(1,2);G.rose=G.anch=G.bar=null;G.cable=[];G.rain.pop();G.fogs.pop();G.marksL=[]}return G}

/* ---- the chart ---- */
SCN.reg('sea-harbor',{async build(k,s,L){
 const C=k.carto,{f}=k,{lim,ml,xy}=C,{W,H}=L,p=C.page(s,{...L,W:W+.1}),N=sheet(k,s),G=plan(L,p,s),n=C.noise(11),n2=C.noise(29),out=[],WB=L.wide||W*L.u>760?p.words.slice(1,-1):p.words,R=C.room(L.wide?[[p.words[4][0],0,p.words[4][2],p.words[0][3]],...p.words.slice(1)]:p.words); // WB are the words that lie straight on the sheet; the rest have panels of their own
 const inW=(x,y,m=8)=>WB.some(b=>x>b[0]-m&&x<b[2]+m&&y>b[1]-m&&y<b[3]+m);
 // signed distance to a closed shape: more than 0 inside. Called for every point of the grid, so it is written flat.
 const sd=P=>{const m=P.length,X=new Float64Array(m),Z=new Float64Array(m);P.forEach((q,i)=>{X[i]=q[0];Z[i]=q[1]});return(x,y)=>{let b=1e9,h=0;for(let i=0,j=m-1;i<m;j=i++){const ax=X[j],ay=Z[j],dx=X[i]-ax,dy=Z[i]-ay,ex=x-ax,ey=y-ay;let t=(ex*dx+ey*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const u=ex-dx*t,v=ey-dy*t,q=u*u+v*v;if(q<b)b=q;if((Z[i]>y)!=(ay>y)&&x<(X[j]-X[i])*(y-Z[i])/(ay-Z[i])+X[i])h=!h}return h?Math.sqrt(b):-Math.sqrt(b)}};
 // how far a point lies from a line, as long as it is within reach m; anything farther counts as very far, which keeps this quick
 const way=(P,m)=>{const n=P.length,X=P.map(q=>q[0]),Z=P.map(q=>q[1]),x0=Math.min(...X)-m,x1=Math.max(...X)+m,y0=Math.min(...Z)-m,y1=Math.max(...Z)+m;return(x,y)=>{if(x<x0||x>x1||y<y0||y>y1)return 1e4;let b=1e8;for(let i=1;i<n;i++){const ax=X[i-1],ay=Z[i-1],ex=x-ax,ey=y-ay,dx=X[i]-ax,dy=Z[i]-ay;let t=(ex*dx+ey*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const u=ex-dx*t,v=ey-dy*t,q=u*u+v*v;if(q<b)b=q}return Math.sqrt(b)}};
 const coast=C.bend(G.coast.slice(0,-2),20).concat(G.coast.slice(-2)),main=sd(coast),isl=G.isles.map(([x,y,a,b,e,t])=>sd(C.blob(e,x,y,a,b,{turn:t,wob:.3}))),riv=C.bend(G.river,26),chan=C.bend(G.chan,18),[A,B]=G.front,qF=way(G.front,90),qR=way(riv,135),qC=way(C.bend(G.chan,30),40);
 // land: how far a point lies inside the shore (less than 0 on the water)
 const g=C.grid(L,(x,y)=>{const ro=ease((qF(x,y)-14)/70),r=qR(x,y),t=lim((y-riv[0][1])/500);let d=main(x,y)+(C.fbm(n,x/58,y/58,4,.62)*30+n2(x/16,y/16)*4)*ro;
  if(r<60)d=Math.min(d,r-ml(18,9,t)-n(x/40,y/40)*4);for(const q of isl)d=Math.max(d,q(x,y)+n2(x/14,y/14)*2.4);return d},{c:7,M:40});
 // the sea floor in fathoms, as minus numbers; from 0 up to the shore the ground dries at low water
 const deep=C.grid(L,(x,y)=>{const d=g.at(x,y);if(d>4)return .3+d*.05;const w=Math.max(0,-d),r=qR(x,y),b=G.bay(x,y),sh=Math.hypot((x-G.shoal[0])/G.shoal[2],(y-G.shoal[1])/G.shoal[3]),mud=ease(1-r/130)*1.4+b*.5+Math.max(0,n(x/70+9,y/70))*1.6;
  let D=ml(15*(1-Math.exp(-w/110)),4.1*(1-Math.exp(-w/60)),b)*(1+.2*C.fbm(n2,x/120,y/120,2))-mud*Math.exp(-w/34);
  D=D*(1-.97*Math.exp(-sh*sh*1.1))-.5*Math.exp(-sh*sh*7);if(r<20)D=Math.max(D,.75*ease((13-r)/9));const c=Math.min(qC(x,y),Math.hypot(x-G.basin[0],y-G.basin[1])-G.basin[2]+17);if(c<34)D=Math.max(D,6.6*ease((32-c)/12));return d>0?.3+d*.05:-D+.3*Math.exp(-w/9)},{c:7,M:40});
 const wet=(x,y)=>g.at(x,y)<0,T=(v,min=40)=>C.trace(deep,-v,{st:9,min}),shoreL=C.trace(g,0,{st:7,min:26}),land=new Path2D(C.fill(shoreL));

 /* the painted sheet */
 const tint=[[N.sea[1],5],[N.sea[2],3],[N.sea[3],1],[N.dry,0]].map(([c,v])=>[c,T(v,26)]);
 const cv=C.paint(L,q=>{q.fillStyle=N.sea[0];q.fillRect(0,0,W,H);
  for(const[c,l]of tint){q.fillStyle=c;q.fill(new Path2D(C.fill(l)))}
  q.fillStyle=N.land;q.fill(land);
  q.save();q.clip(land);q.lineJoin='round';q.strokeStyle=N.in;for(const[w,a]of[[26,.07],[16,.09],[8,.12]].map(([w,a])=>[w,s.w=='snow'?a*3:a])){q.lineWidth=w;q.globalAlpha=a;q.stroke(land)}q.restore();
 }),pic=cv.firstElementChild,cs=k.canvas(pic.width,150*pic.height/H);cs.getContext('2d').drawImage(pic,0,0);
 out.push(cv,k.top(k.image(cs,0,0,W,cs.height*H/pic.height),1)); // only the top strip is repeated behind the clock

 /* names and marks */
 const ink=N.ink,on={ink,halo:N.halo,hw:4},under=(x,y)=>g.at(x,y)>0?N.land:N.sea[3-[1,3,5].filter(v=>-deep.at(x,y)>v).length],NB=[],own=(x,y,w,h)=>{NB.push([x-w/2,y-h/2,x+w/2,y+h/2]);R.take(x,y,w,h)};let plot='',names='',marks='';
 // a line of lettering that also keeps its place free
 const lab=(x,y,t,o={})=>{const z=o.size||14,w=t.length*(z*(o.wide||.56)+(o.gap||0)),a=o.a=='start'?x+w/2:o.a=='end'?x-w/2:x;NB.push(o.turn?[0,0,0,0]:[a-w/2-3,y-z*.9,a+w/2+3,y+z*.2]);R.take(o.turn%180==90?x:a,o.turn%180==90?y:y-z*.35,o.turn?z*1.2:w,o.turn?w:z*1.1,3);return C.text(x,y,t,{...on,w:500,halo:under(a,y-z*.4),...o})};
 const flare=(x,y,a=135,z=26,c=N.mag)=>`<path d="M0 0C${f(z*.22)} ${f(-z*.3)} ${f(z*.24)} ${f(-z*.8)} 0 ${-z}C${f(-z*.24)} ${f(-z*.8)} ${f(-z*.22)} ${f(-z*.3)} 0 0Z" transform="translate(${xy([x,y])}) rotate(${a})" fill="${c}" opacity=".82"/>`;
 const buoy=(x,y,c,t,o={})=>{own(x+2,y-10,24,36);return(o.lit?flare(x,y,o.lit,24):'')+`<g transform="translate(${xy([x,y])}) rotate(${o.turn??16})"><path d="M0 -3L5.500 -12.500L0 -22L-5.500 -12.500Z" fill="${c}" stroke="${ink}" stroke-width=".9"/><circle r="2.600" fill="${N.sea[0]}" stroke="${ink}" stroke-width="1.300"/></g>`+(t?lab(x+(o.dx??13),y+(o.dy??-10),t,{size:12.5,a:(o.dx??13)<0?'end':'start',w:600}):'')};

 // the compass rose: the outer ring points to true north, the inner one to where a compass points
 const rose=([x,y,r],v)=>{const q=r*.67,z=r/112,m=N.mag,o={ink:m,w:600,face:'sans'};R.take(x,y,r*2+16,r*2+16);
  return`<g><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="none" stroke="${m}" stroke-width="1.200"/><path d="${C.ticks(x,y,r,{every:r<78?2:1,len:[-4,-4,-4]})}" stroke="${m}" stroke-width=".7"/><path d="${C.ticks(x,y,r,{every:5,len:[-7*z,-11*z,-13*z]})+C.ticks(x,y,q,{every:r<78?5:2,len:[-3.500,-3.500,-3.500],turn:v})}" stroke="${m}" stroke-width="1"/><path d="${C.ticks(x,y,q,{every:10,len:[-7,-7,-10],turn:v})}" stroke="${m}" stroke-width="1.200"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="none" stroke="${m}" stroke-width="1"/>`
   +C.figures(x,y,r*(r<78?.75:.78),{size:Math.max(8.5,r*.118),...o})+(r<78?'':C.figures(x,y,q*.735,{size:r*.092,turn:v,skip:a=>a==0,...o}))
   +`<g transform="translate(${xy([x,y])}) rotate(${v})" stroke="${m}" fill="none" stroke-width="1.300"><path d="M0 ${f(q-14)}V${f(-q+14)}M0 ${f(-q+2)}L-4.500 ${f(-q+15)}H0M-${f(q-34)} 0H${f(q-34)}"/><path d="M0 ${f(-q+2)}L4.500 ${f(-q+15)}H0Z" fill="${m}"/></g>`
   +`<path d="M0 ${f(-r-13)}L2.700 ${f(-r-4.500)}L11 ${f(-r-4.500)}L4.300 ${f(-r+.5)}L6.700 ${f(-r+8)}L0 ${f(-r+3.500)}L-6.700 ${f(-r+8)}L-4.300 ${f(-r+.5)}L-11 ${f(-r-4.500)}L-2.700 ${f(-r-4.500)}Z" transform="translate(${xy([x,y])})" fill="${m}"/>`
   +(r<78?'':C.text(x,y,`<tspan x="0" dy="-7">VAR ${Math.abs(v)}°15′W (2026)</tspan><tspan x="0" dy="21">ANNUAL DECREASE 5′</tspan>`,{size:r*.074,turn:v,...o,halo:N.sea[1],hw:3}))+'</g>'};

 // the lighthouse, its sectors of coloured light and its note
 const[lx,ly]=G.lh,arc=(r,a,b)=>{const q=t=>xy([lx+Math.sin(t*RAD)*r,ly-Math.cos(t*RAD)*r]);return`M${q(a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${q(b)}`},ray=(a,r)=>`M${xy([lx+Math.sin(a*RAD)*16,ly-Math.cos(a*RAD)*16])}L${xy([lx+Math.sin(a*RAD)*r,ly-Math.cos(a*RAD)*r])}`,SEC=[[122,166,N.red,'R'],[166,256,N.yel,'W'],[256,318,N.green,'G']],sr=G.sr;
 marks+=`<path d="${ray(122,228)+ray(166,190)+ray(256,104)+ray(318,104)}" stroke="${ink}" stroke-width="1" stroke-dasharray="7 5" opacity=".6" fill="none"/>`+SEC.map(([a,b,c,t])=>{const m=(a+b)/2;own(lx+Math.sin(m*RAD)*(sr-16),ly-Math.cos(m*RAD)*(sr-16),18,18);return`<path d="${arc(sr,a+1,b-1)}" stroke="${c}" stroke-width="5" opacity=".75" fill="none"/><path d="${arc(sr+4,a,b)+arc(sr-4,a,b)}" stroke="${ink}" stroke-width=".7" fill="none" opacity=".7"/>`+C.text(lx+Math.sin(m*RAD)*(sr-16),ly-Math.cos(m*RAD)*(sr-16)+4,t,{...on,size:12,w:700})}).join('');
 marks+=flare(lx,ly,205,40)+`<path d="${[...Array(10)].map((_,i)=>{const a=i*36*RAD,r=i%2?4.2:10;return(i?'L':'M')+xy([lx+Math.sin(a)*r,ly-Math.cos(a)*r])}).join('')}Z" fill="${ink}" stroke="${N.halo}" stroke-width="1.500" paint-order="stroke"/><circle cx="${lx}" cy="${f(ly)}" r="1.800" fill="${N.halo}"/>`;R.take(lx,ly,30,30);
 names+=lab(G.ln[0],G.ln[1],'Fl 4s 62ft 14M',{size:14,a:G.ln[2],w:600})+lab(G.ln[0],G.ln[1]+17,'HORN',{size:13,a:G.ln[2],w:600});

 // the dredged channel, its buoys and the range line that leads in
 const sides=C.bend(G.chan.slice(0,-1),14),cd=[17,-17].map(d=>`<path d="${C.strokes([C.beside(sides,d)],L,{closed:false})}"/>`).join(''),[r1,r2]=G.marks,CH=C.bend(G.chan,4),cx=x=>{let b=0;CH.forEach((q,i)=>{if(Math.abs(q[0]-x)<Math.abs(CH[b][0]-x))b=i});const a=CH[Math.max(0,b-2)],c=CH[Math.min(CH.length-1,b+2)],m=Math.hypot(c[0]-a[0],c[1]-a[1]);return[...CH[b],(c[0]-a[0])/m,(c[1]-a[1])/m]};
 marks+=`<g fill="none" stroke="${ink}" stroke-width="1.300" stroke-dasharray="9 5" opacity=".85">${cd}</g><path d="M${xy(G.chan[G.range[0]])}L${xy(G.chan[G.range[1]])}" stroke="${ink}" stroke-width=".9" opacity=".7"/><path d="M${xy(G.chan[G.range[1]])}L${xy(r2)}" stroke="${ink}" stroke-width=".9" stroke-dasharray="5 4" opacity=".7"/>`;
 const course=C.bend(C.beside(C.bend(G.chan,24),7),24);marks+=`<path d="${C.strokes([course],L,{closed:false})}" fill="none" stroke="${N.pencil}" stroke-width="1.300" opacity=".6"/>`;
 const BL=[],pair=(x,a,b,la,lb,o={})=>{const[u,v,c,d]=cx(x);if(la)BL.push([u+d*20,v-c*20,'G']);if(lb)BL.push([u-d*24,v+c*24+7,'R']);return buoy(u+d*20,v-c*20,N.green,a,{lit:la&&-40,...o})+buoy(u-d*24,v+c*24+7,N.red,b,{lit:lb&&140,dy:-3,...o})};
 G.at.forEach((x,i,a)=>marks+=pair(x,`“${i*2+1}”`,`“${i*2+2}”`,i!=1||a.length<3,!i));
 for(const l of[C.beside(sides,17),C.beside(sides,-17),G.chan.slice(0,5),[G.chan[G.range[0]],r1]])for(const q of C.even(l,20,false))R.take(...q,20,9);
 names+=C.along(C.bend(C.beside(C.bend(G.chan.slice(...G.dred),30),-5.500),24),'DREDGED 6 FMS 2026',{size:10,gap:1,face:'sans',w:600,ink,halo:N.halo,hw:3});

 // harbor works: moles, piers and a marina, with straight edges that no noise has touched
 const ux=(B[0]-A[0]),uy=(B[1]-A[1]),ul=Math.hypot(ux,uy),tx=ux/ul,ty=uy/ul,nx=-ty,ny=tx,Q=(t,o)=>[A[0]+tx*t+nx*o,A[1]+ty*t+ny*o];
 const sg=wet(...Q(ul/2,30))?1:-1,S=(t,o)=>Q(t,o*sg),box=(t,o,w,l)=>'M'+[S(t-w/2,o),S(t-w/2,o+l),S(t+w/2,o+l),S(t+w/2,o)].map(xy).join('L');
 let pier='',slips='';[[26,38,11],[56,46,9],[84,46,12],[112,34,9]].forEach(([t,l,w])=>pier+=box(t,-5,w,l+5));
 for(let i=0;i<3;i++){const t=ul*.60+i*24+4;slips+=`M${xy(S(t,-2))}L${xy(S(t,40))}`;for(let o=9;o<40;o+=6)slips+=`M${xy(S(t-7,o))}L${xy(S(t+7,o))}`}
 const mole=G.moles.map(q=>k.curve(q)).join('');
 marks+=`<path d="${mole}" fill="none" stroke="${N.shore}" stroke-width="8.500" stroke-linecap="round"/><path d="${mole}" fill="none" stroke="${N.block}" stroke-width="5" stroke-linecap="round"/><path d="${pier}" fill="${N.land}" stroke="${N.shore}" stroke-width="1.700" stroke-linejoin="round"/><path d="${slips}" stroke="${N.shore}" stroke-width="1.300" fill="none"/>`;
 const t1=G.moles[0].at(-1),t2=G.moles[1].at(-1);marks+=flare(...t1,-60,20)+flare(...t2,120,20)+[t1,t2].map(q=>`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="3" fill="${ink}"/>`).join('');
 // the range marks
 marks+=G.marks.map(([x,y])=>flare(x,y,60,22)+`<path d="M${xy([x-5,y+5])}L${xy([x,y-7])}L${xy([x+5,y+5])}Z" fill="${N.halo}" stroke="${ink}" stroke-width="1.400"/><circle cx="${f(x)}" cy="${f(y+1)}" r="1.300" fill="${ink}"/>`).join('');

 // the town: blocks between streets that run with the waterfront
 let blk='';const tp=G.town.map(q=>S(...q)),rq=k.rnd(77),rds=G.roads.map(q=>C.bend(q,16));
 for(let i=0;i<14;i++)for(let j=0;j<11;j++){const a=10+i*20+(i>5?6:0),b=-14-j*15-(j>3?6:0),c=[S(a,b),S(a+17,b),S(a+17,b-12),S(a,b-12)],z=rq(),mid=[(c[0][0]+c[2][0])/2,(c[0][1]+c[2][1])/2];if(z<.9&&rds.every(q=>C.near(q,...mid)>10)&&c.every(q=>C.inPoly(tp,...q)&&g.at(...q)>5))blk+=k.poly(z<.12?[c[0],c[1],[(c[1][0]+c[2][0])/2,(c[1][1]+c[2][1])/2],[(c[0][0]+c[3][0])/2,(c[0][1]+c[3][1])/2]]:c)}
 let lamps='';{const rl=k.rnd(19);blk.replace(/M(\S+) (\S+)L/g,(_,a,b)=>{if(rl()<.62)lamps+=`M${f(+a-2)} ${f(+b+2)}h.1`})}
 let sheds='';[[41,18,8],[70,20,8],[98,16,8],[28,13,7]].forEach(([t,w,l])=>sheds+=box(t,-3,w,-l)+'Z');
 const road=rds.map(q=>C.strokes([q],L,{closed:false,hole:(x,y)=>g.at(x,y)<3})).join('');
 marks=`<path d="${road}" fill="none" stroke="${N.road}" stroke-width="4.600"/><path d="${road}" fill="none" stroke="${N.land}" stroke-width="2.400"/><path d="${blk}" fill="${N.block}" stroke="${N.road}" stroke-width=".6"/><path d="${sheds}" fill="${ink}" opacity=".8"/>`+marks;

 // the weather station and its signal mast
 const[wx,wy]=G.wx;R.take(wx,wy,150,130);plot+=C.station(wx,wy,{...s,w:''},{ink,paper:N.halo,len:52});
 // the figures round the station stand where weather maps put them, but step aside for the wind barb
 {const T=(window.SCSET||{}).temp=='C'?v=>Math.round((v-32)*5/9):Math.round,cl=s.wind*C.KT<2.5,slot=(a,q)=>{let d=((a-s.dir)%360+540)%360-180;if(!cl){if(d>=0&&d<52)a+=52-d;else if(d<0&&d>-34)a-=34+d}return[wx+Math.sin(a*RAD)*q,wy-Math.cos(a*RAD)*q*.86]},o={size:17,ink,w:700,halo:N.land,hw:4};let[a,b]=slot(303,38);plot+=C.text(a,b+6,T(s.temp),o);[a,b]=slot(237,38);plot+=C.text(a,b+6,T(s.dew),o);[a,b]=slot(57,40);plot+=C.text(a,b+6,String(Math.round(s.pres*10)%1000).padStart(3,'0'),o);if(/rain|snow|fog|storm/.test(s.w)){[a,b]=slot(!cl&&Math.abs(((270-s.dir)%360+540)%360-180)<48?118:270,31);plot+=C.sign(s.w,a,b,9,/fog|snow/.test(s.w)?ink:N.mag,s.amt)}}

 // names: upright on land, slanted on water
 names+=(G.rose?rose(G.rose,-14):'')+G.marksL.map(([x,y,q])=>{R.take(x,y,16,16);return`<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${N.halo}" stroke="${ink}" stroke-width="1.300"/><circle cx="${f(x)}" cy="${f(y)}" r="1.400" fill="${ink}"/>`+lab(x+9,y+4,q,{size:10.500,a:'start',w:600})}).join('');
 for(const[q,nm,{size:z0,gap:g0,...o}]of G.names){const l=C.bend(q,14),tot=l.length*14,need=nm.length*(z0*.78+g0),e=Math.min(1,tot/need),size=f(z0*e),ln=need*e,sl=o.italic,u=l[l.length>>1];if(e<.55)continue;l.forEach((v,i)=>Math.abs((i+.5)*14-tot/2)<ln/2+8&&own(v[0],v[1]-size*.3,16,size*1.15));names+=C.along(l,nm,{ink:sl?N.name:ink,w:500,halo:under(...u),hw:4,...o,size,gap:g0*e})}
 for(const[x,y,q,o]of G.labs)names+=lab(x,y,q,{ink:o.slant?N.name:ink,...o});
 for(const l of [...G.moles,G.front,[r1,r2],[S(20,14),S(120,14)],[S(20,32),S(120,32)],[S(ul*.58,24),S(ul*.95,24)]])for(const q of C.even(l,12,false))R.take(...q,18,18);

 // dangers: rocks that cover, a wreck, each in its dotted ring
 const dot=(x,y,a,b)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${a}" ry="${b}" fill="${N.sea[2]}" fill-opacity=".7" stroke="${ink}" stroke-width="1.300" stroke-dasharray=".1 3.400" stroke-linecap="round"/>`,rock=(x,y)=>`<path d="M${xy([x-4,y])}h8M${xy([x-2,y-3.500])}l4 7M${xy([x+2,y-3.500])}l-4 7" stroke="${ink}" stroke-width="1.200"/>`;
 const[hx,hy]=G.shoal,[kx,ky]=G.wreck;marks+=dot(hx-6,hy+2,26,13)+rock(hx-17,hy+4)+rock(hx-3,hy-2)+rock(hx+9,hy+6)+(g.at(hx+62,hy-22)<-14?dot(hx+62,hy-22,9,8)+rock(hx+62,hy-22):'')+dot(kx,ky,19,10)+`<path d="M${xy([kx-13,ky])}h26M${xy([kx-6,ky-4])}v8M${xy([kx,ky-6])}v12M${xy([kx+6,ky-4])}v8" stroke="${ink}" stroke-width="1.300"/>`;R.take(hx-6,hy+2,56,28);R.take(hx+62,hy-22,20,20);R.take(kx,ky,42,24);names+=lab(kx,ky+23,'Wk',{size:12,slant:12});
 // the anchorage, the cables and the arrows of the traffic lanes, in magenta like everything a ship must obey
 const mg=`fill="none" stroke="${N.mag}"`;
 if(G.anch){const am=G.anch.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4],[0,0]);marks+=`<path d="${k.poly(G.anch)}" ${mg} stroke-width="1.600" stroke-dasharray="9 4"/><path d="M0 -13V13M-6 -8H6M-10 5Q-8 13 0 13Q8 13 10 5M-13 8L-10 4L-7 8M7 8L10 4L13 8" transform="translate(${xy(am)})" ${mg} stroke-width="2"/><circle cx="${f(am[0])}" cy="${f(am[1]-16)}" r="3" ${mg} stroke-width="1.600"/>`;R.take(am[0],am[1],34,44);for(const q of C.even([...G.anch,G.anch[0]],12,false))R.take(...q,13,13);names+=lab(am[0],am[1]+34,'ANCHORAGE',{size:8.500,ink:N.mag,w:700})}
 marks+=`<path d="${G.cable.map(q=>{const l=C.even(C.bend(q,3),2.500,false);return k.line(C.beside(l,0).map((e,i)=>[e[0]+Math.sin(i*1.05)*2.600,e[1]]).filter(e=>wet(...e)))}).join('')}" ${mg} stroke-width="1.300"/>`;for(const c of G.cable)for(const q of C.even(c,14,false))R.take(...q,14,14);
 marks+=G.arrows.map(([x,y,a])=>{R.take(x,y,52,18);const v=C.near([[0,0],[1,1]],0,0)+Math.atan2(G.chan[2][1]-G.chan[1][1],G.chan[2][0]-G.chan[1][0])/RAD;return`<path d="M-22 -3.500H8V-8L22 0L8 8V3.500H-22Z" transform="translate(${xy([x,y])}) rotate(${f(v+a)})" ${mg} stroke-width="1.500" stroke-linejoin="round"/>`}).join('');

 const[bx,by]=G.bar||[0,0],bw=L.wide?Math.min(110,p.words[4][0]-40):120;if(G.bar)R.take(bx+bw/2,by+2,bw+16,44);R.take(...G.note,22,170);

 /* depths: figures scattered as a surveyor leaves them, closer together where a ship has to look out */
 // each figure of a long list has its own place, so all the depths are one piece of lettering
 const cast=(list,z,o='')=>{let X=[],Z=[],t='';for(const[x,y,q]of list)for(let i=0;i<q.length;i++){X.push(f(x+i*z*.58));Z.push(f(y));t+=q[i]}return`<text x="${X.join(' ')}" y="${Z.join(' ')}" font-size="${z}" ${o}>${t}</text>`};
 const big=[],low=[],rs=k.rnd(503),spots=[];let dry='';for(let j=0;j<H/24+1;j++)for(let i=0;i<W/30+1;i++)spots.push([i*30+(j%2)*15+(rs()-.5)*16,j*24+(rs()-.5)*12,rs()]);
 const pts=[];for(const[x,y,z]of spots){if(x<24||x>W-24||!wet(x,y)||g.at(x,y)>-11)continue;const v=-deep.at(x,y),c=C.near(chan,x,y),near=Math.hypot(x-G.shoal[0],(y-G.shoal[1])*1.6),gap=ml(27,62,ease((Math.min(c,near,-g.at(x,y)*2.2)-30)/190));if(!R.ok(x,y,26,16,2)||pts.some(q=>Math.hypot(q[0]-x,(q[1]-y)*1.25)<gap))continue;pts.push([x,y]);R.take(x,y,26,15);
  if(v<0){big.push([x-4,y+5,String(Math.max(1,Math.round(-v*6)))]);dry+=`M${xy([x-5,y+8])}h10`;continue}let a=Math.floor(v),b=Math.round((v-a)*6);if(b==6){a++;b=0}const t=String(a),q=v<11&&b;big.push([x-t.length*4.4-(q?3:0),y+5,t]);if(q)low.push([x+t.length*4.4-3,y+8.500,String(b)])}
 // the ground of the land: hill lines every 40 feet, heights on the tops, and marsh along the river
 const hf=(x,y)=>G.hills.reduce((a,[X,Z,u,v,h])=>a+h*Math.exp(-(((x-X)/u)**2+((y-Z)/v)**2)*1.4),0)*(1+.35*C.fbm(n,x/90+5,y/90,3))+18*C.fbm(n2,x/60,y/60,3),hg=C.grid(L,hf,{c:11,M:30}),hole=(x,y)=>g.at(x,y)<9||qR(x,y)<34;
 let hl='',hb='',ht='';for(let v=40;v<340;v+=40){const l=C.trace(hg,v,{st:11,min:70});if(v%120)hl+=C.strokes(l,L,{hole});else{const sp=C.spots(l,R,{w:34,h:16,gap:260,most:2,ok:(x,y)=>g.at(x,y)>26&&x>30&&x<W-30&&!hole(x,y)});hb+=C.strokes(l,L,{hole:(x,y)=>hole(x,y)||sp.some(q=>Math.hypot(x-q[0],y-q[1])<17)});for(const q of sp)ht+=C.text(q[0],q[1]+4,v,{size:11.5,turn:q[2],ink:N.hill,w:600})}}
 let tuft='';{const rm=k.rnd(91);for(let y=G.river[0][1]-10;y<H;y+=15)for(let i=0;i<5;i++){const q=riv.reduce((a,b)=>Math.abs(b[1]-y)<Math.abs(a[1]-y)?b:a),x=q[0]+(rm()-.5)*110,z=y+(rm()-.5)*10,d=g.at(x,z);if(d<4||d>40||!R.ok(x,z,14,10,1))continue;R.take(x,z,16,10);tuft+=`M${xy([x-6,z])}h12M${xy([x-3,z-1.500])}l-1.500 -4M${xy([x,z-1.500])}v-5M${xy([x+3,z-1.500])}l1.500 -4`}}
 const bn=['S','M','hrd','Sh','S','rky','M','S Sh','G','M','S','hrd'];let bi=0,bot='';for(let i=9;i<pts.length&&bi<bn.length*2;i+=6){const[x,y]=[pts[i][0]+4,pts[i][1]+19];if(wet(x,y+4)&&g.at(x,y)<-14&&R.ok(x,y,24,12,1)){R.take(x,y,24,12);bot+=C.text(x,y+4,bn[bi++%12],{size:11.5,ink:N.snd,w:500,slant:14,face:'serif'})}}
 let cf='';const con=[1,3,5,10].map(v=>{const l=T(v),sp=v>1?C.spots(l,R,{w:20,h:14,gap:230,most:v==3?2:3,steep:.98,ok:(x,y)=>x>30&&x<W-30&&!inW(x,y,20)}):[];for(const q of sp)cf+=C.text(q[0],q[1]+3.500,v,{size:10,turn:q[2],ink:N.fine,w:700});return`<path d="${C.strokes(l,L,{hole:(x,y)=>pts.some(q=>Math.abs(q[0]-x)<14&&Math.abs(q[1]-y)<9)||sp.some(q=>Math.hypot(q[0]-x,q[1]-y)<10)})}" stroke-width="${v==5||v==10?1.4:1}"/>`}).join('');
 const deepF=`<g fill="${N.snd}" font-family="${C.FACE.sans}" font-weight="500" font-style="italic">${cast(big,15)}${cast(low,10.5)}<path d="${dry}" stroke="${N.snd}" stroke-width="1.200"/></g>`+bot;
 out.push(k.top(k.full(L,`<g mask="url(#hq)"><g fill="none" stroke="${N.hill}"><path d="${hl}" stroke-width=".9" opacity=".6"/><path d="${hb}" stroke-width="1.300" opacity=".75"/></g>${ht}<path d="${tuft}" stroke="${N.tuft}" stroke-width="1.100" fill="none"/><g fill="none" stroke="${N.fine}" opacity=".8">${con}</g>${cf}<path d="${C.strokes(shoreL,L)}" fill="none" stroke="${N.shore}" stroke-width="2.200"/>${marks}${names}</g>${deepF}`,C.quiet('hq',WB,L)),1));
 // the edge of the sheet, over the weather: a scale of latitude, one black or white step a minute
 const bar=!G.bar?'':`<g stroke="${ink}" stroke-width="1.100"><path d="M${xy([bx,by])}h${f(bw)}v5h${f(-bw)}Z" fill="${N.halo}"/><path d="M${xy([bx,by])}h${f(bw/4)}v5h${f(-bw/4)}ZM${xy([bx+bw/2,by])}h${f(bw/4)}v5h${f(-bw/4)}Z" fill="${ink}"/></g>`+[0,.5,1].map(q=>C.text(bx+bw*q,by-5,['0','500','1000'][q*2],{...on,size:10,w:600,a:q?q==1?'end':'middle':'start'})).join('')+C.text(bx+bw/2,by+17,'YARDS',{...on,size:9.500,w:600,gap:1.500});let edge; {let sc='',tk='';const st=L.wide?64:60;for(let y=-st*.4,i=0;y<H+st;y+=st,i++)for(const[a,z]of[[0,1],[W,-1]]){if(i%2)sc+=`M${f(a+z*4.500)} ${f(y)}h${z*4}v${st}h${-z*4}Z`;for(let j=0;j<10;j++)tk+=`M${f(a+z*12)} ${f(y+st*j/10)}h${-z*(j?j==5?3.500:2.400:9)}`}
  edge=k.top(k.full(L,`<path d="M0 0H12V${H}H0ZM${W} 0H${f(W-12)}V${H}H${W}Z" fill="${N.halo}"/><path d="${sc}" fill="${ink}"/><path d="M4.500 0V${H}M8.500 0V${H}M12 0V${H}M${f(W-4.500)} 0V${H}M${f(W-8.500)} 0V${H}M${f(W-12)} 0V${H}${tk}" stroke="${ink}" stroke-width=".9" fill="none"/>`+C.text(G.note[0],G.note[1],'NOT FOR NAVIGATION',{size:9.500,turn:-90,gap:1.600,w:700,ink,halo:L.wide?N.halo:N.land,hw:3})+bar),1)}
 let still=out.length; // the light and the weather go in here, over the sheet and under what moves on it

 /* the sea: rows of crests that run with the wind, closer and longer as it rises */
 if(/fog|rain|snow|storm/.test(s.w))for(const q of G.signs)R.take(...q,64,64);
 const wd=(s.dir+180)*RAD,ax=Math.sin(wd),ay=-Math.cos(wd),blow=Math.min(1,s.wind/38);
 if(s.wind>=3){const sp=ml(74,40,blow),ln=ml(26,52,blow),hg=ml(5,11,blow),GR=[['',''],['','']],rm=k.rnd(61),RR=Math.hypot(W,H)/2,at2=[[],[]];
  for(let j=-Math.ceil(RR/sp);j<RR/sp;j++)for(let i=-Math.ceil(RR/sp/1.3);i<RR/sp/1.3;i++){const u=(i+(j&1)/2)*sp*1.3+(rm()-.5)*14,v=j*sp+(rm()-.5)*14,x=W/2+u*-ay+v*ax,y=H/2+u*ax+v*ay;if(x<20||x>W-20||y<4||y>H||g.at(x,y)>-ln*.7||!wet(x,y))continue;const wd2=WB.some(b=>x>b[0]-12&&x<b[2]+12&&y>b[1]-12&&y<b[3]+12);if(!wd2&&!R.ok(x,y,ln*.7,14))continue;
   const P=(a,b)=>xy([x-ay*a+ax*b,y+ax*a+ay*b]),V=(a,b)=>xy([-ay*a+ax*b,ax*a+ay*b]),h=ln/2;GR[(i+j)&1][wd2?1:0]+=`M${P(-h,0)}q${V(ln/6,hg)} ${V(ln/3,0)}q${V(ln/6,hg)} ${V(ln/3,0)}q${V(ln/6,hg)} ${V(ln/3,0)}`+(blow>.4&&(i&1)?`M${P(-ln/3,-hg-1)}q${V(ln/6,hg)} ${V(ln/3,0)}q${V(ln/6,hg)} ${V(ln/3,0)}`:'');at2[(i+j)&1].push([x,y])}
  const t=ml(11,6.5,blow);GR.forEach((d,i)=>at2[i].length&&out.push(C.drift(C.boxed(at2[i],34,`<g fill="none" stroke="${N.wave}" stroke-width="${f(ml(1.400,2.100,blow))}" stroke-linecap="round"><path d="${d[0]}" opacity="${ml(.6,.9,blow).toFixed(2)}"/><path d="${d[1]}" opacity=".2"/></g>`),ax*ml(12,26,blow),ay*ml(12,26,blow),t,i*t/2)))}

 /* the boat on its pencilled course, keeping to the right of the channel */
 const lee=Math.sin((s.dir+180-98)*RAD)>=0?1:-1;
 out.push(...C.follow(k.part(0,0,44,110,`<g fill="none" stroke="${N.dark?'#9cc4dc':'#ffffff'}" stroke-linecap="round"><path d="M18 74Q15 88 7 104M26 74Q29 88 37 104" stroke-width="1.800" opacity=".8"/><path d="M22 78V100" stroke-width="3" opacity=".5"/></g><path d="M22 33Q30.500 46 29.500 61Q28.800 72 26 75H18Q15.200 72 14.500 61Q13.500 46 22 33Z" fill="#fff" stroke="${N.dark?'#0a1622':ink}" stroke-width="1.700"/><path d="M19.500 62H24.500V71H19.500Z" fill="${N.block}" stroke="${N.dark?'#0a1622':ink}" stroke-width=".8"/><path d="M0 0Q${lee*12} 9 ${lee*(6-blow*3)} 24Q${lee*3} 12 0 0ZM0 -14Q${lee*8} -5 ${lee*5} 3Q${lee*1.500} -4 0 -14Z" transform="translate(22 49)" fill="${N.red}" stroke="${N.dark?'#0a1622':'#7d1130'}" stroke-width=".9" stroke-linejoin="round"/><circle cx="22" cy="49" r="1.500" fill="#14202b"/>`),44,110,course,{t:ml(210,135,Math.min(1,s.wind/16))+Math.max(0,s.wind-22)*4,rest:G.rest||.4,lean:lee*-ml(0,7,blow)}));

 /* the signal mast: the pennants and flags US coasts fly for wind, or their lamps by night */
 const gale=Math.max(s.wind,s.gust*.8),lv=gale>=74?4:gale>=55?3:gale>=39?2:gale>=25?1:0,[mx,my]=G.mast,sd1=s.left?-1:1;
 out.push(k.part(mx-22,my-96,44,104,`<path d="M22 100V8" stroke="${N.land}" stroke-width="6"/><path d="M10 101H34M22 100V8M11 22H33M22 34L11 22M22 34L33 22" stroke="${ink}" stroke-width="2.200" fill="none"/><circle cx="22" cy="7" r="3" fill="${ink}"/>`));
 if(lv){if(s.p!='night'){const n=lv%2?1:2,sq=lv>2;for(let i=0;i<n;i++)out.push(k.anim(k.part(sd1>0?mx+1:mx-36,my-74+i*27,35,24,`<g transform="${sd1>0?'':'translate(35 0) scale(-1 1)'}"><path d="${sq?'M0 1Q9 -2 17 1T33 1V23Q26 26 17 23T0 23Z':'M0 1Q11 1 19 5T34 11Q26 15 19 17T0 23Z'}" fill="${N.dark?'#e0405a':'#d3202f'}" stroke="${N.dark?'#0a1622':'#8c1220'}" stroke-width="1"/>${sq?'<path d="M11 7H25V17H11Z" fill="#14181d"/>':''}</g>`),'sway',{t:1.6+i*.3,a:5,o:sd1>0?'0% 50%':'100% 50%',off:i}))}
  else{const c=[['r','w'],['w','r'],['r','r'],['r','w','r']][lv-1];out.push(k.part(mx-20,my-80,40,80,c.map((q,i)=>`<circle cx="20" cy="${f(14+i*24)}" r="13" fill="url(#lp${q})"/><circle cx="20" cy="${f(14+i*24)}" r="5" fill="${q=='r'?'#ff4a55':'#fff6d8'}" stroke="${ink}" stroke-width="1"/>`).join(''),{defs:k.rg('lpr',[[0,'#ff4a55',.8],[1,'#ff4a55',0]])+k.rg('lpw',[[0,'#ffe9a8',.9],[1,'#ffe9a8',0]])}))}}

 /* light: warm from the side of the sun when it is low, lamplight on the light sheet by night */
 const veil=css=>k.top(k.el('scl','background:'+css),1),dusk=s.p=='dawn',night=s.p=='night',dull=/clear|partly/.test(s.w)?1:.55,wash=[];
 if(dusk){const c=s.rise?['255,158,84','255,196,128']:['236,98,72','255,164,104'],a=(N.dark?.15:.34)*dull;wash.push(veil(`linear-gradient(${s.rise?'to left':'to right'},rgba(${c[0]},${a}),rgba(${c[1]},${f(a*50)/100}) 46%,rgba(${c[1]},${N.dark?0:.05}))`))}
 if(night)wash.push(veil(N.dark?'radial-gradient(90% 60% at 50% 44%,rgba(1,5,12,0),rgba(1,5,12,.42))':'radial-gradient(95% 60% at 48% 42%,rgba(255,206,128,.20),rgba(150,120,110,.17) 38%,rgba(48,54,100,.29) 72%,rgba(26,32,76,.44))'));

 /* the weather, in the signs charts and weather maps have for it */
 const keep=[[wx-58,wy-60,wx+110,wy+62],...NB],free=(x,y)=>x>14&&x<W-14&&!inW(x,y)&&!keep.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]),X=[],amt=s.w=='storm'?Math.max(.75,s.amt):s.amt,ink2=N.dark?'#9fc0da':'#2f5a7c';
 const Rn=G.rain,inR=(x,y)=>Rn.some(P=>C.inPoly(P,x,y)),bbox=P=>[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];
 // an area of weather: a wash with a clear edge, thinner behind the words
 const area=(d,c,a,line,lw=1.8,dash='')=>k.top(k.full(L,`<g mask="url(#hw)"><g mask="url(#hv)"><path d="${d}" fill="${c}" fill-opacity="${a}"/><path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" ${dash} opacity=".8"/></g></g>`,C.quiet('hw',WB,L,s.w=='storm'?.6:.74,30)+C.quiet('hv',WB,L,s.w=='storm'?.6:.74,56)),1);
 const strokes2=(P,z,ins)=>{const a=(s.left?1:-1)*ml(12,34,blow),b=bbox(P),gap=ml(19,14,amt),len=ml(17,25,amt)*z,rest=len*.55,In=(x,y)=>free(x,y)&&ins(x,y),e=Math.sin(a*RAD),c=Math.cos(a*RAD),t=ml(5.5,3.6,amt);
  return[0,1].map(i=>C.drift(C.boxed(P,6,`<path d="${C.hatch([b[0]+i*gap*c,b[1]+i*gap*e,b[2]+i*gap*c,b[3]+i*gap*e],In,{a,gap:gap*2,len,rest})}" stroke="${ink2}" stroke-width="${f(ml(1.6,2.300,amt)*z)}" stroke-linecap="round" opacity="${N.dark?.62:.66}"/>`),-e*13,c*13,t,i*t/2))};
 const signs=(w,n,r,c)=>G.signs.slice(0,n).map(([x,y])=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*1.55)}" fill="${N.sea[1]}" opacity=".86"/>`+C.sign(w,x,y-(w=='rain'?r*.25:0),r,c,amt)).join('');
 if(s.w=='partly'){const q=N.dark?'rgba(0,5,14,.42)':'rgba(44,74,104,.17)';[[.74,.235,190,72,150],[.13,.475,170,64,180],[.72,.60,200,76,165],[.30,.755,190,70,200]].slice(0,s.cloud>34?4:2).forEach(([x,y,a,b,t],i)=>{const w=a*2+90,h=b*2+90,z=.6,cv=k.canvas(w*z,h*z),c=cv.getContext('2d'),rb=k.rnd(300+i*7);
  // a puffy shape thrown as a shadow only, which gives it its soft edge
  c.scale(z,z);c.shadowColor=q;c.shadowBlur=13;c.shadowOffsetX=2e3*z;c.beginPath();for(let j=0;j<15;j++){const u=(j+.5)/15*2-1,v=Math.sqrt(1-u*u),e=(.30+.26*rb())*b*(.5+v),X=w/2+u*a*.86-2e3,Y=h/2+(rb()-.5)*b*1.1*v;c.moveTo(X+e*1.5,Y);c.ellipse(X,Y,e*1.5,e,0,0,TAU)}c.fill();
  X.push(k.top(k.fly(k.image(cv,0,H*y-h/2,w,h),s.left?{x0:W+20,x1:-w-20,t:t-blow*70,rest:W*x-w/2,off:i*41}:{x0:-w-20,x1:W+20,t:t-blow*70,rest:W*x-w/2,off:i*41}),H*y-h/2<150))})}
 if(s.w=='cloudy'){X.push(area(Rn.map(P=>C.scallop(P.map(([x,y])=>[x-8,y-12]),15)).join(''),N.dark?'#8fa0ae':'#5c6b78',N.dark?.17:.22,ink,2.2))}
 if(s.w=='rain'){const d=C.fill(Rn),rk=k.rnd(37),pt=[];for(let i=0;i<260&&pt.length<18;i++){const x=rk()*W,y=rk()*H;if(inR(x,y)&&free(x,y)&&g.at(x,y)<-14&&pt.every(q=>Math.hypot(q[0]-x,q[1]-y)>58))pt.push([x,y])}
  X.push(area(d,N.dark?'#7d9ab4':'#4d718f',(N.dark?.17:.24)+amt*.08,ink2),k.anim(C.boxed(Rn.flat(),4,`<path d="${pt.map(([x,y])=>[5,10].map(r=>`M${xy([x-r,y])}a${r} ${f(r*.8)} 0 1 0 ${r*2} 0a${r} ${f(r*.8)} 0 1 0 ${-r*2} 0`).join('')).join('')}" fill="none" stroke="${N.dark?'#bfe0f5':'#ffffff'}" stroke-width="1.800"/>`),'pulse',{t:3}),...strokes2(Rn.flat(),1,inR),k.full(L,signs('rain',3,15,ink2)))}
 if(s.w=='snow'){const d=C.fill(Rn),rk=k.rnd(53),st=ml(48,36,amt),Z=[['',[]],['',[]]];for(let j=0;j<H/st;j++)for(let i=0;i<W/st+1;i++){const x=(i+(j&1)/2)*st+(rk()-.5)*18,y=j*st*.86+(rk()-.5)*18,q=ml(4.500,8.500,rk());if(!free(x,y)||!inR(x,y))continue;for(let a=0;a<3;a++){const c=Math.cos(a*TAU/6+.26)*q,e=Math.sin(a*TAU/6+.26)*q;Z[(i+j)&1][0]+=`M${xy([x-c,y-e])}L${xy([x+c,y+e])}`}}
  X.push(area(d,N.dark?'#a9bdd0':'#7d97ad',N.dark?.13:.20,ink2,1.6,'stroke-dasharray="2 6" stroke-linecap="round"'));Z.forEach(([d],i)=>X.push(C.drift(C.boxed(Rn.flat(),12,`<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${N.dark?'#14304a':'#4d6f8c'}" stroke-width="4.600" opacity="${N.dark?.5:.62}"/><path d="${d}" stroke="${N.dark?'#c3d3e2':'#ffffff'}" stroke-width="${N.dark?1.700:2.200}"/></g>`),s.left?-7:7,12,10,i*5)));X.push(k.full(L,signs('snow',3,15,ink2)))}
 if(s.w=='storm'){const P=G.squall,d=C.scallop(P,17),sq=C.bend(G.line,14);
  X.push(area(d,N.dark?'#000307':'#25313d',N.dark?.36:.33,ink,2.4),...strokes2(P,1.15,(x,y)=>C.inPoly(P,x,y)));
  const fx=G.signs[1][0],fy=G.signs[1][1],e=k.part(fx-290,fy-260,580,520,null,{cls:'sflash',css:`background:radial-gradient(closest-side,rgba(255,250,214,${N.dark?.5:.8}),rgba(255,240,180,.25) 45%,transparent)`});e.style.setProperty('--t','13s');e.style.setProperty('--dl',k.at(13));e.style.setProperty('--o','.35');X.push(e);
  X.push(C.creep(C.boxed(sq,16,`<path d="${C.strokes([sq],L,{closed:false,hole:(x,y)=>inW(x,y,4)||NB.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])})}" fill="none" stroke="${N.red}" stroke-width="4" stroke-dasharray="26 8 .1 8 .1 8" stroke-linecap="round"/>`),ax*8,ay*8,14),k.full(L,signs('storm',4,16,N.dark?'#ffd166':N.red)))}
 if(s.w=='fog'){const c=N.dark?'150,170,186':'255,255,255',rk=k.rnd(71);G.fogs.forEach(([x,y,a,b],i)=>{let d1='',d2='';for(let j=0;j<1100;j++){const q=Math.sqrt(rk()),t=rk()*TAU,X=x+Math.cos(t)*q*a*.94,Y=y+Math.sin(t)*q*b*.94;if(rk()<q**3||!free(X,Y))continue;const e=`M${xy([X,Y])}h.1`;q<.55?d1+=e:d2+=e}
   X.push(C.creep(k.part(x-a,y-b,a*2,b*2,`<g fill="none" stroke="${N.dark?'#d5e2ea':'#4c6272'}" stroke-linecap="round"><path d="${d1}" stroke-width="3.400" opacity=".5"/><path d="${d2}" stroke-width="2.500" opacity=".4"/></g>`,{vb:`${f(x-a)} ${f(y-b)} ${f(a*2)} ${f(b*2)}`,css:`background:radial-gradient(closest-side,rgba(${c},${N.dark?.46:.96}),rgba(${c},${N.dark?.36:.86}) 48%,rgba(${c},${N.dark?.14:.38}) 78%,transparent)`}),i?-18:22,i?6:-5,24,i*9))});
  X.push(k.full(L,signs('fog',4,15,ink)+C.text(G.ln[0],G.ln[1]+17,'HORN',{...on,size:13,a:G.ln[2],w:700,ink:N.mag})));for(const i of[0,1]){const q=[40,58,76].map(r=>arc(r,190,300)).join('');X.push(C.spread(k.part(lx-84,ly-84,168,168,`<path d="${q}" fill="none" stroke="${N.mag}" stroke-width="3" stroke-linecap="round"/>`,{vb:`${f(lx-84)} ${f(ly-84)} 168 168`}),7,i*3.500))}}
 if(night&&!N.dark&&!L.wide&&W*L.u<=760)wash.push(C.lift(L,[p.words[7]],'#fbf3dc',.2,24));
 out.splice(still,0,...X,k.full(L,plot),edge,...wash);still+=X.length+wash.length+2;

 /* the lights: they come on near sunset, by night and in fog, each in its own charted rhythm */
 if(dusk||night||s.w=='fog'){const lit=night?1:dusk?.55:.42,glow=(x,y,r,c,a)=>k.part(x-r,y-r,r*2,r*2,null,{css:`background:radial-gradient(closest-side,rgba(${c},${a}),rgba(${c},${f(a*40)/100}) 38%,transparent)`}),Rd='255,70,80',Gr='70,225,130',Wh='255,232,160';
  const wedge=SEC.map(([a,b,c],i)=>`<path d="M${xy(G.lh)}L${xy([lx+Math.sin(a*RAD)*150,ly-Math.cos(a*RAD)*150])}A150 150 0 0 1 ${xy([lx+Math.sin(b*RAD)*150,ly-Math.cos(b*RAD)*150])}Z" fill="url(#hs${i})"/>`).join('');
  out.push(...C.beacon(k.part(lx-150,ly-150,300,300,wedge+`<circle cx="${f(lx)}" cy="${f(ly)}" r="46" fill="url(#hs3)"/>`,{vb:`${f(lx-150)} ${f(ly-150)} 300 300`,css:`--l:${lit}`,defs:[...SEC.map(q=>q[2]),'#ffe9a8'].map((c,i)=>k.rg('hs'+i,[[0,c,(i==3?1:N.dark?.62:.55)*lit],[.6,c,(i==3?.4:.3)*lit],[1,c,0]],i==3?'':`gradientUnits="userSpaceOnUse" cx="${f(lx)}" cy="${f(ly)}" r="150"`)).join('')}),4,[[0,.8]]));
  BL.forEach(([x,y,c],i)=>out.push(...C.beacon(glow(x,y,34,c=='R'?Rd:Gr,.95*lit),[4,6,5][i],[[.5,1.3]])));
  out.splice(still,0,k.full(L,[t1,t2,r1,r2].map((q,i)=>`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="17" fill="url(#hl${i==0?1:i==1?0:2})"/>`).join('')+`<path d="${lamps}" stroke="${N.dark?'#ffd98a':'#fff3c4'}" stroke-width="2.600" stroke-linecap="round" opacity="${night?.95:.6}"/>`,[Rd,Gr,Wh].map((c,i)=>k.rg('hl'+i,[[0,`rgb(${c})`,.9*lit],[1,`rgb(${c})`,0]])).join('')))}
 return out}});
})();
