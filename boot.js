// Google's answer to linking a calendar comes back after the # in the address. It is taken out before anything else runs, so it can't be shared, bookmarked or kept; google.js checks and uses it.
window.GBACK=null;if(/[#&]state=wx\./.test(location.hash)){window.GBACK=location.hash.slice(1);history.replaceState(null,'',location.pathname+location.search+'#acts')}
if(navigator.standalone)document.documentElement.classList.add('ios-app') // iPhone or iPad home screen app
// The iPhone app (its pages come from wxapp://) keeps loading map tiles while the map is dragged or pinched, a few times a second.
// The website waits until the map stops, because loading while moving crashed Safari. WXLIVE(options, ms) leaves the website's options as they are.
// pan: tiles also load during a drag; zoom: they also load at each new zoom level during a pinch (base maps only, the overlays wait for the pinch to end).
window.WXAPP=location.protocol=='wxapp:';if(WXAPP)document.documentElement.classList.add('wxapp');
window.WXLIVE=(o,ms,zoom)=>WXAPP?Object.assign({},o,{updateWhenIdle:false,updateInterval:ms||250,keepBuffer:Math.min(o.keepBuffer??1,1)},zoom?{updateWhenZooming:true}:{}):o;
// While a pinch is under way Leaflet keeps every zoom level's tiles until the fingers lift; in the app that is many levels, so the ones no longer needed go twice a second.
window.WXPRUNE=m=>{if(WXAPP)m.on('zoom',L.Util.throttle(()=>m.eachLayer(l=>{if(l instanceof L.GridLayer&&l._tileZoom!=null&&l._pruneTiles)l._pruneTiles()}),500))};
// The drawn scenes (scenes/) follow the weather as well as the sun, so their colours do too: data-p is the time of day shown, data-wx the kind of weather, data-tone the set of colours in scenes.css. fw is the weather last seen.
window.SCENES=['plains','launch','chair','above','iso'];
// The two charts are drawn the same way, but data-v is the paper they are printed on, not the time of day, and their colours come from that paper alone, so they need no data-tone.
window.CHARTS=['chart','sea'];
window.WXTONE=w=>{const h=document.documentElement,d=h.dataset,ch=CHARTS.includes(d.look);if(!ch&&!SCENES.includes(d.look)){delete d.scn;delete d.tone;return}
 w=/^(clear|partly|cloudy|fog|rain|snow|storm)$/.test(w)?w:'partly';const p=ch||d.v=='auto'?d.sky||'day':d.v,grey=/cloudy|fog|rain|snow/.test(w);d.scn=1;d.p=p;d.wx=w;if(ch){delete d.tone;return}
 d.tone=p=='night'||d.look=='iso'?p:w=='storm'&&d.look!='above'?'storm':grey||w=='storm'?p=='dawn'?'dusk':'grey':p};
// the look and motion from Settings are set before the page draws, so it never flashes the wrong colours
try{const s=JSON.parse(localStorage.getItem('set')||'{}'),h=document.documentElement,V={'sky': ['live', 'golden', 'twilight', 'aurora'], 'chart': ['sectional', 'ifr', 'tac', 'nightops'], 'topo': ['quad', 'desert', 'alpine', 'forest'], 'sea': ['harbor', 'admiralty', 'deep', 'arctic'], 'night': ['red', 'amber', 'green', 'dim'], 'fly': ['auto', 'dawn', 'day', 'night'], 'frog': ['auto', 'dawn', 'day', 'night'], 'frogd': ['auto', 'dawn', 'day', 'night', 'photo'], 'plains': ['auto', 'dawn', 'day', 'night'], 'launch': ['auto', 'dawn', 'day', 'night'], 'chair': ['auto', 'dawn', 'day', 'night'], 'above': ['auto', 'dawn', 'day', 'night'], 'iso': ['auto', 'dawn', 'day', 'night']};if(s.look=='frog'){s.look='frogd';s.vfrogd='photo'}{let p=localStorage.getItem('fp');if(!/^(dawn|day|night)$/.test(p)){const r=new Date().getHours();p=r>=6&&r<8||r>=17&&r<19?'dawn':r>=8&&r<17?'day':'night'}h.dataset.sky=p}if(V[s.look]){h.dataset.look=s.look;h.dataset.v=V[s.look].includes(s['v'+s.look])?s['v'+s.look]:V[s.look][0];if(h.dataset.v=='photo'){h.dataset.look='frog';h.dataset.v='auto'}WXTONE(localStorage.getItem('fw'))}else h.dataset.v='live';if(s.motion=='calm')h.classList.add('calm');if(/^x?l$/.test(s.text))h.dataset.text=s.text;if(/^(sky|golden|aurora|storm|chart|topo|sea|night)$/.test(s.icon))setIcon(s.icon)}catch(e){}
// the Home Screen icon: Safari reads these links when Add to Home Screen is tapped, so they follow the icon picked in Settings
function setIcon(k){const c=k=='classic',p=c?'':'icons/'+k,t=c?'apple-touch-icon.png?v=2':p+'-180.png';
 document.getElementById('lnTouch').href=t;document.getElementById('lnI180').href=t;document.getElementById('lnI192').href=c?'icon-192.png':p+'-192.png';document.getElementById('lnMan').href=c?'manifest.webmanifest':p+'.webmanifest'}
// The forecast for a place: about 100 metres is close enough, and no closer than it needs to be
window.WXU=l=>{const at='latitude='+(+l.lat).toFixed(3)+'&longitude='+(+l.lon).toFixed(3);return {at,u:'https://api.open-meteo.com/v1/forecast?'+at+
 '&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,cloud_cover,visibility,weather_code,is_day,pressure_msl'+
 '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,is_day,uv_index,visibility,pressure_msl,cloud_cover,cloud_cover_low,wind_speed_10m,wind_direction_10m,wind_gusts_10m,wind_speed_80m,wind_speed_120m,snowfall,snow_depth'+
 '&daily=sunrise,sunset,daylight_duration,temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code'+
 '&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&forecast_days=16&past_days=1'}};
// It is asked for here, before the rest of the app has arrived, because on a slow phone that saves a second or two. app.js picks up the answer, and asks again itself if this one failed.
try{if(navigator.onLine){const l=JSON.parse(localStorage.getItem('loc')||'null')||{lat:34.0522,lon:-118.2437},{u}=WXU(l);
 if(Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180)window.WXEARLY={u,t:Date.now(),p:fetch(u,AbortSignal.timeout?{signal:AbortSignal.timeout(20000)}:{}).then(r=>r.json()).catch(()=>null)}}}catch(e){}
