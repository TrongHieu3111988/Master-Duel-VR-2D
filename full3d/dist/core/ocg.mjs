import {db,deck,validate,convert} from './registry.mjs'
import {choices} from './choices.mjs'
const seats=['y','a'],zone=n=>'M'+(n+1),key=code=>code===44508094?'stardust':'ocg'+code
const zoneIndex=c=>1+c.controller*10+c.sequence
export function engine({O,lib,scripts},seed=1,decks=[deck,deck]){
 decks.forEach(validate)
 let state=seed>>>0||1
 const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0}
 function shuffle(a){
  const b=a.slice()
  for(let i=b.length-1;i>0;i--){const j=random()%(i+1);[b[i],b[j]]=[b[j],b[i]]}
  return b
 }
 const team={startingLP:8000,startingDrawCount:5,drawCountPerTurn:1},errors=[],loaded=new Set(),counts={}
 const scriptReader=n=>{if(scripts[n])loaded.add(n);return scripts[n]??null}
 const h=lib.createDuel({team1:team,team2:team,flags:O.OcgDuelMode.MODE_MR5,seed:Array.from({length:4},()=>BigInt(random())),
  cardReader:code=>db[code]?convert(O,db[code]):null,scriptReader,errorHandler:(...a)=>errors.push(a.join(' '))})
 let step=0,turn=0,active=0,phase='draw',player,request,pending=[],options=[],events=[],result=null,closed=false,materials=[],seq=0,chain=[]
 const identities=new Map(),levels=new Map(),visible=new Map()
 let nextId=100
 const slot=c=>identities.get(zoneIndex(c))??zoneIndex(c)
 const emit=e=>events.push({...e,eventId:++seq})
 const close=()=>{if(!closed)lib.destroyDuel(h);closed=true}
 function process(n,m){
  counts[n]=(counts[n]||0)+1
  switch(n){
  case 'RETRY':throw Error('Core rejected response to '+request)
  case 'NEW_TURN':active=m.player;emit({type:'turn',player:seats[active],turn:++turn});break
  case 'NEW_PHASE':phase=({1:'draw',2:'standby',4:'main1',256:'main2',512:'end'})[m.phase]||'battle';break
  case 'MOVE':
   if(m.from.location===4){
    const attempt=pending.find(p=>p.card===slot(m.from))
    if(attempt){
     pending=pending.filter(p=>p!==attempt)
     if(m.reason&1)emit({type:'negate-summon',player:attempt.player,key:attempt.key,card:attempt.card})
    }
    const c=db[m.card]
    if(c&&m.reason&8&&m.reason&0x80000&&m.from.position&5)materials.push({id:slot(m.from),key:key(c.code),level:levels.get(slot(m.from))??c.level,tuner:c.line.includes('Tuner'),place:'field',zone:zone(m.from.sequence)})
   }
   if(m.to.location===4)identities.set(zoneIndex(m.to),++nextId)
   break
  case 'SPSUMMONING':case 'SUMMONING':case 'FLIPSUMMONING':{
   const synchro=materials.length&&db[m.code]?.line?.includes('Synchro')
   if(m.position&5)pending.push({type:'summon',key:key(m.code),card:slot(m),player:seats[m.controller],kind:synchro?'synchro':n==='SUMMONING'?'normal':n==='FLIPSUMMONING'?'flip':'special',materials:synchro?materials:[]})
   materials=[]
   break
  }
  case 'SPSUMMONED':case 'SUMMONED':case 'FLIPSUMMONED':pending.forEach(emit);pending=[];break
  case 'CHAINING':chain.push({type:'activate',player:seats[m.controller],key:key(m.code),chain:chain.length+1});emit(chain.at(-1));break
  case 'CHAIN_DISABLED':case 'CHAIN_NEGATED':{
   const link=chain[m.chain_size-1]
   if(link){link.negated=true;link.negation=n==='CHAIN_DISABLED'?'effect':'activation'}
   break
  }
  case 'CHAIN_SOLVED':if(chain.length)emit({...chain.pop(),type:'resolve'});break
  case 'CHAIN_END':chain=[];break
  case 'BATTLE':{
   const card=slot(m.card),code=visible.get(card)
   if(code)emit({type:'attack-impact',key:key(code),card,player:seats[m.card.controller],target:m.target?slot(m.target):null,step:'damage'})
   break
  }
  case 'DAMAGE':emit({type:'damage',player:seats[m.player],amount:m.amount});break
  case 'WIN':result={winner:seats[m.player]||null,reason:({1:'life-points',2:'deck-out'})[m.reason]||'core-'+m.reason};emit({type:'result',...result});break
  }
 }
 function pump(){
  options=[];events=[]
  for(let i=0;i<5000;i++){
   const status=lib.duelProcess(h),messages=lib.duelGetMessage(h)
   for(const m of messages)process(O.OcgMessageType[m.type],m)
   if(errors.length)throw Error(errors.join(' / '))
   if(result)return
   if(status===1){
    const m=messages.at(-1)
    player=m.player;request=O.OcgMessageType[m.type]
    for(const controller of [0,1])lib.duelQueryLocation(h,{controller,location:4,flags:19}).forEach((c,sequence)=>{
     if(c?.position&5)visible.set(slot({controller,sequence}),c.code)
     if(c?.level)levels.set(slot({controller,sequence}),c.level)
    })
    options=choices(O,request,m)
    return
   }
   if(status===0)throw Error('No result')
  }
  throw Error('Core step budget')
 }
 function snapshot(viewer){
  const q=(controller,location)=>lib.duelQueryLocation(h,{controller,location,flags:location===4?787:3})
  const players={},field=lib.duelQueryField(h)
  for(const [i,p] of field.players.entries()){
   const s=seats[i]
   const monsters=q(i,4).map((c,j)=>{
    if(!c||pending.some(a=>a.card===slot({controller:i,sequence:j})))return null
    const face=!!(c.position&5)
    return {id:slot({controller:i,sequence:j}),controller:s,zone:zone(j),face,position:c.position&3?'attack':'defense',...(face?{key:key(c.code),level:c.level,atk:c.attack,def:c.defense}:{})}
   }).filter(Boolean)
   players[s]={lp:Math.max(0,p.lp|0),deck:p.deck_size,extraCount:p.extra_size,handCount:p.hand_size,graveyard:q(i,16).map(c=>({key:key(c.code)})),banished:q(i,32).map(c=>c.position&5?{key:key(c.code)}:{}),field:monsters,
    spells:q(i,8).map((c,j)=>c?{zone:'S'+(j+1),...(c.position&5?{key:key(c.code)}:{})}:null).filter(Boolean)}
  }
  const own=viewer===0||viewer===1
  return {player:seats[viewer],turn,turnPlayer:seats[active],phase,players,hand:own?q(viewer,2).map(c=>({key:key(c.code)})):[],chain:structuredClone(chain),result,
    attempts:pending.map(({player,key})=>({player,key})),events:structuredClone(events),request:own&&viewer===player&&!result?request:null,actions:actions(viewer),step}
 }
 function actions(viewer){
  return viewer===player?options.map(({verb,label,code},i)=>({verb,label,code,id:step+'-'+i})):[]
 }
 function submit(viewer,id){
  const a=actions(viewer).findIndex(c=>c.id===id)
  if(closed||a<0)throw Error('Wrong player or stale action')
  lib.duelSetResponse(h,options[a].response);step++
  try{pump()}catch(e){close();throw e}
 }
 try{
  for(const n of ['constant.lua','utility.lua'])if(!lib.loadScript(h,n,scriptReader(n)))throw Error(n)
  decks.forEach(({main,extra},i)=>{
   for(const [location,cards] of [[1,shuffle(main)],[64,extra]])for(const code of cards)
    lib.duelNewCard(h,{team:i,controller:i,duelist:0,location,sequence:0,position:8,code})
  })
  lib.startDuel(h);pump()
 }catch(e){close();throw e}
 return {submit,actions,view:snapshot,publicField:()=>snapshot(null),close,
  get current(){return player},get result(){return result},
  diagnostics:()=>({step,turn,request,counts:{...counts},scripts:[...loaded].filter(x=>/^c\d/.test(x)),result})}
}
