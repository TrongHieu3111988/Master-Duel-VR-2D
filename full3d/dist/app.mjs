import {session} from './core/transport.mjs'
import {faces} from './world/portraits.mjs'
import {dashboard} from './compatibility.mjs'
import {other,cards,phases,monsterZones,spellZones} from './core/local-duel.mjs'
import {choose,all} from './core/brain.mjs'
import {names,stat,stats,describe,queue,useEvent} from './core/display.mjs'
import {button as btn,esc,select,face,deckNames,library,builder,unique} from './decks.mjs'
import {sound} from './sound.mjs'
import {hud,portrait} from './world/hud.mjs'
import {scene} from './world/scene.mjs'
const $=id=>document.getElementById(id),ui=$('ui'),overlay=$('overlay'),screen=$('world'),glass=$('hud'),ctx=glass.getContext('2d'),images={}
const settings={tempo:'Full',flash:.8,once:true,sfx:.55,ambience:.52,music:.24,mute:false,reduce:false,low:innerWidth<960,chain:'Auto',autoCamera:true,deck:'aurora',rival:'horizon',difficulty:'Normal',rider:'y',rule:'Standard',race:false,paint:'Factory'}
try{Object.assign(settings,JSON.parse(localStorage.getItem('mc-settings')||'{}'))}catch{}
if(!library()[settings.deck])settings.deck='aurora'
if(!library()[settings.rival])settings.rival='horizon'
const save=()=>{try{localStorage.setItem('mc-settings',JSON.stringify(settings))}catch{notify('Storage is unavailable. Settings apply to this tab.')}}
const audio=sound(settings),state={mode:'title',angle:'A',lead:settings.rider,speed:0,showLog:innerWidth>1100,history:[],view:null,fx:null}
let coach=false,cpu=false,scene3d,g=null,local=false,training=false,kind='',seat='y',busy=false,until=0,decision=null,seq=0,stack=[],seen=new Set(),prompt=null,choice=[],pinned=false,hoverUntil=0,last=0,beat=0,notice,handing=false,rate='',fps=[],drive={},explore=false,software=false
const short=p=>names[p].split(' ')[0]
const primary=(s,a)=>btn(s,a,'primary')
function notify(t){$('toast').textContent=t;clearTimeout(notice);notice=setTimeout(()=>$('toast').textContent='',3100)}
function modal(title,html,wide=false,locked=false){
 ui.inert=true;overlay.innerHTML='<div class="shade"><section class="modal '+(wide?'wide':'')+'" role="dialog" aria-label="'+esc(title)+'"><div class="row between"><h2>'+esc(title)+'</h2>'+(locked?'':btn('×','close','icon','aria-label="Close"'))+'</div>'+html+'</section></div>'
}
function close(){ui.inert=false;overlay.replaceChildren()}
const checkbox=(k,t)=>'<label class="check"><input id="'+k+'" type="checkbox" '+(settings[k]?'checked':'')+'>'+t+'</label>'
const values=list=>Object.fromEntries(list.map(x=>[x,x]))
const picker=(k,t,list)=>select(k,t,Array.isArray(list)?values(list):list,settings[k])
function bind(keys){
 for(const k of keys){const n=$(k);n.oninput=()=>{settings[k]=n.type==='checkbox'?n.checked:n.type==='range'?+n.value:n.value;save()}}
}
function preferences(){
 modal('Settings','<div class="fields">'+picker('tempo','Cinematics',['Full','Fast','Competitive'])+picker('chain','Response',['On','Auto','Off'])+['sfx','music','ambience','flash'].map((k,i)=>'<label class="field"><span>'+['Sound effects','Music','Road ambience','Summon lights'][i]+'</span><input type="range" id="'+k+'" min="0" max="1" step=".05" value="'+settings[k]+'"></label>').join('')+checkbox('mute','Mute all')+checkbox('once','First reveal only')+checkbox('reduce','Reduce motion')+checkbox('autoCamera','Switch view on turn')+checkbox('low','Lower resolution on reload')+'</div><p>'+esc(rate)+(g?' · Rules '+g.mode:'')+' · '+(software?'WebGL2 unavailable • tactical mode':cpu?'CPU 3D • low detail':'WebGL2 • adaptive resolution')+'</p><div class="row">'+primary('Done','close')+btn('Credits','credits')+btn(document.fullscreenElement?'Exit fullscreen':'Fullscreen','full')+'</div>')
 bind(['tempo','chain','sfx','music','ambience','flash','mute','once','reduce','autoCamera','low'])
}
function lobby(){
 close();g?.close();g=null;busy=false;coach=false;decision=null;handing=false;pinned=false;stack=[];drive={};explore=false
 Object.assign(state,{mode:'title',speed:settings.reduce?0:36,lead:settings.rider,view:null,fx:null,info:null,angle:'A',lane:-1.3,steer:0,gap:5})
 ui.innerHTML='<div class="cover"></div><div class="lobby"><div class="brand"><i></i> MASTER DUEL <b>VR</b></div><div class="lobbyCore"><div class="caps cyan">Neo-Tokyo　 /　 Riding Duel</div><h1>Meridian<span>Circuit</span></h1>'+primary('PLAY DUEL','play').replace('primary','primary go')+'<div class="lobbyLinks">'+btn('Deck builder','decks')+btn('Collection','collection')+btn('Free ride','ride')+btn('Studio','studio')+btn('Legacy 04','legacy')+'</div></div><div class="lobbyFoot"><span class="dim">UNOFFICIAL　 /　 V2.6.1 DEV  /  MR5</span><span class="cyan">'+(software?'WebGL2 unavailable · tactical mode':cpu?'CPU 3D　 •　 BAY ROUTE':'NEO-TOKYO　 •　 BAY ROUTE')+'</span></div></div><div class="corner">'+btn('District','district')+btn('MR5 Lab','mr5')+btn('Settings','settings')+btn('How to play','help')+'</div>'
}
function setup(){
 modal('Legacy 04 · Local rules','<div class="fields">'+picker('rule','Mode',['Standard','Training','Local 2P','Race for initiative'])+picker('rider','Seat one',names)+picker('deck','Your deck',deckNames())+picker('rival','Opponent deck',deckNames())+picker('paint','Motorcycle trim',['Factory','Chrome','Midnight'])+picker('difficulty','AI level',['Beginner','Normal','Advanced','Expert'])+checkbox('race','Starting grid')+'</div><p>Standard uses a coin toss. Training suggests moves and offers optional AI play. In Local 2P, pass the device behind a privacy screen. Online play is unavailable.</p><p class="gold">Aurora includes Level 8 Synchro routes. Choose Actions to select materials. Local limits apply.</p>'+primary('Start duel','start'))
 bind(['rule','rider','deck','rival','difficulty','race','paint'])
}
function start(){local=settings.rule==='Local 2P';training=settings.rule==='Training';seat=settings.rider;state.lead=seat;state.paint=settings.paint;close();if(settings.race||settings.rule==='Race for initiative')race(false);else toss()}
function toss(won=null){
 const winner=won===null?(crypto.getRandomValues(new Uint8Array(1))[0]<128?'y':'a'):won?state.lead:other(state.lead)
 state.speed=0;state.mode='title';ui.replaceChildren()
 const playerChoice=local||winner===seat
 const first=settings.difficulty==='Beginner'?other(winner):winner
 modal(won===null?'Coin toss':'Checkpoint result','<p class="cyan">'+names[winner]+' won '+(won===null?'the toss.':'the race.')+'</p><div class="row">'+(playerChoice?primary('Go first','first:'+winner)+btn('Go second','first:'+other(winner)):'<p>'+short(winner)+' chose to go '+(first===winner?'first':'second')+'.</p>'+primary('Enter duel','first:'+first))+'</div>',false,true)
}
function duel(first){
 close();const lists=library(),y=state.lead==='y'
 g?.close();g=session()
 seen=new Set;seq=0;state.history=[];state.mode='duel';state.speed=settings.reduce?75:202;state.lane=-1.3;state.gap=5;state.steer=0;state.info=null;state.angle=first==='y'?'A':'B'
 state.braking=state.accelerating=false;state.before=null;state.view=null;prompt=null;handing=false
 seat=local?first:state.lead;ui.replaceChildren()
 request({op:'start',viewer:seat,shared:local,deckY:lists[y?settings.deck:settings.rival],deckA:lists[y?settings.rival:settings.deck],first,level:['Beginner','Normal','Advanced','Expert'].indexOf(settings.difficulty)})
}
function race(isFree){
 explore=isFree;state.mode='race';drive={};close()
 Object.assign(state,{counter:isFree?0:3.1,speed:0,lane:-1.4,steer:0,remaining:560,laps:0,gap:0,rivalDist:0,travel:0,rivalSpeed:0})
 ui.innerHTML='<div class="corner">'+btn(isFree?'Return to lobby':'Skip race',isFree?'lobby':'skiprace')+'</div><div class="hint">W / S • Throttle & brake　 A / D • Steer</div><div class="raceKeys">'+['Left','Right','Brake','Throttle'].map((s,i)=>'<button data-key="'+'adsw'[i]+'">'+s+'</button>').join('')+'</div>'
 ui.querySelectorAll('[data-key]').forEach(n=>{n.onpointerdown=e=>{n.setPointerCapture(e.pointerId);drive[n.dataset.key]=true};n.onlostpointercapture=()=>drive[n.dataset.key]=false})
}
function ride(dt){
 const s=state;s.braking=!!drive.s;s.accelerating=!!drive.w;s.counter-=dt;if(s.counter>0)return
 s.speed=Math.min(275,Math.max(0,s.speed+(drive.w?51:drive.s?-96:s.speed<90?21:-13)*dt))
 s.steer+=(((drive.a?1:0)-(drive.d?1:0))*.41-s.steer)*Math.min(1,dt*7)
 s.lane+=s.steer*dt*19
 if(Math.abs(s.lane)>7.9){s.lane=Math.sign(s.lane)*7.89;s.speed*=.8}
 s.travel+=s.speed*dt/3.6;s.rivalSpeed=Math.min(221,s.rivalSpeed+40*dt);s.rivalDist+=s.rivalSpeed*dt/3.6;s.gap=explore?6:Math.max(-30,Math.min(24,s.travel-s.rivalDist))
 if(Math.abs(s.lane-1.32)<.83&&Math.abs(s.gap)<2.1){s.speed*=.82;s.lane=s.lane<1.32?.42:2.24}
 s.laps=Math.floor(s.travel/(560/3));s.remaining=560-s.travel
 if(explore){s.laps%=3;s.remaining=560-(s.travel%560);return}
 if(s.remaining<=0||s.rivalDist>=560)toss(settings.rule==='Race for initiative'?s.travel>=s.rivalDist:null)
}
async function request(command){
 const current=g
 busy=true;decision=null;ui.inert=true
 let frame
 try{
  frame=await current.send({seat,version:prompt?.version,...command})
  if(g!==current)return
  if(frame.seq!==seq+frame.events.length)throw Error('Sequence mismatch')
 }catch(e){
  if(g===current){busy=false;modal('Duel interrupted','<p>'+esc(e.message)+'</p>'+primary('Lobby','lobby'),false,true)}
  return
 }
 ui.inert=false
 const {events,view}=frame
 seq=frame.seq;seat=frame.seat;handing=frame.locked
 state.history.push(...events.filter(useEvent));stack.push(...queue(events,settings,seen))
 state.before=state.view;state.view=view
 if(!pinned)state.info=null
 prompt=view?.prompt||{version:frame.version};choice=[]
 if(handing){state.before=null;state.info=null;pinned=false;ui.innerHTML='';modal('Pass to '+short(seat),'<p>The previous hand is hidden. Only '+names[seat]+' should continue.</p>'+primary('Reveal my hand','reveal'),false,true);return}
 present()
}
function present(){
 if(stack.length){
  state.fx=stack.shift();busy=true
  if(state.fx.event.type==='turn'&&settings.autoCamera)state.angle=state.fx.event.player==='y'?'A':'B'
  audio.play(state.fx.event,state.fx.duration)
  ui.innerHTML='<div class="corner" style="top:13%">'+btn('Skip','skip')+'</div>'
 }else{busy=false;state.fx=null;plan()}
}
function plan(){
 const v=state.view
 if(v.result)return result()
 const p=prompt,acts=p.choices
 let delay=115
 if(training&&coach&&p.player===seat){decision=choose(v,3);delay=180}
 else if(!local&&p.player!==seat){
  decision={bot:true};delay=settings.tempo==='Competitive'?105:460
 }else if(p.kind==='response'&&(settings.chain==='Off'||settings.chain==='Auto'&&v.chain.at(-1)?.player===seat))decision=acts.find(a=>a.type==='pass')
 else if(['standby','draw','end'].includes(v.phase)&&p.kind==='open'&&acts.length===1)decision=acts[0]
 else if(['response','resolve-summon','mandatory','battle-replay'].includes(p.kind))choice=acts
 if(decision)until=performance.now()+delay
 redraw()
}
function submit(a){
 if(!g||!a||busy||handing)return
 request(a.bot?{op:'think'}:{op:'choose',id:a.id})
}
function result(){
 const v=state.view,r=v.result
 const title=!r.winner?'Draw':local?short(r.winner)+' wins':r.winner===seat?'Victory':'Defeat'
 ui.innerHTML=''
 modal(title,'<p class="caps cyan">'+(r.reason||'').replaceAll('-',' ')+'　 /　 TURN '+v.turn+'</p><h3>Yukira　'+v.players.y.lp+' LP　 •　 Agoni　'+v.players.a.lp+' LP</h3><p>'+state.history.filter(e=>e.type==='summon').length+' summons　 ·　 '+state.history.filter(e=>e.type==='activate').length+' activations</p><div class="row">'+primary('Rematch','rematch')+btn('Lobby','lobby')+'</div>',false,true)
}
const source=id=>all(state.view).find(c=>c.id===id)
function cname(id){const c=source(id);return (cards[c?.key]?.name||'Face-down')+(c?.zone?' ['+c.zone+']':'')}
function titleOf(a){
 let name=a.label
 if(a.source)name+=' · '+cname(a.source)
 if(a.target){
  const target=source(a.target)
  const duplicate=target?.place==='hand'&&state.view.hand.filter(c=>c.key===target.key).length>1
  name+=' → '+cname(a.target)+(duplicate?' · hand '+(state.view.hand.findIndex(c=>c.id===a.target)+1):'')
 }
 if(a.position)name+=' · '+a.position
 if(a.materials?.length)name+=' / '+a.materials.map(cname).join(' + ')
 if(a.units)name+=' / '+a.units.map(cname).join(' + ')
 return name
}
function choosePanel(){
 if(!choice.length)return ''
 let html='',action=choice[0],k=prompt.kind
 const groups=new Map
 for(const a of choice){let key=titleOf(a);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a)}
 let heading=({'response':'Respond to '+(state.view.chain.length?'Chain '+state.view.chain.length:'the action'),'resolve-summon':'Choose materials',mandatory:'Discard to six','battle-replay':'Choose an attack target'})[k]||'Choose an action'
 if(groups.size>1){
  html=[...groups.entries()].map(([label,list],i)=>btn(esc(label),list.length===1?'act:'+list[0].id:'group:'+i,list[0].type==='pass'?'primary':'')).join('')
 }else if(choice.length>1){
  heading=action.label+' • Select zone'
  html=choice.map(a=>btn(esc(a.destinations?.join(' + ')||[a.zone,a.dest].filter(Boolean).join(' / ')||a.label),'act:'+a.id)).join('')
 }else html=primary(esc(titleOf(action)),'act:'+action.id)
 return '<div class="drawer"><div class="row between"><h3>'+esc(heading)+'</h3>'+(k==='open'||choice.length!==prompt.choices.length?btn(k==='open'?'Cancel':'Back','backchoice','icon'):'')+'</div><div class="row">'+html+'</div></div>'
}
function redraw(){
 const v=state.view,p=prompt,can=!decision&&p.player===seat&&!busy,acts=can?p.choices:[],extras=acts.filter(a=>!['pass','advance'].includes(a.type))
 const legal=id=>extras.some(a=>a.source===id)
 const hint=decision?(p.player===seat?'':'Agoni'===short(p.player)?'Agoni is choosing…':'Yukira is choosing…'):training?'Try '+titleOf(choose(v,3)):p.kind==='open'&&v.phase==='main1'?'Select a card or open Actions':''
 ui.innerHTML='<div class="lower">'+btn('Menu','menu')+btn('Cam '+state.angle,'camera')+btn('Field','field')+(training?btn(coach?'Take over':'Auto play','coach'):'')+'</div><div class="toolbar">'+btn('Chain '+settings.chain,'chain')+btn('Log','log')+btn('Info','info')+'</div>'+
 (hint&&!choice.length?'<div class="hint">'+esc(hint)+'</div>':'')+
 '<div class="hand">'+v.hand.map(c=>face(c.key,'card:'+c.id,legal(c.id)?'legal':'')).join('')+'</div>'+
 '<div class="controls">'+(can&&extras.length?primary('Actions','actions'):'')+acts.filter(a=>a.type==='advance'||a.type==='pass').map(a=>btn(a.next==='end'?'End phase':a.label,'act:'+a.id,a.type==='pass'?'primary':'')).join('')+'</div>'+choosePanel()
 ui.querySelectorAll('.hand button').forEach(n=>n.onpointerenter=e=>{if(!pinned&&e.pointerType==='mouse'){state.info=source(+n.dataset.do.split(':')[1]);hoverUntil=performance.now()+5000}})
}
function inspect(id){
 const c=source(id);if(!c?.key)return
 state.info=c;hoverUntil=performance.now()+5000
 if(!decision&&prompt.player===seat){
  const acts=prompt.choices.filter(a=>a.source===id)
  if(acts.length){choice=acts;redraw()}
 }
}
function field(){
 const v=state.view
 const item=c=>c.key?btn(esc(cname(c.id)+' '+stat(cards[c.key])+' '+stats(cards[c.key])),'detail:'+c.id):'Face-down'
 function board(id){
  let pl=v.players[id]
  const grid=zones=>'<div class="zones">'+zones.map(z=>{
   const c=pl.field.find(c=>c.zone===z)
   return c?'<div><small>'+z+' '+(c.face?(c.position||'Scale '+cards[c.key]?.scale):'Set')+'</small><br>'+item(c)+(c.materials||[]).map(item).join('')+'</div>':'<span class="'+(pl.linked.includes(z)?'linked':'free')+'">'+z+'</span>'
  }).join('')+'</div>'
  const pile=(label,arr)=>'<details><summary>'+label+' ('+arr.length+')</summary><div class="row">'+arr.map(item).join('')+'</div></details>'
  return '<h3 class="'+(id==='y'?'cyan':'violet')+'">'+names[id]+'　•　'+pl.lp+' LP</h3>'+grid(monsterZones)+grid(spellZones)+'<div class="row">'+pile('Graveyard',pl.graveyard)+pile('Banished',pl.banished)+pile('Face-up extra',pl.faceUpExtra)+(id===seat?pile('Extra',v.extra):'Hand '+pl.handCount+'　 Deck '+pl.deck)+'</div>'
 }
 modal('Tactical field',board(other(seat))+board(seat)+'<p>S1 and S5 hold Pendulum Scales. Cyan vacant zones are linked. E1 and E2 are shared.</p>',true)
}
function detail(c){
 if(!c?.key)return
 const d=cards[c.key],acts=!decision&&prompt.player===seat?prompt.choices.filter(a=>a.source===c.id):[]
 modal(d.name,'<p class="cyan">'+stat(d)+'　'+stats(d)+'</p><p>'+esc(d.text||'Normal Monster')+'</p><div class="row">'+btn('Field','field')+(acts.length?primary('Actions','from:'+c.id):'')+'</div>')
}
function menu(){
 modal('Duel menu','<div class="row">'+primary('Resume','close')+btn('Settings','settings')+btn('Full history','history')+btn('Surrender','surrender')+'</div>')
}
function act(str){
 const [a,k]=str.split(':')
 audio.start();audio.click()
 if(a==='close')close()
 if(['play','decks','collection'].includes(a))location.assign('./ride.html'+(a==='play'?'':'#decks'))
 if(a==='legacy')setup()
 if(a==='start'){if(!library()[settings.deck])settings.deck='aurora';if(!library()[settings.rival])settings.rival='horizon';start()}
 if(a==='first')duel(k)
 if(a==='rematch'){lobby();start()}
 if(a==='settings')preferences()
 if(a==='full'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>notify('Fullscreen is unavailable'))}
 if(a==='lobby')lobby()
 if(a==='help')modal('How to play','<p>Choose Play duel, a deck and a mode. Training suggests legal moves. Optional starting grid controls use W, A, S, D or the touch pedals.</p><p>Choose a glowing hand card, select its action and tap the destination. Actions also lists field, Graveyard and Extra Deck effects. Confirm targets and materials in the same panel.</p><p>Enter Battle Phase and use Actions to attack. No battles on turn one. End phase hands off the turn after legal responses and discards.</p><p>Chain On offers all available responses. Auto skips your own chain links. Off passes optional responses. Open Field to inspect both sides.</p>'+primary('Got it','close'))
 if(a==='credits')modal('Credits','<p>Meridian Circuit · private development build. Original card art proxies, procedural city, vehicles and holograms. Uses owner-provided rider designs.</p><p>© Unity Technologies Japan/UCL　<a href="models/Unity-Chan-License-2.0.pdf">UCL 2.0</a>　<a href="models/EN_Unity-Chan License Terms and Condition_UCL3.0.pdf">UCL 3.0</a></p><p>Three.js MIT • Orbitron and Rajdhani OFL</p>')
 if(a==='district')location.assign('./district.html')
 if(a==='studio')location.assign('./studio.html')
 if(a==='mr5')location.assign('./lab.html')
 if(a==='coverage')dashboard(modal,scene3d?.registry)
 if(a==='ride')race(true)
 if(a==='skiprace')toss(null)
 if(a==='legacy-decks')builder({modal,close,notify,collection:a==='collection',active:settings.deck,choose:k=>{settings.deck=k;if(!library()[settings.rival])settings.rival='horizon';save()}})
 if(a==='reveal'){close();request({op:'reveal'})}
 if(a==='skip'&&state.fx){audio.skip?.();if(stack.some(x=>x.event.type==='turn')&&settings.autoCamera)state.angle=state.view.turnPlayer==='y'?'A':'B';stack=[];state.fx=null;present()}
 if(a==='menu')menu()
 if(a==='history')modal('Duel history','<div>'+state.history.slice().reverse().map(e=>'<p>'+esc(describe(e))+'</p>').join('')+'</div>')
 if(a==='surrender')modal('Surrender this duel?',primary('Confirm surrender','quit')+btn('Resume','close'))
 if(a==='quit'){close();stack=[];request({op:'resign'})}
 if(a==='coach'&&training){coach=!coach;decision=null;choice=[];plan()}
 if(a==='camera'){state.angle=state.angle==='A'?'B':'A';redraw()}
 if(a==='log'){state.showLog=!state.showLog;redraw()}
 if(a==='chain'){settings.chain=({On:'Auto',Auto:'Off',Off:'On'})[settings.chain];save();redraw()}
 if(a==='info'){pinned=!pinned;state.info=pinned?(state.info||state.view.hand[0]||state.view.extra[0]):null;notify(pinned?'Card info pinned':'Card info hidden')}
 if(a==='field')field()
 if(a==='detail')detail(source(+k))
 if(a==='from'){close();inspect(+k)}
 if(a==='card')inspect(+k)
 if(a==='actions'){choice=prompt.choices.filter(a=>a.type!=='advance');redraw()}
 if(a==='group'){let key=unique(choice.map(titleOf))[+k];choice=choice.filter(a=>titleOf(a)===key);redraw()}
 if(a==='backchoice'){choice=prompt.kind==='open'?[]:prompt.choices;redraw()}
 if(a==='act'&&!decision&&seat===prompt.player)submit(prompt.choices[+k])
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act(b.dataset.do)})
document.onkeydown=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;drive[e.key.toLowerCase()]=true;if(e.key==='Escape'){if(busy&&!handing&&!overlay.childElementCount)act('skip');else if(overlay.querySelector('[data-do=close]'))close();else if(g&&state.view&&!state.view.result&&!overlay.childElementCount)menu()}}
document.onkeyup=e=>drive[e.key.toLowerCase()]=false
window.onblur=()=>drive={}
function size(){
 glass.width=Math.min(1920,Math.max(innerWidth,1280));glass.height=glass.width*9/16
 scene3d?.resize(innerWidth,innerHeight)
}
window.addEventListener('resize',size)
function step(now){
 let actual=Math.max(.001,Math.min(.55,(now-last)/1000||.016)),dt=Math.min(.1,actual);last=now
 if(!overlay.childElementCount&&!document.hidden){
  if(state.mode==='race')ride(dt)
  if(state.fx){state.fx.progress+=actual/state.fx.duration;if(state.fx.progress>=1)present()}
  else if(decision&&now>=until)submit(decision)
 }
 if(state.info&&!pinned&&now>hoverUntil)state.info=null
 audio.tick(state.speed,!!state.fx)
 if(scene3d&&!software){try{scene3d.render(dt,state)}catch(e){console.warn('Rendering failure',e);scene3d=null;software=true;notify('Renderer unavailable. Tactical mode enabled.')}}
 ctx.clearRect(0,0,glass.width,glass.height)
 if(software&&state.mode!=='title')fallback(ctx,state)
 if(state.mode!=='title'&&(state.view||state.mode==='race'))hud(ctx,images,state)
 fps.push(now);while(fps[0]<now-1000)fps.shift();rate=fps.length+' FPS'
 requestAnimationFrame(step)
}
function fallback(g,s){
 const w=glass.width,h=glass.height;g.save();g.scale(w/1440,h/810)
 g.fillStyle='#07112a';g.fillRect(0,0,1440,810)
 if(s.mode==='race'){
  g.fillStyle='#122b50';g.fillRect(300,0,840,810);g.fillStyle='#3a80a1'
  for(let i=0;i<12;i++)for(let j=0;j<5;j++)g.fillRect(440+j*140,(i*80+s.travel*5)%900-60,4,38)
  g.fillStyle='#cf68ff';g.fillRect(760,440+s.gap*14,34,62);g.fillStyle='#6af7ff';g.fillRect(700+s.lane*45,440,34,62)
 }else if(s.view){
  for(const [i,p] of [other(seat),seat].entries()){
   const row=s.view.players[p].field
   g.fillStyle=i?'#4beaff':'#d98fff';g.font='bold 22px Rajdhani';g.fillText(names[p]+'   •   '+row.length+' cards',331,187+i*206)
   for(const [j,c] of row.entries()){
    let x=332+j*Math.min(111,787/row.length),y=196+i*206
    g.strokeStyle=g.fillStyle;g.strokeRect(x,y,94,125)
    if(c.face){const k=c.key;if(images.atlas)drawIcon(g,images.atlas,k,x+4,y+4,86,78);g.font='bold 16px Rajdhani';g.fillText(cards[k].name,x+3,y+99,88);g.fillText((cards[k].atk??'')+'  '+c.zone,x+3,y+118)}
    else g.fillText('SET '+c.zone,x+7,y+68,82)
   }
  }
 }
 g.restore()
}
import {art as drawIcon} from './world/hud.mjs'
async function boot(){
 for(const [k,path] of Object.entries({y:'Yukira-front',a:'Agoni-front',atlas:'atlas'})){
  const img=new Image;img.src='art/'+path+(k==='atlas'?'.webp':'.png');img.decode().then(()=>{
   images[k]=k==='atlas'?img:portrait(img)
   if(k!=='atlas'){const sheet=new Image();sheet.src='art/'+(k==='y'?'Yukira':'Agoni')+'-faces.png';sheet.decode().then(()=>faces(images,k,sheet)).catch(()=>{})}
  }).catch(()=>{})
 }
 screen.style.background='center/cover url(art/title.jpg)'
 lobby();size()
 try{
  cpu=!screen.getContext('webgl2',{antialias:!settings.low,powerPreference:'high-performance'});if(cpu)lobby()
  Object.defineProperty(settings,'cityArt',{value:images,enumerable:false});scene3d=scene(screen,innerWidth,innerHeight,cpu?{...settings,cpu:true,low:true}:settings);scene3d.ready.catch(()=>notify('Using development riders • private GLBs unavailable'))
 }catch{software=true;lobby()}
 screen.addEventListener('webglcontextlost',event=>{event.preventDefault();software=true;notify('Graphics interrupted. Duel state preserved.')})
 screen.addEventListener('webglcontextrestored',()=>{software=false;size();notify('Graphics restored')})
 requestAnimationFrame(step)
}
boot()
