// Starts the app once every script is in place.
// refresh every 10 minutes, but not while someone is reading an open alert or has keyboard focus in the forecast: a redraw would close it and drop their place
// offline: the service worker keeps the app shell and map libraries, so a cold start with no signal opens the app and shows the saved forecast (or the "did not load" message if there is none)
// Updates: an installed app on a phone stays open in the background for days, so each time it comes back on screen it asks for a new service worker.
// When one has taken over, the page reloads once to show the new version. The first install doesn't reload.
if('serviceWorker' in navigator&&location.protocol=='https:'){const SW=navigator.serviceWorker;let had=!!SW.controller,reloading=0,checked=0;
 // a plan or setting being filled in is never lost to an update: the reload waits until the sheet is closed
 const go=()=>document.querySelector('dialog[open]')?setTimeout(go,2000):location.reload();
 SW.addEventListener('controllerchange',()=>{if(had&&!reloading){reloading=1;go()}had=true});
 addEventListener('load',()=>SW.register('sw.js',{updateViaCache:'none'}).then(r=>{
  // the app opens from its saved copy, so it asks for a new version each time it starts
  if(had){checked=Date.now();r.update().catch(()=>{});setTimeout(()=>{if(!reloading&&!r.installing&&SW.controller)SW.controller.postMessage('check')},6000)}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checked>6e4){checked=Date.now();r.update().catch(()=>{})}})}).catch(()=>{}))}
setInterval(()=>{DGR.tick();lightning()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)DGR.tick(1)});['online','offline'].forEach(e=>addEventListener(e,()=>DGR.tick(1))); // warnings have a timer of their own, so they don't wait for the forecast
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lightning()});addEventListener('online',lightning);
addEventListener('online',()=>{offBanner();load()});addEventListener('offline',()=>{offBanner();noFxText()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(SAVED||Date.now()-lastTry>6e5))load()});
ACT.start();load().finally(()=>setTimeout(()=>libs().catch(()=>{}),800)); // the maps' code comes after the first forecast
WHERE.auto(); // is the person still where the phone last found them?
setInterval(()=>{if(!document.querySelector('#today :focus-visible,#acts :focus-visible,#dw :focus-visible,dialog[open],#today details[open]'))load()},600000);
