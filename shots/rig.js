// Opens the local copy of the app with made-up weather at a made-up place, on an iPhone-size upright screen, with one of the new scenes behind it.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {webkit}=require('playwright-core');
const HOME=process.env.HOME,ROOT=path.join(__dirname,'..'),ART=path.join(__dirname,'../out');
const {answer}=require(path.join(ROOT,'tests/answers.js'));
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webp:'image/webp',avif:'image/avif',webmanifest:'application/manifest+json'};
const serve=()=>new Promise(ok=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split(/[?#]/)[0]);
 const f=u.startsWith('/mock/')?path.join(ART,/\.js$/.test(u)?'':'out',path.basename(u)):path.join(ROOT,u.endsWith('/')?u+'index.html':u);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('Content-Type',TYPES[path.extname(f).slice(1)]||'application/octet-stream');r.end(fs.readFileSync(f))});
 s.listen(0,'127.0.0.1',()=>ok({url:'http://localhost:'+s.address().port+'/',close:()=>s.close()}))});
const launch=()=>webkit.launch();
const HR=36e5,OFF=-6*HR;
// a made-up day whose numbers rise and fall like a real one
function forecast(q,w){const now=Date.now(),past=+(q.get('past_days')||0),days=past+ +(q.get('forecast_days')||7),mid=Math.floor((now+OFF)/864e5)*864e5-past*864e5,at=m=>new Date(m).toISOString().slice(0,16);
 const hi=w.hi??78,lo=w.lo??56,sr=w.sr??6.75,ss=w.ss??20.1,h0=((now+OFF)%864e5)/HR,wd=w.wind??5,gu=w.gust??wd+4;
 const val=(k,t)=>{const h=t%24,dd=Math.floor(t/24),x=Math.cos((h-15.5)/24*2*Math.PI),dv=[0,0,-2,1,3,-1,-4,0,2,1,-3,0,1,2,0,-1,0][dd%17];
  const T=lo+(hi-lo)*(x+1)/2+dv;const day=h>=sr&&h<ss?1:0,wi=Math.max(1,wd+(wd>12?3:1.6)*Math.cos((h-h0)/24*2*Math.PI)-(wd>12?3:1.6));
  return{temperature_2m:T,apparent_temperature:T-(w.chill??1),dew_point_2m:w.dew??50,relative_humidity_2m:w.hum??49,wind_speed_10m:wi,wind_gusts_10m:wi+gu-wd,wind_speed_80m:wi+4,wind_speed_120m:wi+6,wind_direction_10m:w.dir??100,visibility:w.vis??52800,precipitation:w.rainAt?(w.rainAt(t-past*24-h0)||0):0,precipitation_probability:w.pop?w.pop(t-past*24-h0):4,cloud_cover:w.cloud??25,cloud_cover_low:0,weather_code:w.codeAt?w.codeAt(t-past*24-h0):w.code??1,is_day:day,uv_index:day?Math.max(0,6*(x)):0,pressure_msl:w.p??1017,snowfall:0,snow_depth:0}[k]??0};
 const o={latitude:+q.get('latitude'),longitude:+q.get('longitude'),utc_offset_seconds:OFF/1e3,timezone:'America/Chicago'},list=(k,n,f)=>(q.get(k)||'').split(',').filter(Boolean).reduce((a,x)=>(a[x]=Array.from({length:n},(_,i)=>f(x,i)),a),{});
 o.current={time:at(Math.floor((now+OFF)/9e5)*9e5)};for(const x of(q.get('current')||'').split(','))o.current[x]=val(x,past*24+h0);
 o.current_units={visibility:'ft'};o.hourly_units={visibility:'ft',snow_depth:'ft'};o.hourly={time:Array.from({length:days*24},(_,i)=>at(mid+i*HR)),...list('hourly',days*24,val)};
 const D=(x,i)=>x=='sunrise'?at(mid+i*864e5+sr*HR):x=='sunset'?at(mid+i*864e5+ss*HR):x=='temperature_2m_max'?hi+[0,0,-2,1,3,-1,-4,0,2,1,-3,0,1,2,0,-1,0][i%17]:x=='temperature_2m_min'?lo+[0,-1,-2,1,3,-1,-4,0,2,1,-3,0,1,2,0,-1,0][i%17]:x=='precipitation_probability_max'?[4,w.popMax??4,30,10,5,0,20,60,10,5][i%10]:x=='weather_code'?[1,w.code??1,2,1,0,3,2,61,1,0][i%10]:36000;
 o.daily={time:Array.from({length:days},(_,i)=>at(mid+i*864e5).slice(0,10)),...list('daily',days,D)};return o}
async function open(b,url,{reduced=true,mobile=true,tab='today',w={},width=402,height=874,scale=3,hour=14,date=Date.UTC(2026,3,27,6),city='Testville, Texas',look='fly',v='auto',scene,ph,wx={},store={},lt=0,ios=true,scheme='light'}={}){
 const c=await b.newContext({viewport:{width,height},deviceScaleFactor:scale,isMobile:mobile,hasTouch:mobile,locale:'en-US',timezoneId:'America/Chicago',serviceWorkers:'block',reducedMotion:reduced?'reduce':'no-preference',colorScheme:scheme});
 const t=date+hour*HR,real=Date.now;
 await c.route(/^https?:\/\/(?!localhost)/,r=>{const u=new URL(r.request().url());Date.now=()=>t;try{if(u.host=='api.open-meteo.com'){const n=(u.searchParams.get('latitude')||'').split(',').length,o=forecast(u.searchParams,w);return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(n>1?Array(n).fill(o):o)})}return answer(r,{})}finally{Date.now=real}});
 await c.addInitScript(s=>{for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))},{loc:{lat:40,lon:-98,name:city},set:{look,['v'+look]:v,motion:'calm'},...store});
 if(ios)await c.addInitScript(()=>Object.defineProperty(navigator,'standalone',{get:()=>true}));
 const p=await c.newPage();p.on('pageerror',e=>console.log('page error',e.message));
 await p.clock.setFixedTime(t);
 await p.goto(url+'#'+tab);await p.waitForSelector('#today .hero .t',{state:'attached'});
 if(scene){await p.addScriptTag({url:url+'mock/iso-data.js'});await p.addScriptTag({url:url+'mock/scenes.js'});await p.addScriptTag({url:url+'mock/look.js'});await p.evaluate(([a,b,c])=>MOCK(a,b,c),[scene,ph,wx])}
 if(lt)await p.evaluate(mi=>{const n=Date.now(),b={mi,bearing:225,t:n-12e4};LT={st:'ok',place:loc.name,now:{best:b,n10:1,n30:4},all:{best:b,n10:3,n30:9,last10:n-12e4},newest:n-6e4};ltgDraw()},lt);
 await p.waitForLoadState('networkidle').catch(()=>{});await p.waitForTimeout(350);
 return {p,c,close:()=>c.close()};
}
module.exports={serve,launch,open,ROOT,ART};
