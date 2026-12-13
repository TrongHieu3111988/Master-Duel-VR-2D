import {decide} from './choices.mjs'
import {db} from './registry.mjs'
export const levels=['Beginner','Normal','Hard','Expert']
export function pilot(v,level=1){
 const {actions,step,player,request}=v
 if(!actions.length)throw Error('No visible request')
 const me=v.players[player],them=v.players[player==='y'?'a':'y']
 const power=c=>c.position==='defense'?c.def:c.atk
 const threat=Math.max(0,...them.field.filter(c=>c.face).map(power).filter(Number.isFinite))
 const strength=Math.max(0,...me.field.map(c=>c.atk||0))
 const idx=actions.findIndex(a=>a.verb==='Finish')
 if(idx>=0)return actions[idx]
 const prefer={Special:70,Summon:60,Activate:50,Battle:40,'Main 2':-3,Attack:90,Select:50,Choose:50,Tribute:50,Yes:51,No:5,'Attack position':60,Defense:40,Chain:55,Pass:10,End:2,'Set spell':0,Cancel:-15,Remove:-1}
 const extenders=new Set([63528891,14505685,43147039,98881931,65367484,56651978,73218792,37799519])
 const spells=new Set([44362883,24094653,55761792,80811661,76806714,43694075,46052429,96363153,13048472,96729612])
 const chain=v.chain.at(-1)
 function score(a,i){
  const {code,verb}=a,c=db[code]||{},atk=c.atk||0
  let x=prefer[verb]??0
  if(verb==='Remove'||verb==='Cancel')return x
  if(verb==='Place'&&a.label.endsWith('M3'))return 2
  if(verb==='Order')return -i
  if(level===0)return x+(step*19+i*31)%23
  if(verb==='Chain'&&chain?.player===player&&actions.some(q=>q.verb==='Pass'))return -4
  if(verb==='Chain'&&!chain&&[14087893,5318639].includes(code))return -4
  if(verb==='Special'&&c.extra)x+=18
  if(verb==='Summon'||verb==='Special'||verb==='Attack')x+=atk/480
  if(verb==='Activate'&&spells.has(code))x+=26
  if(verb==='Activate'&&c.pendulum_scale!=null&&me.spells.length<2)x+=35
  if(verb==='Activate'&&code===53129443&&them.field.length<=me.field.length)x=-3
  if(verb==='Set spell'&&c.kind==='Trap')x=44
  if(level>=2){
   if(verb==='Activate'&&extenders.has(code))x+=29
   if(verb==='Chain'&&chain?.player!==player&&chain)x+=27
   if(verb==='Summon'&&c.tuner&&me.field.some(c=>c.face))x+=10
   if(verb==='Select'||verb==='Tribute'||verb==='Choose'){
    if(a.location===4&&a.controller!==player)x+=request==='SELECT_CARD'&&v.phase==='battle'?-atk/230:atk/220
    else if(a.location===4||verb==='Tribute')x-=atk/400
    else if(c.extra)x+=atk/360
   }
   if(verb==='Attack'&&atk<threat&&them.field.length===1&&actions.some(z=>z.verb==='End'))return -2
   if(verb==='Defense'&&threat>strength)x+=25
  }
  if(level===3){
   if(verb==='Attack'&&atk>=them.lp&&!them.field.length)x+=60
   if(verb==='Special'&&me.field.length&&c.extra&&atk<strength&&strength>threat&&strength>=them.lp)x-=60
   if(verb==='Activate'&&code===53129443&&threat>strength)x=99
   if(verb==='Summon'&&c.level<=4&&atk>threat)x+=11
   if(verb==='Choose'&&a.location===1&&c.tuner)x+=9
   if(verb==='Chain'&&[14558127,97268402,59438930,10045474].includes(code))x+=18
  }
  return x
 }
 const pick=actions.map((a,i)=>[a,score(a,i)]).sort((a,b)=>b[1]-a[1])[0]?.[0]
 return pick||decide(actions,step)
}
