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
$('camera').onclick=()=>{$('camera').textContent='Cam '+(state.angle=state.angle==='A'?'B':'A')}
$('tempo').onchange=()=>settings.tempo=$('tempo').value
$('audio').onclick=()=>{audio.start();settings.mute=!settings.mute;$('audio').textContent=settings.mute?'Sound off':'Sound on'}
const prompts={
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
function clear(){
 $('choices').replaceChildren();$('hand').replaceChildren();$('panel').hidden=true
 $('find').value='';state.info=null;focused=null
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
   if(a.code)b.onmouseenter=()=>{state.info={key:a.code===44508094?'stardust':'ocg'+a.code}}
   b.onclick=()=>send({id:a.id})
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
 status(v.result?v.result.reason:[attempt,stack].filter(Boolean).join(' / ')||'Rival hand '+opp.handCount+'　•　S/T '+opp.spells.length)
 $('find').hidden=v.actions.length<10
 clearHand(v);buttons()
 if(v.result){
  const b=document.createElement('button');b.textContent='Return to grid';b.onclick=()=>location.reload();$('choices').append(b)
 }
}
function clearHand(v){
 const hand=$('hand');hand.replaceChildren()
 for(const [i,c] of v.hand.entries()){
  const b=document.createElement('button'),d=cards[c.key],sub=document.createElement('span')
  sub.textContent=(d.level?'LV '+d.level+'  ·  '+d.atk:d.type.toUpperCase())
  b.append(d.name,sub)
  if(record(c.key).full){
   const img=document.createElement('img')
   img.alt='';img.src=record(c.key).low;b.prepend(img)
  }
  b.onclick=()=>{
   hand.querySelector('.selected')?.classList.remove('selected')
   if(focused===i){state.info=null;focused=null}else{state.info=c;focused=i;b.className='selected'}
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
  if(c?.key){const b=document.createElement('button');b.textContent='Inspect';b.onclick=()=>{state.info=c;$('inspect').close()};el.prepend(b)}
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
$('mode').onchange=()=>$('level').disabled=$('mode').value==='local'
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
 const decks=selection(),config={mode:$('mode').value,format:$('format').value,level:$('level').selectedIndex}
 try{decks.forEach(d=>validate(d,config.format))}catch(e){error(e.message);return}
 audio.start();clips=[];state.fx=null;state.view=null;state.history=[];seen.clear();$('start').disabled=true
 $('loading').textContent='Starting Core · verifying Lua…'
 worker=new Worker('./core/mr5-worker.mjs',{type:'module'})
 worker.onerror=e=>error(e.message||'Worker unavailable')
 worker.onmessage=({data})=>{
  if(data.error)return error(data.error)
  busy=false;$('entry').hidden=true
  $('latency').textContent=Math.round(performance.now()-waiting)+' ms'
  $('record').hidden=config.mode==='local'||!window.MediaRecorder||!recorder.captureStream
  const v=data.view
  if(v.handoff){
   $('detail').replaceChildren();$('status').textContent=''
   $('lock').hidden=false;$('pass').textContent='Pass to '+(v.handoff==='a'?'Agoni':'Yukira')
   state.before=null;state.view=null;state.mode='title';return
  }
  $('lock').hidden=true;state.before=state.view;state.view=v;state.mode='duel'
  state.history.push(...v.events.map(({frame,before,...event})=>event))
  for(const item of v.events)if(item.key&&record(item.key).full)requestArt(item.key,settings.low)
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
function frame(now){
 const dt=Math.min(.5,(now-last)/1000);last=now
 if(state.fx&&(state.fx.progress+=dt/state.fx.duration)>=1)advance()
 audio.tick(state.speed,!!state.fx)
 const ev=state.fx?.event
 const display=ev?.frame?{...state,view:ev.frame,before:ev.before}:state
 world?.render(Math.min(.1,dt),display)
 const g=$('overlay').getContext('2d');g.clearRect(0,0,g.canvas.width,g.canvas.height)
 if(display.view)hud(g,images,display)
 if(saving?.state==='recording'&&display.view){
  ctx.drawImage($('world'),0,0,1280,720)
  hud(ctx,images,{...display,paintHand:true,tip:state.fx?null:$('prompt').textContent})
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
