// The drone's good hours: which day they are on, where the daylight cuts them, and what the US rules ask for after dark.
// 14 CFR 107.29: from sunset to 30 minutes after it, and in the 30 minutes before sunrise, a drone needs a flashing light that can be seen from 3 miles away. That is civil twilight.
// Between those times it is night, and the pilot needs night training as well. In Alaska twilight has no fixed length: it lasts while the sun is less than 6 degrees under the horizon.
// Hours are counted in minutes of the place's own clock, so the phone's time zone never moves a window.
(()=>{
const DAY=1440,pad=n=>String(n).padStart(2,'0');
const lm=t=>Date.parse(t+(t.length>10?'Z':'T00:00Z'))/6e4,iso=m=>new Date(m*6e4).toISOString().slice(0,16);
const night=()=>SET.dusk=='on';
// the clock at the place, also when the page has been open for a while; never before the forecast's own time
const clock=w=>Math.max(Math.floor((Date.now()+(w.utc_offset_seconds||0)*1e3)/6e4),w.current&&w.current.time?lm(w.current.time):0);

// ---------- daylight ----------
// from sunrise to sunset on day j. When the sun does not set, the forecast gives midnight to midnight; when it does not rise, two equal times. undefined: these times are not in the forecast
function sun(w,j){const d=w.daily,r=d.sunrise&&d.sunrise[j],s=d.sunset&&d.sunset[j];if(!r||!s)return undefined;const a=lm(r),b=lm(s);return b>a&&b-a<=DAY?[a,b]:null}
const dayOf=(w,m)=>Math.floor((m-lm(w.daily.time[0]))/DAY),about=(w,m)=>{const j=dayOf(w,m);return [sun(w,j-1),sun(w,j),sun(w,j+1)]},hourAt=(w,m)=>Math.floor((m-lm(w.hourly.time[0]))/60);
const alaska=l=>!!l&&l.lat>51&&(l.lon<-129.9||l.lon>172);
// 0 daylight, 1 civil twilight, 2 night, at minute m
function light(w,m,l){const S=about(w,m);if(S[1]===undefined)return w.hourly.is_day&&w.hourly.is_day[hourAt(w,m)]?0:2;let gap=1/0;
 for(const s of S)if(s){if(m>=s[0]&&m<s[1])return 0;gap=Math.min(gap,m<s[0]?s[0]-m:m-s[1]+1)}
 return (alaska(l)?SunCalc.getPosition(new Date(m*6e4-(w.utc_offset_seconds||0)*1e3),l.lat,l.lon).altitude>-6*Math.PI/180:gap<=30)?1:2}
// the part of forecast hour k that has daylight, as minutes [from, to] of that hour; null when it is dark
function part(w,k){const t=lm(w.hourly.time[k]),S=about(w,t);if(S[1]===undefined)return w.hourly.is_day&&w.hourly.is_day[k]?[0,60]:null;let o=null;
 for(const s of S)if(s){const a=Math.max(0,s[0]-t),b=Math.min(60,s[1]-t);if(b>a&&(!o||b-a>o[1]-o[0]))o=[a,b]}
 return o}
// when the daylight at minute m ends; 0 when the sun stays up past midnight
function sunset(w,m){const s=about(w,m).find(s=>s&&m>=s[0]&&m<s[1]);return s&&s[1]%DAY?s[1]:0}

// ---------- the next good window ----------
// good(k) says whether forecast hour k is good. The window has to start in the n hours that are shown, and its end is looked for up to a day past them. a to b in minutes, ka to kb the hours it touches, open when it may go on after b.
const LEAST=10; // minutes: a shorter stretch is no window
function next(w,from,n,good){const t0=lm(w.hourly.time[from]),now=Math.max(t0,clock(w)),last=Math.min(w.hourly.time.length,from+48);let r=null;const ok=()=>r&&r.b-r.a>=LEAST;
 for(let k=from;k<last;k++){if(!r&&k>=from+n)return null;
  const t=t0+(k-from)*60,p=night()?[0,60]:part(w,k),a=p&&Math.max(t+p[0],now),b=p&&t+p[1];
  if(p&&b<=now)continue; // this hour, or its daylight, is over
  const g=p&&good(k);if(!g||r&&a>r.b){if(ok())return {...r,now};r=null;if(!g)continue}
  r=r?{...r,b,kb:k+1}:{a,b,ka:k,kb:k+1};
  if(r.b-r.a>=DAY)return {...r,now,open:1}}
 return ok()?{...r,now,open:1}:null}

// ---------- words ----------
const day=(m,now)=>{const d=Math.floor(m/DAY)-Math.floor(now/DAY);return d<1?'':d==1?'tomorrow':new Date(m*6e4).toLocaleDateString([],{weekday:'long',timeZone:'UTC'})};
// 8am, 6:04 pm, noon and midnight, or 08:00 and 18:04. A time never breaks over two lines
const at=m=>{const q=((m%DAY)+DAY)%DAY,t='2000-01-01T'+pad(Math.floor(q/60))+':'+pad(q%60);return SET.clock!='24'&&!q?'midnight':SET.clock!='24'&&q==720?'noon':q%60?tf(t).replace(/\s/g,'\u00a0'):hf(t)};
// "now to 6:04 pm", "tomorrow, 8am to 1pm", "8pm to 3am tomorrow"
function say(r){const on=r.a<=r.now,d=on?'':day(r.a,r.now),e=day(r.b-1,r.now),from=on?'now':(d?d+', ':'')+at(r.a);
 return r.b-r.a>=DAY?from+(on?', for the next 24 hours':', for at least 24 hours'):`${from} to ${r.open?'at least ':''}${at(r.b)}${e!=d&&r.b%DAY?' '+e:''}`}
// what stands in the way in most of the hours: k from..from+n, why(k) names the worst reason of an hour in a word or two
function none(w,from,n,why){const c={};let all=0,lit=0;const now=clock(w);for(let k=from;k<from+n&&k<w.hourly.time.length;k++){const p=night()?[0,60]:part(w,k);if(!p||lm(w.hourly.time[k])+p[1]<=now)continue;lit++;const x=why(k);if(x){c[x]=(c[x]||0)+1;all++}}
 const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0],hrs=Math.min(n,w.hourly.time.length-from);
 return lit||night()?`No good ${night()?'':'daylight '}window in the next ${hrs} hours${top?`, ${top[1]<all?'mostly ':''}because of ${top[0]}`:''}`:`No daylight in the next ${hrs} hours`}
// what the rules ask for in the dark part of a window
function lights(w,r,l){if(!night())return '';const b=Math.min(r.b,r.a+DAY);let D=null,N=null,dd=0,nd=0;
 for(let m=r.a;m<b;m++){const x=light(w,m,l);if(x&&!dd){if(D)D[1]=m+1;else D=[m,m+1]}else if(D)dd=1;if(x==2&&!nd){if(N)N[1]=m+1;else N=[m,m+1]}else if(N)nd=1}
 if(!D)return '';const rng=x=>x[0]==r.a&&x[1]==b?'':x[0]==r.a?' until '+at(x[1]):x[1]==b?' from '+at(x[0])+' on':` from ${at(x[0])} to ${at(x[1])}`;
 return `You need a flashing light, seen from 3 miles away${rng(D)&&','}${rng(D)}.${N?` You also need night training${rng(N)}.`:''}`}
// a plan with set hours, for Activities: what is wrong with its light, or ''. m0 and m1 are minutes of day d
function plan(w,d,m0,m1){const t=lm(d),a=t+m0,b=t+m1,s=about(w,a).find(s=>s&&a>=s[0]&&a<s[1]);if(s)return b<=s[1]||!(s[1]%DAY)?'':'Goes on after sunset at '+at(s[1]);
 const u=about(w,a).find(s=>s&&s[0]>a&&s[0]<b);return u?'Starts before sunrise at '+at(u[0]):''}

// The heading and the light row are right for the minute they are drawn in. Once a minute they are looked at again, so a window that has just ended is not still on screen
let was='';const mark=()=>W&&W.hourly?[light(W,clock(W),loc),DWIN.r&&(clock(W)>=DWIN.r.a)+' '+(clock(W)>=DWIN.r.b)].join():'';
setInterval(()=>{if(typeof W=='undefined'||!W||document.hidden||!$('drone').classList.contains('on'))return;const k=mark();if(k!==was)renderDrone()},6e4);
window.DWIN={next,say,none,lights,light,part,sunset,plan,clock,at,night,r:null,seen:r=>{DWIN.r=r;was=mark()}};
})();
