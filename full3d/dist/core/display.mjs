import {cards,phases} from './presentation.mjs'
export const names={y:'Yukira Fuzinski',a:'Agoni'},colors={y:'#48efff',a:'#ea80ff'},artIndex={stardust:8,dai:12,called:15,alexandrite:0,megalosmasher:5,luster:0,gene:1,elf:2,mystic:2,soldier:5,magician:10,blueeyes:8,tune:3,water:7,guard:0,typhoon:12,book:13,hole:15,compulsory:14,traphole:15,tools:14,ogre:7,gaia:10,archfiend:1,baronne:10,courier:3,sentry:5,mechanic:4,splice:15,ignition:13,warden:10,twin:9,rotor:11,velocity:7,jet:3,ember:9,echo:11,apex:8,rail:6,vector:1,dawn:4,dusk:2,sol:6,luna:10,nullgate:14,recall:13,banish:15,charge:12,flare:13,silence:7}
export const type=d=>d.extra||(d.scale?'pendulum':d.ritual?'ritual':d.tuner?'tuner':d.type)
export const stat=d=>d.link?'LINK '+d.link+'  '+d.markers.join(' '):d.rank?'RANK '+d.rank:d.level?'LV '+d.level+(d.scale?'  •  SCALE '+d.scale:''):''
export const stats=d=>d.level||d.rank||d.link?'ATK '+d.atk+(d.link?'':'   DEF '+d.def):''
export function describe(e){
 const name=cards[e.key]?.name||'',who=names[e.player]?.split(' ')[0]||''
 const text={summon:e.kind+' summon',draw:'Drew 1 card',search:'Search',set:'Set '+e.zone,turn:'Turn '+e.turn,phase:phases[e.phase],damage:'−'+e.amount+' LP',cost:'Paid '+e.amount+' LP',activate:'Chain '+e.chain,resolve:e.negated?(e.negation==='activation'?'Activation negated':e.negation==='effect'?'Effect negated':'Negated'):'Resolved',negate:'Negated effect','negate-summon':'Summon negated',attack:'Attack',attempt:'Summon attempt',scale:'Scale '+e.scale,position:e.position,result:e.reason,move:e.reason}
 return [who,text[e.type]||e.type,name].filter(Boolean).join(' · ')
}
export const useEvent=e=>e.type!=='move'||['destroy-effect','destroy-battle','return','banish','detach-material','hand-limit'].includes(e.reason)
export function queue(events,settings,seen){
 const list=[]
 for(const e of events.filter(useEvent)){
  if(e.type==='summon'&&e.kind==='pendulum'&&list.at(-1)?.event.type==='summon'&&list.at(-1).event.kind==='pendulum'){list.at(-1).event.group.push(e.key);list.at(-1).event.groupIds.push(e.card);seen.add(e.key);continue}
  const full=settings.tempo==='Full',short=settings.tempo==='Competitive'||settings.reduce,hero=['synchro','link','fusion','ritual','pendulum','xyz'].includes(e.kind)
  const frequency=settings.frequency||(settings.once?'First':'Every')
  const category='kind:'+e.kind
  const big=e.type==='summon'&&hero&&frequency!=='Off'&&
   (frequency!=='Heroes'||settings.heroes?.has(e.key))&&
   (frequency!=='First'||!seen.has(e.key))&&(frequency!=='Category'||!seen.has(category))
  if(e.type==='summon'&&hero)seen.add(category)
  let duration=({turn:1.25,draw:.36,activate:1.08,resolve:.38,negate:.94,'negate-summon':1.12,'attack-impact':1.17,damage:.82,move:.45,scale:.52,search:.61,attempt:.68,summon:big?(full?(e.kind==='synchro'?6.5:6):2.35):1.04})[e.type]
  if(!duration||settings.tempo==='Skip')continue
  if(e.type==='summon')seen.add(e.key)
  if(!full&&!big)duration*=.72
  if(short)duration=e.type==='summon'?.34:.16
  list.push({event:{...e,group:[e.key],groupIds:[e.card]},duration,progress:0,flash:settings.flash,major:big&&!short})
 }
 return list
}
