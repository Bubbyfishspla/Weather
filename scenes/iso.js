// Isobars: a drawn weather map. Lines of equal pressure over softly raised bands of colour, a low (L), a high (H), a cold front with triangles, a warm front with half circles, and short light streaks where the wind runs along the lines.
// It is a pattern, not a real pressure map: only the wind, the pressure and the sky where you are shape it. The lines are worked out here each time (see field and trace), so they crowd together as the wind rises and no picture files are needed.
(()=>{
const lim=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ml=(a,b,t)=>a+(b-a)*t,ease=t=>{t=lim(t);return t*t*(3-2*t)},r1=n=>+n.toFixed(1);

/* ---- colours ---- */
// c the bands from low to high pressure; line and hv the thin and the heavier lines; edge the lit rim and sh the shade beside each step; wash, mark, flake and bolt the rain, snow and thunder
const DAWN={line:'#7c4f86',hv:'#6b3f78',edge:'#fff1e6',sh:'#7a4f8c',wind:'#ffffff',lab:'#5a3468',cold:'#4a5fc4',warm:'#d8486a',L:'#c23a5e',H:'#3f57b8',lo:.30,ho:.47,rim:.6,wash:'#5b4a86',mark:'#5d4684',flake:'#ffffff',bolt:'#d9720f'},
 DAY={line:'#3f7298',hv:'#2c5f86',edge:'#ffffff',sh:'#2f6a96',wind:'#ffffff',lab:'#24527a',cold:'#2a63c9',warm:'#d9473f',L:'#d0352f',H:'#235fb8',lo:.32,ho:.52,rim:.6,wash:'#3f6f96',mark:'#2b5b84',flake:'#ffffff',bolt:'#e08a00'},
 NIGHT={line:'#7f95d8',hv:'#a9bbf0',edge:'#5a70b8',sh:'#040720',wind:'#cfe0ff',lab:'#dbe4ff',cold:'#7fa6ff',warm:'#ff8a94',L:'#ff8d96',H:'#9dbbff',lo:.28,ho:.40,rim:.35,wash:'#050922',mark:'#a9c0f5',flake:'#e4ecff',bolt:'#ffd25e'},
 PAL={dawn:{...DAWN,c:['#8d8fd6','#b9a2dc','#e2b0d0','#f8bdb8','#ffcfa6','#ffe3b4']},dusk:{...DAWN,c:['#8788cf','#b796d3','#e6a5c4','#fbb09f','#ffc48e','#ffdc9c']},day:{...DAY,c:['#6fb1e6','#93c8ee','#b7dcf2','#d3eaf2','#e8f3e6','#f7f4d6']},night:{...NIGHT,c:['#0c1236','#141c49','#1c275b','#24346a','#2b4274','#33507c']}},
 // what each sky does to the bands: how much colour it takes out, how much light it adds or takes
 GREY={clear:[0,.05],partly:[.08,0],cloudy:[.50,0],fog:[.56,.10],rain:[.58,-.01],snow:[.52,.10],storm:[.66,-.04]};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),greyed=(h,[g,l],tint)=>{const a=hex(h),y=a[0]*.3+a[1]*.59+a[2]*.11;return'#'+a.map((v,i)=>{const q=v+(y*tint[i]-v)*g;return Math.round(lim(l>0?q+(255-q)*l:q*(1+l),0,255)).toString(16).padStart(2,'0')}).join('')};

/* ---- where things stand ---- */
// All places are in units. hp says how high the pressure is, 0 to 1; near how close the front has come, 0 to 1.
// Air runs round a low with the low on its left. So when the wind blows to the right the low is up and the high is down, and when it blows to the left they change places.
// src is what makes the pressure: lows ('l', pointed) and broad humps and hollows ('g'), each with its middle, its two sizes, its turn and its strength.
function plan(s,L,hp,near,inset){const wet=/rain|snow|storm/.test(s.w),z=1/L.u,px=L.W*L.u,left=s.left,big=ml(1.12,.82,hp),tab=!L.wide&&px>760,far=hp>.7&&!wet;let A,B,cold,warm,src,rain;
 // the high: a broad hump and a pointed core
 const high=(x,y,a,b,r,v)=>[['g',x,y,a,b,r,v],['l',B[0],B[1]-B[2]*.12,...(tab?far?[190,150]:[120,105]:[ml(165,235,hp),ml(140,195,hp)]),left?.15:-.3,ml(.36,.60,hp)*(tab?1.35:1)]];
 if(L.wide||tab){// a page in a centred column: the open places are the gap between the temperature and the arc, and the two margins (with no room there the second letter lies off the screen). On a tablet held upright there are no margins, so one letter stands under the arc and the other beside the temperature.
  const mw=px<1180?980:px<1600?1160:1320,m=(Math.max(0,(px-mw)/2)+16)*z,hot=s.temp>99||s.temp<-9,dy=inset-(tab?36:0),Y=v=>(v+dy)*z,g=tab?L.W-221*z:L.W/2-60*z,X=v=>g+v*z,side=tab?52*z:lim(m*.62,34*z,84*z),slim=!tab&&m<58*z,mx=tab?hot?-200:L.W/2-52*z:slim?-160*z:m*.47,rx=tab?mx:L.W-mx,S=v=>v*Math.max(1,L.W/1500);
  if(!far){const d=tab?left?-27:55:0,V=v=>Y(v+d),b=ml(118,92,hp)*(tab?.86:1)*z;A=[g,V(left?304:222),b];B=[mx,Y(tab?165:left?200:470),side];
   if(left){cold=[X(-24),V(352),X(-40),V(470),X(-130),V(590),X(ml(-190,-480,near)),V(690)];warm=[X(40),V(306),X(104),V(296),X(168),V(330),X(214),V(450)];rain=[X(84),V(196),X(-60),V(130),X(-116),V(286),X(-24),V(352)];
    src=[['l',g-4,A[1]-20*z,240*big,175*big,.2,-.62],['g',g+30,A[1]+120*z,S(620),400,.1,-.52],...high(mx-30,Y(110),S(420),300,.2,tab?.12:ml(.28,.40,hp)),['g',L.W*.62,-150,S(620),260,0,.42]]}
   else{cold=[X(-8),V(272),X(12),V(400),X(-50),V(560),X(ml(-120,-420,near)),V(760)];warm=[X(34),V(258),X(104),V(272),X(172),V(340),X(196),V(480)];rain=[X(40),V(66),X(-96),V(96),X(-100),V(250),X(-8),V(272)];
    src=[['l',g-4,A[1]-24*z,250*big,190*big,-.35,-.62],['g',g+20,A[1]-70*z,S(620),420,-.2,-.55],...high(mx-40,Y(tab?300:560),S(420),300,-.2,tab?.12:ml(.30,.42,hp)),['g',L.W*.8,L.H+90,S(560),300,.1,.30]]}}
  else{const d=tab?left?-435:-5:0,V=v=>Y(v+d),R=v=>rx+v*z;B=[g,Y(tab?277:left?238:306),(tab?100:124)*z];A=[rx,V(left?600:170),side];
   if(left){cold=[R(-14),V(650),R(-20),V(760),R(-150),V(880),R(-ml(260,520,near)),V(930)];warm=[R(38),V(604),R(tab?62:90),V(605),R(tab?84:150),V(640),R(tab?92:200),V(tab?700:760)];
    src=[['l',rx,A[1]-20*z,230*big,190*big,.3,-.62],['g',rx+20,A[1]+60*z,S(560),430,.2,-.55],...high(g-10,B[1]-48*z,S(470),270,.1,.42),['g',40,-60,S(420),260,0,.18]]}
   else{cold=[R(-6),V(218),R(16),V(400),R(-30),V(600),R(-ml(60,330,near)),V(840)];warm=[R(36),V(192),R(tab?62:90),V(tab?200:215),R(tab?84:150),V(tab?230:280),R(tab?92:190),V(tab?290:400)];
    src=[['l',rx,A[1]-20*z,230*big,190*big,-.3,-.62],['g',rx+40,A[1]-80*z,S(560),430,-.3,-.55],...high(g-20,B[1]-16*z,S(430),270,-.15,.42),['g',L.W*.35,L.H+60,S(620),300,0,.25]]}}
  const t=hot?392:300;return{A,B,cold,warm,src,rain,pc:1,more:tab?1.45:1,arc:tab?[g,Y(321),176*z]:null,q:.8,here:[g,Y(430)],fade:.3,words:tab?[[0,0,L.W,Y(92)],[0,Y(100),(t+12)*z,Y(404)],[L.W-405*z,Y(338),L.W,Y(404)],[0,Y(420),L.W-60*z,Y(486)],[0,Y(500),L.W,L.H]]:[[0,0,L.W,Y(62)],[m-10,Y(110),m+t*z,Y(366)],[L.W-m-410*z,Y(100),L.W-m+10,Y(366)],[m-10,Y(380),m+665*z,Y(448)],[m-16*z,Y(462),L.W-m+16*z,L.H]]}}
 const k=(1048+(402-px)*1.36)/1048,Y=v=>v*k+(inset-66)*z; // smaller phones carry the same words a little lower
 if(!left){A=[ml(604,730,hp),Y(ml(410,366,hp)),ml(112,62,hp)];B=[ml(166,236,hp),Y(ml(992,930,hp)),ml(52,126,hp)];
  const[x,y]=A;cold=[x-16,y+52,x-4,y+240,ml(660,470,near),Y(ml(960,900,near)),ml(520,112,near),Y(ml(1100,1086,near))];warm=[x+22,y+44,x+100,y+76,x+158,y+156,x+208,y+300];
  src=[['l',x-6,y-6,235*big,205*big,-.5,-.62],['g',x+16,y-40,560,620,-.4,-.55],...high(B[0]-50,B[1]+30,400,330,-.35,ml(.30,.46,hp)),['g',560,Y(1790),640,330,0,.26]]}
 else{A=far?[728,Y(800),58]:[ml(532,572,hp),Y(ml(872,862,hp)),ml(112,82,hp)];B=[ml(704,640,hp),Y(ml(366,436,hp)),ml(58,126,hp)];
  const[x,y]=A;cold=far?[x-26,y+44,x-60,y+150,x-190,y+210,ml(430,230,near),y+216]:[x-34,y+44,x-110,y+122,x-270,y+150,ml(130,-80,near),Y(ml(1002,962,near))];warm=[x+36,y+22,x+112,y+14,x+200,y+40,x+300,y+130];
  src=[['l',x-4,y-14,225*big,190*big,.25,-.62],['g',x+10,y+60,560,400,.1,far?-.34:-.46],...high(B[0]-70,B[1]-80,480,300,.1,ml(.14,.10,hp)),['g',300,Y(1760),620,330,0,.20]];src[3][2]+=16;src[3][6]*=1.3}
 return{A,B,cold,warm,src,arc:[402,Y(1046),317],q:1,here:[402,Y(740)],fade:.8,words:[[0,0,L.W,Y(250)],[20,Y(262),450,Y(470)],[20,Y(488),430,Y(552)],[20,Y(570),584,Y(624)],[24,Y(1096),256,Y(1152)],[548,Y(1096),796,Y(1152)],[90,Y(1150),700,Y(1196)],[20,Y(1238),796,Y(1400)]]}}
// how far down the page's words begin, in pixels: the installed app leaves room for the clock. On the Radar tab that strip is another size, so the last one counts.
let down=null;const inset=std=>{const h=document.documentElement,c=document.getElementById('cap');if(c&&!h.classList.contains('rx'))down=c.offsetHeight+(h.classList.contains('ios-app')?12:0);return down==null?std:down};

/* ---- pressure ---- */
const bez=(p,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*p[0]+b*p[2]+c*p[4]+d*p[6],a*p[1]+b*p[3]+c*p[5]+d*p[7]]});
// how a point lies to a curve: its distance, how far along (0 to 1), and on which side (above 0 is behind the front)
const off=(P,x,y)=>{let b=1e9,t=0,s=1;for(let i=1;i<P.length;i++){const[ax,ay]=P[i-1],dx=P[i][0]-ax,dy=P[i][1]-ay,q=lim(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)),ex=x-ax-dx*q,ey=y-ay-dy*q,d=ex*ex+ey*ey;if(d<b){b=d;t=(i-1+q)/(P.length-1);s=dx*ey-dy*ex}}return[Math.sqrt(b),t,s]};
// the pressure at a point: lows and highs added up, a slow ripple, and a trough that lies exactly along the cold front F, where the lines bend. Called some twenty thousand times, so it is written flat.
function field(src,F,deep,base){const n=src.length*8,S=new Float64Array(n),m=F.length,X=new Float64Array(m),Y=new Float64Array(m);src.forEach(([k,x,y,a,b,r,v],i)=>S.set([k=='l'?1:0,x,y,Math.cos(r)/a,Math.sin(r)/a,-Math.sin(r)/b,Math.cos(r)/b,v*deep],i*8));F.forEach((p,i)=>{X[i]=p[0];Y[i]=p[1]});
 const x0=Math.min(...X)-150,x1=Math.max(...X)+150,y0=Math.min(...Y)-150,y1=Math.max(...Y)+150;
 return(x,y)=>{let p=base+deep*.07*Math.sin(x/230+y/410);for(let i=0;i<n;i+=8){const a=x-S[i+1],b=y-S[i+2],u=a*S[i+3]+b*S[i+4],v=a*S[i+5]+b*S[i+6],q=u*u+v*v;p+=S[i]?S[i+7]/(1+q):S[i+7]*Math.exp(-q/2)}
  if(x>x0&&x<x1&&y>y0&&y<y1){let b=22500,t=0;for(let i=1;i<m;i++){const ax=X[i-1],ay=Y[i-1],dx=X[i]-ax,dy=Y[i]-ay;let q=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy);q=q<0?0:q>1?1:q;const ex=x-ax-dx*q,ey=y-ay-dy*q,d=ex*ex+ey*ey;if(d<b){b=d;t=(i-1+q)/(m-1)}}if(b<22500)p-=deep*.10*Math.exp(-b/3364)*ease(t/.35)*ease((1-t)/.22)}return p}}
