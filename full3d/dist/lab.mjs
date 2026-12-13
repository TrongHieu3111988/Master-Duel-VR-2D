import {scene} from './world/scene.mjs'
import {hud,portrait} from './world/hud.mjs'
import {faces} from './world/portraits.mjs'
import {cards} from './core/presentation.mjs'
import {queue,describe} from './core/display.mjs'
import {format,db,deck,validate} from './core/registry.mjs'
import {sound} from './sound.mjs'
const $=id=>document.getElementById(id),images={},settings={low:innerWidth<960,tempo:'Full',flash:.78,cityArt:images,sfx:.42,music:.18},audio=sound(settings)
const state={angle:'A',speed:146,mode:'title',history:[],paintHand:true},seen=new Set(),dialog=document.querySelector('dialog')
let world,worker,busy=false,clips=[],last=0,config=structuredClone(deck)
try{const loaded=JSON.parse(localStorage.getItem('mr5-deck'));if(loaded){validate(loaded);config=loaded}}catch{}
const status=t=>$('status').textContent=t
function registry(){
 const q=$('filter').value.toLowerCase()
 $('list').replaceChildren()
 const rows=Object.values(db).filter(c=>(c.name+c.code).toLowerCase().includes(q)).sort((a,b)=>b.enabled-a.enabled||a.name.localeCompare(b.name))
 $('count').textContent=rows.length+' records · '+format+' community list · Main '+config.main.length+' / Extra '+config.extra.length
 for(const c of rows){
  const a=document.createElement('article'),pile=c.extra?config.extra:config.main,n=pile.filter(id=>id===c.code).length
  if(c.enabled&&!worker)for(const delta of [-1,1]){
   const b=document.createElement('button');b.textContent=delta<0?'−':'+'
   b.disabled=delta<0?!n:n>=(c.limit??3)||pile.length>=(c.extra?15:60)
   b.onclick=()=>{if(delta<0)pile.splice(pile.indexOf(c.code),1);else pile.push(c.code);registry()}
   a.append(b)
  }
  a.append(' '+(c.enabled?n+' × ':'Locked · ')+c.name+'  #'+c.code+' · '+(c.line||c.kind)+' · '+(c.limit===null?'Unlisted':'Limit '+c.limit))
  $('list').append(a)
 }
}
$('filter').oninput=registry
$('registry').onclick=()=>{registry();dialog.showModal()}
$('reset').onclick=()=>{if(!worker){config=structuredClone(deck);registry()}}
$('done').onclick=()=>dialog.close()
$('camera').onclick=()=>{$('camera').textContent='Cam '+(state.angle=state.angle==='A'?'B':'A')}
$('tempo').onchange=()=>settings.tempo=$('tempo').value
$('audio').onclick=()=>{audio.start();settings.mute=!settings.mute;$('audio').textContent=settings.mute?'Sound off':'Sound on'}
const prompts={
 SELECT_IDLECMD:'Choose a play',SELECT_BATTLECMD:'Battle Step',SELECT_PLACE:'Choose an open zone',
 SELECT_POSITION:'Choose battle position',SELECT_EFFECTYN:'Optional effect',SELECT_YESNO:'Confirm choice',
 SELECT_UNSELECT_CARD:'Select or remove materials',SELECT_TRIBUTE:'Choose Tributes',SELECT_CARD:'Choose cards',
 SELECT_CHAIN:'Respond or pass',SELECT_OPTION:'Choose an effect',SORT_CARD:'Order cards'
}
function show(){
 const v=state.view
 if(!v||busy||clips.length||state.fx)return
 const names=xs=>xs.map(c=>cards[c.key]?.name||'Set').join(' · ')
 const last=v.events.at(-1)
 const stack=v.chain.map(e=>'CL'+e.chain+' '+(cards[e.key]?.name||'Effect')).join(' → ')
 const waiting=v.attempts?.length?'Summon pending · '+names(v.attempts):''
 const context=[waiting,stack].filter(Boolean).join('  /  ')||(last?describe(last):'Your decision')
 const result=v.result?.winner?(v.result.winner==='y'?'Yukira':'Agoni')+' wins':'Draw'
 status(v.result?'Finished · '+result:(prompts[v.request]||'Choose a response')+'   /   '+context+'   ·   Opponent hand '+v.players.a.handCount)
 $('panel').scrollTop=0
 $('hand').textContent='Hand  /  '+names(v.hand)+'     •     S/T  /  '+names(v.players.y.spells)+'     •     Rival S/T  /  '+names(v.players.a.spells)
 $('choices').replaceChildren()
 for(const action of v.actions){
  const b=document.createElement('button');b.textContent=action.label
  b.onclick=()=>{if(!busy){busy=true;$('choices').replaceChildren();worker.postMessage({id:action.id})}}
  $('choices').append(b)
 }
}
function advance(){
 state.fx=clips.shift()
 if(!state.fx){show();return}
 if(state.fx.event.type==='turn')state.angle=state.fx.event.player==='a'?'B':'A'
 $('camera').textContent='Cam '+state.angle
 $('hand').textContent=''
 status(describe(state.fx.event));audio.play(state.fx.event,state.fx.duration)
}
$('skip').onclick=()=>{const turn=[state.fx,...clips].filter(c=>c?.event.type==='turn').at(-1)
 if(turn){state.angle=turn.event.player==='a'?'B':'A';$('camera').textContent='Cam '+state.angle}
 clips=[];audio.skip();advance()}
function error(message){
 worker?.terminate();worker=null;busy=false;$('start').disabled=false;$('entry').hidden=false
 status('MR5 stopped · '+message+' · Local rules remain available.')
}
$('start').onclick=()=>{
 try{validate(config)}catch(e){status(e.message);return}
 try{localStorage.setItem('mr5-deck',JSON.stringify(config))}catch{}
 audio.start();busy=true;clips=[];state.fx=null;state.view=null;state.history=[];seen.clear();$('start').disabled=true
 status('Loading MR5 core and verifying scripts…')
 worker=new Worker('./core/mr5-worker.mjs',{type:'module'})
 worker.onerror=e=>error(e.message||'Worker unavailable')
 worker.onmessage=({data})=>{
  if(data.error)return error(data.error)
  busy=false;$('entry').hidden=true
  const v=data.view;state.before=state.view;state.view=v;state.mode='duel'
  state.history.push(...v.events.map(({frame,before,...event})=>event))
  clips=queue(v.events,settings,seen);advance()
 }
 worker.postMessage({start:true,offline:location.search.includes('offline'),deck:config})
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
 if(state.view)hud(g,images,display)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
