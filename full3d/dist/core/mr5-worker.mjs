import {session} from './mr5-session.mjs'
import {loadLua} from './load-lua.mjs'
import {deck} from './registry.mjs'
let game,busy=false
async function prepare(offline){
 const base=offline?'../vendor/mr5/':'https://cdn.jsdelivr.net/npm/ocgcore-wasm@0.1.7/dist/'
 const O=await import(base+'index.js')
 const [lib,scripts]=await Promise.all([O.default({sync:true}),loadLua(async(p,v)=>{
  const url=offline?base+'lua/'+p:'https://cdn.jsdelivr.net/gh/ProjectIgnis/CardScripts@'+v+'/'+p
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)})
  if(!r.ok)throw Error('Cannot load '+p)
  return r.text()
 })])
 return {lib,scripts,O}
}
self.onmessage=async({data})=>{
 if(busy)return
 busy=true
 try{
  if(data.start){
   game?.close()
   game=session(await prepare(data.offline),crypto.getRandomValues(new Uint32Array(1))[0],[data.deck||deck,deck])
  }else if(typeof data.id!=='string')throw Error('Missing decision')
  postMessage({view:game.next(data.id)})
 }catch(e){game?.close();game=null;postMessage({error:String(e.message).slice(0,160)})}
 finally{busy=false}
}
