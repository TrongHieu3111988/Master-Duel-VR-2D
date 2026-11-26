export function inspectAtlas(registry,key){
 const node=(name,value)=>Object.assign(document.createElement(name),value);
 const meta=registry.metadata.get(key);
 const image=registry.image(key);
 if(!meta||!image)return null;
 const panel=node('article',{className:'asset-card'});
 const canvas=node('canvas',{width:480,height:420,className:'inspector-canvas'});
 const ctx=canvas.getContext('2d');
 const info=node('p',{className:'note'});
 const controls=node('div',{className:'studio-row'});
 const slider=node('input',{type:'range',min:0,max:meta.frames.length-1,value:0,ariaLabel:'Frame'});
 const toggle=node('button',{textContent:'Play frames'});
 const speed=node('select',{ariaLabel:'Playback speed'});
 for(const value of [.5,1,2])speed.append(node('option',{value,textContent:value+'×',selected:value===1}));
 const pivots=['X','Y'].map(axis=>{
  const label=node('label',{textContent:'Pivot '+axis});
  const input=node('input',{type:'number',step:1,ariaLabel:'Pivot '+axis});
  label.append(input);
  return [label,input];
 });
 let index=0,timer=0;
 function draw(){
  const item=meta.frames[index],f=item.frame;
  ctx.clearRect(0,0,480,420);
  const k=Math.min(418/f.w,380/f.h),x=(480-f.w*k)/2,y=(420-f.h*k)/2;
  ctx.drawImage(image,f.x,f.y,f.w,f.h,x,y,f.w*k,f.h*k);
  const [px,py]=item.pivot;
  const [bx,by,bw,bh]=item.bounds;
  ctx.strokeStyle='#bd98ff88';
  ctx.strokeRect(x+bx*k,y+by*k,(bw-bx)*k,(bh-by)*k);
  ctx.strokeStyle='#83fff6';
  ctx.beginPath();
  ctx.moveTo(x+px*k-10,y+py*k);
  ctx.lineTo(x+px*k+10,y+py*k);
  ctx.moveTo(x+px*k,y+py*k-10);
  ctx.lineTo(x+px*k,y+py*k+10);
  ctx.stroke();
  for(const [i,[,input]] of pivots.entries()){
   input.value=item.pivot[i];input.min=0;input.max=i===0?f.w:f.h;
  }
  slider.value=index;
  info.textContent=[item.profile,item.category,item.pose,`Frame ${index+1}/${meta.frames.length}`,item.lighting,item.approval].filter(Boolean).join(' · ');
 }
 function halt(){
  clearInterval(timer);timer=0;toggle.textContent='Play frames';
 }
 function play(){
  if(timer){halt();return;}
  toggle.textContent='Pause frames';
  timer=setInterval(()=>{
   if(!panel.isConnected||panel.closest('[hidden]')){halt();return;}
   index=(index+1)%meta.frames.length;
   draw();
  },1000/(8*Number(speed.value)));
 }
 slider.oninput=()=>{index=Number(slider.value);draw();};
 toggle.onclick=play;
 speed.onchange=()=>{if(timer){halt();play();}};
 for(const [i,[,input]] of pivots.entries())input.onchange=()=>{
  const n=input.valueAsNumber;
  if(Number.isFinite(n))meta.frames[index].pivot[i]=Math.max(0,Math.min(Number(input.max),n));
  draw();
 };
 controls.append(toggle,speed,slider);
 panel.append(node('h3',{textContent:key.replaceAll('-',' ')}),canvas,controls,...pivots.map(([label])=>label),info);
 draw();
 return panel;
}
