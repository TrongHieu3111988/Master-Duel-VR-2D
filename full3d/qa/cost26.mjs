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
const g=canvasForHud(),cost=[],render=s.renderer.render.bind(s.renderer)
function canvasForHud(){return createRequire(import.meta.url)('@napi-rs/canvas').createCanvas(W,H).getContext('2d')}
let totalPost=0,totalWorld=0,pose=0
s.renderer.render=function(scene,camera){
 let t=performance.now()
 render(scene,camera);gl.finish()
 if(scene===s.root)totalWorld+=performance.now()-t
 else totalPost+=performance.now()-t
}
for(const obj of Object.values(s.riders)){
 const f=obj.update.bind(obj)
 obj.update=(...args)=>{let a=performance.now();f(...args);pose+=performance.now()-a}
}
for(const [angle,major] of [['A',false],['B',false],['A',true]]){
 const state={...frames.stardust,fx:major?frames.stardust.fx:null,angle,paintHand:true,distance:131}
 const samples=[]
 for(let i=-4;i<20;i++){
  if(major)state.fx.progress=.485+.014*i
  totalPost=totalWorld=pose=0
  const t=performance.now()
  s.render(1/60,state);gl.finish()
  const t2=performance.now()
  g.clearRect(0,0,W,H);hud(g,images,state);const t3=performance.now()
  if(i>=0)samples.push({pose,totalWorld,totalPost,hudSubmit:t3-t2,other:t2-t-pose-totalWorld-totalPost})
 }
 const med=Object.fromEntries(Object.keys(samples[0]).map(k=>[k,samples.map(x=>x[k]).sort((a,b)=>a-b)[9]]))
 let lights=0,shadowLights=0
 s.root.traverseVisible(o=>{if(o.isLight&&o.intensity>0){lights++;if(o.castShadow)shadowLights++}})
 console.log(JSON.stringify({angle,major,med,lights,shadowLights,stats:s.stats()}))
 cost.push({angle,major,med,lights,shadowLights,stats:s.stats(),samples})
}
fs.writeFileSync(out+'/costs.json',JSON.stringify(cost,null,2))
