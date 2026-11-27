import {Renderer} from './render.mjs';
import {sample} from './timeline.mjs';
import {calibrationReferences,vehicleGeometry} from './rider-art.mjs';
import {elevationProfiles,canonicalRig,resolveDirectionalSprite} from './directional-sprites.mjs';
import {directedSample} from './presentation.mjs';
import {roadView,projectRider,riderFormation} from './race-space.mjs';

function node(tag,props={}){
 return Object.assign(document.createElement(tag),props);
}

const ownerNames={y:'Yukira',a:'Agoni'};
function labeled(title,field){
 const label=node('label',{textContent:title});label.append(field);return label;
}
function selectOf(choices,ariaLabel){
 const control=node('select',{ariaLabel});
 for(const [value,textContent] of choices)control.append(node('option',{value,textContent}));
 return control;
}
function tuningText(figure){
 return `${figure.key} #${figure.index+1} · ${figure.direction}`;
}

export function calibrationPanel(registry,episode){
 const figures=calibrationReferences(registry);
 const panel=node('article',{className:'asset-card directional-inspector'});
 const owner=selectOf(Object.entries(ownerNames),'Rider');
 const elevation=selectOf(Object.entries(elevationProfiles).map(([key,angle])=>[angle,`${key} · ${angle}°`]),'Camera elevation');
 const angle=node('input',{type:'range',min:-180,max:180,step:.5,value:0,ariaLabel:'Camera azimuth'});
 const clips=[
  ['Straight riding',101.1,'rearY'],['Supporting foot and ready',72.35,'readyA'],
  ['Acceleration',98.6,'rearY'],['Left corner',118.1,'bankLeft'],['Right corner',104.5,'bankRight'],
  ['Card activation · Yukira',143.05,'reverseY'],['Handtrap · Agoni',158,'reverseA'],
  ['Synchro declaration',271.35,'reverseY'],['Realization',837.4,'forced'],['Sunrise',896,'ending']
 ];
 const action=selectOf(clips.map(([name],i)=>[i,name]),'Animation action');
 const scrub=node('input',{type:'range',min:-1,max:2,step:1/24,value:0,ariaLabel:'Animation phase time'});
 const overlay=node('input',{type:'checkbox',checked:true,ariaLabel:'Canonical silhouette and anchors'});
 const atlas=node('canvas',{width:480,height:360,className:'inspector-canvas',ariaLabel:'Directional sprite and anchors'});
 const playback=node('canvas',{width:640,height:360,className:'inspector-canvas',ariaLabel:'Production animation preview'});
 const reference=atlas.getContext('2d'),renderer=new Renderer(playback.getContext('2d'),registry,episode);
 const details=node('p',{className:'note',ariaLive:'polite'});
 const spin=node('button',{textContent:'Play turnaround'});
 const stepBack=node('button',{textContent:'Previous frame'}),stepForward=node('button',{textContent:'Next frame'});
 const links=node('p',{className:'note'});links.append(node('a',{href:'review/v91/',textContent:'Directional contact sheets and camera proof'}));
 let spinning=false;
 function render(){
  const subject=owner.value,elev=Number(elevation.value),azimuth=Number(angle.value);
  const [name,base,camera]=clips[Number(action.value)],t=base+Number(scrub.value);
  const m=directedSample(episode,t,{camera,quality:'low',hud:false,subtitles:false,debug:overlay.checked});
  m.orbit={owner:subject,azimuth,elevation:elev};
  m.view=roadView(m);
  const g=vehicleGeometry(renderer,m,subject,projectRider(m,subject));
  if(!g)return;
  const frame=g.data.frame,image=registry.image(g.key);
  const ref=figures.find(f=>f.key===g.key&&f.index===g.index&&f.owner===subject);
  const k=.62,left=(480-frame.w*k)*.5,top=14;
  reference.clearRect(0,0,480,360);
  reference.drawImage(image,frame.x,frame.y,frame.w,frame.h,left,top,frame.w*k,frame.h*k);
  if(overlay.checked){
   const anchorEntries=ref?Object.entries(ref.anchors):g.contacts.map((point,i)=>[i===0?'rearContact':'frontContact',point]);
   const [x0,y0,x1,y1]=g.data.bounds??[0,0,frame.w,frame.h];
   reference.strokeStyle='#a598ff';
   reference.strokeRect(left+x0*k,top+y0*k,(x1-x0)*k,(y1-y0)*k);
   for(const [anchor,point] of anchorEntries){
    if(!point)continue;
    const x=left+point[0]*k,y=top+point[1]*k;
    reference.strokeStyle=anchor.includes('Contact')?'#83ffdb':'#ffe48b';
    reference.beginPath();reference.moveTo(x-5,y);reference.lineTo(x+5,y);reference.moveTo(x,y-5);reference.lineTo(x,y+5);reference.stroke();
    reference.fillStyle='#e4f5ff';reference.font='11px sans-serif';reference.fillText(anchor,x+4,y-5);
   }
  }
  renderer.draw(m);
  const resolution=resolveDirectionalSprite(subject,{azimuth,elevation:elev});
  details.textContent=`${tuningText(g)} · ${azimuth.toFixed(1)}° requested · ${g.ref.azimuth}° plate · ${g.ref.elevationProfile} · ${name} · ${g.action.kind} at ${Math.round(g.action.phase*100)}% · ${canonicalRig.wheelbase.toFixed(2)} m wheelbase · ${resolution.exact?'registered view':'fallback coverage'}${g.error==null?'':` · ${g.error.toFixed(1)} px far-wheel residual at 1600×900`}`;
 }
 function rotate(timestamp){
  if(!spinning||!panel.isConnected){spinning=false;return;}
  angle.value=((timestamp*.045)%360)-180;render();
  requestAnimationFrame(rotate);
 }
 spin.onclick=()=>{
  spinning=!spinning;spin.textContent=spinning?'Pause turnaround':'Play turnaround';
  if(spinning)requestAnimationFrame(rotate);
 };
 stepBack.onclick=()=>{scrub.stepDown();render();};
 stepForward.onclick=()=>{scrub.stepUp();render();};
 for(const control of [owner,elevation,angle,action,scrub,overlay])control.oninput=render;
 panel.append(node('h3',{textContent:'Directional Sprite Lab'}),labeled('Rider',owner),
  labeled('Camera azimuth',angle),labeled('Camera elevation',elevation),labeled('Action',action),
  labeled('Frame time',scrub),spin,stepBack,stepForward,labeled('Silhouette and anchors',overlay),details,atlas,playback,links);
 render();
 return panel;
}