/* ---- the lines ---- */
// closed loops where the pressure is lv, from a coarse grid that reaches past the screen on all sides: each square the line passes through gives a step from one of its sides to another, and the steps are joined up
const STEP={1:[3,0],2:[0,1],4:[1,2],8:[2,3],3:[3,1],6:[0,2],12:[1,3],9:[2,0],7:[3,2],11:[2,1],13:[1,0],14:[0,3]};
function trace(g,lv){const{v,nx,ny,x0,y0,c}=g,N=nx*ny,nxt=new Int32Array(N*2).fill(-1),E=[];
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=j*nx+i,a=v[o],b=v[o+1],d=v[o+nx],e=v[o+nx+1],k=(a>lv)+2*(b>lv)+4*(e>lv)+8*(d>lv);if(!k||k==15)continue;const id=[o,N+o+1,o+nx,N+o],hi=(a+b+d+e)/4>lv;
  for(const n of k==5?hi?[13,7]:[1,4]:k==10?hi?[14,11]:[2,8]:[k]){const[p,q]=STEP[n];nxt[id[p]]=id[q];E.push(id[p])}}
 const out=[];for(const s of E){if(nxt[s]<0)continue;const l=[];let e=s;while(nxt[e]>=0){const n=nxt[e],h=e<N,o=h?e:e-N,i=o%nx,j=(o-i)/nx,a=v[o],b=v[h?o+1:o+nx],t=(lv-a)/(b-a);l.push([x0+(i+(h?t:0))*c,y0+(j+(h?0:t))*c]);nxt[e]=-1;e=n}out.push(l)}return out}
