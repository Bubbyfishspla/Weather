// test page only: makes the TFR list fail, go stale or come back incomplete, and sets the place, look and time
(()=>{const q=new URLSearchParams(location.search),m=q.get('tfr'),f=window.fetch.bind(window);
if(q.get('loc')){const [a,b,n]=q.get('loc').split(',');localStorage.setItem('loc',JSON.stringify({lat:+a,lon:+b,name:(n||'Test place').replace(/_/g,' ')}))}
const s=JSON.parse(localStorage.getItem('set')||'{}');for(const k of ['look','vnight','vchart','vsky','tab','vfrogd','vtopo','vsea'])if(q.get(k))s[k]=q.get(k);s.motion='calm';localStorage.setItem('set',JSON.stringify(s));
if(q.get('ov')){localStorage.setItem('ov',JSON.stringify({avi:true}))}
window.fetch=async(u,o)=>{if(!/api\/tfr/.test(String(u&&u.url||u))||!m)return f(u,o);
 if(m=='fail')throw new TypeError('test: no answer');if(m=='502')return new Response('{}',{status:502});if(m=='slow')await new Promise(r=>setTimeout(r,20000));
 const j=await (await f(u,o)).json();if(m=='old')j.at-=47*6e4;if(m=='part')j.ok.shapes=false;if(m=='nolist'){j.ok.list=false;j.no=[]}if(m=='notimes')j.tfr.forEach(t=>{t.x=1;t.a.forEach(a=>{a.x=1;delete a.t;delete a.lo;delete a.hi})});return new Response(JSON.stringify(j),{status:200})};
})();
(()=>{const q=new URLSearchParams(location.search);if(!q.get('view')&&!q.get('tap')&&!q.get('chart')&&!q.get('scroll'))return;const t0=Date.now(),iv=setInterval(()=>{try{const m=q.get('hash')=='radar'?map:amap;if(!m||Date.now()-t0<5000)return;clearInterval(iv);
 if(q.get('view')){const [a,b,z]=q.get('view').split(',').map(Number);m.setView([a,b],z,{animate:false})}
 if(q.get('chart'))[...document.querySelectorAll('.leaflet-control-layers-base input')][1].click();
 if(q.get('scroll'))document.querySelector(q.get('scroll')).scrollIntoView();
 if(q.get('tap')){const [a,b]=q.get('tap').split(',').map(Number);setTimeout(()=>m.fire('click',{latlng:L.latLng(a,b)}),1200)}}catch(e){}},300)})();
