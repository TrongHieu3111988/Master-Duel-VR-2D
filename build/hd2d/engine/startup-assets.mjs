export function withinDeadline(task,ms,label,onTimeout=()=>{}){
 let timer;
 const limit=new Promise((_,reject)=>{
  timer=setTimeout(()=>{
   onTimeout();
   reject(new Error(label+' timed out'));
  },ms);
 });
 return Promise.race([Promise.resolve().then(task),limit]).finally(()=>clearTimeout(timer));
}

function request(path,kind,read){
 const controller=new AbortController();
 return withinDeadline(async ()=>{
  const response=await fetch(path,{signal:controller.signal,credentials:'same-origin',redirect:'error'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const type=response.headers.get('content-type')??'';
  if(type.includes('text/html'))throw new Error('Received an HTML page instead of '+kind);
  return read(response);
 },12000,kind,()=>controller.abort());
}

export function readStartupJSON(path){
 return request(path,'JSON',response=>response.json()).catch(error=>{
  throw new Error(path+' · '+error.message);
 });
}

export async function loadStartupImage(path,key){
 const blob=await request(path,'Artwork',response=>response.blob());
 const url=URL.createObjectURL(blob),image=new Image();
 try{
  image.src=url;
  await withinDeadline(()=>image.decode(),5000,'Image decode',()=>image.removeAttribute('src'));
  if(!image.naturalWidth)throw new Error('Image contains no pixels');
  if(key.startsWith('front:')&&image.naturalHeight>800&&typeof createImageBitmap==='function'){
   return await withinDeadline(()=>createImageBitmap(image,{resizeWidth:Math.round(image.naturalWidth*720/image.naturalHeight),
    resizeHeight:720,resizeQuality:'high'}),2500,'Card resize').catch(()=>image);
  }
  return image;
 }finally{URL.revokeObjectURL(url);}
}

export function assetStatus(registry,required){
 const region=document.getElementById('asset-delivery');
 const details=document.getElementById('asset-issues');
 const progress=document.getElementById('asset-progress');
 const list=document.getElementById('asset-errors');
 const retry=document.getElementById('asset-retry');
 retry.onclick=()=>registry.retryFailed();
 return ()=>{
  const check=registry.check();
  const complete=required.filter(key=>registry.images.has(key)||check.failures.some(f=>f.key===key)).length;
  const loading=check.pending;
  if(complete<required.length)progress.textContent='Gameplay artwork · '+complete+' / '+required.length;
  else progress.textContent=loading?'Loading requested artwork · '+loading+' remaining':'';
  region.hidden=complete===required.length&&!loading&&!check.failures.length;
  details.hidden=!check.failures.length;
  if(check.failures.length){
   details.querySelector('summary').textContent=check.failures.length+' artwork request'+(check.failures.length===1?'':'s')+' failed';
   list.replaceChildren(...check.failures.slice(0,12).map(({path,error})=>{
    const item=document.createElement('li');item.textContent=path+' · '+error;return item;
   }));
  }
 };
}
