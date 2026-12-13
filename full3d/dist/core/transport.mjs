import {authority} from './authority.mjs'
export function session(){
 let worker,inline,closed=false,pending
 try{
  worker=new Worker(new URL('./duel-worker.mjs',import.meta.url),{type:'module',name:'Meridian rules'})
  worker.onmessage=({data})=>{
   const job=pending;pending=null
   if(data.error)job.reject(Error(data.error));else job.resolve(data.value)
  }
  worker.onerror=e=>{e.preventDefault();pending?.reject(Error('Worker unavailable'));pending=null}
 }catch{inline=authority()}
 async function send(message){
  if(closed||pending)throw Error('Session busy or closed')
  if(inline)return structuredClone(inline(structuredClone(message)))
  try{return await new Promise((resolve,reject)=>{pending={resolve,reject};worker.postMessage(message)})}
  catch(e){
   if(closed||message.op!=='start'||e.message!=='Worker unavailable')throw e
   worker.terminate();inline=authority();return send(message)
  }
 }
 return {send,get mode(){return inline?'Inline':'Worker'},close(){closed=true;worker?.terminate();pending?.reject(Error('Duel closed'))}}
}
