import test from 'node:test'
import assert from 'node:assert/strict'
import {env} from './core-env.mjs'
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
for(const activation of [false,true])test('Solemn Warning stops Junk Meister '+(activation?'activation':'Normal Summon')+' without a successful reveal',()=>{
 const g=begin(),events=[]
 function step(a){
  g.submit(g.current,a.id)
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
