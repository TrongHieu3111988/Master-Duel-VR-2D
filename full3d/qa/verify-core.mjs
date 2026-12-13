import assert from 'node:assert/strict'
import {env} from './core-env.mjs'
import {engine} from '../dist/core/ocg.mjs'
import {deck,validate,db} from '../dist/core/registry.mjs'
import {decide} from '../dist/core/choices.mjs'
const runs=Number(process.argv[2]||100),totals={},scripts=new Set(),routes=new Set(),resolved=new Set(),failures=[],winners={}
let steps=0,first,started=performance.now(),hidden=0,stardust=0
for(const id of [24224830,91800273,0,44508094,63977008]){
 assert.throws(()=>validate({...deck,main:[...deck.main,id]}))
}
for(let seed=1;seed<=runs;seed++){
 const g=engine(env,seed)
 try{
  const v=g.view(0)
  assert.equal(v.turn,1)
  assert.equal(v.hand.length,5)
  assert.equal(g.view(1).hand.length,5)
  assert.equal(v.players.a.deck,35)
  assert.equal(v.players.y.deck,35)
  assert.equal(v.players.a.hand,undefined)
  assert.deepEqual(g.publicField().hand,[])
  assert.equal(g.actions(1-g.current).length,0)
  const bad=g.actions(g.current)[0].id
  assert.throws(()=>g.submit(1-g.current,bad))
  if(!first)first=v.hand
  if(seed===2)assert.notDeepEqual(first,v.hand)
  for(let i=0;i<800&&!g.result;i++){
   const p=g.current,a=decide(g.actions(p),i)
   g.submit(p,a.id)
   if(!i)assert.throws(()=>g.submit(p,a.id))
   const next=g.view(0)
   for(const e of next.events){
    if(e.type==='resolve'&&!e.negated)resolved.add(e.key)
    if(e.kind==='synchro'&&e.key==='stardust'){
     const sum=e.materials.reduce((s,m)=>s+m.level,0)
     assert.equal(sum,8,JSON.stringify(e.materials))
     assert(e.materials.some(m=>m.tuner))
     assert(e.materials.every(m=>m.id!==e.card))
     routes.add(e.materials.map(m=>m.level).sort().join('+'));stardust++
    }
   }
   for(const c of next.players.a.field)if(!c.face){assert(!c.key);hidden++}
  }
  const d=g.diagnostics()
  assert(g.result,'Timeout')
  winners[g.result.winner]=(winners[g.result.winner]||0)+1
  d.scripts.forEach(x=>scripts.add(x))
  steps+=d.step
  for(const [k,n] of Object.entries(d.counts))totals[k]=(totals[k]||0)+n
 }catch(e){failures.push([seed,e.message.slice(0,220)])}
 finally{g.close()}
}
console.log(JSON.stringify({runs,winners,steps,scripts:[...scripts],resolved:[...resolved],routes:[...routes],stardust,hidden,totals,failures,ms:performance.now()-started,records:Object.keys(db).length,enabled:Object.values(db).filter(c=>c.enabled).length},null,1))
assert.equal(failures.length,0)
for(const k of ['SELECT_CARD','SELECT_UNSELECT_CARD','CHAINING','CHAIN_SOLVED','BATTLE','WIN','SPSUMMONED','BECOME_TARGET'])assert(totals[k],k)
