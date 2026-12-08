import {layeredFace} from './engine/layered-face.mjs';
import {drawStandingReview,standingAssets} from './engine/standing-idle.mjs';
import {mountAnimationStudio} from './engine/animation-studio.mjs';
import {createEpisodeReplay} from './engine/episode-replay.mjs';
import {buildTravelClock,roadProjection,roadDirection} from './engine/road-flow.mjs';
import {AssetRegistry} from './engine/registry.mjs';
import {Renderer} from './engine/render.mjs';
import {Timeline,routeAt,clamp} from './engine/timeline.mjs';
import {replayClock} from './engine/replay-clock.mjs';
import {replayTelemetry} from './engine/replay-telemetry.mjs';
import {directedSample,buildDuelHistory,visibleDuelState,names} from './engine/presentation.mjs';
import {benchmarks,benchmarkLimit,createChoreography,presentationAt,artworkRect} from './engine/duel-choreography.mjs';
import {applyComposition,createComposition,overlap,center,rect,fitCard} from './engine/duel-composition.mjs';
import {assignReveal,createFormation,projectedPiece} from './engine/duel-formation.mjs';
import {emergenceGeometry,ghostArc,impactPositions} from './engine/duel-vfx.mjs';
import {goldenRiderGeometry,goldenFieldHeight} from './engine/golden-art.mjs';
import {projectRoad,projectRider,roadView,riderFormation} from './engine/race-space.mjs';
import {highwayFrame} from './engine/highway-route.mjs';
import {createCardInspection} from './engine/card-inspection.mjs';
import {leftHandPose,armGuards} from './engine/left-hand.mjs';
import {agoniReactionTrack,cutInActing} from './engine/cinematic-cut-in.mjs';
import {createBattlefield,fixtureTrack,measureBattlefield,pickHologram,refineBattlefield} from './engine/battlefield.mjs';
import {fieldCueAt} from './engine/combo-cues.mjs';
import {W,H} from './engine/canvas-art.mjs';
import {mix,smooth} from './engine/timeline.mjs';
import {handtrapTrajectory} from './engine/handtrap-art.mjs';
import {anatomy,idleSample} from './engine/layered-rider.mjs';
import {pilotDialogue} from './engine/acting-pilot.mjs';
import {faceAsset} from './engine/layered-face.mjs';
import {bodyPerformance,createEmotionClock} from './engine/rider-performance.mjs';
import {performanceDiagnostics} from './engine/performance-diagnostics.mjs';
import {wristAssets} from './engine/wrist-cels.mjs';
import {mouthAsset} from './engine/mouth-cels.mjs';
import {ridingCelAssets,ridingPerformanceCel} from './engine/riding-cels.mjs';
import {firstLaunchInsert,gridAssets,startingGridCel} from './engine/starting-grid-cels.mjs';
import {createGameplayDemo,demoEpoch} from './engine/gameplay-demo.mjs';
import {demoControls,demoSound} from './engine/v11-ui.mjs';
import {mountHologramStudio} from './engine/hologram-studio.mjs';
import {pilotIds,hologramStateAt} from './engine/hologram-clips.mjs';
import {drawDirectionalRiderReview} from './engine/rider-review.mjs';
import {mountLocalDuel} from './engine/local-duel-ui.mjs';
import {registerLocalCards} from './engine/local-duel-presentation.mjs';
import {phases} from './engine/local-duel.mjs';
import {assetStatus,loadStartupImage,readStartupJSON as read,withinDeadline} from './engine/startup-assets.mjs';

const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('picture'),params=new URLSearchParams(location.search);
const fullEpisode=params.get('episode')==='1'&&!params.has('bench');
const demoMode=params.get('demo')==='1',hologramMode=params.get('lab')==='holograms';
const standardMode=params.get('duel')==='1';
const interactive=demoMode||hologramMode||standardMode;
const v103=(fullEpisode||interactive)&&params.get('motion')!=='v102';
const v104=v103&&params.get('art')!=='v103';
const v105=v104&&params.get('art')!=='v104';
const requestedPilot=params.get('pilot'),layeredPilot=fullEpisode||interactive||requestedPilot==='layered';
const actingPilot=(requestedPilot==='acting'||layeredPilot)&&params.get('bench')!=='battlefield';
const studioMode=fullEpisode&&params.get('studio')==='1';
const workshop=params.get('bench')==='battlefield';
const layeredIdleStudy=layeredPilot&&params.get('bench')==='idle-loop';
const windowRange=layeredIdleStudy?{start:104,end:126}:benchmarks[params.get('bench')]??benchmarks.duel;
const seek=$('seek'),log=$('log'),info=$('card-body');
const text=(node,value)=>{
 const result=String(value);
 if(node.textContent!==result)node.textContent=result;
};
function element(tag,content,cls){
 const node=document.createElement(tag);
 if(content!==undefined)node.textContent=content;
 if(cls)node.className=cls;
 return node;
}
const cdn='assets/v92/';
const clockLabel=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const portrait=owner=>`${cdn}portrait-${owner}.webp`;
const rules={
 22159:'Your center Main Monster Zone monster is protected from destruction by card effects. Once per turn, send a monster from your hand or field to the GY to Special Summon an “Elfnote” monster of a different original Attribute from your Deck in Defense Position. For the rest of the turn, Synchro Monsters are the only monsters you can Special Summon from the Extra Deck.',
 11708:'Once per turn, when a monster on the field uses an effect, or an already face-up Spell or Trap uses an effect, send Ghost Ogre from your hand or field to the GY as a Quick Effect. Destroy the card that used its effect while it is on the field.',
 22523:'As a Quick Effect, you may send another Elfnote card from your hand or face-up field to the GY to Special Summon Regina from your hand. Summoning Regina to the center Main Monster Zone lets you Special Summon a different Elfnote monster from your Deck. If used as Synchro Material and sent to the GY, Regina can return to your hand. Each effect is usable once per turn.',
 16386:'Once per turn, Baronne can target and destroy a card on the field. Once while face-up, Baronne can respond to an activation by negating it and destroying the card. During the Standby Phase, Baronne can return to the Extra Deck to Special Summon a Level 9 or lower monster targeted in your GY.'
};
const ruleSources=new Set([22159,11708,22523,16386,8732,21903,21904,22310,11384]);
const chainByShot={'V4-022':1,'V4-024':2,'V4-026':3,'V4-030':1,'V4-031':2,'V4-033':1,'V4-034':2};

