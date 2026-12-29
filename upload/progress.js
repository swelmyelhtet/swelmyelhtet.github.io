// admin.js ၏ status စာကို ကြည့်ပြီး ရာခိုင်နှုန်း ပြခြင်း
(()=>{
const $=id=>document.getElementById(id);
let now=0,timer,video=false;
const set=n=>{now=Math.max(now,Math.min(100,Math.round(n)));$('ring').style.setProperty('--p',now);$('pct').textContent=now+'%'};

new MutationObserver(()=>{
  if($('send').disabled){           // တင်ခြင်း စတင်
    now=0;set(1);$('up').hidden=false;
    video=[...$('files').files].some(f=>f.type.startsWith('video/'));
    clearInterval(timer);
    timer=setInterval(()=>{if(now<97)set(now+1)},1500);
  }else{                            // ပြီးသွား သို့မဟုတ် error
    clearInterval(timer);
    const ok=$('status').textContent.startsWith('Posted');
    if(ok)set(100);
    setTimeout(()=>{$('up').hidden=true},ok?1000:0);
  }
}).observe($('send'),{attributes:true,attributeFilter:['disabled']});

new MutationObserver(()=>{
  const t=$('status').textContent;
  $('upmsg').textContent=t;
  let m;
  if(m=t.match(/Compressing video (\d+)%/))set(m[1]*.7);
  else if(m=t.match(/Uploading file (\d+)\/(\d+)/)){
    const base=video?70:5;
    set(base+(m[1]-1)/m[2]*(92-base));
  }
}).observe($('status'),{childList:true});
})();
