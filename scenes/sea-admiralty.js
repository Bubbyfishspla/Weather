// Admiralty: a copperplate sea chart from the age of sail, brown ink on old paper with a little watercolour. Every place, depth and view on it is made up.
// The weather is told the way an old engraver told it: faces in the sun and moon, clouds in curls, a wind head at the edge the wind really comes from, and a ship that carries sail to suit.
(()=>{
const k=SCN.kit,C=k.carto,{f}=k,{lim,ml,ease,xy}=C,{cos,sin,sqrt,abs,min,max,round,hypot,floor,ceil,exp,atan2,PI}=Math,RAD=PI/180,TAU=PI*2;
/* ---- colours ---- */
const I='#35200f',F='#6d4a2b',PAPER='#f0e5c8',LITE='#fbf3dc',RED='#8e2a1c',GOLD='#d9a441',ROSE='#d08a78',GREEN='#7fa38c',OCHRE='#d8a648',BLUE='#8fa9a6';
// pa draws lines, fi fills a shape; the last value is how strong it shows, or more of its style
const LJ='stroke-linejoin="round" stroke-linecap="round"',pa=(d,s=I,w=1,o='')=>d?`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" ${+o?`opacity="${o}"`:o} ${LJ}/>`:'',fi=(d,c,o='')=>d?`<path d="${d}" fill="${c}" ${+o?`fill-opacity="${o}"`:o}/>`:'',gr=(x,y,b,z=1,a=0)=>`<g transform="translate(${$(x,y)})${a?` rotate(${f(a)})`:''}${z!=1?` scale(${Array.isArray(z)?z.join():z.toFixed?+z.toFixed(3):z})`:''}">${b}</g>`;
const $=(x,y)=>f(x)+' '+f(y),disc=(x,y,r,c,w)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"${w?` stroke="${I}" stroke-width="${w}"`:''}/>`,fw=(d,c,o)=>fi(d,LITE)+fi(d,c,o),S=(w,o)=>`${o?`fill-opacity="${o}" `:''}stroke="${I}" stroke-width="${w}" stroke-linejoin="round"`; // an inked edge, and how strong the colour inside it shows
const ser=(x,y,t,o={})=>C.text(x,y,t,{ink:I,face:'serif',w:500,halo:PAPER,hw:4,...o}),ital=(x,y,t,o={})=>`<g font-style="italic">${ser(x,y,t,o)}</g>`;

/* ---- the engraver's figures; each is drawn round 0,0 ---- */
// A cloud of curls: puffs [x,y,r] from back to front. Lines that a later puff covers are left out, so a whole cloud is three paths. dk is how far the ruled shade reaches; cross rules it twice.
function curls(L,{h=4.5,dk=.5,cross=0,lw=1.5,wash=BLUE,wa=.16,fill=LITE,o=1}={}){let ln='',sh='',x2='',fl='';
 L.forEach(([x,y,r],i)=>{const over=L.slice(i+1).filter(q=>hypot(q[0]-x,q[1]-y)<q[2]+r),vis=(a,b)=>!over.some(q=>(a-q[0])**2+(b-q[1])**2<(q[2]-.3)**2),run=(n,fn)=>{let d='',on=0;for(let j=0;j<=n;j++){const p=fn(j/n);if(vis(...p)){d+=(on?'L':'M')+xy(p);on=1}else on=0}return d};
  fl+=`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 1 0 .01Z`;const n=max(16,round(r*.9));
  ln+=run(n,t=>{const a=ml(-232,52,t)*RAD;return[x+cos(a)*r,y+sin(a)*r]});
  if(r>9)ln+=run(16,t=>{const a=ml(-120,170,t)*RAD,q=r*ml(.74,.2,t);return[x-r*.06+cos(a)*q,y+sin(a)*q]});
  for(let v=-r*.35;v<r;v+=h){const e=sqrt(r*r-v*v),t=(v/r+.35)/1.35,a=ml(1.05-dk*.5,-1.6*dk,t**.8);if(a<.93)sh+=run(max(4,round(e/3)),u=>[x+e*ml(max(a,-.96),.97,u),y+v]);
}
  if(cross)for(let v=-r*.8;v<r*.8;v+=h*1.25){const e=sqrt(r*r-v*v);x2+=run(max(4,round(e/3)),u=>{const q=e*ml(-.1,.97,u);return[x+(q-v)*.707,y+(q+v)*.707]})}});
 return`<g opacity="${o}">${fi(fl,fill)}${wa?fi(fl,wash,wa):''}${pa(sh+x2,I,cross?1:.75)}${pa(ln,I,lw)}</g>`}
// a wide bank of cloud: puffs along a line that hangs lower where hang(x) says
function bank(seed,x0,x1,hang,r0=34){const r=k.rnd(seed),L=[];for(let j=11;j>=0;j--)for(let x=x0-r()*40;x<x1+30;x+=r0*(1.15+min(j,3)*.13)){const q=r0*(.72+r()*.5)*(1+min(j,3)*.13),y=hang(x)-j*r0*.86-q*.5;if(y>-q*.9)L.push([x+(r()-.5)*20,y+(r()-.5)*14,q])}return L}
// the face that the sun and the moon share, 40 units in radius: sleepy near sunset
const face=(sl=0)=>pa(`M-23 -14Q-14 -21 -5 -14M23 -14Q14 -21 5 -14M-3 -11Q-3 2 -7 7Q-7.5 11.5 -2.5 10.5Q0 12.5 2.5 10.5Q7.5 11.5 7 7M-13 19Q-6 16.5 0 18.3Q6 16.5 13 19M-15 17.5Q-15 20 -13 20.5M15 17.5Q15 20 13 20.5M-11 19.5Q0 ${sl?24:28} 11 19.5M-4.5 29Q0 31 4.5 29`,I,1.4)+(sl?pa('M-20 -6Q-13 -1.5 -6 -6M20 -6Q13 -1.5 6 -6M-18 -4l-1.5 2M-13 -3v2.5M-8 -4l1.5 2M18 -4l1.5 2M13 -3v2.5M8 -4l-1.5 2',I,1.4):pa('M-20.5 -6Q-13 -12.5 -5.5 -6Q-13 -2.5 -20.5 -6ZM20.5 -6Q13 -12.5 5.5 -6Q13 -2.5 20.5 -6ZM-18 -2.5Q-13 0 -8 -2.5M18 -2.5Q13 0 8 -2.5',I,1.2)+disc(-13,-6.6,2.5,I)+disc(13,-6.6,2.5,I))+pa('M-28 4Q-22 9 -17 4M-29 7.5Q-22 13 -16 7.5M-28 11Q-22 16 -17 11.5M28 4Q22 9 17 4M29 7.5Q22 13 16 7.5M28 11Q22 16 17 11.5',F,.8);
const limb=()=>{let d='';for(let i=0;i<9;i++){const y=-30+i*8,e=sqrt(1521-y*y),q=ml(5,13,sin(i/8*PI));d+=`M${f(e-q)} ${f(y+q*.3)}Q${f(e-q*.4)} ${f(y+2)} ${f(e)} ${y}`}return d}; // the ruled shade at the edge of a face
function sun(low,set){let a='',b='',w='';const n=16;for(let i=0;i<n*2;i++){const t=i*TAU/n/2-PI/2,c=cos(t),s=sin(t),A=(r,e)=>$(c*r-s*e,s*r+c*e);if(low&&s>.12)continue;if(i%2){const l=80;w+=`M${A(44,-4.5)}C${A(54,-10)} ${A(58,3)} ${A(67,-3.5)}S${A(75,1)} ${A(l,0)}C${A(74,5)} ${A(70,2)} ${A(66,4)}S${A(56,10)} ${A(44,4.5)}Z`}else{const l=i%4?88:98;a+=`M${A(43,-6)}L${A(l,0)}L${A(43,6)}Z`;b+=`M${A(43,0)}L${A(l,0)}L${A(43,6)}Z`;if(i%4==0)b+=`M${A(l+5,0)}L${A(l+13,0)}`}}
 const g=set?'#dd8b45':low?'#eeb06a':GOLD;return fi(w,g,S(1.1,.75))+fi(a,LITE,S(1.1))+pa(b,I,1)+fi(b,I)+`${disc(0,0,42,LITE,1.5)}<circle r="39" fill="${g}" fill-opacity=".55" stroke="${I}" stroke-width=".8"/>`+pa(limb(),I,.8)+face(set)}
// the moon as it stands tonight: the dark side is ruled over
function moon(ph){const lit=(1-cos(ph*TAU))/2,wax=ph<.5,e=f(40*abs(1-2*lit)),big=lit>.5,dk=`M0 -40A40 40 0 0 ${wax?0:1} 0 40A${e} 40 0 0 ${big==wax?1:0} 0 -40Z`;let d='';for(let y=-38;y<40;y+=2.6)d+=`M-41 ${f(y)}H41`;for(let i=-60;i<60;i+=5)d+=`M${i-20} 41L${i+20} -41`;
 return disc(0,0,40,LITE,1.5)+pa(limb(),F,.7)+face()+`<clipPath id="amn"><path d="${dk}"/></clipPath><g clip-path="url(#amn)">${fi(dk,'#4d3a2c',.52)}${pa(d,I,.75,.8)}</g>`+pa(dk,I,1)+disc(0,0,40,'none',1.5)}
const star=(x,y,r,n=6)=>{let d='';for(let i=0;i<n*2;i++){const a=i*PI/n-PI/2,q=i%2?r*.36:r;d+=(i?'L':'M')+$(x+cos(a)*q,y+sin(a)*q)}return d+'Z'};
// The wind: a cheek-puffing head in a ruff of cloud, blowing to the right. asleep when there is no wind.
function wind(sleep,hard){const ruff=[[-26,24,13],[-38,8,13],[-40,-10,13],[-32,-26,13],[-17,-35,12],[-1,-38,11],[-14,36,12],[2,37,10],[-27,-2,13],[-22,-18,12],[-9,-27,11],[5,-30,9],[-23,14,12],[-10,27,11]];
 const fc=`M8 -32Q22 -30 26 -20Q27 -17 25.5 -14Q31 -8 35.5 -4Q37 0 30 1Q${sleep?33:38} 3 ${sleep?32:39} 6Q${sleep?34:38} 10 31.5 11.5Q33 18 27 23Q18 31 2 28Q-14 20 -14 0Q-12 -24 8 -32Z`;
 return curls(ruff,{h:3.6,dk:.42,lw:1.3,wa:.12})+fi(fc,LITE)+fi(fc,ROSE,.16)+pa(fc.slice(0,-1),I,1.6)+fi('M20 8m-13 0a13 12 0 1 1 26 0a13 12 0 1 1 -26 0',ROSE,sleep?.12:.34)
  +pa(sleep?'M12 -10Q17 -7 22 -11M10 -16Q17 -21 23 -17M28 6H32':`M12 -11Q18 -17 23 -12Q18 -8.5 12 -11ZM9 -17Q17 -25 24 -18M32 6Q34 4 37 6Q34 9 32 6M8 6Q8 -4 18 -3.5M7 9Q9 19 20 19M11 8Q12 15 20 16`,I,1.3)+(sleep?'':disc(18.5,-12,1.7,I))+pa('M-7 4Q-12 -4 -6 -8Q0 -9 -1 -2Q-3 2 -4 6Q-6 9 -7 4M-6 14l8 6M-3 11l8 7M1 23l9 3M-9 9l7 8',I,1)+(hard?pa('M22 -24Q20 -21 23 -20',I,1):'')}
// A full-rigged ship sailing to the right; the water is at 0. sail 0 furled, 1 all, 2 reefed, 3 storm canvas; b how far they belly; small leaves the fine lines out.
function ship(sail,b,small){let r='',s='';const cv=(x,y,w,Y,v,q=b)=>{const d=`M${$(x-w,y)}L${$(x+w,y)}Q${$(x+w+q*1.9,(y+Y)/2)} ${$(x+v+q*.7,Y)}Q${$(x+q,Y-4)} ${$(x-v+q*.7,Y)}Q${$(x-w+q*1.6,(y+Y)/2)} ${$(x-w,y)}Z`;s+=fi(d,LITE,S(small?1.6:1.1));if(!small)s+=pa([2,4.2,6.6].map((e,i)=>`M${$(x-w+e,y+1)}Q${$(x-w+e+q*1.6,(y+Y)/2)} ${$(x-v+e+q*.7+1,Y-2-i*5)}`).join('')+`M${$(x-w*.2,y+1)}Q${$(x+q*1.4,(y+Y)/2)} ${$(x+q*.7,Y-7)}`,I,.55);s+=pa(`M${$(x-w-3,y)}H${f(x+w+3)}`,I,1.7)},roll=(x,y,w)=>s+=fi(`M${$(x-w,y)}H${f(x+w)}Q${$(x+w*.5,y+5)} ${$(x,y+3.5)}Q${$(x-w*.5,y+5)} ${$(x-w,y)}Z`,LITE,S(1))+pa(`M${$(x-w-3,y)}H${f(x+w+3)}`,I,1.7);
 const M=[[-37,.74],[-3,1],[31,.9]],Y=(v,z)=>-15+v*z;
 for(const[x,z]of M){const t=Y(-108,z);r+=`M${x} -14V${f(t)}`;if(!small)s+=pa(`M${x-13} -15L${x} ${f(Y(-36,z))}L${x+11} -15M${x-9} -15L${x} ${f(Y(-36,z))}M${x+7} -15L${x} ${f(Y(-36,z))}M${x-8} ${f(Y(-36,z))}L${x} ${f(Y(-68,z))}L${x+8} ${f(Y(-36,z))}`,F,.6)}
 s=pa(r,I,2.2)+(small?'':pa(`M31 ${f(Y(-104,.9))}L104 -44M31 ${f(Y(-70,.9))}L90 -38M31 ${f(Y(-36,.9))}L70 -28M-3 ${f(Y(-104,1))}L31 ${f(Y(-70,.9))}M-37 ${f(Y(-104,.74))}L-3 ${f(Y(-70,1))}`,F,.6))+s;
 const jib=(a,c)=>{s+=fi(`M${xy(a)}L${xy(c)}Q${$((a[0]+c[0])/2-6,(a[1]+c[1])/2+17)} ${$(a[0]+8,c[1]+9)}Q${$(a[0]+9,(a[1]+c[1])/2)} ${xy(a)}Z`,LITE,S(small?1.5:1))};
 if(sail==1){jib([35,-94],[96,-41]);jib([35,-70],[80,-34])}if(sail==2)jib([35,-72],[84,-36]);if(sail==3)jib([36,-52],[72,-30]);
 if(sail==1||sail==2){const d='M-38 -52L-66 -58Q-61 -40 -66 -26Q-50 -23 -38 -24Z';s+=fi(d,LITE,S(1.1))+(small?'':pa('M-43 -52Q-41 -38 -43 -25M-49 -54Q-46 -38 -49 -25M-55 -55Q-51 -40 -55 -26',I,.55))}
 for(const[x,z]of M){const y=v=>Y(v,z);if(!sail){roll(x,y(-36),17*z);roll(x,y(-68),13*z);roll(x,y(-90),9*z);continue}if(sail==3){if(x==-3)cv(x,y(-58),13,y(-38),15,b*.8);else roll(x,y(-60),13*z);roll(x,y(-36),17*z);continue}
  if(x>-37)sail==1?cv(x,y(-36),17*z,y(-6),17*z):cv(x,y(-32),17*z,y(-9),17*z,b*.8);else roll(x,y(-36),17*z);cv(x,sail==1?y(-69):y(-62),12.5*z,y(-38),16*z);if(sail==1)cv(x,y(-91),8.5*z,y(-71),11.5*z,b*.8);else roll(x,y(-84),8*z)}
 const hull='M-64 -30Q-58 -28 -52 -20Q-20 -14 20 -15Q40 -16 52 -21L68 -25Q62 -16 55 -12Q51 -3 45 4H-49Q-56 -6 -58 -14Z',flag=(x,y,q)=>gr(x,y,fi(sail?'M0 0q10 -6 18 0t13 0q-6 5 -12 4t-19 3Z':'M0 0q4 1 4 8t-1 12q-2 1 -3 -2Z',RED,S(.7)),q);
 return pa('M54 -21L106 -45',I,2.4)+s+fi(hull,I)+(small?'':fi('M-55 -17Q-20 -9.5 20 -10.5Q42 -11.5 56 -16L54 -11.5Q42 -7 20 -6Q-20 -5 -54 -12Z',OCHRE)+pa('M-46 -11.5h4M-36 -10h4M-26 -9.2h4M-16 -8.7h4M-6 -8.3h4M4 -8.3h4M14 -8.5h4M24 -9h4M34 -10h4M44 -11.8h3.5',I,3.4)+pa('M-60 -24l4 1.5M-59 -20.5l3.5 1.5',OCHRE,1.6)+pa('M-52 0Q-10 3 46 -1',F,.8))
  +flag(-3,-124,1)+pa('M-62 -29L-68 -50',I,1.4)+(small?'':flag(-68,-50,[.8,1.7]))}
// water that breaks along a hull or a serpent, from -w to w
const foam=(w,n=6,h=3)=>{let d='',a='';for(let i=0;i<n;i++){const x=-w+i*2*w/n,l=2*w/n;d+=`${i?'':`M${f(x)} 1`}q${f(l*.3)} ${-h} ${f(l*.62)} ${f(h*.2)}q${f(l*.1)} ${f(-h*.9)} ${f(l*.38)} ${f(-h*.2)}`}for(let j=1;j<4;j++)for(let i=0;i<n-j;i++)a+=`M${f(-w+(i+.5*j)*2*w/n+3)} ${f(j*h*1.5)}q${f(w/n*.5)} ${f(-h*.8)} ${f(w/n)} 0t${f(w/n*.6)} 0`;return fi(d+`V${f(h*2.2)}H${-w}Z`,PAPER)+pa(d,I,1.3)+pa(a,F,.9)};
// a sea serpent, asleep on the swell: coils that shrink toward the tail
function serpent(){let o='';[[16,19],[52,15],[82,11]].forEach(([x,r],i)=>{const w=r*.42,d=`M${x-r-w/2} 4V0A${r+w/2} ${r*1.1+w/2} 0 0 1 ${x+r+w/2} 0V4H${f(x+r-w/2)}V0A${f(r-w/2)} ${f(r*1.1-w/2)} 0 0 0 ${f(x-r+w/2)} 0V4Z`;let h='',s='';for(let a=-170;a<=-8;a+=12){const c=cos(a*RAD),e=sin(a*RAD)*1.1;h+=`M${$(x+c*(r-w/2),e*(r-w/2))}L${$(x+c*(r-w*.05),e*(r-w*.05))}`;if(a<-16)s+=`M${$(x+c*(r+w/2),e*(r+w/2))}l${$(c*4-e*2.5,e*4+c*2.5)}L${$(x+cos((a+9)*RAD)*(r+w/2),sin((a+9)*RAD)*1.1*(r+w/2))}`}o+=fi(s,RED,S(.8,.75))+fw(d,GREEN,S(1.3,.62))+pa(h,I,.7)});
 const n='M-12 4C-16 -14 -22 -18 -20 -34C-19 -46 -30 -50 -38 -47C-46 -45 -50 -40 -57 -38Q-60 -36 -57 -34L-44 -33Q-50 -29 -52 -30Q-46 -24 -36 -29C-34 -16 -28 -10 -27 4Z';
 return o+fw(n,GREEN,S(1.4,.62))+pa('M-28 0Q-24 -2 -20 0M-29 -5Q-24 -8 -19 -6M-31 -11Q-26 -14 -20 -12M-33 -17Q-27 -20 -21 -18M-35 -23Q-28 -26 -21 -24M-35 -29Q-29 -31 -21 -30M-57 -36Q-50 -38 -44 -35',I,.8)+disc(-41,-40.5,2,I)+pa('M-45 -43Q-41 -46 -37 -42',I,1.1)+fi('M-31 -48Q-26 -58 -18 -56Q-22 -52 -20 -49Q-15 -50 -12 -46Q-17 -45 -17 -40Q-14 -39 -13 -34L-20 -34Q-20 -46 -31 -48Z',RED,S(.9,.75))
  +fi('M104 3Q108 -12 116 -16Q112 -22 104 -23Q112 -28 119 -21Q124 -28 131 -26Q125 -22 123 -15Q117 -10 113 3Z',GREEN,S(1.2,.7))+gr(-20,2,foam(24,4,2.6))+gr(34,2,foam(38,6,2.6))+gr(96,2,foam(26,4,2.6))}
// the lily that marks north
const lily=(c=I)=>fi('M0 -30C6 -21 7 -13 3 -4H-3C-7 -13 -6 -21 0 -30ZM4.5 -4C5 -13 11 -19 17 -15C22 -11 19 -3 13.5 -5C17 -8 13 -12 10.5 -9C8.5 -7 8.5 -5 8.5 -4ZM-4.5 -4C-5 -13 -11 -19 -17 -15C-22 -11 -19 -3 -13.5 -5C-17 -8 -13 -12 -10.5 -9C-8.5 -7 -8.5 -5 -8.5 -4ZM-9.5 -4H9.5V0H-9.5ZM-3 0H3L5 7Q2 6 0 10Q-2 6 -5 7Z',c)+pa('M0 -25V-6',PAPER,1);
// The great wind rose: 32 points in light and dark halves, a ring of degrees and one with the names of the winds. It is cut at its middle, under the sun's arc; dir is where the wind comes from and wd the scale of its arrow, 0 for none.
const WINDS='N N.b.E N.N.E N.E.b.N N.E N.E.b.E E.N.E E.b.N E E.b.S E.S.E S.E.b.E S.E S.E.b.S S.S.E S.b.E S S.b.W S.S.W S.W.b.S S.W S.W.b.W W.S.W W.b.S W W.b.N W.N.W N.W.b.W N.W N.W.b.N N.N.W N.b.W'.split(' ');
function rose([x,y,r],dir,wd){const at=(a,q)=>$(sin(a*RAD)*q*r,-cos(a*RAD)*q*r),up=a=>cos(a*RAD)>=-.001;let o='',lab='';
 const kite=(a,len,b,da)=>[`M0 0L${at(a-da,b)}L${at(a,len)}Z`,`M0 0L${at(a+da,b)}L${at(a,len)}Z`],set=(n,step,off,len,b,da,dark,lite,ruled)=>{let l='',d='',h='';for(let i=0;i<n;i++){const a=off+i*step;if(!up(a))continue;const[p,q]=kite(a,len,b,da);if(a!=90)l+=q;if(a!=270)d+=p;if(ruled)for(let j=1;j<ruled;j++){const t=j/ruled,c=b*cos(da*RAD),e=b*sin(da*RAD)*(1-t),v=ml(c,len,t);h+=`M${at(a,v)}L${at(a-atan2(e,v)/RAD,hypot(e,v))}`}}o+=fi(l+d,LITE,S(1))+(lite?fi(l,lite[0],lite[1]):'')+fi(d,dark[0],dark[1])+pa(h,I,.7)},
 ring=(q,w)=>o+=pa(`M${at(-90,q)}A${f(q*r)} ${f(q*r)} 0 0 1 ${at(90,q)}`,I,w);
 const seg=(a,b,p,q)=>`M${at(a,p)}A${f(p*r)} ${f(p*r)} 0 0 1 ${at(b,p)}L${at(b,q)}A${f(q*r)} ${f(q*r)} 0 0 0 ${at(a,q)}Z`;let bw='',tk='';
 o+=fi(`M${at(-90,1)}A${r} ${r} 0 0 1 ${at(90,1)}Z`,LITE,.55)+fi(seg(-90,90,.865,.955),OCHRE,.36);
 for(let a=-90;a<90;a+=10)bw+=seg(a,a+5,.965,1);for(let a=-90;a<=90;a+=2)tk+=`M${at(a,.955)}L${at(a,a%10?.965:.94)}`;o+=fi(bw,I)+pa(tk,I,.7);ring(1,1.8);ring(.965,.8);ring(.955,.8);ring(.865,1.2);ring(.85,.6);
 set(16,22.5,11.25,.7,.42,5.6,[BLUE,.45],0,7);set(8,45,22.5,.76,.335,11.25,[ROSE,.7],0,9);set(4,90,45,.81,.25,22.5,[GREEN,.95],0,11);set(4,90,0,.85,.17,45,[I,.94],[GOLD,.4]);
 o+=disc(0,0,f(r*.085),LITE,1.2)+fi(star(0,0,r*.072,8),RED);
 const z=r*.045;for(let i=0;i<32;i++){const a=i*11.25;if(!up(a)||i%16==8)continue;const e=!i;lab+=C.text(...at(a,.893).split(' ').map(Number),WINDS[i].replace(/\./g,'·'),{size:f(e?z*1.5:i%4?z*.74:z*1.05),ink:I,face:'serif',w:e?700:600,turn:a})}
 // the red arrow flies with the wind, its feathers on the point the wind comes from; an end that would hang far below the rose is left out
 let ar='';if(wd){const A=(q,e)=>$(sin(dir*RAD)*q*r+cos(dir*RAD)*e*r,-cos(dir*RAD)*q*r+sin(dir*RAD)*e*r),v=cos(dir*RAD),cut=abs(v)*r>52*wd,h=cut&&v>0,t=cut&&v<0;ar=fi((h?`M${A(0,.01)}`:`M${A(0,.01)}L${A(-.735,.01)}L${A(-.72,.035)}L${A(-.86,0)}L${A(-.72,-.035)}L${A(-.735,-.01)}`)+(t?`L${A(0,-.01)}`:`L${A(.7,-.01)}L${A(.8,-.045)}L${A(.955,-.045)}L${A(.87,0)}L${A(.955,.045)}L${A(.8,.045)}L${A(.7,.01)}`)+'Z',RED,`stroke="${LITE}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"`)+(t?'':pa(`M${A(.8,.03)}L${A(.83,0)}L${A(.8,-.03)}M${A(.84,.035)}L${A(.865,0)}L${A(.84,-.035)}`,LITE,1))}
 return gr(x,y,o+lab+ar+gr(0,-r-3,lily(RED),r/200))}

/* ---- the small things on the land ---- */
const hill=(x,y,w,h,r)=>{const t=x+w*(.02+r()*.1),L=x-w/2,R=x+w/2,o=`M${$(L,y)}C${$(L+w*.2,y-h*.25)} ${$(t-w*.22,y-h)} ${$(t,y-h)}C${$(t+w*.16,y-h)} ${$(R-w*.2,y-h*.35)} ${$(R,y)}`;let s='';const n=max(4,round(w/5.5));for(let i=0;i<n;i++){const v=(i+.4)/n,a=(1-v)**3,b=3*(1-v)**2*v,c=3*(1-v)*v*v,d=v**3,X=a*t+b*(t+w*.16)+c*(R-w*.2)+d*R,Y=a*(y-h)+b*(y-h)+c*(y-h*.35)+d*y,l=(y-Y)*ml(.62,.5,v)+.6;s+=`M${$(X-.8,Y+1)}q${f(-l*.05)} ${f(l*.5)} ${f(l*.18)} ${f(l)}`}return[o,s]};
const tree=(x,y)=>[`M${$(x-4,y-3.4)}q-2.3 -3.4 1.6 -5q2.5 -3.9 5.3 0q3.7 1.8 1.4 5.2Z`,`M${$(x,y)}v-3.4M${$(x+.9,y-4.6)}l2.3 -1.6M${$(x+.7,y-6.4)}l2 -1.4M${$(x-1.7,y)}h5.7`];
// a small walled town, as seen from the sea: 110 wide, standing on 0
const town=snow=>{const w=(d,c=LITE)=>fi(d,c,S(1)),rf=snow?'#fffdf6':'#c4614a',h=(x,y,a,b,t)=>w(`M${x} ${y}V${y-b}H${x+a}V${y}Z`)+w(`M${x-1.5} ${y-b}L${x+a/2} ${y-b-t}L${x+a+1.5} ${y-b}Z`,rf)+pa(`M${x+a*.3} ${y-b*.6}v2.5M${x+a*.7} ${y-b*.6}v2.5`,I,1.3),sp=(x,y,a,b,t)=>w(`M${x} ${y}V${y-b}H${x+a}V${y}Z`)+pa(`M${x+a*.6} ${y-b+1}V${y}M${x+a*.8} ${y-b+1}V${y}`,I,.6)+w(`M${x-1.5} ${y-b}L${x+a/2} ${y-b-t}L${x+a+1.5} ${y-b}Z`,snow?rf:'#8f7a63')+pa(`M${x+a/2} ${y-b-t}v-6M${x+a/2-2.5} ${y-b-t-3.5}h5M${x+a*.5} ${y-b+3}v4`,I,1);
 let c='M-52 0V-13';for(let i=0;i<13;i++)c+=`h4v-3h4v3`;c+='V0Z';let br='';for(let i=0;i<24;i++)br+=`M${-49+i*37%98} ${-2-i*5%9}h3.5`;
 return h(-46,-10,13,13,8)+h(-30,-12,11,17,8)+sp(-17,-10,11,34,26)+h(-6,-12,20,15,9)+h(20,-10,12,19,9)+sp(32,-10,9,24,17)+h(8,-10,13,9,7)+h(-40,-8,12,9,7)+h(40,-8,11,10,7)+w(c)+pa(br,F,.7)+w('M-58 0V-19H-47V0ZM47 0V-19H58V0Z')+w('M-59.5 -19L-52.5 -29L-45.5 -19ZM45.5 -19L52.5 -29L59.5 -19Z',rf)+pa('M-54 -12v3M-51 -12v3M51 -12v3M54 -12v3',I,1.3)+fi('M-4 0V-6Q0 -10 4 -6V0Z',I)+pa('M52.5 -29v-9',I,1)+fi('M52.5 -38l9 2.5l-9 2.5Z',RED)};
const anchor=pa('M0 -13V12M-6 -9H6M-11 4Q-9 13 0 13Q9 13 11 4M-14 7L-11 3L-7 7M7 7L11 3L14 7',I,1.9)+disc(0,-16,3,'none',1.5);
// a scale of leagues with a pair of dividers standing on it
const leagues=w=>{const n=6,q=w/n;let b='',t='';for(let i=0;i<n;i++){if(i%2==0)b+=`M${f(i*q)} 0h${f(q)}v3.5h${f(-q)}Z`;else b+=`M${f(i*q)} 3.5h${f(q)}v3.5h${f(-q)}Z`;t+=ser(i*q,-4,i,{size:10})}const a=q*1.02,c=q*4.02,m=(a+c)/2,h=f(-w*.44),leg=(x,s)=>fi(`M${f(m+s*1)} ${h}L${f(x)} 0L${f(m+s*5.5)} ${f(h*1+3)}Z`,OCHRE,S(1))+fi(`M${f(ml(m+s*3.2,x,.62))} ${f(h*.38)}L${f(x)} 0L${f(ml(m+s*3.2,x,.62)+s*3.4)} ${f(h*.38)}Z`,I);
 return fi(`M0 0H${f(w)}V7H0Z`,LITE)+fi(b,I)+pa(`M0 0H${f(w)}V7H0ZM0 3.5H${f(w)}`,I,1)+t+ser(w,-4,n,{size:10})+ital(w/2,19,'Leagues',{size:12,gap:.6})+leg(a,-1)+leg(c,1)+disc(f(m),h,5.5,OCHRE,1.2)+disc(f(m),h,1.5,I)+pa(`M${f(m)} ${f(h-5.5)}v-6M${f(m-3)} ${f(h-11.5)}h6`,I,2)};
// The cartouche: a scrolled frame round lines of lettering. Each line is [text, size, style, room above it].
function cartouche([x,y,w,h],lines){const a=w/2,b=h/2,vol=(X,Y,sx,sy,q)=>gr(X,Y,fi('M-4 -2C6 -16 24 -14 24 1C24 13 8 15 7 4C7 -3 15 -4 16 1C14 -1 11 1 12 4C14 8 19 5 18.5 0C18 -8 6 -8 0 4Z',OCHRE,S(1.2,.9))+pa('M20 -7l3 -2M22 -3l3 -.5M22 4l3 1M19 8l2 2M3 -7l-1 -3M8 -10l-.5 -3',I,.7),[sx*q,sy*q]);
 const fr=(d,c=0)=>`M${$(-a+c+12,-b+c)}H${f(-14)}Q0 ${f(-b+c-9)} 14 ${f(-b+c)}H${f(a-c-12)}Q${$(a-c-11,-b+c+11)} ${$(a-c,-b+c+12)}V${f(b-c-12)}Q${$(a-c-11,b-c-11)} ${$(a-c-12,b-c)}H14Q0 ${f(b-c+8)} -14 ${f(b-c)}H${f(-a+c+12)}Q${$(-a+c+11,b-c-11)} ${$(-a+c,b-c-12)}V${f(-b+c+12)}Q${$(-a+c+11,-b+c+11)} ${$(-a+c+12,-b+c)}Z`;
 let o=fi(fr(0),I,'fill-opacity=".2" transform="translate(4 5)"')+fi(fr(0),'#e9c9a0',S(1.5))+fi(fr(0,6.5),'#f8eed3',S(1)),s='';
 for(let i=0;i<26;i++)s+=`M${f(a-5.5)} ${f(ml(-b+15,b-15,i/25))}l4 2`;for(let i=0;i<40;i++){const v=ml(-a+18,a-18,i/39);if(abs(v)>16)s+=`M${f(v)} ${f(b-5.5)}l2 4`}o+=pa(s,F,.8);
 const q=min(1,w/200);for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]])o+=vol(i*(a-10),j*(b-9),i,j,.92*q);
 // a shell on top, a hanging leaf below
 o+=gr(0,-b+1,fw('M-15 3C-19 -7 -12 -17 0 -18C12 -17 19 -7 15 3Q0 9 -15 3Z',ROSE,S(1.2,.55))+pa('M0 5V-17M-4 5Q-7 -6 -6 -16M4 5Q7 -6 6 -16M-8 4Q-14 -4 -12 -12M8 4Q14 -4 12 -12',I,.9),q)+gr(0,b,fi('M-9 0Q-6 9 0 13Q6 9 9 0Q4 4 0 1Q-4 4 -9 0Z',GREEN,S(1)),q);
 let Y=-b;for(const[t,z,st,up]of lines){Y+=up;if(!t){o+=pa(`M${f(-a*.5)} ${f(Y)}H${f(a*.5)}`,I,.8)+fi(`M0 ${f(Y-3)}L4 ${f(Y)}L0 ${f(Y+3)}L-4 ${f(Y)}Z`,RED);continue}const c={size:z,halo:0};o+=st=='i'?ital(0,Y,t,c):st=='c'?ser(0,Y,t,{...c,gap:z*.11,w:700}):st=='r'?ser(0,Y,t,{...c,ink:RED,w:600}):st=='n'?ser(0,Y,t,{...c,gap:z*.16,w:600}):ser(0,Y,t,c)}
 return gr(x,y,o)}
