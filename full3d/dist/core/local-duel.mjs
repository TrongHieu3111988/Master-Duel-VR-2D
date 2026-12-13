import {cards,decks,ruleset} from './local-duel-cards.mjs';

export {cards,decks,ruleset};
export const other=p=>p==='y'?'a':'y';
export const phases={draw:'Draw Phase',standby:'Standby Phase',main1:'Main Phase 1',battle:'Battle Phase',main2:'Main Phase 2',end:'End Phase'};
const players=['y','a'];
const keys=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+(i+1));
export const monsterZones=Object.freeze([...keys('M',5),'E1','E2']);
export const spellZones=Object.freeze(keys('S',5));
const mainZone=zone=>zone?.startsWith('M');
const mainPhase=phase=>phase==='main1'||phase==='main2';
const data=c=>cards[c.key];
const show=c=>({id:c.id,key:c.key,owner:c.owner,controller:c.controller,place:c.place,zone:c.zone,position:c.position,face:c.face});
const entry=(type,label,fields={})=>({type,label,...fields});
const legacyCardVersion='local-card-scripts-1';
const extraSummonLabels={link:'Link Summon',pendulum:'Pendulum Summon',synchro:'Synchro Summon',xyz:'Xyz Summon',fusion:'Fusion Summon',ritual:'Ritual Summon'};

export function validateDeck(deck){
 if(!Array.isArray(deck?.main)||!Array.isArray(deck?.extra)||deck.main.length<ruleset.mainMin||
  deck.main.length>ruleset.mainMax||deck.extra.length>ruleset.extraMax)return false;
 const counts=new Map();
 for(const [ids,extra] of [[deck.main,false],[deck.extra,true]])for(const id of ids){
  if(typeof id!=='string'||!Object.hasOwn(cards,id)||Boolean(cards[id].extra)!==extra)return false;
  const count=(counts.get(id)??0)+1;
  if(count>(ruleset.limits[id]??3))return false;
  counts.set(id,count);
 }
 return true;
}

