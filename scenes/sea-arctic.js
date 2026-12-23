// Arctic: a polar sea ice chart. Meridians fan out from a pole just off the sheet, pack ice lies round it in separate floes, and an ice cap stands on the coast.
(()=>{
const K=SCN.kit,C=K.carto,{ml,lim,ease,xy}=C,{f,mix}=K,TAU=Math.PI*2,RAD=TAU/360,T=C.text,{cos,sin,min,max,floor,round,hypot,exp,abs,sqrt}=Math;

// the plate the drifting station stands on, and what the two eggs say
const PLATE=[[-92,-22],[-60,-74],[4,-92],[62,-70],[96,-14],[84,48],[30,86],[-38,80],[-84,40]],EGG=[['9+','5 3 1','7• 4 1','6 5 3'],['4','1 3','4 1','3 2']];

/* ---- where things stand, in the units of the 804 x 1748 test phone ---- */
// on a tablet held upright the page is packed closer at the top, so heights are squeezed to match
function plan(L,p){if(L.wide)return wide(L,p);const tab=L.W*L.u>760,Q=[[0,0],[206,70],[262,104],[410,262],[560,400],[636,500],[1088,800],[1748,1500]],Y=tab?v=>{let i=1;while(i<Q.length-1&&Q[i][0]<v)i++;const[a,b]=[Q[i-1],Q[i]];return p.Y(b[1]+(a[1]-b[1])*(b[0]-v)/(b[0]-a[0]))}:p.Y,P=(x,y)=>[x,Y(y)],m=a=>a.split(' ').map(q=>P(...q.split(',').map(Number)));
 return{Y,tab,rest:tab?.6:.4,z:tab?1/L.u:1,fogY:[Y(200),Y(1130)],pole:P(900,-190),deg:74,
  coast:m('500,-90 478,-10 462,60 474,130 452,190 430,250 446,286 508,312 532,346 528,386 494,412 450,420 446,450 482,478 540,500 590,540 628,588 630,634 588,664 530,672 476,690 424,690 388,712 392,758 366,804 312,822 256,808 232,770 204,770 164,796 118,806 74,836 34,846 -10,880 -700,900 -700,-700 500,-700'),
  tongues:[[m('250,330 340,322 430,342 530,366'),46],[m('230,560 268,640 300,720 316,818'),70]],
  rocks:[m('470,478 530,512 590,560 612,612'),m('60,716 110,690 176,700 206,740'),m('440,96 452,30 470,-30'),m('440,668 500,650 560,646')],
  pack:m('546,-90 520,20 512,110 496,200 492,262 556,300 576,350 572,400 532,446 580,480 636,524 672,584 676,646 636,690 570,704 490,720 430,740 422,800 400,850 430,900 500,930 580,940 670,966 750,1020 880,1090 1100,1090 1100,-300 546,-300'),
  leads:[[m('690,770 724,690 716,620 740,560 790,520 870,500'),14],[m('880,700 800,716 740,752 690,770 640,742 600,700'),11],[m('880,150 770,214 690,236 620,250 560,300'),13],[m('690,-90 668,10 690,90 660,160 690,236'),11],[m('600,850 690,846 790,840 880,870'),8]],
  camp:[...P(682,372),PLATE],
  edge:m('404,736 376,790 362,850 392,924 468,962 570,976 664,1000 744,1054 840,1120'),
  route:m('566,1094 566,1030 546,966 556,896 596,826 650,776 700,728 716,660 728,590 742,530 738,470'),
  bergs:[[...P(128,930),33,7],[...P(236,872),17,8],[...P(192,960),12,5],[...P(330,866),10,12]],trough:m('330,900 420,1040 520,1180 500,1380 420,1600'),
  plot:P(652,396),huts:P(744,322),track:m('792,-30 752,40 776,104 744,170 768,236 746,310'),
  eggs:tab?[]:[[...P(752,770),EGG[0],P(700,850)],[...P(414,984),EGG[1],P(470,926)]],
  names:L.W*L.u>=1e3?[]:[[m('232,676 320,660 410,676'),'ELDEN ICE CAP',{size:15,gap:1.6}],[m('120,1010 220,1022 330,1016'),'KITTERN SEA',{size:23,gap:5,italic:1}],[m('450,712 540,700 620,684'),'CAPE VENNER',{size:12.5,gap:.8}],[m('556,300 622,264 702,252'),'Harrow Lead',{size:14,gap:1,italic:1}]],
  labs:[...tab?[]:[[...P(478,352),'Orrin Gl',{size:12.5,face:'serif'}]],[...P(740,350),'DRIFT STN 7',{size:9.5,w:700}]],
  north:tab?null:P(352,214),bar:tab?null:P(36,1067),note:tab?[10,p.Y(480)-4,-90]:P(300,1082),bear:[P(556,798),P(470,800)],mast:tab?null:P(54,668),arrows:[P(700,1052),P(500,1078),P(758,640),P(590,130),P(758,470)],more:[m('640,760 560,790 470,770 420,800'),m('830,600 770,640 800,760 760,860 700,930'),m('600,220 560,120 600,-20')],
  wet:[[640,430,170,230],[700,820,170,190],[380,900,300,150],[90,960,150,90]],deck:[[640,330,230,170],[560,860,330,200],[130,760,190,110],[420,70,300,90]],signs:m('768,566 610,1034 60,896 300,936'),
  low:[...P(404,868),tab?145:226],fog:[[600,800,330,250],[170,900,260,150],[560,330,190,170]],glow:P(560,850),oval:[13.2,-62,24],shadows:[[.74,.24,190,80,150],[.20,.44,190,76,180],[.80,.47,180,80,165],[.36,.57,210,76,200]]}}

// the same waters laid out for a computer: the ice cap behind the temperature, its coast in the gap beside it, pack ice on the right, open water at the foot of both margins. An x under 3 is a part of the gap's width.
function wide(L,p){const{W,H}=L,Y=p.Y,z=1/L.u,g0=p.open.gap[0],g1=p.open.gap[2],gw=g1-g0,X=t=>g0+gw*t,m=p.words[1][0]+10,e=W-m,l=m*.46,r=W-m*.46,M=a=>a.map(([x,y])=>[abs(x)<3?X(x):x,y<0?y:Y(y)]),q=min(1,gw/z/410),bare=m<110*z,D=v=>v*z,hx=min(X(.87),g1-D(58)),sx=max(X(.965),p.words[3][2]+D(26)),stop=sx>g1+D(30),lane=M([[W+30,376],[r,420],[e-D(60),444],[1.5,450],[max(X(1.1),sx+D(40)),442],[.965,396],[.93,330],[.86,270]]),
 G={Y,z,fogY:[Y(30),H],pole:[X(1.3),-D(330)],deg:D(48.6),
  coast:M([[.30,-90],[.27,-10],[.22,60],[.25,96],[.18,130],[.22,152],[.36,164],[.40,190],[.36,214],[.22,226],[.20,244],[.28,272],[.40,296],[.50,326],[.54,356],[.50,384],[.36,398],[.2,420],[g0-D(60),470],[m+D(160),520],[m+D(60),540],[m,530],[m*.92,560],[m*.88,596],[m*.66,622],[m*.36,620],[m*.2,592],[m*.1,560],[-20,566],[-700,570],[-700,-700],[.30,-700]]),
  tongues:[[M([[m+D(230),184],[-.05,182],[.16,188],[.39,190]]),D(31)/z],[M([[m*1.6,360],[m*1.05,440],[m*.68,520],[m*.52,624]]),min(48,m/z*.34)]],
  rocks:[M([[.27,276],[.39,310],[.48,350]]),M([[m*.06,470],[m*.2,496],[m*.14,540]]),M([[.18,70],[.21,20],[.23,-20]]),M([[m*.1,150],[m*.36,122],[m*.66,140],[m*.8,170]])],
  pack:M([[.46,-90],[.42,-10],[.38,60],[.40,110],[.36,134],[.48,148],[.54,190],[.48,228],[.36,246],[.44,264],[.56,288],[.65,328],[.67,370],[.6,412],[.5,430],[.5,520],[g1,600],[e-D(140),632],[e,622],[e+m*.5,646],[W+60,690],[W+400,700],[W+400,-400],[.46,-400]]),
  leads:[[M([[.62,-30],[.67,50],[.63,110],[.58,190],[.66,262],[.80,306],[.96,322]]),12],[M([[W+40,170],[e+m*.4,150],[e-D(60),200],[e-D(200),150],[1.02,70],[.92,40],[.8,30],[.67,50]]),11],[M([[W+40,500],[e+m*.5,520],[e-D(60),480],[e-D(260),470]]),10]],
  camp:[X(.80),Y(176),PLATE.map(([x,y])=>[x*q,y*max(.9,q)])],
  edge:M([[.42,430],[.44,540],[g1,632],[e-D(140),664],[e,654],[e+m*.5,680],[W+60,724]]),route:lane,sail:stop?M([[W+30,376],[r,420],[e-D(60),444],[(sx+e)/2,450],[sx,444]]):lane,rest:stop?.6:.78,
  bergs:[[l*1.05,Y(712),24,7],[l*.5,Y(652),11,8],[l*1.6,Y(664),9,5],[r+m*.16,Y(872),13,12]],trough:M([[l,660],[l,900],[W*.4,1100]]),plot:[min(X(.75),g1-D(84)),Y(194)],huts:[hx,Y(124)],track:M([[1.02,-30],[.92,20],[.97,66],[hx,114]]),
  eggs:bare?[]:[[r,Y(236),EGG[0],[e+D(24),Y(330)]],[r,Y(784),EGG[1],[r-D(12),Y(664)]]],
  names:bare?[]:[[M([[l-D(46),216],[l,209],[l+D(46),216]]),'ELDEN ICE CAP',{size:11,gap:.3}],[M([[l-D(50),764],[l,772],[l+D(50),764]]),'KITTERN',{size:16,gap:2.4,italic:1}],[M([[l-D(30),788],[l,794],[l+D(30),788]]),'SEA',{size:16,gap:2.4,italic:1}],[M([[e+D(18),158],[r,144],[W-D(12),160]]),'Harrow Lead',{size:12.5,gap:.4,italic:1}]],
  labs:[[X(.2),Y(192),'Orrin Gl',{size:12,face:'serif'}],[hx,Y(152),'DRIFT STN 7',{size:9,w:700}]],north:bare?null:[r,Y(118)],bar:bare?null:[D(14),H-D(26)],note:[D(15),H-D(60),-90],bear:M([[.72,364],[r,560]]),mast:bare?null:[D(34),Y(300)],
  arrows:M([[r+m*.12,390],[r-m*.1,590],[l,850],[.52,40]]),more:[M([[.7,420],[.76,330],[.62,250]]),M([[e+D(10),-20],[e+m*.3,200],[e+m*.6,420],[e+m*.4,620]]),M([[1.02,60],[e-D(200),250],[e-D(100),420]])],
  wet:[[X(.72),210,170,170],[r,330,110,240],[X(1.3),434,330,64],[l,690,90,130]],deck:[[X(.62),110,220,130],[r,260,100,220],[X(1.5),440,300,60],[l,640,90,170]],signs:M([[.58,340],[r,480],[l,560],[r+m*.1,606]]),
  low:[X(.36),Y(240),min(D(126),gw*.32)],fog:[[X(.66),280,250,170],[r,420,130,260],[X(1.4),440,360,60],[l,640,120,170]],glow:[X(.45),Y(250)],oval:[12,-52,56],shadows:[[.52,.26,150,64,150],[.05,.62,130,60,180],[.95,.34,150,66,165],[.70,.48,190,56,200]]};
 return G}

/* ---- the sheet: coast, depth and floes, kept until the screen changes ---- */
// signed distance to a closed shape, more than 0 inside
const sd=P=>{const q=C.near2([...P,P[0]]);return(x,y)=>C.inPoly(P,x,y)?q(x,y):-q(x,y)};
// Broken ice: circles of very different sizes are thrown down, the largest first, and the sheet is divided between them; then the plates crack across. That leaves big angular plates with small pieces between, like real pack ice.
function broken(L,pl,ice,z){const r=K.rnd(41),X=[],Z=[],Q=[],W=[],add=(x,y,q,w)=>{X.push(x);Z.push(y);Q.push(q);W.push(w)},free=(x,y,q,m)=>{for(let i=X.length;i--;){const a=X[i]-x,b=Z[i]-y,c=(Q[i]+q)*(W[i]?.97:m);if(a*a+b*b<c*c)return 0}return 1};
 add(pl.camp[0],pl.camp[1],96*z,0);
 pl.leads.forEach(([l,w],n)=>{const N=C.noise(60+n);C.even(l,w*z*1.1,false).forEach(([x,y],i)=>{const q=w*z*(.62+.6*(N(i*.35,2)+.5));x+=N(i*.5,9)*9*z;if(free(x,y,q*.3,1))add(x,y,q,1)})});
 const b=[0,1].flatMap(i=>[min,max].map(m=>m(...pl.pack.map(p=>p[i]))));b[0]=max(b[0]-70*z,-90*z);b[1]=min(b[1]+70*z,L.W+90*z);b[2]=max(b[2],-90*z);b[3]=min(b[3]+70*z,L.H+60*z);
 const big=(b[1]-b[0])*(b[3]-b[2])/z/z/1e6;
 [[84,120],[64,300],[47,700],[34,1400],[24,2600],[17,4600],[12,6000],[8.5,6000]].forEach(([q,n])=>{for(n*=big;n-->0;){const x=ml(b[0],b[1],r()),y=ml(b[2],b[3],r()),d=ice.at(x,y)/z,m=d<0?26:d<30?ml(9,17,d/30):d<80?ml(17,38,(d-30)/50):d<130?ml(38,70,(d-80)/50):90;if(d<-64||q>m||d>70&&q<12)continue;const e=q*z*(.84+.32*r());if(free(x,y,e,q>40?.80:q>20?.84:.9))add(x,y,e,d<0?1:0)}});
 const out=[],n=X.length,mid=(a,c,t)=>[ml(a[0],c[0],t),ml(a[1],c[1],t)],area=p=>{let A=0;p.forEach((u,a)=>{const v=p[(a+1)%p.length];A+=u[0]*v[1]-v[0]*u[1]});return A/2},
  cut=(p,x,y,ux,uy,e)=>{const o=[];for(let a=0;a<p.length;a++){const u=p[a],v=p[(a+1)%p.length],s=(u[0]-x)*ux+(u[1]-y)*uy-e,t=(v[0]-x)*ux+(v[1]-y)*uy-e;if(s<=0)o.push(u);if(s<0&&t>0||s>0&&t<0)o.push(mid(u,v,s/(s-t)))}return o};
 const done=(p,d,k)=>{const A=p.length>2?area(p):0;if(A<24*z*z)return;const o=[];
  // long edges are not quite straight
  p.forEach((u,a)=>{const v=p[(a+1)%p.length],l=hypot(v[0]-u[0],v[1]-u[1]);if(l<2.5*z)return;o.push(u);if(l>20*z){const n=l>70*z?4:l>46*z?3:l>30*z?2:1;for(let c=1;c<=n;c++){const w=mid(u,v,(c+(k()-.5)*.6)/(n+1)),e=(k()-.62)*min(7*z,l*.12);o.push([w[0]+(v[1]-u[1])/l*e,w[1]-(v[0]-u[0])/l*e])}}});if(o.length<3)return;
  const c=o.reduce((a,u)=>[a[0]+u[0]/o.length,a[1]+u[1]/o.length],[0,0]);out.push({p:o,x:c[0],y:c[1],q:sqrt(A/Math.PI),d,s:k()})};
 for(let i=0;i<n;i++){if(W[i])continue;const x=X[i],y=Z[i],q=Q[i],d=ice.at(x,y)/z,loose=1-ease(d/105),k=K.rnd(i*37+11);let p=[];const t0=k()*7,far=d<60?1.05:1.6;for(let j=0;j<9;j++){const a=t0+j/9*TAU,e=q*(far+.4*k());p.push(i?[x+cos(a)*e,y+sin(a)*e]:pl.camp[2][j].map((v,c)=>v*z+(c?y:x)))}
  for(let j=0;j<n&&p.length>2;j++){if(j==i)continue;const dx=X[j]-x,dy=Z[j]-y,D=hypot(dx,dy);if(D>q*2.1+Q[j]*1.7+8*z)continue;
   // two neighbours are frozen together, cracked apart or well open; their numbers settle which, so both sides agree
   const h=((i<j?i*7919+j*104729:j*7919+i*104729)%1009)/1009,g=!i||!j?1:W[j]?1:(h<.34?.5:h<.75?1.6:3.6)+loose*(1.4+7*h);p=cut(p,x,y,dx/D,dy/D,(D*D+q*q-Q[j]*Q[j])/(2*D)-g*z/2)}
  // the larger plates have cracked across, some more than once
  const crack=(p,n)=>{const A=p.length>2?area(p):0;if(!i||n>3||A<1500*z*z||k()<.16+n*.17)return done(p,d,k);const m=p.reduce((a,u)=>[a[0]+u[0]/p.length,a[1]+u[1]/p.length],[0,0]),t=k()*TAU,c=cos(t),e=sin(t),w=(k()<.6?.5:k()*3.4)*z,o=(k()-.5)*sqrt(A)*.5;crack(cut(p,...m,c,e,o-w/2),n+1);crack(cut(p,...m,-c,-e,-o-w/2),n+1)};crack(p,0)}
 return out}
// a floe with its corners worn round
const worn=(p,c)=>{let d='';const n=p.length;p.forEach((b,i)=>{const a=p[(i+n-1)%n],e=p[(i+1)%n],l=hypot(a[0]-b[0],a[1]-b[1]),m=hypot(e[0]-b[0],e[1]-b[1]),s=min(.42,c/l),t=min(.42,c/m);d+=(i?'L':'M')+xy([ml(b[0],a[0],s),ml(b[1],a[1],s)])+'Q'+xy(b)+' '+xy([ml(b[0],e[0],t),ml(b[1],e[1],t)])});return d+'Z'};
let kept={};
function sheet(L,pl){const key=JSON.stringify([L.W,L.H,pl]);if(kept.key==key)return kept;const z=pl.z,n=C.noise(17),n2=C.noise(5),c=8*z,M=48*z;
 const cs=sd(C.bend(pl.coast.slice(0,-3),18*z).concat(pl.coast.slice(-3))),pk=sd(C.bend(pl.pack.slice(0,-3),24*z).concat(pl.pack.slice(-3))),tg=pl.tongues.map(([l,w])=>[C.near2(l,w*z*2),w*z,l[0],hypot(l[0][0]-l[3][0],l[0][1]-l[3][1])*.8]),rk=pl.rocks.map(l=>C.near2(l,70*z));
 // how far inland a point lies (less than 0 at sea), and how deep in the pack
 const cg=C.grid(L,cs,{c:14*z,M}),co=cg.at,tr=C.near2(C.bend(pl.trough,40*z),320*z),g=C.grid(L,(x,y)=>{const T=min(...tg.map(([q,w])=>q(x,y)/w)),v=ease((T-.7)/.8);return co(x,y)+(C.fbm(n,x/46/z,y/46/z,4,.6)*22+n2(x/13/z,y/13/z)*3)*z*ml(.3,1,v)},{c:7*z,M}),ice=C.grid(L,(x,y)=>pk(x,y)+C.fbm(n2,x/90/z,y/90/z,3)*34*z,{c:12*z,M:90*z});
 // the rock that stands out of the ice, and the height of the ice cap in metres
 const rock=C.grid(L,(x,y)=>{let v=-60;for(const q of rk){const d=q(x,y)/z;if(d<62)v=max(v,15-d+C.fbm(n2,x/22/z+4,y/22/z,3,.6)*30)}return min(v,g.at(x,y)/z-3)},{c:6*z,M});
 const hi=C.grid(L,(x,y)=>{const e=g.at(x,y)/z;if(e<0)return 0;const d=ml(e,max(e*.5,co(x,y)/z),ease(e/70));let t=1;for(const[q,w,h,l]of tg)t=min(t,ml(ml(1,.4,ease((hypot(x-h[0],y-h[1])-l*.12)/l)),1,ease((q(x,y)/w-.2)/1.25)));const r=rock.at(x,y);return(1450*(1-exp(-d/230))+18)*t*(1+.05*C.fbm(n,x/210/z+3,y/210/z,2))+(r>-14?ease((r+14)/40)*260*C.ridge(n,x/34/z,y/34/z,4,.6):0)},{c,M});
 // the sea floor in metres: a shelf round land and ice, then deep water
 const sea=C.grid(L,(x,y)=>{const a=max(0,-g.at(x,y))/z,b=max(0,-ice.at(x,y))/z,d=min(a*1.25,b+46+30*n(x/60/z,y/60/z));return 520*(1-exp(-(d**1.3)/520))*(1+.34*C.fbm(n,x/150/z+8,y/150/z,3))+330*exp(-((tr(x,y)/z/120)**2))*ease(d/90)},{c,M});
 // loose floes off the edge of the pack, in three groups that can drift apart, and small chips in the water
 const b0=min(...pl.pack.map(q=>q[0]))-60*z,r=K.rnd(97),E=C.bend(pl.edge,9*z),rt=C.near2(C.bend(pl.route,20*z),30*z),bit=(x,y,q)=>{const m=q>6*z?7:5,t=r()*TAU;return worn(Array.from({length:m},(_,i)=>{const a=t+(i+r()*.5)/m*TAU,e=q*(.78+.4*r());return[x+cos(a)*e*1.12,y+sin(a)*e*.92]}),q*.4)},loose=[0,1,2].map(()=>({p:[],d:''})),L2=[];
 for(let i=0;i<900&&L2.length<210;i++){const a=floor(r()*E.length),o=C.beside(E.slice(max(0,a-1),a+2),-(8+118*r()**2.1)*z)[a?1:0],q=(2.4+11*r()**3)*z,x=o[0]+(r()-.5)*14*z,y=o[1]+(r()-.5)*14*z;if(g.at(x,y)>-14*z||ice.at(x,y)>-q*.6||rt(x,y)<q+11*z||L2.some(e=>hypot(e[0]-x,e[1]-y)<(e[2]+q)*1.1))continue;L2.push([x,y,q]);const G=loose[min(2,floor(a/E.length*3))];G.p.push([x,y,q]);G.d+=bit(x,y,q)}
 let chips='';for(let i=0;i<1700;i++){const x=ml(b0,L.W,r()),y=r()*L.H,d=ice.at(x,y)/z;if(d<-70||d>30&&r()<.4||g.at(x,y)>-7*z)continue;chips+=bit(x,y,(.8+r()**2*2.2)*z)}
 return kept={key,g,ice,rock,hi,sea,loose,chips,floes:broken(L,pl,ice,z)}}

/* ---- the chart ---- */
SCN.reg('sea-arctic',{async build(k,s,L){
 const{W,H}=L,p=C.page(s,L),pl=plan(L,p),z=pl.z,D=sheet(L,pl),{g,ice,rock,hi,sea,floes,loose,chips}=D,big=L.wide||W*L.u>760,WB=big?p.words.slice(1,-1):p.words.slice(2),page=big&&p.words[4];if(!big){WB[6][3]+=46;WB[2][2]=max(584,284/L.u)} // a third line, and small phones
 const R=C.room(L.wide?[[page[0],0,page[2],p.words[0][3]],...p.words.slice(1)]:p.words);
 if(L.wide)WB[1][1]=p.Y(306); // the sun's arc may lie on the chart, only the words under it need calm
 // the colours of this sky: gy how far they go grey, crisp how sharp the shadows are, dusk and night
 const w=s.w,dusk=s.p=='dawn',night=s.p=='night',[gy,crisp]={clear:[0,1],partly:[.1,.9],cloudy:[.72,.12],fog:[.62,.1],rain:[.72,.2],snow:[.45,.2],storm:[1,.3]}[w],dim=w=='storm'?['#d3dde3','#bfcdd6','#a9bcc8','#93aaba','#7f9aad']:w=='fog'?['#eff3f4','#e2eaed','#d3dfe5','#c4d5dd','#b6cad5']:['#e8eef1','#d9e3e8','#c7d5dd','#b3c6d1','#a0b8c6'];
 const N={w:['#e9f4fa','#d6eaf5','#bfdeee','#a6d1e8','#8cc3e1'].map((c,i)=>mix(c,dim[i],gy)),lead:mix('#3c8fc4',w=='storm'?'#315f7d':w=='fog'?'#7fa5bd':'#5b88a5',gy),deep:'#1f6a9c',ink:'#12344d',line:'#2a6f9c',cont:'#7d9db4',rock:mix('#8494a3','#dfe8ee',w=='snow'?.45:0),foot:mix('#a3dfe9','#b9d3de',gy*.6),cap:'#f7fbfd',red:'#c8364a',name:night?'#0a4068':'#0d5a8a',rim:'#fbfdfe'};
 const ice1=c=>{c=mix(c,w=='storm'?'#c3cfd8':'#d9e0e4',w=='snow'?0:gy*.5);return dusk?mix(c,s.rise?'#ffe0da':'#ffdcc6',.2):c},dark=c=>night?mix(c,'#8093b5',.52):w=='storm'?mix(c,'#a9b8c4',.3):c,paper=night?'#d5deea':w=='storm'?'#e9eff3':'#fff';if(night)N.rim='#c9d4e3';
 const blow=lim(s.wind/38),[lx,ly]=C.light(s),sh=(dusk?10:3.6)*z*ml(.5,1,crisp),LV=[45,150,300,480],sw=v=>`stroke-width="${f(v*z)}"`,si=v=>`stroke="${N.ink}" `+sw(v),dot=(x,y,r,a)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*z)}" ${a}/>`,line=k.line;
 // once(name,fn): lines that no weather changes are worked out once and kept with the sheet
 const once=(n,fn)=>D[n]??=fn(),shore=once('shore',()=>C.trace(g,0,{st:6*z,min:30*z})),land=new Path2D(C.fill(shore)),rocks=new Path2D(once('rk',()=>C.fill(C.trace(rock,0,{st:5*z,min:20*z}))));
 const calm=(c,keep,soft=28,n=6)=>{const q=c.getContext('2d');q.save();q.setTransform(c.width/W,0,0,c.height/H,0,0);q.globalCompositeOperation='destination-out';q.fillStyle=`rgba(0,0,0,${1-keep**(1/n)})`;for(let i=0;i<n;i++){const e=soft*(1-i/(n-1));q.beginPath();for(const[a,b,c,d]of WB)q.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+8);q.fill()}q.restore();return c};
 const tongue=pl.tongues.map(([l,w])=>[C.bend(l,8*z),w*z,C.near2(l,w*z*2)]),onT=(x,y)=>tongue.some(([,w,q])=>q(x,y)<w*1.02),route=C.bend(pl.route,8*z),cut=route.filter(q=>ice.at(...q)>-30*z);
 const every=(l,st,fn)=>{let d='';C.even(l,st*z,false).forEach((q,i,a)=>{const n=a[min(a.length-1,i+1)],m=a[max(0,i-1)],r=Math.atan2(n[1]-m[1],n[0]-m[0]),c=cos(r)*z,e=sin(r)*z;d+=fn((m,n)=>xy([q[0]+c*m-e*n,q[1]+e*m+c*n]),i,a.length)});return d};

 /* the painted sheet: water, floes, ice cap and rock */
 // a canvas drawn on in units, q pixels to each. The processor paints it: thousands of small shapes take the graphics chip longer.
 const pad=(w,h,q)=>{const c=k.canvas(w*q,h*q),x=c.getContext('2d',{willReadFrequently:true});x.scale(c.width/w,c.height/h);return[c,x]};
 const way=d=>typeof d=='string'?new Path2D(d):d,pen=(q,c,w,d,a=1)=>{q.globalAlpha=a;q.strokeStyle=c;q.lineWidth=w*z;q.stroke(way(d));q.globalAlpha=1},dab=(q,c,d,a=1)=>{q.globalAlpha=a;q.fillStyle=c;q.fill(way(d));q.globalAlpha=1},within=(q,d,fn)=>{q.save();q.clip(way(d));fn();q.restore()},iceTo=v=>once('i'+v,()=>C.fill(C.trace(ice,v*z,{st:14*z,min:200*z}))),wet=w=='rain';
 const cz=min(L.u*(devicePixelRatio||1),1.5,sqrt(3.2e6/W/H)),[gc,x]=pad(W,H,cz),ground=k.image(gc,0,0,W,H);
 x.fillStyle=N.w[0];x.fillRect(0,0,W,H);LV.forEach((v,i)=>dab(x,N.w[i+1],once('s'+v,()=>C.fill(C.trace(sea,v,{st:10*z,min:60*z})))));x.lineJoin=x.lineCap='round';
  const cast=(d,m,a,c=N.deep)=>{x.save();x.translate(-lx*sh*m,-ly*sh*m);dab(x,c,d,a);x.restore()};
  // between the floes the water is dark, and a strong wind opens more leads
  for(let i=0;i<7;i++)dab(x,N.lead,iceTo(i*11-46),.22);
  const more=s.wind>=24?pl.more.map(l=>C.near2(l,60*z)):[],all=floes.filter(q=>!more.some(m=>m(q.x,q.y)<ml(6,13,blow)*z+q.q*.3)).map(q=>[q,q.o||=worn(q.p,min(9*z,q.q*.36))]),one=fn=>way(all.filter(([q])=>fn(q)).map(q=>q[1]).join('')),A=one(()=>1);
  // well below freezing the open water between them skins over with new ice
  if(s.temp<24)within(x,iceTo(-14),()=>{x.globalAlpha=lim((26-s.temp)/22,.25,.6);x.fillStyle='#dcebf3';x.fillRect(0,0,W,H);let d='';for(let a=-H;a<W;a+=9*z)d+=`M${f(a)} 0l${H} ${H}`;pen(x,'#fff',1.1,d,.75)});
  dab(x,'#e2f0f7',chips,.8);x.lineJoin='bevel';pen(x,N.foot,4.5,A,.55);cast(A,1,ml(.16,.55,crisp));
  ['#ffffff','#fafdfe','#f1f8fb','#e5f0f7','#d6e6f0'].forEach((c,i)=>dab(x,ice1(c),one(q=>i==(q.q>30*z?+(q.s>.7):floor(q.s*4)+(q.q>14*z?0:1)))));
  // above freezing, pools of melt water stand on the plates, and most of all in the rain
  let d='';const share=wet?.95:s.temp>58?.4:s.temp>42?.22:0;
  floes.forEach((q,i)=>{const r=k.rnd(i*53+7);if(!i||q.q<14*z||r()>share)return;for(let c=0,n=1+floor(q.q/16/z*r()*(wet?1.6:1));c<=n;c++){const t=r()*TAU,e=r()*q.q*.42,a=min(q.q*(.08+.13*r()),(5+4*r())*z);d+=k.curve(C.blob(i%97+c,q.x+cos(t)*e,q.y+sin(t)*e,a*1.35,a,{n:7,wob:.5}),1)}});
  dab(x,'#7fd3df',d);pen(x,'#3f9fbd',1,d);
  // pressure ridges: a thin jagged line across the larger plates
  d='';floes.forEach(q=>{if(q.q<24*z||q.s>.6)return;const r=k.rnd(round(q.s*1e6)+3),t=r()*TAU,l=q.q*.72,c=cos(t),e=sin(t);d+=line([-3,-2,-1,0,1,2,3].map(i=>{const u=i/3*l,v=(r()-.5)*l*.22;return[q.x+c*u-e*v,q.y+e*u+c*v]}))});pen(x,'#9cc0d8',1.1,d,.8);pen(x,'#4f93bf',.8,A,.6);
  // the channel the ship has cut through the floes, with the ice it broke floating in it
  {const c=way(line(cut)),r=k.rnd(8),nr=C.near2(C.even(cut,20*z,false),150*z);pen(x,'#2f7fb4',15,c,.5);within(x,one(q=>nr(q.x,q.y)<q.q+14*z),()=>{pen(x,'#cfe3ef',22,c);pen(x,'#2f7fb4',15,c)});d='';for(const[a,b]of C.even(cut,4*z,false)){if(r()<.3)continue;const q=(1+r()*2.6)*z,u=a+(r()-.5)*13*z,v=b+(r()-.5)*13*z,t=r()*6;d+=worn([0,1,2,3].map(i=>[u+cos(t+i*1.57)*q*(1+r()*.4),v+sin(t+i*1.57)*q*(.8+r()*.4)]),q*.4)}dab(x,'#eef7fb',d)}
  // the ice cap and the rock that stands out of it
  cast(land,.8,.28);dab(x,ice1(N.cap),land);within(x,land,()=>{cast(rocks,1,.6,'#8fb6d2');dab(x,N.rock,rocks);
   x.drawImage(calm(C.shade(hi,L,{dir:C.light(s),lift:.11/z*(dusk?1.25:1),most:ml(.24,.55,crisp),glow:.6,dark:dusk?'#56679f':'#3a76a3',lite:'#ffffff',u:3}).lastChild,.5),0,0,W,H);
   const r=k.rnd(21);within(x,rocks,()=>pen(x,'#33475a',.9,pl.rocks.map(l=>line(C.bend(l,9*z))+every(C.bend(l,9*z),4.5,P=>`M${P(0,0)}L${P((r()-.5)*4,(6+r()*13)*(r()<.5?1:-1))}`)).join('')))});
  const[c,q]=pad(W,H,cz);q.lineCap=q.lineJoin='round';
  within(q,land,()=>{for(let v=100;v<1700;v+=100)pen(q,N.cont,v%500?.8:1.6,once('h'+v,()=>C.strokes(C.trace(hi,v,{st:9*z}),L)));
   // how the glaciers run: flow lines, a band of stones in the middle, and cracks that open toward the front
   for(const[l,w]of tongue){const n=l.length,b=C.beside(l,1),r=k.rnd(n),U=t=>k.curve(C.even(l.map((q,i)=>{const d=w*t*ml(1.9,.92,ease(i/n*1.5));return[ml(q[0],b[i][0],d),ml(q[1],b[i][1],d)]}),14*z,false));pen(q,'#6fa9cb',1,[-.8,-.56,-.3,.3,.56,.8].map(U).join(''),.8);q.setLineDash([.1,4*z]);pen(q,'#5b7488',1.8,U(.06));q.setLineDash([]);
    pen(q,'#3f8fc0',1.3,every(l.slice(-round(n*.36)),8,P=>[1,2,3,4].map(()=>{const o=w/z*(r()*1.5-.75),y=3+r()*7;return r()<.35?'':`M${P(-2,o-y)}Q${P(2,o)} ${P(-2,o+y)}`}).join('')))}});
  pen(q,N.ink,1.8,land);
  // where a glacier meets the sea it ends in a cliff, drawn as a toothed blue line
  let cl='',te='';for(const l of shore){let run=[];const end=()=>{if(run.length>3){cl+=line(run);te+=every(run,6.5,P=>`M${P(0,0)}L${P(0,-6)}`)}run=[]};for(const o of l)onT(...o)&&g.at(...o)>-3*z?run.push(o):end();end()}
  pen(q,'#1c7bb5',4,cl);pen(q,'#1c7bb5',1.3,te);x.drawImage(calm(c,.3),0,0,W,H);
  // the light of the hour, less so behind the words
  if(night||dusk||w=='storm'){const[c,q]=pad(W,H,.25),lay=(h,r0,r1,...st)=>{const r=q.createRadialGradient(...h,r0,...h,r1);st.forEach(([t,v])=>r.addColorStop(t,v));q.fillStyle=r;q.fillRect(0,0,W,H)};
   if(dusk){const a=1-gy*.55;lay([s.rise?W:0,H*.22],0,H*.72,[0,s.rise?`rgba(255,128,122,${.30*a})`:`rgba(255,132,76,${.38*a})`],[.5,s.rise?`rgba(240,136,164,${.15*a})`:`rgba(226,116,146,${.18*a})`],[1,'rgba(110,100,190,.10)'])}
   if(night)lay([W*.45,H*.5],H*.1,H*.75,[0,`rgba(22,42,98,${w=='storm'?.24:.34})`],[1,`rgba(14,26,74,${w=='storm'?.40:.48})`]);else if(w=='storm')lay([W*.5,H*.5],H*.12,H*.7,[0,'rgba(20,44,66,.10)'],[1,'rgba(16,36,58,.34)']);
   x.drawImage(calm(c,night?.42:.4,110*z,14),0,0,W,H)}
  const pale=big||L.u<.47;if(night||pale||w=='storm'){x.fillStyle=night?'#b9c8dc':w=='storm'?'#dbe5ec':N.cap;x.globalAlpha=pale?night?.13:.1:w=='storm'?night?.085:.05:night?.04:.05;for(let i=0;i<8;i++){const e=64*z*(1-i/7);x.beginPath();for(const[a,b,c,d]of WB)x.roundRect(a-e,b-e,c-a+e*2,d-b+e*2,e+10*z);x.fill()}x.globalAlpha=1}


 // icebergs from above: a wide blue foot under water, the shadow, the block and its edges
 const berg=([x,y,q,e])=>{const WH=dark(ice1('#ffffff')),P=C.blob(e,x,y,q,q*.74,{n:q>15?11:8,wob:.42,turn:e*31}),sc=(m,a=0,b=0)=>P.map(o=>[x+(o[0]-x)*m+a,y+(o[1]-y)*m+b]),c=min(4*z,q*.2),h=q*(dusk?.75:.36),r=k.rnd(e*77);let fa='';P.forEach((o,i)=>{if(i%2)fa+=`M${xy(o)}L${xy([x+(o[0]-x)*.35+(r()-.5)*q*.3,y+(o[1]-y)*.35])}`});const top=sc(.36,(r()-.5)*q*.2);
  return`<path d="${worn(sc(1.42),c*2)}" fill="${dark(N.foot)}" opacity=".4"/><path d="${worn(sc(1.2),c*1.5)}" fill="${dark(N.foot)}" opacity=".75"/><path d="${worn(sc(1,-lx*h,-ly*h),c)}" fill="${N.deep}" opacity=".42"/><path d="${worn(P,c)}" fill="${WH}" stroke="#4a8fbb" ${sw(1.1)}/><path d="${fa}${worn(top,c)}" fill="none" stroke="#8fbcd8" ${sw(1)}/>`};

 /* the grid of the polar projection */
 const[px,py]=pl.pole,PO=(r,a)=>[px+sin(a*RAD)*r,py+cos(a*RAD)*r],deg=pl.deg; // a: 0 straight down, plus to the right
 let gr='',gb='',tk='',nm='';const far=hypot(W+200,H+400);
 for(let a=-90;a<=90;a+=10)gr+=`M${xy(PO(deg*2.5,a))}L${xy(PO(far,a))}`;
 for(let i=2.5;i*deg<far;i+=2.5){const r=i*deg,d=`M${xy([px-r,py])}A${r} ${r} 0 0 0 ${xy([px+r,py])}`;if(i!=15)i%5?gr+=d:gb+=d}
 const RR=15*deg,seg=(r,a,b)=>`M${xy(PO(r,a))}A${f(r)} ${f(r)} 0 0 ${a<b?0:1} ${xy(PO(r,b))}`,m=N.red,hr=2.4*z;let ch='';
 for(let a=-60;a<50;a++){if(!(a%2))ch+=seg(RR-hr,a,a+1)+`L${xy(PO(RR+hr,a+1))}A${f(RR+hr)} ${f(RR+hr)} 0 0 1 ${xy(PO(RR+hr,a))}Z`;tk+=`M${xy(PO(RR+hr,a))}L${xy(PO(RR+(a%10?a%5?7:11:17)*z,a))}`}
 const ring=`<path d="${seg(RR,-70,50)}" stroke="${N.rim}" ${sw(4.8)} fill="none"/><path d="${ch}" fill="${m}"/><path d="${seg(RR-hr,-70,50)+seg(RR+hr,-70,50)+tk}" stroke="${m}" ${sw(1)} fill="none"/>`;

 /* names and signs */
 const under=(x,y)=>w=='fog'||g.at(x,y)>0||ice.at(x,y)>0?N.rim:dark(N.w[LV.filter(v=>sea.at(x,y)>v).length]),o0={ink:N.ink,w:600,hw:3*z,halo:N.rim},tx=(x,y,t,size,o)=>T(x,y,t,{...o0,...o,size:f(size*z)}),own=(x,y,w,h,q=0)=>R.take(x,y,w,h,q),NB=[],keep=(x,y,w,h)=>NB.push([x-w/2-7*z,y-h/2-17*z,x+w/2+7*z,y+h/2+17*z]);let mk='';
 const lab=(x,y,t,o={})=>{const S=(o.size||13)*z,w=t.length*(S*.56+(o.gap||0)*z);const a=[o.a=='start'?x+w/2:x,y-S*.35,w,S*1.1];own(...a,3*z);keep(...a);return tx(x,y,t,o.size||13,{hw:4*z,halo:under(x,y-S*.3),...o,gap:(o.gap||0)*z})};
 // an egg: total ice in tenths, then for each kind of ice its share, its age and the size of its floes
 const egg=([x,y,t,to])=>{const a=33*z,b=49*z,q=[-31,-13,7,26];own(x,y,a*2,b*2,6*z);keep(x,y,a*2-10*z,b*2-10*z);const d=hypot(to[0]-x,to[1]-y),u=(to[0]-x)/d,v=(to[1]-y)/d,r=1/hypot(u/a,v/b);return`<path d="M${xy([x+u*r,y+v*r])}L${xy(to)}" ${si(1.3)}/>${dot(...to,2.6,`fill="${N.ink}"`)}<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" fill="${paper}" fill-opacity=".94" ${si(1.9)}/><path d="M${xy([x-24*z,y-23*z])}H${f(x+24*z)}M${xy([x-32*z,y-4*z])}H${f(x+32*z)}M${xy([x-30*z,y+16*z])}H${f(x+30*z)}" ${si(1)}/>`+t.map((e,i)=>tx(x,y+(q[i]+4.5)*z,e.replace(/ /g,'&#160;&#160;'),13.5,{halo:0})).join('')};
 C.even(C.bend(pl.track,10*z),24*z,false).forEach(q=>own(...q,14*z,14*z));own(...pl.plot,110*z,104*z);for(const q of C.even(route,16*z,false))own(...q,18*z,18*z);
 for(let a=-60;a<50;a++)own(...PO(RR+8*z,a),18*z,20*z);for(const q of C.even(C.bend(pl.edge,10*z),14*z,false))own(...q,14*z,14*z);pl.bergs.forEach(([x,y,q])=>own(x,y,q*2.7,q*2.2));
 for(let a=-60;a<50;a+=10){const q=PO(RR+28*z,a);own(...q,30*z,16*z);keep(...q,16*z,0);nm+=tx(q[0],q[1]+4*z,((a+400)%360)+'°',12.5,{ink:m,w:700,halo:under(...q),turn:-a})}
 const eg=pl.eggs.map(egg).join('');
 for(const[q,t,o]of pl.names){const l=C.bend(q,12*z),c=l[l.length>>1];l.forEach(e=>{own(e[0],e[1]-5*z,14*z,(o.size+4)*z);keep(e[0],e[1]-5*z,14*z,o.size*z)});nm+=C.along(l,t,{ink:o.italic?N.name:N.ink,w:600,halo:under(...c),hw:4*z,...o,size:f(o.size*z),gap:f(o.gap*z)})}
 for(const[x,y,t,o]of pl.labs)nm+=lab(x,y,t,o);
 // the ice edge: a bold line with teeth on the side of the ice
 {const l=C.bend(pl.edge,6*z).filter(q=>g.at(...q)<-8*z);mk+=`<g fill="none" stroke="${N.ink}" stroke-linejoin="round"><path d="${line(l)}" ${sw(2.6)}/><path d="${every(l,8,(P,i)=>`M${P(0,0)}L${P(0,i%2?-6:-10)}`)}" ${sw(1.5)}/></g>`}
 // the drifting station and the way it has come, with a dot every ten days
 {const l=C.even(C.bend(pl.track,6*z),46*z,false);mk+=`<path d="${k.curve(C.bend(pl.track,14*z))}" fill="none" stroke="${m}" ${sw(1.6)} stroke-dasharray="${f(5*z)} ${f(3.5*z)}"/>`+l.slice(0,-1).map((q,i)=>dot(...q,3.1,`fill="#fff" stroke="${m}" ${sw(1.7)}`)+(q[1]>20?tx(q[0]-8*z,q[1]+4*z,'D '+(i*10+20),11,{ink:m,w:700,halo:under(...q),a:'end'}):'')).join('');const[x,y]=pl.huts;own(x,y,44*z,40*z);keep(x,y,34*z,26*z);mk+=`<g transform="translate(${xy([x,y])}) scale(${f(z)})"><path d="M-13 6V-2L-8 -6L-3 -2V6ZM3 7V1L7 -2L11 1V7Z" fill="${m}" stroke="#fff" stroke-width="1" paint-order="stroke"/><path d="M0 7V-15" stroke="${N.ink}" stroke-width="1.5"/><path d="M0 -15L10 -12L0 -8Z" fill="${m}"/></g>`}
 // true, grid and magnetic north
 if(pl.north){const[x,y]=pl.north,P=(a,r)=>xy([x+sin(a*RAD)*r*z,y-cos(a*RAD)*r*z]);own(x+10*z,y-34*z,80*z,84*z);mk+=`<path d="M${P(0,0)}L${P(0,56)}M${P(0,0)}L${P(38,52)}M${P(0,0)}L${P(-19,52)}" ${si(1.4)} fill="none"/><path d="M${P(-19,52)}L${P(-24,43)}L${P(-19,45)}Z" fill="${m}" stroke="${m}"/><path d="${k.poly([0,1,2,3,4,5,6,7,8,9].map(i=>{const a=i*36*RAD,r=(i%2?2.4:6)*z;return[x+sin(38*RAD)*58*z+sin(a)*r,y-cos(38*RAD)*58*z-cos(a)*r]}))}" fill="${N.ink}"/><path d="M${P(-19,24)}A${24*z} ${24*z} 0 0 1 ${P(38,24)}" fill="none" stroke="${N.ink}" ${sw(1)}/>`+tx(x,y-60*z,'GN',10.5)+tx(x-24*z,y-54*z,'MN',10.5,{ink:m})}
 // a radio mast and its hut
 if(pl.mast){const[x,y]=pl.mast;own(x+34*z,y-8*z,110*z,40*z);mk+=`<g transform="translate(${xy([x,y])}) scale(${f(z)})" stroke="${N.ink}" fill="none" stroke-width="1.6"><path d="M0 4V-22M-5 4L0 -22L5 4M-3.5 -4H3.5M-2 -12H2"/><path d="M-9 -20A10 10 0 0 0 -9 -30M9 -20A10 10 0 0 1 9 -30" stroke="${m}"/><path d="M-22 5V-3L-17 -7L-12 -3V5Z" fill="${N.ink}"/></g>`;nm+=lab(x+13*z,y+4*z,'VENNER RADIO',{size:10.5,a:'start',w:700,halo:N.rim})}
 if(pl.bar){const[x,y]=pl.bar,w=26*z;own(x+w*2,y-4*z,w*4+20*z,24*z);mk+=`<path d="M${xy([x,y])}h${f(w*4)}v${f(5*z)}h${f(-w*4)}Z" fill="#fff" ${si(1.1)}/><path d="M${xy([x,y])}h${f(w)}v${f(5*z)}h${f(-w)}ZM${xy([x+w*2,y])}h${f(w)}v${f(5*z)}h${f(-w)}Z" fill="${N.ink}"/>`+['0','40','80'].map((t,i)=>tx(x+w*2*i,y-5*z,t,10.5,{halo:0})).join('')+tx(x+w*4+12*z,y+6*z,'NM',10.5,{a:'start',halo:0})}

 /* depths in metres, fewer in deep water; depth lines with their figures; signs for icebergs; which way the ice drifts */
 const vx=-sin(s.dir*RAD),vy=cos(s.dir*RAD),da=(s.dir+180+24)*RAD,ax=sin(da),ay=-cos(da);let fl='',cn='',fig='';
 pl.signs.forEach(q=>own(...q,40*z,40*z)); // kept free in every weather, so the chart itself never changes
 pl.arrows.forEach(([x,y],i)=>{if(R.ok(x,y,46*z,40*z)){own(x,y,82*z,82*z);const l=ml(17,36,blow)*z,P=(a,b)=>xy([x+ax*a-ay*b*z,y+ay*a+ax*b*z]),d=`M${P(-l,0)}L${P(l,0)}M${P(l-9*z,-5)}L${P(l,0)}L${P(l-9*z,5)}M${P(-l,-4)}L${P(-l,4)}`;fl+=`<path d="${d}" stroke="${N.rim}" ${sw(5.5)} opacity=".75"/><path d="${d}" stroke="${N.name}" ${sw(2.2)}/>`;const v=round(s.wind*C.KT*.48*(1+(i%3-1)*.12)*10)/10,q=[x+abs(ay)*19*z,y-(ay>0?1:-1)*ax*17*z];if(abs(q[0]-x)<9*z)q[1]=y-16*z;fig+=tx(q[0],q[1]+4*z,v<10?v:round(v),12,{ink:N.name,w:700,halo:under(...q)})}});
 pl.note[2]?own(pl.note[0]-4*z,pl.note[1]-70*z,14*z,150*z):own(pl.note[0]+62*z,pl.note[1]-4*z,130*z,14*z);
 const rs=k.rnd(503),pts=[],CA=[];for(let j=0;j<H/26/z;j++)for(let i=0;i<W/38/z+1;i++){const x=(i*38+(j%2)*19+(rs()-.5)*20)*z,y=(j*26+(rs()-.5)*14)*z,u=rs();if(x<22*z||x>W-22*z||y<14*z||g.at(x,y)>-12*z||ice.at(x,y)>-26*z||!R.ok(x,y,30*z,16*z,2*z)||pts.some(q=>hypot(q[0]-x,(q[1]-y)*1.3)<ml(40,78,lim(sea.at(x,y)/600))*z))continue;pts.push([x,y]);own(x,y,30*z,16*z);if(u<.17){mk+=`<path d="M${xy([x-6*z,y+5*z])}h${f(12*z)}L${xy([x,y-7*z])}Z" fill="#fff" ${si(1.4)} stroke-linejoin="round"/>`;continue}CA.push([x,y,String(max(6,round(sea.at(x,y)*1.7)))])}
 {let X=[],Y=[],t='';for(const[x,y,q]of CA)for(let i=0;i<q.length;i++){X.push(f(x+(i-q.length/2)*8.3*z));Y.push(f(y+5*z));t+=q[i]}fig+=`<text x="${X.join(' ')}" y="${Y.join(' ')}" font-family="${C.FACE.sans}" font-size="${f(14*z)}" font-weight="500" font-style="italic" fill="${night?'#0e2c44':'#1d4f70'}">${t}</text>`}
 LV.concat(600).forEach((v,i)=>{const l=C.trace(sea,v,{st:10*z,min:90*z}),sp=C.spots(l,R,{w:30*z,h:14*z,gap:260*z,most:2,steep:.97,ok:(x,y)=>ice.at(x,y)<-30*z&&g.at(x,y)<-8*z&&x>30*z&&x<W-30*z});cn+=C.strokes(l,L,{hole:(x,y)=>ice.at(x,y)>-16*z||g.at(x,y)>-5*z||sp.some(q=>hypot(q[0]-x,q[1]-y)<15*z)||pts.some(q=>abs(q[0]-x)<15*z&&abs(q[1]-y)<9*z)});for(const q of sp)fig+=tx(q[0],q[1]+3.5*z,[75,250,500,800,1000][i],10,{turn:q[2],ink:N.line,w:700,halo:0})});
 // a bear, as small as any other sign on the chart
 {const q=pl.bear.find(([x,y])=>R.ok(x,y,24*z,18*z));if(q){own(...q,34*z,24*z);keep(...q,24*z,10*z);mk+=`<path d="M-15 1Q-15 -6 -8 -6.5L3 -7.5Q6 -8 8 -9.5L9 -11L10.5 -9.5Q15 -8.5 16 -6L15 -4.5Q11 -3.5 9 -1.5L8.5 7H5L4 1.5Q-1 3 -5 2L-6 7H-9.5L-10 3L-12.5 7H-15.5Q-14 4 -15 1Z" transform="translate(${xy(q)}) scale(${f(z)})" fill="${N.ink}" stroke="#fff" stroke-width="2" paint-order="stroke"/>`}}
 

 /* ---- the weather ---- */
 // patches joined into one field with a ragged edge that keeps off the words; its loops are the edges of an area
 const away=C.softly(WB,0,50*z),field=(l,seed,rag,shy=1)=>{const n=C.noise(seed);l=l.map(([x,y,a,b])=>[x,pl.Y(y),a*z,b*z]);return C.grid(L,(x,y)=>{let v=0;for(const[a,b,q,r]of l){const e=((x-a)/q)**2+((y-b)/r)**2;if(e<6)v+=exp(-e*.7)}if(v<.05)return-1;const u=C.fbm(n,x/110/z,y/110/z,3),j=u*80*z;return min(v,1.2)+rag*u-(shy?(1-away(x+j,y-j))*1.2:0)},{c:14*z})},loops=(g,v)=>C.trace(g,v,{st:14*z,min:160*z});
 const free=(x,y)=>x>6&&x<W-6&&(!page||y<page[1]||x<page[0]||x>page[2])&&away(x,y)>.7&&hypot(x-pl.plot[0],y-pl.plot[1])>72*z&&!NB.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]),over=[],top=[],signs=(n,r)=>pl.signs.slice(0,n).map(([x,y])=>dot(x,y,r*1.6,`fill="${N.rim}" opacity=".88"`)+C.sign(w,x,y,r*z,w=='storm'?m:N.ink,s.amt)).join('');
 // cloud shadows that slide over the ice
 if(w=='partly')pl.shadows.slice(0,s.cloud>34?4:2).forEach(([x,y,a,b,t],i)=>{a*=z;b*=z;const wi=a*2+90*z,h=b*2+90*z,[cv,c]=pad(wi,h,.5),r=k.rnd(300+i*7);c.shadowColor=night?'rgba(16,28,66,.17)':'rgba(32,84,128,.26)';c.shadowBlur=9*z;c.shadowOffsetX=1500;c.beginPath();for(let j=0;j<15;j++){const u=(j+.5)/15*2-1,v=sqrt(1-u*u),e=(.3+.26*r())*b*(.5+v),X=wi/2+u*a*.86-3e3,Y=h/2+(r()-.5)*b*1.1*v;c.moveTo(X+e*1.6,Y);c.ellipse(X,Y,e*1.6,e,0,0,TAU)}c.fill();const T=t-blow*70,R0=W*x-wi/2;over.push(k.top(k.fly(k.image(cv,0,H*y-h/2,wi,h),s.left?{x0:W+20,x1:-wi-20,t:T,rest:R0,off:i*41}:{x0:-wi-20,x1:W+20,t:T,rest:R0,off:i*41}),H*y-h/2<150))});
 // a grey sky: scalloped cloud, as on charts
 if(w=='cloudy'){const l=loops(field(pl.deck,12,.34),.46),d=l.map(q=>C.scallop(q,14*z)).join('');over.push(k.top(C.creep(C.boxed(l.flat(),30*z,`<path d="${d}" transform="translate(${xy([5*z,8*z])})" fill="#3c566b" fill-opacity=".16"/><path d="${d}" fill="#f3f6f7" fill-opacity=".5" stroke="#4b6a80" ${sw(2.2)}/>`),vx*14*z,vy*14*z,40),1))}
 // rain: a wet area and drops that fall across it with the wind
 const falls=(G,lv,n,mark,t,len,body)=>{const a=ml(6,40,blow)*(s.left?1:-1)*RAD,c=cos(a),e=sin(a),r=k.rnd(n*7+1);for(let i=0;i<2;i++){let d='';const P=[];for(let y=-20;y<H;y+=n*z)for(let x=-20;x<W+20;x+=n*1.15*z){const X=x+((y/n/z&1)*.5+(r()-.5)*.7)*n*z,Y=y+(r()-.5)*n*.6*z;if(G.at(X,Y)<lv||!free(X,Y))continue;P.push([X,Y]);d+=mark((u,v)=>xy([X+u*c*z-v*e*z,Y+u*e*z+v*c*z]),r)}if(P.length)top.push(C.drift(C.boxed(P,50*z,`<g stroke-linecap="round" stroke-linejoin="round">${body(d)}</g>`),-e*len*z,c*len*z,t,i*t/2))}};
 if(w=='rain'){const G=field(pl.wet,15,.34);[[.42,.20],[.78,.16],[1.08,.14]].forEach(([v,o],i)=>over.push(k.top(k.full(L,`<path d="${C.fill(loops(G,v))}" fill="#2f6488" fill-opacity="${f((o+.08*s.amt)*100)/100}"${i?'':` stroke="#1f5478" ${sw(2)} stroke-dasharray="${f(1*z)} ${f(6*z)}" stroke-linecap="round"`}/>`),1)));
  falls(G,.5,ml(50,38,s.amt),P=>`M${P(0,-9)}C${P(1,-4)} ${P(3.6,-1)} ${P(3.6,2)}A${f(3.6*z)} ${f(3.6*z)} 0 1 1 ${P(-3.6,2)}C${P(-3.6,-1)} ${P(-1,-4)} ${P(0,-9)}Z`+`M${P(0,-24)}L${P(0,-15)}`,ml(5,3.2,s.amt),44,d=>`<path d="${d}" fill="#1f5e88" stroke="#1f5e88" ${sw(1.5)} opacity=".8"/>`);top.push(k.full(L,signs(3,14)))}
 // long low streaks along the wind: blowing snow, or spray in a strong wind
 const streaks=(n,snow)=>{const r=k.rnd(31),q=C.noise(4);for(let i=0;i<2;i++){let d='';const P=[];for(let j=0;j<n*6&&P.length<n*9;j++){const x=r()*W,y=ml(...pl.fogY,r()),e=(70+r()*110)*z,l=[];for(let a=0;a<=8;a++){const t=(a/8-.5)*e,h=15*z*q(j*3.1+t/80/z,i+.5);l.push([x+vx*t-vy*h,y+vy*t+vx*h])}if(l.some(([a,b])=>!free(a,b)||(snow?0:g.at(a,b)>0)))continue;P.push(...l);d+=k.curve(l);if(snow)d+=k.curve(C.beside(l.slice(1,7),6*z))+k.curve(C.beside(l.slice(3),-5*z))}
  if(P.length)top.push(C.drift(C.boxed(P,14*z,`<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#4d86ad" ${sw(snow?4:3.4)} opacity=".42"/><path d="${d}" stroke="#fff" ${sw(snow?2.2:1.8)} stroke-dasharray="${f(26*z)} ${f(7*z)} ${f(9*z)} ${f(7*z)}"/></g>`),vx*ml(50,150,blow)*z,vy*ml(50,150,blow)*z,ml(7,3.6,blow),i*ml(3.5,1.8,blow)))}};
 if(w=='snow'){const G=field(pl.wet,15,.34);over.push(k.top(k.full(L,`<path d="${C.fill(loops(G,.42))}" fill="#7fa3bf" fill-opacity=".2" stroke="#3d6f94" ${sw(1.6)} stroke-dasharray="${f(9*z)} ${f(6*z)}"/>`),1));
  falls(G,.42,ml(52,38,s.amt),(P,r)=>{const q=3.6+r()**2*5,t=r()*1.05;return[0,1,2].map(i=>{const a=t+i*1.047,c=cos(a)*q,e=sin(a)*q;return`M${P(-c,-e)}L${P(c,e)}`}).join('')},11,34,d=>`<path d="${d}" stroke="#2f6f9c" ${sw(5)} opacity=".62"/><path d="${d}" stroke="#fff" ${sw(2.3)}/>`);streaks(9,1);top.push(k.full(L,signs(3,14)))}
 else if(s.wind>=22)streaks(w=='storm'?6:10,0);
 // fog: a white veil over leads and ice, with fine dots that thin out at its edge
 if(w=='fog'){const G=field(pl.fog,6,.24,0),y0=pl.fogY[0],h=pl.fogY[1]-y0,[cv,c]=pad(W,h,1.25/z),u=6*z,a=k.canvas(W/u,h/u),e=a.getContext('2d'),im=e.createImageData(a.width,a.height),col=night?[196,208,222]:dusk?[255,240,234]:[252,254,254],D=(x,y)=>ease((G.at(x,y)-.12)/.62)*away(x,y)*(g.at(x,y)>0?.55:1)*ease((y-y0)/90/z);
  for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){const o=(j*a.width+i)*4;im.data.set(col,o);im.data[o+3]=215*D((i+.5)*u,y0+(j+.5)*u)}e.putImageData(im,0,0);c.drawImage(a,0,0,W,h);
  const r=k.rnd(71);c.fillStyle='#3f6681';c.globalAlpha=.62;c.beginPath();for(let i=0;i<9000;i++){const x=r()*W,y=r()*h,v=D(x,y0+y);if(r()>v*(1.35-v)*1.25||hypot(x-pl.plot[0],y+y0-pl.plot[1])<60*z)continue;const m=(.8+r()*.75)*z;c.moveTo(x+m,y);c.arc(x,y,m,0,7)}c.fill();over.push(C.creep(k.image(cv,0,y0,W,h),(16+vx*8)*z,(4+vy*8)*z,26));top.push(k.full(L,signs(4,13)))}
 // storm: a polar low as satellites see it. Bands of cloud wind in to its middle, against the clock.
 if(w=='storm'){const[cx,cy,Q]=pl.low,G=field(pl.wet,15,.3);falls(G,.5,34,P=>`M${P(0,-13)}L${P(0,11)}`,2.8,40,d=>`<path d="${d}" stroke="#16405f" ${sw(2)} opacity=".6"/>`);
  let d='',fw='';const arm=(t0,tn,b1,r0,r1)=>{const o=[],n=[],q=C.noise(round(t0*9)+40);for(let i=0;i<=34;i++){const t=i/34,a=t0+t*tn,r=Q*ml(r0,r1,t**1.15),b=Q*b1*(.08+sin(TAU*t**.62/2)**.9)*(1+.5*q(t*7,2)),c=cos(a),e=sin(a);o.push([cx+c*(r+b),cy+e*(r+b)]);n.unshift([cx+c*(r-b),cy+e*(r-b)])}d+=C.scallop([...o,...n],7.5*z);const m=o.map((p,i)=>[ml(p[0],n[34-i][0],.55),ml(p[1],n[34-i][1],.55)]);fw+=k.curve(m.slice(4,-5))};arm(-2.1,6.1,.10,.10,.90);arm(1.0,4.9,.075,.13,.95);arm(3,2.6,.045,.62,1);
  {const r=k.rnd(14);for(let i=0;i<9;i++){const a=1.9+r()*1.5,q=Q*(.72+r()*.3);d+=C.scallop(C.blob(i+3,cx+cos(a)*q,cy+sin(a)*q,(7+r()*7)*z,(6+r()*5)*z,{n:8}),4.5*z)}}
  const e=C.boxed([[cx-Q,cy-Q],[cx+Q,cy+Q]],16*z,`<path d="${d}" fill="none" stroke="#17354c" ${sw(12)} stroke-linejoin="round" opacity=".17"/><path d="${d}" fill="#eef3f6" fill-opacity=".93" stroke="#35566d" ${sw(1.7)} stroke-linejoin="round"/><path d="${fw}" fill="none" stroke="#7d99ad" ${sw(1.3)} stroke-dasharray="${f(16*z)} ${f(5*z)}"/>`);over.push(s.calm?e:k.anim(e,'spin',{t:420}));e.style.animationDirection='reverse';
  const[gx,gy2]=pl.glow,R1=210*z,fl=k.part(gx-R1,gy2-R1,R1*2,R1*2,null,{cls:'sflash',css:'background:radial-gradient(closest-side,rgba(255,252,226,.85),rgba(236,240,226,.3) 45%,transparent)'});for(const[a,b]of[['--t','13s'],['--dl',k.at(13)],['--o','.25']])fl.style.setProperty(a,b);over.push(fl);
  top.push(k.full(L,dot(cx,cy,25,`fill="${N.rim}" opacity=".9"`)+tx(cx,cy+5*z,'L',34,{ink:m,w:800,halo:0})+signs(4,14)))}

 /* the ship, seen from above: its hull breaks the ice and leaves a dark channel behind */
 const hull='M65 98C71 105 73.5 113 73.5 121V148Q73.5 154 69 155H61Q56.5 154 56.5 148V121C56.5 113 59 105 65 98Z',warm='255,214,130',lamp=(x,y,r,a)=>k.part(x-r,y-r,r*2,r*2,null,{css:`background:radial-gradient(closest-side,rgba(${warm},${a}),rgba(${warm},${f(a*42)/100}) 34%,transparent)`}),lit=night||w=='fog'||dusk;
 const ship=k.part(0,0,130*z,260*z,(lit?`<path d="M65 100L${night?'37 4Q65 -8 93 4':'46 28Q65 20 84 28'}Z" fill="url(#asl)"/>`:'')+`<path d="M58 152Q56 178 60 214H70Q74 178 72 152Z" fill="url(#awk)"/><g fill="#f4fafd"><path d="M52 150l3 5l-4 3zM77 158l4 2l-3 4zM54 172l3 3l-4 3zM75 184l3 3l-4 2zM60 190l3 2l-2 3zM69 170l2 3l-3 2zM48 134l3 2l-3 4zM81 132l2 4l-4 1z"/></g><path d="${hull}" transform="translate(${f(-lx*4)} ${f(-ly*4)})" fill="#123a58" opacity=".4"/><path d="${hull}" fill="${m}" stroke="#6d1020" stroke-width="1.5"/><path d="M65 105C68 109 70 114 70 120H60C60 114 62 109 65 105Z" fill="#e9707c"/><path d="M55 121H75V125.5H71V136H59V125.5H55Z" fill="#fff" stroke="#24384a" stroke-width="1.1"/><path d="M57 123H73" stroke="#1d5f8c" stroke-width="1.6"/><path d="M62 129H68V134H62Z" fill="#e2a400" stroke="#24384a" stroke-width=".8"/><circle cx="65" cy="146" r="5.2" fill="#2f5f80" stroke="#fff" stroke-width="1.2"/><path d="M63.2 143.5V148.5M66.8 143.5V148.5M63.2 146H66.8" stroke="#fff" stroke-width="1"/>${lit?'<circle cx="56" cy="123" r="2.2" fill="#ff3d4d"/><circle cx="74" cy="123" r="2.2" fill="#27c46b"/><circle cx="65" cy="110" r="2.4" fill="#fff6cf"/><path d="M61 127h1M68 127h1M61 133h1M68 133h1" stroke="#ffd36a" stroke-width="2"/>':''}`,{vb:'0 0 130 260',defs:k.lg('awk',[[0,'#24709f'],[1,'#24709f',0]])+k.lg('asl',[[0,'#fff7d2',0],[.35,'#fff3c4',night?.5:.25],[1,'#fff0b0',night?.95:.6]])});
 // in fog it sounds its horn
 if(w=='fog')for(const i of[0,1])ship.append(C.spread(k.part(0,65*z,130*z,130*z,`<g fill="none" stroke="${m}" stroke-width="2.6" stroke-linecap="round"><path d="M41 25A46 46 0 0 1 89 25M32 11A62 62 0 0 1 98 11"/><path d="M41 105A46 46 0 0 0 89 105M32 119A62 62 0 0 0 98 119"/></g>`,{vb:'0 0 130 130'}),7,i*3.5));
 const sail=C.follow(ship,130*z,260*z,pl.sail?C.bend(pl.sail,8*z):route,{t:ml(300,380,blow),rest:pl.rest});

 /* light: lamps by night, and the northern lights as charts draw them: a pale oval arc of fine rays */
 const glow=[];if(night||dusk)glow.push(lamp(...pl.huts,46*z,night?.95:.5),pl.mast&&lamp(pl.mast[0]-17*z,pl.mast[1],40*z,night?.95:.5));
 if(night&&/clear|partly/.test(w)){const[ro,a0,a1]=pl.oval,[cv,c]=pad(W,H,.75/z),n=C.noise(77);for(let a=a0;a<a1;a+=.16){const e=ease((a-a0)/14)*ease((a1-a)/14),r=ro*deg+16*z*n(a*.12,3),l=(70+95*(n(a*.35,8)+.6)+34*n(a*2.6,1))*z,o=e*(.55+.42*n(a*1.7,5)),u=PO(r+10*z,a),v=PO(r-l,a),b=c.createLinearGradient(...u,...v);[[0,'90,255,170',0],[.09,'120,255,190',o],[.4,'110,245,190',o*.6],[.72,'255,150,190',o*.36],[1,'255,140,190',0]].forEach(([t,h,g])=>b.addColorStop(t,`rgba(${h},${lim(g).toFixed(3)})`));c.strokeStyle=b;c.lineWidth=ro*deg*.16*RAD*1.15;c.beginPath();c.moveTo(...u);c.lineTo(...v);c.stroke()}
  over.push(k.top(k.anim(k.image(calm(cv,.2,36*z),0,0,W,H),'pulse',{t:9}),1))}

 /* put together: the sheet, what lies on it, the lines and lettering, then what moves over them */
 const[strip,st]=pad(W,140,cz);st.drawImage(gc,0,0,W,H);
 const go=ml(5,30,blow)*z,floe=G=>`<path d="${G.d}" fill="none" stroke="${dark(N.foot)}" ${sw(4)} opacity=".6"/><path d="${G.d}" transform="translate(${xy([-lx*sh*.7,-ly*sh*.7])})" fill="${N.deep}" opacity="${f(ml(.2,.5,crisp)*10)/10}"/><path d="${G.d}" fill="${dark(ice1('#fbfdfe'))}" stroke="#5f9dc4" ${sw(.7)}/>`;
 return[ground,k.top(k.image(strip,0,0,W,140),1),k.full(L,pl.bergs.map(berg).join('')),...loose.filter(G=>G.p.length).map((G,i)=>{const e=C.boxed(G.p,34*z,floe(G));return s.wind<2?e:C.creep(e,ax*go*(1+i*.2),ay*go*(1+i*.2),ml(40,15,blow)+i*4,i*9)}),...over,
  k.top(k.full(L,`<g mask="url(#aq)"><g fill="none" stroke="${N.line}"><path d="${cn}" ${sw(1)} opacity=".75"/><path d="${gr}" ${sw(.9)} opacity=".5"/><path d="${gb}" ${sw(1.5)} opacity=".55"/></g>${ring}${mk}<g fill="none" stroke-linecap="round" stroke-linejoin="round">${fl}</g>${fig}${nm}${eg}</g>`+tx(pl.note[0],pl.note[1],'NOT FOR NAVIGATION',9.5,{w:700,gap:f(1.3*z),a:'start',turn:pl.note[2]||0,halo:under(...pl.note)}),C.quiet('aq',WB,L)),1),...glow.filter(Boolean),...sail,...top,
  k.full(L,C.station(...pl.plot,s,{r:11*z,ink:N.ink,paper,len:52*z,nums:true,size:17*z,lw:2.5*z,halo:paper}))]}});
})();