// the land as it shows from the sea, in one long profile of w units with its caption
function view(w,snow){const n=C.noise(41),pts=[];for(let i=0;i<=w/4;i++){const x=i*4,t=x/w,h=6+30*exp(-(((t-.27)/.1)**2))+17*exp(-(((t-.47)/.12)**2))+11*exp(-(((t-.78)/.09)**2))+5*n(x/22,3)+2.5*n(x/8,9);pts.push([x,-max(0,h*min(1,t*14,(1-t)*14))])}let s='',r=k.rnd(12);for(let i=2;i<pts.length-1;i++){const[x,y]=pts[i],d=pts[i+1][1]-pts[i-1][1];if(y<-4)for(let j=0;j<(d>0?3:1);j++){const a=x+j*1.3;s+=`M${$(a,y+1.5)}l${f(d>0?3:1.4)} ${f(-y*(d>0?.4+r()*.4:.15+r()*.15))}`}}
 const l=k.line(pts);return fi(l+`L${w} 0L0 0Z`,snow?'#fffdf6':'#e6d3a4')+pa(s,F,.8)+pa(l,I,1.6)+pa(`M-26 0H${w+26}M-14 3.5H${f(w*.34)}M${f(w*.4)} 3.5H${f(w*.72)}M${f(w*.8)} 3.5H${w+10}M${f(w*.1)} 7H${f(w*.3)}M${f(w*.5)} 7H${f(w*.66)}`,I,.9)+pa(`M${f(w*.27)} -36v-9M${f(w*.27-3)} -40h6`,I,1.6)}

