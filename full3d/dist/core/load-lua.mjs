import files,{version} from './data/scripts.mjs'
import {db} from './registry.mjs'
export async function loadLua(read,decks){
 const active=decks?new Set(decks.flatMap(d=>[...d.main,...d.extra]).map(id=>db[id]?.script)):new Set(Object.values(db).filter(c=>c.supported).map(c=>c.script))
 const scripts={},queue=Object.keys(files).filter(p=>!p.startsWith('official/')||active.has(p))
 async function worker(){
  while(queue.length){
   const p=queue.shift()
   let data=await read(p,version)
   const sha=async s=>{
    const b=new TextEncoder(),raw=b.encode('blob '+b.encode(s).length+'\0'+s)
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',raw)),v=>v.toString(16).padStart(2,'0')).join('')
   }
   if(await sha(data)!==files[p]&&data.endsWith('\n'))data=data.slice(0,-1)
   if(await sha(data)!==files[p])throw Error('Script revision mismatch '+p)
   scripts[p.split('/').pop()]=data
  }
 }
 await Promise.all(Array.from({length:6},worker))
 return scripts
}
