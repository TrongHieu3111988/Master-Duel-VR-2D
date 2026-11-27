import {activeDrawEffects} from './handtrap-art.mjs';
import {buildDuelHistory,names,visibleDuelState} from './presentation.mjs';

const $=id=>document.getElementById(id);
const element=(tag,text,cls)=>{
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
};
const clockLabel=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const labels={field:'Field',extra:'Revealed Extra Deck summons',graveyard:'Public Graveyard',banished:'Banished'};
const setText=(id,value)=>{const node=$(id);if(node.textContent!==String(value))node.textContent=value;};

export function createViewerHud(episode,registry,metadata={}){
 const history=buildDuelHistory(episode),back=registry.data.assets.find(asset=>asset.key==='card-back').path;
 const game=$('game'),list=$('history-rows');
 const roomy=matchMedia('(min-width: 1024px) and (min-height: 620px)');
 let model,state,preferences={info:roomy.matches,history:roomy.matches},activeZone=null,selected=null;
 let available=[],historySize=-1,handSignature='',zoneSignature='',infoSignature='',autoFollow=true;
 let canShow=false,showPanels=false;
 function showPanelState(){
  $('card-info').hidden=!(showPanels&&preferences.info);
  $('duel-history').hidden=!(showPanels&&preferences.history);
  $('toggle-info').setAttribute('aria-expanded',String(!$('card-info').hidden));
  $('toggle-history').setAttribute('aria-expanded',String(!$('duel-history').hidden));
  if(autoFollow&&showPanels&&preferences.history)list.scrollTop=list.scrollHeight;
 }
 function choose(cid){
  if(!available.includes(cid))return;
  selected=cid;preferences.info=true;
  renderInfo();showPanelState();
 }
 function thumbnail(cid,highlight,opening,slot){
  const item=element(cid?'button':'span',undefined,'hand-card');
  if(opening)item.classList.add('arrival');
  const image=element('img');
  image.src=cid?registry.resolve(cid).front:back;
  image.alt=cid?registry.resolve(cid).name:'Hidden card';
  if(cid){
   item.type='button';
   item.setAttribute('aria-label',`Inspect ${image.alt}`);
   item.setAttribute('aria-current',String(highlight));
   item.onclick=()=>choose(cid);
  }else item.setAttribute('aria-label',`Hidden card ${slot+1}`);
  item.append(image);return item;
 }
 function renderInfo(){
  const zone=$('info-zone'),content=$('info-content');
  const ids=activeZone?state[activeZone]:[];
  const zkey=JSON.stringify([activeZone,ids]);
  if(zkey!==zoneSignature){
   zoneSignature=zkey;
   zone.hidden=!activeZone;zone.replaceChildren();
   if(activeZone){
    zone.append(element('p',labels[activeZone]+(ids.length?'':' · No cards shown')));
    for(const cid of ids){
     const button=element(cid?'button':'span',cid?registry.resolve(cid).name:'Face-down card');
     if(cid)button.onclick=()=>choose(cid);
     zone.append(button);
    }
   }
  }
  const cid=available.includes(selected)?selected:null;
  if(selected&&!cid){
   selected=null;
   if($('card-inspect').open)$('card-inspect').close();
  }
  const key=String(cid);
  if(key===infoSignature)return;
  infoSignature=key;content.replaceChildren();
  if(!cid){
   content.append(element('p','Choose a visible card from the hand, field, public zones or Duel History.'));
   return;
  }
  const c=registry.resolve(cid),extra=metadata[cid]??{},img=element('img');
  img.src=c.front;img.alt=c.name+' card face';
  const stats=[
   extra.type??c.type,extra.attribute,
   c.stats.level!=null?`Level ${c.stats.level}`:null,
   extra.rank!=null?`Rank ${extra.rank}`:null,
   extra.link!=null?`Link ${extra.link}`:null,
   c.stats.atk!=null?`${c.stats.atk} ATK`:null,c.stats.def!=null?`${c.stats.def} DEF`:null
  ].filter(Boolean).join(' · ');
  const enlarge=element('button',undefined,'card-face-preview');
  enlarge.setAttribute('aria-label',`Enlarge ${c.name} card face`);
  enlarge.onclick=()=>{
   if(!available.includes(cid))return;
   $('inspect-image').src=c.front;$('inspect-image').alt=c.name;
   $('inspect-name').textContent=c.name;$('inspect-state').textContent=stats;
   $('card-inspect').showModal();
  };
  enlarge.append(img);content.append(enlarge,element('h3',c.name),element('p',stats));
  if(extra.effectSummary)content.append(element('p',extra.effectSummary));
  content.append(element('p','Read the recovered card face for the full printed effect.'));
 }
 function renderHistory(){
  if(state.publicRows.length===historySize)return;
  if(state.publicRows.length<historySize){
   while(list.childElementCount>state.publicRows.length)list.lastElementChild.remove();
  }else for(const row of state.publicRows.slice(Math.max(0,historySize))){
   const entry=element('article',undefined,'history-entry'),text=element('div',row.kind);
   entry.append(element('time',clockLabel(row.at)),text);
   if(row.cid){
    const button=element('button',registry.resolve(row.cid).name);
    button.onclick=()=>{activeZone=null;choose(row.cid);};
    text.append(button);
   }
   list.append(entry);
  }
  historySize=state.publicRows.length;
  if(autoFollow)list.scrollTop=list.scrollHeight;
 }
 function raceHud(){
  const {race,stage,choiceConfirmed}=model.hudState;
  const position=stage==='checkpoint'||stage==='selection'?model.perspective==='y'?1:2:
   race.lead>=0?model.perspective==='a'?1:2:model.perspective==='y'?1:2;
  setText('race-speed',Math.round(model.route.speed*3.6));
  setText('race-status',race.status);
  $('race-progress').value=100*race.progress;
  setText('race-position',`${position} / 2`);
  setText('race-distance',Math.round(race.distanceToCheckpoint)+' m');
  $('checkpoint-display').hidden=!['checkpoint','selection'].includes(stage);
  if(stage==='selection'||stage==='checkpoint'){
   setText('checkpoint-status',stage==='checkpoint'?'CHECKPOINT WINNER':'SELECT TURN ORDER');
   $('turn-choices').hidden=stage!=='selection';
   $('go-first').classList.toggle('confirmed',choiceConfirmed);
  }
 }
 function playerPlate(id,owner){
  const plate=$(id);
  if(plate.dataset.owner===owner)return;
  plate.dataset.owner=owner;
  plate.querySelector('.hud-avatar').className='hud-avatar '+(owner==='y'?'yukira':'agoni');
  plate.querySelector('small').textContent=names[owner];
 }
 function duelHud(){
  const {phase,stage}=model.hudState;
  playerPlate('left-pilot',model.perspective);
  playerPlate('right-pilot',model.perspective==='y'?'a':'y');
  setText('phase-label',state.result?'VICTORY · DECK OUT':state.failed?'MANDATORY DRAW FAILED':phase||'OPENING HAND');
  const chain=$('chain-label');
  chain.hidden=!state.chain.length;
  chain.textContent=state.chain.length?`CHAIN · ${state.chain.length}`:'';
  setText('deck-count',`Agoni Deck · ${state.deck}`);
  setText('duel-speed',`${Math.round(model.route.speed*3.6)} km/h`);
  setText('duel-position',model.perspective==='y'?'LEAD · 1 / 2':'CHASE · 2 / 2');
  $('opening-deck').hidden=stage!=='pilot';
  $('duel-bottom').dataset.opening=String(stage==='pilot');
  const effectNames=activeDrawEffects(episode,model).map(effect=>effect.label).join(' · ');
  setText('draw-effects',effectNames);
  for(const [key,label] of Object.entries({field:'Field',extra:'Extra Deck',graveyard:'GY',banished:'Banished'})){
   const button=$('zone-'+key);
   button.textContent=label+(key==='extra'?'':` ${state[key].length}`);
  }
  const handKey=JSON.stringify([state.hand,state.selectedCue?.cid,model.perspective,stage]);
  if(handKey!==handSignature){
   const hand=$('hand-cards');
   const priorFocus=hand.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
   const opening=stage==='pilot';
   const sameOpening=opening&&hand.dataset.opening===model.perspective;
   if(!sameOpening||hand.childElementCount>state.hand.length)hand.replaceChildren();
   state.hand.slice(hand.childElementCount).forEach(cid=>{
    const card=thumbnail(cid,state.selectedCue?.cid===cid,opening,hand.childElementCount);
    hand.append(card);
    if(opening){
     const deck=$('opening-deck').getBoundingClientRect(),settled=card.getBoundingClientRect();
     card.style.setProperty('--deal-x',`${deck.x+deck.width*.5-settled.x-settled.width*.5}px`);
    }
   });
   if(priorFocus)[...hand.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===priorFocus)?.focus({preventScroll:true});
   hand.dataset.opening=opening?model.perspective:'';
   handSignature=handKey;
  }
 }
 function update(next,{active,cameraCinema,hud}){
  model=next;
  const {stage}=next.hudState;
  const duel=stage==='duel'||stage==='pilot';
  const race=['race','checkpoint','selection'].includes(stage);
  canShow=active&&hud&&!cameraCinema&&!next.ending;
  showPanels=canShow&&duel&&!next.trimHud;
  $('game-hud').hidden=!(canShow&&(duel||race));
  $('duel-panel-controls').hidden=!showPanels;
  game.dataset.hudTrim=String(next.trimHud);
  game.dataset.hudHero=String(!!next.sequence||(next.state.failed&&!next.cold&&next.t<episode.resultAt+4));
  $('race-hud').hidden=!race;
  $('duel-top').hidden=!duel||!!next.sequence;
  $('duel-bottom').hidden=!duel;
  if(race&&canShow)raceHud();
  else $('checkpoint-display').hidden=true;
  if(duel&&active){
   state=visibleDuelState(episode,next,history);
   available=[...state.hand,...state.field,...state.extra,...state.graveyard,...state.banished,...state.publicRows.map(row=>row.cid)].filter(Boolean);
   if(canShow)duelHud();
   if(!selected&&!activeZone&&preferences.info&&showPanels){
    selected=state.publicRows.findLast(row=>row.cid)?.cid??null;
   }
   renderHistory();renderInfo();
  }else{
   if(selected&&$('card-inspect').open)$('card-inspect').close();
   available=[];selected=null;activeZone=null;
   list.replaceChildren();historySize=-1;
  }
  showPanelState();
 }
 function toggle(key,value=!preferences[key]){
  preferences[key]=value;
  showPanelState();
 }
 $('toggle-info').onclick=()=>toggle('info');
 $('toggle-history').onclick=()=>toggle('history');
 $('close-info').onclick=()=>toggle('info',false);
 $('close-history').onclick=()=>toggle('history',false);
 $('history-live').onclick=()=>{autoFollow=true;list.scrollTop=list.scrollHeight;};
 for(const event of ['wheel','touchstart','pointerdown','keydown']){
  list.addEventListener(event,()=>{autoFollow=false;},{passive:true});
 }
 for(const button of document.querySelectorAll('[data-zone]')){
  button.onclick=()=>{
   if(!canShow)return;
   activeZone=button.dataset.zone;preferences.info=true;
   renderInfo();showPanelState();
  };
 }
 return {update};
}