/* ---- where things stand: on a phone in the units of the 804 x 1748 test phone, elsewhere from the places the page leaves open ---- */
// coast and isles [x, y, half width, half height, seed]; hills [x, y, size]; heads the places for the wind head [degrees, x, y]; hang how far down a grey sky hangs at x
function plan(L,p){const{W,H}=L,Y=p.Y,z=1/L.u,P=(x,y)=>[x,Y(y)],m=a=>a.map(q=>P(...q));
 if(!L.wide&&W*L.u<=760)return{z:1,coast:m([[900,584],[812,594],[764,590],[716,606],[674,618],[632,638],[594,650],[560,670],[574,692],[606,702],[636,704],[656,722],[654,750],[668,770],[684,790],[688,814],[684,838],[706,860],[738,880],[754,912],[752,946],[766,976],[784,1002],[792,1032],[814,1052],[900,1066]]).concat([[1000,Y(820)]]),
  low:m([[-80,1452],[40,1436],[160,1452],[300,1486],[420,1470],[560,1500],[700,1476],[880,1500]]).concat([[900,H+90],[-90,H+90]]),isles:[[738,Y(1198),42,14,3]],shoal:[[304,Y(682),50,15,'Kettle Sand',1]],
  hills:m([[606,682],[648,672],[694,660],[744,646],[784,636],[676,694],[722,688],[770,676],[786,716],[748,868],[784,884],[782,936],[790,974],[60,1520],[118,1540],[240,1560],[330,1548],[470,1544],[530,1566],[640,1556],[740,1560],[180,1610],[400,1624],[600,1640]]).map((q,i)=>[...q,i<8?1:.8]),town:[738,Y(792),.84],tn:[739,Y(822)],river:m([[806,744],[772,732],[738,740],[712,732],[690,744],[668,740]]),
  sky:[646,Y(344),.9],ship:[max(486,p.words[3][2]+55),724,Y(562),.9,.46],far:[446,Y(714),.32],rose:[402,Y(1046),262],cart:[126,Y(712),200,140],bar:[28,Y(1214),108],serp:[372,Y(1124),.8],serp2:[38,Y(946),.4],anch:P(620,738),road:P(604,770),cape:[546,Y(668),'end'],view:[404,Y(1394),250],
  heads:[[0,372,182],[35,746,284],[90,740,512],[135,746,1194],[180,396,1106],[225,50,958],[270,50,900],[318,304,182]].map(([a,x,y])=>[a,x,Y(y)]),nodes:[P(424,250),P(792,1240)],hang:x=>ml(Y(118),Y(336),ease((x-330)/200))-ease((x-700)/200)*30,puffs:[[718,Y(400),1,1],[476,Y(330),.86,0],[600,Y(262),.66,1]],bell:[486,Y(330),1],
  bolts:[[462,Y(246),Y(500)],[736,Y(306),Y(462)]],fogs:[[640,Y(520),230,74],[700,Y(720),200,130],[420,Y(850),330,80],[60,Y(930),190,90]]};
 const w=p.words,m0=w[1][0]+10,e=W-m0,tab=!L.wide,g0=tab?w[1][2]:p.open.gap[0],g1=tab?p.arc[0]-p.arc[2]-6*z:p.open.gap[2],gw=g1-g0,X=t=>g0+gw*t,q=m0-16*z,rx=tab?p.arc[0]:w[2][2]-10-202*z,ry=tab?p.arc[1]:Y(284.7),bare=m0<110,no=bare||tab,V=l=>l.map(([a,y])=>[W-m0*a,y<0||y>H?y:Y(y)]),b=z*min(1,gw/(330*z)),c=q/2+5,r=min(1,(q-20)/120);
 return{z,coast:no?[[W+30,-90],[W+90,-90],[W+90,H+90],[W+30,H+90]]:V([[.22,-90],[.3,0],[.46,76],[.66,110],[.78,150],[.6,178],[.46,214],[.4,260],[.52,300],[.72,336],[.84,372],[.74,404],[.78,440],[.66,480],[.74,540],[.56,590],[.34,630],[.3,690],[.5,740],[.62,800],[.5,H+30],[.5,H+90],[-.8,H+90],[-.8,-90]]),
  isles:no?[]:[[c,H-206,min(46,q*.32),15,3]],shoal:gw<380*z?[]:[[X(.14),Y(346),min(46,gw*.12),9*z,'Kettle Sand',-1]],
  hills:no?[]:[[.36,96],[.16,112],[.46,132],[.22,150],[.24,196],[.16,236],[.24,276],[.38,318],[.18,340],[.56,362],[.3,384],[.2,596],[.14,650],[.16,712],[.34,760],[.14,792]].map(([a,y],i)=>[W-m0*a,Y(y),min(1,m0/150)*(i%3?.9:1)]),tn:[min(W-m0*.36,W-70),Y(524)],
  sky:tab?[X(.5),Y(176),.5*z]:[X(.7),Y(156),.8*b],ship:tab?[X(.42),X(.52),Y(368),.4*z,.5]:[X(.2),X(.8),Y(342),.86*b,.36],far:tab?0:bare?[X(.1),Y(214),.3*z]:[c-8,Y(560),.36],rose:[rx,ry,146*z],cart:tab?0:bare?[(w[3][2]+w[2][2])/2,(w[3][1]+w[3][3])/2+2,min(300*z,w[2][2]-w[3][2]-60*z),78*z]:[c,Y(180),max(94,min(150,q-34)),224],
  ...!no&&{bar:[c-min(100,q-44)/2,H-44,min(100,q-44)],serp:[c-16*r,Y(414),.62*r],serp2:[c-16*r,Y(690),.62*r],anch:[W-m0*.86,Y(566)],view:[w[3][2]+60*z,Y(438),min(330*z,e-w[3][2]-120*z)],town:[min(W-m0*.42,W-68),Y(500),min(.9,m0/182)],river:V([[-.05,470],[.2,456],[.4,466],[.56,454],[.72,462]])},
  heads:tab?[[0,X(.5),Y(110)],[90,W-34*z,Y(116)],[180,X(.5),Y(330)],[270,X(.4),Y(276)]]:[[0,X(.44),Y(96)],[40,g1-40*z,Y(94)],[90,bare?g1-34*z:W-46,Y(236)],...bare?[[138,g1-34*z,Y(300)],[180,X(.5),Y(360)],[225,g0+36*z,Y(300)]]:[[138,W-50,Y(640)],[180,w[3][2]+40*z,Y(420)],[225,48,Y(560)]],[270,bare?g0+36*z:46,Y(330)],[318,g0+40*z,Y(96)]],
  nodes:tab?[]:[[X(.06),Y(80)],[W-m0*.9,H-60]],hang:x=>L.wide?Y(70)+Y(108)*ease((x-g0+60*z)/(120*z))*(1-ease((x-g1+30*z)/(110*z))):Y(118),puffs:tab?[[X(.8),Y(214),.5*z,1],[X(.1),Y(130),.4*z,0]]:[[X(.66)+78*b,Y(204),.95*b,1],[X(.22),Y(150),.8*b,0],[X(.98),Y(104),.6*b,1]],
  bell:tab?[X(.5),Y(150),.7*z]:[X(.26),Y(150),b],bolts:tab?[[X(.6),Y(116),Y(226)]]:[[X(.13),Y(158),Y(316)],[X(.97),Y(146),Y(296)]],fogs:tab?[[X(.5),Y(310),150*z,60*z]]:[[X(.4),Y(306),230*z,54*z],[rx,Y(236),190*z,40*z],[W-40,Y(480),170,150],[40,Y(590),150,130]]}}

