import {clamp,lastAt,routeAt,sample,smooth,stateAt} from './timeline.mjs';

export const names={y:'Yukira Fuzinski',a:'Agoni'};
const activationKinds=new Set(['spell','trap','handtrap','effect','level']);
const cueLabels={
 spell:'Spell activation',trap:'Trap activation',handtrap:'Handtrap activation',effect:'Effect activation',
 level:'Effect activation',resolve:'Effect resolution',synchro:'Synchro declaration',add:'Added to hand',
 tribute:'Tribute',material:'Material selection',reveal:'Card reveal',normal:'Normal Summon declaration',
 special:'Special Summon declaration',set:'Set card'
};
const chainCards={E16:22119,E17:12950,E29:17762,E30a:22143,E30:13587,E45:21355,E46:16386};
const stages=e=>({
 launch:e.shots[13].start,
 checkpoint:e.lines.find(line=>line.text.startsWith('Checkpoint winner:'))?.at??e.shots[19].start,
 select:e.shots[19].start,
 pilot:e.shots[20].start,
 main:e.shots[20].end
});

function racePath(e,t,timing){
 const {launch,checkpoint}=timing;
 const dt=t-launch,progress=clamp((routeAt(e,t).distance-routeAt(e,launch).distance)/
  (routeAt(e,checkpoint).distance-routeAt(e,launch).distance));
 const turnRight=smooth(3,7,dt)*(1-smooth(9,15,dt));
 const evade=smooth(5,9,dt)*(1-smooth(12,17,dt));
 const pass=smooth(13,17,dt)*(1-smooth(23,27,dt));
 const lead=3.5*(smooth(0,5,dt)-2*smooth(18,25,dt));
 const hazards=[];
 // Start positions and relative speeds share the scripted travel distance.
 const distance=routeAt(e,t).distance;
 const distanceAt=seconds=>routeAt(e,launch+seconds).distance;
 if(dt>=3&&t<checkpoint){
  hazards.push({lane:2.12,z:(distanceAt(11)-distance)*.58,type:'traffic'});
  hazards.push({lane:-3.74,z:(distanceAt(19)-distance)*.68,type:'traffic'});
  hazards.push({lane:2.46,z:distanceAt(19)-distance,type:'barrier'});
 }
 const status=t>=checkpoint?'CHECKPOINT CLEARED':dt<0?'STARTING GRID':
  dt<4?'ACCELERATION':dt<13?'TRAFFIC MERGE':dt<19?'OVERTAKING':
  dt<24?'FIRST CORNER':'CHECKPOINT APPROACH';
 const checkpointOffset=routeAt(e,checkpoint).distance-distance;
 return {progress,lead,evade,pass,turnRight,hazards,status,checkpointOffset,
  distanceToCheckpoint:Math.max(0,checkpointOffset)};
}

export function presentationTiming(e,t){
 const timing=stages(e),{launch,checkpoint,select,pilot,main}=timing;
 const age=t-pilot,setup=t>=pilot&&t<main;
 const cardsShown=setup?clamp(Math.floor((age-.72)/.48)+1,0,5):t>=main?5:0;
 const phase=t<main&&t>=pilot+3.25?'DRAW PHASE':t>=main?'MAIN PHASE':'';
 const stage=t>=main?'duel':setup?'pilot':t>=select?'selection':t>=checkpoint?'checkpoint':
  t>=launch?'race':t>=e.shots[8].start?'grid':'cinematic';
 return {timing,age,cardsShown,phase,stage,choiceConfirmed:t>=select+1.15,race:racePath(e,t,timing)};
}

export function directedSample(e,t,options={}){
 const m=sample(e,t,options);
 const owner=options.perspective==='a'?'a':'y';
 const ui=presentationTiming(e,m.t);
 const racing=m.t>=ui.timing.launch+.85&&m.t<ui.timing.checkpoint;
 const duel=ui.stage==='duel'&&!m.ending&&m.t<e.failureAt;
 const event=!!(m.cue||m.sequence||m.dialogue||
  m.shot.eventIds.some(id=>['E15','E31','E41','E50','E51','E52'].includes(id)));
 const directed=m.authoredCamera&&((racing&&m.dialogue?.speaker!=='SYSTEM')||(duel&&!event));
 const bankCut=racing?(ui.race.turnRight>.72?'bankRight':m.route.curve>.73&&ui.race.lead<-.5?'bankLeft':null):null;
 const presentationCamera=directed?(racing?bankCut??(owner==='a'?'rearA':'rearY'):'goldenFirst'):null;
 const route=m.cold?m.route:{...m.route,
  curve:racing?m.route.curve-ui.race.turnRight*.72:m.route.curve,
  scriptedHazards:racing?ui.race.hazards:undefined,
  checkpointOffset:['race','checkpoint'].includes(ui.stage)?ui.race.checkpointOffset:undefined
 };
 return {...m,route,perspective:owner,presentationCamera,followRacer:directed&&racing&&!bankCut?owner:null,
  scriptedFormation:m.t>=ui.timing.launch&&!m.cold?{
   lead:m.t<ui.timing.checkpoint?ui.race.lead:-3.5-5.3*smooth(ui.timing.checkpoint,ui.timing.main,m.t),
   evade:racing?ui.race.evade:0,pass:racing?ui.race.pass:0
  }:null,
  hudState:ui,trimHud:!!(m.sequence||(m.state.failed&&!m.cold&&m.t<e.resultAt+4)||(m.cue&&activationKinds.has(m.cue.kind)&&m.t<m.cue.at+2.5))
 };
}

