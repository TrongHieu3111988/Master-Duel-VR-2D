import {T,V} from './parts.mjs'
// Clear the procedural tower parcels around the three registered DCC parcels.
const lots=[[-30,-143,.828,-.560],[308,-56,-.998,-.061],[-102,-305,.998,.055]]
export function reserveStation(x,z){
 return lots.some(([u,v,i,j])=>Math.abs((x-u)*i+(z-v)*j)<24&&Math.abs((x-u)*j-(z-v)*i)<35)
}
// The three silhouettes stay resident. One leased resource services all active parcels.
export async function station26(root,road,loader,low){
 const prefab=await loader('models/hoshimi26.glb')
 function resources(o,mode){
  const items=new Set()
  o.traverse(m=>{
   if(!m.isMesh)return
   if(mode!=='material')items.add(m.geometry)
   if(mode!=='geometry')for(const k of [m.material,m.material.map,m.material.emissiveMap])if(k)items.add(k)
  })
  return items
 }
 let trim
 prefab.traverse(o=>{if(o.isMesh){trim=o.material;trim.emissiveIntensity*=.89;if(trim.map)trim.map.anisotropy=low?2:6}})
 const sites=lots.map(([x,z,u,v],i)=>{
  const b=prefab.clone()
  b.name='Hoshimi Quay '+(i+1)
  b.rotation.y=Math.atan2(u,v)
  b.position.set(x,road.frame([135,1196,1934][i]).p.y-1.7,z)
  root.add(b)
  return {b,lease:false,show:false,detail:null}
 })
 let active=null,pending,dead=false,retry=0,loads=0,evictions=0,failures=0
 function sync(){
  for(const s of sites){
   if(s.lease&&active&&!s.detail){s.detail=active.clone();s.b.add(s.detail)}
   if(!s.lease&&s.detail){s.detail.removeFromParent();s.detail=null}
   if(s.detail)s.detail.visible=s.show
  }
  if(active&&!sites.some(s=>s.lease)){
   for(const item of resources(active,'geometry'))item.dispose()
   active=null;evictions++
  }
 }
 function update(t,camera,dist=0,quality){
  if(dead)return
  const r=({Low:64,Medium:100,High:135,Ultra:165})[quality]??(low?75:135)
  const future=road.frame(dist+85).p
  for(const s of sites){
   const d=camera.position.distanceTo(s.b.position)
   s.b.visible=d<(r<90?260:470)+(s.b.visible?20:0)
   s.show=d<r+(s.show?14:0)
   s.lease=s.show||d<r+(s.lease?65:32)||future.distanceTo(s.b.position)<r+25
  }
  sync()
  if(!active&&!pending&&t>=retry&&sites.some(s=>s.lease)){
   pending=loader('models/hoshimi261-near.glb').then(o=>{
    for(const mat of resources(o,'material'))mat.dispose()
    o.traverse(m=>{if(m.isMesh)m.material=trim})
    active=o;loads++;sync()
   }).catch(err=>{failures++;retry=t+20;console.warn('Quay detail unavailable',err.message)}).finally(()=>pending=null)
  }
 }
 return {update,flush:()=>pending,stats:()=>({shell:sites.filter(s=>s.b.visible).length,near:sites.filter(s=>s.detail?.visible).length,
  leases:sites.filter(s=>s.lease).length,resident:!!active,loads,evictions,failures}),dispose(){
  dead=true
  for(const s of sites){s.lease=false;s.b.removeFromParent()}
  sync()
  for(const o of resources(prefab))o.dispose()
 }}
}
