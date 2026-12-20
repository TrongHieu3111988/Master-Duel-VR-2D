import {presets,fields,checked} from './lens261.mjs'
import {reference,overlap} from './framing26.mjs'
export function guides($,state,settings,get){
 let last=-Infinity,sample
 const store='meridian:261:rig'
 settings.rig=checked(presets)
 try{settings.rig=checked(JSON.parse(localStorage.getItem(store)))}catch{}
 const refresh=[],notice=$('rigStatus')
 let current
 const sync=()=>{current=state.angle;refresh.forEach(f=>f());last=-Infinity}
 for(const [key,name,min,max,step] of fields){
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
  label.textContent=name
  Object.assign(input,{type:'range',min,max,step})
  input.oninput=()=>{out.value=input.value;settings.rig[state.angle][key]=+input.value;last=-Infinity;notice.textContent='Preview · '+state.angle}
  label.append(out,input);$('lenses').append(label)
  refresh.push(()=>{out.value=input.value=settings.rig[state.angle][key]})
 }
 sync()
 $('calibrate').ontoggle=sync
 $('saveLens').onclick=()=>{
  try{localStorage.setItem(store,JSON.stringify(checked(settings.rig)));notice.textContent='A and B saved on this device'}
  catch{notice.textContent='Storage unavailable. Export JSON instead.'}
 }
 $('importLens').onchange=async e=>{
  try{const data=JSON.parse(await e.target.files[0].text());settings.rig=checked(data.rig);sync();notice.textContent='Loaded · save to keep'}
  catch{notice.textContent='Invalid camera file. Settings unchanged.'}
  e.target.value=''
 }
 $('resetLens').onclick=()=>{settings.rig=checked(presets);sync();notice.textContent='Factory lenses · save to keep'}
 for(const a of ['A','B'])$('lens'+a).onclick=()=>{
  state.angle=a;$('camera').textContent='Cam '+a;sync();$('options').close()
 }
 function read(){
  const s=get()
  if(!s||!state.view||state.fx)return null
  const current=s.composition(state.lead||'y',state.angle),target=reference[state.angle],overlaps={}
  const main=$('world').getBoundingClientRect()
  for(const id of ['hand','panel']){
   if($(id).hidden)continue
   const r=$(id).getBoundingClientRect()
   const rect=[r.left-main.x,r.top-main.y,r.right-main.x,r.bottom-main.y].map((v,i)=>v/(i%2?main.height:main.width))
   for(const [name,b] of Object.entries(current.boxes))overlaps[name+'-'+id]=overlap(b,rect)
   current.boxes[id]=rect
  }
  return {angle:state.angle,viewport:[main.width,main.height],rig:settings.rig,fov:s.camera.fov,target,current,overlaps}
 }
 $('exportLens').onclick=()=>{
  const result=read()
  if(!result){$('exportLens').textContent='Open in Duel between actions';return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,1)],{type:'application/json'}))
  a.download='Meridian-261-'+state.angle+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return (g,t)=>{
  if(current!==state.angle)sync()
  if(!$('guides').checked||state.fx||!state.view)return
  if(t-last>550||sample?.angle!==state.angle){sample=read();last=t}
  if(!sample)return
  g.save()
  const {width:w,height:h}=g.canvas
  g.font='bold 13px Rajdhani'
  for(const [src,live] of [[sample.target,false],[sample.current.boxes,true]]){
   g.setLineDash(live?[]:[7,6])
   for(const [key,rect] of Object.entries(src)){
    if(rect.length!==4)continue
    const [x,y,r,b]=rect
    g.strokeStyle=g.fillStyle=['info','log','hand','panel'].includes(key)?'#ff8bd2':live?'#41ffff':'#ffd165'
    g.strokeRect(x*w,y*h,(r-x)*w,(b-y)*h)
    if(live)g.fillText(key,x*w+2,y*h+13)
   }
  }
  const road=sample.current.road
  if(road){
   g.strokeStyle='#61ffd7'
   for(const rail of road.rails){
    g.beginPath();rail.forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));g.stroke()
   }
   const [x,y]=road.tangent,r=settings.rig[state.angle].roll*Math.PI/180
   g.beginPath();g.moveTo(0,y*h-x*w*Math.tan(r));g.lineTo(w,y*h+(1-x)*w*Math.tan(r));g.stroke()
   for(const [label,[u,v],color] of [['GR',sample.target.vanishing,'#ffcf66'],['Axis',road.tangent,'#60fffc'],['32 m',road.chord,'#ff87be']]){
    g.fillStyle=color;g.beginPath();g.arc(u*w,v*h,5,0,Math.PI*2);g.fill()
    g.fillText(label+' '+u.toFixed(3),u*w+7,v*h+(label==='GR'?-16:label==='Axis'?14:32))
   }
  }
  g.restore()
 }
}