export function buildDuelHistory(e){
 const {pilot,main}=stages(e);
 const rows=[
  {at:pilot,kind:'Auto Pilot · opening hands dealt'},
  {at:pilot+3.25,kind:'Turn 1 · Yukira · Draw Phase (no draw)'},
  {at:main,kind:'Turn 1 · Main Phase'}
 ];
 const add=(at,kind,cid,owner)=>rows.push({at,kind,cid,owner});
 for(const cue of e.cues){
  if(cue.kind==='private')continue;
  add(cue.at,cueLabels[cue.kind]??'Card event',cue.kind==='set'?undefined:cue.cid,cue.owner);
 }
 for(const event of [...e.events,...e.normalEvents]){
  for(const cid of event.cards)add(event.at,event.id.startsWith('N')?'Normal Summon':`Special Summon · ${event.source}`,cid,'y');
 }
 for(const draw of e.draws)add(draw.arrival,`Draw · ${draw.source}`,undefined,'a');
 add(e.ogreAt,'Destroyed by Ghost Ogre',22523,'y');
 const move=(at,cid,owner)=>{
  add(at,'Sent to Graveyard',cid,owner);
 };
 // Only public movements established by the episode enter the history.
 const purulia=e.lines.find(l=>l.text.startsWith('I send Purulia'));
 if(purulia)move(purulia.at,20206,'y');
 move(e.ogreAt,22523,'y');
 for(const cue of e.cues){
  if(cue.owner==='a'&&cue.kind==='handtrap'&&[20500,9455,11708,12950,13587].includes(cue.cid)){
   move(cue.at,cue.cid,'a');
  }
 }
 for(const sequence of e.sequences){
  const leave=e.states.find(state=>state.at>sequence.materialVisualSourceAt&&
   sequence.materials.every(cid=>!state.field.some(f=>f.cid===cid)));
  if(leave)for(const cid of sequence.materials)move(leave.at,cid,'y');
 }
 const armor=e.cues.find(c=>c.cid===8770&&c.kind==='tribute');
 if(armor)move(armor.at,8770,'y');
 let chain=[],banished=[];
 for(const state of e.states){
  state.chain.forEach((id,i)=>{
   if(!chain.includes(id))add(state.at,`Chain Link ${i+1}`,chainCards[id],['E17','E29','E30','E45'].includes(id)?'a':'y');
  });
  if(chain.length&&!state.chain.length)add(state.at,'Chain resolved');
  for(const cid of state.banished){
   if(!banished.includes(cid))add(state.at,'Banished',cid,cid===21355?'a':'y');
  }
  chain=state.chain;banished=state.banished;
 }
 add(e.failureAt,'Mandatory draw failed · empty Deck',undefined,'a');
 add(e.resultAt,'Duel result · Yukira wins by Deck Out',undefined,'y');
 return rows.sort((a,b)=>a.at-b.at);
}

export function visibleDuelState(e,m,history){
 const owner=m.perspective==='a'?'a':'y';
 const {stage,cardsShown}=m.hudState;
 const t=m.t;
 const duel=stage==='duel',setup=stage==='pilot';
 const state=m.cold?stateAt(e,t):m.state;
 const publicRows=(duel||setup)?history.slice(0,history.indexOf(lastAt(history,t))+1):[];
 const puruliaSpent=publicRows.some(row=>row.kind==='Sent to Graveyard'&&row.cid===20206);
 const otherHandCount=5+state.drawCount-publicRows.filter(r=>r.owner==='a'&&r.kind==='Handtrap activation').length;
 const hand=duel?(owner==='y'?state.hand.filter(cid=>cid!==20206||!puruliaSpent):Array.from({length:Math.max(0,otherHandCount)},()=>null)):
  setup?e.openingHand.slice(0,cardsShown).map(cid=>owner==='y'?cid:null):[];
 const field=duel?state.field.map(entry=>entry.cid):[];
 const welcome=e.cues.find(c=>c.cid===22159);
 const rhapsodia=e.cues.find(c=>c.cid===22173&&c.kind==='trap');
 if(duel&&t>=welcome.at+2.5)field.push(22159);
 if(duel&&state.trap===22173)field.push(t>=rhapsodia.at?22173:null);
 const banished=duel?[...state.banished]:[];
 const graveyard=[...new Set(publicRows.filter(row=>row.kind==='Sent to Graveyard').map(row=>row.cid))]
  .filter(cid=>!field.includes(cid)&&!banished.includes(cid)&&!(state.hand.includes(cid)&&cid!==20206));
 const extra=e.events.filter(event=>event.source==='Extra Deck'&&event.at<=t).flatMap(event=>event.cards);
 return {hand,field,banished,graveyard,extra,publicRows,otherHandCount,
  deck:state.deck,chain:state.chain,failed:state.failed,result:state.result,
  selectedCue:m.cue&&m.cue.kind!=='private'&&(m.cue.kind!=='set'||m.cue.owner===owner)?m.cue:null};
}
