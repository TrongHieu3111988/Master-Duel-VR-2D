import {canvas,model} from './head.mjs'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {scene} from '../dist/world/scene.mjs'
import {createLocalDuel,decks} from '../dist/core/local-duel.mjs'
import {choose} from '../dist/core/brain.mjs'
import {queue,useEvent} from '../dist/core/display.mjs'
import {faces} from '../dist/world/portraits.mjs'
import {hud,portrait} from '../dist/world/hud.mjs'
const {GlobalFonts,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
for(const f of ['Orbitron','Rajdhani'])GlobalFonts.registerFromPath('dist/art/'+f.toLowerCase()+'-latin-700-normal.woff2',f)
const images={};for(let [k,f] of Object.entries({y:'Yukira-front',a:'Agoni-front',atlas:'atlas'}))images[k]=await loadImage('dist/art/'+f+(k==='atlas'?'.webp':'.png'))
images.y=portrait(images.y);images.a=portrait(images.a)
for(const k of ['y','a'])faces(images,k,await loadImage('dist/art/'+(k==='y'?'Yukira':'Agoni')+'-faces.png'))
const {seeds}=JSON.parse(fs.readFileSync('qa/regression.json'))
seeds['summon.synchro']={seed:49,testing:true,deckY:'aurora',deckA:'shrine',step:5,seq:32}
seeds['alternate']={seed:29,testing:true,deckY:'aurora',deckA:'orbit',step:50,seq:131}
seeds['third']={seed:139,testing:true,deckY:'aurora',deckA:'shrine',step:8,seq:40}
const mobile=process.argv.includes('--mobile')
const match=process.argv.includes('--match'),film=process.argv.includes('--film')||match||process.argv.includes('--mr5'),folder=process.argv.includes('--mr5')?'mr5':match?'match':'frames'
const W=mobile?915:film?768:1280,H=mobile?412:W*9/16,c=mobile?canvas(Math.round(W*.74),Math.round(H*.74)):canvas(W,H),settings={cityArt:images,capture:true,cut:!match,tempo:match?'Fast':'Full',flash:.85,low:mobile}
const loading=performance.now(),s=scene(c,W,H,settings,model);await s.ready;const loadMs=performance.now()-loading;console.log(s.registry,loadMs)
fs.mkdirSync('evidence/'+folder,{recursive:true})
let n=0,perf=[]
function frame(name,state,dt=1/30){
 let st=performance.now();s.render(dt,state)
 let out=c.capture(),end=performance.now();if(mobile){const res=document.createElement("canvas");res.width=W;res.height=H;res.getContext("2d").drawImage(out,0,0,W,H);out=res}
 hud(out.getContext('2d'),images,{...state,paintHand:true})
 fs.writeFileSync('evidence/'+(film?folder+'/'+String(n++).padStart(5,'0'):name)+'.jpg',out.toBuffer('image/jpeg',93))
 perf.push({name,ms:end-st,bounds:s.bounds(),textures:s.renderer.info.memory.textures,...s.renderer.info.render})
}
function sample(key){
 const cfg=seeds[key],g=createLocalDuel(cfg)
 let pos=0,events,v,prev
 for(let j=0;j<=cfg.step;j++){
  const p=g.prompt();v=g.view(p.player);const a=choose(v,p.player==='a'?cfg.seed%4:(cfg.seed+1)%4)
  prev=g.view('y');if(!g.submit(p.player,a.id,p.version))throw Error('sample failed')
  events=g.events(pos);pos+=events.length
 }
 const e=events.find(e=>e.seq===cfg.seq)
 if(!e)throw Error(key)
 const fx=queue(events,settings,new Set).find(q=>q.event.seq===e.seq)
 if(fx)fx.progress=.74
 return {mode:'duel',angle:'A',speed:178,view:g.view('y'),history:g.events().filter(useEvent),fx,prev,before:prev,distance:47}
}
if(process.argv.includes('--mr5')){
 const {env}=await import('./core-env.mjs')
 const {session}=await import('../dist/core/mr5-session.mjs')
 const {decide}=await import('../dist/core/choices.mjs')
 const game=session(env,Number(process.env.SEED||1)),seen=new Set(),log=[]
 let view=game.next(),angle='A',distance=117,history=[]
 const draw=(v,before,fx,count,tag,tip)=>{
  const start=n
  for(let i=0;i<count;i++){
   if(fx)fx.progress=i/count
   distance+=132/3.6/12
   frame(tag,{mode:'duel',speed:132,angle,view:v,before,fx,distance,history,tip},1/12)
  }
  log.push({start,count,tag,tip})
 }
 for(let k=0;k<500;k++){
  for(const fx of queue(view.events,settings,seen)){
   const {frame:v,before,...event}=fx.event
   history.push(event)
   if(event.type==='turn')angle=event.player==='a'?'B':'A'
   draw(v,before,fx,Math.ceil(fx.duration*12),[event.type,event.kind,event.key].filter(Boolean).join('.'))
  }
  if(view.result){draw(view,null,null,24,'result');break}
  const a=decide(view.actions,view.step)
  draw(view,null,null,5,'decision',a.label)
  view=game.next(a.id)
 }
 game.close()
 if(!view.result)throw Error('Unfinished match')
 fs.writeFileSync('evidence/mr5-log.json',JSON.stringify({log,history,result:view.result},null,2))
 console.log(n,view.result)
}else if(mobile){
 const x=sample('summon.synchro')
 for(let i=0;i<12;i++)frame('mobile',{...x,fx:null,angle:'A',distance:44+i})
}else if(match){
 const keys=Object.keys(decks),seed=+(process.argv[3]||49),g=createLocalDuel({seed,testing:true,deckY:'aurora',deckA:'shrine'})
 let current=0,angle='A',history=[],seen=new Set(),step=0
 function record(events,before,delay=4){
  history.push(...events.filter(useEvent))
  const view=g.view('y'),state={mode:'duel',speed:178,view,history,before,showLog:true}
  const play=(name,N,fx=null)=>{for(let i=0;i<N;i++){
    if(fx)fx.progress=i/N
    frame(name,{...state,angle,fx},1/12)
  }}
  for(const fx of queue(events,settings,seen)){
   if(fx.event.type==='turn')angle=fx.event.player==='y'?'A':'B'
   play(fx.event.type,Math.ceil(fx.duration*12),fx)
  }
  play('table',view.result?25:delay)
  current+=events.length
 }
 record(g.events(),null,11)
 while(!g.view('y').result){
  const p=g.prompt(),v=g.view(p.player),a=choose(v,p.player==='a'?seed%4:(seed+1)%4),before=g.view('y')
  if(!g.submit(p.player,a.id,p.version)||step++>1500)throw Error('decision')
  record(g.events(current),before)
 }
 fs.writeFileSync('evidence/match-log.json',JSON.stringify({seed,recording:g.recording(),events:g.events(),final:g.view('y').result},null,1))
 console.log(g.view('y').result,n)
}else if(!film){
 for(let mode of ['title','aerial','race','grid'])frame(mode,{mode:mode==='grid'?'race':mode,distance:mode==='aerial'?10:67,gap:mode==='grid'?0:-2,counter:mode==='grid'?3:0,speed:mode==='race'?164:0,remaining:600})
 for(let key of ['summon.synchro','alternate','third','summon.link','summon.pendulum','summon.fusion','summon.ritual','summon.xyz','negate-summon','damage','chain2','multi','attack-impact']){
  let x=sample(key)
  if(key==='attack-impact')x.view=x.prev
  frame(key,{...x,fx:key==='multi'?null:x.fx})
 }
 let x=sample('summon.synchro')
 if(x.fx.event.key!=='stardust')throw Error('Wrong hero')
 fs.writeFileSync('evidence/hero-event.json',JSON.stringify(x.fx.event,null,2))
 for(const progress of [.08,.23,.45,.62,.83,.96])frame('stage-'+progress,{...x,fx:{...x.fx,progress}})
 for(let angle of ['A','B'])frame('camera-'+angle,{...x,fx:null,angle,showLog:true,info:x.view.hand[0]||x.view.players.y.field[0]})
 const y=sample('multi')
 frame('formation',{...y,fx:null});frame('turn',{...y,fx:{event:{type:'turn',turn:y.view.turn,player:y.view.turnPlayer},progress:.58}})
}else{
 const fps=12
 let distance=20
 const seq=(name,count,state)=>{for(let i=0;i<count;i++){
  const p=i/count,x=state(p);distance+=x.speed/3.6/fps
  frame(name,{...x,distance},1/fps)
 }}
 seq('grid',fps*2,p=>({mode:'race',counter:2-2*p,remaining:500,gap:0,speed:0}))
 seq('race',fps*3,p=>({mode:'race',speed:195*p,remaining:500-81*p*p,lane:-1.3-1.3*Math.sin(p*Math.PI),gap:Math.sin(p*5)}))
 for(let k of ['summon.synchro','summon.fusion','summon.xyz','summon.ritual','summon.link','summon.pendulum','attack-impact']){
  const x=sample(k);x.speed=99
  if(k==='attack-impact')x.view=x.prev
  seq(k,k==='attack-impact'?14:72,p=>({...x,fx:{...x.fx,progress:p}}))
  seq('field',10,()=>({...x,fx:null,angle:k==='summon.link'?'B':'A'}))
 }
}
fs.writeFileSync('evidence/'+(process.argv.includes('--mr5')?'mr5':mobile?'mobile':match?'match':film?'film':'frames')+'.json',JSON.stringify({W,H,loadMs,perf},null,2))
