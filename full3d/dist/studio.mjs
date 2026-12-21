import {sound} from './sound.mjs'
import {inspection,expressions,vowels,joints} from './inspect25.mjs'
import {entity,record,placement} from './world/artwork.mjs'
import {softwareRenderer} from './world/cpu.mjs'
import {T,V,group} from './world/parts.mjs'
import {bike} from './world/rider.mjs'
import * as holo from './world/holo.mjs'
import {scene} from './world/scene.mjs'
import {hud,portrait} from './world/hud.mjs'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {cards} from './core/presentation.mjs'

import {names,queue} from './core/display.mjs'

const riding={ride:'Riding idle',acceleration:'Acceleration',brake:'Braking',corner:'Cornering'}
const actions={...riding,start:'Starting grid',select:'Select card',normal:'Normal summon',special:'Special summon',spell:'Spell',trap:'Trap',handtrap:'Hand trap',chain:'Chain response',turn:'Turn transition',draw:'Draw',activate:'Activation',synchro:'Synchro',fusion:'Fusion',xyz:'Xyz',ritual:'Ritual',pendulum:'Pendulum',link:'Link',attack:'Attack command',negate:'Negation',damage:'Impact',victory:'Victory',defeat:'Defeat'}
const duration=action=>action==='ride'?4:action in riding?3:action==='draw'?1.5:2.6
const clamp=T.MathUtils.clamp
const lightPlans={
 circuit:[0xfff3ed,1.85,0xdeeaff,0xa989e2,1.55,0x77eaff,2.15],
 neutral:[0xffffff,1.6,0xffffff,0xb5c0d3,1.35,0xffffff,.7],
 rim:[0xaea4e1,.94,0x83bbff,0x56269c,.72,0xe143ff,3.4]
}
const loadFile=async path=>(await new GLTFLoader().loadAsync(path)).scene
const isRider=k=>k==='y'||k==='a'
function meshData(root){
 const materials=new Set(),bones=new Set(),stats={triangles:0,meshes:0,bones:0,lods:1}
 root.traverseVisible(m=>{
  if(m.isLOD)stats.lods=Math.max(stats.lods,m.levels.length)
  if(m.isBone)bones.add(m)
  if(!m.isMesh)return
  stats.meshes++
  stats.triangles+=Math.floor((m.geometry.index||m.geometry.attributes.position).count/3)
  for(const mat of [m.material].flat())materials.add(mat)
 })
 stats.bones=bones.size
 return {...stats,materials:[...materials]}
}
export function createStudio(canvas,width,height,load=loadFile){
 const cpu=load===loadFile&&!canvas.getContext('webgl2',{antialias:true,alpha:true})
 const renderer=cpu?softwareRenderer(canvas):new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:load!==loadFile})
 const root=new T.Scene(),camera=new T.PerspectiveCamera(35,width/height,.01,130)
 const key=new T.DirectionalLight(),fill=new T.HemisphereLight(),rim=new T.DirectionalLight()
 key.position.set(2,5,4);rim.position.set(-4,2,-6)
 root.add(key,fill,rim)
 function lighting(plan,keyGain=1,rimGain=1){
  const [k,ki,f,g,fi,r,ri]=lightPlans[plan]
  key.color.setHex(k);fill.color.setHex(f);fill.groundColor.setHex(g);rim.color.setHex(r)
  key.intensity=ki*keyGain;fill.intensity=fi;rim.intensity=ri*rimGain
 }
 lighting('circuit')
 const floor=new T.GridHelper(36,90,0x6192c4,0x548bbf)
 floor.material.transparent=true;floor.material.opacity=.22;floor.material.depthWrite=false
 root.add(floor)
 const scaleRing=new T.Mesh(new T.RingGeometry(1.43,1.44,128),new T.MeshBasicMaterial({color:0x55d9ed,transparent:true,opacity:.67,side:T.DoubleSide}))
 scaleRing.rotation.x=-Math.PI/2;scaleRing.position.y=.002;root.add(scaleRing)
 let current,helper,subject,frame='three',yaw,pitch,zoom,revision=0
 const stock=new Map(),tools=inspection(root)
 let lastError=null
 function preset(view){
  frame=view
  yaw=({three:.72,front:0,side:Math.PI/2,rear:Math.PI,face:.32,grip:1.34,boot:1.48,fork:1.12})[view]||0
  pitch=view==='face'?.04:view==='three'?.19:.09;zoom=1
 }
 function orbit(dx,dy,mag=1){
  yaw+=dx;pitch=clamp(pitch+dy,-1.41,1.41);zoom=clamp(zoom*mag,.21,3.3)
 }
 function resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 resize(width,height)
 function release(){
  tools.clear()
  if(helper){helper.removeFromParent();helper.dispose();helper=null}
  if(!current)return
  current.object.removeFromParent()
  if(!current.rider)current.model.dispose()
  current=null
 }
 async function select(id,paint=id,level=0,keepView=false,source=false){
  const ticket=++revision
  release()
  subject=id
  const rider=isRider(id)
  if(rider){
   const code=id+paint+(source?'source':'runtime')
   if(!stock.has(code)){
    // Keep each source/runtime mount separate. Do not share skeletons.
    const model=await load('models/'+(id==='y'?'Yukira_v8':'yuji-rider')+'.glb')
    if(ticket!==revision)return
    const mount=group(null),unit=bike(mount,id,id!==paint)
    for(const part of unit.body.children.filter(c=>c.isGroup))holo.bake(part)
    holo.bake(unit.body)
    const chassis=unit.body.getObjectByName('Suspended chassis')||unit.body
    unit.body.userData.performance25=chassis.userData.performance25={original:source}
    unit.bind(model)
    stock.set(code,{object:mount,mount:chassis,rider,unit,model,head:model.getObjectByName('Character1_Head')})
   }
   current=stock.get(code)
   current.model.visible=true
   helper=new T.SkeletonHelper(current.model)
   helper.material.depthTest=false;helper.renderOrder=100;helper.visible=false;root.add(helper)
  }else{
   const model=entity({key:id,face:true,controller:'y'},level===1)
   await model.ready
   if(ticket!==revision){model.dispose();return}
   const object=group(null)
   object.add(model.root)
   current={object,model,level,rider:false}
  }
  root.add(current.object)
  floor.visible=scaleRing.visible=rider
  if(!keepView)preset(rider?'three':'front')
  return inspect()
 }
 function inspect({wire=false,skeleton=false,bikeOnly=false}={}){
  if(!current)return
  if(current.rider)current.model.visible=!bikeOnly
  if(helper)helper.visible=skeleton&&!bikeOnly
  const info=meshData(current.object)
  info.pivots=helper?.userData.pivots||0
  if(!current.rider){info.level=current.level;info.art=current.model.loaded?current.model.rec.tier:'C'}
  for(const material of info.materials)material.wireframe=wire
  return info
 }
 function draw(action,progress,options={}){
  if(!current)return
  const {rider,model,head,unit}=current,hero=subject==='stardust'
  const p=clamp(progress,0,1),t=p*duration(action),s=Math.sin(p*Math.PI)
  tools.clear();lastError=null
  if(rider){
   const performance=unit.body.userData.performance25
   Object.assign(performance,{eyeTarget:options.eyeTarget||'auto',expression:options.expression||'auto',viseme:options.viseme||'auto',strength:options.strength??1})
   const speed=action==='acceleration'?4+55*p:action==='brake'?59*(1-p):36
   const bank=action==='corner'?Math.sin(p*2*Math.PI)*.37:0,pose=action in riding?0:s
   unit.update(t,0,speed,bank,pose,action,p)
   if(options.contacts&&model.visible&&!cpu)lastError=tools.contacts(current,action,p,t,pose,bank,speed,subject)
  }else{
   const thrust=action==='attack'?s*s:0
   const reveal=action==='reveal'?p:action==='dissolve'||action==='banish'?1-p:1
   model.update(t,reveal,['attack','hit','activate'].includes(action)?s:0,options)
   model.root.position.set(thrust*.37,1.2+(action==='idle'?.05*Math.sin(p*Math.PI*2):0),thrust*.39)
   model.root.scale.setScalar(Math.min(3.6*camera.aspect,2.05/model.height)*(options.scale||1)*(1+thrust*.07))
  }
  if(helper?.visible)helper.refresh?.()
  const face=frame==='face'&&head&&model.visible!==false
  const target=face?head.getWorldPosition(V()):V(0,rider?(model.visible?.68:.49):1.2,0)
  if(face&&rider){target.y+=.095;target.z+=.04}
  const detail=rider&&({grip:[.29,1.032,.293,.49],boot:[.254,.298,-.232,.61],fork:[.12,.39,.743,1.09]})[frame]
  if(detail)unit.body.localToWorld(target.set(...detail.slice(0,3)))
  const wide=clamp(1/camera.aspect,.6,3)
  const dist=zoom*(detail?detail[3]*Math.max(1,wide):face?(hero?4.3:1.04)*Math.max(1,wide):rider?Math.max(4.25,4.45*wide):Math.max(5.16,6.2*wide))
  camera.position.setFromSphericalCoords(dist,Math.PI/2-pitch,yaw).add(target)
  camera.lookAt(target)
  if(!rider){
   model.root.quaternion.copy(camera.quaternion)
   model.root.rotateZ(action==='hit'?s*.13:action==='defense'?-.17:action==='banish'?p*.55:0)
  }
  if(cpu)renderer.render(root,camera)
  else tools.render(current,options,()=>renderer.render(root,camera))
  return renderer.info.render
 }
 return {contacts:()=>lastError,cpu,select,inspect,preset,orbit,lighting,resize,draw,camera,root,renderer}
}

