// scratch: small maps, each starting at another part of a pixel, with the corner of four map squares in the middle. Columns: A as it is, B squares one point larger, C half a point larger, D a light card behind.
window.LINES={
 snug(l,blend,by=1){return l.on('tileloadstart',({tile:t})=>{for(const k of['width','height'])t.style[k]=parseFloat(t.style[k])+by+'px';if(!blend)t.style.mixBlendMode='normal'})},
 url:'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
 FR:[0,.1,.2,.3333,.46875,.5,.6,.75,.9],
 grid(){const o=document.createElement('div');o.id='lines';o.style.cssText='position:fixed;inset:0;z-index:99998;background:#181e48;color:#fff;font:11px sans-serif';document.body.append(o);
  'ABCD'.split('').forEach((v,c)=>this.FR.forEach((f,r)=>{const e=document.createElement('div');e.style.cssText=`position:absolute;left:${8+c*96}px;top:${80+r*80+f}px;width:90px;height:70px;border-radius:10px;background:${v=='D'?'#efefef':'rgba(24,30,72,.68)'}`;o.append(e);
   const m=L.map(e,{zoomControl:false,attributionControl:false,fadeAnimation:false});m.setView(L.CRS.EPSG3857.pointToLatLng(L.point(256*233,256*385),10),10,{animate:false});const l=L.tileLayer(this.url,{});(v=='B'?this.snug(l):v=='C'?this.snug(l,0,.5):l).addTo(m)}));
  const t=document.createElement('p');t.style.cssText='position:absolute;left:8px;top:58px;margin:0';t.textContent='A as it is | B larger squares | C half as much | D light card';o.append(t)},
 off(){document.getElementById('lines')?.remove()},
 // the real airspace map: moved to part of a pixel, with its squares as they were or half a point larger
 real(on,f=.46875){const s=[];amap.eachLayer(l=>{if(l instanceof L.TileLayer&&/Light_Gray|Sectional/.test(l._url))s.push(l)});s.forEach(l=>{l.off('tileloadstart');if(on)this.snug(l);l.redraw()});
  const e=document.getElementById('amap');e.style.marginTop='0px';const now=e.getBoundingClientRect().top+scrollY;e.style.marginTop=(Math.ceil(now)+f-now)+'px';scrollTo({top:e.getBoundingClientRect().top+scrollY-Math.round((innerHeight-e.offsetHeight)/2),behavior:'instant'})}};
