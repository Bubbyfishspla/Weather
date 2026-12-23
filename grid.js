// The National Weather Service's own hourly numbers for a spot in the US: the grid that its forecasts are written from. It is asked for only when something here needs it.
// Every value comes with a stretch of time, like "2026-06-10T06:00:00+00:00/PT3H". NG.read turns those into one value for each hour, in the units the app keeps: °F, mph, inches, and meters for distances.
(()=>{
const G=window,kept={},busy={},OLD=36e5;
const DUR=/^P(?:(\d{1,2})D)?(?:T(?:(\d{1,3})H)?(?:(\d{1,2})M)?)?$/,HR=36e5;
const span=v=>{const [a,b]=String(v&&v.validTime||'').split('/'),t=Date.parse(a),m=DUR.exec(b||'');if(!isFinite(t)||!m)return null;const n=(+m[1]||0)*24+(+m[2]||0)+(+m[3]||0)/60;return n>0&&n<=24*16?[t,n]:null};
const UNIT={degC:v=>v*9/5+32,degF:v=>v,'km_h-1':v=>v/1.609344,'m_s-1':v=>v*2.236936,mm:v=>v/25.4,m:v=>v,percent:v=>v,'degree_(angle)':v=>v};
// what: a name in the grid. sum: the value is a total for its stretch (rain, snow), so it is shared out over the hours
function row(p,what,t0,n,sum){const o=p[what],out=Array(n).fill(null);if(!o||!Array.isArray(o.values))return out;const conv=UNIT[String(o.uom||'').replace(/^(wmoUnit|unit|nwsUnit):/,'')]||(v=>v);
 for(const v of o.values.slice(0,500)){const s=span(v);if(!s||typeof v.value!='number'||!isFinite(v.value))continue;const a=Math.floor((s[0]-t0)/HR),x=conv(v.value)/(sum?Math.max(1,s[1]):1);for(let k=Math.max(0,a);k<Math.min(n,a+Math.max(1,Math.round(s[1])));k++)out[k]=x}
 return out}
// the weather in words for each hour: [{w:'freezing_drizzle',c:'likely',i:'light'}, ...]
function words(p,t0,n){const o=p.weather,out=Array.from({length:n},()=>[]);if(!o||!Array.isArray(o.values))return out;const id=x=>typeof x=='string'&&/^[a-z_]{2,30}$/.test(x)?x:'';
 for(const v of o.values.slice(0,500)){const s=span(v);if(!s||!Array.isArray(v.value))continue;const a=Math.floor((s[0]-t0)/HR),L=v.value.slice(0,6).filter(x=>x&&id(x.weather)).map(x=>({w:x.weather,c:id(x.coverage),i:id(x.intensity)}));for(let k=Math.max(0,a);k<Math.min(n,a+Math.round(s[1]));k++)out[k]=L}
 return out}
// the grid for a place, kept for an hour: {t: when it was read, made: when the forecasters last changed it, p: its values}. null: the place is not covered. It throws when the service did not answer
async function load(l){const k=(+l.lat).toFixed(2)+','+(+l.lon).toFixed(2);if(kept[k]&&Date.now()-kept[k].t<OLD)return kept[k];
 return busy[k]||=(async()=>{try{const w=await nwsPoint(l);if(w.out)return null;if(!w.g)throw new Error('no grid');const p=(await jget(w.g)).properties;if(!p||!p.temperature||!Array.isArray(p.temperature.values))throw new Error('no values');
  const ks=Object.keys(kept);if(ks.length>5)delete kept[ks[0]];return kept[k]={t:Date.now(),made:Date.parse(p.updateTime)||0,p}}finally{delete busy[k]}})()}
G.NG={load,peek:l=>kept[(+l.lat).toFixed(2)+','+(+l.lon).toFixed(2)]||null,row:(g,what,t0,n,sum)=>row(g.p,what,t0,n,sum),words:(g,t0,n)=>words(g.p,t0,n)};
})();
