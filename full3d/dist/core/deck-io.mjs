import {validate} from './registry.mjs'
export function encode(d){
 return ['#main',...d.main,'#extra',...d.extra,'!side',''].join('\n')
}
export function decode(text,format){
 const d={main:[],extra:[]}
 if(text.trim().startsWith('{')){
  const {main,extra}=JSON.parse(text);Object.assign(d,{main,extra})
 }else{
  let pile=d.main
  for(const raw of text.split(/\r?\n/)){
   const row=raw.trim()
   if(row==='#main')pile=d.main
   else if(row==='#extra')pile=d.extra
   else if(row==='!side')pile=null
   else if(row&&!row.startsWith('#')){
    if(!pile||!/^\d+$/.test(row))throw Error('Check YDK · side decks not supported')
    pile.push(Number(row))
   }
  }
 }
 validate(d,format)
 return d
}
