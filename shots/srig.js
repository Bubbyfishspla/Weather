// Opens the test copy of the app with made-up weather at a made-up place. ROOT names the copy (default ~/work/Weather).
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
const R=require('./rig');
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webp:'image/webp',avif:'image/avif',webmanifest:'application/manifest+json'};
const serve=()=>new Promise(ok=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split(/[?#]/)[0]),f=path.join(ROOT,u.endsWith('/')?u+'index.html':u);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('Content-Type',TYPES[path.extname(f).slice(1)]||'application/octet-stream');r.end(fs.readFileSync(f))});s.listen(0,'127.0.0.1',()=>ok({url:'http://localhost:'+s.address().port+'/',close:()=>s.close()}))});
const JAN=Date.UTC(2027,0,20,6),APR=Date.UTC(2026,3,27,6);
const KIND={clear:{code:0,cloud:4,wind:6},partly:{code:2,cloud:48,wind:7},cloudy:{code:3,cloud:100,wind:9},fog:{code:45,cloud:100,wind:2,vis:1800},rain:{code:63,cloud:100,wind:12,rainAt:h=>h<5?.12:0,pop:h=>h<6?95:20},snow:{code:73,cloud:100,wind:9,rainAt:h=>h<7?.05:0,pop:h=>h<8?95:20},storm:{code:95,cloud:100,wind:18,gust:33,rainAt:h=>h<2?.2:0,pop:h=>h<3?90:20,codeAt:h=>h<2?95:h<4?61:2}};
// p: dawn, sunset, day or night; w: one of KIND; extra: numbers that replace the made-up weather's
async function open(b,url,{look='plains',p='day',w='partly',field='wheat',tab='today',wide=false,width,height,scale=2,motion=false,extra={},hour,set={},ios,lt,v='auto',scheme='light',plain=false}={}){
 if(/^(chart|sea)-/.test(look)){v=look.split('-')[1];look=look.split('-')[0]}const cold=w=='snow'||look=='chair',h=hour??({dawn:cold?7.3:6.9,sunset:cold?17:19.9,day:cold?11.2:13.2,night:cold?20.4:21.7})[p];
 const wx={hi:cold?29:79,lo:cold?12:61,...(cold?{sr:7.2,ss:17.1,dew:10,hum:62,chill:6}:{}),...KIND[w],...extra};
 const o=await R.open(b,url,{tab,w:wx,hour:h,date:cold?JAN:APR,city:cold?'Testville, Colorado':'Testville, Texas',width:width||(wide?1440:402),height:height||(wide?900:874),scale,lt:lt??(w=='storm'?4:0),ios:ios??!wide,look,v,scheme,store:{set:{look,['v'+look]:v,field,motion:motion?'full':'calm',...set}},reduced:!motion,mobile:!wide});
 if(!plain)await o.p.waitForFunction(()=>document.documentElement.dataset.drawn,null,{timeout:15000}).catch(()=>console.log('scene did not draw',look,p,w));await o.p.waitForTimeout(250);return o}
module.exports={serve,launch:R.launch,open,KIND,ROOT};
