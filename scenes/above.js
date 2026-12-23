// Above the clouds: the view from high up, over a layer as thick as the real one. The sky up here is always open; the weather is below: fields and a river when it is clear, a sea of cloud when it is grey, fog with hills through it, thunderheads in a storm, towns after dark.
// Planes cross it at their own heights and speeds, like the geese in Flyway. They share one timetable, so an upright phone never has more than three in view.
// The pictures are light maps made for this scene: above-far and above-near hold the sea of cloud in five strips, far to near, that each repeat after P units; above-bits single clouds and two thunderheads; above-fog three strips of fog.
(()=>{
const P=1280;
// the strips of the sea: file, first row and rows in it, pixels a unit, its top in units below the horizon, how fast it drifts, where it starts, how much haze lies over it
const SEA=[['far',0,135,1.25,-16,0,300,.50],['far',135,212,1.25,36,.5,240,.26],['far',347,447,1.25,104,1.1,216,.08],['near',0,596,1,262,2.3,60,0],['near',596,684,1,520,3.8,180,0]];
// gaps in it, by strip: middle, how far below the horizon, half width and half height
const GAP={1:[640,122,84,22],2:[560,268,150,50],3:[640,618,140,50]};
// the strips of fog: first row, rows, top, drift
const FOG=[[0,117,-6,0],[117,289,84,.7],[406,667,300,1.6]];
const BITS=[[0,787,623,317],[0,1108,486,253],[490,1108,383,223],[0,1365,299,160],[303,1365,203,124],[510,1365,157,71],[671,1365,107,51],[0,0,826,455],[0,459,382,324]]; // seven clouds, large to small, a thunderhead, a tall cloud: 1.25 pixels a unit, the thunderhead 1.1

/* ---- colours ---- */
const SKY={dawn:['#7f9bd0','#b9aed4','#f0bfc0','#ffd9ad'],dusk:['#6c84c6','#b398cc','#efa9b0','#ffcb94'],'dawn-rain':['#8492b8','#aaadc6','#d0bdc6','#ecd0bd'],'dawn-snow':['#8ea4d6','#b9bfe2','#e0cfe0','#fae3d8'],'dawn-storm':['#6a7db0','#9b96be','#d3a6b2','#f5c49e'],
 day:['#5da9e0','#8cc6ec','#c2e2f4','#eaf5f9'],'day-grey':['#69afe0','#97cbec','#c6e2f2','#e9f3f8'],'day-rain':['#6fa2c8','#97bdd7','#bfd6e4','#dfeaf0'],'day-snow':['#7db6e6','#a9d0f1','#d3e7f7','#f1f7fc'],'day-storm':['#6596bf','#8fb3cd','#bad0dd','#dde8ec'],night:['#0e1434','#1a2350','#323d72','#525d97']};
const CLOUD={dawn:['#9179b8','#c095c0','#ecb4b1','#ffd7b0','#fff4dc'],dusk:['#7d6bb0','#b484b6','#ea9fa4','#ffc497','#ffedca'],'dawn-rain':['#76719a','#9789a8','#bca2b0','#dcc0b8','#f5e0d0'],'dawn-snow':['#9196c2','#b5b2d3','#d6c8dc','#eedde2','#fff4f1'],'dawn-storm':['#5f5888','#88739e','#b98fa5','#e2b3a8','#ffe0bd'],
 day:['#8ea8c3','#a9c0d6','#c8d8e7','#e6eef6','#fcfdff'],'day-rain':['#748ba1','#8ea2b5','#a8b8c7','#c1ced9','#dde5ec'],'day-snow':['#93a9cd','#b3c5e2','#d3dff1','#ecf3fc','#ffffff'],'day-storm':['#627689','#7d8ea0','#9aa9b7','#b9c5cf','#dbe3e8'],
 night:['#1a2050','#262e62','#354076','#475289','#6c79b0'],'night-rain':['#141a3f','#1d2549','#293258','#384269','#535f8a'],'night-snow':['#1d2752','#2c3768','#3d4a84','#506099','#7886ba'],'night-storm':['#121738','#1a2143','#262e52','#343d63','#4c5680']};
const HAZE={dawn:'#ffe0bb',dusk:'#ffd0a2','dawn-rain':'#ecd3c6','dawn-snow':'#fbe6de','dawn-storm':'#f3c9ab',day:'#e9f3f8','day-rain':'#d9e4ea','day-snow':'#f1f7fc','day-storm':'#d5e0e5',night:'#525d97','night-storm':'#434e80','night-rain':'#4a558b'};
const LAND={day:{f:['#8fc07f','#a5cb84','#c3d58b','#e0d592','#b7c97a','#7fb27a','#d3cf8f','#98c49a'],e:'#eef0cf',r:'#7fb9d8',b:'#dff0f4',w:['#5f9d6c','#7ab277'],road:'#f2ead2',roof:['#d9705c','#f3ece0','#b5574b'],row:'#5c8f5a',sh:'#2f5b56'},
 dawn:{f:['#a2a583','#b9b188','#d3bd8c','#ebcd98','#c4ae89','#929a80','#dcbb90','#aaa988'],e:'#fbe4bd',r:'#f7cfa6',b:'#fff0d2',w:['#918a72','#b6a87f'],road:'#fff0d2',roof:['#c96a5c','#fbe6cb','#96505a'],row:'#8b7f74',sh:'#5d4a6b'},
 night:{f:['#161c45','#1a2150','#141a41','#1c2454','#182049','#151b43','#1b2352','#171d47'],e:'#262f66',r:'#46528f',b:'#5f6cab',w:['#0f1535','#151c44'],road:'#2b3468',roof:['#232b5c','#2c3568','#1a2148'],row:'#10163a',sh:'#0a0e28'}};
const CRAFT={dawn:{b:'#fff3ea',s:'#dcbccb',d:'#8d6f9c',a:'#d9596a',a2:'#3f8f9c',w:'#6b5486',v:'#6d5a8c',t:'#fff4ea'},day:{b:'#ffffff',s:'#c6d6e4',d:'#7f97ad',a:'#e2604c',a2:'#2b8f9b',w:'#4a6580',v:'#44607c',t:'#ffffff'},night:{b:'#8b98cd',s:'#5b679f',d:'#39437a',a:'#b05f7e',a2:'#4a83a6',w:'#ffe3a4',v:'#8f9cd4',t:'#aab6ea'}};

/* ---- planes: nose to the right, each in a box of its own. li: where its red light and its white one sit ---- */
const FLY={
 liner:{w:430,h:120,li:[[258,106],[199,50]],svg:(C,t,n)=>`<g transform="translate(312 58) rotate(-6)"><path d="M-304 3L-26 0V7L-304 9Z" fill="url(#${t})"/><path d="M-284 25L-22 20V27L-284 30Z" fill="url(#${t})"/><path d="M22 -7L-22 -31H-33L-6 -7Z" fill="${C.d}"/><path d="M-84 -5L-103 -17H-111L-100 -4Z" fill="${C.d}"/>
  <path d="M104 1C98 -7 88 -11 74 -11H-64C-82 -11 -98 -8 -112 -5C-110 0 -96 4 -76 7L-52 10H70C88 10 101 7 104 1Z" fill="${C.b}"/><path d="M104 1C100 6 88 10 70 10H-52L-76 7C-92 5 -104 2 -110 -1C-80 3 -40 4 0 4H80C92 4 100 3 104 1Z" fill="${C.s}"/><path d="M-66 -10L-94 -44H-110L-100 -7Z" fill="${C.a}"/><path d="M-94 -44H-110L-108 -37H-88Z" fill="${C.b}" opacity=".85"/>
  <path d="M-80 1L-112 12H-121L-101 -1Z" fill="${C.d}"/><path d="M88 -8C93 -7 97 -5 100 -3H89Z" fill="${C.w}"/><path d="M-58 -4H76" stroke="${C.w}" stroke-width="3.4" stroke-dasharray="3 4.6"/><path d="M-10 14Q-10 9.500 -5 9.500H14Q20 10 20 14.500T14 20H-5Q-10 19.500 -10 14Z" fill="${C.s}"/><path d="M14 9.700Q20 10.500 20 14.500T14 20Z" fill="${C.d}"/>
  <path d="M28 4L-46 41H-60L-14 4Z" fill="${C.b}"/><path d="M-14 4L-60 41H-55L-4 4Z" fill="${C.d}"/><path d="M-46 41H-60L-66 34L-56 39Z" fill="${C.a}"/></g>`},
 jet:{w:330,h:96,li:[[196,80],[142,16]],svg:(C,t)=>`<g transform="translate(240 44) rotate(-5)"><path d="M-236 -5L-52 -8V-2L-236 0Z" fill="url(#${t})"/><path d="M18 -6L-14 -26H-23L-6 -6Z" fill="${C.d}"/><path d="M78 1C72 -6 62 -9 48 -9H-46C-60 -9 -72 -6 -84 -3C-80 2 -66 5 -50 7L-34 8H48C62 8 73 6 78 1Z" fill="${C.b}"/><path d="M78 1C73 6 62 8 48 8H-34L-50 7C-66 5 -78 2 -83 -1C-60 3 -30 3 0 3H56C66 3 74 3 78 1Z" fill="${C.s}"/>
  <path d="M-46 -8L-76 -37H-88L-78 -5Z" fill="${C.a2}"/><path d="M-72 -36L-98 -31H-106L-88 -39Z" fill="${C.b}"/><path d="M-60 -16H-36Q-28 -15 -28 -11T-36 -6H-56Q-62 -7 -62 -11Z" fill="${C.s}"/><path d="M-36 -16Q-28 -15 -28 -11T-36 -6Z" fill="${C.d}"/><path d="M62 -8C67 -6 71 -5 74 -3H60Z" fill="${C.w}"/><path d="M-18 -3.500H48" stroke="${C.w}" stroke-width="4.200" stroke-linecap="round" stroke-dasharray=".1 11"/><path d="M-70 1H70" stroke="${C.a2}" stroke-width="1.400"/>
  <path d="M20 5L-36 35H-47L-14 5Z" fill="${C.b}"/><path d="M-14 5L-47 35H-42L-6 5Z" fill="${C.d}"/><path d="M-36 35H-47L-52 28L-43 33Z" fill="${C.a2}"/></g>`},
 prop:{w:150,h:80,li:[[47,57],[14,22]],svg:(C,t,n)=>`<g transform="translate(83 45) rotate(-3)"><path d="M20 -17L-6 -30H-17L-6 -17Z" fill="${C.d}"/><path d="M50 2C50 -4 42 -7 32 -8L20 -17H-2L-14 -8L-52 -3L-57 -20H-65L-64 2L-20 9H34Q48 9 50 2Z" fill="${C.b}"/><path d="M50 2Q48 9 34 9H-20L-64 2V-1L-20 3H40Q48 3 50 2Z" fill="${C.a}"/><path d="M-52 -3L-57 -20H-65L-64 -2Z" fill="${C.a}"/><path d="M29 -8L19 -15.500H9V-8Z" fill="${C.w}"/><path d="M6 -15.500H-2L-10 -8H6Z" fill="${C.w}"/>
  <path d="M30 -17L-22 14H-36L-10 -18H28Z" fill="${C.b}"/><path d="M-10 -18L-36 14H-31L-3 -18Z" fill="${C.d}"/><path d="M-22 14H-36L-31 11H-17Z" fill="${C.a}"/><path d="M-50 -1L-72 7H-79L-66 -2Z" fill="${C.d}"/><path d="M6 9L2 18M30 8L34 17" stroke="${C.d}" stroke-width="2.400"/><circle cx="1" cy="20" r="4.400" fill="${C.d}"/><circle cx="35" cy="19" r="4" fill="${C.d}"/><ellipse cx="52.500" cy="1" rx="2.800" ry="18" fill="${C.d}" opacity=".32"/><path d="M52.500 -17Q55 -8 52.500 1T52.500 19" stroke="${C.d}" stroke-width="1.600" fill="none" opacity=".7"/><circle cx="51" cy="1" r="2.600" fill="${C.d}"/>${n?'<circle cx="46" cy="6" r="3.400" fill="#fff3c4"/>':''}</g>`},
 glider:{w:190,h:116,li:[[41,104],[17,22]],svg:(C,t)=>`<g transform="translate(103 50) rotate(-3)"><path d="M20 -6L-34 -46L-41 -47L6 -5Z" fill="${C.d}"/><path d="M62 2C57 -6 46 -10 32 -10C16 -10 6 -6 -8 -4L-82 -2V1L-10 5C8 10 42 11 56 7C60 6 62 4 62 2Z" fill="${C.b}"/><path d="M62 2C60 6 58 7 50 8C36 10 6 9 -10 5L-82 1C-50 2 -20 2 6 4C30 5 52 5 62 2Z" fill="${C.s}"/><path d="M54 -4C46 -9 36 -10.500 24 -9.500L20 -3C32 -1 44 -2 54 -4Z" fill="${C.w}"/><path d="M-68 -2L-78 -27H-86L-84 0Z" fill="${C.a}"/><path d="M-72 -26L-94 -20L-101 -20L-88 -28Z" fill="${C.b}"/>
  <path d="M24 1L-56 55H-64L4 1Z" fill="${C.b}"/><path d="M4 1L-64 55H-60L11 1Z" fill="${C.d}"/><path d="M-44 47L-56 55H-64L-53 46Z" fill="${C.a}"/></g>`},
 // a speck with a long thin trail, very far off
 dot:{w:400,h:26,li:[[374,11],[372,11]],svg:(C,t)=>`<g transform="translate(376 11) rotate(-2)"><path d="M-370 1.500L-14 -1.200V.4L-370 5Z" fill="url(#${t})"/><path d="M-370 7.500L-14 1.400V3L-370 11Z" fill="url(#${t})"/><path d="M18 1Q15 -1.500 10 -1.500H-10L-16 -7H-19L-17 1L10 3Q16 3 18 1ZM6 1L-6 9H-9L-3 1ZM4 -1L-3 -6H-5L-1 -1Z" fill="${C.b}"/></g>`},
 // five small ones in a V, far below
 vee:{w:260,h:112,li:[[80,70],[120,76]],svg:(C,t,n)=>`<g fill="${C.v}">${[[0,0],[-50,-24],[-46,25],[-101,-43],[-94,49]].map(([x,y])=>`<g transform="translate(${228+x} ${54+y}) scale(.95)"><path d="M-128 0L-20 -1V1Z" fill="url(#${t})"/><path d="M23 0Q21 -3.500 14 -4L6 -4.500Q3 -8 -2 -8T-8 -4L-20 -2.500L-25 -10H-29L-27 1L-10 3.500H12Q20 3 23 0Z"/><path d="M9 1L-9 14H-14L-5 1Z"/><path d="M6 -4L-3 -11H-7L-3 -4Z" opacity=".7"/><path d="M-20 0L-29 5H-32L-26 -1Z"/>${n?'<circle cx="-13" cy="13" r="1.800" fill="#ff7a6a"/>':''}</g>`).join('')}</g>`}};
let ids=0;
// one plane on its way: o.y the height it has in the middle of the screen, o.v speed, o.r true flies left, o.up how steeply it climbs, o.at when it comes into view (seconds into the timetable), o.x where it stands with Reduced motion, o.bob how much it floats
function plane(k,s,L,T,kind,o){const F=FLY[kind],z=o.z||1,w=F.w*z,h=F.h*z,C=CRAFT[s.p],n=s.p=='night',id='above-t'+(ids=(ids+1)%60),body=F.svg(C,id,n),li=F.li.map(([x,y])=>[o.r?F.w-x:x,y]);
 const red=n&&kind!='vee'?`<circle cx="${li[0][0]}" cy="${li[0][1]}" r="${kind=='dot'?1.6:3.4}" fill="#ff5b5b"/><circle cx="${li[0][0]}" cy="${li[0][1]}" r="${kind=='dot'?5:9}" fill="#ff5b5b" opacity=".3"/>`:'';
 const e=k.part(0,0,w,h,(o.r?`<g transform="translate(${F.w} 0) scale(-1 1)">${body}</g>`:body)+red,{vb:`0 0 ${F.w} ${F.h}`,defs:k.lg(id,[[0,C.t,0],[.5,C.t,n?.12:.3],[1,C.t,n?.4:.9]],0,0,1,0),css:o.op?`opacity:${o.op}`:''});
 if(n&&kind!='dot'){const[x,y]=li[1],q=9/z;k.put(e,k.anim(k.part(x*z-q*z,y*z-q*z,q*2*z,q*2*z,'<circle cx="10" cy="10" r="10" fill="#fff" opacity=".22"/><circle cx="10" cy="10" r="3.600" fill="#fff"/>',{vb:'0 0 20 20'}),'blink',{t:2.6,off:o.at}))}
 // after dark, when each also has a light that blinks, only the airliner floats: fewer moving parts
 const d=o.v*T,m=s.calm?0:(o.up||0)*-1,x0=o.r?L.W+20:-w-20,box=o.bob&&(!n||kind=='liner')?k.put(k.part(0,0,w,h,null),k.anim(e,'bob',{t:o.bt||5.5,a:o.bob,off:o.at})):e;
 box.style.top=k.U(o.y-h/2-m*(L.W/2+w/2+20));return k.fly(box,{x0,x1:o.r?x0-d:x0+d,dy:m*d,t:T,off:T-o.at,rest:o.x})}

/* ---- towns at night ---- */
// a town as strings of dots along its streets: [path, colour, dot size]
function town(k,x,y,w,h,seed,far=0){const r=k.rnd(seed*7919),b=['','','',''],f=k.f,dot=(i,u,v)=>{b[i]+=`M${f(x+(u+v*.30)*w)} ${f(y+(v*(1+.12*v)+u*.16)*h)}h.01`};
 const lit=(u,v)=>{const q=Math.hypot(u*(1+.18*Math.sin(v*4+seed)),v)+.20*Math.sin(u*5+seed*2)*Math.cos(v*4+seed);return 1.02-q+.34*Math.sin(u*9+seed)*Math.sin(v*7+seed*3)}; // bright in the middle, with darker quarters
 const cut=n=>{const a=[];for(let t=-1;t<1;t+=(1.4+r()*1.5)/n)a.push(t);return a},U=cut(Math.max(8,w/7)),V=cut(Math.max(6,h/3.2)),du=4.2/w,dv=2.2/h;
 V.forEach((v,i)=>{const m=i%3==1;for(let u=-1;u<1;u+=du*(m?1:1.5)){const p=lit(u,v);if(r()<p*(m?1.5:.85))dot(m?0:r()<.6?1:2,u+(r()-.5)*du*.5,v)}});
 U.forEach((u,i)=>{const m=i%4==2;for(let v=-1;v<1;v+=dv*(m?1:1.6)){const p=lit(u,v);if(r()<p*(m?1.4:.7))dot(m?0:r()<.6?1:2,u,v+(r()-.5)*dv*.5)}});
 for(let i=0;i<w*h/60;i++){const u=r()*2-1,v=r()*2-1;if(r()<lit(u,v))dot(3,u,v)}
 const z=far?.75:1;return[[b[2],'#e89350',1.6*z],[b[1],'#ffcf8a',1.8*z],[b[0],'#ffd99c',2.5*z],[b[3],'#fff4d8',2.1*z]].filter(q=>q[0])}
const dots=a=>`<g fill="none" stroke-linecap="round">${a.map(([d,c,w])=>`<path d="${d}" stroke="${c}" stroke-width="${w.toFixed(1)}"/>`).join('')}</g>`;

// words lie on the near half of the picture: its colours are kept light enough (or, after dark, dark enough) to read them on
const lum=c=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const plain=(k,s,p)=>p.map(c=>{const n=s.p=='night',m=s.p=='day'?.292:.262;for(let i=0;i<40&&(n?lum(c)>.124:lum(c)<m);i++)c=k.mix(c,n?p[1]:p[3],.06);return c});

/* ---- the ground, far below ---- */
function ground(k,s,L,hz){const n=s.p,G=LAND[n],r=k.rnd(4711),cx=L.W*.5,c=.94,q=.34,f=k.f,wide=L.wide,dark=n=='night';
 const pr=(x,y)=>[cx+660*x/y,hz+2020/y],at=(X,Y)=>{const x=X*c-Y*q,y=X*q+Y*c;return y<1.45?null:pr(x,y)}; // from the fields' own grid to the screen
 const reach=y=>(L.W/2+140)*y/660,F=[0,1,2].map(()=>G.f.map(()=>'')),rows=[],trees=['','',''],round=[];let b='',defs='';
 const leaf=(x,y)=>{if(x<-20||x>L.W+20||y>L.H+20)return;const d=y-hz;trees[d>380?0:d>165?1:2]+=`M${f(x)} ${f(y)}h.01`},tree=(X,Y)=>{const p=at(X,Y);if(p)leaf(p[0],p[1])};
 // fields in strips of different widths: large far ones first, then the near ones
 const lay=(Y0,Y1,w0,w1,h0,h1,far)=>{const X1=reach(Y1)*c+Y1*q+2;let gx=-X1;while(gx<X1){const w=w0+r()*w1;let gy=-6+r();while(gy<Y1*1.12){const h=h0+r()*h1,y0=gx*q+gy*c,cs=[at(gx,gy),at(gx+w,gy),at(gx+w,gy+h),at(gx,gy+h)],i=Math.floor(r()*8),kind=r();
   if(y0>Y0&&y0<Y1&&cs.every(Boolean)&&cs.some(p=>p[0]>-30&&p[0]<L.W+30)&&cs.some(p=>p[1]<L.H+30)){const d=cs[0][1]-hz;F[far?2:d>190?0:1][i]+=k.poly(cs);
    if(!far&&!dark){if(kind<.09&&y0<15){for(let j=0,m=Math.min(150,Math.round(w*h*(y0<5?250:150)));j<m;j++)tree(gx+w*(.03+.94*r()),gy+h*(.03+.94*r()))}
     else if(kind<.62&&y0<6.5){const m=Math.round(w*(y0<4?17:11)),t=kind<.34;let e='';for(let j=1;j<m;j++){const u=j/m,a=t?at(gx+w*u,gy+h*.02):at(gx+w*.02,gy+h*u),o=t?at(gx+w*u,gy+h*.98):at(gx+w*.98,gy+h*u);if(a&&o)e+=k.line([a,o])}rows.push(e)}
     else if(kind<.68&&y0<13){const o=[],z=Math.min(w,h)*.47;for(let j=0;j<28;j++){const p=at(gx+w/2+Math.cos(j*.2244)*z,gy+h/2+Math.sin(j*.2244)*z);if(p)o.push(p)}if(o.length==28)round.push(`<path d="${k.poly(o)}" fill="${G.f[(i+3)%8]}"/>`)}
     if(r()<.24&&y0<12)for(let j=0;j<h*24;j++)if(r()<.8)tree(gx+r()*.02,gy+j/24)}}
   gy+=h}gx+=w}};
 lay(18.5,50,2,2.6,1.3,2,1);lay(1,19.5,.5,.62,.42,.6,0);
 b+=`<rect y="${f(hz)}" width="${L.W}" height="${f(L.H-hz)}" fill="${G.f[0]}"/>`;for(const j of[2,1,0])b+=`<g stroke="${G.e}" stroke-width="${[2,1,.6][j]}" stroke-opacity="${dark?.7:.55}">${F[j].map((d,i)=>d?`<path d="${d}" fill="${G.f[i]}"/>`:'').join('')}</g>`;
 b+=round.join('')+(rows.length?`<path d="${rows.join('')}" stroke="${G.row}" stroke-width="1.500" stroke-opacity=".20" fill="none"/>`:'');
 // a river and a road: wider as they come nearer
 const band=(pts,z,m)=>{const a=pts.map(([x,y])=>[x-(y-hz)*z-m,y]),e=pts.map(([x,y])=>[x+(y-hz)*z+m,y]).reverse();return k.curve(a)+'L'+k.curve(e).slice(1)+'Z'};
 const rv=[];for(let i=0;i<=64;i++){const y=1.5+i*.46,x=(wide?1.5:-1.15)+(wide?.22:.10)*y+Math.sin(y*.95+.9)*(.30+y*.075)+Math.sin(y*.33+2.6)*.9;rv.push(pr(x,y))}
 const rd=[];for(let i=0;i<=30;i++){const y=1.4+i*.8,x=(wide?-2.6:.62)+(wide?-.30:.14)*y+Math.sin(y*.22)*.7;rd.push(pr(x,y))}
 b+=`<path d="${band(rd,.0065,.5)}" fill="${G.road}" opacity=".8"/><path d="${band(rv,.029,1.3)}" fill="${G.b}" opacity=".75"/><path d="${band(rv,.022,.7)}" fill="${G.r}"/><path d="${band(rv.map(([x,y])=>[x-(y-hz)*.008,y]),.006,0)}" fill="${G.b}" opacity=".28"/>`;
 if(!dark){for(let i=0;i<34;i++){const[x,y]=rv[i],[x2,y2]=rv[i+1],d=y-hz;for(let j=0;j<5;j++)for(const g of[-1,1])if(r()<.55){const t=r(),D=d+(y2-y)*t;leaf(x+(x2-x)*t+g*D*(.034+r()*.022),y+(y2-y)*t)}}
  // farms: a few roofs round a yard
  let hs='';for(let i=0;i<(wide?16:10);i++){const Y=3.3+r()*8,X=(r()*2-1)*reach(Y)*.86,m=1+Math.floor(r()*3);for(let j=0;j<=m;j++){const[x,y]=pr(X+j*.085+r()*.02,Y+(j%2)*.10),z=(y-hz)*.010,l=z*(j%2?2.1:1.5);hs+=`<path d="M${f(x)} ${f(y)}h${f(l)}v${f(z*.62)}h${f(-l)}Z" fill="${G.roof[1]}"/><path d="M${f(x)} ${f(y)}l${f(z*.42)} ${f(-z*.8)}h${f(l)}l${f(-z*.42)} ${f(z*.8)}Z" fill="${G.roof[j%2?2:0]}"/>`}}
  const Z=[[9,5.6,-1.4,-2.2],[5.6,3.4,-.9,-1.4],[3,1.7,-.4,-.7]];defs+=trees.map((d,i)=>d?`<path id="above-w${i}" d="${d}"/>`:'').join('');
  b+=`<g fill="none" stroke-linecap="round">${trees.map((d,i)=>d?`<use href="#above-w${i}" stroke="${G.w[0]}" stroke-width="${Z[i][0]}"/><use href="#above-w${i}" stroke="${G.w[1]}" stroke-width="${Z[i][1]}" x="${Z[i][2]}" y="${Z[i][3]}"/>`:'').join('')}</g>`+hs}
 else{const T=wide?[[.07,.42,120,34,3],[.93,.62,150,44,5],[.46,.20,110,22,8],[.66,.10,70,9,4],[.24,.13,80,11,6],[.86,.17,90,14,9],[.52,.80,150,46,2]]:[[.32,.235,150,38,5],[.80,.135,86,17,8],[.14,.085,60,8,3],[.52,.058,54,5,6],[.72,.665,130,30,13],[.09,.422,78,15,4],[.30,.93,160,50,7]];
  let gl='',li='';defs+=k.rg('above-g',[[0,'#ffb35c',.62],[.4,'#f09a58',.26],[1,'#e98a55',0]]);const C=[];for(const[x,y,w,h,sd]of T){const X=L.W*x,Y=hz+(L.H-hz)*y;C.push([X,Y,w]);gl+=`<ellipse cx="${f(X)}" cy="${f(Y)}" rx="${f(w*1.6)}" ry="${f(h*2)}" fill="url(#above-g)"/>`;li+=dots(town(k,X,Y,w,h,sd,y<.15))}
  // lit roads from town to town, and lone farms
  let ro='';C.sort((a,e)=>a[1]-e[1]);for(let i=0;i<C.length-1;i++)for(const j of[i+1,i+2])if(C[j]){const[x0,y0]=C[i],[x1,y1]=C[j],m=Math.round(Math.hypot(x1-x0,y1-y0)/8);for(let a=1;a<m;a++){const t=a/m;if(r()<.22)continue;ro+=`M${f(x0+(x1-x0)*t+Math.sin(t*Math.PI)*46*(i%2?1:-1))} ${f(y0+(y1-y0)*t)}h.01`}}
  let fm='';for(let i=0;i<(wide?130:90);i++){const y=hz+26+(L.H-hz)*r()**1.5;fm+=`M${f(r()*L.W)} ${f(y)}h.01`}
  b+=gl+dots([[ro,'#e9a35f',1.8],[fm,'#ffd9a0',1.8]])+li}
 return[b,defs]}

/* ---- pictures to strips ---- */
// lays one length of a strip side by side until it fills the screen, with one more length to drift through; flip turns it round so its light comes from the other side
function roll(k,s,L,c,S,from,v,y,flip){const mv=v&&!s.calm,w=L.W+(mv?P:0),q=k.canvas(w*S,c.height),g=q.getContext('2d'),W=P*S;if(flip){g.translate(q.width,0);g.scale(-1,1)}for(let x=-from*S;x<q.width;x+=W)g.drawImage(c,x,0);
 const e=k.image(q,0,y,w,c.height/S);return mv?k.fly(e,s.left?{x0:0,x1:-P,t:P/(v*(.5+s.wind*.05))}:{x0:-P,x1:0,t:P/(v*(.5+s.wind*.05))}):e}
const alpha=(c,a)=>{const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return`rgba(${r},${g},${b},${a})`};
// a soft spot of light on a canvas
const spot=(g,x,y,rx,ry,st,op='source-over')=>{g.save();g.globalCompositeOperation=op;g.translate(x,y);g.scale(1,ry/rx);const a=g.createRadialGradient(0,0,0,0,0,rx);st.forEach(([o,c])=>a.addColorStop(o,c));g.fillStyle=a;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore()};
// the sea of cloud. o.gaps shows towns through the gaps, o.glow only their light from below
async function sea(k,s,L,hz,o){const pal=k.pick(s,CLOUD),hz1=k.pick(s,HAZE),out=[];
 for(let i=0;i<5;i++){const[file,y,h,S,top,v,from,z]=SEA[i];if(hz+top>=L.H)break;const a=pal.map(c=>k.mix(c,hz1,z)),pl=i>(L.wide?0:2)?plain(k,s,a):a,G=GAP[i];let c=await k.tint('above-'+file,pl,{crop:[0,y,P*S,h]});
  if(G){const q=k.canvas(c.width,c.height),g=q.getContext('2d'),[x,d,w,t]=G,X=x*S,Y=(d-top)*S,W=c.width;
   if(o.gaps){g.fillStyle='#141a41';g.fillRect(X-w*S*1.7,Y-t*S*2,w*S*3.4,t*S*4);spot(g,X,Y,w*S*1.25,t*S*1.7,[[0,'rgba(255,179,92,.62)'],[.4,'rgba(240,150,86,.30)'],[1,'rgba(233,138,85,.05)']]);
    g.lineCap='round';g.save();g.scale(S,S);for(const[p,col,z]of town(k,x,d-top,w*.86,t*.9,[0,8,5,13][i],i<2)){g.strokeStyle=col;g.lineWidth=z;g.stroke(new Path2D(p))}g.restore();g.drawImage(c,0,0)}
   else{const m=k.mix,e=(c,a)=>o.glow?m(c,'#f0a868',i>2?a*.5:a):c,d=await k.tint('above-'+file,[e(m(pl[0],pl[1],.2),.03),e(m(pl[0],pl[1],.7),.06),e(m(pl[1],pl[2],.3),.11),e(m(pl[1],pl[2],.9),.17),e(m(pl[2],pl[3],.6),.24)],{crop:[0,y,W,h]});g.save();g.beginPath();g.rect(X-w*S*1.9,Y-t*S*1.9,w*S*3.8,t*S*4);g.clip();g.drawImage(d,W/2,0);g.drawImage(d,-W/2,0);g.restore();g.drawImage(c,0,0)} // another piece of the same cloud, in shade, fills the gap: a dip. At night the town below shines through it
   if(o.gaps){ // light from below: the thin places between the heaps round a gap glow too
    const u=await k.tint('above-'+file,[[0,'#d59a6c'],[.3,'#956c86'],[.6,'#5d568c'],[1,pl[4]]],{crop:[0,y,P*S,h]}),R=w*S*2.1;spot(u.getContext('2d'),X,Y,R,R*.42,[[0,`rgba(0,0,0,${i>2?.5:.85})`],[.45,`rgba(0,0,0,${i>2?.3:.55})`],[1,'rgba(0,0,0,0)']],'destination-in');
    g.save();g.beginPath();g.rect(X-R,Y-R*.42,R*2,R*.84);g.clip();g.drawImage(u,0,0);g.restore()}
   if(o.gaps||o.glow)spot(g,X,Y,w*S*1.7,t*S*2.2,[[0,o.gaps?i>2?'rgba(255,170,98,.10)':'rgba(255,176,102,.26)':i>2?'rgba(250,150,84,.10)':'rgba(255,164,92,.44)'],[.5,o.gaps?'rgba(255,170,98,.13)':'rgba(244,150,96,.20)'],[1,'rgba(255,159,90,0)']],'source-atop');
   c=q}
  out.push(roll(k,s,L,c,S,L.wide&&o.gaps?[300,740,448,60][i]:from,v,hz+top,o.flip));if(i==1)out.push(haze(k,hz,hz1))}
 return out}
// the haze that joins cloud and sky
const haze=(k,hz,c)=>{const a=alpha;return k.el('scp',`left:0;top:${k.U(hz-46)};width:100%;height:${k.U(250)};background:linear-gradient(${a(c,0)},${a(c,.62)} 15%,${a(c,.78)} 21%,${a(c,.42)} 42%,${a(c,.14)} 70%,${a(c,0)})`)};
// a pool of light on the cloud: x,y its middle, w,h its size
const pool=(k,x,y,w,h,c,a)=>k.el('scp',`left:${k.U(x-w/2)};top:${k.U(y-h/2)};width:${k.U(w)};height:${k.U(h)};background:radial-gradient(closest-side,${alpha(c,a)},${alpha(c,a*.42)} 45%,${alpha(c,0)})`);

// single clouds over open ground, with their shadows, in three strips: which one, middle (in P), how far below the horizon its foot is, size
const FEW=[[[6,.10,34,.8],[6,.36,44,.95],[5,.60,62,.8],[6,.84,40,.8]],[[4,.20,170,.8],[5,.55,150,1],[3,.86,236,.8]],[[2,.62,520,.95],[1,.06,860,1]]],
 MANY=[[[6,.03,34,.8],[6,.17,46,1],[5,.30,64,.85],[6,.42,40,.9],[5,.55,56,.9],[6,.67,36,.8],[5,.80,70,1],[6,.92,48,1]],[[4,.10,130,.9],[3,.27,206,.95],[4,.46,150,.95],[3,.61,250,1],[2,.83,300,.95],[5,.98,190,1]],[[1,.10,640,.95],[1,.52,480,.92],[0,.86,900,1.05],[2,.33,905,.9],[1,.60,1130,1.1]]];
async function puffs(k,s,L,hz,list){const pal=k.pick(s,CLOUD),hc=k.pick(s,HAZE),G=LAND[s.p],out=[],S=1.25,sun=s.p=='dawn'?-1:1;
 for(let i=0;i<3;i++){const hmax=[150,420,1240][i],top=[-50,20,150][i],c=k.canvas(P*S,(Math.min(hmax,L.H-hz)-top)*S),g=c.getContext('2d');if(hz+top>L.H)break;const T=[];
  for(const[n,x,d,z]of list[i]){const a=BITS[n],w=a[2]*z,h=a[3]*z,far=Math.max(0,.62-d/420),t=await k.tint('above-bits',plain(k,s,pal.map(q=>k.mix(q,hc,far))),{crop:a}),q=k.canvas(a[2],a[3]),p=q.getContext('2d');p.drawImage(t,0,0);p.globalCompositeOperation='source-in';p.fillStyle=G.sh;p.fillRect(0,0,q.width,q.height);T.push([t,q,x*P*S-w/2,(d-top)*S-h*.86,w,h,far])}
  T.sort((a,b)=>a[3]+a[5]-b[3]-b[5]);
  for(const o of[-P*S,0,P*S])for(const[,q,x,y,w,h,far]of T)for(let j=0;j<5;j++){g.globalAlpha=(s.p=='dawn'?.045:.055)*(1-far*.7);const e=(j-2)*w*.012;g.drawImage(q,x+o+w*(.06*sun)+e,y+h*(.80)+Math.abs(e)*.5,w*.94,h*.50)}
  g.globalAlpha=1;for(const o of[-P*S,0,P*S])for(const[t,,x,y,w,h]of T)g.drawImage(t,x+o,y,w,h);
  out.push(roll(k,s,L,c,S,[88,40,0][i],[.35,1.1,2.6][i],hz+top,0))}
 return out}

/* ---- thunderheads ---- */
// one tall cloud on the horizon: which, middle, foot, size; lit true adds the light inside it
async function tower(k,s,L,hz,[n,x,d,z,far,turn],lit){const a=BITS[n],pal=k.pick(s,{...CLOUD,'day-storm':['#5d7288','#8196a9','#b1c0cd','#e0e8ee','#ffffff'],'night-storm':['#161c42','#252e5b','#3a457a','#56639a','#7a88bd']}),hc=k.pick(s,HAZE),S=n==7?1/1.1:1/1.25,w=a[2]*S*z,h=a[3]*S*z,c=await k.tint('above-bits',pal.map((q,i)=>k.mix(q,hc,far)),{crop:a}),q=k.canvas(a[2],a[3]),g=q.getContext('2d');
 if(turn){g.translate(q.width,0);g.scale(-1,1)}g.drawImage(c,0,0);g.setTransform(1,0,0,1,0,0);
 // its foot goes into the haze
 g.globalCompositeOperation='source-atop';const l=g.createLinearGradient(0,q.height*.55,0,q.height);l.addColorStop(0,alpha(hc,0));l.addColorStop(1,alpha(hc,.7));g.fillStyle=l;g.fillRect(0,0,q.width,q.height);
 const X=x-w/2,Y=hz+d-h,out=[k.top(k.image(q,X,Y,w,h),Y<130)];
 if(lit){const night=s.p=='night',u=await k.tint('above-bits',night?[[0,'#5b5aa0'],[.35,'#9a9ad6'],[.7,'#dcdcfb'],[1,'#ffffff']]:[[0,'#a9b2e0'],[.3,'#d3d8f6'],[.6,'#f1f2ff'],[1,'#ffffff']],{crop:a});
  for(const[fx,fy,R,t,off,o]of lit){const m=k.canvas(a[2],a[3]),p=m.getContext('2d');if(turn){p.translate(m.width,0);p.scale(-1,1)}p.drawImage(u,0,0);p.setTransform(1,0,0,1,0,0);const rr=R*m.width;spot(p,fx*m.width,fy*m.height,rr,rr,[[0,'rgba(0,0,0,1)'],[.35,'rgba(0,0,0,.72)'],[1,'rgba(0,0,0,0)']],'destination-in');
   const cut=k.canvas(a[2],a[3]),b=cut.getContext('2d');b.beginPath();b.arc(fx*m.width,fy*m.height,rr,0,7);b.clip();b.drawImage(m,0,0);
   const e=k.image(cut,X,Y,w,h,'sflash');e.style.setProperty('--t',t+'s');e.style.setProperty('--dl',k.at(t,off));e.style.setProperty('--o',o);out.push(k.top(e,Y<130))}}
 return out}

/* ---- fog ---- */
async function fogsea(k,s,L,hz){const pal=k.pick(s,{dawn:['#c9a6c4','#e6bfc4','#f8d5c6','#ffe8d2','#fff8ea'],dusk:['#b793bf','#dcabb8','#f4c4b2','#ffdcba','#fff2da'],day:['#a3bacb','#bfd0dc','#d8e4eb','#edf4f7','#fbfdfe'],night:['#29325f','#333d6d','#414c7e','#525e92','#6874a8']}),hc=k.pick(s,HAZE),out=[],S=.75;
 for(let i=0;i<3;i++){const[y,h,top,v]=FOG[i],c=await k.tint('above-fog',pal.map(q=>k.mix(q,hc,[.5,.12,0][i])),{crop:[0,y,960,h]});out.push(roll(k,s,L,c,S,[0,200,420][i],v,hz+top,0))}
 return out}
function hills(k,s,L,hz){const C=k.pick(s,{dawn:{a:['#c9a0b4','#b088ac'],b:'#8d6d99',c:'#735a87',t:'#5b4872',m:'#fff1e4',d:'#cdb0bd'},dusk:{a:['#b88bab','#9b76a6'],b:'#7a629d',c:'#62508a',t:'#473c70',m:'#ffe9d2',d:'#b996b4'},day:{a:['#b4cdcb','#93b7b0'],b:'#6b9a8b',c:'#54877a',t:'#3f7065',m:'#ffffff',d:'#b9cbd6'},night:{a:['#37427a','#2a3467'],b:'#1f2852',c:'#192147',t:'#121938',m:'#8b98cd',d:'#525d97'}}),f=k.f,r=k.rnd(77),W=L.W,wide=L.wide;let defs='';
 // a hill's outline: a hump between two points that both lie under the fog
 const ridge=(x0,x1,y0,amp,seed,n=34)=>{const z=k.rnd(seed),a=[z()*6,z()*6,z()*6],p=[];for(let i=0;i<=n;i++){const t=i/n;p.push([x0+(x1-x0)*t,y0-Math.sin(t*Math.PI)**.72*amp*(.70+.17*Math.sin(t*6+a[0])+.09*Math.sin(t*13+a[1])+.04*Math.sin(t*29+a[2]))])}return p};
 const on=(p,t)=>{const j=t*(p.length-1),a=p[Math.floor(j)],b=p[Math.min(p.length-1,Math.ceil(j))];return[a[0]+(b[0]-a[0])*(j%1),a[1]+(b[1]-a[1])*(j%1)]};
 const shape=(p,c,id,keep=.35)=>{defs+=k.lg(id,[[0,c,1],[keep,c,1],[1,c,0]]);return`<path d="${k.curve(p)}Z" fill="url(#${id})"/>`}; // it fades out downwards, into the fog
 const pines=(p,m,z,c,a=.10,b=.90)=>{let d='';const ys=p.map(q=>q[1]),low=Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*.42;for(let i=0;i<m;i++){const g=Math.floor(r()*5)/5,t=a+(b-a)*(r()<.7?g+r()*.13:r()),[x,y]=on(p,Math.min(.98,t)),h=z*(.55+.7*r()),w=h*.24,Y=y+5;if(y<low)d+=`M${f(x)} ${f(Y-h)}L${f(x+w*.6)} ${f(Y-h*.5)}h${f(-w*.22)}L${f(x+w)} ${f(Y)}h${f(-w*2)}L${f(x-w*.38)} ${f(Y-h*.5)}h${f(-w*.22)}Z`}return`<path d="${d}" fill="${c}"/>`};
 const far=[[-.10,.40,92,96,3],[.62,1.16,96,112,5],[.22,.82,112,84,8]].map(([a,b,y,h,sd],i)=>shape(ridge(W*a,W*b,hz+y,h,sd),C.a[i>1?1:0],'above-f'+i,.3)).join(''),fd=defs;defs='';
 const near=wide?[[-.10,.25,330,250,11],[.68,1.10,320,236,12]]:[[-.30,.56,452,250,11],[.46,1.28,440,236,15]],R=near.map(([a,b,y,h,sd])=>ridge(W*a,W*b,hz+y,h,sd));
 const N=R.map((p,i)=>pines(p,wide?60:44,wide?24:27,C.t)+shape(p,C.b,'above-k'+i,.4)).join('')+R.map((p,i)=>{const q=p.map(([x,y],j)=>[x+(i?26:-26),Math.max(y+34+18*Math.sin(j*.55+i*2),0)]);return pines(q,wide?40:30,wide?28:32,C.t,.16,.84)+shape(q,C.c,'above-n'+i,.32)}).join('');
 // wind turbines: masts in the still drawing, blades on their own
 const M=(wide?[[0,.52,112,54],[1,.56,120,58],[1,.71,98,47]]:[[1,.28,142,66],[1,.50,170,82],[0,.50,118,54]]).map(([i,t,h,q])=>{const[x,y]=on(R[i],t);return{x,y:y-h,h:h+12,q}}),mast=M.map(m=>`<path d="M${f(m.x-1.7)} ${f(m.y)}h3.400L${f(m.x+3.2)} ${f(m.y+m.h)}h-6.400Z" fill="${C.m}"/><path d="M${f(m.x+.4)} ${f(m.y)}h1.300L${f(m.x+3.2)} ${f(m.y+m.h)}h-3Z" fill="${C.d}"/><path d="M${f(m.x-4)} ${f(m.y-3)}h10q3 3 0 6h-10Z" fill="${C.d}"/>`).join('');
 const t=Math.max(6,26-s.wind*1.5),bl=M.map((m,i)=>k.anim(k.part(m.x-m.q,m.y-m.q,m.q*2,m.q*2,[0,120,240].map(a=>`<path transform="rotate(${a})" d="M-2.200 0Q-5.500 -14 -2.800 -26L-.6 -100Q3.400 -40 2.600 0Z" fill="${C.m}"/><path transform="rotate(${a})" d="M.6 -4L-.4 -98Q3.400 -40 2.600 0Z" fill="${C.d}"/>`).join('')+`<circle r="4.600" fill="${C.d}"/>`,{vb:'-100 -100 200 200'}),'spin',{t:t+i*1.3,off:i*3.1}));
 if(s.calm)bl.forEach((e,i)=>e.style.transform=`rotate(${[14,52,86,33][i]}deg)`);
 // a radio mast with its red light
 const[rx,ry]=on(R[0],wide?.35:.72),h=wide?120:138,ra=`<path d="M${f(rx-5)} ${f(ry+8)}L${f(rx)} ${f(ry-h)}L${f(rx+5)} ${f(ry+8)}M${f(rx-4)} ${f(ry-20)}L${f(rx+3)} ${f(ry-46)}L${f(rx-2.4)} ${f(ry-72)}L${f(rx+1.6)} ${f(ry-98)}M${f(rx+4)} ${f(ry-20)}L${f(rx-3)} ${f(ry-46)}L${f(rx+2.4)} ${f(ry-72)}" stroke="${C.t}" stroke-width="1.700" fill="none"/>`;
 const lamp=`<circle cx="${f(rx)}" cy="${f(ry-h)}" r="13" fill="#ff5b5b" opacity=".28"/><circle cx="${f(rx)}" cy="${f(ry-h)}" r="3.400" fill="#ff5b5b"/>`;
 return{far:k.full(L,far,fd),near:[k.full(L,mast+ra+N+(s.p=='day'?'':lamp),defs),...bl]}}

/* ---- the scene ---- */
SCN.reg('above',{async build(k,s,L0){
 const hz=k.f(L0.H*.347),L={...L0,hz},W=L.W,wide=L.wide,day=s.p=='day',dawn=s.p=='dawn',night=s.p=='night',thick=s.cloud>60,fog=s.w=='fog',storm=s.w=='storm';
 const open=!fog&&(s.w=='clear'||(s.w=='partly'&&day&&!thick)),glory=day&&!open&&(s.w=='cloudy'||s.w=='partly');
 const sx=W*(wide?(s.rise?.36:.61):(s.rise?.815:.845)),su={dawn:[sx,hz-22]}[s.p]||(glory||storm?[-900,-900]:k.sunAt(s,L,wide?{top:.42}:{x0:.60,x1:.93,top:.50}));
 const out=[await k.sky({...s,w:'clear'},L,{clouds:false,cols:k.pick(s,SKY),sunXY:su,moon:wide?{x0:.40,x1:.56,top:.34}:{x0:.70,x1:.86,top:.55}})],hc=k.pick(s,HAZE);
 const m=(W-Math.min(W,1160/L.u))/2,edge=m>110; // how wide the strips beside the page are on a computer, and whether they have room for something
 const mx=night?k.moonAt(s,L,wide?{x0:.40,x1:.56,top:.34}:{x0:.70,x1:.86,top:.55})[0]:0;
 if(open){const[b,d]=ground(k,s,L,hz);out.push(k.full(L,b+`<rect y="${k.f(hz-2)}" width="${W}" height="${wide?300:430}" fill="url(#above-h)"/>`,d+k.lg('above-h',[[0,hc,1],[.14,hc,.84],[.42,hc,night?.34:.42],[1,hc,0]])));
  if(!night)out.push(await puffs(k,s,L,hz,s.w=='clear'?FEW:s.cloud<35?MANY.map(a=>a.filter((_,i)=>i%3!=2)):MANY))}
 else if(fog){const h=hills(k,s,L,hz),[a,b,c]=await fogsea(k,s,L,hz);out.push(a,h.far,b,h.near,c)}
 else{const T=[];
  if(storm)T.push(...await tower(k,s,L,hz,wide?[7,W*.012,50,.54,.30,1]:[8,W*.06,40,.34,.5,1],0),...await tower(k,s,L,hz,wide?[7,W*.885,60,.74,.10,1]:[7,W*.72,66,.68,.08,1],[[.67,.34,.24,13,0,.8],[.48,.70,.27,17,6,0]]));
  if(s.w=='rain')T.push(...await tower(k,s,L,hz,[8,W*(wide?.93:.86),54,.62,.26,0],0),...await tower(k,s,L,hz,[8,W*(wide?.06:.13),42,.36,.44,1],0));
  const sl=await sea(k,s,L,hz,{gaps:night&&s.w=='partly',glow:night&&s.w!='partly',flip:storm||dawn&&(!wide||!s.rise)});out.push(sl[0],T,sl.slice(1))}
 if(dawn)out.push(pool(k,sx,hz+34,W*(wide?.6:1.05),fog?170:200,s.rise?'#fff0c4':'#ffe2ac',.75));
 if(night&&!fog)out.push(pool(k,mx,hz+120,wide?460:420,300,'#b9c4f5',.20));
 if(glory){const x=wide?edge?W-m/2:m+(W-2*m)*.735:402,y=wide?hz+(edge?300:128):Math.min(L.H*.8,Math.max(hz+230,890)),q=wide?edge?Math.min(84,m*.56):64:138;
  out.push(k.part(x-q,y-q,q*2,q*2,`<circle r="138" fill="url(#above-r)"/><g transform="scale(1.05 .92)" fill="none" stroke="#4d6785" stroke-opacity=".78" stroke-linecap="round"><path d="M-21 -17L21 17M21 -17L-21 17" stroke-width="5.500"/><g fill="#4d6785" fill-opacity=".78" stroke="none"><rect x="-10" y="-13" width="20" height="26" rx="8"/>${[[-23,-19],[23,-19],[-23,19],[23,19]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4"/>`).join('')}</g><g stroke-width="2.400" stroke-opacity=".5">${[[-23,-19],[23,-19],[-23,19],[23,19]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="14"/>`).join('')}</g></g>`,{vb:'-138 -138 276 276',defs:k.rg('above-r',[[0,'#fff',0],[.30,'#fff',.55],[.42,'#fff3cf',.6],[.52,'#ffd9a0',.62],[.60,'#ffb5a0',.6],[.68,'#e3b2dd',.5],[.76,'#aab9f0',.5],[.84,'#a6dcf0',.42],[.92,'#c9efd2',.28],[1,'#fff',0]])}))}
 // who flies when. Upright: at most three in view, and always at least one.
 const T=wide?Math.max(170,(W+420)/12):140,go=(n,o)=>plane(k,s,L,T,n,o),sun=day&&!glory&&!storm,pad=!wide&&L.H<1250;
 if(wide)out.push(go('dot',{y:storm?62:88,v:13,at:100,x:W*.02,up:.02,z:.8}),storm?null:go('liner',{y:216,v:23,at:0,x:W*.5-250,up:.06,bob:3,z:.8}),go('jet',{y:storm?hz+400:236,v:31,r:1,at:storm?20:70,x:edge?W-Math.max(128,m*.5+60):-900,up:.03,z:.62,bob:storm?3:0}),go('vee',{y:hz+28,v:15,r:1,at:36,x:W*.5-90,up:.01,z:.62}),go('prop',{y:hz+(fog?410:150),v:20,at:92,x:edge?m*.5-60:-900,bob:4,z:.8}),storm||night?null:go('glider',{y:250,v:14,at:128,x:edge?Math.max(6,m*.4-60):-900,bob:5,bt:7,up:-.02,z:.62}));
 else if(storm)out.push(go('dot',{y:272,v:12,at:0,x:330,up:.02,z:.9}),go('jet',{y:hz+318,v:24,r:1,at:96,x:300,up:.04,bob:3,z:.92}),go('vee',{y:hz+200,v:14,r:1,at:40,x:40,z:.72}));
 else out.push(s.w=='clear'&&!night?go('glider',{y:290,v:13,at:102,x:-900,bob:5,bt:7,up:-.02,z:.8}):go('dot',{y:268,v:12,at:100,x:-900,up:.02,z:.9}),go('liner',{y:pad?132:night?486:sun?408:350,v:21,at:0,x:pad?175:night?366:sun?316:362,up:.05,bob:3,z:pad?.6:.94}),go('vee',{y:hz+(fog?238:205),v:14,r:1,at:30,x:fog?300:glory?590:524,z:.72}),go('prop',{y:hz+(fog?420:330),v:19,at:62,x:open?410:glory?570:440,bob:4}));
 return out}});
})();