function shuffled(entries,random){
 const result=entries.slice();
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

export function createLocalDuel({seed,testing=false,first,deckY='highway',deckA='interceptor',cardVersion=ruleset.cardVersion}={}){
 const choices=structuredClone({y:deckY,a:deckA}); const list=p=>typeof choices[p]==='string'?decks[choices[p]]:choices[p];
 const legacy=cardVersion===legacyCardVersion;
 if((!legacy&&cardVersion!==ruleset.cardVersion)||
  (legacy&&Object.values(choices).includes('workshop'))||
  players.some(p=>!validateDeck(list(p)))||
  (first!=null&&!players.includes(first)))throw new Error('Invalid duel setup');
 if(seed!=null&&!testing)throw new Error('Deterministic seeds are reserved for tests');
 if(seed!=null&&(!Number.isInteger(seed)||seed<0||seed>0xffffffff))throw new Error('Invalid duel seed');
 const initialSeed=(seed??globalThis.crypto.getRandomValues(new Uint32Array(1))[0])>>>0;
 let rng=initialSeed;
 const random=()=>{
  rng=(rng+0x6D2B79F5)>>>0;
  let z=Math.imul(rng^(rng>>>15),1|rng);
  z^=z+Math.imul(z^(z>>>7),61|z);
  return ((z^(z>>>14))>>>0)/4294967296;
 };
 const journal=[],decisions=[],instances=new Map(),zones={y:{},a:{}};
 const piles={};
 const lp={y:ruleset.startingLP,a:ruleset.startingLP};
 let serial=0;
 for(const p of players){
  const add=(key,place)=>{
   const id=++serial;
   instances.set(id,{id,key,owner:p,controller:p,place,zone:null,face:false,position:null,materials:[],host:null,
    setTurn:0,joined:0,positionTurn:0,attackTurn:0,negateUsed:false,destroyTurn:0,proper:false});
   return id;
  };
  const d=list(p);
  // Allocate instances after shuffling so face-down ids cannot reveal preset slots.
  piles[p]={deck:shuffled(d.main,random).map(k=>add(k,'deck')),extra:d.extra.map(k=>add(k,'extra')),hand:[],graveyard:[],banished:[]};
 }
 const firstPlayer=first??(random()<.5?'y':'a');
 let turn=1,turnPlayer=firstPlayer,phase='draw',normalUsed=false,window=null,resolution=null,result=null,version=0;
 const usage=new Map(),triggers=[],suppressed=new Map();let pending=null;
 const emit=(type,value={})=>journal.push({seq:journal.length+1,type,turn,phase,...value});
 const at=id=>instances.get(id);
 const openCards=p=>Object.values(zones[p]).map(at);
 const field=()=>players.flatMap(openCards);
 const monsters=p=>openCards(p).filter(c=>monsterZones.includes(c.zone));
 const hand=p=>piles[p].hand.map(at);
 const use=(p,key)=>usage.set(p+':'+key,turn);
 const used=(p,key)=>usage.get(p+':'+key)===turn;
 const isMonster=c=>data(c).type==='monster'&&!c.zone?.startsWith('S');
 const onField=c=>c?.place==='field';
 const faceMonster=c=>onField(c)&&isMonster(c)&&c.face;
 const suppressedNow=c=>suppressed.get(c.key)>=turn;
 const provenance=id=>{
  const c=at(id),d=data(c);
  return {id,uid:id,key:c.key,place:c.place,zone:c.zone,level:d.level??null,tuner:!!d.tuner,link:d.link??null,rank:d.rank??null};
 };
 const fieldPayload=c=>({card:c.id,key:c.face?c.key:null,player:c.controller,zone:c.zone});
 function move(c,place,reason,{controller=c.owner,zone=null,face=false,position=null,host=null}={}){
  const before=c.place,fromZone=c.zone;
  if(before==='graveyard')c.reviveTurn=0;
  if(place==='extra'||place==='hand')c.proper=false;
  if(before==='field'&&place==='graveyard'&&data(c).scale){place='extra';face=true}
  if(before==='field'&&fromZone&&!fromZone.startsWith('S')&&place==='graveyard'&&c.key==='ember')triggers.push(c);

  const known=c.face||['graveyard','banished'].includes(before);
  const from=c.controller;
  if(before==='field')delete zones[from][fromZone];
  else if(before==='material'){
   const attached=at(c.host).materials;
   attached.splice(attached.indexOf(c.id),1);
  }
  else{
   const pile=piles[c.owner][before];
   pile.splice(pile.indexOf(c.id),1);
  }
  if(place==='field')zones[controller][zone]=c.id;
  else if(place==='material')at(host).materials.push(c.id);
  else piles[c.owner][place].push(c.id);
  Object.assign(c,{place,controller,zone,face,position,host});
  const publicKey=(place==='field'&&face)||['graveyard','banished','material'].includes(place)||(known&&place==='hand')?c.key:null;
  // The order of deck instances must not leak via a draw log.
  emit('move',{card:before==='deck'&&place==='hand'?null:c.id,key:publicKey,player:place==='field'?controller:from,from:before,to:place,fromZone,zone,reason,position});
  if(before==='field'&&place!=='field'){
   for(const id of c.materials.slice())move(at(id),'graveyard','send-overlay-material');
  }
 }
 function outcome(winner,reason){
  result={winner,reason};
  window=null;
  resolution=null;
  emit('result',result);
 }
 function draw(p,opening=false){
  if(!piles[p].deck.length){outcome(other(p),'deck-out');return;}
  const c=at(piles[p].deck.at(-1));
  move(c,'hand',opening?'opening-hand':'draw');
  if(!opening)emit('draw',{player:p,count:1});
 }
 function hit(p,amount){
  if(!amount)return;
  lp[p]=Math.max(0,lp[p]-amount);
  emit('damage',{player:p,amount,lp:lp[p]});
 }
 function defeatAtZero(){
  if(!lp.y||!lp.a)outcome(!lp.y&&!lp.a?null:lp.y?'y':'a','lp-zero');
 }
 function setPhase(next){
  phase=next;
  emit('phase',{player:turnPlayer});
  if(phase==='draw'&&turn!==1)draw(turnPlayer);
 }
 function newTurn(){
  turnPlayer=other(turnPlayer);turn++;normalUsed=false;
  phase='draw';
  emit('turn',{player:turnPlayer});
  setPhase('draw');
 }
 for(const p of players)for(let i=0;i<ruleset.openingHand;i++)draw(p,true);
 emit('turn',{player:turnPlayer});
 setPhase('draw');

 const activateItem=(c,effect,args={})=>entry('activate',args.label??'Activate Effect',{source:c.id,effect,...args});
 const spellFree=p=>spellZones.filter(zone=>!zones[p][zone]);
 function linked(p,releasing=[]){
  const result=new Set();
  for(const c of monsters(p)){
   if(!c.face||!data(c).link||releasing.includes(c.id)||mainZone(c.zone))continue;
   const center=c.zone==='E1'?2:4;
   for(const marker of data(c).markers)result.add('M'+(center+({'↙':-1,'↓':0,'↘':1})[marker]));
  }
  return [...result]
 }
 function freeMonsters(p,materials=[],extra=false){
  const releasing=new Set(materials);
  const slots=monsterZones.filter(zone=>{
   if(zones[p][zone]&&!releasing.has(zones[p][zone]))return false;
   if(mainZone(zone))return true;
   if(!extra||zones[other(p)][zone])return false;
   return !monsters(p).some(c=>!mainZone(c.zone)&&!releasing.has(c.id));
  });
  return slots;
 }
 const materialOptions=(pool,predicate)=>{
  const ids=[];
  const max=1<<pool.length;
  for(let mask=1;mask<max;mask++){
   const group=pool.filter((_,i)=>mask&(1<<i));
   if(predicate(group))ids.push(group.map(c=>c.id));
  }
  return ids;
 };
 function spellSummons(p,kind){
  const pool=[...hand(p),...monsters(p).filter(faceMonster)].filter(c=>isMonster(c)&&Number.isInteger(data(c).level));
  const targets=kind==='fusion'?piles[p].extra.filter(id=>at(id).key==='twin'):
   hand(p).filter(c=>data(c).ritual).map(c=>c.id);
  const options=[];
  for(const id of targets){
   const materials=kind==='fusion'?materialOptions(pool.filter(c=>c.key==='courier'||c.key==='sentry'),
    group=>group.length===2&&group[0].key!==group[1].key):
    materialOptions(pool.filter(c=>c.id!==id),group=>{
     const levels=group.map(c=>data(c).level);
     const total=levels.reduce((sum,level)=>sum+level,0),required=data(at(id)).level;
     return total>=required&&total-Math.min(...levels)<required;
    });
   for(const group of materials)for(const zone of freeMonsters(p,group,kind==='fusion')){
    options.push(entry('resolveSummon',extraSummonLabels[kind],{target:id,materials:group,zone}));
   }
  }
  return options;
 }
 function daiChoices(p){
  // Pick at resolution. The deck is not part of either public view.
  const names=[...new Set(piles[p].deck.map(at).filter(x=>data(x).normalMonster&&data(x).level<=4).map(x=>x.key))].sort();
  return names.flatMap(find=>['attack','defense'].flatMap(position=>freeMonsters(p).map(zone=>
   entry('resolveSummon','Special Summon '+cards[find].name+' • '+position,{find,zone,position,materials:[]}))));
 }
 function playableSpells(p,speedFloor,ctx,top){
  const sources=[...openCards(p),...(p===turnPlayer?hand(p):[])];
  const choices=[];
  for(const c of sources){
   const def=data(c);
   if(def.type==='monster'||def.speed<speedFloor||c.face)continue;
   if(c.place==='field'&&c.setTurn===turn&&def.type!=='spell')continue;
   if(c.place==='hand'&&(!spellFree(p).length||def.type==='trap'))continue;
   if(def.speed===1&&(ctx||p!==turnPlayer||!mainPhase(phase)))continue;
   if(def.effect==='nullgate'){
    if(pending&&pending.player!==p&&!top&&lp[p]>1000)choices.push(activateItem(c,def.effect,{speed:3,label:'Negate Summon'}));
    continue;
   }
   if(def.effect==='dai'){
    if(!monsters(p).length&&daiChoices(p).length)for(const zone of c.place==='hand'?spellFree(p):[c.zone])
     choices.push(activateItem(c,'dai',{zone,speed:1,label:'Summon from Deck'}));
    continue;
   }
   if(def.effect==='called'){
    for(const target of piles[other(p)].graveyard.map(at).filter(isMonster))
     for(const zone of c.place==='hand'?spellFree(p):[c.zone])
      choices.push(activateItem(c,'called',{target:target.id,zone,speed:2,label:'Banish and negate'}));
    continue;
   }
   if(def.effect==='charge'||def.effect==='recall'){
    const pool=def.effect==='charge'?hand(p):piles[p].graveyard.map(at)
    for(const target of pool.filter(x=>isMonster(x)&&data(x).level<=4&&!data(x).extra))
    for(const zone of c.place==='hand'?spellFree(p):[c.zone])for(const dest of freeMonsters(p))
     choices.push(activateItem(c,def.effect,{target:target.id,zone,dest,speed:1}))
    continue;
   }
   if(def.effect==='flare'){
    const seen=new Set()
    for(const target of piles[p].deck.map(at))if(['splice','ignition'].includes(target.key)&&!seen.has(target.key)){
     seen.add(target.key)
     for(const zone of c.place==='hand'?spellFree(p):[c.zone])choices.push(activateItem(c,'flare',{find:target.key,zone,speed:1,label:'Search '+data(target).name}))
    }
    continue;
   }
   if(def.effect==='tools'){
    if(!top||data(at(top.source)).type!=='trap'||!top.cardActivation||lp[p]<=1000)continue;
    choices.push(activateItem(c,def.effect,{targetLink:top.number,speed:def.speed}));
    continue;
   }
   if(def.effect==='fusion'||def.effect==='ritual'){
    if(spellSummons(p,def.effect).length)for(const zone of c.place==='hand'?spellFree(p):[c.zone]){
     choices.push(activateItem(c,def.effect,{zone,speed:def.speed}));
    }
    continue;
   }
   if(def.effect==='hole'){
    if(field().some(isMonster))for(const zone of c.place==='hand'?spellFree(p):[c.zone])
     choices.push(activateItem(c,def.effect,{zone,speed:def.speed}));
    continue;
   }
   let targets=[];
   if(def.effect==='typhoon')targets=field().filter(o=>!isMonster(o)&&o!==c);
   if(def.effect==='book')targets=field().filter(c=>faceMonster(c)&&!data(c).link);
   if(def.effect==='banish')targets=field().filter(faceMonster);
   if(def.effect==='compulsory')targets=field().filter(isMonster);
   if(def.effect==='traphole'){
    const target=ctx?.type==='summon'&&at(ctx.card);
    if(!target||target.controller===p||!faceMonster(target)||!['normal','flip'].includes(ctx.kind)||data(target).atk<1000)continue;
    targets=[target];
   }
   for(const zone of c.place==='hand'?spellFree(p):[c.zone])for(const target of targets)
    choices.push(activateItem(c,def.effect,{target:target.id,zone,speed:def.speed}));
  }
  return choices;
 }
 // Only effects that would destroy a card on the field can start this response.
 function fieldDestruction(top,links){
  if(top.effect==='hole')return field().some(isMonster);
  if(['traphole','typhoon','baronne-destroy','rotor-destroy','ogre'].includes(top.effect))
   return onField(at(top.target));
  if(['baronne-negate','stardust-negate'].includes(top.effect)){
   const previous=links.find(x=>x.number===top.targetLink);
   return previous&&onField(at(previous.source));
  }
  return false;
 }
 function quick(p,ctx,links=[]){
  const top=links.at(-1);
  const floor=top?.speed===3?3:2;
  const options=playableSpells(p,floor,ctx,top);
  if(pending&&!top)return options.filter(x=>x.effect==='nullgate');
  if(!top||floor===3)return options;
  if(!top.cardActivation&&top.player!==p)for(const c of hand(p).filter(c=>c.key==='silence'))
   options.push(activateItem(c,'silence',{targetLink:top.number,speed:2,label:'Negate Effect'}));
  for(const c of openCards(p).filter(faceMonster)){
   if(c.key==='stardust'&&fieldDestruction(top,links))
    options.push(activateItem(c,'stardust-negate',{targetLink:top.number,speed:2,label:'Tribute to negate destruction'}));
   if(data(c).effect==='baronne'&&!c.negateUsed&&!used(p,'baronne-negate'))
    options.push(activateItem(c,'baronne-negate',{targetLink:top.number,speed:2,label:'Negate Activation'}));
  }
  const target=at(top.source);
  if(faceMonster(target)&&!top.cardActivation&&!used(p,'ogre')){
   for(const c of [...hand(p),...monsters(p).filter(faceMonster)].filter(c=>c.key==='ogre'))
    options.push(activateItem(c,'ogre',{target:target.id,speed:2,label:'Activate Ghost Ogre'}));
  }
  return options;
 }
 function ordinary(){
  const p=turnPlayer,options=[];
  if(mainPhase(phase)){
   if(!normalUsed)for(const c of hand(p).filter(c=>isMonster(c)&&!data(c).ritual)){
    const need=data(c).level>=7?2:data(c).level>=5?1:0;
    const choices=need?materialOptions(monsters(p),group=>group.length===need):[[]];
    for(const materials of choices)for(const zone of freeMonsters(p,materials).filter(mainZone)){
     options.push(entry('summon',need?'Tribute Summon':'Normal Summon',{source:c.id,zone,materials}));
     options.push(entry('setMonster',need?'Tribute Set':'Set',{source:c.id,zone,materials}));
    }
   }
   for(const c of hand(p).filter(c=>!isMonster(c)))for(const zone of spellFree(p))
    options.push(entry('setSpell','Set',{source:c.id,zone}));
   const pool=monsters(p).filter(faceMonster);
   for(const c of hand(p)){
    if(data(c).effect==='boost'&&pool.length&&!used(p,c.key))
     for(const zone of freeMonsters(p))options.push(entry('boost','Special Summon',{source:c.id,zone,materials:[]}))
    if(data(c).scale)for(const zone of spellFree(p).filter(z=>z==='S1'||z==='S5'))
     options.push(entry('scale','Place Scale '+data(c).scale,{source:c.id,zone}))
   }
   if(!used(p,'echo'))for(const c of piles[p].graveyard.map(at).filter(c=>c.key==='echo'))
    options.push(activateItem(c,'echo',{speed:1,label:'Banish & draw'}))
   const scales=['S1','S5'].map(z=>{const c=at(zones[p][z]);return c?.face&&data(c).scale})
   if(scales.every(Boolean)&&!used(p,'pendulum')){
    const valid=c=>!data(c).ritual&&data(c).level>Math.min(...scales)&&data(c).level<Math.max(...scales)
    const board=freeMonsters(p),gate=freeMonsters(p,[],true).filter(z=>!mainZone(z)||linked(p).includes(z));
    const candidates=hand(p).filter(valid),returns=piles[p].extra.map(at).filter(c=>c.face&&valid(c))
    // Sorted destinations suppress equivalent permutations. First destination is user selected.
    for(const group of materialOptions(candidates,g=>g.length<=board.length).concat([[]])){
     for(const back of [null,...returns]){
      if(!group.length&&!back)continue;
      for(const opening of back?gate:[null]){
       const slots=board.filter(z=>z!==opening);if(group.length>slots.length)continue;
       for(const first of group.length?slots:[null]){
        const ids=back?[back.id,...group]:group;
        const dest=[...(back?[opening]:[]),...[first,...slots.filter(z=>z!==first)].slice(0,group.length)]
        options.push(entry('pendulum','Pendulum Summon',{source:ids[0],units:ids,destinations:dest,zone:dest[0],scales}))
       }
      }
     }
    }
   }
   for(const id of piles[p].extra){
    const def=data(at(id)),kind=def.extra;
    if(!kind||kind==='fusion')continue;
    if(kind==='link'){
     for(const materials of materialOptions(pool,g=>g.length>=2&&(g.length===def.link||g.reduce((n,c)=>n+(data(c).link||1),0)===def.link))){
      for(const zone of freeMonsters(p,materials,true).filter(z=>!mainZone(z)||linked(p,materials).includes(z)))
       options.push(entry('link','Link Summon',{source:id,zone,materials}))
     }
     continue;
    }
    const groups=kind==='xyz'?materialOptions(pool.filter(c=>data(c).level===def.rank),group=>group.length===2):
     materialOptions(pool,group=>group.length>=2&&group.filter(c=>data(c).tuner).length===1&&
      group.reduce((sum,c)=>sum+data(c).level,0)===def.level);
    for(const materials of groups)for(const zone of freeMonsters(p,materials,true)){
     options.push(entry(kind,extraSummonLabels[kind],{source:id,zone,materials}));
    }
   }
   for(const c of monsters(p)){
    if(!data(c).link&&c.joined!==turn&&c.positionTurn!==turn&&c.attackTurn!==turn){
     options.push(c.face?entry('position','Change Position',{source:c.id}):entry('flip','Flip Summon',{source:c.id}));
    }
    if(c.face&&c.key==='baronne'&&c.destroyTurn!==turn)for(const target of field())
     options.push(activateItem(c,'baronne-destroy',{target:target.id,speed:1}));
    if(c.face&&c.key==='rotor'&&c.destroyTurn!==turn){
     for(const material of c.materials)for(const target of field().filter(card=>!isMonster(card))){
      options.push(activateItem(c,'rotor-destroy',{target:target.id,materials:[material],speed:1}));
     }
    }
   }
  }
  if(phase==='standby')for(const c of monsters(p).filter(c=>c.face&&c.key==='baronne'&&c.standbyUse!==turn)){
   for(const target of piles[p].graveyard.map(at).filter(o=>isMonster(o)&&data(o).level<=9&&
    ((!data(o).extra&&!data(o).ritual)||o.proper))){
    for(const zone of freeMonsters(p,[c.id]).filter(mainZone))
     options.push(activateItem(c,'baronne-revive',{target:target.id,zone,speed:1,label:'Return and Revive'}));
   }
  }
  options.push(...playableSpells(p,1,null,null));
  if(phase==='battle'){
   const enemies=monsters(other(p));
   for(const c of monsters(p).filter(c=>c.face&&c.position==='attack'&&c.attackTurn!==turn)){
    for(const target of enemies.length?enemies:[null])
     options.push(entry('attack',target?'Attack':'Direct Attack',{source:c.id,target:target?.id??null}));
   }
  }
  if(phase==='end'&&piles[p].hand.length>6){
   for(const c of hand(p))options.push(entry('discard','Discard to Hand Limit',{source:c.id}));
   return options;
  }
  const next={draw:['standby'],standby:['main1'],main1:turn===1?['end']:['battle','end'],
   battle:['main2','end'],main2:['end'],end:['turn']}[phase];
  for(const n of next)options.push(entry('advance',n==='turn'?'End Turn':n==='end'?'Enter End Phase':phases[n],{next:n}));
  return options;
 }
 // Delayed returns are optional for either seat before hand-size adjustment.
 // Declining one copy must not decline a second eligible instance.
 function endReturn(){
  if(result||window||resolution||phase!=='end')return null;
  for(const p of [turnPlayer,other(turnPlayer)]){
   const slots=freeMonsters(p);
   if(!slots.length)continue;
   const c=piles[p].graveyard.map(at).find(o=>o.key==='stardust'&&o.proper&&o.reviveTurn===turn);
   if(c)return {player:p,choices:['attack','defense'].flatMap(position=>slots.map(zone=>
    activateItem(c,'stardust-return',{zone,position,speed:1,label:'Return in '+position})))
    .concat([entry('pass','Decline return',{decline:c.id})])};
  }
  return null;
 }
 function legalFor(){
  if(result)return [];
  if(resolution?.summon)return resolution.summon.options;
  if(!window)return ordinary();
  if(window.replay)return [...monsters(other(turnPlayer)).map(c=>entry('retarget','Continue Attack',{target:c.id})),
   ...(!monsters(other(turnPlayer)).length?[entry('retarget','Continue Direct Attack',{target:null})]:[]),entry('cancelAttack','Cancel Attack')];
  return [...quick(window.priority,window.context,window.links),entry('pass','Pass Response')];
 }
 function prompt(){
  const delayed=endReturn(),player=resolution?.summon?.player??window?.priority??delayed?.player??turnPlayer;
  return {version,player,kind:result?'finished':resolution?.summon?'resolve-summon':window?.replay?'battle-replay':
   window||delayed?'response':phase==='end'&&hand(player).length>6?'mandatory':'open',
   choices:(delayed?.choices??legalFor()).map((action,id)=>structuredClone({...action,id}))};
 }

 function summon(c,p,kind,zone,position='attack',materials=[],scales=[]){
  const hidden=kind==='set';
  move(c,'field',kind,{controller:p,zone,face:!hidden,position:hidden?'defense':position});
  Object.assign(c,{joined:turn,negateUsed:false,destroyTurn:0});
  if(Object.hasOwn(extraSummonLabels,kind))c.proper=true;
  if(hidden){emit('set',{card:c.id,player:p,zone});return;}
  emit('summon',{...fieldPayload(c),kind,position,scales,materials});
 }
 function resolve(link,links){
  const c=at(link.source),target=at(link.target);
  if(!link.cardActivation&&suppressedNow(c)&&!link.negated){
   link.negated=true;
   emit('negate',{card:c.id,key:c.key,player:link.player,chain:link.number,kind:'effect',reason:'called'});
  }
  emit('resolve',{card:c.id,key:c.key,player:link.player,chain:link.number,negated:!!link.negated,activationNegated:!!link.activationNegated});
  if(link.negated)return;
  if(link.effect==='nullgate'){if(pending)pending.canceled=true}
  else if(link.effect==='silence'){const prev=links.find(l=>l.number===link.targetLink);prev.negated=true;emit('negate',{card:prev.source,key:at(prev.source).key,player:link.player,chain:prev.number,kind:'effect'})}
  else if(link.effect==='stardust-return'){
   if(c.place==='graveyard'&&c.proper&&!zones[link.player][link.zone])
    summon(c,link.player,'special',link.zone,link.position);
  }
  else if(link.effect==='called'&&target?.place==='graveyard'&&target.owner===other(link.player)){
   move(target,'banished','banish');
   suppressed.set(target.key,turn+1);
   emit('suppress',{card:target.id,key:target.key,player:link.player,throughTurn:turn+1});
  }
  else if(link.effect==='dai'){
   const options=daiChoices(link.player);
   if(options.length)resolution.summon={player:link.player,kind:'dai',options};
  }
  else if(link.effect==='echo')draw(link.player)
  else if(link.effect==='ember')hit(other(link.player),400)
  else if(link.effect==='flare'){
   const found=piles[link.player].deck.map(at).find(x=>x.key===link.find)
   if(found){move(found,'hand','search');piles[link.player].deck=shuffled(piles[link.player].deck,random);emit('search',{key:found.key,player:link.player})}
  }
  else if(link.effect==='banish'&&faceMonster(target))move(target,'banished','banish')
  else if(['charge','recall'].includes(link.effect)&&target?.place===(link.effect==='charge'?'hand':'graveyard')&&!zones[link.player][link.dest])
   summon(target,link.player,'special',link.dest)
  else if(link.effect==='hole'){
   for(const monster of field().filter(isMonster))move(monster,'graveyard','destroy-effect');
  }else if(['traphole','typhoon','ogre','baronne-destroy','rotor-destroy'].includes(link.effect)&&onField(target)){
   move(target,'graveyard','destroy-effect');
  }else if(link.effect==='book'&&faceMonster(target)){
   target.face=false;target.position='defense';target.negateUsed=false;target.destroyTurn=0;target.positionTurn=turn;
   emit('position',{...fieldPayload(target),face:false,position:target.position});
  }else if(link.effect==='compulsory'&&onField(target)){
   move(target,data(target).extra?'extra':'hand','return');
  }else if(['tools','baronne-negate','stardust-negate'].includes(link.effect)){
   const previous=links.find(item=>item.number===link.targetLink);
   if(link.effect==='stardust-negate'&&c.place==='graveyard'&&c.proper)c.reviveTurn=turn;
   if(previous.activationNegated)return;
   previous.negated=true;previous.activationNegated=true;
   const source=at(previous.source);
   emit('negate',{card:source.id,key:source.key,player:link.player,chain:previous.number,kind:'activation'});
   if(onField(source))move(source,'graveyard','destroy-effect');
  }else if(link.effect==='baronne-revive'&&onField(c)&&target?.place==='graveyard'){
   if(zones[link.player][link.zone]&&link.zone!==c.zone)return;
   move(c,'extra','return');
   summon(target,link.player,'special',link.zone);
  }else if(link.effect==='fusion'||link.effect==='ritual'){
   const options=spellSummons(link.player,link.effect);
   if(options.length)resolution.summon={player:link.player,kind:link.effect,options};
  }
 }
 function battle(context){
  const a=at(context.card),b=at(context.target);
  if(!faceMonster(a)||a.position!=='attack')return;
  const defenders=monsters(other(a.controller));
  if(!context.replayed&&(defenders.length!==context.count||context.target!=null&&!onField(b))){
   window={replay:true,priority:a.controller,links:[],context};
   emit('battle-replay',{player:a.controller,card:a.id,key:a.key});
   return;
  }
  if(context.target!=null&&!onField(b)||context.target==null&&defenders.length)return;
  emit('attack-impact',{...fieldPayload(a),target:b?.id??null,step:'damage'});
  if(!b)hit(other(a.controller),data(a).atk);
  else{
   if(!b.face){
    b.face=true;
    emit('reveal',{...fieldPayload(b),position:b.position});
   }
   const attacking=b.position==='attack',attackerOwner=a.controller;
   const difference=data(a).atk-(attacking?data(b).atk:data(b).def);
   if(difference>0||difference===0&&attacking&&data(a).atk>0)move(b,'graveyard','destroy-battle');
   if((attacking||a.key==='apex'&&!suppressedNow(a))&&difference>0)hit(other(attackerOwner),difference);
   if(difference<0||difference===0&&attacking&&data(a).atk>0){
    if(attacking)move(a,'graveyard','destroy-battle');
    if(difference<0)hit(attackerOwner,-difference);
   }
  }
  defeatAtZero();
 }
 function resumeResolution(){
  const {context,links}=resolution;
  while(resolution.index>=0){
   resolve(links[resolution.index--],links);
   if(resolution.summon)return;
  }
  resolution=null;
  for(const link of links){
   const c=at(link.source);
   if(link.cardActivation&&onField(c)&&c.face)move(c,'graveyard','send-after-chain');
  }
  if(links.length)emit('chain-complete');
  if(result)return;
  defeatAtZero();if(result)return;
  if(context?.type==='attempt'){finishAttempt();return}
  if(context?.type==='attack')battle(context);
  if(context?.type==='advance'){
   if(links.length)return;
   if(context.next==='turn')newTurn();
   else setPhase(context.next);
  }
 }
 function closeWindow(){
  resolution={context:window.context,links:window.links,index:window.links.length-1,summon:null};
  window=null;
  resumeResolution();
 }
 function resolveSummon(action,player){
  const {kind}=resolution.summon;
  if(kind==='dai'){
   const deck=piles[player].deck,target=deck.map(at).find(c=>c.key===action.find);
   summon(target,player,'special',action.zone,action.position);
   piles[player].deck=shuffled(deck,random);
   resolution.summon=null;
   resumeResolution();
   return;
  }
  const materialInfo=action.materials.map(provenance);
  for(const material of action.materials){
   move(at(material),'graveyard',kind==='ritual'?'ritual-tribute':'fusion-material');
  }
  summon(at(action.target),player,kind,action.zone,'attack',materialInfo);
  resolution.summon=null;
  resumeResolution();
 }
 function autoPass(){
  while(window&&!window.replay&&!quick(window.priority,window.context,window.links).length)pass();
 }
 function pass(){
  if(++window.passes===2)closeWindow();
  else window.priority=other(window.priority);
 }
 function beginWindow(context,priority=turnPlayer){
  window={priority,context,passes:0,links:[]};
  autoPass();
 }
 function activate(action,p){
  const c=at(action.source),definition=data(c),cardActivation=definition.type!=='monster';
  if(cardActivation){
   if(c.place==='hand')move(c,'field','activate',{controller:p,zone:action.zone,face:true});
   else c.face=true;
  }
  if(action.effect==='silence')move(c,'graveyard','activation-cost');
  if(action.effect==='echo'){use(p,'echo');move(c,'banished','activation-cost')}
  if(action.effect==='tools'||action.effect==='nullgate'){
   lp[p]-=1000;emit('cost',{player:p,amount:1000,lp:lp[p],reason:'activation-cost'});
  }
  if(action.effect==='ogre'){
   use(p,'ogre');move(c,'graveyard','activation-cost');
  }
  if(action.effect==='stardust-negate')move(c,'graveyard','tribute-cost');
  if(action.effect==='stardust-return')c.reviveTurn=0;
  if(action.effect==='baronne-revive')c.standbyUse=turn;
  if(action.effect==='baronne-negate'){c.negateUsed=true;use(p,'baronne-negate')}
  if(action.effect==='rotor-destroy')move(at(action.materials[0]),'graveyard','detach-material');
  if(action.effect==='baronne-destroy'||action.effect==='rotor-destroy')c.destroyTurn=turn;
  window??={context:null,passes:0,links:[]};
  const link={...action,number:window.links.length+1,player:p,cardActivation};
  window.links.push(link);
  window.passes=0;window.priority=other(p);
  emit('activate',{card:c.id,key:c.key,player:p,chain:link.number,effect:link.effect,target:link.target});
  autoPass();
 }
 function finishAttempt(){
  const {a,kind,player,canceled,materialInfo}=pending;pending=null;
  const ids=a.units||[a.source];
  for(const [i,id] of ids.entries()){
   const c=at(id);
   if(canceled){
    emit('negate-summon',{card:id,key:c.key,player});
    for(const mid of c.materials.slice())move(at(mid),'graveyard','failed-overlay');
    c.proper=false;move(c,'graveyard','negated-summon');
   }else if(kind==='flip'){
    c.face=true;c.position='attack';
    emit('summon',{...fieldPayload(c),kind,position:c.position,materials:[]});
   }else summon(c,player,kind,a.destinations?.[i]||a.zone,'attack',materialInfo,a.scales);
  }
  if(!canceled){
   const context=kind==='set'?{type:'action'}:{type:'summon',card:a.source,kind};
   if(triggers.length)flushTriggers(context);else beginWindow(context);
  }
 }
 function flushTriggers(context=null){
  if(result||resolution||pending||window||!triggers.length)return;
  const items=triggers.splice(0).sort((a,b)=>Number(b.owner===turnPlayer)-Number(a.owner===turnPlayer))
  const links=items.map((c,i)=>{
   emit('activate',{card:c.id,key:c.key,player:c.owner,chain:i+1,effect:'ember'})
   return {number:i+1,player:c.owner,source:c.id,effect:'ember',speed:1,cardActivation:false}
  });
  window={priority:other(links.at(-1).player),passes:0,context,links};autoPass()
 }
 function submit(player,choiceId,promptVersion){
  const frame=prompt();
  if(player!==frame.player||version!==promptVersion||!Number.isInteger(choiceId)||!frame.choices[choiceId])return false;
  const a=frame.choices[choiceId],c=at(a.source);
  decisions.push({player,choiceId,version});
  version++;
  if(a.type==='resolveSummon')resolveSummon(a,player);
  else if(a.type==='activate')activate(a,player);
  else if(a.type==='pass'&&a.decline)at(a.decline).reviveTurn=0;
  else if(a.type==='pass'){pass();autoPass();}
  else if(a.type==='advance')beginWindow({type:'advance',next:a.next});
  else if(a.type==='discard')move(c,'graveyard','hand-limit');
  else if(a.type==='cancelAttack'){window=null;emit('attack-canceled',{player});}
  else if(a.type==='retarget'){
   const context=window.context;window=null;battle({...context,target:a.target,replayed:true});
  }else if(a.type==='attack'){
   c.attackTurn=turn;
   emit('attack',{...fieldPayload(c),target:a.target,step:'battle'});
   beginWindow({type:'attack',card:c.id,target:a.target,count:monsters(other(player)).length});
  }else if(a.type==='position'||a.type==='flip'){
   c.positionTurn=turn;
   if(a.type==='flip'){
    pending={a,kind:'flip',player,materialInfo:[]};
    if(openCards(other(player)).some(o=>o.key==='nullgate'&&!o.face&&o.setTurn<turn)){
     emit('attempt',{key:c.key,card:c.id,player,kind:'flip'});beginWindow({type:'attempt'},other(player));
    }else finishAttempt();
   }else{
    c.position=c.position==='attack'?'defense':'attack';
    emit('position',{...fieldPayload(c),face:true,position:c.position});beginWindow({type:'action'});
   }
  }else if(a.type==='scale'){
   move(c,'field','scale',{controller:player,zone:a.zone,face:true});
   emit('scale',{...fieldPayload(c),scale:data(c).scale});beginWindow({type:'action'});
  }else if(a.type==='setSpell'){
   move(c,'field','set',{controller:player,zone:a.zone});c.setTurn=turn;
   emit('set',{card:c.id,player,zone:a.zone});beginWindow({type:'action'});
  }else{
   const kind=({summon:'normal',setMonster:'set',boost:'special'})[a.type]||a.type;
   const materialInfo=(a.materials||[]).map(provenance);
   if(kind==='xyz'){
    for(const id of a.materials)move(at(id),'material','xyz-material',{controller:player,face:true,host:c.id});
   }else{
    for(const id of a.materials||[])move(at(id),'graveyard',['synchro','link'].includes(kind)?kind+'-material':'tribute');
   }
   if(kind==='normal'||kind==='set')normalUsed=true;
   if(a.type==='boost')use(player,c.key);
   if(kind==='pendulum')use(player,kind);
   pending={a,kind,player,materialInfo};
   if(kind==='set'||!openCards(other(player)).some(o=>o.key==='nullgate'&&!o.face&&o.setTurn<turn))finishAttempt();
   else {emit('attempt',{key:c.key,card:c.id,player,kind});beginWindow({type:'attempt'},other(player))}
  }
  flushTriggers()
  return true;
 }
 function surrender(player,expected){
  if(result||!players.includes(player)||expected!==version)return false;
  decisions.push({surrender:player,version});version++;
  outcome(other(player),'surrender');return true;
 }
 function view(player){
  if(!players.includes(player))throw new Error('A player view is required');
  const current=prompt();
  const reveal=(c)=>c.face||c.controller===player||['graveyard','banished'].includes(c.place);
  const project=c=>({...show(c),key:reveal(c)?c.key:null,
   ...(c.materials.length?{materials:c.materials.map(id=>show(at(id)))}:{})});
  const publicPlayers=Object.fromEntries(players.map(p=>[p,{
   linked:linked(p),faceUpExtra:piles[p].extra.map(at).filter(c=>c.face).map(show),lp:lp[p],deck:piles[p].deck.length,handCount:piles[p].hand.length,extraCount:piles[p].extra.length,
   field:openCards(p).map(project),graveyard:piles[p].graveyard.map(id=>show(at(id))),
   banished:piles[p].banished.map(id=>show(at(id)))
  }]));
  return {version,turn,turnPlayer,phase,player,prompt:current.player===player?current:{...current,choices:[]},
   players:publicPlayers,hand:hand(player).map(show),extra:piles[player].extra.map(id=>project(at(id))),
   chain:(window?.links??resolution?.links??[]).map(l=>({number:l.number,player:l.player,key:at(l.source).key})),
   suppressed:Object.fromEntries([...suppressed].filter(([,end])=>end>=turn)),result:result&&{...result}};
 }
 return {view,prompt,submit,surrender,events(after=0){return structuredClone(journal.slice(after));},
  recording(){return {format:1,ruleset:ruleset.id,cardVersion,limitsVersion:ruleset.limitsVersion,
   settings:{seed:initialSeed,first,deckY:structuredClone(choices.y),deckA:structuredClone(choices.a)},decisions:structuredClone(decisions)};}
 };
}

export function replayLocalDuel(recording){
 if(recording?.format!==1||recording.ruleset!==ruleset.id||
  ![legacyCardVersion,ruleset.cardVersion].includes(recording.cardVersion)||
  recording.limitsVersion!==ruleset.limitsVersion)throw new Error('Unsupported recording version');
 const {settings,decisions}=recording;
 if(!Number.isInteger(settings?.seed)||!Array.isArray(decisions))throw new Error('Invalid duel recording');
 const game=createLocalDuel({...settings,testing:true,cardVersion:recording.cardVersion});
 for(const d of decisions){
  const valid=d.surrender?game.surrender(d.surrender,d.version):game.submit(d.player,d.choiceId,d.version);
  if(!valid)throw new Error('Invalid recorded duel decision at '+d.version);
 }
 return game;
}
