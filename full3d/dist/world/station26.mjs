import {T,V} from './parts.mjs'
// Clear the procedural tower parcels around the three registered DCC parcels.
const lots=[[-30,-143,.828,-.560],[308,-56,-.998,-.061],[-102,-305,.998,.055]]
export function reserveStation(x,z){
 return lots.some(([u,v,i,j])=>Math.abs((x-u)*i+(z-v)*j)<24&&Math.abs((x-u)*j-(z-v)*i)<35)
}
// Shared trim atlas, opaque material groups. Exit the higher detail tier
// with hysteresis, outside the close approach. No per-frame GLB work.
export async function station26(root,road,loader,low){
 const prefab=await loader('models/hoshimi26.glb')
 const parts=new Set(),mats=new Set(),maps=new Set()
 prefab.traverse(o=>{
  if(!o.isMesh)return
  parts.add(o.geometry);mats.add(o.material)
  if(o.material.map){maps.add(o.material.map);o.material.map.anisotropy=low?2:6}
  if(o.material.emissiveMap)maps.add(o.material.emissiveMap)
  o.material.emissiveIntensity*=o.material.name==='Wayfinding'?.69:.89
 })
 const sites=lots.map(([x,z,u,v],i)=>{
  const b=prefab.clone()
  b.name='Hoshimi Quay '+(i+1)
  b.rotation.y=Math.atan2(u,v)
  b.position.set(x,road.frame([135,1196,1934][i]).p.y-1.7,z)
  root.add(b)
  return [b,b.getObjectByName('Near_HoshimiQuay')]
 })
 let shell=0,near=0
 return {update(t,camera){
  shell=near=0
  for(const [b,detail] of sites){
   const d=camera.position.distanceTo(b.position)
   b.visible=d<(low?260:470)+(b.visible?20:0)
   detail.visible=d<(low?67:136)+(detail.visible?12:0)
   if(b.visible){shell++;if(detail.visible)near++}
  }
 },stats:()=>({shell,near}),dispose(){
  for(const [b] of sites)b.removeFromParent()
  for(const o of [...maps,...mats,...parts])o.dispose()
 }}
}
