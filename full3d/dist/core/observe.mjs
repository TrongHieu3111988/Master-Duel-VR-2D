// Studio and offline capture both observe real MR5 matches. No state injection.
import {engine} from './ocg.mjs'
import {presets} from './registry.mjs'
import {pilot} from './pilot.mjs'
import {queue} from './display.mjs'
export const family={attack:0,stardust:0,synchro:0,fusion:1,xyz:2,link:3,pendulum:4,ritual:5,speeder:0,turn:0}
export const sampleDeck=k=>Object.values(presets)[family[k]]
export function observe(env,k,tempo='Full',start=1){
 const d=sampleDeck(k)
 for(let seed=start;seed<start+6;seed++){
  const game=engine(env,seed,[d,d])
  try{
   for(let i=0;i<1600&&!game.result;i++){
    const p=game.current,action=pilot(game.view(p),2)
    const before=game.view(0)
    game.submit(p,action.id)
    const view=game.view(0)
    const fx=queue(view.events,{tempo,flash:.78},new Set()).find(({event:e})=>
     k==='turn'?e.type==='turn':k==='attack'?e.type==='attack-impact':e.type==='summon'&&
     (k==='stardust'?e.kind==='synchro'&&e.key===k:k==='speeder'?e.key==='ocg77075360':k===e.kind))
    if(!fx)continue
    for(const v of [view,before]){delete v.actions;delete v.request;delete v.events}
    return {mode:'duel',view,before,fx,angle:fx.event.player==='a'?'B':'A',speed:161,seed,step:i+1,distance:131}
   }
  }finally{game.close()}
 }
 throw Error('No confirmed '+k+' in sampled MR5 matches')
}
