const $=id=>document.getElementById(id);
const mm=n=>String(n);
const unit=(n,w)=>n+' '+w+(n===1?'':'s');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const safe=p=>typeof p==='string'&&p.startsWith('assets/');
const START=new Date(2026,9,18); // စတင်သည့်ရက် (လကို 0 က စရေတွက်သည်)
let posts=[],newest=false;
// အတူရှိချိန်နှင့် နောက်လပြည့်နေ့အထိ တိုးတက်မှု
function love(){
  const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const after=n=>{const d=new Date(START.getFullYear(),START.getMonth()+n,1);
    d.setDate(Math.min(START.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d};
  const span=n=>[[Math.floor(n/12),'year'],[n%12,'month']].filter(p=>p[0]).map(p=>unit(p[0],p[1]));
  const days=(a,b)=>Math.round((b-a)/864e5);
  let n=(today.getFullYear()-START.getFullYear())*12+today.getMonth()-START.getMonth();
  if(after(n)>today)n--;
  n=Math.max(0,n);
  const last=after(n),next=after(n+1),since=Math.max(0,days(last,today));
  const part=Math.min(1,since/days(last,next));
  $('total').textContent=mm(Math.max(0,days(START,today)));
  $('days').textContent=[...span(n),...(since?[unit(since,'day')]:[])].join(' ')||'Day one';
  $('level').setAttribute('transform','translate(0 '+(165-part*140)+')');

}
love();setInterval(love,60000);
let timers=[];
const onscreen=new IntersectionObserver(es=>es.forEach(e=>e.target.see(e.isIntersecting)));
function stack(imgs,title){
  const box=el('div','','stack'),dots=el('div','','dots');
  imgs.forEach(()=>dots.append(el('span','♥')));
  let n=0,x=0,timer,swiped=false;
  const slides=imgs.map(src=>{const b=el('button'),i=el('img');i.loading='lazy';i.decoding='async';i.src=src;i.alt=title;b.append(i);
    b.onclick=()=>{if(swiped)return;openBig(imgs,imgs.indexOf(src))};box.append(b);return b});
  const show=k=>{n=(k+imgs.length)%imgs.length;
    slides.forEach((b,i)=>b.className=i===n?'on':'');
    [...dots.children].forEach((h,i)=>h.classList.toggle('beat',i===n))};
  const play=()=>{clearInterval(timer);
    if(imgs.length<2||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    timer=setInterval(()=>{if(!$('box').open)show(n+1)},2000);timers.push(timer)};
  box.onpointerdown=e=>{x=e.clientX;swiped=false;clearInterval(timer)};
  box.onpointerup=e=>{const d=x-e.clientX;if(Math.abs(d)>40){swiped=true;show(n+(d>0?1:-1))}play()};
  box.onpointercancel=play;
  box.ondragstart=e=>e.preventDefault();
  show(0);
  box.see=on=>on?play():clearInterval(timer);onscreen.observe(box); // မြင်နေမှ slide ပြောင်းမည်
  return imgs.length>1?[box,dots]:[box];
}
// video အနီးရောက်မှ download စဆွဲခြင်း
const load=v=>{if(!v.getAttribute('src')){v.preload='metadata';v.src=v.dataset.src}};
const watch=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)load(e.target)}),{rootMargin:'600px'});
// မြင်ကွင်းထဲ အများဆုံးပေါ်နေသော video တစ်ခုကိုသာ ဖွင့်ခြင်း (ကျန်တာ ရောက်နေသည့်နေရာတွင် ရပ်ထားမည်)
let active=null;
function pick(){
  let best=null,most=0;
  if(!$('list').hidden&&!$('box').open&&!document.hidden)document.querySelectorAll('.video video').forEach(v=>{
    const r=v.getBoundingClientRect(),seen=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
    if(seen>Math.min(r.height,innerHeight)*.5&&seen>most){best=v;most=seen}
  });
  document.querySelectorAll('.video video').forEach(v=>{if(v!==best)v.pause()});
  if(best&&(best!==active||best.paused)){load(best);best.play().catch(()=>{})}
  active=best;
}
['scroll','resize'].forEach(t=>addEventListener(t,pick,{passive:true}));
document.addEventListener('visibilitychange',pick);
// speaker icon (အသံပိတ်ထားလျှင် ကြက်ခြေခတ်)
function speaker(off){
  const make=(tag,attr)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attr)e.setAttribute(k,attr[k]);return e};
  const svg=make('svg',{viewBox:'0 0 24 24',width:24,height:24,'aria-hidden':'true'});
  svg.append(make('path',{d:'M3 9h4l5-5v16l-5-5H3z',fill:'#fff'}),
    make('path',{d:off?'M15 9l6 6M21 9l-6 6':'M15 9a4 4 0 0 1 0 6M17.5 6a8 8 0 0 1 0 12',fill:'none',stroke:'#fff','stroke-width':2,'stroke-linecap':'round'}));
  return svg;
}
function player(src){
  const box=el('div','','video loading'),v=el('video'),b=el('button','','mute');
  v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';v.dataset.src=src;
  v.disablePictureInPicture=true;v.disableRemotePlayback=true;v.setAttribute('controlslist','nodownload');
  const label=()=>b.replaceChildren(speaker(v.muted));
  v.onloadedmetadata=()=>{box.classList.add('ready');pick()};
  let hide;
  const reveal=()=>{box.classList.add('tapped');clearTimeout(hide);hide=setTimeout(()=>box.classList.remove('tapped'),3000)};
  v.onclick=()=>{reveal();pick()};
  b.onclick=()=>{v.muted=!v.muted;label();reveal();pick()};
  b.setAttribute('aria-label','Sound on/off');label();
  v.onwaiting=v.onloadstart=()=>box.classList.add('loading');
  v.onplaying=v.oncanplay=()=>box.classList.remove('loading');
  v.onerror=()=>{box.classList.remove('loading');box.append(el('p','Cannot play this video'))};
  box.append(v,el('span','♥','spin'),b);watch.observe(v);
  return [box];
}
// ရက်စွဲကို English ဖြင့်
const mmDate=iso=>{const [y,m,d]=iso.split('-').map(Number);
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  return d+' '+months[m-1]+' '+y};
// ပုံချဲ့ကြည့်ခြင်း: ပွတ်လျှင် ပြောင်း၊ နှိပ်လျှင် ပိတ်
let gallery=[],at=0,from=0,moved=false;
function big(k){
  at=(k+gallery.length)%gallery.length;$('big').src=gallery[at];
  [...$('thumbs').children].forEach((t,i)=>{t.classList.toggle('sel',i===at);if(i===at)t.scrollIntoView({block:'nearest',inline:'center'})});
}
function openBig(list,i){
  gallery=list;
  $('thumbs').replaceChildren(...(list.length>1?list.map((src,k)=>{const b=el('button'),im=el('img');im.src=src;im.alt='Photo '+(k+1);b.append(im);b.onclick=e=>{e.stopPropagation();big(k)};return b}):[]));
  $('box').showModal();big(i);pick();
}
$('big').draggable=false;
$('box').onpointerdown=e=>{from=e.clientX;moved=false};
$('box').onpointerup=e=>{const d=from-e.clientX;if(e.target.closest('#thumbs')||Math.abs(d)<=40)return;moved=true;big(at+(d>0?1:-1))};
$('box').onclick=e=>{if(!moved&&!e.target.closest('#thumbs'))$('box').close();moved=false};
$('box').onclose=pick;
addEventListener('keydown',e=>{if($('box').open&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))big(at+(e.key==='ArrowRight'?1:-1))});
function card(m){
  const a=el('article'),p=el('div','','paper');a.append(p);p.append(el('h2',m.title));
  const imgs=(m.images||(m.type==='image'?[m.src]:[])).filter(safe);
  if(imgs.length)p.append(...stack(imgs,m.title));
  if(m.type==='video'&&safe(m.src))p.append(...player(m.src));
  p.append(el('p',m.text),el('small',[m.location,mmDate(m.isoDate)].filter(Boolean).join(', '),'meta'));
  return a;
}
const SIZE=3;
let queue=[],shown=0,run=0;
const end=el('div');end.id='more';end.append(el('span','♥','spin'));$('list').after(end);
// ပုံအားလုံး download ပြီးမှ ပြခြင်း၊ video ကို သူ့ loading အဝိုင်းနှင့် ဆက်ဖွင့်မည် (အများဆုံး ၉၀ စက္ကန့်)
function ready(cards,progress){
  const jobs=[];
  cards.forEach(a=>{
    a.querySelectorAll('.stack img').forEach(i=>jobs.push(new Promise(ok=>{
      i.loading='eager';if(i.complete)return ok();i.onload=i.onerror=ok})));
  });
  let done=0;
  jobs.forEach(j=>j.then(()=>progress&&progress(Math.round(++done/jobs.length*100))));
  return Promise.race([Promise.all(jobs),new Promise(ok=>setTimeout(ok,90000))]);
}
let busy=0;
async function more(progress){
  const id=run;
  if(busy===id)return;
  busy=id;
  const cards=queue.slice(shown,shown+SIZE).map(card);
  await ready(cards,progress);
  if(id!==run)return;
  shown+=cards.length;$('list').append(...cards);busy=0;pick();
}
const bottom=new IntersectionObserver(es=>{
  if(!es[0].isIntersecting||$('list').hidden||!$('splash').hidden||shown>=queue.length)return;
  if(busy===run)return;
  end.className='loading';
  more().then(()=>{end.className='';bottom.unobserve(end);bottom.observe(end)});
},{rootMargin:'800px'});
async function render(){
  const id=++run;
  $('splash').hidden=false;$('splash').className='loading blur progress';
  const ring=n=>$('splash').style.setProperty('--p',n);ring(0);
  const since=Date.now();end.className='';
  await loaded;
  if(id!==run)return;
  timers.forEach(clearInterval);timers=[];watch.disconnect();onscreen.disconnect();active=null;
  const k=$('month').value;
  queue=posts.filter(m=>!k||m.isoDate.startsWith(k)).sort((a,b)=>(newest?-1:1)*(a.isoDate.localeCompare(b.isoDate)||posts.indexOf(a)-posts.indexOf(b)));
  shown=0;$('list').replaceChildren();
  if(!queue.length)$('list').append(el('p',failed?'Could not load. Check your connection and try again.':'No memories yet.'));
  await more(n=>{if(id===run)ring(n)});
  // အဝိုင်းပြည့်တာ မြင်ရအောင် ခဏစောင့်ခြင်း
  await new Promise(ok=>setTimeout(ok,Math.max(300,700-(Date.now()-since))));
  if(id===run)ring(100);
  if(id!==run)return;
  $('splash').hidden=true;$('mem').hidden=$('list').hidden=false;
  bottom.unobserve(end);bottom.observe(end);pick();
}
$('month').onchange=render;
$('order').onclick=()=>{newest=!newest;$('order').textContent=newest?'Newest first':'Oldest first';render()};
let failed=false;
const loaded=fetch('data.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
  posts=d;
  const keys=[...new Set(d.map(m=>m.isoDate.slice(0,7)))].sort().reverse();
  $('month').append(new Option('All months',''),...keys.map(k=>new Option(mmDate(k+'-01').replace(/^\S+ /,''),k)));
}).catch(()=>{failed=true});
document.querySelector('.go').onclick=async e=>{
  e.preventDefault();
  if($('list').hidden)await render();
  $('mem').scrollIntoView();
};
['contextmenu','dragstart'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest('img,video'))e.preventDefault()}));
// စဝင်ချိန် loading
const started=Date.now();
addEventListener('load',()=>setTimeout(()=>$('splash').hidden=true,Math.max(0,900-(Date.now()-started))));
