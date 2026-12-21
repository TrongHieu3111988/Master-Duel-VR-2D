import {guides} from "./world/guides26.mjs"
import {profiler} from './world/profiler25.mjs'
import {requestArt,record} from './world/artwork.mjs'
import {selection} from './garage.mjs'
import {scene} from './world/scene.mjs'
import {hud,portrait} from './world/hud.mjs'
import {faces} from './world/portraits.mjs'
import {cards} from './core/presentation.mjs'
import {queue,describe} from './core/display.mjs'
import {format,db,deck,validate} from './core/registry.mjs'
import {sound} from './sound.mjs'
const $=id=>document.getElementById(id),images={},settings={low:innerWidth<960,tempo:'Full',flash:.78,cityArt:images,ambience:.42,sfx:.42,music:.18},audio=sound(settings)
const state={angle:'A',speed:146,mode:'title',history:[],paintHand:false},seen=new Set(),dialog=document.querySelector('dialog')
let world,worker,busy=false,clips=[],last=0,config=structuredClone(deck)
const drawGuides=guides($,state,settings,()=>world)
const lobby=document.querySelector('nav a')
lobby.onclick=e=>{
 if(!worker||state.view?.result)return
 e.preventDefault()
 $('leave').showModal()
}
$('leave').onclose=()=>{if($('leave').returnValue==='exit')location.assign(lobby.href)}
$('camera').onclick=()=>{$('camera').textContent='Cam '+(state.angle=state.angle==='A'?'B':'A')}
$('tempo').onchange=()=>settings.tempo=$('tempo').value
$('audio').onclick=()=>{audio.start();settings.mute=!settings.mute;$('audio').textContent=settings.mute?'Sound off':'Sound on'}
const cmd=new Image();cmd.onload=()=>images.command=cmd;cmd.src='art/command23.png'
settings.heroes=new Set(Object.keys(cards).filter(k=>record(k).full))
$('tune').onclick=()=>$('options').showModal()
$('options').querySelector('.close').onclick=()=>$('options').close()
for(const id of ['frequency','quality','optics','music','ambience','sfx']){
 const el=$(id)
 try{const value=localStorage.getItem('ride23:'+id);if(value!==null)el.value=value}catch{}
 el.oninput=()=>{
  settings[id]=el.type==='range'?Number(el.value):el.value
  try{localStorage.setItem('ride23:'+id,el.value)}catch{}
 }
 el.oninput()
}
let sample=null,hoverUntil=0,choice='',resultsPlayed=false
let meter
$('exportBench').onclick=()=>{
 if(!sample?.times.length)return
 const url=URL.createObjectURL(new Blob([JSON.stringify({...meter.report(),...sample,quality:settings.quality,optics:settings.optics,resolution:[$('world').width,$('world').height]},null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='Meridian-261-benchmark.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('bench').onclick=()=>{
 const show=$('meters').hidden
 $('meters').hidden=!show
 $('exportBench').hidden=!show
 meter?.dispose()
 meter=show?profiler(world):null
 sample=show?{times:[],roundtrips:[],last:0,peak:0,tris:0}:null
 $('meters').textContent='Collecting frame times …'
}
function benchmark(dt){
 if(!sample||!dt||document.hidden)return
 const a=sample,info=world?.renderer.info.render
 a.peak=Math.max(a.peak,info?.calls||0);a.tris=Math.max(a.tris,info?.triangles||0)
 a.times.push(dt*1000)
 if(a.times.length>600)a.times.shift()
 if(++a.last%12)return
 const t=[...a.times].sort((a,b)=>a-b),q=p=>Math.round(t[Math.floor(p*t.length)])
 const perf=meter.report()
 Object.assign(a,{p50:q(.5),p95:q(.95),fps:1000*t.length/t.reduce((a,b)=>a+b)})
 $('meters').textContent=[settings.cpu?'CPU 3D':'WebGL2',settings.quality,$('world').width+'×'+$('world').height,
 (1000*t.length/t.reduce((a,b)=>a+b)).toFixed(1)+' FPS','P50 '+q(.5)+' ms','P95 '+q(.95)+' ms',
 (a.peak||'—')+' calls',a.tris+' triangles',t.length+' frames',perf.district?.district,perf.gpuMs===null?'GPU —':'GPU '+perf.gpuMs+' ms'].join('   ·   ')
}
const prompts={
 SELECT_SUM:'Choose the required total',SORT_CHAIN:'Set trigger order',SELECT_COUNTER:'Allocate counters',SELECT_DISFIELD:'Select zones',
 SELECT_IDLECMD:'Choose a play',SELECT_BATTLECMD:'Battle Step',SELECT_PLACE:'Choose an open zone',
 SELECT_POSITION:'Choose battle position',SELECT_EFFECTYN:'Optional effect',SELECT_YESNO:'Confirm choice',
 SELECT_UNSELECT_CARD:'Select or remove materials',SELECT_TRIBUTE:'Choose Tributes',SELECT_CARD:'Choose cards',
 SELECT_CHAIN:'Respond or pass',SELECT_OPTION:'Choose an effect',SORT_CARD:'Order cards'
}

const status=t=>$('status').textContent=t
let focused=null,waiting=0
const recorder=document.createElement('canvas')
let saving,ctx,packets=[]
function capture(){
 if(saving?.state==='recording'){saving.stop();return}
 recorder.width=1280;recorder.height=720
 ctx=recorder.getContext('2d');packets=[]
 const stream=recorder.captureStream(30)
 audio.start()
 const track=audio.stream()?.getAudioTracks()[0]
 if(track)stream.addTrack(track.clone())
 saving=new MediaRecorder(stream)
 saving.ondataavailable=e=>{if(e.data.size)packets.push(e.data)}
 saving.onstop=()=>{
  const mime=saving.mimeType
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(packets,{type:mime}))
  a.download='Meridian-Duel.'+(mime.includes('mp4')?'mp4':'webm');a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  packets=[];stream.getTracks().forEach(t=>t.stop());$('record').textContent='Record'
 }
 saving.start(1000);$('record').textContent='Stop & save'
}
$('record').onclick=capture
const canRecord=!!(window.MediaRecorder&&recorder.captureStream)
$('record').hidden=!canRecord
function clear(){
 $('choices').replaceChildren();$('hand').replaceChildren();$('panel').hidden=true
 $('find').value='';state.info=null;focused=null;hoverUntil=0
}
function send(data){
 if(busy)return
 busy=true;clear();waiting=performance.now();worker.postMessage(data)
}
function buttons(){
 const list=$('choices'),v=state.view,q=$('find').value.toLowerCase()
 list.replaceChildren()
 const actions=v.actions.filter(a=>a.label.toLowerCase().includes(q))
 let offset=0
 const more=()=>{
  for(const a of actions.slice(offset,offset+70)){
   const b=document.createElement('button')
   b.textContent=(a.id===v.suggestion?'★  ':'')+a.label;b.dataset.kind=a.verb
   if(a.id===v.suggestion)b.className='hint'
   if(a.code)b.onmouseenter=()=>{hoverUntil=performance.now()+5000;state.info={key:a.code===44508094?'stardust':'ocg'+a.code}}
   b.onclick=()=>{audio.click();choice=a.label;send({id:a.id})}
   list.append(b)
  }
  offset+=70
  if(actions.length>offset){
   const b=document.createElement('button');b.textContent='More options';b.onclick=()=>{b.remove();more()};list.append(b)
  }
 }
 more()
}
$('find').oninput=buttons
function show(){
 const v=state.view
 if(!v||busy||clips.length||state.fx)return
 $('panel').hidden=false;$('panel').scrollTop=0
 $('seat').textContent=(v.player==='y'?'YUKIRA':'AGONI')+'   /   MR5'+(v.suggestion?'   ★ HINT':'')
 $('prompt').textContent=v.result?(v.result.winner?(v.result.winner==='y'?'Yukira':'Agoni')+' wins':'Draw'):prompts[v.request]||v.request?.replaceAll('_',' ')
 const stack=v.chain.map(e=>'CL'+e.chain+' '+(cards[e.key]?.name||'Effect')).join(' → ')
 const attempt=v.attempts.map(e=>'Pending · '+cards[e.key]?.name).join(' + ')
 const opp=v.players[v.player==='y'?'a':'y']
 $('recent').textContent=state.history.filter(e=>['activate','resolve','summon','damage','negate-summon','turn'].includes(e.type)).slice(-2).map(e=>describe(e)).join('\n')
 $('recent').hidden=!$('recent').textContent||v.actions.length>6
 status(v.result?v.result.reason:[v.notice,v.selection,attempt,stack].filter(Boolean).join(' / ')||'Rival hand '+opp.handCount+'　•　S/T '+opp.spells.length)
 $('find').hidden=v.actions.length<10
 clearHand(v);buttons()
 if(v.result){
  if(!resultsPlayed){audio.play({type:'result',...v.result});resultsPlayed=true}
  const b=document.createElement('button');b.textContent='Return to grid';b.onclick=()=>location.reload();$('choices').append(b)
 }
}
function clearHand(v){
 const hand=$('hand');hand.replaceChildren()
 for(const [i,c] of v.hand.entries()){
  const b=document.createElement('button'),d=cards[c.key],sub=document.createElement('span')
  sub.textContent=(d.level?'LV '+d.level+'  ·  '+d.atk:d.type.toUpperCase())
  b.append(d.name,sub)
  b.dataset.type=d.type;b.dataset.slot='0'+(i+1)+'  /  '+d.type.toUpperCase()
  if(record(c.key).full){
   const img=document.createElement('img')
   img.alt='';img.src=record(c.key).low;b.prepend(img)
  }
  b.onclick=()=>{
   hand.querySelector('.selected')?.classList.remove('selected')
   if(focused===i){state.info=null;focused=null;hoverUntil=0}else{hoverUntil=0;state.info=c;focused=i;b.className='selected'}
   for(const a of $('choices').children)a.style.borderColor=focused!==null&&a.textContent.includes('Hand'+(i+1))?'#ffd789':''
  }
  hand.append(b)
 }
}
function inspect(log){
 if(!state.view||busy||state.fx)return
 $('detail').replaceChildren()
 const row=(s,c)=>{
  const el=document.createElement('article');el.textContent=s
  if(c?.key){const b=document.createElement('button');b.textContent='Inspect';b.onclick=()=>{state.info=c;hoverUntil=0;$('inspect').close()};el.prepend(b)}
  $('detail').append(el)
 }
 $('title').textContent=log?'Duel history':'Tactical field'
 if(log)state.history.slice().reverse().forEach(e=>row(describe(e),e))
 else for(const [id,p] of Object.entries(state.view.players)){
  row((id==='y'?'YUKIRA':'AGONI')+'　 LP '+p.lp+'　 Deck '+p.deck+'　 Hand '+p.handCount+'　 Extra '+p.extraCount)
  for(const [label,group] of [['Field',p.field],['S/T',p.spells],['GY',p.graveyard],['Out',p.banished]]){
   for(const c of group)row((c.zone||label)+'　'+(cards[c.key]?.name||'Face down')+(c.face?' · '+c.position+' · '+c.atk+(cards[c.key]?.link?'':' / '+c.def)+(c.materials?.length?' · '+c.materials.length+' materials':''):''),c)
  }
 }
 $('inspect').showModal()
}
$('field').onclick=()=>inspect(false)
$('history').onclick=()=>inspect(true)
$('mode').onchange=()=>{
 const shared=$('mode').value==='local'
 $('level').disabled=shared
 if(shared&&saving?.state==='recording')saving.stop()
 $('record').hidden=!canRecord||shared
}
$('reduce').onchange=()=>settings.reduce=$('reduce').checked
$('flash').oninput=()=>settings.flash=Number($('flash').value)
$('reveal').onclick=()=>send({reveal:true})
function advance(){
 state.fx=clips.shift()
 $('skip').hidden=!state.fx; $('field').hidden=$('history').hidden=!!state.fx; if(!state.fx){show();return}
 if(state.fx.event.type==='turn')state.angle=state.fx.event.player==='a'?'B':'A'
 $('camera').textContent='Cam '+state.angle
 $('hand').textContent=''
 status(describe(state.fx.event));audio.play(state.fx.event,state.fx.duration)
}
$('skip').onclick=()=>{const turn=[state.fx,...clips].filter(c=>c?.event.type==='turn').at(-1)
 if(turn){state.angle=turn.event.player==='a'?'B':'A';$('camera').textContent='Cam '+state.angle}
 clips=[];audio.skip();advance()}

function error(message){
 worker?.terminate();worker=null;busy=false;$('start').disabled=false;$('entry').hidden=false;$('lock').hidden=true
 $('loading').textContent='MR5 stopped · '+message
}
$('start').onclick=()=>{
 const decks=selection(),config={autoPass:$('autoPass').checked,mode:$('mode').value,format:$('format').value,level:$('level').selectedIndex}
 try{decks.forEach(d=>validate(d,config.format))}catch(e){error(e.message);return}
 audio.start();resultsPlayed=false;choice='';clips=[];state.fx=null;state.view=null;state.history=[];seen.clear();$('start').disabled=true
 $('loading').textContent='Starting Core · verifying Lua…'
 worker=new Worker('./core/mr5-worker.mjs',{type:'module'})
 worker.onerror=e=>error(e.message||'Worker unavailable')
 worker.onmessage=({data})=>{
  if(data.error)return error(data.error)
  busy=false;$('entry').hidden=true
  if(sample&&waiting){sample.roundtrips.push(Math.round(performance.now()-waiting));if(sample.roundtrips.length>600)sample.roundtrips.shift()}
  $('latency').textContent=Math.round(performance.now()-waiting)+' ms'
  $('record').hidden=config.mode==='local'||!window.MediaRecorder||!recorder.captureStream
  const v=data.view
  if(v.handoff){$('recent').textContent='';choice='';
   $('detail').replaceChildren();$('status').textContent=''
   $('lock').hidden=false;$('pass').textContent='Pass to '+(v.handoff==='a'?'Agoni':'Yukira')
   state.before=null;state.view=null;state.mode='title';return
  }
  $('lock').hidden=true;state.before=state.view;state.view=v;state.mode='duel'
  state.history.push(...v.events.map(({frame,before,...event})=>event))
  for(const item of v.events)if(item.key&&record(item.key).full)requestArt(item.key,settings.low)
  settings.rider=v.player
  if(settings.tempo==='Skip'&&v.events.some(e=>e.type==='turn')){
   state.angle=v.turnPlayer==='a'?'B':'A';$('camera').textContent='Cam '+state.angle
  }
  clips=queue(v.events,settings,seen);advance()
 }
 send({start:true,offline:location.search.includes('offline'),decks,config})
}
function resize(){
 const w=$('overlay').width=$('overlay').clientWidth,h=$('overlay').height=$('overlay').clientHeight
 world?.resize(w,h)
}
resize()
try{
 settings.cpu=!document.createElement('canvas').getContext('webgl2')
 if(settings.cpu)settings.low=true
 world=scene($('world'),$('overlay').width,$('overlay').height,settings)
 world.ready.catch(e=>status(e.message))
}catch(e){status('3D unavailable · '+e.message)}
addEventListener('resize',resize)
for(const k of ['y','a']){
 const name=k==='y'?'Yukira':'Agoni'
 for(const s of ['front','faces']){
  const im=new Image();im.src='art/'+name+'-'+s+'.png'
  im.onload=()=>{if(s==='front')images[k]=portrait(im);else faces(images,k,im)}
 }
}
let lastWorld=-Infinity,previousDraw=0
function frame(now){

 if(hoverUntil&&now>hoverUntil){state.info=null;hoverUntil=0}
 const dt=Math.min(.5,(now-last)/1000);last=now
 if(state.fx&&(state.fx.progress=audio.progress(state.fx.progress+dt/state.fx.duration))>=1)advance()
 audio.tick(state.speed,!!state.fx)
 const ev=state.fx?.event
 const display=ev?.frame?{...state,view:ev.frame,before:ev.before}:state
 // Leave time for input and worker messages on machines with no GPU context.
 if(!settings.cpu||now-lastWorld>=(state.fx?150:360)){
  if(Number.isFinite(lastWorld)&&previousDraw)benchmark((now-previousDraw)/1000)
  previousDraw=now
  meter?.begin()
  try{world?.render(Math.min(.1,dt),display)}finally{meter?.end()}
  lastWorld=settings.cpu?performance.now():now
 }
 if(display.view&&state.angle!==display.angle)$('camera').textContent='Cam '+state.angle
 const g=$('overlay').getContext('2d');g.clearRect(0,0,g.canvas.width,g.canvas.height)
 if(display.view)hud(g,images,display)
 drawGuides(g,now)
 if(saving?.state==='recording'&&$('mode').value!=='local'){
  ctx.drawImage($('world'),0,0,1280,720)
  if(display.view){
   hud(ctx,images,{...display,paintHand:true,tip:state.fx||display.view.result?null:($('prompt').textContent+'    /    '+choice)})
   if(!busy&&!state.fx&&!display.view.result){
    const actions=[...$('choices').children].filter(el=>el.offsetTop+el.offsetHeight>$('panel').scrollTop)
    ctx.save();ctx.fillStyle='#020e21ed';ctx.fillRect(1010,131,259,52+32*Math.min(10,actions.length))
    ctx.font='bold 17px Rajdhani, sans-serif';ctx.fillStyle='#96f5ff'
    ctx.fillText($('prompt').textContent,1020,160,237)
    actions.slice(0,10).forEach((el,i)=>{
     ctx.fillStyle=el.classList.contains('hint')?'#ffce73':'#d3f4ff'
     ctx.fillText(el.textContent,1020,195+i*32,238)
    })
    ctx.restore()
   }
  }else{
   ctx.save();ctx.fillStyle='#020b21e3';ctx.fillRect(70,162,490,340)
   ctx.fillStyle='#79ffff';ctx.font='bold 31px Orbitron, sans-serif'
   ctx.fillText('RIDING DUEL',104,228)
   ctx.font='bold 24px Rajdhani, sans-serif'
   for(const [i,id] of ['mode','mine','rival','format'].entries()){
    ctx.fillStyle=i===2?'#e3a1ff':'#d1faff'
    ctx.fillText($(id).selectedOptions[0]?.textContent||'',104,280+i*42,420)
   }
   ctx.fillStyle='#ffd99f';ctx.fillText($('loading').textContent||'Deck selection',104,466,405)
   ctx.restore()
  }
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
