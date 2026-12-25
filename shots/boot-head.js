// scratch: walks through three pictures of map squares by itself
try{localStorage.setItem('set',JSON.stringify({look:'launch',vlaunch:'night',motion:'calm'}));localStorage.setItem('loc',JSON.stringify({lat:40,lon:-98,name:'Testville, Texas'}))}catch(e){}
location.hash='drone';addEventListener('load',()=>setTimeout(()=>{const s=document.createElement('script');s.src='shots-lines.js';s.onload=()=>{const dot=document.createElement('u');dot.style.cssText='position:fixed;right:0;top:50%;width:6px;height:6px;z-index:99999';document.body.append(dot);
 let i=0;const go=()=>{const k=i%3;dot.style.background='#00f';LINES.off();if(k==0)LINES.grid();else LINES.real(k-1);setTimeout(()=>{dot.style.background=`rgb(${k*12},255,0)`},8000);i++};go();setInterval(go,40000)};document.body.append(s)},12000));