/* ---- the land, kept until the screen changes ---- */
let kept={};
function land(L,G){const key=JSON.stringify([L.W,L.H,L.u,G.coast,G.isles,G.low]);if(kept.key==key)return kept;const n=C.noise(17),n2=C.noise(31),bend=l=>C.bend([...l,l[0]],14),polys=[G.coast,G.low].filter(Boolean).map(bend),
 sd=P=>{const near=C.near2(P,170),x=P.map(q=>q[0]),y=P.map(q=>q[1]),b=[min(...x),min(...y),max(...x),max(...y)];return(u,v)=>{const d=near(u,v);return u>b[0]&&u<b[2]&&v>b[1]&&v<b[3]&&C.inPoly(P,u,v)?d:-d}},S=polys.map(sd),is=G.isles.map(([x,y,a,b,e])=>sd(C.blob(e,x,y,a,b,{n:16,wob:.32})));
 const g=C.grid(L,(x,y)=>{const ro=C.fbm(n,x/46,y/46,4,.6)*17+n2(x/13,y/13)*3;let d=-170;for(const q of S)d=max(d,q(x,y)+ro);for(const q of is)d=max(d,q(x,y)+n2(x/12,y/12)*3);return d},{c:6,M:30}),shore=C.trace(g,0,{st:6,min:30});
 return kept={key,g,shore,line:C.strokes(shore,L),water:[4.5,10.5,18,27,38,51].map(v=>C.strokes(C.trace(g,-v,{st:9,min:60}),L))}}