export function goldenCameraPanel(registry,episode,openEpisode){
 const pane=node('article',{className:'asset-card golden-camera'});
 const select=selectOf([['goldenFirst','First Player Golden Reference'],['goldenSecond','Second Player Golden Reference']],'Golden Reference');
 const board=node('canvas',{width:800,height:450,className:'inspector-canvas',ariaLabel:'Golden camera production render'});
 const concept=node('img',{alt:'Owner Golden Reference',loading:'lazy'});
 const figures=node('div',{className:'golden-pair'});figures.append(concept,board);
 const metrics=node('pre');
 const time=node('input',{type:'range',min:183,max:192,step:.0416667,value:187,ariaLabel:'Compare timeline time'});
 const projection=node('input',{type:'checkbox',ariaLabel:'Show road tangent and wheel contacts'});
 const play=node('button',{textContent:'Open this camera in Web Previz'});
 const renderer=new Renderer(board.getContext('2d'),registry,episode);
 function render(){
  const camera=select.value,t=Number(time.value),front=camera==='goldenFirst';
  concept.src=`assets/v91/reference-${front?'first':'second'}.webp`;
  const model=directedSample(episode,t,{camera,hud:false,subtitles:false,quality:'low',debug:projection.checked});
  model.view=roadView(model);renderer.draw(model);
  const {y,a}=riderFormation(model);
  const riders=['y','a'].map(owner=>{
   const p=projectRider(model,owner),g=vehicleGeometry(renderer,model,owner,p);
   return `${ownerNames[owner]}  ·  heading ${g.heading.heading.map(n=>n.toFixed(2)).join(' / ')}  ·  ${g.heading.spriteAzimuth.toFixed(1)}° view → ${g.ref.azimuth}° plate  ·  depth ${p.depth.toFixed(1)} m`;
  });
  const p=projectRider(model,'y'),q=projectRider(model,'a');
  metrics.textContent=[front?'Ahead of formation · reverse tracking':'Behind formation · chase preview',
   ...riders,`World lead ${(y.z-a.z).toFixed(2)} m  ·  screen separation ${Math.hypot(q.x-p.x,q.y-p.y).toFixed(0)} px`].join('\n');
 }
 for(const control of [select,time,projection])control.oninput=render;
 play.onclick=()=>openEpisode(Number(time.value),select.value);
 pane.append(node('h3',{textContent:'Golden Reference comparison'}),select,labeled('Episode time',time),
  labeled('Road and wheel guides',projection),figures,metrics,play,
  node('p',{className:'note',textContent:'Both previews use the same Episode 01 timeline, lanes, and riders. The second composition changes only the camera.'}));
 render();
 return pane;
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
