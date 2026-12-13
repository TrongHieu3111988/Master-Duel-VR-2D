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
const match=process.argv.includes('--match'),film=process.argv.includes('--film')||match,folder=match?'match':'frames'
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
const gl=c.getContext('webgl2'),reports=[]
const bench=(name,x)=>{
 const ms=[],calls=[],tris=[]
 const n=36
 for(let i=-5;i<n;i++){
  if(x.fx)x.fx.progress=i<0?.4:i/n
  x.distance+=.8
  const a=performance.now()
  s.render(1/60,x);gl.finish()
  const time=performance.now()-a
  if(i<0)continue
  ms.push(time);calls.push(s.renderer.info.render.calls);tris.push(s.renderer.info.render.triangles)
 }
 ms.sort((a,b)=>a-b)
 const mean=ms.reduce((a,b)=>a+b)/n
 const stats={name,n,mean,FPS:1000/mean,p50:ms[17],p95:ms[34],max:ms[35],calls:Math.max(...calls),triangles:Math.max(...tris),textures:s.renderer.info.memory.textures}
 reports.push(stats)
}
const hero=sample('summon.synchro'),multi=sample('multi')
bench('Camera A',{...hero,fx:null});bench('Camera B',{...hero,angle:'B',fx:null})
bench('Multiple monsters',{...multi,fx:null});bench('Synchro',hero)
bench('Fusion',sample('summon.fusion'));bench('Impact',sample('attack-impact'))
bench('Turn',sample('turn'))
fs.writeFileSync('evidence/benchmark'+(mobile?'-low':'')+'.json',JSON.stringify({loadMs,renderer:gl.getParameter(gl.RENDERER),width:c.width,height:c.height,reports},null,2))
console.table(reports)
