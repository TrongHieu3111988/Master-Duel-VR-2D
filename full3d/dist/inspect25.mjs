import {saddle} from './world/rider.mjs'
// Inspection is scoped to this stage. Runtime materials are restored even on shader errors.
import {T,V} from './world/parts.mjs'
import {keyPose} from './world/acting.mjs'
export const expressions=['auto','neutral','focused','confident','determined','triumphant','surprised','concerned','angry','frustrated','shocked','defeated']
export const vowels=['auto','rest','A','I','U','E','O','MBP','FV','LTD']
export const joints=['Hips','Spine','Head',...['Left','Right'].flatMap(s=>['Arm','ForeArm','Hand','UpLeg','Leg','Foot','HandIndex1','HandThumb1'].map(j=>s+j))]
function weightMaterial(){
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff})
 const joint=m.userData.joint={value:-1}
 m.onBeforeCompile=shader=>{
  shader.uniforms.selectedJoint=joint
  shader.vertexShader='uniform float selectedJoint; varying float coverage;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
    #include <skinning_vertex>
    coverage = 0.;
    #ifdef USE_SKINNING
     coverage=dot(skinWeight,vec4(equal(skinIndex,vec4(selectedJoint))));
    #endif`)
  shader.fragmentShader='varying float coverage;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    vec3 cold=vec3(.006,.014,.045);
    vec3 mid=vec3(.012,.75,.94);
    diffuseColor.rgb=mix(mix(cold,mid,smoothstep(0.,.45,coverage)),vec3(1.,.21,.03),smoothstep(.45,1.,coverage));`)
 }
 return m
}
export function inspection(root){
 const normal=new T.MeshNormalMaterial({side:T.DoubleSide})
 const dots=Array.from({length:5},()=>{
  const m=new T.Mesh(new T.SphereGeometry(.018,12,8),new T.MeshBasicMaterial({color:0x76fff0,depthTest:false,transparent:true,depthWrite:false}))
  m.renderOrder=200;m.visible=false;root.add(m);return m
 })
 const weights=new WeakMap(),base=new WeakMap()
 const get=(cache,id,fn)=>{if(!cache.has(id))cache.set(id,fn());return cache.get(id)}
 function render(current,options,render){
  const {pass='beauty',focus,joint,wire}=options
  if(!current.rider||(!focus&&pass==='beauty'))return render()
  const restore=[]
  try{
   current.object.traverseVisible(o=>{
    if(!o.isMesh&&!o.isSprite)return
    const m=o.material
    if(focus&&focus!==m.uuid||pass!=='beauty'&&o.isSprite||pass==='weights'&&!o.isSkinnedMesh){
     restore.push([o,'visible',o.visible]);o.visible=false;return
    }
    if(pass==='beauty')return
    let display=m
    if(pass==='normal')display=normal
    if(pass==='albedo')display=get(base,m,()=>new T.MeshBasicMaterial({color:m.color||0xffffff,map:m.map||null,side:m.side,vertexColors:m.vertexColors,transparent:m.transparent,alphaTest:m.alphaTest,opacity:m.opacity}))
    if(pass==='weights'){
     display=get(weights,o,weightMaterial)
     display.userData.joint.value=o.skeleton.bones.findIndex(b=>b.name==='Character1_'+joint)
    }
    if(display!==m){display.wireframe=!!wire;restore.push([o,'material',m]);o.material=display}
   })
   render()
  }finally{for(const [obj,k,v] of restore)obj[k]=v}
 }
 function clear(){for(const m of dots)m.visible=false}
 function contacts(current,action,p,t,pose,lean,speed,who){
  const k=keyPose(action,p,pose,t,speed,lean,who)
  const {mount,model}=current
  const targets=[['Hips',saddle(who)]]
  for(const sign of [1,-1]){
   const name=sign===1?'Left':'Right'
   targets.push([name+'Foot',V(sign*.258,.345,-.31)])
   if(sign!==k.side||k.stretch<.001)targets.push([name+'Hand',V(sign*k.contact.x,k.contact.y,k.contact.z)])
  }
  const errors={}
  for(const [i,[name,target]] of targets.entries()){
   const joint=model.getObjectByName('Character1_'+name)
   if(!joint)continue
   const marker=dots[i]
   marker.position.copy(mount.localToWorld(target));marker.visible=true
   const mm=1000*joint.getWorldPosition(V()).distanceTo(marker.position)
   marker.material.color.setHex(mm>3?0xff7040:0x54fff4)
   errors[name]=Math.round(mm*10)/10
  }
  return errors
 }
 return {render,contacts,clear}
}
