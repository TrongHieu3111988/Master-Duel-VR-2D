import {engine} from './ocg.mjs'
import {decide} from './choices.mjs'
import {pilot} from './pilot.mjs'
import {deck} from './registry.mjs'
// Only a view for the current viewer may leave the worker. Never store hands
// inside the queue passed between two people sharing one screen.
export function session(env,seed,decks=[deck,deck],config={}){
 const game=engine(env,seed,decks,config.format)
 const shared=config.mode==='local'
 let before=null,viewer=0,waiting=false,queued=[],started=false
 function deliver(){
  const view=game.view(viewer)
  if(config.mode==='training'&&view.actions.length)view.suggestion=pilot(view,3).id
  return {...view,events:queued}
 }
 function next(id){
  if(waiting||started&&id===undefined)throw Error('Seat is locked or no action supplied')
  queued=[]
  if(id!==undefined)game.submit(viewer,id)
  started=true
  for(let n=0;n<900;n++){
   const view=game.view(viewer)
   if(view.events.length||!before){
    const {events,actions,request,selection,notice,...rest}=view
    const now={...rest,hand:shared?[]:view.hand}
    for(const e of events)queued.push({...e,frame:e.type==='attack-impact'&&before?before:now,before})
    before=now
   }
   if(game.result)return deliver()
   const p=game.current,own=game.view(p)
   if((config.autoPass===true||(!shared&&p!==viewer))&&own.actions.length===1&&own.actions[0].verb==='Pass'){game.submit(p,own.actions[0].id);continue}
   if(shared&&viewer!==p){viewer=p;waiting=true;return {handoff:p?'a':'y'}}
   if(p===viewer)return deliver()
   const option=config.level===undefined?decide(own.actions,own.step):pilot(own,config.level)
   game.submit(p,option.id)
  }
  throw Error('AI decision budget exceeded')
 }
 function reveal(){
  if(!waiting)throw Error('No pending handoff')
  waiting=false
  const v=deliver()
  for(const e of v.events)for(const frame of [e.frame,e.before])if(frame)frame.player=v.player
  return v
 }
 return {next,reveal,close:game.close}
}
