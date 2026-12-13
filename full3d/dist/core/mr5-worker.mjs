import {sampleDeck,observe} from './observe.mjs'
import {session} from './mr5-session.mjs'
import {loadLua} from './load-lua.mjs'
import {deck} from './registry.mjs'
let game,busy=false
async function prepare(offline,decks){
 const base=offline?'../vendor/mr5/':'https://cdn.jsdelivr.net/npm/ocgcore-wasm@0.1.7/dist/'
 const O=await import(base+'index.js')
 const [lib,scripts]=await Promise.all([O.default({sync:true}),loadLua(async(p,v)=>{
  const url=offline?base+'lua/'+p:'https://cdn.jsdelivr.net/gh/ProjectIgnis/CardScripts@'+v+'/'+p
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)})
  if(!r.ok)throw Error('Cannot load '+p)
  return r.text()
 },decks)])
 return {lib,scripts,O}
}
self.onmessage=async({data})=>{
 if(busy)return
 busy=true
 try{
  if(data.preview){
   const d=sampleDeck(data.preview)
   if(!d||game)throw Error('Invalid studio request')
   const env=await prepare(data.offline,[d,d])
   postMessage({sample:observe(env,data.preview,data.tempo,data.seed)})
   return
  }
  if(data.start){
   game?.close()
   const decks=data.decks||[data.deck||deck,deck]
   game=session(await prepare(data.offline,decks),crypto.getRandomValues(new Uint32Array(1))[0],decks,data.config)
  }else if(data.reveal){postMessage({view:game.reveal()});return}
  else if(typeof data.id!=='string')throw Error('Missing decision')
  postMessage({view:game.next(data.id)})
 }catch(e){game?.close();game=null;postMessage({error:String(e.message).slice(0,160)})}
 finally{busy=false}
}
