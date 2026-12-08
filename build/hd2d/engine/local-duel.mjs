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

export function validateDeck(deck){
 if(!Array.isArray(deck?.main)||!Array.isArray(deck?.extra)||deck.main.length<ruleset.mainMin||
  deck.main.length>ruleset.mainMax||deck.extra.length>ruleset.extraMax)return false;
 const counts=new Map();
 for(const [ids,extra] of [[deck.main,false],[deck.extra,true]])for(const id of ids){
  if(!cards[id]||Boolean(cards[id].extra)!==extra)return false;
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

export function createLocalDuel({seed,testing=false,first,deckY='highway',deckA='interceptor'}={}){
 const choices={y:deckY,a:deckA};
 if(players.some(p=>!validateDeck(decks[choices[p]]))||first&&!players.includes(first))throw new Error('Invalid duel setup');
 if(seed!=null&&!testing)throw new Error('Deterministic seeds are reserved for tests');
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
   instances.set(id,{id,key,owner:p,controller:p,place,zone:null,face:false,position:null,
    setTurn:0,joined:0,positionTurn:0,attackTurn:0,negateUsed:false,destroyTurn:0,proper:false});
   return id;
  };
  const d=decks[choices[p]];
  piles[p]={deck:shuffled(d.main.map(k=>add(k,'deck')),random),extra:d.extra.map(k=>add(k,'extra')),hand:[],graveyard:[],banished:[]};
 }
 const firstPlayer=first??(random()<.5?'y':'a');
 let turn=1,turnPlayer=firstPlayer,phase='draw',normalUsed=false,window=null,result=null,version=0;
 const usage=new Map();
 const emit=(type,value={})=>journal.push({seq:journal.length+1,type,turn,phase,...value});
 const at=id=>instances.get(id);
 const openCards=p=>Object.values(zones[p]).map(at);
 const field=()=>players.flatMap(openCards);
 const monsters=p=>openCards(p).filter(c=>monsterZones.includes(c.zone));
 const hand=p=>piles[p].hand.map(at);
 const use=(p,key)=>usage.set(p+':'+key,turn);
 const used=(p,key)=>usage.get(p+':'+key)===turn;
 const isMonster=c=>data(c).type==='monster';
 const onField=c=>c?.place==='field';
 const faceMonster=c=>onField(c)&&isMonster(c)&&c.face;
 const fieldPayload=c=>({card:c.id,key:c.face?c.key:null,player:c.controller,zone:c.zone});
 function move(c,place,reason,{controller=c.owner,zone=null,face=false,position=null}={}){
  const before=c.place,fromZone=c.zone;
  const known=c.face||['graveyard','banished'].includes(before);
  const from=c.controller;
  if(before==='field')delete zones[from][fromZone];
  else{
   const pile=piles[c.owner][before];
   pile.splice(pile.indexOf(c.id),1);
  }
  if(place==='field')zones[controller][zone]=c.id;
  else piles[c.owner][place].push(c.id);
  Object.assign(c,{place,controller,zone,face,position});
  const publicKey=(place==='field'&&face)||['graveyard','banished'].includes(place)||(known&&place==='hand')?c.key:null;
  emit('move',{card:c.id,key:publicKey,player:place==='field'?controller:from,from:before,to:place,fromZone,zone,reason,position});
 }
 function outcome(winner,reason){
  result={winner,reason};
  window=null;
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
 function playableSpells(p,speedFloor,ctx,top){
  const sources=[...openCards(p),...(p===turnPlayer?hand(p):[])];
  const choices=[];
  for(const c of sources){
   const def=data(c);
   if(def.type==='monster'||def.speed<speedFloor||c.face)continue;
   if(c.place==='field'&&c.setTurn===turn&&def.type!=='spell')continue;
   if(c.place==='hand'&&(!spellFree(p).length||def.type==='trap'))continue;
   if(def.speed===1&&(ctx||p!==turnPlayer||!mainPhase(phase)))continue;
   if(def.effect==='tools'){
    if(!top||data(at(top.source)).type!=='trap'||!top.cardActivation||lp[p]<=1000)continue;
    choices.push(activateItem(c,def.effect,{targetLink:top.number,speed:def.speed}));
    continue;
   }
   if(def.effect==='hole'){
    if(field().some(isMonster))for(const zone of c.place==='hand'?spellFree(p):[c.zone])
     choices.push(activateItem(c,def.effect,{zone,speed:def.speed}));
    continue;
   }
   let targets=[];
   if(def.effect==='typhoon')targets=field().filter(o=>!isMonster(o)&&o!==c);
   if(def.effect==='book')targets=field().filter(faceMonster);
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
 function quick(p,ctx,links=[]){
  const top=links.at(-1);
  const floor=top?.speed===3?3:2;
  const options=playableSpells(p,floor,ctx,top);
  if(!top||floor===3)return options;
  for(const c of openCards(p).filter(faceMonster)){
   if(data(c).effect==='baronne'&&!c.negateUsed)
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
   if(!normalUsed)for(const c of hand(p).filter(isMonster)){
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
   for(const id of piles[p].extra)for(const materials of materialOptions(pool,group=>group.length>=2&&
    group.filter(c=>data(c).tuner).length===1&&group.reduce((sum,c)=>sum+data(c).level,0)===data(at(id)).level)){
    for(const zone of freeMonsters(p,materials,true))
     options.push(entry('synchro','Synchro Summon',{source:id,zone,materials}));
   }
   for(const c of monsters(p)){
    if(c.joined!==turn&&c.positionTurn!==turn&&c.attackTurn!==turn){
     options.push(c.face?entry('position','Change Position',{source:c.id}):entry('flip','Flip Summon',{source:c.id}));
    }
    if(c.face&&c.key==='baronne'&&c.destroyTurn!==turn)for(const target of field())
     options.push(activateItem(c,'baronne-destroy',{target:target.id,speed:1}));
   }
  }
  if(phase==='standby')for(const c of monsters(p).filter(c=>c.face&&c.key==='baronne')){
   for(const target of piles[p].graveyard.map(at).filter(o=>isMonster(o)&&data(o).level<=9&&(!data(o).extra||o.proper))){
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
 function legalFor(){
  if(result)return [];
  if(!window)return ordinary();
  if(window.replay)return [...monsters(other(turnPlayer)).map(c=>entry('retarget','Continue Attack',{target:c.id})),
   ...(!monsters(other(turnPlayer)).length?[entry('retarget','Continue Direct Attack',{target:null})]:[]),entry('cancelAttack','Cancel Attack')];
  return [...quick(window.priority,window.context,window.links),entry('pass','Pass Response')];
 }
 function prompt(){
  const player=window?.priority??turnPlayer;
  return {version,player,kind:result?'finished':window?.replay?'battle-replay':window?'response':phase==='end'&&hand(player).length>6?'mandatory':'open',
   choices:legalFor().map((action,id)=>({...action,id}))};
 }

 function summon(c,p,kind,zone,position='attack'){
  const hidden=kind==='set';
  move(c,'field',kind,{controller:p,zone,face:!hidden,position:hidden?'defense':position});
  Object.assign(c,{joined:turn,negateUsed:false,destroyTurn:0});
  if(kind==='synchro')c.proper=true;
  if(hidden){emit('set',{card:c.id,player:p,zone});return;}
  emit('summon',{...fieldPayload(c),kind,position});
 }
 function resolve(link,links){
  const c=at(link.source),target=at(link.target);
  emit('resolve',{card:c.id,key:c.key,player:link.player,chain:link.number,negated:!!link.negated});
  if(link.negated)return;
  if(link.effect==='hole'){
   for(const monster of field().filter(isMonster))move(monster,'graveyard','destroy-effect');
  }else if(['traphole','typhoon','ogre','baronne-destroy'].includes(link.effect)&&onField(target)){
   move(target,'graveyard','destroy-effect');
  }else if(link.effect==='book'&&faceMonster(target)){
   target.face=false;target.position='defense';target.negateUsed=false;target.destroyTurn=0;target.positionTurn=turn;
   emit('position',{...fieldPayload(target),face:false,position:target.position});
  }else if(link.effect==='compulsory'&&onField(target)){
   move(target,data(target).extra?'extra':'hand','return');
  }else if(['tools','baronne-negate'].includes(link.effect)){
   const previous=links.find(item=>item.number===link.targetLink);
   previous.negated=true;
   const source=at(previous.source);
   emit('negate',{card:source.id,key:source.key,player:link.player,chain:previous.number});
   if(onField(source))move(source,'graveyard','destroy-effect');
  }else if(link.effect==='baronne-revive'&&onField(c)&&target?.place==='graveyard'){
   if(zones[link.player][link.zone])return;
   move(c,'extra','return');
   summon(target,link.player,'special',link.zone);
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
  emit('attack-impact',{...fieldPayload(a),target:b?.id??null});
  if(!b)hit(other(a.controller),data(a).atk);
  else{
   if(!b.face){
    b.face=true;
    emit('reveal',{...fieldPayload(b),position:b.position});
   }
   const attacking=b.position==='attack',attackerOwner=a.controller;
   const difference=data(a).atk-(attacking?data(b).atk:data(b).def);
   if(difference>0||difference===0&&attacking&&data(a).atk>0)move(b,'graveyard','destroy-battle');
   if(attacking&&difference>0)hit(other(attackerOwner),difference);
   if(difference<0||difference===0&&attacking&&data(a).atk>0){
    if(attacking)move(a,'graveyard','destroy-battle');
    if(difference<0)hit(attackerOwner,-difference);
   }
  }
  defeatAtZero();
 }
 function closeWindow(){
  const {context,links}=window;
  window=null;
  for(const link of links.slice().reverse())resolve(link,links);
  for(const link of links){
   const c=at(link.source);
   if(link.cardActivation&&onField(c)&&c.face)move(c,'graveyard','send-after-chain');
  }
  if(links.length)emit('chain-complete');
  if(context?.type==='attack')battle(context);
  if(context?.type==='advance'){
   if(links.length)return;
   if(context.next==='turn')newTurn();
   else setPhase(context.next);
  }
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
  if(action.effect==='tools'){
   lp[p]-=1000;emit('cost',{player:p,amount:1000,lp:lp[p],reason:'activation-cost'});
  }
  if(action.effect==='ogre'){
   use(p,'ogre');move(c,'graveyard','activation-cost');
  }
  if(action.effect==='baronne-negate')c.negateUsed=true;
  if(action.effect==='baronne-destroy')c.destroyTurn=turn;
  window??={context:null,passes:0,links:[]};
  const link={...action,number:window.links.length+1,player:p,cardActivation};
  window.links.push(link);
  window.passes=0;window.priority=other(p);
  emit('activate',{card:c.id,key:c.key,player:p,chain:link.number,effect:link.effect,target:link.target});
  autoPass();
 }
 function submit(player,choiceId,promptVersion){
  const frame=prompt();
  if(player!==frame.player||version!==promptVersion||!Number.isInteger(choiceId)||!frame.choices[choiceId])return false;
  const a=frame.choices[choiceId],c=at(a.source);
  decisions.push({player,choiceId,version});
  version++;
  if(a.type==='activate')activate(a,player);
  else if(a.type==='pass'){pass();autoPass();}
  else if(a.type==='advance')beginWindow({type:'advance',next:a.next});
  else if(a.type==='discard')move(c,'graveyard','hand-limit');
  else if(a.type==='cancelAttack'){window=null;emit('attack-canceled',{player});}
  else if(a.type==='retarget'){
   const context=window.context;window=null;battle({...context,target:a.target,replayed:true});
  }else if(a.type==='attack'){
   c.attackTurn=turn;
   emit('attack',{...fieldPayload(c),target:a.target});
   beginWindow({type:'attack',card:c.id,target:a.target,count:monsters(other(player)).length});
  }else if(a.type==='position'||a.type==='flip'){
   c.positionTurn=turn;
   c.position=c.position==='attack'?'defense':'attack';
   if(a.type==='flip'){
    c.face=true;emit('summon',{...fieldPayload(c),kind:'flip',position:'attack'});
    beginWindow({type:'summon',card:c.id,kind:'flip'});
   }else{
    emit('position',{...fieldPayload(c),face:true,position:c.position});beginWindow({type:'action'});
   }
  }else if(a.type==='setSpell'){
   move(c,'field','set',{controller:player,zone:a.zone});c.setTurn=turn;
   emit('set',{card:c.id,player,zone:a.zone});beginWindow({type:'action'});
  }else{
   for(const id of a.materials)move(at(id),'graveyard',a.type==='synchro'?'synchro-material':'tribute');
   const kind=a.type==='synchro'?'synchro':a.type==='summon'?'normal':'set';
   if(kind!=='synchro')normalUsed=true;
   summon(c,player,kind,a.zone);
   beginWindow(kind==='set'?{type:'action'}:{type:'summon',card:c.id,kind});
  }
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
  const project=c=>({...show(c),key:reveal(c)?c.key:null});
  const publicPlayers=Object.fromEntries(players.map(p=>[p,{
   lp:lp[p],deck:piles[p].deck.length,handCount:piles[p].hand.length,extraCount:piles[p].extra.length,
   field:openCards(p).map(project),graveyard:piles[p].graveyard.map(id=>show(at(id))),
   banished:piles[p].banished.map(id=>show(at(id)))
  }]));
  return {version,turn,turnPlayer,phase,player,prompt:current.player===player?current:{...current,choices:[]},
   players:publicPlayers,hand:hand(player).map(show),extra:piles[player].extra.map(id=>show(at(id))),
   chain:(window?.links??[]).map(l=>({number:l.number,player:l.player,key:at(l.source).key})),
   result:result&&{...result}};
 }
 return {view,prompt,submit,surrender,events(after=0){return structuredClone(journal.slice(after));},
  recording(){return {format:1,ruleset:ruleset.id,cardVersion:ruleset.cardVersion,limitsVersion:ruleset.limitsVersion,
   settings:{seed:initialSeed,first,deckY,deckA},decisions:structuredClone(decisions)};}
 };
}

export function replayLocalDuel(recording){
 if(recording.format!==1||recording.ruleset!==ruleset.id||recording.cardVersion!==ruleset.cardVersion||
  recording.limitsVersion!==ruleset.limitsVersion)throw new Error('Unsupported recording version');
 const game=createLocalDuel({...recording.settings,testing:true});
 for(const d of recording.decisions){
  const valid=d.surrender?game.surrender(d.surrender,d.version):game.submit(d.player,d.choiceId,d.version);
  if(!valid)throw new Error('Invalid recorded duel decision at '+d.version);
 }
 return game;
}
