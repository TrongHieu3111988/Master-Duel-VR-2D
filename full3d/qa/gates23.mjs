import {canvas,model} from '../qa/head.mjs'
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

import {env} from '../qa/core-env.mjs'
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
function snap(k,z){
 s.render(1/30,z)
 const a=c.capture()
 if(z.view)hud(a.getContext('2d'),images,{...z,paintHand:true})
 fs.writeFileSync(out+'/stills/'+k+'.jpg',a.toBuffer('image/jpeg',94))
}
snap('city',{mode:'aerial',speed:156,distance:110})
import assert from 'node:assert/strict'
import {engine} from '../dist/core/ocg.mjs'
import {deck} from '../dist/core/registry.mjs'
const warning=84749824,meister=73218792
function begin(){
 const a={...deck,main:[warning,...deck.main.slice(1)]}
 for(let seed=1;seed<1800;seed++){
  const g=engine(env,seed,[a,deck])
  if(g.view(0).hand.some(c=>c.key==='ocg'+warning)&&g.view(1).hand.some(c=>c.key==='ocg'+meister))return g
  g.close()
 }
 throw Error('Fixture unavailable')
}
const verifyCounter=(_,fn)=>fn()
for(const activation of [false])verifyCounter('Solemn Warning stops Junk Meister '+(activation?'activation':'Normal Summon')+' without a successful reveal',()=>{
 const g=begin(),events=[];let captured=false
 function step(a){
  const before=g.view(0)
  g.submit(g.current,a.id)
  const view=g.view(0)
  const fx=queue(view.events,{tempo:'Full',flash:.75},new Set()).find(x=>x.event.type==='negate-summon')
  if(view.attempts.length&&!captured){snap('warning-window',{view,before,mode:'duel',angle:'B',speed:157,showLog:true,history:events,tip:'Summon pending'});captured=true}
  if(fx){fx.progress=.46;snap('negated',{view,before,fx,mode:'duel',angle:'B',speed:157,showLog:true,history:events})}
  events.push(...g.publicField().events)
 }
 function find(verb,code){
  for(let i=0;i<40;i++){
   const options=g.actions(g.current)
   const a=options.find(x=>x.verb===verb&&(!code||x.code===code))
   if(a)return a
   const fallback=options.find(x=>['Pass','Place','Attack position'].includes(x.verb))
   if(!fallback)throw Error(options.map(o=>o.label).join(', '))
   step(fallback)
  }
  throw Error('No prompt '+verb)
 }
 try{
  step(find('Set spell',warning))
  step(find('End'))
  const a=find(activation?'Activate':'Summon',meister)
  assert.equal(g.current,1)
  step(a)
  if(activation)step(find('Choose',44508094))
  const counter=find('Chain',warning)
  assert.equal(g.publicField().players.a.field.length,0,'An unconfirmed summon must not enter the hologram formation')
  if(!activation)assert.deepEqual(g.publicField().attempts,[{player:'a',key:'ocg'+meister}])
  assert.equal(g.current,0)
  step(counter)
  find('End')
  const v=g.publicField()
  assert.equal(v.players.y.lp,6000)
  assert.equal(v.players.a.field.length,0)
  assert(v.players.a.graveyard.some(c=>c.key==='ocg'+meister))
  assert(!events.some(e=>e.type==='summon'&&e.key==='ocg'+meister))
  if(activation)assert.equal(g.diagnostics().counts.CHAIN_NEGATED,1)
  else assert.equal(events.filter(e=>e.type==='negate-summon'&&e.key==='ocg'+meister).length,1)
  assert.equal(v.attempts.length,0)
  assert.equal(v.chain.length,0)
 }finally{g.close()}
})
