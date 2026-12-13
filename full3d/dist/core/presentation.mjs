import {cards as local} from './local-duel.mjs'
import {db} from './registry.mjs'
export {phases} from './local-duel.mjs'
export const cards={...local}
for(const c of Object.values(db))if(c.enabled){
 cards['ocg'+c.code]={...c,type:c.kind.toLowerCase(),tuner:c.line?.includes('Tuner'),
  extra:c.extra?'synchro':null,text:'MR5 · #'+c.code,attribute:c.attribute||''}
}
