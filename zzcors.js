(async()=>{const o=document.getElementById('o');o.textContent='';
for(const u of ['https://tfr.faa.gov/geoserver/TFR/ows?service=WFS&version=1.1.0&request=GetFeature&typeName=TFR:V_TFR_LOC&maxFeatures=300&outputFormat=application/json&srsname=EPSG:4326','https://tfr.faa.gov/tfrapi/exportTfrList','https://tfr.faa.gov/download/detail_6_4853.xml','https://weather-dx.vercel.app/manifest.webmanifest','api/tfr']){
 const t=performance.now();try{const r=await fetch(u);const b=await r.text();o.textContent+='\n'+u.slice(0,60)+' -> '+r.status+' '+b.length+' bytes '+Math.round(performance.now()-t)+' ms '+b.slice(0,160)}catch(e){o.textContent+='\n'+u.slice(0,60)+' -> BLOCKED '+e.message}}
o.textContent+='\nDONE'})();
