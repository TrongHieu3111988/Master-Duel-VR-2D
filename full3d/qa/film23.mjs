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
images.command=await loadImage('dist/art/command23.png')
images.y=portrait(images.y);images.a=portrait(images.a)
for(const k of ['y','a'])faces(images,k,await loadImage('dist/art/'+(k==='y'?'Yukira':'Agoni')+'-faces.png'))

import {env} from './core-env.mjs'
import {observe} from '../dist/core/observe.mjs'
import {requestArt} from '../dist/world/artwork.mjs'
const out=process.env.OUT||'evidence'
const mobile=process.argv.includes('--mobile'),test=process.argv.includes('--bench'),fast=process.argv.includes('--check')
const W=mobile?916:test?1280:864,H=mobile?412:W*9/16,c=canvas(W,H)
const settings={cityArt:images,capture:true,cut:true,tempo:'Full',flash:.75,low:mobile}
const loading=performance.now(),s=scene(c,W,H,settings,model)
await s.ready
const loadMs=performance.now()-loading
const gl=c.getContext('webgl2'),reports=[]
const samples=['stardust','fusion','xyz','ritual','link','pendulum','speeder','attack','turn']
const frames={}
fs.mkdirSync(out+'/stills',{recursive:true})
for(const k of samples){
 const z=observe(env,k,'Full',k==='speeder'||k==='stardust'?5:1)
 const e=z.fx.event
 frames[k]=z
 const start=performance.now()
 await Promise.all([e.key,...(e.materials||[]).map(m=>m.key),...Object.values(z.view.players).flatMap(p=>p.field.map(c=>c.key))].filter(Boolean).map(x=>requestArt(x,mobile)))
 console.log(k,e.key,z.step,'art',Math.round(performance.now()-start))
}
if(test){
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

 for(const k of ['stardust','fusion','xyz','attack','turn'])bench(k,frames[k])
 bench('Camera A',{...frames.stardust,fx:null,angle:'A'})
 bench('Camera B',{...frames.stardust,fx:null,angle:'B'})
 bench('Formation',{...frames.pendulum,fx:null})
 fs.writeFileSync(out+'/bench'+(mobile?'-mobile':'')+'.json',JSON.stringify({loadMs,renderer:gl.getParameter(gl.RENDERER),width:W,height:H,reports},null,2))
 console.table(reports)
}else{
 async function render(z,file){
  s.render(1/12,z)
  await s.flush()
  const img=c.capture()
  hud(img.getContext('2d'),images,{...z,paintHand:true})
  fs.writeFileSync(file+'.jpg',img.toBuffer('image/jpeg',94))
 }
 for(const angle of ['A','B'])await render({...frames.stardust,fx:null,angle},out+'/stills/'+(mobile?'mobile-':'')+'camera-'+angle)
 if(!mobile){
  for(const [k,z] of Object.entries(frames)){
   const n=Math.round(z.fx.duration*12)
   fs.mkdirSync('evidence/'+k,{recursive:true})
   for(let i=0;i<n;i++){
    z.fx.progress=i/n;z.distance=125+z.speed*i/43.2
    const still=i===Math.floor(n*(k==='attack'?.45:.71))||k==='stardust'&&[9,16,22,30,41,54,61,74].includes(i)
    if(fast&&!still)continue
    const file='evidence/'+k+'/'+String(i).padStart(4,'0')
    await render(z,file)
    if(still)fs.copyFileSync(file+'.jpg',out+'/stills/'+k+'-'+i+'.jpg')
   }
   console.log('frames',k,n)
  }
  fs.writeFileSync(out+'/events.json',JSON.stringify(Object.fromEntries(Object.entries(frames).map(([key,v])=>[key,{step:v.step,seed:v.seed,event:v.fx.event}])),null,1))
 }
}
