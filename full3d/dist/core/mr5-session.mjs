import {engine} from './ocg.mjs'
import {decide} from './choices.mjs'
import {deck} from './registry.mjs'
export function session(env,seed,decks=[deck,deck]){
 const game=engine(env,seed,decks)
 let before=null
 function next(id){
  let events=[]
  if(id!==undefined)game.submit(0,id)
  for(let n=0;n<650;n++){
   const view=game.view(0)
   if(view.events.length){
    const {events:list,actions,...now}=view
    for(const e of list)events.push({...e,frame:e.type==='attack-impact'&&before?before:now,before})
    before=now
   }else if(!before){const {events,actions,...now}=view;before=now}
   if(game.result||game.current===0&&!(view.actions.length===1&&view.actions[0].verb==='Pass')){
    return {...view,events}
   }
   const p=game.current,option=decide(game.actions(p),view.step)
   game.submit(p,option.id)
  }
  throw Error('AI decision budget exceeded')
 }
 return {next,close:game.close}
}
