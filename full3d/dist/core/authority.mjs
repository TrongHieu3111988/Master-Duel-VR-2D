import {createLocalDuel} from './local-duel.mjs'
import {choose} from './brain.mjs'
export function authority(factory=createLocalDuel){
 let game,viewer,shared,level,locked=false,seq=0
 function snapshot(){
  const p=game.prompt(),events=game.events(seq)
  seq+=events.length
  if(shared&&p.player!==viewer&&p.kind!=='finished'){viewer=p.player;locked=true}
  return {seat:viewer,locked,version:p.version,view:locked?null:game.view(viewer),events,seq}
 }
 return function handle(m){
  if(m.op==='start'){
   if(game||!['y','a'].includes(m.viewer)||!Number.isInteger(m.level)||m.level<0||m.level>3)throw Error('Invalid duel setup')
   const {deckY,deckA,first}=m
   game=factory({deckY,deckA,first});shared=m.shared===true;viewer=shared?game.prompt().player:m.viewer;level=m.level;locked=shared
   return snapshot()
  }
  if(!game)throw Error('No session')
  const p=game.prompt()
  if(m.version!==p.version||m.seat!==viewer)throw Error('Stale or unauthorized action')
  if(m.op==='reveal'&&locked){locked=false;return snapshot()}
  if(locked||p.kind==='finished')throw Error('No action permitted')
  let accepted=false
  if(m.op==='resign')accepted=game.surrender(viewer,p.version)
  if(m.op==='choose'&&p.player===viewer)accepted=game.submit(viewer,m.id,p.version)
  if(m.op==='think'&&!shared&&p.player!==viewer)accepted=game.submit(p.player,choose(game.view(p.player),level).id,p.version)
  if(!accepted)throw Error('Illegal decision')
  return snapshot()
 }
}
