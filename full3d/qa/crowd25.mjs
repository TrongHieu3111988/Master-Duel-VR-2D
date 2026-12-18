// Run in the private project root. Set LUA_ROOT to the pinned revision and OUT to an empty private directory.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const read=p=>import(pathToFileURL(resolve(p)))
const {env}=await read('qa/core-env.mjs')
const {engine}=await read('dist/core/ocg.mjs')
const {presets}=await read('dist/core/registry.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {queue}=await read('dist/core/display.mjs')
const decks=Object.values(presets)
const run=(seed,a,b,levels)=>{
 const g=engine(env,seed,[decks[a],decks[b]])
 const turns=new Map()
 let multi=null,peak=null,lastTime=0
 try{
 for(let step=1;step<=2600&&!g.result;step++){
  const p=g.current,viewer=g.view(p),before=g.view(0)
  // Stress only. Prefer the largest legal selection provided by Core in the Pendulum pair.
  const offered=a===4?viewer.actions:[]
  const extra=offered.filter(x=>x.verb==='Choose'&&x.label.includes(' + ')).sort((x,y)=>y.label.split(' + ').length-x.label.split(' + ').length)[0]
  const keep=offered.some(x=>x.verb==='Finish')&&offered.find(x=>x.verb==='Select')
  const act=extra||keep||pilot(viewer,levels[p])
  assert(viewer.actions.some(x=>x.id===act.id))
  const start=performance.now()
  g.submit(p,act.id)
  const view=g.view(0),elapsed=performance.now()-start
  assert(!view.players.a.hand);assert(!g.publicField().hand.length)
  const count=Object.values(view.players).reduce((n,f)=>n+f.field.length,0)
  const fxs=queue(view.events,{tempo:'Full',flash:.75},new Set())
  const z={mode:'duel',view,before,fx:null,angle:'A',speed:161,step,seed,distance:131,elapsed,count}
  for(const v of [view,before]){delete v.actions;delete v.request;delete v.events}
  if(!turns.has(viewer.turn))turns.set(viewer.turn,[])
  turns.get(viewer.turn).push(z)
  if(!peak||z.count>peak.count)peak=z
  const fx=fxs.find(({event:e})=>e.type==='summon'&&e.kind==='pendulum'&&e.group?.length>1)
  if(fx&&!multi)multi={...z,fx,angle:fx.event.player==='a'?'B':'A'}
 }
 assert(g.result&&!g.diagnostics().counts.RETRY)
 return {longest:[...turns.values()].sort((x,y)=>y.length-x.length)[0],peak,multi,result:g.result}
 }finally{g.close()}
}
const {longest,peak,result}=run(22003,0,2,[2,3])
assert.equal(longest.length,124)
assert.equal(peak.count,7)
let multi
for(let seed=1;seed<=35&&!multi;seed++)multi=run(seed,4,4,[2,2]).multi
console.log({longest:longest.length,peak:peak.count,multi:multi?.fx.event,seed:multi?.seed,result})
if(!multi)throw Error("No multiple event")
const root=resolve('qa/film23.mjs')
const source=fs.readFileSync(root,'utf8')
const template=source.slice(0,source.indexOf(" for(const k of ['stardust','fusion','xyz','attack','turn'])bench"))
 .replace("['stardust','fusion','xyz','ritual','link','pendulum','speeder','attack','turn']","['ritual','link','pendulum']")
 .replace("const n=36","const n=Array.isArray(x)?x.length:36")
 .replace("if(x.fx)x.fx.progress=i<0?.4:i/n","const f=Array.isArray(x)?x[Math.max(i,0)]:x;if(f.fx)f.fx.progress=i<0?.4:i/n")
 .replace("x.distance+=.8","f.distance=131+i*.8")
 .replace("s.render(1/60,x)","s.render(1/60,f)")
 .replace("ms[17]","ms[Math.ceil(n*.5)-1]").replace("ms[34]","ms[Math.ceil(n*.95)-1]").replace("ms[35]","ms[n-1]")
const ext=template+`
 const {longest,peak,multi,result}=globalThis.extra
 assertGroup(multi)
 function assertGroup(z){
   if(!z.fx.event.group.every((key,i)=>z.view.players[z.fx.event.player].field.some(c=>c.face&&c.key===key)))throw Error("member not public")
 }
 const framesPath=out+'/pair'
 fs.mkdirSync(framesPath,{recursive:true})
 for(let i=0;i<Math.round(multi.fx.duration*12);i++){
   multi.fx.progress=i/(multi.fx.duration*12);multi.distance=125+multi.speed*i/43.2
   s.render(1/12,multi)
   const img=c.capture()
   hud(img.getContext('2d'),images,{...multi,paintHand:true})
   fs.writeFileSync(framesPath+'/'+String(i).padStart(4,'0')+'.jpg',img.toBuffer('image/jpeg',94))
 }

 for(const k of samples)bench(k,frames[k])
 for(const z of [...longest,peak,multi].filter(Boolean)){
  for(const field of Object.values(z.view.players))for(const monster of field.field){
    if(!monster.face)assert(!monster.key)
    if(monster.key)await requestArt(monster.key,false)
  }
 }
 bench('124 decisions',longest)
 bench('Seven occupants',peak)
 function still(name,z){
  for(let i=0;i<12;i++)s.render(1/60,z)
  const img=c.capture()
  hud(img.getContext('2d'),images,{...z,paintHand:false})
  fs.writeFileSync(out+'/'+name+'.jpg',img.toBuffer('image/jpeg',95))
 }
 for(const angle of ['A','B'])still('crowded-'+angle,{...peak,angle})
 if(multi){
  bench('Multiple Pendulum',multi)
  still('gateway',{...multi,fx:{...multi.fx,progress:.55}})
  still('joined',{...multi,fx:null})
 }
 const times=longest.map(z=>z.elapsed).sort((a,b)=>a-b)
 fs.writeFileSync(out+'/bench-extra.json',JSON.stringify({loadMs,renderer:gl.getParameter(gl.RENDERER),width:W,height:H,reports,longTurn:{seed:peak.seed,turn:longest[0].before.turn,decisions:times.length,peak:peak.count,peakStep:peak.step,corePublicMedian:times[61],corePublicP95:times[117],result},multi:multi&&{seed:multi.seed,step:multi.step,event:multi.fx.event}},null,2))
 console.table(reports)
}`
globalThis.extra={longest,peak,multi,result}
const modulePath=resolve('qa','.v23-supplement-'+process.pid+'.mjs')
fs.writeFileSync(modulePath,ext,{flag:'wx'})
try{await import(pathToFileURL(modulePath))}finally{fs.unlinkSync(modulePath)}
