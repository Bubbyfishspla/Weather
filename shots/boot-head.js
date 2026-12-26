// scratch: walks through the pictures by itself
try{localStorage.setItem('set',JSON.stringify({look:'launch',vlaunch:'auto'}));localStorage.setItem('loc',JSON.stringify({lat:40,lon:-98,name:'Testville, Texas'}))}catch(e){}
location.hash='today';addEventListener('load',()=>setTimeout(()=>{const s=document.createElement('script');s.src='shots-arcs.js';s.onload=()=>{const dot=document.createElement('u');dot.style.cssText='position:fixed;right:0;top:50%;width:6px;height:6px;z-index:99999';document.body.append(dot);
 const H=document.documentElement,A=ARCS,V=[()=>A.sheet(),()=>A.today(A.OLD,'set'),()=>A.today(A.NEW,'set'),()=>A.today(A.OLD,'moon'),()=>A.today(A.NEW,'moon'),()=>A.today(A.OLD,'late'),()=>A.today(A.NEW,'late')];
 let i=0;const go=()=>{const k=i++%3;dot.style.background='#00f';
  // first the still pictures, each held part of the way, then the animation at its own speed for the film: as it was, then as it is now
  if(1){H.classList.add('hold');V[k%7]();setTimeout(()=>{dot.style.background=`rgb(${k%7*12},255,0)`},5000);setTimeout(go,100000)}
  else{H.classList.remove('hold');dot.style.background=k%2?'#f0f':'#ff0';A.today(k%2?A.NEW:A.OLD,'set');setTimeout(go,3000)}};go()};document.body.append(s)},12000));
