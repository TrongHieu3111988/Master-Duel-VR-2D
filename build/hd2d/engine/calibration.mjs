import {Renderer} from './render.mjs';
import {sample} from './timeline.mjs';
import {calibrationReferences} from './rider-art.mjs';

function node(tag,props={}){
 return Object.assign(document.createElement(tag),props);
}

export function calibrationPanel(registry,episode){
 const figures=calibrationReferences(registry);
 const panel=node('article',{className:'asset-card'});
 const direction=node('select',{ariaLabel:'Canonical rider and direction'});
 const clips=node('select',{ariaLabel:'Episode animation clip'});
 for(const [i,x] of figures.entries()){
  direction.append(node('option',{value:i,textContent:(x.owner==='y'?'Yukira':'Agoni')+' · '+x.direction}));
 }
 const choices=[['Starting contact',86],['Focused race',121],['Card activation',143],['Handtrap and reaction',157.82],['Synchro declaration',271.4],['Late pressure',837.4]];
 for(const [i,[title]] of choices.entries())clips.append(node('option',{value:i,textContent:title}));
 const overlay=node('input',{type:'checkbox',checked:true});
 const label=node('label',{textContent:'Anchor and layer overlay'});label.append(overlay);
 const atlas=node('canvas',{width:480,height:360,className:'inspector-canvas'});
 const playback=node('canvas',{width:480,height:270,className:'inspector-canvas'});
 const reference=atlas.getContext('2d'),renderer=new Renderer(playback.getContext('2d'),registry,episode);
 const scrub=node('input',{type:'range',min:0,max:4,step:.025,value:1,ariaLabel:'Clip time'});
 const details=node('p',{className:'note'});
 function render(){
  const f=figures[Number(direction.value)],frame=f.frame,image=registry.image(f.key);
  const k=Math.min(385/frame.w,324/frame.h),left=40,top=15;
  reference.clearRect(0,0,480,360);
  reference.drawImage(image,frame.x,frame.y,frame.w,frame.h,left,top,frame.w*k,frame.h*k);
  if(overlay.checked){
   for(const [name,anchor] of Object.entries(f.anchors)){
    if(!anchor)continue;
    const x=left+anchor[0]*k,y=top+anchor[1]*k;
    reference.strokeStyle=name.includes('Contact')?'#83ffdb':'#ffe48b';
    reference.beginPath();reference.moveTo(x-5,y);reference.lineTo(x+5,y);reference.moveTo(x,y-5);reference.lineTo(x,y+5);reference.stroke();
    reference.fillStyle='#e4f5ff';reference.font='11px sans-serif';reference.fillText(name,x+4,y-5);
   }
   if(f.actorMask){
    reference.strokeStyle='#a598ff';reference.beginPath();
    f.actorMask.forEach(([x,y],i)=>i===0?reference.moveTo(left+x*k,top+y*k):reference.lineTo(left+x*k,top+y*k));
    reference.closePath();reference.stroke();
   }
  }
  const t=choices[Number(clips.value)][1]+Number(scrub.value)-1;
  renderer.draw(sample(episode,t,{hud:false,subtitles:false,debug:overlay.checked,quality:'low'}));
  details.textContent=f.key+' · cel '+(f.index+1)+' · 1.91 m road wheelbase · '+f.precision;
 }
 for(const control of [direction,clips,overlay,scrub])control.oninput=render;
 panel.append(node('h3',{textContent:'Sprite Calibration'}),direction,label,atlas,clips,scrub,playback,details);
 render();
 return panel;
}

export function environmentPanel(renderer,registry,episode){
 const panel=node('article',{className:'asset-card'}),canvas=node('canvas',{width:560,height:315,className:'inspector-canvas'});
 const preview=new Renderer(canvas.getContext('2d'),registry,episode);
 const view=node('select',{ariaLabel:'Environment view'});
 const views=[['Aerial',3.9],['Highway descent',15],['Side tracking',108.5],['Front tracking',127.8],['Sunrise',899]];
 for(const [i,[name]] of views.entries())view.append(node('option',{value:i,textContent:name}));
 const parallax=node('input',{type:'range',min:0,max:1.25,step:.05,value:renderer.opts.environment?.parallax??1,ariaLabel:'Parallax'});
 const water=node('input',{type:'checkbox',checked:renderer.opts.environment?.water!==false});
 const lighting=node('input',{type:'checkbox',checked:renderer.opts.environment?.lighting!==false});
 const time=node('input',{type:'range',min:0,max:4,step:.035,value:1,ariaLabel:'Animation time'});
 function draw(){
  renderer.opts.environment={parallax:Number(parallax.value),water:water.checked,lighting:lighting.checked};
  preview.opts.environment=renderer.opts.environment;
  const t=views[Number(view.value)][1]+Number(time.value)-1;
  preview.draw(sample(episode,t,{quality:'low',hud:false,subtitles:false}));
 }
 for(const x of [view,parallax,water,lighting,time])x.oninput=draw;
 panel.append(node('h3',{textContent:'Environment Layers'}),view);
 for(const [title,input] of [['Parallax',parallax],['Water and city motion',water],['Infrastructure lighting',lighting],['Preview time',time]]){
  const label=node('label',{textContent:title});label.append(input);panel.append(label);
 }
 panel.append(canvas);draw();return panel;
}
