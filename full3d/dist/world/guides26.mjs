import {reference,overlap} from './framing26.mjs'
export function guides($,state,settings,get){
 let last=-Infinity,sample
 const reset=[]
 for(const [key,name,min,max,step,init] of [
  ['range','Distance',.85,1.5,.01,1],['fov','FOV °',25,54,1,0],['track','Track',-.8,.8,.01,0],['rise','Height',-.45,.75,.01,0]]){
  const label=document.createElement('label')
  label.textContent=name
  const input=document.createElement('input'),out=document.createElement('output')
  Object.assign(input,{type:'range',min,max,step})
  input.oninput=()=>{out.value=input.value;(settings.lens??={})[key]=+input.value;last=-Infinity}
  label.append(out,input);$('lenses').append(label)
  reset.push(()=>{input.value=key==='fov'?(state.angle==='A'?36:33):init;out.value=key==='fov'?'Auto':input.value})
 }
 function defaults(){settings.lens={};reset.forEach(f=>f());last=-Infinity}
 defaults()
 $('resetLens').onclick=defaults
 for(const a of ['A','B'])$('lens'+a).onclick=()=>{
  state.angle=a;$('camera').textContent='Cam '+a;defaults();$('options').close()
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
  return {angle:state.angle,viewport:[main.width,main.height],lens:settings.lens,fov:s.camera.fov,target,current,overlaps}
 }
 $('exportLens').onclick=()=>{
  const result=read()
  if(!result){$('exportLens').textContent='Open in Duel between actions';return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,1)],{type:'application/json'}))
  a.download='Meridian-26-'+state.angle+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return (g,t)=>{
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
  g.restore()
 }
}
