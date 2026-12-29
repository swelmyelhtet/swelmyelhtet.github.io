const $=id=>document.getElementById(id);
const API='https://api.github.com/repos/swelmyelhtet/swelmyelhtet.github.io';
const now=new Date();$('date').value=new Date(now-now.getTimezoneOffset()*6e4).toISOString().slice(0,10);
async function gh(path,body,method=body?'POST':'GET'){
  const r=await fetch(API+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+$('token').value.trim(),Accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)});
  if(!r.ok)throw new Error(r.status===401||r.status===403?'Wrong token or not enough permission':'Upload failed ('+r.status+'), please try again');
  return r.json();
}
// ပုံကို ချုံ့ပြီး GPS တည်နေရာ အချက်အလက် ဖယ်ရှားခြင်း
async function shrink(file){
  const img=await createImageBitmap(file),s=Math.min(1,1600/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',.82));
}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
// ရက်စွဲကို English ဖြင့်
const mmDate=iso=>{const [y,m,d]=iso.split('-').map(Number);
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  return d+' '+months[m-1]+' '+y};
const say=t=>$('status').textContent=t;
// video ကို 854px အထိ ချုံ့ခြင်း (video ကြာချိန်အတိုင်း အချိန်ယူသည်)
function prepare(file){
  const v=document.createElement('video'),ac=new AudioContext();
  v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(file);
  const out=ac.createMediaStreamDestination();ac.createMediaElementSource(v).connect(out);
  const ready=new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('This browser cannot open that video'))});
  v.style.cssText='position:fixed;width:2px;height:2px;opacity:0;bottom:0';document.body.append(v);
  v.play().catch(()=>{});v.pause();ac.resume(); // ဖုန်းမှာ နောက်မှ ဖွင့်နိုင်ရန်
  return {v,ac,out,ready};
}
async function compress({v,ac,out,ready}){
  await ready;
  if(!(v.duration<=180))throw new Error('Videos must be 3 minutes or shorter');
  const s=Math.min(1,854/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');
  c.width=Math.round(v.videoWidth*s/2)*2;c.height=Math.round(v.videoHeight*s/2)*2;
  const g=c.getContext('2d'),stream=c.captureStream(24);
  out.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const type=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:Math.min(900000,Math.floor(16e7/v.duration)),audioBitsPerSecond:64000});
  const parts=[];rec.ondataavailable=e=>parts.push(e.data);
  const stopped=new Promise(ok=>rec.onstop=ok);
  await ac.resume();v.currentTime=0;rec.start(1000);await v.play();
  let last=-1,stuck=0;
  const draw=setInterval(()=>{g.drawImage(v,0,0,c.width,c.height);stuck=v.currentTime===last?stuck+1:0;last=v.currentTime;if(stuck>300)v.onerror();say('Compressing video '+Math.round(v.currentTime/v.duration*100)+'% (keep the screen on)')},42);
  try{
    await new Promise((ok,no)=>{v.onended=ok;v.onerror=()=>no(new Error('Could not compress the video, try another browser'));document.onvisibilitychange=()=>document.hidden&&no(new Error('You left the page while compressing, please post again'))});
  }finally{clearInterval(draw);document.onvisibilitychange=null;v.pause();rec.stop();ac.close();v.remove()}
  await stopped;
  const blob=new Blob(parts,{type:type.split(';')[0]});
  if(blob.size>25e6)throw new Error('Still too large after compressing, please trim the video');
  return blob;
}
$('send').onclick=async()=>{
  const files=[...$('files').files],video=files.some(f=>f.type.startsWith('video/'));
  const [date,location,title,text]=['date','loc','title','text'].map(i=>$(i).value.trim());
  if(!date||!title||!$('token').value)return say('Please fill in date, title and token');
  if(files.length>10||(video&&(files.length>1||files[0].size>500e6)))return say('Choose up to 10 photos, or 1 video under 500MB');
  $('send').disabled=true;
  try{
    const job=video&&prepare(files[0]);
    const clip=job&&await compress(job);
    const branch=(await gh('')).default_branch;
    const head=(await gh('/git/ref/heads/'+branch)).object.sha;
    const base=(await gh('/git/commits/'+head)).tree.sha;
    const tree=[],paths=[];
    for(const [i,f] of files.entries()){
      say('Uploading file '+(i+1)+'/'+files.length);
      const blob=await gh('/git/blobs',{content:await b64(video?clip:await shrink(f).catch(()=>{throw new Error('Cannot read "'+f.name+'". Save it as JPG or PNG, then post again.')})),encoding:'base64'});
      const path='assets/'+(video?'vid_':'img_')+(Date.now()+i)+(video?(clip.type==='video/mp4'?'.mp4':'.webm'):'.jpg');
      paths.push(path);tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
    }
    const meta=await gh('/contents/data.json?ref='+head);
    const file=await gh('/git/blobs/'+meta.sha); // 1MB ကျော်လည်း ဖတ်နိုင်ရန်
    const list=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\n/g,'')),c=>c.charCodeAt(0))));
    const post={date:mmDate(date),isoDate:date,location,title,text,type:video?'video':paths.length?'carousel':'text'};
    if(video)post.src=paths[0];else if(paths.length)post.images=paths;
    list.push(post);
    tree.push({path:'data.json',mode:'100644',type:'blob',content:JSON.stringify(list,null,2)});
    const t=await gh('/git/trees',{base_tree:base,tree});
    const commit=await gh('/git/commits',{message:'Add memory',tree:t.sha,parents:[head]});
    await gh('/git/refs/heads/'+branch,{sha:commit.sha},'PATCH');
    say('Posted. It will appear on the site in 1-2 minutes.');
    $('title').value=$('text').value=$('files').value='';
  }catch(e){say(e.message)}
  $('send').disabled=false;
};
