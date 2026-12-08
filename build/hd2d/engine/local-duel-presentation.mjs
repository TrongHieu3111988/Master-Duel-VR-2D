import {cards} from './local-duel.mjs';
import {demoEpoch,demoTrack} from './gameplay-demo.mjs';
import {hologramClips,hologramMarker,hologramStateAt} from './hologram-clips.mjs';

const people={y:'YUKIRA',a:'AGONI'};
const keys=Object.keys(cards);
export const visualId=key=>cards[key]?.asset??(keys.includes(key)?120000+keys.indexOf(key):null);
export function registerLocalCards(registry){
 for(const [key,c] of Object.entries(cards)){
  if(c.asset)continue;
  registry.cards.push({id:visualId(key),name:c.name,localFallback:true,
   type:c.type,stats:{level:c.level,atk:c.atk,def:c.def},animationProfile:'float',
   cinematicScale:{fieldHeight:c.extra?1.55:1.20,worldHeight:c.extra?1.55:1.20}});
 }
}
export const handoverDuration=t=>t.variant==='critical'?2.3:1.25;
export function createLocalPresentation(feedback){
 const units=new Map(),rows=[],tracks=[];
 let now=demoEpoch,seen=0,handover=null,views=new Map();
 const arrive=(event,kind,voice)=>{
  const cid=visualId(event.key);
  if(!cid)return null;
  const arrival=kind==='summon'||kind==='synchro'?now+1.58:null;
  const track=demoTrack({id:'local-'+event.seq,cid,owner:event.player,kind,at:now,arrival,voice});
  if(arrival){
   track.cutEnd=Math.min(track.cutEnd,now+1.32);
   track.manifestAt=arrival-hologramClips.summon.duration;
  }
  tracks.push(track);return track;
 };
 function consume(game,clockTime){
  now=clockTime;
  views.clear();
  for(const e of game.events(seen)){
   seen=e.seq;
   const cid=visualId(e.key),unit=units.get(e.card);
   switch(e.type){
   case 'turn':
    if(e.turn>1){
     const state=game.view(e.player);
     handover={at:now,player:e.player,turn:e.turn,variant:state.players[e.player].lp<=2000?'critical':'standard'};
    }
    break;
   case 'summon': {
    const kind=e.kind==='synchro'?'synchro':'summon';
    const line=e.kind==='synchro'?'Synchro Summon. '+cards[e.key].name+'.':
     e.player==='y'?cards[e.key].name+'. Take the field.':'I summon '+cards[e.key].name+'!';
    const track=arrive(e,kind,line);
    units.set(e.card,{id:e.card,cid,owner:e.player,summonedAt:track.manifestAt,position:e.position});
    feedback('Summon complete');
    break;
   }
   case 'activate':
    arrive(e,e.chain>1?'chain':'effect',e.player==='y'?'I activate '+cards[e.key].name+'.':cards[e.key].name+'! I have a response.');
    if(unit)unit.action={clip:'effect',at:now+.2,target:e.target};
    feedback('Effect activated');
    break;
   case 'attack': {
    const track=arrive(e,'attack',e.target==null?'Direct attack!':'Attack the marked monster!');
    if(track){track.revealAt=Infinity;track.cutEnd=now+1.2;}
    if(unit)unit.action={clip:'attack',at:now,target:e.target};
    break;
   }
   case 'attack-impact':
    feedback('Attack impact');
    break;
   case 'reveal':
    units.set(e.card,{id:e.card,cid,owner:e.player,summonedAt:now-8,position:e.position});
    break;
   case 'position':
    if(unit){if(!e.face)units.delete(e.card);else unit.position=e.position;}
    break;
   case 'move':
    if(e.from!=='field'||e.to==='field'||!unit)break;
    if(e.reason.startsWith('destroy')){
     const attacker=[...units.values()].find(o=>o.action?.clip==='attack'&&o.action.target===e.card);
     const impact=attacker?attacker.action.at+hologramMarker('attack','AttackImpact'):now;
     unit.action={clip:'destroyed',at:impact};
     unit.removeAt=impact+hologramClips.destroyed.duration;
     feedback('DestroyImpact');
    }else units.delete(e.card);
    break;
   }
   if(e.type==='move'&&['opening-hand','draw'].includes(e.reason)||['attack-impact','reveal'].includes(e.type))continue;
   const label=e.type==='move'?e.reason.replaceAll('-',' '):e.type==='turn'?'Turn '+e.turn:
    e.type==='result'?e.reason.replaceAll('-',' '):e.type==='summon'?e.kind+' summon':
    e.type==='phase'?e.phase.toUpperCase():e.type.replaceAll('-',' ');
   rows.push({at:now,kind:label,cid,owner:e.player,chain:e.chain});
  }
 }
 function snapshot(game,player){
  if(!views.has(player))views.set(player,game.view(player));
  const view=views.get(player);
  const live=[...units.values()];
  const t=tracks.findLast(track=>track.at<=now&&now<track.cutEnd);
  const own=view.players[player],rival=view.players[player==='y'?'a':'y'];
  return {mode:'standard',view,lp:{y:view.players.y.lp,a:view.players.a.lp},inspect:null,
   units:live,drawing:live.filter(p=>now>=p.summonedAt).map(p=>({...p,motion:hologramStateAt(p,now)})),
   dialogue:t?.voice?{speaker:people[t.owner],text:t.voice,at:t.at,end:t.cutEnd}:null,
   choreography:{tracks,traps:[],arrivals:[]},handover:handover&&now-handover.at<handoverDuration(handover)?handover:null,
   zones:{hand:[],field:live.map(p=>p.cid),graveyard:own.graveyard.map(c=>visualId(c.key)),
    banished:own.banished.map(c=>visualId(c.key)),extra:[],publicRows:rows,deck:own.deck,rivalDeck:rival.deck,
    chain:view.chain.map(l=>visualId(l.key)),failed:false,result:!!view.result}};
 }
 return {consume,snapshot,handover:()=>handover&&now-handover.at<handoverDuration(handover)?handover:null,advance(time){
  now=time;
  for(const [id,p] of units)if(p.removeAt<=time)units.delete(id);
  while(tracks[0]?.end<time)tracks.shift();
 }};
}
