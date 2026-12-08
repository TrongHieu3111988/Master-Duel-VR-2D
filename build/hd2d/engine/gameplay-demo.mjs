import {hologramClips,hologramMarker,hologramStateAt,pilotIds} from './hologram-clips.mjs';
import {stateAt} from './timeline.mjs';

export const demoEpoch=195;
const regina=22523,ghost=11708,lucina=22116,speeder=13868,baronne=16386,trishula=8732;
const names={y:'YUKIRA',a:'AGONI'};
const styles={summon:'special',effect:'effect',chain:'handtrap',synchro:'synchro',defeat:'effect',selection:'effect',negation:'effect'};

export function demoTrack({id,at,cid,owner,kind='effect',arrival,voice}){
 const duration=arrival?3.38:2.98;
 return {id,cid,owner,kind:styles[kind]??kind,at,select:at-.18,revealAt:at+.34,
  manifestAt:arrival?arrival-hologramClips.summon.duration:at+1.42,
  cutEnd:at+2.22,poseEnd:at+2.59,end:at+duration,
  arrival:arrival?{cid,event:{at:arrival,presentationEnd:arrival}}:null,voice,presentationKind:kind};
}

export function createGameplayDemo(episode,registry,feedback=()=>{}){
 const seedAt=episode.cues.find(c=>c.cid===regina&&c.kind==='effect'&&c.owner==='y').at;
 const seed=stateAt(episode,seedAt);
 const canon=Object.freeze({
  regina:episode.cues.find(c=>c.cid===regina&&c.kind==='effect'&&c.at===seedAt),
  ghost:episode.cues.find(c=>c.cid===ghost&&c.kind==='handtrap'),
  destroy:episode.ogreAt,
  lucina:episode.events.find(e=>e.cards.includes(lucina)).at,
  draws:episode.events.find(e=>e.cards.includes(lucina)).draws
 });
 const materialIds=Object.fromEntries(episode.sequences.filter(s=>s.materials.length).map(s=>[s.id,s.materials]));
 const summonable=[...pilotIds,regina];
 let now=demoEpoch,serial=0,hand=[],units=[],graveyard=[],banished=[],extra=[],rows=[],links=[],queue=[],tracks=[];
 let selected=null,inspect=null,pending=null,mode='sandbox',step=0,phase='Main phase',lp={y:8000,a:8000},deck=35,status='',busyUntil=now;
 const name=cid=>registry.resolve(cid).name;
 const unit=id=>units.find(p=>p.id===id);
 const onField=()=>units.filter(p=>!p.removing);
 const say=(text)=>{status=text;};
 function event(kind,cid,owner,chain){
  rows.push({at:now,kind,cid,owner,chain});
  feedback(kind);
 }
 function schedule(delay,fn){
  queue.push({at:now+delay,fn});
  queue.sort((a,b)=>a.at-b.at);
 }
 function add(cid,owner,at){
  const free=Array.from({length:6},(_,i)=>i).find(i=>!units.some(p=>p.slotIndex===i));
  if(free===undefined)return null;
  const piece={id:++serial,cid,owner,slotIndex:free,summonedAt:at,action:null,removing:false};
  units.push(piece);
  return piece;
 }
 function remove(id,reason='Destroyed'){
  const piece=unit(id);
  if(!piece||piece.removing)return;
  if(reason==='Destroyed'){
   piece.removing=true;
   piece.action={clip:'destroyed',at:now};
   event('DestroyImpact',piece.cid,piece.owner);
   schedule(hologramMarker('destroyed','RemoveEntity'),()=>finishRemoval(piece,reason));
  }else finishRemoval(piece,reason);
 }
 function finishRemoval(piece,reason){
  units=units.filter(p=>p!==piece);
  (reason==='Banished'?banished:graveyard).push(piece.cid);
  event(reason,piece.cid,piece.owner);
 }
 function reset(next=mode,t=now){
  mode=next;now=t;serial=0;selected=null;inspect=null;pending=null;step=0;
  const sandbox=mode==='sandbox';
  hand=sandbox?[...pilotIds,regina]:[...seed.hand];units=[];graveyard=[];banished=[];extra=[];
  tracks=[];links=[];rows=[];queue=[];busyUntil=now;
  phase='Main phase';lp={y:8000,a:8000};deck=sandbox?35:seed.deck;
  if(sandbox)add(regina,'a',now-10);
  else for(const card of seed.field)add(card.cid,card.owner,now-10);
  say(sandbox?'Select a card to begin.':'Select Regina on the field and declare her effect.');
  event(sandbox?'Sandbox reset':'Episode 01 · Regina and Ghost Ogre');
 }
 function playTrack(cid,owner,kind,arrival,voice){
  const track=demoTrack({id:'demo-'+(++serial),at:now,cid,owner,kind,arrival,voice});
  inspect=null;tracks=[track];
  busyUntil=Math.max(busyUntil,track.cutEnd);
  return track;
 }
 function inputCard(cid){
  if(!hand.includes(cid)&&!units.some(p=>p.cid===cid)&&!rows.some(p=>p.cid===cid))return;
  selected=cid;inspect=cid;
  say(name(cid));
 }
 function stage(action){
  if(now<busyUntil||pending)return false;
  if(action.type==='summon'&&(!hand.includes(action.cid)||!summonable.includes(action.cid)||mode!=='sandbox'))return false;
  if(action.type==='effect'&&(!unit(action.actor)||unit(action.actor).removing||
   mode==='canonical'&&(step!==0||unit(action.actor).cid!==regina)))return false;
  if(['attack','destroy','material'].includes(action.type)&&mode!=='sandbox')return false;
  if(action.type==='attack'&&(!unit(action.actor)||unit(action.actor).removing))return false;
  if(action.type==='destroy'&&!unit(action.target))return false;
  if(action.type==='response'&&(!links.length||links.some(l=>l.owner==='a')))return false;
  if(action.type==='resolve'&&(!links.length||mode==='canonical'&&step!==2))return false;
  pending={materials:[],...action};inspect=null;
  say('Confirm the action or cancel.');
  return true;
 }
 function preview(title){
  if(mode!=='sandbox'||now<busyUntil)return;
  const sample={standard:[baronne,'y','summon','Baronne de Fleur. Take the field.'],
   quick:[ghost,'a','chain','Ghost Ogre. I have a response.'],
   boss:[trishula,'y','synchro','Synchro declaration. Trishula.'],
   negation:[baronne,'y','negation','Baronne, stop that effect.'],
   reaction:[regina,'a','reaction','You stopped my play?'],
   defeat:[ghost,'a','defeat','How did it come to this?']}[title];
  if(!sample)return;
  playTrack(sample[0],sample[1],sample[2],null,sample[3]);
  event('Presentation test',sample[0],sample[1]);
 }
 function confirm(){
  const action=pending;
  if(!action||now<busyUntil)return false;
  const actor=unit(action.actor),target=unit(action.target);
  const need=action.synchro?materialIds[action.cid]??[]:[];
  const selectedMaterials=action.materials.map(unit);
  if(action.type==='summon'&&(units.length>=6&&!need.length||
   need.length!==selectedMaterials.length||!need.every(cid=>selectedMaterials.some(p=>p?.cid===cid&&p.owner==='y'&&!p.removing))))return false;
  if(action.type==='attack'&&(!actor||!target||actor.owner===target.owner||target.removing))return false;
  if(action.type==='effect'&&mode==='sandbox'&&[baronne,trishula].includes(actor?.cid)&&(!target||target.owner===actor.owner||target.removing))return false;
  if(action.type==='effect'&&mode==='sandbox'&&actor?.cid===speeder&&units.length>=6)return false;
  pending=null;
  if(action.type==='summon'){
   for(const material of selectedMaterials)remove(material.id,'Used as Synchro Material');
   hand=hand.filter(cid=>cid!==action.cid);
   event('Card activated',action.cid,'y');
   const arrive=now+2.72;
   const track=playTrack(action.cid,'y',action.synchro?'synchro':'summon',arrive,
    action.synchro?'Synchro Summon. '+name(action.cid)+'.':name(action.cid)+'. Take the field.');
   const piece=add(action.cid,'y',track.manifestAt);
   if(action.synchro)extra.push(action.cid);
   busyUntil=arrive+hologramClips.hero.duration;
   schedule(arrive-now,()=>{event(action.synchro?'Synchro Summon':'Summon complete',action.cid,'y');say(name(action.cid)+' has joined the field.');});
   schedule(busyUntil-now,()=>event('Hero pose complete',action.cid,'y'));
   selected=piece?.cid??null;
   say(name(action.cid)+' is materializing.');
  }else if(action.type==='effect'){
   if(mode==='canonical'){
    links.push({cid:regina,owner:'y'});step=1;
    playTrack(regina,'y','effect',null,episode.lines.find(l=>l.speaker==='YUKIRA'&&l.at<canon.regina.at&&l.end>canon.regina.at)?.text);
    event('Regina activates · call Lucina',regina,'y',1);
    actor.action={clip:'effect',at:now+.32};
    say('Declare Agoni’s Ghost Ogre response.');
   }else{
    phase='Main phase';
    playTrack(actor.cid,actor.owner,'effect',null,name(actor.cid)+'. Activate your effect.');
    actor.action={clip:'effect',at:now+.25,target:target?.id};
    links.push({cid:actor.cid,owner:actor.owner,actor:actor.id,target:target?.id});
    event('Effect activated',actor.cid,actor.owner,links.length);
    say('Resolve the chain to apply the effect.');
   }
  }else if(action.type==='response'){
   links.push({cid:ghost,owner:'a'});if(mode==='canonical')step=2;
   const line=episode.lines.find(l=>l.speaker==='AGONI'&&l.at<canon.ghost.at&&l.end>canon.ghost.at);
   playTrack(ghost,'a','chain',null,mode==='canonical'?line?.text:'Ghost Ogre. I have a response.');
   event('Ghost Ogre response',ghost,'a',links.length);
   say('Resolve the chain from the last link.');
  }else if(action.type==='resolve'){
   const resolved=links.splice(0).reverse();phase='Resolving chain';
   busyUntil=now+3.6;
   const response=resolved.find(link=>link.cid===ghost);
   if(response){
    playTrack(ghost,'a','chain',null,mode==='canonical'?'Ghost Ogre destroys Regina.':undefined);
    const victim=mode==='canonical'?onField().find(p=>p.cid===regina&&p.owner==='y'):unit(resolved.at(-1).actor);
    const w=add(ghost,'a',now-12);
    if(w){w.action={clip:'attack',at:now+.39,target:victim?.id};schedule(1.95,()=>units=units.filter(p=>p!==w));}
    schedule(.39+hologramMarker('attack','AttackImpact'),()=>{
     if(victim)remove(victim.id);
     graveyard.push(ghost);event('Ghost Ogre resolves',ghost,'a',resolved.length);
    });
   }
   if(mode==='canonical'){
    schedule(1.70,()=>{phase='Main phase';step=3;event('Regina link resolves',regina,'y',1);
     const arrive=now+2.72,track=playTrack(lucina,'y','summon',arrive);
     add(lucina,'y',track.manifestAt);
     schedule(arrive-now,()=>{event('Special Summon from Deck',lucina,'y');step=4;});
     for(let i=0;i<canon.draws;i++)schedule(arrive-now+.24*(i+1),()=>{deck--;event('Draw',undefined,'a');});
     say('Ghost Ogre destroys Regina. Regina’s earlier link still resolves.');
    });
   }else schedule(response?1.65:hologramMarker('effect','EffectRelease'),()=>{
    for(const link of resolved){
     const source=unit(link.actor);
     if(link.cid===speeder){add(7687,'y',now);event('Sandbox effect · tuner summoned',7687,'y');}
     else if(link.cid===baronne&&link.target)remove(link.target);
     else if(link.cid===trishula&&link.target)remove(link.target,'Banished');
     else if(source)event('Sandbox effect resolved',source.cid,source.owner);
    }
    phase='Main phase';event('Chain resolved');say('Chain resolved. Select a field monster for another action.');
   });
  }else if(action.type==='attack'){
   phase='Battle phase';
   actor.action={clip:'attack',at:now,target:target.id};
   busyUntil=now+hologramClips.attack.duration;
   event('Attack declared',actor.cid,actor.owner);
   say(name(actor.cid)+' attacks '+name(target.cid)+'.');
   schedule(hologramMarker('attack','AttackImpact'),()=>{
    const difference=Number(registry.resolve(actor.cid).stats.atk)-Number(registry.resolve(target.cid).stats.atk);
    if(difference>=0){lp[target.owner]=Math.max(0,lp[target.owner]-difference);remove(target.id);}
    if(difference<=0){lp[actor.owner]=Math.max(0,lp[actor.owner]+difference);remove(actor.id);}
    event('Attack impact',actor.cid,actor.owner);
    say(difference===0?'Both monsters are destroyed.':difference>0?name(target.cid)+' is destroyed.':name(actor.cid)+' is destroyed.');
    if(!lp[target.owner]||!lp[actor.owner])event('Sandbox duel outcome',actor.cid,lp.a?'a':'y');
   });
  }else if(action.type==='destroy'){
   remove(target.id);
   busyUntil=now+hologramClips.destroyed.duration;
  }
  return true;
 }
 function toggleMaterial(id){
  if(!pending?.synchro||!unit(id))return;
  const index=pending.materials.indexOf(id);
  if(index>=0)pending.materials.splice(index,1);
  else pending.materials.push(id);
 }
 function prepareMaterials(cid){
  const ids=materialIds[cid];
  if(mode!=='sandbox'||now<busyUntil||!ids||units.length+ids.length>6)return false;
  for(const material of ids){add(material,'y',now-12);event('Sandbox material placed',material,'y');}
  return true;
 }
 function advance(time){
  while(queue.length&&queue[0].at<=time){
   const item=queue.shift();now=item.at;item.fn();
  }
  now=time;
 }
 function snapshot(){
  const field=onField().filter(p=>now>=p.summonedAt+hologramClips.summon.duration);
  const drawing=units.filter(p=>now>=p.summonedAt).map(p=>({...p,motion:hologramStateAt(p,now)}));
  const track=tracks.findLast(t=>t.select<=now&&now<t.end);
  const dialogue=track?.voice&&now>=track.at&&now<track.cutEnd?{speaker:names[track.owner],text:track.voice,at:track.at,end:track.cutEnd}:null;
  return {mode,step,phase,lp:{...lp},status,busy:now<busyUntil,selected,inspect,pending,
   links:links.slice(),units:units.slice(),drawing,dialogue,choreography:{tracks,traps:[],arrivals:[]},
   zones:{hand:hand.slice(),field:field.map(p=>p.cid),graveyard:graveyard.slice(),banished:banished.slice(),
    extra:extra.slice(),publicRows:rows.slice(),deck,chain:links.map(l=>l.cid),failed:false,result:false},
   materialIds,summonable};
 }
 reset();
 return {reset,advance,snapshot,stage,confirm,inputCard,toggleMaterial,prepareMaterials,preview,
  addFixture(cid,owner){
   if(mode!=='sandbox'||now<busyUntil||!summonable.includes(cid)||units.length>=6)return false;
   add(cid,owner,now);event('Sandbox field fixture',cid,owner);return true;
  },
  setTarget(id){if(pending&&unit(id))pending={...pending,target:id};},
  cancel(){pending=null;say('Action cancelled.');},close(){inspect=null;},canon};
}
