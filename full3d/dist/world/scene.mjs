import {presets,lens,roadGuide} from './lens261.mjs'
import {measure} from './framing26.mjs'
import {station26} from './station26.mjs'
import {optics} from './optics25.mjs'
import {requestArt} from './artwork.mjs'
import {acting,stageSummon,riderBounds} from './direction.mjs'
import {softwareRenderer} from './cpu.mjs'
import {manager,bake,fxColor} from './holo.mjs'
import {T,V,group} from './parts.mjs'
import {bike} from './rider.mjs'
import {city,route} from './city.mjs'
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js'
export function scene(canvas,w,h,settings,loader=async file=>(await new GLTFLoader().loadAsync(file)).scene){
 const renderer=settings.cpu?softwareRenderer(canvas):new T.WebGLRenderer({canvas,antialias:!settings.low,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!settings.capture})
 const post=optics(renderer,settings)
 const root=new T.Scene(),road=route(),camera=new T.PerspectiveCamera(36,w/h,.05,1200)
 const tick=city(root,road,settings.low,settings.cityArt),stage=group(root),riders={y:bike(stage,'y'),a:bike(stage,'a')}
 const updateFx=manager(stage,settings);for(let rider of Object.values(riders)){for(let w of rider.body.children.filter(c=>c.isGroup))bake(w);bake(rider.body)}
 const key=new T.DirectionalLight(0xfff3ed,1.85);key.position.set(2,5,4);root.add(key,new T.HemisphereLight(0xdeeaff,0xa989e2,1.55))
 const rim=new T.DirectionalLight(0x77eaff,2.15);rim.position.set(-4,2,-6);root.add(rim)
 const registry={hero:'loading'}
 const hero=requestArt('stardust',!!settings.low).then(map=>registry.hero=map?'ready':'missing')
 let station
 const ready=Promise.all([hero,station26(root,road,loader,settings.low).then(s=>station=s),...['y','a'].map(async p=>{riders[p].bind(await loader('models/'+(p==='y'?'Yukira_v8':'yuji-rider')+'.glb'))})])
 let width=w,height=h,blend=0,dist=37,Tm=0,dpr=settings.low?.74:1,ms=16
 const resize=(w,h)=>{width=w;height=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)}
 resize(w,h)
 function render(dt,state){
  const {mode='duel',angle='A',speed=0,lane=-1.3,steer=0,gap=5.15,fx=null,view=null,lead='y'}=state
  const title=mode==='title',aerial=mode==='aerial',race=mode==='race',rev=angle==='B',cut=fx?.progress||0
  const v=speed/3.6
  dist=state.distance??(dist+dt*v);Tm=state.previewTime??(Tm+dt)
  const k=road.frame(dist);stage.position.copy(k.p);stage.quaternion.copy(k.q)
  blend=T.MathUtils.lerp(blend,rev?1:0,settings.cut||settings.reduce?1:1-Math.exp(-dt*4))
  const b=blend,alt=lead==='a',near=riders[lead],far=riders[alt?'y':'a']
  near.livery(state.paint);far.livery();far.base.visible=!title
  const rig=settings.rig||presets,track=mode==="duel"
  near.base.position.set(title?0:race?lane:track?T.MathUtils.lerp(rig.A.lane,rig.B.rival,b):lane*(1-2*b),0,0)
  far.base.position.set(title?-1.65:race?1.32:track?T.MathUtils.lerp(rig.A.rival,rig.B.lane,b):.82*(1-2*b),0,title?-2.05:-gap)
  for(const [p,bike] of Object.entries(riders))bike.update(Tm,dt,v,k.bank*1.4+(p===lead?steer:0),...acting(p,fx,state,k.bank))
  let C=V(1.32,1.55,4.82),L=V(-.42,.82,.15)
  const blendC=V(1.78,1.53,-gap-4.66),blendL=V(.22,.84,-gap-.16)
  C.lerp(blendC,b);L.lerp(blendL,b)
  C.x-=Math.sin(b*Math.PI)*6;C.y+=Math.sin(b*Math.PI)*2
  const vfov=track?lens(C,L,b,gap,camera.aspect,rig):0
  if(title){C.set(2.38+.15*Math.sin(Tm*.42),1.24,3.21);L.set(-.52,.83,.57)}
  if(race){C.set(lane-.85,1.68,-4.25);L.set(lane*.83,1.01,1.7)}
  if(aerial){C.set(46,65,-106);L.set(8,32,80)}
  
  if(!title&&!aerial&&!race&&!settings.reduce){
   const pace=Math.min(1,v/55)
   C.y+=pace*(.004*Math.sin(Tm*21)+.003*Math.cos(Tm*37))
   if(fx?.event.type==='turn'){
    const shift=Math.sin(Math.PI*cut)
    C.y+=shift*.36;L.x+=shift*(fx.event.player==='a'?.52:-.44)
   }
  }
  if(mode==='district'){
   const {azimuth=0,elevation=12,radius=22,aim=4}=state
   L.set(state.aimX??0,aim,0);C.set(radius*Math.sin(azimuth),elevation,radius*Math.cos(azimuth))
  }
  const intensity=stageSummon(C,L,fx,b,settings,riders)
  rim.color.setHex(intensity>.01?fx.event.player==='y'?0x95ffda:0xf9a8ff:0x77eaff)
  rim.intensity=2.15+intensity*(settings.flash??.8)*1.9
  const narrow=T.MathUtils.clamp(1.68/camera.aspect-1,0,1)
  if(!track&&!title&&!race&&!aerial)C.lerp(L,-narrow*.2)
  camera.fov=vfov||(title?31:race?52:aerial?62:37)*Math.max(1,Math.min(2.3,1.62/camera.aspect))
  if(fx?.major&&!settings.reduce){
   const t=fx.progress
   camera.fov+=5.6*Math.exp(-((t-.524)**2)/.011)-3.4*Math.exp(-((t-.68)**2)/.006)
  }
  camera.updateProjectionMatrix()
  camera.position.copy(C.applyQuaternion(k.q).add(k.p));camera.up.copy(k.Y);camera.lookAt(L.applyQuaternion(k.q).add(k.p));if(track)camera.rotateZ(T.MathUtils.lerp(rig.A.roll,rig.B.roll,b)*Math.PI/180);camera.updateMatrixWorld()
  // Presentation-only HUD anchor in viewport units. Core event data stays immutable.
  if(fx?.event.type==='activate'){
   const hand=riders[fx.event.player]?.body.getObjectByName('Character1_LeftHand')
   if(hand){
    const p=hand.getWorldPosition(V()).project(camera)
    if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)fx.palm=[720*(1+p.x),405*(1-p.y)]
   }
  }
  updateFx(Tm,fx?.event.type==="attack-impact"&&state.before?state.before:view,fx,b,lead,camera,state.before,riders)
  station?.update(Tm,camera,dist,settings.quality)
  tick(Tm,camera,intensity*(fx?.flash??.8)*(.42+.58*Math.exp(-((cut-(fx?.event.kind==="synchro"?.69:.613))**2)/.013)),fxColor(fx?.event.kind,fx?.event.player),riders,settings.quality)
  if(post)post.render(root,camera,fx,dpr)
  else renderer.render(root,camera)
  if(settings.quality&&settings.quality!=='Auto'&&!settings.cpu){
   const desired={Low:.6,Medium:.82,High:1,Ultra:1.25}[settings.quality]||1
   if(desired!==dpr){dpr=desired;resize(width,height)}
  }else if(!settings.capture&&!settings.cpu&&dt>0){
   ms=.96*ms+.04*dt*1000
   if(ms>38&&dpr>.61||ms<19&&dpr<.98&&!settings.low){dpr=T.MathUtils.clamp(dpr+(ms>38?-.08:.055),.6,1);resize(width,height);ms=26}
  }
 }
 return {ready,flush:()=>station?.flush(),render,resize,renderer,camera,root,stage,riders,road,registry,
  composition:(lead,angle)=>({...measure(camera,riders,lead,angle,stage),road:roadGuide(road,dist,camera,angle)}),stats:()=>({station:station?.stats(),district:tick.stats?.(),post:post?.stats(),dpr}),
  dispose(){post?.dispose();updateFx.dispose();tick.dispose?.();station?.dispose();renderer.dispose?.()},
  bounds:()=>riderBounds(camera,riders)}
}