// puts a figure that is drawn round 0,0 in its place: q is [x, y, scale], the box what it covers
const fig=([x,y,q],[a,b,w,h],body,o)=>k.part(x+a*q,y+b*q,w*q,h*q,body,{vb:[a,b,w,h].join(' '),...o});

/* ---- the chart ---- */
const AIRS=[1,4,8,13,19,25,32,39,47,55,64,74,1e9],SAY='a calm,light airs,a light breeze,a gentle breeze,a moderate breeze,a fresh breeze,a strong breeze,a moderate gale,a fresh gale,a strong gale,a whole gale,a storm,a hurricane'.split(',');
SCN.reg('sea-admiralty',{async build(k,s,L){
 const{W,H}=L,p=C.page(s,L),phone=!L.wide&&W*L.u<=760,G=plan(L,p),{g,shore,line,water}=land(L,G),z=G.z,out=[],w=s.w,dusk=s.p=='dawn',night=s.p=='night',set=dusk&&!s.rise,snow=w=='snow',grey=/cloudy|rain|snow|storm/.test(w),storm=w=='storm';
 // the words that lie straight on the sheet; the sun's arc itself holds none
 const WB=phone?[...p.words,[20,p.Y(1340),226,p.Y(1394)]]:L.wide?[p.words[1],[p.words[2][0],p.Y(310),p.words[2][2],p.words[2][3]],p.words[3]]:p.words.slice(1,4),R=C.room(phone?WB:[...WB,p.words[0],p.words[4]]),add=(...e)=>out.push(...e),take=R.take,claim=(q,[a,b,w,h])=>q&&take(q[0]+(a+w/2)*q[2],q[1]+(b+h/2)*q[2],w*q[2],h*q[2]),
 inW=(x,y,m=6)=>WB.some(b=>x>b[0]-m&&x<b[2]+m&&y>b[1]-m&&y<b[3]+m);
 const calm=s.wind<1.5,to=(s.dir+180)*RAD,ax=sin(to),ay=-cos(to),blow=lim(s.wind/38),lee=s.left?-1:1,
 near=(a,b)=>abs(((a-b)%360+540)%360-180),hd=G.heads.reduce((a,b)=>near(b[0],s.dir)<near(a[0],s.dir)?b:a),serp=G.serp&&hypot(G.serp[0]-hd[1],G.serp[1]-hd[2])<150*z?G.serp2:G.serp;

 /* the sheet: old paper, painted */
 const warm=dusk?s.rise?'#f6d5b4':'#f0c092':null,base=warm?k.mix(PAPER,warm,.45):night?'#e6cb9b':PAPER,
 cv=C.paint(L,c=>{c.fillStyle=PAPER;c.fillRect(0,0,W,H);const n=C.noise(5),u=5,a=k.canvas(W/u,H/u),q=a.getContext('2d'),im=q.createImageData(a.width,a.height),d=im.data,qt=C.softly(WB,.45,40),st=[[W*.86,H*.3,70],[W*.12,H*.6,54],[W*.6,H*.93,90]];c.fillStyle=snow?'#fcf8ee':'#f4e6c0';c.fill(new Path2D(C.fill(shore)));
  // Unevenness, darker edges and the tide marks of old stains, and the watercolour laid along the coasts by hand: sea green on the water, rose, ochre and green on the land. It strays a little over the line, as it did.
  for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){const x=(i+.5)*u,y=(j+.5)*u,o=(j*a.width+i)*4,v=C.fbm(n,x/210,y/210,4),h=min(x,W-x,H-y)+44*n(x/90,y/90)+14*n(y/22,x/22);let t=.03+.13*v+.44*exp(-max(0,h)/46);for(const[X,Y,r]of st){const e=hypot(x-X,y-Y)+20*n(x/50,y/50);t+=.05*ease((r-e)/14)+.1*exp(-(((e-r)/5)**2))}const q=qt(x,y),e=g.at(x,y),big=G.isles.every(l=>hypot(x-l[0],y-l[1])>l[2]*1.6),m=abs(e)*(1+.35*n(x/40,y/40)),A=lim(t*q,0,.6),B=(e<0?.42*exp(-m/30):(.46*exp(-m/(big?20:9))+.06)*(snow?.6:1))*q,D=e<0?[112,158,146]:!big?[214,160,66]:phone&&y>p.Y(1200)?[127,163,130]:[214,130,104],w=A+B-A*B;[150,98,42].forEach((v,i)=>d[o+i]=(v*A+D[i]*B*(1-A))/w);d[o+3]=255*w}
  q.putImageData(im,0,0);c.drawImage(a,0,0,W,H);
  const r=k.rnd(9);c.lineWidth=.8;for(let i=0;i<240;i++){const x=r()*W,y=r()*H,t=r()*TAU,l=6+r()*16;c.strokeStyle=i%3?'#6e461e1a':'#fffae859';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(t)*l,y+sin(t)*l,x+cos(t+.7)*l*1.7,y+sin(t+.7)*l*1.7);c.stroke()}
  // the folds: a soft dark line with a light one beside it
  for(const[x,y,a,b]of[...(L.wide?[.25,.5,.75]:[.5]).map(t=>[W*t,0,0,H]),...(L.wide?[.5]:[.25,.5,.75]).map(t=>[0,H*t,W,0])])for(const[o,e,v]of[[0,5,'#784e220d'],[0,1.2,'#6e461e38'],[1.6,1.2,'#fffcf08c']]){c.strokeStyle=v;c.lineWidth=e;c.beginPath();c.moveTo(x+(a?0:o),y+(a?o:0));c.lineTo(x+a+(a?0:o),y+b+(a?o:0));c.stroke()}
 }),pic=cv.firstElementChild,cs=k.canvas(pic.width,150*pic.height/H);cs.getContext('2d').drawImage(pic,0,0);add(cv,k.top(k.image(cs,0,0,W,cs.height*H/pic.height),1));

 /* the engraved lines */
 const sm={size:12.5,halo:base,hw:3};let ln='',nm='';const[rx,ry,rr]=G.rose,far=hypot(W,H),
 rays=(x,y,n,r0)=>{let d='';for(let i=0;i<n;i++){const a=i*TAU/n;d+=`M${$(x+sin(a)*r0,y-cos(a)*r0)}L${$(x+sin(a)*far,y-cos(a)*far)}`}return d};
 ln+=`<g clip-path="url(#as)">${pa(rays(rx,ry,32,rr+2),F,.8,.46)+G.nodes.map(([x,y])=>pa(rays(x,y,16,0),F,.7,.28)).join('')}</g>`;
 take(G.tn[0],G.tn[1]-5,110,20);take(rx,ry-rr*.5,rr*2+14*z,rr+50*z);if(G.road)take(G.road[0],G.road[1]-4,86,16);if(G.cart)take(G.cart[0],G.cart[1],G.cart[2]+34*z,G.cart[3]+38*z);if(G.bar)take(G.bar[0]+G.bar[2]/2,G.bar[1]-14,G.bar[2]+24,76);if(G.view)take(G.view[0]+G.view[2]/2-(phone?80:0),G.view[1]-16,G.view[2]+(phone?220:60),70);
 const[a0,a2,shy,shk,rest]=G.ship,a1=abs(hd[2]-shy)<120*z&&hd[1]>a0?max(a0+8,min(a2,hd[1]-104*z)):a2,SB=[-62,-62,200,76],TB=lee>0?[-75,-130,189,150]:[-114,-130,189,150];take((a0+a1)/2,shy-40*shk,a1-a0+150*shk,130*shk);claim(G.bell,[-45,-48,90,96]);claim(G.serp,SB);claim(G.serp2,SB);claim(G.town,[-62,-66,124,80]);claim(G.sky,[-95,-95,190,190]);claim(G.far,TB);
 ln+=pa(line,I,2.3)+water.map((d,i)=>pa(d,I,[1.1,.95,.85,.75,.65,.55][i],[.85,.72,.6,.48,.36,.25][i])).join('');
 // the river, the hills from far to near, trees between them, and the town
 const rd=k.rnd(23);if(G.river){const l=C.bend(G.river,8),a=l.map((q,i)=>[q[0],q[1]+sin(i*.9)*1.5]);ln+=pa(k.curve(a),I,4.6)+pa(k.curve(a),'#cfd8c4',2.6)}
 let tf='',tl='';for(const[x,y,q]of[...G.hills].sort((a,b)=>a[1]-b[1])){const[a,b]=hill(x,y,ml(42,58,rd())*q,ml(24,38,rd())*q,rd);ln+=fi(a,snow?'#fffdf6':'#f0dcab')+pa(a,I,1.4)+pa(b,I,snow?.55:.8);take(x,y-14*q,50*q,34*q)}
 {let c=0;for(let i=0;i<900&&c<(phone?54:40);i++){const x=rd()*W,y=rd()*min(H,phone?p.Y(1080):H);if(g.at(x,y)<9||!R.ok(x,y-4,10,12)||inW(x,y))continue;take(x,y-4,9,11);const[a,b]=tree(x,y);tf+=a;tl+=b;c++}for(const[x,y]of G.isles)for(const[i,j]of[[-16,2],[-6,6],[8,3],[18,5],[2,0]]){const[a,b]=tree(x+i,y+j);tf+=a;tl+=b}}ln+=fi(tf,snow?'#f4f3e4':'#a9bb8c',S(.9))+pa(tl,I,.8);
 if(G.town)ln+=gr(G.town[0],G.town[1],town(snow),G.town[2]);
 // sandbanks, stippled and closer toward the edge
 for(const[x,y,a,b,t,v]of G.shoal){let d='',e='';const l=C.blob(7,x,y,a,b,{n:16,wob:.26}),rd=k.rnd(5);for(let i=0;i<900;i++){const u=rd()*TAU,q=sqrt(rd()),X=x+cos(u)*q*a*1.25,Y=y+sin(u)*q*b*1.35;if(!C.inPoly(l,X,Y))continue;const h=C.near([...l,l[0]],X,Y);if(rd()<exp(-h/6)+.1)h<4?e+=`M${$(X,Y)}h.1`:d+=`M${$(X,Y)}h.1`}ln+=fi(k.curve(l,true),OCHRE,.24)+pa(e,I,1.9)+pa(d,I,1.3);take(x,y,a*2.1,b*2.2);if(t){const Q=y+(v>0?b+13*z:-b-7*z);nm+=ital(x,Q,t,{...sm,size:f(12.5*z)});take(x,Q-4*z,80*z,16*z)}}
 // names
 if(phone){nm+=ital(G.cape[0],G.cape[1],'C. Farthing',{size:15,a:'end',halo:base});take(G.cape[0]-40,G.cape[1]-5,84,20);nm+=ital(666,p.Y(1202),'Tern I.',sm);take(666,p.Y(1198),56,16)}
 if(G.town){nm+=ser(...G.tn,'CORVANEY',{size:f(min(15,G.town[2]*17)),gap:G.town[2]*1.6,w:700,halo:'#f3dcc0',hw:4})}
 if(G.isles[0]&&!phone)nm+=ital(G.isles[0][0],G.isles[0][1]+34,'Tern I.',sm);
 if(G.anch){ln+=gr(...G.anch,anchor);take(...G.anch,34,40)}if(G.road){nm+=ital(...G.road,'Corvaney Road',sm)}
 // the soundings, in rows as a ship took them, in fathoms
 {const n=C.noise(3),X=[],Z=[],zz=13*max(1,z*.95);let t='';const row=70*z,st=37*z;for(let j=-6;j<H/row+4;j++)for(let i=0;i<W/st+2;i++){const x=i*st+(j%2)*12+n(i*.7,j)*7,y=j*row+x*.16+22*n(x/210,j*.6+4)+n(i,j*3)*3;if(x<24||x>W-24||y<14||y>H||g.at(x,y)>-15||!R.ok(x,y,24*z,18*z)||inW(x,y,10))continue;const v=String(round(lim(2.5-g.at(x,y)*.1+n(x/60,y/60)*2+ease(-g.at(x,y)/150)*(8+14*n(x/330+3,y/330)+7*n(x/90,y/90)),2,48)));take(x,y,20*z,14*z);for(let c=0;c<v.length;c++){X.push(f(x+(c-v.length/2)*zz*.5));Z.push(f(y+4));t+=v[c]}}
  nm+=`<text x="${X.join(' ')}" y="${Z.join(' ')}" font-family="${C.FACE.serif}" font-size="${f(zz)}" fill="${I}" opacity=".86">${t}</text>`}
 // the view of the land from the sea
 if(G.view){const[x,y,v]=G.view;ln+=gr(x,y,view(v,snow));nm+=phone?ital(x-16,y-6,'C. Farthing, N.E. 3 Leagues',{size:12.5,a:'end',halo:0}):ital(x+v*.66,y-33*z,'C. Farthing, bearing N.E. 3 Leagues',{size:f(12.5*z),halo:0})}
 add(k.top(k.full(L,`<g mask="url(#aq)">${ln}${rose(G.rose,s.dir,calm?0:z)}${nm}</g>`,C.quiet('aq',WB,L,.24)+`<clipPath id="as"><path clip-rule="evenodd" d="M-9 -9H${W+9}V${H+9}H-9Z${C.fill(shore)}"/></clipPath>`),1));

 /* the sky, in its own little scene */
 const free=(x,y,m=10)=>x>16&&x<W-16&&!inW(x,y,m)&&!(G.cart&&abs(x-G.cart[0])<G.cart[2]/2+15&&abs(y-G.cart[1])<G.cart[3]/2+16),amt=storm?max(.75,s.amt):s.amt,rn=k.rnd(41),box=[[14,0],[W-14,H]];
 const low=out.length;if(!grey){const fog=w=='fog',q=night?gr(0,0,moon(s.moon),1.36):sun(dusk,set),[sx,sy,sk]=G.sky;let st='',sl='',o='';if(dusk&&!fog){let d='';for(let j=0;j<6;j++)for(let x=-92+j*13;x<88-j*13;x+=22)d+=`M${x+(j&1)*8} ${10+j*6.5}q5 -3.5 9 0t8 0`;o=`<clipPath id="ah"><path d="M-116 -116H116V9H-116Z"/></clipPath><g clip-path="url(#ah)">${q}</g>`+pa('M-108 9H108',I,1.4)+pa(d,I,1.1)}else o=fog?`<g opacity=".34">${q}</g>`:q;
  if(night&&!fog){const Q=[[-104,-62],[-72,-92],[-30,-88],[62,-84],[98,-46],[102,20],[72,62],[-66,66],[-108,30]];Q.forEach(([x,y],i)=>st+=star(x,y,i%3?5:8));sl=pa('M-104 -62L-72 -92L-30 -88M62 -84L98 -46L102 20L72 62',F,.9,'stroke-dasharray="1.5 4"');for(let i=0;i<60;i++){const x=rn()*W,y=rn()*H*.45;if(free(x,y,20)&&g.at(x,y)<0&&R.ok(x,y,16,16)){take(x,y,60,60);o+=fi(star((x-sx)/sk,(y-sy)/sk,3+rn()*3,5),GOLD,S(.9))}}}
  const e=fig(G.sky,[-116,-116,232,232],sl+fi(st,GOLD,S(1))+o);e.firstElementChild.style.overflow='visible';add(k.top(e,night))}

 /* the sea: rows of engraved crests that lie across the wind, closer and steeper as it rises */
 take(hd[1],hd[2],84*z,80*z);if(!calm){const sp=ml(70,42,blow),ln=ml(11,21,blow),hg=ml(3.5,10,blow),D=['',''],A=[[],[]],rr0=hypot(W,H)/2,rm=k.rnd(61);for(let j=-ceil(rr0/sp);j<rr0/sp;j++)for(let i=-ceil(rr0/sp);i<rr0/sp;i++){const u=(i+(j&1)/2)*sp*1.25+(rm()-.5)*16,v=j*sp*.8+(rm()-.5)*12,x=W/2-ay*u+ax*v,y=H/2+ax*u+ay*v;if(!free(x,y,ln+6)||g.at(x,y)>-ln-20||y<8||y>H||!R.ok(x,y,ln*1.5,ln*1.2))continue;
   const P=(a,b)=>$(x-ay*a+ax*b,y+ax*a+ay*b),n=(i+j)&1;A[n].push([x,y]);D[n]+=`M${P(-ln,-hg*.4)}Q${P(-ln*.3,hg)} ${P(0,hg*.5)}Q${P(ln*.4,hg*1.3)} ${P(ln,-hg*.4)}M${P(-ln*.6,-hg*.9)}Q${P(0,hg*.3)} ${P(ln*.6,-hg*.9)}`+(blow>.35?`M${P(-ln*.3,-hg*1.5)}Q${P(0,-hg*.5)} ${P(ln*.3,-hg*1.5)}`:'')}
  const t=ml(12,7,blow);D.forEach((d,i)=>A[i].length&&add(C.drift(C.boxed(A[i],40,pa(d,'#4f6a63',f(ml(1.1,1.7,blow)),f(ml(6.2,9,blow))/10)),ax*ml(10,24,blow),ay*ml(10,24,blow),t,i*t/2)))}

 // the breath of the wind head, under the sun or moon and into the sails
 if(!calm){const[,x,y]=hd,n=s.wind>24?7:5,D=['',''],A=[[],[]],len=ml(70,250,blow)*z,line=(u,v,a,l,i)=>{const c=cos(a),e=sin(a),n=[];for(let j=0;j<=14;j++){const m=l*j/14,h=sin(j*.55+i)*3.5*z*(j/14);n.push([u+c*m-e*h,v+e*m+c*h])}let run=[];const cut=()=>{if(run.length>2){D[i&1]+=k.curve(run);A[i&1].push(...run)}run=[]};n.forEach(p=>free(...p,8)?run.push(p):cut());cut()},a=atan2(ay,ax);
   for(let i=0;i<n;i++){const v=i-(n-1)/2;line(x+ax*42*z-ay*v*4*z,y+ay*42*z+ax*v*4*z,a+v*.1,len*(1-abs(v)*.1),i);line(x+ax*(46*z+len*.7)-ay*v*17*z,y+ay*(46*z+len*.7)+ax*v*17*z,a+v*.07,len*.6,i+1)}
   if(s.wind>=25)for(let i=0;i<60;i++){const u=rn()*W,v=rn()*H*.7;if(free(u,v,30)&&R.ok(u,v,30,30))line(u,v,a,ml(60,130,rn())*z,i)}
   D.forEach((d,i)=>A[i].length&&out.splice(low,0,C.drift(C.boxed(A[i],50*z,pa(d,LITE,f(3.6*z),.7)+pa(d,I,f(ml(1.1,1.7,blow)*z),.75)),ax*ml(16,60,blow)*z,ay*ml(16,60,blow)*z,ml(7,3.2,blow),i*ml(3.5,1.6,blow))))}

 /* the ship, a smaller one far away, and the serpent, which stays below in a storm */
 const heel=blow*9*(storm?1.3:1),sail=calm?0:storm||s.wind>=39?3:s.wind>=25?2:1,b=ml(2.5,10,blow),steep=storm||s.wind>=32,sw=190*shk,ship0=k.part(0,0,sw,170*shk,null),hull=k.part(0,0,sw,170*shk,`<g transform="scale(${lee} 1)"><g transform="rotate(${f(heel*.5)})">${ship(sail,b)}</g>${gr(0,1,foam(74,8,ml(1.5,6,blow)))}</g>`,{vb:'-95 -140 190 170'}),
  seas=(l,q)=>C.creep(C.boxed(l,70*shk,l.map(([x,y,v])=>gr(x,y,fw('M-33 1C-23 -2 -15 -13 -9 -25C-3 -34 10 -32 14 -23C8 -26 3 -23 5 -16C8 -5 20 0 34 1Z',BLUE,S(1.5,.45))+pa('M-21 -1C-14 -8 -9 -17 -5 -26M-12 -1C-7 -8 -4 -15 -1 -24M-3 -1C0 -6 0 -11 1 -17M7 -1Q3 -6 3 -11M17 0Q11 -3 8 -7M-2 -30l-3 -5M5 -31l1 -6',I,.9),[v*lee*shk*1.2,v*shk*1.2])).join('')),lee*q*shk,0,7,q),mid=ml(a0,a1,lee>0?rest:1-rest);
 if(steep)add(seas([[mid-104*shk,shy-2,.95],[mid+100*shk,shy-1,1.05],[mid-150*shk,shy+6,.7],[mid+150*shk,shy+8,.75]].filter(q=>q[0]>(phone?505:30)&&q[0]<W-30&&!inW(q[0],q[1]-8,28*shk)&&g.at(q[0],q[1])<-8&&hypot(q[0]-hd[1],q[1]-hd[2])>76*z),7));
 k.put(ship0,k.anim(hull,'sway',{t:ml(5.5,3,blow),a:ml(.7,3,blow),o:'50% 82%'}));add(...C.follow(ship0,sw,170*shk,[[lee>0?a0:a1,shy-55*shk],[lee>0?a1:a0,shy-55*shk]],{t:calm?1500:ml(230,150,blow),rest,flat:true}));
 if(G.far)add(C.creep(fig(G.far,TB,`<g transform="scale(${lee} 1)">${ship(sail,b*.7,1)}${gr(0,1,foam(66,6,3))}</g>`),lee*10*z,0,40));
 if(serp&&!storm)add(C.drift(fig(serp,SB,serpent()),0,-7*serp[2],26,6));

 /* clouds in curls: a few by the sun, or a bank along the top of the sheet that everything falls from */
 const wash=night?'#5d5a63':dusk?'#c79a86':BLUE;
 if(w=='partly')G.puffs.slice(0,s.cloud>34?3:2).forEach(([x,y,q,v],i)=>{const m=v?1:-1,l=[[-34,6,22],[30,4,24],[0,-12,32],[-13,14,18],[15,16,20],[-46,20,14],[48,19,15]].map(c=>[x+c[0]*m*q,y+c[1]*q,c[2]*q]);add(C.creep(C.boxed(l,40*q,curls(l,{h:max(3.4,4.2*q),dk:.55,lw:f(1.5*max(q,.8)),wash,wa:.26})),ax*13*z,ay*6*z,34+i*7,i*9))});
 if(grey){const[c,a,dk]=storm?['#2f2b33',.62,1.05]:w=='rain'?['#5f6b6e',.44,.9]:snow?['#8d979d',.34,.6]:['#6f7a78',.34,.75],q=(L.wide?30:38)*z;add(k.top(C.creep(k.full(L,curls(bank(8,-30,W+30,G.hang,q),{h:f(3.9*z),dk,cross:storm,lw:f(1.6*z),wash:dusk?k.mix(c,'#c9785a',.3):night?k.mix(c,'#2a1a12',.5):c,wa:night?a+.12:a})),ax*8,0,30),1))}

 /* what falls from them */
 const slant=lee*-ml(8,30,blow),fall=(len,o,t)=>{const e=sin(slant*RAD),c=cos(slant*RAD),gap=ml(21,13,amt)*z;for(const i of[0,1])add(C.drift(C.boxed(box,0,pa(C.hatch([i*gap,0,W+i*gap,H],(x,y)=>free(x,y,14)&&y>G.hang(x)-24*z&&y<(phone?p.Y(1240):H),{a:slant,gap:gap*2,len:len*z,rest:len*.5*z}),'#40535a',f(1.3*z),o)),-e*24*z,c*24*z,t,i*t/2))};
 if(w=='rain')fall(ml(34,52,amt),.62,ml(5,3.4,amt));if(storm)fall(58,.66,2.8);
 if(snow){const D=['','',''],st=ml(70,50,amt)*z;for(let j=0;j<H/st;j++)for(let i=0;i<W/st+1;i++){const x=(i+(j&1)/2)*st+(rn()-.5)*st*.5,y=j*st*.86+(rn()-.5)*st*.5,q=ml(5,11,rn()**1.5)*z,a0=rn();if(!free(x,y,14)||y<G.hang(x)-10*z)continue;let d='';for(let a=0;a<6;a++){const u=a*60*RAD+a0,c=cos(u),e=sin(u),A=(m,n)=>$(x+(c*m-e*n)*q,y+(e*m+c*n)*q);d+=`M${$(x,y)}L${A(1,0)}M${A(.85,.28)}L${A(.55,0)}L${A(.85,-.28)}`}D[(i+j*2)%3]+=d}
  D.forEach((d,i)=>add(C.drift(C.boxed(box,0,pa(d,'#fffdf6',f(3.2*z))+pa(d,'#3d4c57',f(1.2*z))),lee*ml(8,40,blow)*z,24*z,11,i*3.7)))}
 // thunderbolts, forked and barbed, and one soft glow now and then
 if(storm){let o='';G.bolts.forEach(([x,y0,y1],n)=>{const h=y1-y0,m=n?1:-1,Z=[[0,0],[-.1,.3],[.05,.27],[-.07,.6],[.09,.55],[-.01,1]].map(([a,b])=>[x+a*h*m*1.3,y0+b*h]),e=(i,a,b)=>[Z[i][0]+a,Z[i][1]+b],W6=[6,5.5,5,4,3.5,0],d=k.poly([...Z.map((q,i)=>e(i,-W6[i]*z,0)),...Z.map((q,i)=>e(i,W6[i]*z,(i&1?3:-3)*z)).reverse()]),B=k.poly([[0,0],[.17,.13],[.12,.14],[.21,.3],[.06,.13],[.1,.11]].map(([a,b])=>e(3,-m*h*a,h*b)));o+=fi(B+d,'#ffe9a0',S(f(1.5*z)));const[u,v]=Z[5];o+=pa([-60,-25,25,60].map(a=>`M${$(u+sin(a*RAD)*7*z,v+4*z-cos(a*RAD)*3*z)}l${$(sin(a*RAD)*12*z,-cos(a*RAD)*8*z)}`).join(''),I,f(1.2*z))});add(k.full(L,o));
  const[x,y0,y1]=G.bolts[0],q=250*z,e=k.part(x-q,(y0+y1)/2-q,q*2,q*2,null,{cls:'sflash',css:'background:radial-gradient(closest-side,#fff6cebf,#ffe8a040 46%,transparent)'});e.style.setProperty('--t','13s');e.style.setProperty('--dl',k.at(13));e.style.setProperty('--o','.4');add(e)}

 /* the wind head at its edge */
 {const t=s.dir-270;add(fig([hd[1],hd[2],.88*z],[-68,-68,136,136],`<g transform="rotate(${f(t)}) scale(1 ${cos(t*RAD)<-.01?-1:1})">${gr(4,0,wind(calm,s.wind>24))}</g>`,{css:`background:radial-gradient(closest-side,${base} 50%,transparent)`}))}

 /* fog: banks of fine ruling that swallow coast and ship, and a bell */
 if(w=='fog'){const pc=night?'224,196,150':'240,229,200';G.fogs.forEach(([x,y,a,b],i)=>{let d='';for(let v=-b;v<b;v+=5.5*z){const e=a*sqrt(1-(v/b)**2)*(.75+rn()*.25);for(let u=-e;u<e;){const l=(26+rn()*90)*z,n=min(e,u+l);let ok=1;for(let m=u;m<=n;m+=14*z)if(!free(x+m,y+v,8))ok=0;if(ok)d+=`M${$(x+u,y+v)}H${f(x+n)}`;u=n+(4+rn()*12)*z}}
  add(C.creep(k.part(x-a,y-b,a*2,b*2,pa(d,'#5b4a38',f(1.1*z),.72),{vb:`${f(x-a)} ${f(y-b)} ${f(a*2)} ${f(b*2)}`,css:`background:radial-gradient(closest-side,rgba(${pc},.95),rgba(${pc},.82) 55%,transparent)`}),(i&1?-14:14)*z,0,30,i*8))});
  const e=fig(G.bell,[-40,-46,80,92],pa('M-26 -36H26M0 -36V-26',I,2.5)+fi('M0 -26C15 -26 13 -4 22 10H-22C-13 -4 -15 -26 0 -26Z',OCHRE,S(1.6))+pa('M-15 -6H15M-18.5 3H18.5M6 -20Q9 -6 14 7M9 -14Q12 -2 17 8',I,.9)+disc(0,15,4.5,I));
  for(const i of[0,1])add(C.spread(fig(G.bell,[-76,-76,152,152],pa('M-30 -30A42 42 0 0 0 -30 30M30 -30A42 42 0 0 1 30 30M-46 -40A60 60 0 0 0 -46 40M46 -40A60 60 0 0 1 46 40',F,1.5)),6,i*3));add(k.anim(e,'sway',{t:2.4,a:7,o:'50% 11%'}))}

 /* the frame of the sheet, the cartouche and the scale, over the weather */
 let fr='',ed='';const st=L.wide?50:58;for(let y=-st*.6,i=0;y<H+st;y+=st,i++)for(const[a,q]of[[0,1],[W,-1]])ed+=i%2?`M${f(a+q*3)} ${f(y)}h${q*3}v${st}h${-q*3}Z`:`M${f(a+q*6)} ${f(y)}h${q*3}v${st}h${-q*3}Z`;
 fr+=fi(`M0 0H12V${H}H0ZM${W} 0H${f(W-12)}V${H}H${W}Z`,'#ecdcb4')+fi(ed,I)+pa(`M3 0V${H}M6 0V${H}M9 0V${H}M${f(W-3)} 0V${H}M${f(W-6)} 0V${H}M${f(W-9)} 0V${H}`,I,.8)+pa(`M12 0V${H}M${f(W-12)} 0V${H}`,I,1.7);
 const wd=WINDS[round(((s.dir%360)+360)%360/11.25)%32],pt=wd.length<2?{N:'North',E:'East',S:'South',W:'West'}[wd]:wd+'.',air=SAY[AIRS.findIndex(q=>s.wind<q)],cel=(window.SCSET||{}).temp=='C',gl=(s.pres*.02953).toFixed(2).replace('.','·'),th=round(cel?(s.temp-32)*5/9:s.temp)+'°';
 if(G.cart){const[x,y,a,b]=G.cart,tall=b>a,strip=a>b*2.5,wn=calm?'A calm':`Wind ${pt}, ${air}`;fr+=cartouche(G.cart,strip?[['SOUND of MERROWYN',f(12.5*z),'c',21*z],[wn,f(12.5*z),'r',16*z],[`Glass ${gl} in.  Therm. ${th}`,f(12*z),'',15*z],['NOT FOR NAVIGATION',f(8*z),'n',13*z]]:tall?[['A New Chart',14,'i',30],['of the',11,'i',14],['SOUND of',13,'c',18],['MERROWYN',f(min(15,a*.11)),'c',18],['Soundings & Tides',11,'i',16],['',0,'',11],[calm?'A calm':'Wind '+pt,14,'r',20],[calm?'':air.replace('a ',''),12,'r',15],['Glass '+gl,13,'',19],['Therm. '+th,13,'',16],['NOT FOR',8.5,'n',19],['NAVIGATION',8.5,'n',11]].filter(q=>q[1]||q[3]==11):[['A New Chart of the',14,'i',29],['SOUND of MERROWYN',13.2,'c',19],['with the Soundings & the Tides',11.5,'i',15],['',0,'',9],[wn.length>27?wn.replace(', a ',', '):wn,wn.length>27?12:13.5,'r',17],[`Glass ${gl} in.   Therm. ${th}`,13,'',17],['NOT FOR NAVIGATION',8.5,'n',14]])}
 if(G.bar)fr+=gr(G.bar[0],G.bar[1],leagues(G.bar[2]));
 add(k.top(k.full(L,fr),1));

 /* the light on the sheet: rosy at both ends of the day, and a candle by night */
 const veil=css=>k.top(k.el('scl','background:'+css),1),rosy=v=>`linear-gradient(${s.rise?'to left':'to right'},rgba(${s.rise?'240,140,110':'222,100,50'},${.3*v}),rgba(${s.rise?'250,190,150':'240,160,90'},${.18*v}) 55%,rgba(250,190,120,${.06*v}))`;
 if(dusk)out.splice(2,0,veil(rosy(1))),add(veil(rosy(.3)));
 // by night a candle stands by the sheet: brown shadow toward the edges, most of it under the ink, and a pool of light that breathes a little
 if(night){const v=(a,b,c)=>veil(`radial-gradient(125% 90% at 44% 34%,${a},${b} 50%,${c} 100%)`);out.splice(2,0,v('#ffbe5a33','#b06a2842','#50280c85'));add(v('#78461408','#5a300e1f','#2c16065c'));if(!storm)add(k.top(k.anim(k.el('scl','background:radial-gradient(80% 50% at 44% 32%,#ffce6e1c,transparent)'),'pulse',{t:4.5}),1));if(phone)add(C.lift(L,[p.words[7]],'#f3dcaa',.2,24))}
 return out}});
})();
