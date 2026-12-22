// Scratch only: pictures of the top of the page before (main) and after, as the installed iPhone app shows it, in Chrome and in WebKit
const path=require('path'),fs=require('fs'),dir=process.argv[2],tag=process.argv[3],out=path.resolve(process.argv[4]);
const {serve}=require(path.resolve(dir,'tests/server.js')),{answer}=require(path.resolve(dir,'tests/answers.js'));
const pw=require(path.resolve(dir,'tests/node_modules/playwright-core'));
const LOOKS=[['sky','live'],['sky','golden'],['sky','twilight'],['sky','aurora'],['chart','sectional'],['chart','sectional','dark'],['chart','ifr'],['chart','tac'],['chart','nightops'],['topo','quad'],['topo','quad','dark'],['topo','desert'],['topo','alpine'],['topo','forest'],
 ['sea','harbor'],['sea','harbor','dark'],['sea','admiralty'],['sea','deep'],['sea','arctic'],['night','red'],['fly','dawn'],['fly','day'],['fly','night'],['frogd','dawn'],['frogd','day'],['frogd','night'],['frogd','photo']];
const now={temperature_2m:66,apparent_temperature:66,weather_code:3,cloud_cover:95};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const site=await serve(),log=[];
 const B={cr:await pw.chromium.launch({channel:'chrome'}),wk:await pw.webkit.launch()};
 const open=async({b='cr',w=402,h=874,look='topo',v='forest',tab='today',dark=false,dpr=2,app=true}={})=>{
  const c=await B[b].newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:true,hasTouch:true,colorScheme:dark?'dark':'light',locale:'en-US',timezoneId:'America/Chicago',serviceWorkers:'block'});
  await c.route(/^https?:\/\/(?!localhost)/,r=>answer(r,{now}));
  await c.addInitScript(s=>{for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))},{loc:{lat:40,lon:-98,name:'Testville, Texas'},set:{look,['v'+look]:v,tab}});
  if(app)await c.addInitScript(()=>Object.defineProperty(navigator,'standalone',{get:()=>true}));
  const p=await c.newPage();p.on('pageerror',e=>log.push([look,v,tab,e.message].join(' ')));
  if(b=='cr'&&app&&h>w){const s=await c.newCDPSession(p);await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:w>760?32:62,bottom:34}}).catch(e=>log.push('inset '+e.message))}
  await p.goto(site.url+'#'+tab);await p.waitForTimeout(1500);p.shut=()=>c.close();return p};
 const pic=(p,name,clip)=>p.screenshot({path:path.join(out,`${tag}-${name}.png`),clip});
 const scroll=async(p,y)=>{await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(350)};
 const jobs=[];
 // every look, top of the page, at rest and scrolled
 for(const [look,v,d] of LOOKS)jobs.push(async()=>{const p=await open({look,v,dark:!!d}),n=[look,v,d].filter(Boolean).join('-');await pic(p,'look-'+n,{x:0,y:0,width:402,height:230});await scroll(p,430);await pic(p,'look-'+n+'-s',{x:0,y:0,width:402,height:230});await p.shut()});
 // the tabs
 for(const [look,v] of [['topo','forest'],['topo','desert']])for(const tab of ['today','acts','drone','radar'])jobs.push(async()=>{const p=await open({look,v,tab,dpr:3});await pic(p,`tab-${v}-${tab}`);if(tab!='radar'){await scroll(p,260);await pic(p,`tab-${v}-${tab}-s`)}await p.shut()});
 for(const [look,v] of [['fly','day'],['night','red'],['sky','live']])jobs.push(async()=>{const p=await open({look,v,tab:'radar'});await pic(p,'radar-'+look);await p.shut()});
 jobs.push(async()=>{const p=await open({});await p.click('#bSet').catch(e=>log.push('settings '+e.message));await p.waitForTimeout(500);await pic(p,'sheet');await p.shut()});
 for(const tab of ['today','radar'])jobs.push(async()=>{const p=await open({w:874,h:402,tab});await pic(p,'side-'+tab);if(tab=='today'){await scroll(p,150);await pic(p,'side-today-s')}await p.shut()});
 jobs.push(async()=>{const p=await open({w:820,h:1180});await pic(p,'ipad');await scroll(p,200);await pic(p,'ipad-s');await p.shut()});
 jobs.push(async()=>{const p=await open({app:false,w:390,h:844});await scroll(p,200);await pic(p,'web-s');await p.shut()});
 jobs.push(async()=>{const p=await open({b:'wk'});await pic(p,'wk');await scroll(p,260);await pic(p,'wk-s');await p.shut()});
 // with the page's own words hidden, the top must look the same with the second background on as with it off
 if(tag=='after')for(const b of ['cr','wk'])for(const [w,h] of [[402,874],[874,402]])for(const [look,v,d] of LOOKS)jobs.push(async()=>{const p=await open({b,w,h,look,v,dark:!!d,dpr:1});
  await p.evaluate(()=>{for(const e of document.querySelectorAll('header,nav,main,footer'))e.style.visibility='hidden';document.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=1000})});await p.waitForTimeout(150);
  const clip={x:0,y:0,width:w,height:80},off=(await p.screenshot({clip})).toString('base64');await p.evaluate(()=>document.getElementById('cap').classList.add('on'));await p.waitForTimeout(150);
  const vis=await p.evaluate(()=>getComputedStyle(document.getElementById('cap')).visibility+' '+document.getElementById('cap').offsetHeight),on=(await p.screenshot({clip})).toString('base64');
  const r=await p.evaluate(async([a,b])=>{const px=async s=>{const i=await createImageBitmap(await(async()=>{const u=atob(s),n=new Uint8Array(u.length);for(let k=0;k<u.length;k++)n[k]=u.charCodeAt(k);return new Blob([n],{type:'image/png'})})()),c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data},A=await px(a),B=await px(b);let m=0,n=0;for(let k=0;k<A.length;k++){const d=Math.abs(A[k]-B[k]);if(d>m)m=d;if(d>6)n++}return `max ${m}, over 6: ${n}`},[off,on]).catch(e=>e.message);
  log.push(`same ${b} ${w}x${h} ${look} ${v} ${d||''}: ${r} (${vis})`);
  if(!/^max [0-6],/.test(r)){fs.writeFileSync(path.join(out,`diff-${b}-${w}-${look}-${v}-off.png`),Buffer.from(off,'base64'));fs.writeFileSync(path.join(out,`diff-${b}-${w}-${look}-${v}-on.png`),Buffer.from(on,'base64'))}
  await p.shut()});
 let k=0;await Promise.all(Array.from({length:4},async()=>{while(k<jobs.length){const j=jobs[k++];await j().catch(e=>log.push('job '+e.message.slice(0,200)))}}));
 fs.writeFileSync(path.join(out,tag+'-log.txt'),log.sort().join('\n')+'\n');for(const k in B)await B[k].close();site.close();
})().catch(e=>{console.error(e);process.exit(1)});