// Observe a real, independent AI duel. A failed or negated attempt is never a preview.
export async function findEvent(kind,cancelled=()=>false,tempo="Full"){
 const w=new Worker('./core/mr5-worker.mjs',{type:'module'})
 let timer
 try{return await new Promise((resolve,reject)=>{
  timer=setInterval(()=>{if(cancelled())resolve(null)},150)
  w.onmessage=({data})=>data.sample?resolve(data.sample):reject(Error(data.error))
  w.onerror=()=>reject(Error('MR5 Worker unavailable'))
  w.postMessage({preview:kind,tempo,seed:Number($('sampleSeed').value)||1})
 })}finally{clearInterval(timer);w.terminate()}
}
import {faces} from './world/portraits.mjs'
const $=id=>document.getElementById(id)
const show=(tag,yes)=>$(tag).hidden=!yes
function status(text=''){
 $('message').textContent=text
 show('message',!!text)
}
function choices(el,options){
 const previous=el.value
 el.replaceChildren(...Object.entries(options).map(([id,name])=>new Option(name,id)))
 if(Object.hasOwn(options,previous))el.value=previous
}
function pressed(selector,current){
 for(const node of document.querySelectorAll(selector))node.setAttribute('aria-pressed',String(Object.values(node.dataset).includes(current)))
}
async function getArt(){
 const images={}
 async function image(file){
  const im=new Image()
  im.src='art/'+file
  await im.decode()
  return im
 }
 await Promise.allSettled([
  image('atlas.webp').then(im=>images.atlas=im),
  image('command23.png').then(im=>images.command=im),
  ...['y','a'].flatMap(seat=>{
   const name=seat==='y'?'Yukira':'Agoni'
   return [
    image(name+'-front.png').then(im=>images[seat]=portrait(im)),
    image(name+'-faces.png').then(sheet=>faces(images,seat,sheet))
   ]
  })
 ])
 return images
}
function start(){
 const canvas=$('studio'),viewport=$('viewport'),clip=$('animation'),range=$('scrub')
 for(const [id,names] of [['expression',expressions],['viseme',vowels],['gaze',['auto','road','card','opponent','materials','hologram','attack','left','right','up','down']],['bone',joints]]){
  choices($(id),Object.fromEntries(names.map(k=>[k,k.charAt(0).toUpperCase()+k.slice(1)])))
 }
 $('bone').value='LeftHand'
 const studio=createStudio(canvas,1,1),ctx=$('overlay').getContext('2d')
 let artwork,images
 let mode='rider',world,sample,ready=false,playing=true,loop=true,dirty=true,token=0,lastTime=0,elapsed=0,frames=120,width=0,height=0
 function resize(){
  const density=Math.min(1.65,devicePixelRatio,1800/viewport.clientWidth)
  width=Math.max(1,Math.round(viewport.clientWidth*density));height=Math.max(1,Math.round(viewport.clientHeight*density))
  studio.resize(width,height);world?.resize(width,height);dirty=true
 }
 new ResizeObserver(resize).observe(viewport);resize()
 const review=sound({music:0,ambience:0,sfx:.55})
 function syncScore(){
  review.skip()
  if(sample&&playing&&$('score').checked){
   review.start()
   review.play(sample.fx.event,sample.fx.duration/(+$('speed').value||1),elapsed/frames)
  }
 }
 $('score').onchange=syncScore
 $('speed').addEventListener('change',syncScore)
 $('shot').onchange=()=>{play(false);elapsed=frames*+$('shot').value;dirty=true}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&sample)play(false)})
 function play(value){
  playing=value
  if(playing&&elapsed>=frames)elapsed=0
  syncScore()
  $('play').textContent=playing?'Pause':'Play'
 }
 function timeline(seconds){
  frames=range.max=Math.round(seconds*30)
  elapsed=0;dirty=true
 }
 function setView(id){studio.preset(id);pressed('[data-view]',id);dirty=true}
 function orbit(...args){studio.orbit(...args);pressed('[data-view]','');dirty=true}
 function refresh(){
  const isolated=mode==='rider'&&$('bikeOnly').checked
  const data=studio.inspect({wire:$('wire').checked,skeleton:$('rig').checked,bikeOnly:isolated})
  if(!data)return
  show('performance',!isolated);show('shading',mode==='rider'&&!studio.cpu)
  $('contact').disabled=studio.cpu
  const weights=$('pass').querySelector('option[value=weights]')
  weights.disabled=isolated
  if(isolated&&$('pass').value==='weights')$('pass').value='beauty'
  show('bonePick',$('pass').value==='weights')
  choices($('material'),{'':'All materials',...Object.fromEntries(data.materials.map((m,i)=>[m.uuid,(i+1)+' · '+(m.name||m.type.replace('Mesh','').replace('Material',''))+(m.color?' · #'+m.color.getHexString():'')]))})
  const stats={Triangles:data.triangles,Meshes:data.meshes,...(data.pivots?{Pivots:data.pivots}:{Bones:data.bones}),Materials:data.materials.length,'Detail':data.level!==undefined?'Tier '+data.art+' · '+(data.level?'Mobile':'Full'):data.lods===1?'Single level':data.lods+' levels'}
  $('stats').replaceChildren(...Object.entries(stats).map(([k,v])=>{
   const pair=document.createElement('div')
   for(const [tag,text] of [['dt',k],['dd',v.toLocaleString()]]){const cell=document.createElement(tag);cell.textContent=text;pair.append(cell)}
   return pair
  }))
  $('materials').replaceChildren(...data.materials.map(m=>{
   const row=document.createElement('li')
   row.textContent=[m.name||m.type.replace('Mesh','').replace('Material',''),m.color?'#'+m.color.getHexString():'',m.map?.image?.width?m.map.image.width+'×'+m.map.image.height:''].filter(Boolean).join(' · ')
   return row
  }))
  $('wire').disabled=studio.cpu;$('lights').disabled=studio.cpu; $('rig').disabled=studio.cpu||!(data.bones||data.pivots)
  $('rigLabel').textContent=data.pivots?'Pivots':'Skeleton'
  for(const v of ['grip','boot','fork'])document.querySelector('[data-view='+v+']').hidden=mode==='monster'
  document.querySelector('[data-view=face]').disabled=isolated||mode==='monster'
  dirty=true
 }
 function clips(){
  const rider=mode==='rider',isolate=rider&&$('bikeOnly').checked
  choices(clip,rider?(isolate?riding:actions):{idle:'Idle',reveal:'Materialization',activate:'Effect pulse',attack:'Attack motion',hit:'Hit reaction',defense:'Defense',banish:'Banish',dissolve:'Dissolve'})
  $('title').textContent=rider?(isolate?$('motorcycle').selectedOptions[0].text:names[$('character').value]):cards[$('monster').value].name
  $('subtitle').textContent=(rider?'Runtime rig':'Artwork • '+record($('monster').value).tier)+ (studio.cpu?'  /  CPU preview  /  ':'  /  ')+clip.selectedOptions[0].text
  timeline(duration(clip.value))
 }
 async function select(keepView=false){
  keepView=keepView===true
  const ticket=++token,rider=mode==='rider',preview=mode==='cinema'
  pressed('[data-mode]',mode)
  for(const el of ['views','subject','caption','studio'])show(el,!preview)
  for(const el of ['simulation','preview'])show(el,preview)
  show('riders',rider);show('monsters',mode==='monster');show('levels',mode==='monster'&&!!record($('monster').value).full);$('plate').hidden=true
  review.skip();ready=false;sample=null;show('overlay',false)
  for(const el of [canvas,$('preview')])el.style.visibility='hidden'
  status(preview?'Simulating legal turns…':'Loading model…')
  try{
   if(preview){
    $('report').textContent=''
    images=await (artwork??=getArt())
    if(ticket!==token)return
    if(!world)world=scene($('preview'),width,height,{cut:true,cpu:studio.cpu,low:studio.cpu||innerWidth<930,flash:.78,tempo:'Full',cityArt:images})
    const [event]=await Promise.all([findEvent($('procedure').value,()=>token!==ticket,$('tempo').value),world.ready])
    if(token!==ticket||!event)return
    event.angle=$('angle').value
    sample=event;show('overlay',$('showHUD').checked)
    const e=event.fx.event
    $('report').textContent=[names[e.player]+' · Turn '+event.view.turn,cards[e.key].name,
      ...(e.materials||[]).map(c=>cards[c.key]?.name+(c.level?' · Lv '+c.level:'')),
      'Seed '+event.seed+'  /  MR5 event '+e.eventId].join('\n')
    timeline(event.fx.duration)
   }else{
    if(!keepView)clips()
    if(!rider){
     const rec=record($('monster').value)
     choices($('channel'),{shader:studio.cpu?'CPU preview':'Live shader',...Object.fromEntries(['full','alpha','emissive','depth'].filter(k=>rec[k]).map(k=>[k,k==='full'?'Transparent artwork':k+' mask']))})
     $('license').textContent='Tier '+rec.tier+' · '+rec.scope+' · '+(rec.depth?'Depth available':'No depth map')
     if(!keepView)resetArt()
     channel()
    }
    await studio.select(rider?$('character').value:$('monster').value,$('motorcycle').value,+$('lod').value,keepView,rider&&$('source').checked)
    if(token!==ticket)return
    refresh();if(!keepView)setView(rider?'three':'front')
   }
   status();ready=true;if(!keepView)play(true);dirty=true
   const activeCanvas=preview?$('preview'):canvas
   activeCanvas.style.visibility='visible'
  }catch(e){if(ticket===token)status('Preview unavailable. '+e.message)}
 }
 function resetArt(){
  const rec=record($('monster').value)
  $('px').value=rec.pivot[0];$('py').value=rec.pivot[1];$('size').value=rec.scale;dirty=true
 }
 const plate=document.createElement('img');plate.id='plate';plate.alt='Artwork inspection';plate.hidden=true;viewport.insertBefore(plate,$('caption'))
 function channel(){
  const rec=record($('monster').value),path=rec[$('channel').value]
  plate.hidden=!path
  if(path)plate.src=path
  dirty=true
 }
 $('channel').onchange=channel;$('resetArt').onclick=()=>{try{placement($('monster').value,null)}catch{}resetArt()}
 $('applyArt').onclick=()=>{
  try{placement($('monster').value,{scale:+$('size').value,pivot:[+$('px').value,+$('py').value]});status('Saved for riding duels on this device.')}
  catch(e){status(e.message)}
 }
 $('tempo').onchange=()=>select()
 $('skip').onclick=()=>{if(!sample)return;play(false);elapsed=frames;dirty=true}
 for(const id of ['size','px','py','side'])$(id).oninput=()=>dirty=true
 $('angle').onchange=()=>{if(sample)sample.angle=$('angle').value;dirty=true}
 const monsters=Object.entries(cards).filter(([,c])=>c.type==='monster')
 choices($('monster'),Object.fromEntries(monsters.map(([k,c])=>[k,(c.code?'MR5 · ':'')+c.name+' · '+record(k).tier])))
 $('lookup').oninput=()=>{
  const q=$('lookup').value.trim().toLowerCase()
  const matches=monsters.filter(([k,c])=>(c.name+' '+(c.cid||'')+' '+k).toLowerCase().includes(q))
  if(!matches.length){$('license').textContent='No matching monster. Showing previous selection.';return}
  choices($('monster'),Object.fromEntries(matches.map(([k,c])=>[k,(c.code?'MR5 · ':'')+c.name+' · '+record(k).tier])));select()
 }
 if(cards.stardust)$('monster').value='stardust'
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;select()}
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view)
 for(const id of ['monster','motorcycle','procedure','sampleSeed'])$(id).onchange=select
 $('character').onchange=()=>{$('motorcycle').value=$('character').value;select()}
 $('lod').onchange=()=>select(true)
 $('newSample').onclick=select
 $('showHUD').onchange=e=>{show('overlay',sample&&e.target.checked);dirty=true}
 $('bikeOnly').onchange=()=>{clips();setView('three');refresh()}
 $('rig').onchange=$('wire').onchange=refresh
 $('source').onchange=()=>select(true)
 for(const id of ['key','rim','lights'])$(id).oninput=()=>{studio.lighting($('lights').value,+$('key').value,+$('rim').value);dirty=true}
 $('pass').onchange=()=>{$('material').value='';refresh()}
 for(const id of ['bone','material','expression','viseme','gaze','strength','contact'])$(id).oninput=()=>{dirty=true}
 clip.onchange=()=>{clips();play(true)}
 $('play').onclick=()=>play(!playing)
 $('loop').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(loop=!loop))
 $('step').onclick=()=>{play(false);elapsed=elapsed>=frames?(loop?0:frames):Math.floor(elapsed)+1;dirty=true}
 range.oninput=()=>{play(false);elapsed=+range.value;dirty=true}
 const contacts=new Map()
 const span=()=>{const [a,b]=contacts.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);contacts.set(e.pointerId,e)}
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>contacts.delete(e.pointerId)
 canvas.onpointermove=e=>{
  const prev=contacts.get(e.pointerId);if(!prev)return
  const pinch=contacts.size>=2?span():0
  contacts.set(e.pointerId,e)
  if(pinch)orbit(0,0,pinch/span())
  else orbit((prev.x-e.x)*.009,(e.y-prev.y)*.009)
 }
 canvas.addEventListener('wheel',e=>{e.preventDefault();orbit(0,0,Math.exp(e.deltaY*.001))},{passive:false})
 canvas.onkeydown=e=>{
  if(/^Arrow/.test(e.key)){e.preventDefault();orbit(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0,e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)}
  if(e.key===' '){e.preventDefault();play(!playing)}
 }
 function tick(now){
  requestAnimationFrame(tick)
  const actual=(now-lastTime)/1000,dt=Math.min(.133,actual);lastTime=now
  if(!ready||document.hidden||(!playing&&!dirty))return
  const delta=playing?dt*+$('speed').value:0
  elapsed=sample&&playing&&$('score').checked?review.progress((elapsed+delta*30)/frames)*frames:elapsed+delta*30
  if(elapsed>=frames&&playing){
   if(loop){elapsed%=frames;syncScore()}
   else {elapsed=frames;play(false)}
  }
  range.value=Math.floor(elapsed)
  $('frame').textContent=range.value+' / '+frames
  const p=elapsed/frames
  try{
   if(sample){
    sample.fx.progress=p;sample.distance=110+p*frames/30*sample.speed/3.6
    sample.previewTime=p*frames/30
    const live=p>=1?{...sample,fx:null}:sample
    world.render(0,live)
    if($('showHUD').checked){ctx.clearRect(0,0,1440,810);hud(ctx,images,live)}
   }else{
    studio.draw(clip.value,p,{seat:$('side').value,pivot:[+$('px').value,+$('py').value],scale:+$('size').value,
      pass:$('pass').value,wire:$('wire').checked,focus:$('material').value,joint:$('bone').value,contacts:$('contact').checked,
      eyeTarget:$('gaze').value,expression:$('expression').value,viseme:$('viseme').value,strength:+$('strength').value})
    const errors=studio.contacts()
    show('errors',!!errors)
    if(errors)$('errors').textContent='IK error (mm)   '+Object.entries(errors).map(([name,v])=>name+' '+v).join('   ·   ')
   }
   const info=(sample?world:studio).renderer.info.render
   $('runtime').textContent=(studio.cpu?'CPU':'WebGL2')+'   /   '+(info.calls??'–')+' draws   /   '+info.triangles.toLocaleString()+' triangles   /   '+(playing?Math.round(actual*1000)+' ms frame':'Paused')
   dirty=false
  }catch(e){ready=false;status('Preview interrupted. '+e.message)}
 }
 for(const surface of [canvas,$('preview')]){
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();play(false);status('Graphics context lost. Waiting for recovery…')})
  surface.addEventListener('webglcontextrestored',()=>{status();dirty=true})
 }
 if(location.hash==='#hologram')mode='monster';if(location.hash==='#summon')mode='cinema';select();requestAnimationFrame(tick)
}
if(globalThis.document?.getElementById?.('studio')){
 try{start()}catch(e){status('Studio could not start. '+e.message)}
}
