import {cards,other,validateDeck,ruleset} from './local-duel.mjs'
export const all=v=>[...v.hand,...v.extra,...Object.values(v.players).flatMap(p=>[...p.field,...p.faceUpExtra,...p.graveyard,...p.banished,...p.field.flatMap(c=>c.materials||[])])]
export function choose(v,level=2){
 const {prompt,player:p,players}=v,lookup=new Map(all(v).map(c=>[c.id,c]))
 const def=c=>cards[c?.key]||{},atk=c=>def(c).atk||0,mon=c=>/^[ME]/.test(c.zone),foe=players[other(p)].field.filter(mon),mine=players[p].field.filter(mon)
 const peak=Math.max(0,...foe.map(atk)),opp=v.chain.at(-1)?.player===other(p)
 // Higher difficulties look for compatible pairs in the public field and own hand.
 // Neither deck order nor either player's unrevealed draws are available here.
 const sync=v.extra.map(def).filter(d=>d.extra==='synchro');
 const pairs=(d,units)=>!d?.level?0:units.reduce((best,k)=>{
  const x=def(k);
  if(!x.level||!!x.tuner===!!d.tuner||x.ritual)return best;
  const bonus=sync.filter(b=>b.level===x.level+d.level).map(b=>(b.atk||0)/180+(b.effect?14:0));
  return Math.max(best,...bonus)
 },0);
 const playForSynchro=level>=2&&sync.some(d=>d.effect==='stardust');
 const scores=prompt.choices.map(a=>{
  const c=lookup.get(a.source),d=def(c),t=lookup.get(a.target),e=a.effect
  const cost=(a.materials||[]).reduce((n,i)=>n+atk(lookup.get(i)),0)
  switch(a.type){
   case 'pass':return 0
   case 'advance':return a.next==='battle'?2:a.next==='main2'?1:0
   case 'discard':return 5000-atk(c)-(d.type==='trap'?1200:0)
   case 'cancelAttack':return 0
   case 'attack':case 'retarget':{
    const power=t?.face?(t.position==='defense'?def(t).def:atk(t)):t?1300:0
    if(a.type==='retarget')return 20-power/200
    if(!t)return 100+atk(c)/100
    return atk(c)>power||level===0||!t.face?100+power/120-atk(c)/500:atk(c)===power&&mine.length>foe.length?12:-1
   }
   case 'summon':return (playForSynchro?pairs(d,[...mine.filter(x=>x.face),...v.hand.filter(x=>def(x).effect==='boost')]):0)+25+atk(c)/100-cost/170+(d.tuner&&mine.length?9:0)+(d.effect==='boost'&&v.hand.some(k=>atk(k)>0&&!def(k).effect)?-20:0)
   case 'flip':return 28
   case 'setMonster':return 9+(d.def||0)/200
   case 'position':return c.position==='defense'&&atk(c)>peak?16:-1
   case 'setSpell':return d.type==='trap'?18:d.type==='quick'?8:-2
   case 'scale':return playForSynchro&&pairs(d,[...mine.filter(x=>x.face),...v.hand.filter(x=>def(x).effect==='boost')])>20?-3:players[p].field.some(k=>k.zone[0]==='S'&&Math.abs(d.scale-def(k).scale)<3)?-3:62
   case 'pendulum':return 55+a.units.length*14
   case 'boost':return 52
   case 'resolveSummon':{
    if(!a.find)return 90-cost/100
    const pick=cards[a.find]
    return 40+(a.position==='attack'?pick.atk:pick.def/2)/120+(level>0?pairs(pick,v.hand):0)
   }
   case 'xyz':case 'link':case 'synchro':return (level>=2&&cost>atk(c)*1.6&&peak<1600&&d.effect!=='stardust'?-40:32)
     +(d.effect==='stardust'&&level>=1?23:0)+atk(c)/80-cost/115+(a.type==='synchro'?4:0)+(a.zone[0]==='E'?0.5:0)
   case 'activate':{
    if(level>=2&&v.suppressed?.[c?.key]&&d.type==='monster')return -5
    if(e==='dai')return 94
    if(e==='called'){
     if(opp&&t?.key===v.chain.at(-1).key)return 112
     if(level>=2)return !v.chain.length&&['stardust','echo'].includes(t?.key)?63:-2
     return !v.chain.length&&def(t).effect?37:-2
    }
    if(e==='stardust-return')return a.position==='attack'?88:44
    if(e==='stardust-negate')return opp?100:-5
    if(['silence','tools','baronne-negate','ogre'].includes(e))return opp?89:-5
    if(e==='nullgate')return 76
    if(e==='hole')return foe.length>mine.length||peak>Math.max(2100,...mine.map(atk))?100:-2
    if(e==='charge'||e==='recall')return 41+atk(t)/180+(playForSynchro?pairs(def(t),[...mine.filter(x=>x.face),...v.hand]):0)
    if(e==='echo'||e==='flare')return players[p].deck>1?48:-2
    if(e==='fusion'||e==='ritual')return 87
    if(e==='baronne-revive')return -1
    if(!t||t.controller===p||v.chain.at(-1)?.player===p)return -2
    if(e==='book'&&(t.position==='defense'||(v.turnPlayer===p&&atk(t)<1800)))return -1
    return 58+atk(t)/160
   }
   default:return 0
  }
 })
 // Stable tie breaking uses only visible state and action list.
 let best=0,max=-Infinity
 scores.forEach((score,i)=>{
  const value=score+(score>2?(3-level)*5*Math.sin(i*231+v.version*27):0)
  if(value>max){best=i;max=value}
 })
 return prompt.choices[best]
}
export function exportDeck(d){
 if(!validateDeck(d))throw Error('Illegal deck')
 return JSON.stringify({format:ruleset.cardVersion,name:d.name,main:d.main,extra:d.extra},null,2)
}
export function importDeck(s){
 const d=JSON.parse(s)
 if(!validateDeck(d)||typeof d.name!=='string'||!['meridian-3',ruleset.cardVersion].includes(d.format))throw Error('Use a valid Meridian deck. Check size, limits and card IDs.')
 return {name:d.name.slice(0,40),main:d.main,extra:d.extra}
}
