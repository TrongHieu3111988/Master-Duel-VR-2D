import {scene} from './world/scene.mjs'
import {T} from './world/parts.mjs'
const $=q=>document.querySelector(q),c=$('canvas'),label=$('strong')
const cpu=!document.createElement('canvas').getContext('webgl2'),cfg={cityArt:{},cpu,low:cpu||innerWidth<800,cut:true,quality:'High'}
const s=scene(c,c.clientWidth,c.clientHeight,cfg)
const modes={Wireframe:new T.MeshBasicMaterial({wireframe:true,color:0x7affed}),Normals:new T.MeshNormalMaterial(),Clay:new T.MeshStandardMaterial({color:0xb0b7ca,roughness:.78})}
const key=s.root.children.find(o=>o.isDirectionalLight),gain=key.intensity
let play=false,station=55,last=0,dirty=true,azimuth=2.7,elevation=10,radius=26
const bounds=new Map()
function chunks(){
 const visible=new Set()
 if($('#chunks').checked) s.root.traverseVisible(m=>{
  if(!m.isMesh||!/^(Hoshimi platform|Sail crown).*frame$|^Hoshimi interchange .*structure$/.test(m.name))return
  visible.add(m)
 })
 for(const [m,b] of bounds)if(!visible.has(m)){dirty=true;b.removeFromParent();b.dispose();bounds.delete(m)}
 for(const m of visible)if(!bounds.has(m)){
  dirty=true;const box=new T.BoxHelper(m,0xffbe61);s.root.add(box);bounds.set(m,box)
 }
}
$('#at').max=s.road.len
$('#station').onchange=e=>{station=+e.target.value;$('#at').value=station
 const gallery=station===286,quay=station===135
 radius=gallery?100:quay?14:26;elevation=gallery?42:quay?6:10;azimuth=gallery?3.02:quay?1.51:2.7
 $('#aim').value=gallery?36:quay?9:6;$('#view').value='Orbit';dirty=true}
$('#at').oninput=e=>station=+e.target.value
$('#play').onclick=e=>{play=!play;e.target.textContent=play?'Pause':'Play route'}
document.oninput=()=>dirty=true
c.onpointerdown=e=>c.setPointerCapture(e.pointerId)
c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){$('#view').value='Orbit';azimuth-=e.movementX*.009;elevation=T.MathUtils.clamp(elevation+e.movementY*.09,.3,100);dirty=true}}
c.onwheel=e=>{radius=T.MathUtils.clamp(radius*Math.exp(e.deltaY*.001),2,105);dirty=true}
new ResizeObserver(()=>{s.resize(c.clientWidth,c.clientHeight);dirty=true}).observe(c)
function draw(t){
 requestAnimationFrame(draw)
 const dt=Math.min(.1,(t-last)/1000);last=t
 if(document.hidden||(!play&&!dirty))return
 dirty=false
 if(play){station=(station+dt*42)%s.road.len;$('#at').value=station}
 const v=$('#view').value,pass=$('#pass').value
 Object.assign(cfg,{quality:$('#quality').value,optics:$('#optics').value,inspect:pass!=='Beauty'})
 s.root.overrideMaterial=modes[pass]||null
 key.intensity=gain*Number($('#key').value)
 s.render(play?dt:0,{distance:station,mode:v==='Aerial'?'aerial':v.length===1?'duel':'district',angle:v,speed:play?151:0,
  ...v==='Asphalt'?{radius:6,azimuth:Math.PI-.4,elevation:.49,aim:.035}:{radius,azimuth,elevation,aimX:station===135?-21:0,aim:+$('#aim').value}})
 chunks()
 const {district:d,dpr,post}=s.stats(),r=s.renderer.info
 label.textContent=d.district+'   /   '+Math.round(station)+' m'
 $('output').textContent=[cpu?'CPU fallback • beauty only':'WebGL2   /   '+Math.round(dpr*100)+'% scale',
 d.visibleCells+' / '+d.cells+' cells visible',d.visibleChunks+' / '+d.detailChunks+' detail chunks visible',d.instances+' instances',d.railCars+' rail units · '+d.quayCars+' vehicles in view',d.transportDraws+' transport calls · '+d.transportTriangles+' tris',s.stats().station?.near+' close station kits',
 (r.render.calls??'—')+' calls   ·   '+r.render.triangles+' triangles',(r.memory?.textures??'—')+' textures   ·   '+((post?.bytes||0)/1048576).toFixed(1)+' MiB optics'].join('\n')
}
if(cpu)for(const id of ['chunks','pass','quality','optics'])$('#'+id).disabled=true
try{await s.ready;requestAnimationFrame(draw)}catch(error){label.textContent=error.message}