// spreads points evenly along a loop, then slides each one onto the exact line, so the curve through them is smooth however coarse the grid
function even(l,st,P,lv,inside){const n0=l.length,D=[0];for(let i=0;i<n0;i++){const a=l[i],b=l[(i+1)%n0];D.push(D[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const len=D[n0];if(len<110)return null;const n=Math.max(8,Math.round(len/st)),o=[];
 for(let i=0,k=0;i<n;i++){const d=len*i/n;while(D[k+1]<d)k++;const a=l[k],b=l[(k+1)%n0],t=(d-D[k])/((D[k+1]-D[k])||1);let x=ml(a[0],b[0],t),y=ml(a[1],b[1],t);
  if(inside(x,y,50))for(let r=0;r<2;r++){const p=P(x,y),gx=(P(x+1.5,y)-p)/1.5,gy=(P(x,y+1.5)-p)/1.5,m=gx*gx+gy*gy;if(m<1e-7)break;const f=(p-lv)/m,h=Math.min(1,9/(Math.abs(f)*Math.sqrt(m)+1e-9));x-=f*h*gx;y-=f*h*gy}
  o.push([x,y])}return o}
// the curve from point i of a loop to the next, as four points
const seg=(l,i)=>{const n=l.length,a=l[(i+n-1)%n],b=l[i%n],c=l[(i+1)%n],d=l[(i+2)%n];return[b,[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],[c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6],c]};
const xy=p=>r1(p[0])+' '+r1(p[1]);
const loop=l=>{let d='M'+xy(l[0]);for(let i=0;i<l.length;i++){const b=seg(l,i);d+=i?`S${xy(b[2])} ${xy(b[3])}`:`C${xy(b[1])} ${xy(b[2])} ${xy(b[3])}`}return d+'Z'};
// a piece of one curve, from f to g (0 to 1)
const piece=(b,f,g)=>{const m=(p,q,t)=>[ml(p[0],q[0],t),ml(p[1],q[1],t)],sp=(b,t)=>{const p=m(b[0],b[1],t),q=m(b[1],b[2],t),r=m(b[2],b[3],t),s=m(p,q,t),u=m(q,r,t),v=m(s,u,t);return[[b[0],p,s,v],[v,u,r,b[3]]]};if(g<1)b=sp(b,g)[0];if(f>0)b=sp(b,f/g)[1];return b};
// the same loop as open lines: without what lies off the screen, and with a gap at each figure. gaps are [from,to] counted in points.
function lines(l,gaps,inside){const n=l.length,on=l.map((p,i)=>inside(p[0],p[1],24)||inside(l[(i+1)%n][0],l[(i+1)%n][1],24));if(!gaps.length&&on.every(Boolean))return loop(l);let d='',st=0,go=0,full=0;while(st<n&&on[st])st++;if(st==n)st=Math.ceil(gaps[0][1])+n;
 for(let k=0;k<n;k++){const i=(st+k)%n;if(!on[i]){go=0;continue}let keep=[[0,1]];for(const[a,b]of gaps)for(const w of[-n,0,n]){const f=a+w-i,g=b+w-i;if(g>0&&f<1)keep=keep.flatMap(([p,q])=>[[p,Math.min(q,f)],[Math.max(p,g),q]].filter(([p,q])=>q-p>.02))}
  const B=seg(l,i);if(!keep.length)go=0;for(const[p,q]of keep){const b=p||q<1?piece(B,p,q):B,w=!p&&q==1;if(p||!go){d+='M'+xy(b[0]);full=0}d+=w&&full?`S${xy(b[2])} ${xy(b[3])}`:`C${xy(b[1])} ${xy(b[2])} ${xy(b[3])}`;full=w;go=q==1}}return d}

/* ---- the shade beside each step ---- */
// It comes from the pressure itself: how far each point lies below the next line. Worked out small, u units a point, into two pictures: even for every other band, odd for the ones between. Each also fills in a little past its own bands, so nothing shows at the edges.
// n lines from v0 up, 2 apart; reach how wide the shade is, more on the side away from the light (sx,sy); most the strongest shade; ink its colour
function shade(g,even,odd,w,h,u,n,v0,reach,sx,sy,most,ink){const{v:V,nx,ny,x0,y0,c}=g,G=new Float32Array(nx*ny),R=new Float32Array(nx*ny);
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=j*nx+i,p=V[o],q=V[o-1]<-999?p:V[o-1],r=V[o+1]<-999?p:V[o+1],s=V[o-nx]<-999?p:V[o-nx],t=V[o+nx]<-999?p:V[o+nx],a=(r-q)/2/c,b=(t-s)/2/c,m=Math.sqrt(a*a+b*b)+1e-5;G[o]=m;R[o]=reach*(1-.5*(a*sx+b*sy)/m)}
 for(let j=0;j<h;j++){const fy=((j+.5)*u-y0)/c,J=Math.floor(fy),b=fy-J;for(let i=0;i<w;i++){const fx=((i+.5)*u-x0)/c,I=Math.floor(fx),a=fx-I,o=J*nx+I,k1=(1-a)*(1-b),k2=a*(1-b),k3=(1-a)*b,k4=a*b;
   const p=V[o]*k1+V[o+1]*k2+V[o+nx]*k3+V[o+nx+1]*k4,m=(G[o]*k1+G[o+1]*k2+G[o+nx]*k3+G[o+nx+1]*k4)*(R[o]*k1+R[o+1]*k2+R[o+nx]*k3+R[o+nx+1]*k4);
   const B=p<v0?0:Math.min(n,Math.floor((p-v0)/2)+1),up=v0+B*2-p,d=B<n?Math.max(0,1-up/m):0,f=B&&up>1?1:B+1<n?Math.max(0,1-2/m):0,own=Math.floor(d*d*most)<<24|ink,oth=Math.floor(f*f*most)<<24|ink,q=j*w+i;
   if(B&1){odd[q]=own;even[q]=oth}else{even[q]=own;odd[q]=oth}}}}

/* ---- the scene ---- */
// the moves of this scene: streaks and rain marks slide a short way and fade in and out, letters breathe, the fronts creep. They stop with Reduced motion like all others (app.css).
const MOVES='@keyframes isog{0%{opacity:0;transform:translate(calc(var(--gx)*-1),calc(var(--gy)*-1))}24%,72%{opacity:1}100%{opacity:0;transform:translate(var(--gx),var(--gy))}}@keyframes isoc{from{transform:translate(calc(var(--gx)*-1),calc(var(--gy)*-1))}to{transform:translate(var(--gx),var(--gy))}}@keyframes isob{to{transform:scale(1.045)}}';
const TWO=Math.PI*2;
SCN.reg('iso',{build(k,s,L){
 const{W,H}=L,w=s.w,night=s.p=='night',wet=/rain|snow|storm/.test(w),wind=lim(s.wind,0,38),hp=lim((s.pres-1008)/15),near=lim({clear:.3,partly:.7,cloudy:.85,fog:.8}[w]??1-(wet?0:Math.max(0,hp-.6)*1.2));
 const C=k.pick(s,PAL),pl=plan(s,L,hp,near,inset(L.wide?0:W*L.u>760?36:66)),{A,B,words,q}=pl,pc=pl.pc,U=k.U,rn=k.rnd(4211),tint=night?[.86,.98,1.32]:s.p=='dawn'?[1.02,.985,1.04]:[.95,1.01,1.06],[gr,li]=GREY[w],band=C.c.map(c=>greyed(c,[gr,night?Math.min(li,.02):li],tint));
 const inside=(x,y,m)=>x>-m&&x<W+m&&y>-m&&y<H+m,inWords=(x,y,m)=>words.some(([a,b,c,d])=>x>a-m&&x<c+m&&y>b-m&&y<d+m);
 // pressure: how deep the low is follows the wind, and the real pressure lies between the two letters, nearer the high when it is high
 const cf=bez(pl.cold,20),wf=bez(pl.warm,14),deep=(6.5+.78*wind)*(1.06-.2*hp)*(w=='clear'?.88:wet?1.08:1)*(pl.more||1),src=pl.src,mids=[[A[0],A[1]-A[2]*.12],[B[0],B[1]-B[2]*.12]];let F;
 // the low is nudged until its deepest point lies behind its letter
 for(let r=0;r<5;r++){F=field(src,cf,deep,0);const[tx,ty]=mids[0];let x=tx,y=ty,b=F(x,y);for(let st=48;st>5;st/=2)for(let n=0,ok=1;ok&&n<5;n++){ok=0;for(const[u,v]of[[st,0],[-st,0],[0,st],[0,-st]]){const q=F(x+u,y+v);if(q<b){b=q;x+=u;y+=v;ok=1;break}}}src[0][1]+=lim(tx-x,-60,60)*.8;src[0][2]+=lim(ty-y,-60,60)*.8}
 F=field(src,cf,deep,0);const mid=ml(.38,.72,hp),zero=s.pres-F(ml(mids[0][0],mids[1][0],mid),ml(mids[0][1],mids[1][1],mid)),raw=(x,y)=>F(x,y)+zero;
 // no line runs through a letter: the ground is flat under it
 const rim=([a,b,z],f)=>{let o=null;for(let i=0;i<16;i++){const t=i/8*Math.PI,v=raw(a+Math.cos(t)*z*.80,b-z*.12+Math.sin(t)*z*.84);o=o==null?v:f(o,v)}return o},low=rim(A,Math.max),top=Math.max(low+.5,rim(B,Math.min)),P=(x,y)=>{const p=raw(x,y);return p<low?low:p>top?top:p};
 const c=pc?15:14,M=112,nx=Math.ceil((W+M*2)/c)+3,ny=Math.ceil((H+M*2)/c)+3,g={v:new Float32Array(nx*ny).fill(-1e4),nx,ny,x0:-M-c,y0:-M-c,c};let lo=1e9,hi=-1e9;
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const x=g.x0+i*c,y=g.y0+j*c,p=P(x,y);g.v[j*nx+i]=p;if(inside(x,y,0)){if(p<lo)lo=p;if(p>hi)hi=p}}
 const LV=[];for(let v=Math.floor(lo/2)*2+2;v<hi;v+=2)LV.push([v,trace(g,v).map(t=>even(t,20,raw,v,inside)).filter(Boolean)]);
 const n5=band.length-1,t0=.20*hp+(night||!pc?0:w=='storm'?.17:w=='rain'?.09:0),col=t=>{const x=lim(t0+(1-t0)*t)*n5,i=Math.min(n5-1,Math.floor(x));return k.mix(band[i],band[i+1],x-i)};
 // behind the cold front: a soft shaded band of rain or snow. On wide screens it begins above the low and wraps round it, as the front itself soon goes behind the page. wide says how broad it is along the way.
 const lead=pl.rain?bez(pl.rain,14).slice(0,-1):[],rf=[...lead,...cf],lt=lead.length/(rf.length-1);
 const back=(x,y)=>{const[d,t,e]=off(rf,x,y);return e>0?[d,t]:[1e9,t]},base=(pc?132:138)*(w=='storm'?1.1:ml(.72,1.12,s.amt)),wide=t=>base*(ease(t/.22)*.75+.25)*ease((1.02-t)/.30)*(1+.11*Math.sin(t*12+1)+.05*Math.sin(t*27));
 // figures on every other line, turned along it, in the gaps between the app's words
 const labs=[],FT=[A,B],fs=19*(pc?.78:1),hw=fs*1.62;
 const dry=(x,y)=>{if(!wet)return true;const[d,t]=back(x,y);return d>wide(t)*1.06+hw*.7},free=(x,y)=>x>hw+14&&x<W-hw-10&&y>(pc?70:252)&&y<(pc?H-40:pl.here[1]*1.66)&&!inWords(x,y,fs*.9)&&off(cf,x,y)[0]>50*q&&off(wf,x,y)[0]>44*q&&dry(x,y)&&FT.every(([a,b,z])=>Math.hypot(x-a,y-b+z*.2)>z*.62+46)&&labs.every(l=>Math.hypot(x-l[1],y-l[2])>104)&&(!pl.arc||(Math.abs(Math.hypot(x-pl.arc[0],y-pl.arc[1])-pl.arc[2])>46||y>pl.arc[1])&&Math.abs(y-pl.arc[1])>30);
 const gaps=new Map();for(const[v,ls]of LV){if(v%4)continue;for(const l of ls){const n=l.length,av=i=>l[(i+n)%n],A2=i=>Math.atan2(av(i+1)[1]-av(i-1)[1],av(i+1)[0]-av(i-1)[0]);let best=null;
   for(let i=0;i<n;i++){const[x,y]=l[i];if(!free(x,y))continue;const a=A2(i),b=Math.abs(Math.atan2(Math.sin(A2(i+2)-A2(i-2)),Math.cos(A2(i+2)-A2(i-2))));const h=Math.abs(Math.sin(a));if(b>.42||h>.88)continue;const e=h*1.1+b*1.4+(pc?Math.abs(x-pl.here[0])/W*.9:Math.abs(y-pl.here[1])/H*1.5)-(x>W*.6?.25:0);if(!best||e<best[0])best=[e,i,a]}
   if(!best||labs.length>9)continue;const[,i,a]=best,[x,y]=l[i],m=Math.hypot(av(i+1)[0]-av(i-1)[0],av(i+1)[1]-av(i-1)[1])/2,h=hw/m;let deg=a*180/Math.PI;deg=(deg+450)%180-90;labs.push([v,x,y,deg]);gaps.set(l,[[i-h,i+h]])}}
 const out=[],style=document.createElement('style');style.textContent=MOVES;out.push(style);

 // the raised bands: each step throws a soft shade away from the sun, which stands in the east in the morning and in the west in the evening, and has a lit rim
 const z=Math.min(L.u*(window.devicePixelRatio||1),Math.sqrt(2.2e6/(W*H)),1.5),cv=k.canvas(W*z,H*z),x=cv.getContext('2d'),sx=night?-.5:s.p=='dawn'?s.rise?-.9:.9:ml(-.7,.7,s.sun),sy=s.p=='dawn'?-.35:-.7,all=new Path2D();
 const tidy=()=>x.setTransform(cv.width/W,0,0,cv.height/H,0,0);tidy();x.lineJoin='round';x.fillStyle=col(0);x.fillRect(0,0,W,H);
 const paths=LV.map(([v,ls],i)=>{const p=new Path2D(ls.map(loop).join(''));all.addPath(p);x.fillStyle=col((i+1)/LV.length);x.fill(p);return p});
 // the shade is laid on under a clip, once for every other band, so it is soft on one side and sharp on the other
 {const u=deep>17?3:4,w0=Math.ceil(W/u)+1,h0=Math.ceil(H/u)+1,im=[0,1].map(()=>x.createImageData(w0,h0)),[a,b,e]=hex(C.sh);
  shade(g,...im.map(i=>new Uint32Array(i.data.buffer)),w0,h0,u,LV.length,LV.length?LV[0][0]:0,ml(34,16,lim(deep/28))*(pc?.82:1),sx,sy,255*(night?.55:w=='snow'||w=='fog'?.24:.30),e<<16|b<<8|a);
  const t=k.canvas(w0,h0),box=new Path2D();box.rect(-9,-9,W+18,H+18);box.addPath(all);
  [1,0].forEach(odd=>{t.getContext('2d').putImageData(im[odd],0,0);x.save();x.clip(odd?all:box,'evenodd');x.imageSmoothingQuality='high';x.drawImage(t,0,0,w0*u,h0*u);x.restore()})}
 LV.forEach(([v,ls],i)=>{x.save();x.clip(paths[i]);x.translate(-sx*1.2,-sy*1.6);x.globalAlpha=C.rim;x.strokeStyle=C.edge;x.lineWidth=2.6;x.stroke(new Path2D(ls.map(l=>lines(l,gaps.get(l)||[],inside)).join('')));x.restore()});

 if(wet){const F=rf,n=F.length-1,out=F.map((p,i)=>{const a=F[Math.max(0,i-1)],b=F[Math.min(n,i+1)],m=wide(i/n)*1.5/Math.hypot(b[0]-a[0],b[1]-a[1]);return[p[0]-(b[1]-a[1])*m,p[1]+(b[0]-a[0])*m]}).reverse(),all=[...F,...out],u=6,x0=Math.min(...all.map(p=>p[0])),y0=Math.min(...all.map(p=>p[1])),w0=Math.ceil((Math.max(...all.map(p=>p[0]))-x0)/u)+1,h0=Math.ceil((Math.max(...all.map(p=>p[1]))-y0)/u)+1,im=x.createImageData(w0,h0),[a,b,e]=hex(C.wash),top=255*(night?.46:w=='storm'?.30:w=='snow'?.28:.24);
  for(let j=0;j<h0;j++)for(let i=0;i<w0;i++){const[d,t]=back(x0+(i+.5)*u,y0+(j+.5)*u),q=(j*w0+i)*4;im.data[q]=a;im.data[q+1]=b;im.data[q+2]=e;im.data[q+3]=top*ease(1.12-d/(wide(t)*1.2+1))*ease(t*9)*(t<lt?ease(d/46):1)*(pc?1-.8*ease((y0+j*u-pl.here[1]+100)/50):1)}
  const t=k.canvas(w0,h0);t.getContext('2d').putImageData(im,0,0);x.save();x.clip(new Path2D(k.poly(all)));x.drawImage(t,x0,y0,w0*u,h0*u);x.restore()}
 out.push(k.image(cv,0,0,W,H));const cs=k.canvas(cv.width,Math.ceil(150*cv.height/H));cs.getContext('2d').drawImage(cv,0,0);out.push(k.top(k.image(cs,0,0,W,cs.height*H/cv.height),true)); // only the top strip is repeated behind the clock

 let thin='',bold='';for(const[v,ls]of LV)for(const l of ls){const d=lines(l,gaps.get(l)||[],inside);v%4?thin+=d:bold+=d}
 const lw=pc?.72:1;out.push(k.top(k.full(L,`<g fill="none"><path d="${thin}" stroke="${C.line}" stroke-width="${r1(1.7*lw)}" opacity="${C.lo}"/><path d="${bold}" stroke="${C.hv}" stroke-width="${r1(2.6*lw)}" opacity="${C.ho}"/></g><g font-size="${r1(fs)}" font-weight="600" text-anchor="middle" fill="${C.lab}" opacity=".85">${labs.map(([v,x,y,a])=>`<text transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})" y="${r1(fs*.36)}">${v}</text>`).join('')}</g>`),true));

 // a moving piece: a drawing cut to the box of its points
 const boxed=(pts,m,body,css)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of pts){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}a=r1(a-m);b=r1(b-m);const w=c-a+m,h=d-b+m;return k.top(k.part(a,b,w,h,body,{vb:`${a} ${b} ${r1(w)} ${r1(h)}`,css}),b<150)};
 const move=(e,name,x,y,t,o,more='linear')=>{e.style.setProperty('--gx',U(x));e.style.setProperty('--gy',U(y));e.style.animation=`${name} ${r1(t)}s ${more} ${k.at(t*2,o)} infinite${more=='linear'?'':' alternate'}`;return e};

 // the wind: tapered streaks that follow the lines with low pressure on their left. More and longer as it rises. They are sorted into a few groups that head the same way, and each group slides together.
 const SK=[],want=Math.round((9+wind*2.5)*(pc?W*H/1.5e6:H/1650)),grad=(x,y)=>{const p=P(x,y);return[P(x+2,y)-p,P(x,y+2)-p]};let gm=0;for(let i=0;i<40;i++){const[a,b]=grad(rn()*W,rn()*H*.8);gm+=Math.hypot(a,b)/40}
 for(let i=0;i<2600&&SK.length<want;i++){let x=rn()*(W+40)-20,y=60+rn()*(H*(pc?1:.9)-60);const[a,b]=grad(x,y),m=Math.hypot(a,b)/gm;if(m<.55*rn()||SK.some(p=>Math.hypot(p.p[p.p.length>>1][0]-x,p.p[p.p.length>>1][1]-y)<ml(96,52,wind/38)))continue;
  const len=(30+3.7*wind)*(.6+.4*Math.min(m,1.7))*(.7+rn()*.5)*(pc?.95:1),st=9,p=[[x,y]];let ok=1,u=0,v=0;
  for(let d=0;d<len;d+=st){const[a,b]=grad(x,y),h=Math.hypot(a,b)+1e-9;x+=b/h*st;y-=a/h*st;u+=b/h;v-=a/h;p.push([x,y]);if(off(cf,x,y)[0]<13||FT.some(([a,b,z])=>Math.hypot(x-a,y-b+z*.12)<z*.84)||labs.some(l=>Math.hypot(x-l[1],y-l[2])<hw+4)){ok=0;break}}
  const c=p[p.length>>1];if(ok&&p.length>4&&!([p[0],c,p[p.length-1]].some(e=>inWords(e[0],e[1],4))&&(night||rn()<.5))&&SK.every(o=>{const e=o.p[o.p.length>>1];if(Math.hypot(e[0]-c[0],e[1]-c[1])>len+90)return true;for(let i=0;i<p.length;i+=2)for(let j=0;j<o.p.length;j+=2){const u=p[i][0]-o.p[j][0],v=p[i][1]-o.p[j][1];if(u*u+v*v<260)return false}return true}))SK.push({p,h:Math.atan2(v,u)})}
 const ng=wind<4?3:wind<12?4:wet?5:6,fe=a=>[Math.cos(a.h)*430,Math.sin(a.h)*430,a.p[a.p.length>>1][0]*.8,a.p[a.p.length>>1][1]*.8],Fe=SK.map(fe);let ce=Array.from({length:ng},(_,i)=>Fe[Math.floor((i+.5)*Fe.length/ng)]||[0,0,0,0]),own=[];
 for(let r=0;r<7;r++){own=Fe.map(f=>{let b=0,m=1e12;ce.forEach((c,i)=>{const d=f.reduce((s,v,j)=>s+(v-c[j])**2,0);if(d<m){m=d;b=i}});return b});ce=ce.map((c,i)=>{const o=Fe.filter((_,j)=>own[j]==i);return o.length?c.map((_,j)=>o.reduce((s,f)=>s+f[j],0)/o.length):c})}
 const wm=(2.9+wind*.045)*(pc?.8:1),comet=p=>{const n=p.length-1,l=[],r=[];p.forEach((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n,i+1)],m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=i/n,h=wm/2*Math.min(1,t**.8*1.15)*(t>.93?.72:1);l.push([q[0]-(b[1]-a[1])/m*h,q[1]+(b[0]-a[0])/m*h]);r.push([q[0]+(b[1]-a[1])/m*h,q[1]-(b[0]-a[0])/m*h])});const e=p[n],a=p[n-1],f=wm*.42/(Math.hypot(e[0]-a[0],e[1]-a[1])||1);return'M'+[...l,[e[0]+(e[0]-a[0])*f,e[1]+(e[1]-a[1])*f],...r.slice(1).reverse()].map(xy).join('L')+'Z'};
 for(let i=0;i<ng;i++){const o=SK.filter((_,j)=>own[j]==i);if(!o.length)continue;const d=o.map(a=>comet(a.p)).join(''),u=o.reduce((s,a)=>s+Math.cos(a.h),0),v=o.reduce((s,a)=>s+Math.sin(a.h),0),m=Math.hypot(u,v)||1,go=ml(12,24,wind/38),t=ml(10,6,wind/38);
  out.push(move(boxed(o.flatMap(a=>a.p),6,`<path d="${d}" fill="${C.sh}" opacity="${night?0:.16}" transform="translate(.8 1.8)"/><path d="${d}" fill="${C.wind}" opacity="${night?.55:.88}"/>`),'isog',u/m*go,v/m*go,t,t*2*i/ng))}

 // what falls behind the cold front: slanted hatching for rain, small stars for snow, a mark for thunder. Two sets take turns, so it seems to fall.
 const okm=(x,y,m)=>inside(x,y,0)&&!inWords(x,y,m)&&FT.every(([a,b,z])=>Math.abs(x-a)>z*.5+10||y<b-z*.95||y>b+z*.42);
 if(wet&&w!='snow'){const an=(s.left?-1:1)*ml(.32,.62,wind/38),dx=Math.sin(an),dy=Math.cos(an),st=pc?12.5:14,ln=pc?21:25,gp=11,G=[['','',''],['','','']],R=[[],[]],[ox,oy]=rf[rf.length>>1],D=Math.max(...rf.map(p=>Math.hypot(p[0]-ox,p[1]-oy)))+170;
  for(let i=-Math.ceil(D/st);i<D/st;i++)for(let j=-Math.ceil(D/(ln+gp));j<D/(ln+gp);j++){const e=j*(ln+gp)+(i&1?(ln+gp)/2:0),x=ox+i*st*dy+e*dx,y=oy-i*st*dx+e*dy;if(!okm(x,y,8))continue;const[d,t]=back(x,y),b=wide(t);if(d<(t<lt?26:15*q)||d>b)continue;const f=d/b,z=(i>>1)&1,l=ln*(f>.8?.55:1)/2,p=[[x-dx*l,y-dy*l],[x+dx*l,y+dy*l]];G[z][f>.8?2:f>.55?1:0]+='M'+p.map(xy).join('L');R[z].push(...p)}
  G.forEach((g,i)=>R[i].length&&out.push(move(boxed(R[i],4,`<g stroke="${C.mark}" stroke-width="${pc?1.8:2.3}" stroke-linecap="round" fill="none">${g.map((d,j)=>`<path d="${d}" opacity="${[.62,.44,.28][j]}"/>`).join('')}</g>`),'isog',dx*9,dy*9,ml(6,4.4,s.amt),i*ml(6,4.4,s.amt)/2)))}
 if(w=='snow'){const st=pc?30:34,G=['',''],R=[[],[]];for(let j=0;j<H/st;j++)for(let i=0;i<W/st+1;i++){const x=(i+(j&1)/2)*st+(rn()-.5)*13,y=j*st*.88+(rn()-.5)*13,q2=rn();if(!okm(x,y,10))continue;const[d,t]=back(x,y),b=wide(t);if(d<(t<lt?26:20*q)||d>b)continue;const r=(d/b>.72?4.2:q2>.5?8:6)*(pc?.85:1),z=(i+j)&1;for(let a=0;a<3;a++){const c=Math.cos(a*TWO/6+.26)*r,e=Math.sin(a*TWO/6+.26)*r;G[z]+=`M${xy([x-c,y-e])}L${xy([x+c,y+e])}`}R[z].push([x,y])}
  G.forEach((d,i)=>R[i].length&&out.push(move(boxed(R[i],12,`<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${C.mark}" stroke-width="${pc?3.6:4.4}" opacity="${night?0:.34}"/><path d="${d}" stroke="${C.flake}" stroke-width="${pc?1.8:2.2}"/></g>`),'isog',s.left?-5:5,9,9,i*4.5)))}
 // fog: a pale patch that the lines fade into, stippled, with the usual mark of three short lines
 const clear=(x,y,m)=>(!pl.arc||y>pl.arc[1]||Math.abs(Math.hypot(x-pl.arc[0],y-pl.arc[1])-pl.arc[2])>m)&&labs.every(l=>Math.hypot(x-l[1],y-l[2])>m+hw)&&off(cf,x,y)[0]>m&&off(wf,x,y)[0]>m;
 if(w=='fog'){const[X,Y,rx,ry]=pc?[pl.here[0]-10,pl.here[1]*.52,370,pl.here[1]*.36]:s.left?[270,pl.here[1]+6,410,170]:[300,pl.here[1]+60,430,205],h=hex(night?'#7f8fc6':s.p=='dawn'?'#fffaf6':'#ffffff').join(),a=night?.46:.74;const o=[];let d1='',d2='',m='';
  for(let i=0;i<900;i++){const r=Math.sqrt(rn()),t=rn()*TWO,x=X+Math.cos(t)*r*rx*.92,y=Y+Math.sin(t)*r*ry*.92;if(rn()<r**3*.95||!okm(x,y,6))continue;const d='M'+xy([x,y])+'h.1';r<.5?d1+=d:d2+=d}
  for(const[u,v]of[[-.36,-.28],[.22,.22],[.52,-.30],[-.5,.2],[.05,-.42],[-.1,.12],[.4,.5],[.02,.5]]){const x=X+u*rx,y=Y+v*ry;if(o.length>2||!okm(x,y,30)||!clear(x,y,52)||o.some(e=>Math.hypot(e[0]-x,e[1]-y)<120))continue;o.push([x,y]);for(const h of[-10,0,10])m+=`M${r1(x-20)} ${r1(y+h)}h40`}
  out.push(move(k.part(X-rx,Y-ry,rx*2,ry*2,`<g fill="none" stroke="${C.mark}" stroke-linecap="round"><path d="${d1}" stroke-width="3.6" opacity=".46"/><path d="${d2}" stroke-width="2.6" opacity=".36"/><path d="${m}" stroke-width="4" opacity=".75"/></g>`,{vb:`${r1(X-rx)} ${r1(Y-ry)} ${r1(rx*2)} ${r1(ry*2)}`,css:`background:radial-gradient(closest-side,rgba(${h},${a}),rgba(${h},${(a*.8).toFixed(2)}) 40%,rgba(${h},${(a*.3).toFixed(2)}) 74%,rgba(${h},0));`}),'isoc',s.left?-10:10,0,15,0,'ease-in-out'))}

 // the fronts: triangles and half circles on the side they move toward
 const teeth=(p,n,st,o,f)=>{const F=bez(p,n);let d='',a=-o;for(let i=1;i<=n;i++){const[u,v]=[F[i][0]-F[i-1][0],F[i][1]-F[i-1][1]],m=Math.hypot(u,v);a+=m;if(a<st)continue;a=0;d+=f(F[i],u/m,v/m)}return d},at=([x,y],u,v,a,b)=>xy([x+u*a+v*b,y+v*a-u*b]); // a along the front, b out from it
 const T=q,path=p=>`M${xy(p)} C${p.slice(2).map(r1).join(' ')}`,tri=teeth(pl.cold,240,62*T,-12*T,(p,u,v)=>`M${at(p,u,v,-14*T,0)}L${at(p,u,v,14*T,0)}L${at(p,u,v,0,23*T)}Z`),dome=teeth(pl.warm,160,58*T,-8*T,(p,u,v)=>`M${at(p,u,v,-13*T,0)}A${r1(13*T)} ${r1(13*T)} 0 0 1 ${at(p,u,v,13*T,0)}Z`);
 const fd=(id,c,p)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r1(p[0])}" y1="${r1(p[1])}" x2="${r1(p[0]+(pc?0:p[6]-p[0]))}" y2="${r1(pc?H*.6:p[7])}"><stop offset="0" stop-color="${c}"/><stop offset="${pc?.36:.45}" stop-color="${c}" stop-opacity="${pc?.34:.95}"/><stop offset="1" stop-color="${c}" stop-opacity="${pl.fade}"/></linearGradient>`;
 const n2=[cf[11][1]-cf[9][1],cf[9][0]-cf[11][0]],nm=Math.hypot(...n2);
 out.push(move(boxed([...cf,...wf].map(p=>[lim(p[0],-40,W+40),lim(p[1],-40,H+40)]),30,`<defs>${fd('isocf',C.cold,pl.cold)+fd('isowf',C.warm,pl.warm)}</defs><g opacity="${night?.88:.84}"><path d="${path(pl.warm)}" stroke="url(#isowf)" stroke-width="${r1(4.5*T)}" fill="none" stroke-linecap="round"/><path d="${dome}" fill="url(#isowf)"/><path d="${path(pl.cold)}" stroke="url(#isocf)" stroke-width="${r1(4.5*T)}" fill="none" stroke-linecap="round"/><path d="${tri}" fill="url(#isocf)"/></g>`),'isoc',n2[0]/nm*4,n2[1]/nm*4,16,0,'ease-in-out'));
 if(w=='storm'){let d='',c=[];for(const t of pl.rain?[.12,.24,.35,.18,.30,.21,.27,.40]:[.30,.52,.74,.40,.62,.22,.85,.35,.46,.57,.68]){const i=Math.round(t*(rf.length-1)),p=rf[i],a=rf[Math.max(0,i-1)],b=rf[Math.min(rf.length-1,i+1)],m=Math.hypot(b[0]-a[0],b[1]-a[1]),o=wide(t)*.52,x=p[0]-(b[1]-a[1])/m*o,y=p[1]+(b[0]-a[0])/m*o;if(c.length>2||!okm(x,y,24)||!clear(x,y,58*q)||c.some(e=>Math.hypot(e[0]-x,e[1]-y)<100*q))continue;c.push([x,y]);d+=`M${xy([x+7*q,y-27*q])}l${r1(-19*q)} ${r1(29*q)}h${r1(12*q)}l${r1(-6*q)} ${r1(25*q)}l${r1(20*q)} ${r1(-32*q)}h${r1(-12*q)}l${r1(9*q)} ${r1(-22*q)}Z`}
  if(d)out.push(k.anim(boxed(c,36,`<path d="${d}" fill="${C.bolt}" stroke="${C.edge}" stroke-opacity="${night?.25:.8}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>`),'pulse',{t:5}))}

 // the letters, with the pressure of the ground they stand on
 const letter=([a,b,z],ch,c,p,o)=>{const f=Math.max(17,z*.24),w=z*1.3,h=z*1.35,e=k.part(a-w/2,b-z,w,h,`<g text-anchor="middle"><text x="${r1(w/2)}" y="${r1(z)}" font-size="${r1(z)}" font-weight="800" fill="${c}">${ch}</text><text x="${r1(w/2)}" y="${r1(z+f*1.36)}" font-size="${r1(f)}" font-weight="700" fill="${C.lab}">${p}</text></g>`,{css:`transform-origin:50% 62%;opacity:${o};`});e.style.animation=`isob 6.5s ease-in-out ${k.at(13,ch=='L'?0:5)} infinite alternate`;return e};
 out.push(letter(B,'H',C.H,Math.floor(top)+1,.92),letter(A,'L',C.L,Math.ceil(low)-1,1));
 return out}});
})();
