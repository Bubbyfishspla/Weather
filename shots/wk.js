const {webkit}=require('playwright-core'),S=require('../tests/server'),fs=require('fs');const TILE='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#efefef"/></svg>';
(async()=>{const s=await S.serve(),b=await webkit.launch(),nc=b.newContext.bind(b);b.newContext=x=>nc({...x,deviceScaleFactor:3});
const a=await S.open(b,s.url,{tab:'drone',width:402,height:874,iphone:true,store:{set:{look:'launch',vlaunch:'night',motion:'calm'}}});
await a.context.route(/arcgisonline/,r=>r.fulfill({status:200,contentType:'image/svg+xml',headers:{'access-control-allow-origin':'*'},body:TILE}));
await a.page.waitForSelector('#amap .leaflet-tile');await a.page.evaluate(fs.readFileSync('shots/lines.js','utf8'));
await a.page.evaluate(()=>LINES.grid());await a.page.waitForTimeout(2500);await a.page.screenshot({path:'out/wk-grid.png'});await a.page.evaluate(()=>LINES.off());
for(const on of[0,1]){await a.page.evaluate(o=>LINES.real(o),on);await a.page.waitForTimeout(1500);await a.page.screenshot({path:`out/wk-real-${on?'new':'old'}.png`})}
await b.close();s.close()})()
