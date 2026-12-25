// scratch: the sun's arc as it was and as it is now, held part of the way through its opening animation
const NEW=window.arc,OLD=(...a)=>{const m=NEW(...a);return m.replace(/<g class="body" style="transform:rotate\(([\d.]+)deg\)"><g class="body"[^>]*>/,(_,h)=>`<g class="body" style="transform:rotate(${(2*h).toFixed(2)}deg)">`).replace('</g></g>','</g>')};
window.ARCS={
 D:new Date().toISOString().slice(0,10),
 times(){const t=h=>new Date(this.D+'T'+h),r=t('07:00'),s=t('17:40');return[['before sunrise',r,s,t('06:00'),1],['7:20 am',r,s,t('07:20'),1],['9:40 am',r,s,t('09:40'),1],['noon',r,s,t('12:20'),1],['3:30 pm',r,s,t('15:30'),1],['5:20 pm',r,s,t('17:20'),1],['5:39 pm',r,s,t('17:39'),1],['at sunset',r,s,t('17:40'),1],['after sunset',r,s,t('17:55'),1],['moon, half way',r,s,t('12:20'),0],['moon has set',r,s,t('18:00'),0]]},
 sheet(){this.off();const o=document.createElement('div');o.id='arcs';o.className='go';o.style.cssText='position:fixed;inset:0;z-index:99998;background:#181e48;color:#fff;font:10px sans-serif;overflow:hidden';o.style.setProperty('--sun','#ffb000');
  this.times().forEach(([n,...a],i)=>[OLD,NEW].forEach((f,k)=>{const e=document.createElement('div');e.style.cssText=`position:absolute;width:88px;left:${6+k*96+(i%2)*200}px;top:${64+(i>>1)*132}px`;e.innerHTML=(k?'NEW ':'OLD ')+n+f(...a);o.append(e)}));document.body.append(o)},
 off(){document.getElementById('arcs')?.remove()},
 // the real Today tab. kind: set (just after sunset), late (late afternoon), moon (the moon has set)
 today(f,kind){this.off();window.arc=f;const c=W.current,d=W.daily;c.weather_code=0;c.is_day=kind=='moon'?0:1;const s=d.sunset[T];c.time=kind=='late'?s.slice(0,11)+'15:30':kind=='moon'?s.slice(0,11)+'23:00':s.slice(0,16);
  if(kind=='moon'){const n=Date.now();moon=()=>({dt:new Date(n),rise:new Date(n-12*36e5),set:new Date(n-6e5),name:'Full moon'})}
  sunAnim=true;renderToday();scrollTo(0,0)},
 OLD,NEW};