export async function boot(){
 const startupMessage=$('startup-message');
 if(fullEpisode){
  document.title='Master Duel VR · Episode 01 Replay';
  text($('start'),'Play Episode');text($('menu-replay'),'Replay Episode');
  stage.dataset.episode='true';
  if(!studioMode){
   const a=element('a','V11 pilot motion in Replay');a.href='?episode=1&animation=v11';$('menu').append(a);
  }
 }
 text(startupMessage,'Loading game data…');
 const metadata={};
 const optional=(path,fallback)=>read(path).catch(error=>{
  console.warn(error.message);
  return fallback;
 });
 const [episode,data,{poses},motionAssets,cityLayers,scaleRegistry,transitions,workshopManifest]=await Promise.all([
  read('data/episode01.json'),read('data/registry.json'),optional(cdn+'sprites.json',{poses:{}}),
  optional('assets/v93/riding-poses.json',{poses:{}}),optional('assets/v93/city-depth.json',{}),
  optional('data/v94-hologram-scales.json',{cards:{}}),optional('assets/v94/transitions.json',{}),
  workshop?read(params.get('art')!=='v103'?'data/v104-battlefield.json':'data/v95-battlefield.json'):null
 ]);
 if(workshop)for(const entry of workshopManifest.cards){
  const card=data.cards.find(c=>c.id===entry.cid);
  card.workshopProfile=entry.motion;
  card.cinematicScale={...scaleRegistry.cards[entry.cid],fieldHeight:entry.height,worldHeight:entry.height};
 }
 const range=interactive?{start:demoEpoch,end:episode.duration}:fullEpisode?{start:0,end:episode.duration}:windowRange;
 const limit=fullEpisode?episode.duration:benchmarkLimit;
 const replay=fullEpisode?createEpisodeReplay(episode):null;
 const keys=['city-a','city-b','a-y','a-a','b-y','b-a'];
 data.assets.push(...[...keys,...Object.keys(poses)].map(key=>({key,path:cdn+key+'.webp'})));
 const roadAssets=['road-bed-a','road-bed-b',...Object.values(cityLayers).flat().map(layer=>layer.key)];
 const extraPoses=Object.keys(motionAssets.poses);
 data.assets.push(...[...roadAssets,...extraPoses].map(key=>({key,path:'assets/v93/'+key+'.webp'})));
 for(const card of data.cards){
  if(scaleRegistry.cards[card.id]){
   card.cinematicScale??=scaleRegistry.cards[card.id];
   card.alphaBounds=card.cinematicScale.alphaBounds??card.alphaBounds;
  }
 }
 const transitionKeys=Object.keys(transitions).map(key=>key+'-transitions');
 data.assets.push(...transitionKeys.map(key=>({key,path:'assets/v94/'+key+'.webp'})));
 if(layeredPilot)data.assets.push(faceAsset);
 if(studioMode)data.assets.push(...standingAssets);
 if(v104)data.assets.push(...wristAssets,mouthAsset,...gridAssets);
 if(v105)data.assets.push(...ridingCelAssets);
 if(standardMode)registerLocalCards(data);
 const registry=new AssetRegistry(data);
 const telemetry=replayTelemetry();
 const loadingStarted=performance.now();
 telemetry.event('asset-load-start');
 const essential=['a-y','a-a','b-y','b-a','card-back','road-bed-a','road-bed-b'];
 const status=assetStatus(registry,essential);
 let onArtwork=()=>{
  const check=registry.check();
  text(startupMessage,'Loading gameplay artwork · '+(check.loaded+check.failures.length)+' / '+essential.length);
 };
 registry.configure(loadStartupImage,read,()=>{
  onArtwork();
  status();
 },matchMedia('(pointer: coarse)').matches?3:4);
 text(startupMessage,'Loading gameplay artwork · 0 / '+essential.length);
 await registry.request(essential);
 telemetry.event('asset-load-complete',{durationMs:performance.now()-loadingStarted,failures:registry.check().failures.length});
 const problems=registry.failed;
 const missing=essential.filter(key=>!registry.images.has(key));
 if(missing.length)throw new Error('Required artwork failed · '+missing.map(key=>key+' ('+(problems.get(key)?.error??'not in asset registry')+')').join(', '));
 for(const [key,rect] of Object.entries({...poses,...motionAssets.poses}))registry.metadata.set(key,{rect});
 for(const [key,meta] of Object.entries(transitions))registry.metadata.set(key+'-transitions',meta);
 const clock=new Timeline(episode);
 const emotionClock=createEmotionClock(episode);
 const renderer=new Renderer(canvas.getContext('2d'),registry,episode);
 renderer.poseTextureLimit=v103&&params.get('texture-cache')!=='single'?6:1;
 let highway,highwayRequested=false;
 stage.dataset.hybrid='false';
 text($('render-status'),'Canvas · compatibility renderer');
 const quality=$('render-quality');
 quality.value=params.get('quality')==='low'||!params.has('quality')&&innerWidth<1350?'low':'high';
 quality.disabled=true;
 let diagnostics;
 const startHighway=()=>{
  if(highwayRequested||params.get('renderer')==='canvas')return;
  highwayRequested=true;
  withinDeadline(async ()=>{
   const [{createHybridHighway},atlas]=await Promise.all([
    import('./engine/hybrid-highway.mjs'),loadStartupImage('assets/v94/facades.webp','facades')
   ]);
   return createHybridHighway($('highway'),params.get('capture')==='1'?Math.min(1280,Math.round(stage.clientWidth)):undefined,atlas);
  },20000,'WebGL preparation').then(result=>{
   highway=result;
   telemetry.event('highway-prepared',{durationMs:highway.preparationMs});
   quality.disabled=false;
   text($('render-status'),'WebGL2 · hybrid highway');
   configureDiagnostics();
   dirty=true;
   if(!active){
    const initial=stageData(start,settings.camera);
    if(initial.hybrid)highway.render(initial,quality.value);
    renderer.draw(initial);
   }
  }).catch(error=>{
   telemetry.event('highway-fallback',{reason:error.message});
   text($('render-status'),'Canvas · WebGL2 unavailable ('+error.message+')');
  });
 };
 function configureDiagnostics(){
  if(params.get('perf')!=='1')return;
  diagnostics?.dispose();
  diagnostics=performanceDiagnostics(stage,canvas,$('highway'),highway,()=>quality.value,()=>({
   frame:window.MDVRGolden?.renderedFrame(),audio:window.MDVRGolden?.audioSnapshot(),
   continuity:telemetry.snapshot(),assetFailures:registry.check().failures,contextLost:!highway
  }));
 }
 $('highway').addEventListener('webglcontextlost',()=>{
  highway=null;stage.dataset.hybrid='false';quality.disabled=true;
  text($('render-status'),'Canvas · WebGL context lost');dirty=true;
 });
 const audio=new Audio(episode.audio.path);
 audio.preload=interactive?'none':'metadata';audio.volume=.65;
 renderer.opts={...renderer.opts,gameHud:true,subtitles:false,hud:true};
 const history=replay?.history??buildDuelHistory(episode);
 const choreography=createChoreography(episode,limit),layouts=createComposition(renderer,standardMode?.5:undefined);
 const formationManager=createFormation(renderer,layouts,interactive?{tracks:[],arrivals:[],traps:[],limit:0}:choreography);
 const battlefield=workshop?createBattlefield(renderer,workshopManifest):null;
 const fixture={tracks:[fixtureTrack],traps:[],arrivals:[]};
 const travelClock=buildTravelClock(episode,limit);
 const statsEvent=choreography.traps.find(event=>event.cue.cid===11708),revealSlots=new Map();
 const guides=params.get('guides')==='1';
 for(const cue of episode.cues){
  const chain=chainByShot[cue.shot];
  if(chain==null)continue;
  const row=history.find(entry=>entry.at===cue.at&&entry.cid===cue.cid);
  if(row)row.chain=chain;
 }
 const {start,end}=range;
 const boundaries=[...new Set([
  episode.audio.start,...episode.shots.map(shot=>shot.start),
  ...episode.events.map(event=>event.at),...episode.cues.map(cue=>cue.at),
  ...episode.states.map(state=>state.at),...episode.draws.map(draw=>draw.arrival)
 ].filter(at=>at>=start&&at<=end))].sort((a,b)=>a-b);
 const transport=replayClock(clock,audio,episode.audio,end,{boundaries});
 const bufferNotice=$('replay-buffering');
 let buffering=false,callbackInterval=null,previousPulse=null;
 for(const type of ['pause','playing','waiting','seeking','seeked'])audio.addEventListener(type,()=>{
  telemetry.event('audio-'+type,{t:clock.time,audio:audio.currentTime});
 });
 function updateTransportStatus(){
  const next=active&&clock.playing&&transport.buffering&&!document.hidden;
  if(next!==buffering){
   buffering=next;bufferNotice.hidden=!next;
   telemetry.event(next?'buffering-start':'buffering-end',{t:clock.time});
  }
 }
 const settings={camera:params.get('camera')==='b'?'b':'a',history:!workshop&&!interactive,hud:true};
 let active=false,muted=false,follow=true,lastT=-1,dirty=true,state,model,selected=null,shown=0,
  handKey='',infoKey='',controlsTimer;
 let studio,hologramStudio,demoUI,standard,interactivePulse=null;
 const sound=demoMode||standardMode?demoSound():null;
 const demo=demoMode?createGameplayDemo(episode,registry,kind=>{if(!muted)sound.play(kind);}):null;
 const exposed=new Set();
 stage.dataset.workshop=String(workshop);
 $('fixture-label').hidden=!workshop;
 if(workshop){
  text($('duel-heading'),'Fixture Roster');text($('turn-bar'),'Yukira · 6 holograms');
  $('fixture-legend').hidden=!guides;
  for(const [i,item] of battlefield.roster.entries()){
   log.append(historyRow({owner:'y',at:start,cid:item.cid,kind:item.provisional?'Provisional cutout':'Field hologram'}));
   $('fixture-legend').append(element('span',(i+1)+' · '+item.short+(item.provisional?' *':'')));
  }
 }
 const inspection=createCardInspection();
 const inspectionTime=$('inspection-time');
 try{inspectionTime.value=localStorage.getItem('mdvr-inspection-seconds')||'5';}catch{}
 inspection.seconds=Number(inspectionTime.value)||5;
 inspectionTime.onchange=()=>{
  inspection.seconds=Number(inspectionTime.value)||5;
  inspection.touch(performance.now());
  try{localStorage.setItem('mdvr-inspection-seconds',inspection.seconds);}catch{}
 };
 const canRead=()=>model&&inspection.update(model.presentation,model.sequence,exposed,performance.now());
 quality.onchange=()=>{dirty=true;};
 const dialog=element('dialog');
 const close=element('button','Close');
 close.onclick=()=>dialog.close();
 dialog.append(close);
 stage.append(dialog);

 seek.min=start;seek.max=end;
 function chooseCard(cid){
  if(standardMode)return;
  if(demo){demo.inputCard(cid);renderAt(clock.time);return;}
  if(exposed.has(cid)&&inspection.select(cid,performance.now()))renderHud();
 }
 canvas.addEventListener('click',event=>{
  if(!active||!model)return;
  const bounds=canvas.getBoundingClientRect();
  const cid=pickHologram(renderer,model,(event.clientX-bounds.x)/bounds.width,(event.clientY-bounds.y)/bounds.height);
  if(cid!=null)chooseCard(cid);
 });
 function showComboIndicator(m){
  const track=m.presentation.track;
  const chain=track?.reference&&chainByShot[track.reference.shot];
  const res=m.presentation.resolving,field=m.fieldCue;
  const activeLink=chain&&m.t>=track.at&&!track.arrival?track:null;
  const badge=$('combo-event');
  badge.hidden=interactive||workshop||!settings.hud||(!activeLink&&!field&&!res);
  if(badge.hidden)return;
  const card=registry.resolve(res?.cue.cid??activeLink?.cid??field.cid);
  const resolvedLink=res&&chainByShot[res.cue.shot];
  text($('combo-title'),resolvedLink?'RESOLVE CHAIN '+resolvedLink:activeLink?('CHAIN '+chain+' · '+names[activeLink.owner]):field?.kind??'EFFECT RESOLVED');
  text($('combo-card'),res?.cue.cid===11708?'Ghost Ogre destroys Elfnote Regina':card.name);
  badge.dataset.owner=res?.cue.owner??activeLink?.owner??field.owner;
 }
 function togglePanel(key){
  if(key==='info'){
   if(selected!=null)inspection.close();
   else $('hand').querySelector('button')?.focus({preventScroll:true});
  }else settings.history=!settings.history;
  renderHud();
 }
 function refreshPanels(){
  const historyVisible=settings.history&&!(model?.sequence&&model.t>=model.sequence.summon-.52&&model.t<model.sequence.end);
  $('duel-history').hidden=!historyVisible;
  for(const [name,visible] of [['history',historyVisible],['info',selected!=null]])
   for(const button of document.querySelectorAll(`[data-panel="${name}"]`))
    button.setAttribute('aria-expanded',String(visible));
 }
 function renderInfo(){
  const id=selected;
  if(infoKey===String(id))return;
  infoKey=String(id);
  if(dialog.open)dialog.close();
  info.replaceChildren();
  if(!id){
   info.append(element('p','Select a visible card from the hand or Duel History.'));
   return;
  }
  const card=registry.resolve(id),details=metadata[id]??{},image=element('img',undefined,'card-art');
  image.src=card.front;image.alt=card.name;
  const title=element('h3',card.name);
  if(settings.camera==='b')info.append(title);
  info.append(image);
  if(settings.camera==='a')info.append(title);
  image.tabIndex=0;
  image.setAttribute('role','button');
  image.setAttribute('aria-label',`Enlarge ${card.name}`);
  image.onclick=()=>{
   if(!exposed.has(id))return;
   dialog.querySelector('img')?.remove();
   inspection.hold('dialog',performance.now());
   const enlarged=element('img');
   enlarged.src=card.front;enlarged.alt=card.name;dialog.append(enlarged);dialog.showModal();
  };
  image.onkeydown=event=>{
   if(['Enter',' '].includes(event.key)){event.preventDefault();image.click();}
  };
  info.append(element('p',details.type??card.type,'card-class'));
  const {level,atk,def}=card.stats;
  if(level!=null)info.append(element('p',`${details.attribute??''} · LV ${level} · ATK ${atk} / DEF ${def}`,'card-stats'));
  info.append(element('p',rules[id]??details.effectSummary??'Open the recovered card face to read the printed effect.','rules'));
  if(ruleSources.has(id)){
   const official=element('a','Official card details','provenance');
   official.href='https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&request_locale=en&cid='+id;
   official.target='_blank';official.rel='noopener';info.append(official);
  }
 }
 function historyRow(row){
  const actionable=!!row.cid;
  const entry=element(actionable?'button':'article',undefined,'history-row');
  entry.dataset.owner=row.owner??'system';entry.dataset.at=row.at;
  if(actionable)entry.dataset.cid=String(row.cid);
  entry.dataset.resolution=String(/resol|destroy/i.test(row.kind));
  const face=element(row.owner?'img':'span',row.owner?undefined:'◈','face');
  if(row.owner){face.src=portrait(row.owner);face.alt='';}
  const description=element('div');
  const what=row.chain?`Chain ${row.chain} · ${row.kind}`:row.kind;
  description.append(element('b',row.owner?names[row.owner]:'Duel Ledger'),element('span',what));
  entry.append(face,description);
  if(actionable){
   const card=registry.resolve(row.cid);
   description.append(element('span',card.name));
   if(card.front){
    const thumb=element('img',undefined,'thumb');thumb.src=card.front;thumb.alt='';entry.append(thumb);
   }
   entry.type='button';entry.onclick=()=>chooseCard(row.cid);
  }
  return entry;
 }
 function renderHud(){
  if(!active)return;
  const frame=model.replay?.zones??visibleDuelState(episode,{...model,perspective:'y'},history);
  state=frame;
  exposed.clear();
  for(const zone of [frame.hand,frame.field,frame.graveyard,frame.banished]){
   for(const cid of zone)if(cid)exposed.add(cid);
  }
  for(const row of frame.publicRows)if(row.cid)exposed.add(row.cid);
  if(workshop)for(const {cid} of battlefield.roster)exposed.add(cid);
  selected=standardMode?null:demo?(model.presentation.cutIn?null:model.demoFrame.inspect):canRead();
  if(!workshop){
  const changed=shown!==frame.publicRows.length;
  while(log.childElementCount>frame.publicRows.length)log.lastElementChild.remove();
  for(const row of frame.publicRows.slice(log.childElementCount))log.append(historyRow(row));
  shown=frame.publicRows.length;
  if(changed){
   log.querySelector('[data-emphasis="true"]')?.removeAttribute('data-emphasis');
   if(log.lastElementChild)log.lastElementChild.dataset.emphasis='true';
   if(follow)log.scrollTop=log.scrollHeight;
  }
  }
  const scripted=model.presentation.track?.owner==='y'?model.presentation.highlight:null;
  const sig=JSON.stringify([frame.hand,selected,scripted]);
  if(sig!==handKey){
   handKey=sig;
   const hand=$('hand'),slots=[...frame.hand];
   const focused=hand.contains(document.activeElement)?document.activeElement.dataset.cid:null;
   while(slots.length<5)slots.push(null);
   hand.replaceChildren(...slots.map(cid=>{
    if(!cid)return element('span',undefined,'spent');
    const card=registry.resolve(cid),button=element('button'),image=element('img');
    image.src=card.front;image.alt=card.name;
    button.type='button';button.dataset.cid=String(cid);
    button.setAttribute('aria-current',String(cid===selected));
    button.dataset.script=String(cid===scripted);
    button.onclick=()=>chooseCard(cid);button.append(image);return button;
   }));
   if(focused)hand.querySelector(`[data-cid="${focused}"]`)?.focus({preventScroll:true});
  }
  text($('kmh'),Math.round(model.route.speed*3.6));
  text($('main-count'),frame.deck);
  const extraSize=episode.deckSizes?.yukiraExtra;
  text($('extra-count'),extraSize==null?'–':extraSize-frame.extra.length);
  $('extra-count').title=extraSize==null?`${frame.extra.length} Extra Deck summons in the verified timeline so far. Starting Extra Deck count is unrecorded.`:'Remaining Extra Deck cards';
  const grave=new Set();
  for(const row of frame.publicRows){
   if(row.owner==='y'&&row.kind==='Sent to Graveyard'&&frame.graveyard.includes(row.cid))grave.add(row.cid);
  }
  text($('grave-count'),grave.size);
  text($('banish-count'),frame.banished.length);
  text($('race-order'),settings.camera==='a'?'1 / 2':'2 / 2');
  const racing=!workshop&&['race','grid','checkpoint','selection'].includes(model.hudState.stage);
  const narrative=model.replay?.narrative;
  const setup=model.hudState.stage==='pilot';
  stage.dataset.setup=String(setup);
  stage.dataset.racing=String(racing);
  text($('pilot-mode'),racing?'STANDBY':settings.camera==='a'?'ON':'ENGAGED');
  text($('turn-number'),workshop?'WORKSHOP':racing?'CHECKPOINT RACE':'TURN 01');
  text($('turn-owner'),workshop?'YUKIRA':racing?'NEO-TOKYO':settings.camera==='a'?'YUKIRA':'YUKIRA (1st)');
  text($('phase'),workshop?'Battlefield study':racing?model.hudState.race.status:setup?(model.hudState.phase||'Auto Pilot'):'Main Phase 1');
  if(demo){
   text($('turn-number'),model.demoFrame.mode==='sandbox'?'SANDBOX':'EPISODE 01');
   text($('phase'),model.demoFrame.phase);
   text($('lp-y'),model.demoFrame.lp.y);text($('lp-a'),model.demoFrame.lp.a);
   demoUI?.update(model.demoFrame);
  }
  if(standardMode){
   const v=model.demoFrame?.view;
   text($('turn-number'),v?'TURN '+String(v.turn).padStart(2,'0'):'LOCAL DUEL');
   text($('turn-owner'),v?names[v.turnPlayer]:'STANDBY');
   text($('phase'),v?phases[v.phase]:'Choose decks');
   text($('lp-y'),v?.players.y.lp??8000);
   text($('lp-a'),v?.players.a.lp??8000);
  }
  showComboIndicator(model);
  if(fullEpisode&&frame.failed&&!narrative){
   text($('phase'),frame.result?'Yukira wins · Deck Out':'Mandatory draw failed');
   stage.dataset.result='true';
  }else stage.dataset.result='false';
  $('hud').hidden=!settings.hud||!!narrative;
  $('hud-toggle').setAttribute('aria-pressed',String(settings.hud));
  renderInfo();
  renderLeftPanel();
  refreshPanels();
 }
 function switchCamera(camera){
  const next=camera==='b'?'b':'a';
  settings.camera=next;$('camera').value=next;
  if(stage.dataset.view!==next){
   telemetry.event('camera',{camera:next,t:clock.time});
   stage.dataset.view=next;infoKey='';dirty=true;
  }
  applyComposition(stage,layouts[next]);
 }
 function syncAudio(seek=false,retry=false){
  if(interactive)return;
  if(seek){telemetry.event('seek',{t:clock.time,camera:settings.camera});dirty=true;}
  transport.sync({playing:active,audible:!workshop&&!studio?.standing&&!muted,seek,retry,hidden:document.hidden});
  updateTransportStatus();
 }
 document.addEventListener('visibilitychange',()=>{
  telemetry.event('visibility',{hidden:document.hidden,t:clock.time});
  syncAudio();
 });
 function showControls(){
  stage.dataset.controls='true';
  clearTimeout(controlsTimer);
  controlsTimer=setTimeout(()=>stage.dataset.controls='false',1900);
 }
 function renderLeftPanel(){
  $('card-info').hidden=selected==null;
  if(model.presentation.cutIn&&dialog.open)dialog.close();
 }
 function registerLeftHand(m){
  const track=m.presentation.track;
  m.hands={};
  if(!track)return;
  const g=goldenRiderGeometry(renderer,m,track.owner,projectRider(m,track.owner));
  const arm=leftHandPose(m,track.owner,g);
  if(arm)m.hands[track.owner]=arm;
  const release=leftHandPose({...m,t:track.sequence?.reveal??track.revealAt},track.owner,g);
  const start=release?.point;
  if(!start)return;
  m.release=start;
  const reveal=m.presentation.reveal;
  if(!reveal)return;
  const age=m.t-track.revealAt;
  const travel=smooth(0,.45,age);
  const destination=center(reveal.face);
  const x=mix(start.x/W,destination.x,travel),y=mix(start.y/H,destination.y,travel)-Math.sin(Math.PI*travel)*.026;
  const cardSize=mix(.12,1,travel);
  const face=rect(x-reveal.face.w*cardSize/2,y-reveal.face.h*cardSize/2,reveal.face.w*cardSize,reveal.face.h*cardSize);
  m.presentation.reveal={...reveal,face,art:artworkRect(track.cid,face),release:start,
   alpha:m.t<track.revealAt+.1?smooth(0,.10,age)*.95:reveal.alpha,transit:travel};
 }
 function stageData(t,view){
  if(interactive)return interactiveData(t,view);
  const sampled=replay?.sample(t,view,renderer.opts)??directedSample(episode,t,{...renderer.opts,perspective:view==='a'?'y':'a'});
  const m={...sampled,golden:view,debug:guides||!!studio?.guides,v10:fullEpisode,v102:fullEpisode,v103,v104,v105};
  if(v103)m.emotion=emotionClock(t);
  const launchInsert=v104&&firstLaunchInsert(episode,t);
  if(m.replay?.narrative||launchInsert){
   if(launchInsert)m.replay={...m.replay,narrative:true};
   delete m.golden;
   m.actingPilot=true;m.layeredPilot=true;
   m.quality=quality.value;m.hud=settings.hud;
   m.presentation=presentationAt({tracks:[],traps:[]},t,null,registry);
   return m;
  }
  m.actingPilot=actingPilot;
  m.layeredPilot=layeredPilot;m.layeredIdleStudy=layeredIdleStudy;
  m.view=roadView(m);m.travel=travelClock(t);m.cityLayers=cityLayers;
  m.hybrid=!!highway;
  if(m.hybrid)m.view=highwayFrame(m.view,m.travel);
  m.quality=quality.value;
  m.scaleStudy=params.get('bench')==='scales';
  m.acceleration??=(routeAt(episode,t+.08).speed-routeAt(episode,t-.08).speed)/.16;
  m.choreography=choreography;m.formationManager=formationManager;
  m.workshop=workshop;
  if(workshop){m.dialogue=null;m.sequence=null;}
  m.composition=layouts[view];m.formation=workshop?battlefield.sample(m):m.scaleStudy?[]:formationManager.sample(m);
  const tracks=workshop?fixture:m.scaleStudy?{tracks:[],traps:[]}:choreography;
  m.presentation=presentationAt(tracks,t,m.composition,registry);
  const track=m.presentation.track;
  if(track&&Number.isFinite(track.revealAt)){
   const key=view+track.id;
   if(!revealSlots.has(key)){
    const time=track.revealAt+.04;
    const pieces=(workshop?battlefield.sample({...m,t:time}):formationManager.sample({...m,t:time}))
     .filter(item=>!track.arrival||item.kind!=='monster'||item.card.id!==track.cid);
    const geometry=goldenRiderGeometry(renderer,m,track.owner,projectRider(m,track.owner));
    const movingArm=[.42,.76,1.1].flatMap(age=>armGuards({[track.owner]:leftHandPose({...m,t:track.at+age},track.owner,geometry)}));
    revealSlots.set(key,assignReveal(m.composition,pieces,movingArm));
   }
   m.revealRect=revealSlots.get(key);
   m.presentation=presentationAt(tracks,t,{...m.composition,reveal:m.revealRect},registry);
  }
  registerLeftHand(m);
  if(v103)m.riderPerformance={y:bodyPerformance(m,'y'),a:bodyPerformance(m,'a')};
  if(v105){
   m.curveLead=routeAt(episode,t+.4).curve-m.route.curve;
   m.ridingCels=Object.fromEntries(['y','a'].map(owner=>[owner,ridingPerformanceCel(m,owner,episode)]));
  }
  m.presentation.cutIn??=agoniReactionTrack(m,episode);

  m.fieldCue=fieldCueAt(m,history);
  if(!workshop&&(m.fieldCue||m.presentation.track?.reference))m.chainLabel={zone:rect(.35,.174,.30,.049)};
  const reflow=m.formation.some(item=>item.animation==='reflow');
  if(reflow&&m.presentation.state==='RIDING_IDLE')m.presentation.state='FORMATION_REFLOW';
  if(fullEpisode&&params.get('animation')==='v11'){
   m.hologramMotion=new Map(pilotIds.flatMap(cid=>{
    const event=episode.events.findLast(e=>e.at<=t&&e.cards.includes(cid));
    if(!event||!m.state.field.some(piece=>piece.cid===cid))return [];
    const cue=episode.cues.findLast(c=>c.cid===cid&&c.kind==='effect'&&c.at<=t&&c.at>=event.at);
    return [[cid,hologramStateAt({summonedAt:event.at,action:cue?{clip:'effect',at:cue.at}:null},t)]];
   }));
  }
  return m;
 }
 let placed=[],rosterKey='';
 function interactiveData(t,view){
  const base=directedSample(episode,demoEpoch,renderer.opts);
  const d=standard?.snapshot()??demo?.snapshot(),lab=hologramStudio?.snapshot;
  const m={...base,t,golden:view,v10:true,v103:true,v104:true,actingPilot:true,layeredPilot:true,dialogue:d?.dialogue??null,
   cue:null,sequence:null,debug:false,travel:travelClock(demoEpoch)+(t-demoEpoch)*33.5,hybrid:!!highway,
   composition:layouts[view],quality:quality.value,cityLayers,demoFrame:d,foregroundScale:standardMode?.5:undefined,
   route:{...base.route,speed:33.5,curve:0},hud:!!d,hudState:{...base.hudState,stage:'duel'}};
  const idleState={hand:[],field:[],graveyard:[],banished:[],extra:[],publicRows:[],deck:35,chain:[],failed:false,result:false};
  const zones=d?.zones??idleState;
  const roster=d?.units??(lab?.field??[]).map((cid,id)=>({id,cid,owner:'y'}));
  m.state={...base.state,...zones,field:roster,trap:null};
  m.replay={zones};
  m.view=roadView(m);
  if(m.hybrid)m.view=highwayFrame(m.view,m.travel);
  const key=JSON.stringify(roster.map(({id,cid,owner})=>[id,cid,owner]));
  if(key!==rosterKey){placed=formationManager.place(roster,placed);rosterKey=key;}
  const projected=placed.map(({piece,slot,id})=>({...projectedPiece(renderer,m,piece,slot),id}));
  const motionFor=item=>{
   if(lab&&item.card.id===lab.cid)return {...lab.motion,at:t+lab.motion.at};
   const live=d?.drawing.find(unit=>unit.id===item.id);
   if(!live)return lab?{clip:'idle',at:demoEpoch}:null;
   const target=projected.find(p=>p.id===live.action?.target);
   return {...live.motion,summonedAt:live.summonedAt,target:target&&{x:target.pos.x,y:target.pos.y-target.height*.45}};
  };
  m.formation=projected.flatMap(piece=>{
   const motion=motionFor(piece);
   return motion?[{...piece,motion}]:[];
  });
  m.hologramMotion=new Map(m.formation.map(x=>[x.card.id,x.motion]));
  m.formationManager={lookup(_m,cid,owner){return projected.find(p=>p.card.id===cid&&p.owner===owner);}};
  m.choreography=d?.choreography??{tracks:[],traps:[]};
  m.revealRect=assignReveal(m.composition,m.formation);
  m.presentation=presentationAt(m.choreography,t,{...m.composition,reveal:m.revealRect},registry);
  registerLeftHand(m);
  m.riderPerformance={y:bodyPerformance(m,'y'),a:bodyPerformance(m,'a')};
  return m;
 }
 function renderAt(t){
  if(!hologramMode||hologramStudio?.fieldView)startHighway();
  const started=performance.now();
  model=stageData(t,settings.camera);
  const afterState=diagnostics?performance.now():0;
  renderer.facePoseStatus=null;
  renderer.standingStatus=null;
  stage.dataset.standing=String(!!studio?.standing);
  stage.dataset.state=model.presentation.state;
  const isolatedHologram=hologramStudio&&!hologramStudio.fieldView;
  const direction=studio?.directional;
  stage.dataset.hybrid=String(!!model.hybrid&&!isolatedHologram&&!direction&&!studio?.standing);
  if(studio)stage.dataset.checker=String(!!(direction||studio.standing)&&studio.inspection.transparent);
  if(hologramMode&&!isolatedHologram)delete stage.dataset.checker;
  if(!direction)delete canvas.dataset.directionalFrame;
  const sequence=model.sequence;
  const insideOverlay=sequence&&t>=sequence.from+.48&&t<=sequence.end-.76;
  if(model.hybrid&&!insideOverlay&&!isolatedHologram&&!direction&&!studio?.standing){
   diagnostics?.startRoad();
   highway.render(model,quality.value);
   diagnostics?.stopRoad();
  }
  const afterRoad=diagnostics?performance.now():0;
  if(isolatedHologram)hologramStudio.draw();
  else if(direction)drawDirectionalRiderReview(renderer,t,direction);
  else if(studio?.standing)renderer.standingStatus=drawStandingReview(renderer,studio.standing,t,{
   ...studio.inspection,guides:studio.guides,reference:studio.reference,silhouette:studio.silhouette
  });
  else renderer.draw(model);
  const afterCanvas=diagnostics?performance.now():0;
  renderHud();
  if(studio?.standing||direction||hologramMode)$('hud').hidden=true;
  const caption=active&&!studio?.standing&&!direction&&settings.hud&&!model.scaleStudy&&(model.actingPilot?pilotDialogue(t,model.dialogue):model.dialogue);
  $('captions').hidden=!caption;
  if(caption){text($('speaker'),caption.speaker);text($('line'),caption.text);}
  seek.value=clock.time;
  seek.setAttribute('aria-valuetext',clockLabel(clock.time));
  text($('time'),clockLabel(clock.time)+' / '+clockLabel(episode.duration));
  lastT=t;dirty=false;
  studio?.update();
  const finish=performance.now();
  const continuity=transport.presented(t,finish);
  const audioStatus=transport.snapshot(t);
  telemetry.complete({t,shot:model.shot.id,scene:model.shot.scene,camera:settings.camera,
   completedAt:finish,callbackInterval,durationMs:finish-started,simulationTime:clock.time,
   audioTime:audioStatus.sourceTime+episode.audio.shift,audioOffset:audioStatus.pictureOffset,
   buffering:transport.buffering},{playing:clock.playing&&!document.hidden,continuity});
  if(diagnostics){
   diagnostics.push({state:afterState-started,road:afterRoad-afterState,canvas:afterCanvas-afterRoad,
    hud:finish-afterCanvas,total:finish-started},highway?.stats(),clock.playing);
  }
 }
 function playbackButton(){
  $('play').setAttribute('aria-label',clock.playing?'Pause':'Resume');
  $('play').title=clock.playing?'Pause':'Resume';
  text($('play'),clock.playing?'Ⅱ':'▶');
 }
 function begin(t=start,play=true){
  inspection.reset();
  active=true;dirty=true;stage.dataset.playing='true';
  $('menu').hidden=true;$('transport').hidden=false;$('hud').hidden=!settings.hud;
  clock.seek(clamp(t,start,end));
  if(play)clock.play();
  else clock.pause();
  syncAudio(true,play);playbackButton();
  renderAt(clock.time);
 }
 let lastFramePulse=performance.now(),recoveryFrames=0;
 function advanceFrame(now){
  if(interactive){
   const delta=interactivePulse===null?0:Math.min(.19,(now-interactivePulse)/1000);
   interactivePulse=now;
   if(!document.hidden){
    if((demo||standard)&&clock.playing){
     clock.time+=delta;demo?.advance(clock.time);standard?.advance(clock.time);dirty=true;
    }
    if(hologramStudio?.tick(delta)){clock.time+=delta;dirty=true;}
    if(dirty)renderAt(clock.time);
   }
   lastFramePulse=now;
   return;
  }
  callbackInterval=previousPulse===null?null:now-previousPulse;
  previousPulse=now;
  if(active){
   const step=transport.tick(now);
   studio?.tick();
   if(dirty||clock.time!==lastT||step.redraw)renderAt(clock.time);
   else if(canRead()!==selected)renderHud();
   if(clock.playing&&clock.time>=end){
    clock.pause();
    playbackButton();
    syncAudio();
   }
   updateTransportStatus();
  }
  lastFramePulse=performance.now();
 }
 function frame(){
  requestAnimationFrame(frame);
  advanceFrame(performance.now());
 }
 // Some browsers withhold animation callbacks on a busy compositor even
 // though audio and timers still run. Sample the same clock on the main
 // thread after a missed deadline. A hidden tab still suspends both tracks.
 setInterval(()=>{
  const now=performance.now();
  if(active&&clock.playing&&!document.hidden&&now-lastFramePulse>=240){
   recoveryFrames++;
   advanceFrame(now);
  }
 },120);
 const showcase=$('showcase');
 const setShowcase=enabled=>{
  stage.dataset.showcase=String(enabled);
  showcase.setAttribute('aria-pressed',String(enabled));
  if(enabled){settings.hud=true;settings.history=false;inspection.reset();$('settings-panel').hidden=true;}
  dirty=true;
 };
 if(fullEpisode&&params.get('showcase')==='1')setShowcase(true);
 showcase.onclick=()=>setShowcase(stage.dataset.showcase!=='true');
 $('speed').onchange=()=>{clock.speed=Number($('speed').value);syncAudio();};
 $('chapter').onchange=()=>{
  inspection.reset();clock.seek(Number($('chapter').value));dirty=true;syncAudio(true);
 };
 if(fullEpisode){
  const chapterNames=['Cold Open','Login and Teleport','Starting Grid','Race and Checkpoint','Welcome Home','Regina and Ghost Ogre','Baronne','Power Patron and Ash','Junk Armor and Stardust','Rhapsodia and Strelitzia','Magnamhut and Ghost Belle','Junk Speeder','Crimson Dragon','Herald','Trishula','Faimena and Baronne','Deck Out','Sunrise'];
  episode.scenes.forEach((scene,index)=>{
   const option=element('option',chapterNames[index]??scene.id);
   option.value=scene.start;$('chapter').append(option);
  });
 }
 $('camera').onchange=()=>switchCamera($('camera').value);
 $('start').onclick=$('menu-replay').onclick=$('replay').onclick=()=>begin();
 $('home').onclick=()=>{
  active=false;$('settings-panel').hidden=true;$('settings').setAttribute('aria-expanded','false');clock.pause();syncAudio();stage.dataset.playing='false';
  $('menu').hidden=false;$('hud').hidden=true;$('transport').hidden=true;$('captions').hidden=true;
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 };
 $('play').onclick=()=>{
  const restart=clock.time>=end;
  if(clock.playing)clock.pause();
  else{if(restart)clock.seek(start);clock.play();}
  telemetry.event(clock.playing?'resume':'pause',{t:clock.time});
  playbackButton();syncAudio(restart,clock.playing);
 };
 seek.oninput=()=>{inspection.reset();clock.seek(Number(seek.value));syncAudio(true);dirty=true;};
 $('hud-toggle').onclick=()=>{settings.hud=!settings.hud;dirty=true;};
 for(const button of document.querySelectorAll('[data-panel]'))button.onclick=()=>togglePanel(button.dataset.panel);
 for(const event of ['wheel','touchstart','pointerdown','keydown'])log.addEventListener(event,()=>follow=false,{passive:true});
 for(const event of ['wheel','scroll','keydown','focusin'])info.addEventListener(event,()=>inspection.touch(performance.now()),{passive:true});
 $('card-info').addEventListener('pointerdown',event=>inspection.hold(event.pointerId,performance.now()));
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>inspection.release(e.pointerId,performance.now()));
 dialog.addEventListener('close',()=>inspection.release('dialog',performance.now()));
 $('settings').onclick=()=>{
  const panel=$('settings-panel');panel.hidden=!panel.hidden;
  $('settings').setAttribute('aria-expanded',String(!panel.hidden));
 };
 $('mute').onclick=()=>{muted=!muted;$('mute').setAttribute('aria-pressed',String(muted));syncAudio(true,!muted);};
 $('fullscreen').onclick=async ()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  try{await stage.requestFullscreen({navigationUI:'hide'});}
  catch{
   const enabled=stage.classList.toggle('immersive');
   $('fullscreen').setAttribute('aria-pressed',String(enabled));
  }
 };
 document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement)));
 stage.addEventListener('pointermove',showControls);
 stage.addEventListener('pointerdown',showControls);
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&stage.dataset.showcase==='true'){setShowcase(false);return;}
  if(event.key==='Escape'&&stage.classList.contains('immersive')){
   stage.classList.remove('immersive');$('fullscreen').setAttribute('aria-pressed','false');
  }
  if(active&&event.code==='Space'&&!dialog.open&&!['BUTTON','SELECT','INPUT','A'].includes(event.target.tagName)){
   event.preventDefault();$('play').click();
  }
 });
 switchCamera(settings.camera);
 refreshPanels();
 onArtwork=()=>{dirty=true;};
 registry.lazy=true;
 configureDiagnostics();
 optional('data/card-metadata.json',{}).then(result=>{Object.assign(metadata,result);infoKey='';dirty=true;});
 $('notice').hidden=true;
 $('startup-shell').hidden=true;
 if(interactive){
  document.title=standardMode?'Master Duel VR · Standard Duel':hologramMode?'Master Duel VR · Hologram Animation Studio':'Master Duel VR · Interactive Gameplay Demo';
  active=true;clock.seek(demoEpoch);clock.play();
  $('menu').hidden=true;$('transport').hidden=true;
  stage.dataset.playing='true';
  const refresh=(reset=false)=>{
   if(reset){shown=0;log.replaceChildren();handKey='';infoKey='';placed=[];rosterKey='';}
   renderAt(clock.time);
  };
  if(standardMode){
   const testing=params.has('test-seed')?{testing:true,seed:Number(params.get('test-seed')),first:'y'}:undefined;
   standard=mountLocalDuel({stage,registry,refresh,camera:switchCamera,unlock:sound.unlock,time:()=>clock.time,testing,
    feedback:kind=>{if(!muted)sound.play(kind);},
    toggleHistory(){settings.history=!settings.history;refreshPanels();}});
  }else if(demo){
   demoUI=demoControls({game:demo,registry,stage,refresh,camera:switchCamera,unlock:sound.unlock,
    ui:params.get('lab')==='ui',play(){clock.playing=!clock.playing;return clock.playing;},
    toggleLog(){settings.history=!settings.history;refreshPanels();}});
   $('card-info').querySelector('[data-panel="info"]').onclick=()=>{demo.close();refresh();};
  }else hologramStudio=mountHologramStudio({stage,renderer,episode,refresh,camera:switchCamera});
  refresh();
 }else if(studioMode){
  document.title='Master Duel VR · Character Animation Studio';
  document.body.dataset.studio='true';
  const waveforms=[];
  studio=mountAnimationStudio({episode,clock,stage,render:renderAt,readFrame:()=>model,handAtlas:owner=>registry.image('v104-'+owner+'-hand'),
   waveforms,
   readPoses:()=>({standing:renderer.standingStatus,face:renderer.facePoseStatus}),
   onSeek:t=>{inspection.reset();clock.seek(t);syncAudio(true);renderAt(clock.time);},
   onTransport:playbackButton});
  begin(104,false);studio.start();
  optional('data/v103-dialogue-waveforms.json',{}).then(({waveforms:rows=[]})=>studio.setWaveforms(rows));
 }else if(params.has('t'))begin(Number(params.get('t'))||start,false);
 else{
  const initial=stageData(start,settings.camera);
  if(initial.hybrid)highway.render(initial,quality.value);
  renderer.draw(initial);
  $('menu').hidden=false;
 }
 window.MDVRGolden={
  demoSnapshot:demo?()=>demo.snapshot():undefined,
  hologramSnapshot:hologramStudio?()=>hologramStudio.snapshot:undefined,
  interactiveField:interactive?()=>model.formation.map(p=>({cid:p.card.id,owner:p.owner,slot:p.slot,bounds:p.bounds,
   clip:p.motion.clip})):undefined,
  range,benchmarks,standingPose:()=>renderer.standingStatus??null,facePose:()=>renderer.facePoseStatus??null,renderStats:()=>highway?.stats()??null,diagnostics:()=>registry.check(),episode,
  gridCels:t=>Object.fromEntries(['y','a'].map(owner=>[owner,v104?startingGridCel(episode,t,owner):null])),
  renderedFrame:()=>telemetry.latest(),
  presentationSnapshot:()=>telemetry.snapshot(),
  performanceSnapshot:params.get('perf')==='1'?()=>diagnostics?.snapshot(highway?.stats()):undefined,
  clearPerformance:params.get('perf')==='1'?()=>diagnostics?.clear():undefined,
  audioSnapshot:()=>({...transport.snapshot(telemetry.latest()?.t),recoveryFrames}),
  renderAt:(t,camera=settings.camera)=>{
   switchCamera(camera);
   if(active&&Math.abs(clock.time-t)>1)inspection.reset();
   if(!active)begin(t,false);
   else{clock.pause();clock.seek(clamp(t,start,end));syncAudio(true);renderAt(clock.time);playbackButton();}
   return {t:clock.time,camera:settings.camera,hand:state.hand,history:state.publicRows.length,deck:state.deck,
    state:model.presentation.state,inspection:selected,shot:model.shot.id,failed:state.failed,result:state.result};
  },
  refine:workshop&&guides?()=>refineBattlefield(renderer,[stageData(108,'a'),stageData(108,'b')]):null,
  visibility:workshop?(t,view,panels)=>measureBattlefield(renderer,stageData(t,view),panels):null,
  projection(t,camera){
   const next=stageData(t,camera),layout=next.composition;
   if(!layout)return {narrative:true,shot:next.shot.id};
   const riders=Object.fromEntries(['y','a'].map(owner=>{
    const p=projectRider(next,owner);
    const {left,top,width,height,front,rear}=goldenRiderGeometry(renderer,next,owner,p);
    return [owner,{depth:p.depth,pixels:p.pixels,x:p.x,y:p.y,left,top,width,height,front,rear}];
   }));
   const {origin,target}=impactPositions(next,statsEvent);
   const delta=next.route.speed*.04;
   const nextView=next.hybrid?highwayFrame(roadView(next),next.travel+delta):null;
   const dir=camera==='a'?-1:1,lane=camera==='a'?-2.4:2.4,nearZ=-5,farZ=dir*45;
   const worldFlow=nextView?{near:projectRoad(next.view,lane,nearZ),
    far:projectRoad(next.view,lane,farZ),
    nearAfter:projectRoad(nextView,lane,nearZ-delta),farAfter:projectRoad(nextView,lane,farZ-delta)}:null;
   const presentation=next.presentation;
   return {
    riders,...(layeredPilot?{layers:Object.fromEntries(['y','a'].map(owner=>{
     const key=camera+'-'+owner;
     return [owner,{...anatomy(key),idle:idleSample(t,key)}];
    }))}:{}),hybrid:next.hybrid?{
     worldFlow,road:next.view.routeShape,
     error:Math.max(...['y','a'].map(owner=>highway.compareProjection(next.view,projectRider(next,owner).world))),
     points:[-75,-25,-9,9,25,75].map(z=>next.view.pointAt(0,z))
    }:null,hull:layout.hull,essential:layout.essential,safeZones:layout.riders,panel:layout.left,formation:riderFormation(next),reflows:formationManager.reflows,
    flow:{distance:next.travel,speed:next.route.speed,direction:roadDirection(camera),
     near:roadProjection(camera,14,0),far:roadProjection(camera,88,0),
     nearAfter:roadProjection(camera,14-roadDirection(camera)*next.route.speed*.04,0),
     farAfter:roadProjection(camera,88-roadDirection(camera)*next.route.speed*.04,0)},
    scaleRegistry,motionAssets:extraPoses,performance:next.riderPerformance,cels:next.ridingCels,emotion:next.emotion,phase:presentation.state,cutIn:presentation.cutIn?.owner??null,
    hand:next.hands,release:next.release,acting:cutInActing(next),armGuards:armGuards(next.hands),
    reveal:presentation.reveal,manifestation:emergenceGeometry(next,presentation)??null,
    revealOverlap:presentation.reveal?Object.values(layout.riders).map(r=>overlap(r,presentation.reveal.face)):[0,0],
    roster:(workshop?battlefield.roster:formationManager.roster(next.t)).map(({card,owner,kind})=>({cid:card.id,owner,kind})),
    field:next.formation.map(item=>({cid:item.card.id,owner:item.owner,kind:item.kind,slot:item.slot,
     bounds:item.bounds,depth:item.depth,height:item.height,animation:item.animation,
     overlap:layout.hull.map(r=>overlap(r,item.bounds))})),
    ogre:[0,.25,.5,.75,1].map(u=>{
     const p=handtrapTrajectory(next,origin,target,u,ghostArc);
     return {depth:p.depth,pixels:p.pixels,x:p.x,y:p.y};
    })
   };
  }
 };
 requestAnimationFrame(frame);
}
