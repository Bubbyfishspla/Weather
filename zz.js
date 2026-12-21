// ?s=w,h,look,v,tab[,scroll];... & loc=lat,lon,name & d=demo set & click=sel|sel & wait=ms
const q=new URLSearchParams(location.search),log=t=>document.getElementById('log').textContent+=t+'\n',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const iso=n=>{const t=new Date(Date.now()+n*864e5);return new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
(async()=>{
 const demo=q.get('d')||'1',L=(q.get('loc')||'34.05,-118.24,Los Angeles, California').split(','),loc={lat:+L[0],lon:+L[1],name:L.slice(2).join(',')};
 const D=[0,1,2,3,4,5,6];
 localStorage.clear();localStorage.setItem('zz',q.get('z')||'mild');if(q.get('zh'))localStorage.setItem('zzh',q.get('zh'));localStorage.setItem('loc',JSON.stringify(loc));
 if(demo=='1'){localStorage.setItem('act',JSON.stringify({sp:[{id:'tennis',d:D,t:'any'},{id:'run',d:[1,3,5],t:'am'},{id:'soccer',d:[0,2,4,6],t:'eve'},{id:'board',d:[0,6],t:'any'}],al:[]}));
  localStorage.setItem('plans',JSON.stringify([{id:'a',t:'Soccer practice',d:iso(0),a:'17:30',b:'19:00',k:'',rep:'week',at:null},{id:'b',t:'Dentist',d:iso(1),a:'10:15',b:'11:00',k:'',rep:'',at:null},{id:'c',t:'Family cookout',d:iso(3),a:'12:00',b:'16:00',k:'',rep:'',at:null},{id:'e',t:'Ski trip',d:iso(4),a:'',b:'',k:'ski',rep:'',at:{lat:39.64,lon:-106.37,name:'Vail, Colorado'}},{id:'g',t:'Camping at the lake',d:iso(47),a:'',b:'',k:'',rep:'',at:null}]))}
 const specs=(q.get('s')||'390,2600,sky,live,acts').split(';');
 for(const s0 of specs){const [s,ck]=s0.split('@');const [w,h,look,v,tab,sc]=s.split(',');
  localStorage.setItem('set',JSON.stringify({look,['v'+look]:v,...(q.get('set')?JSON.parse(q.get('set')):{})}));
  const f=document.createElement('iframe');f.style.cssText=`width:${w}px;height:${h}px;border:0;flex:none;background:#000`;f.src='index.html#'+tab;document.getElementById('f').appendChild(f);
  await new Promise(r=>f.onload=r);const G=f.contentWindow;
  G.addEventListener('error',e=>log(s+' ERROR '+(e.message||e.target.src||e.target.href)),true);G.addEventListener('unhandledrejection',e=>log(s+' REJECT '+(e.reason&&e.reason.stack||e.reason)));
  G.document.addEventListener('securitypolicyviolation',e=>log(s+' CSP '+e.violatedDirective+' '+e.blockedURI));
  await sleep(+(q.get('wait')||3500));
  for(const c of (ck||q.get('click')||'').split('|').filter(Boolean)){const e=G.document.querySelector(c);if(!e)log('no '+c);else e.click();await sleep(700)}
  if(sc)G.scrollTo(0,+sc);
  const de=G.document.documentElement;if(de.scrollWidth>G.innerWidth)log(s+' WIDE '+de.scrollWidth+'>'+G.innerWidth+' '+[...G.document.querySelectorAll('main *')].filter(x=>x.getBoundingClientRect().right>G.innerWidth+1&&!x.closest('.strip,.ds,.hmet,.hdays,.leaflet-container')).slice(0,5).map(x=>x.className||x.tagName).join(' '));
  if(q.get('m')){const small=[...G.document.querySelectorAll('button,a,summary,input,select')].filter(x=>x.offsetParent&&!x.closest('.leaflet-container')).map(x=>[x,x.getBoundingClientRect()]).filter(([x,r])=>r.width&&(r.height<24||r.width<24)&&!x.classList.contains('sr'));if(small.length)log(s+' SMALL '+small.slice(0,8).map(([x,r])=>(x.textContent.trim().slice(0,14)||x.id)+' '+Math.round(r.width)+'x'+Math.round(r.height)).join(', '))}
  log(s+' ok, content '+de.scrollHeight)}
 if(q.get('h')){const r=await fetch('/?hdr=1');log([...r.headers].filter(([k])=>/policy|frame|nosniff|content-type-o|strict/.test(k)).map(x=>x.join(': ')).join('\n'));for(const k of await caches.keys()){const c=await caches.open(k),n=await c.keys();log('cache '+k+' '+n.length)}const g=await navigator.serviceWorker.getRegistration();log('sw '+(g&&g.active&&g.active.state))}
 document.title='done'})();
