import './head.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {T,group} from '../dist/world/parts.mjs'
import {entity,record,requestArt} from '../dist/world/artwork.mjs'
import {manager,slots} from '../dist/world/holo.mjs'
import {cards} from '../dist/core/local-duel.mjs'
import {stat,stats} from '../dist/core/display.mjs'
const publicCard={face:true,controller:'y',key:'stardust',zone:'M3',id:42}
test('Face-down instance never resolves any identifying texture or attachment',async()=>{
 const w=await entity({...publicCard,face:false,materials:[1]}).ready
 const x=await entity({...publicCard,face:false,key:'tune'}).ready
 assert.equal(w.plane.material.map,x.plane.material.map)
 assert.equal(w.root.children.length,1);assert.equal(w.rec.key,null)
 w.dispose();x.dispose()
})
test('Runtime mapping, image aspect, transparent border, mobile resolution and texture reuse',async()=>{
 const c=record('stardust')
 assert.equal(c.cid,cards.stardust.cid)
 const a=await requestArt('stardust'),b=await requestArt('stardust',true)
 if(!c.full){assert.equal(a,null);return}
 assert.equal(b.image.width,512);assert.equal(a,await requestArt('stardust'))
 assert.equal(a.image.getContext('2d').getImageData(0,0,1,1).data[3],0)
 const m=await entity(publicCard).ready
 assert(Math.abs(m.width/m.height-c.width/c.height)<.001);m.dispose()
})
test('Unregistered card cannot borrow the hero texture',async()=>{
 assert.equal(await requestArt('luster'),null)
 assert.equal(record('luster').tier,'C')
})
test('Link and Xyz data drive marker count, nameplate stats and attachment orbits',()=>{
 const key=Object.keys(cards).find(k=>cards[k].markers?.length)
 assert(stat(cards[key]).includes('LINK'));assert(!stats(cards[key]).includes('DEF'))
 for(const [k,materials,n] of [[key,[],cards[key].markers.length],['rotor',[1,2],2],['rotor',[1],1]]){
  const m=entity({...publicCard,key:k,materials});m.update(.6)
  assert.equal(m.root.children.length,1+n);m.dispose()
 }
})
test('One to seven projected cells per side leave the HUD gutter free',()=>{
 for(let n=1;n<=7;n++)for(const mine of [false,true]){
  const a=slots(Array.from({length:n}),mine,mine?-1:1)
  for(const c of a){assert(Math.abs(c.x)+c.w/2<.64);assert(c.y+c.h/2<.71)}
  for(let i=1;i<n;i++)if(a[i].y===a[i-1].y)assert(Math.abs(a[i].x-a[i-1].x)>=a[i].w)
 }
})
test('Camera turn, control transfer, attack declaration and disposal preserve the duel projection',()=>{
 const stage=group(),render=manager(stage),cam=new T.PerspectiveCamera(37,1.78,.05,100)
 const x={players:{y:{field:[publicCard]},a:{field:[]}}},prev=structuredClone(x)
 for(let i=0;i<=10;i++){
  cam.rotation.y=Math.PI*i/10;cam.updateMatrixWorld()
  render(i/10,x,{event:{type:'attack',card:42,player:'y'},progress:.5},0,'y',cam)
  assert.equal(stage.children.length,2)
  assert(stage.children[1].quaternion.angleTo(cam.quaternion)<.00001)
 }
 assert.deepEqual(x,prev)
 render(2,{players:{a:{field:[{...publicCard,controller:'a'}]},y:{field:[]}}},null,0,'y',cam)
 assert.equal(stage.children[1].userData.owner,'a')
 render.dispose();assert.equal(stage.children.length,0)
})
