// the Radar tab with real map pictures behind the clock area, in dark and light looks
const {serve,launch,open}=require('../tests/server');
const M=/^https:\/\/([a-z0-9-]+\.)?(tile\.openstreetmap\.org|server\.arcgisonline\.com|tiles\.arcgis\.com|basemaps\.cartocdn\.com)\//;
(async()=>{const s=await serve(),b=await launch();
 await Promise.all([['topo','forest'],['topo','desert'],['topo','quad'],['sky','live'],['night','red'],['chart','sectional'],['frogd','day']].map(async([l,v])=>{const a=await open(b,s.url,{iphone:true,tab:'radar',width:402,height:874,store:{set:{look:l,['v'+l]:v,motion:'calm'}}}),p=a.page;
  await p.route(/librewxr|iastate|mapservices/,r=>r.abort());await p.route(M,r=>r.continue());await p.reload();await p.waitForTimeout(8000);await p.evaluate(()=>document.documentElement.classList.add('wxapp'));await p.waitForTimeout(500);
  await p.evaluate(([l,v])=>{const C={},c=document.createElement('div');c.style.cssText='position:fixed;top:18px;left:0;right:0;z-index:99999;display:flex;justify-content:space-between;padding:0 34px 0 52px;font:600 17px -apple-system,Inter,sans-serif;color:'+(C[l+v]||'#111')+';pointer-events:none';c.innerHTML='<b>3:10</b><b>54</b>';document.body.append(c)},[l,v]);
  await p.screenshot({path:`out/app-radar-${l}-${v}.png`});await a.close()}));
 await b.close();s.close()})();
