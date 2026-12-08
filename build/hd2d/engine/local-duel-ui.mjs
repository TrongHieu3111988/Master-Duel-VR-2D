import {cards,createLocalDuel,decks,monsterZones,other,phases,replayLocalDuel,spellZones} from './local-duel.mjs';
import {createLocalPresentation,handoverDuration} from './local-duel-presentation.mjs';
import {button,choice,field} from './v11-ui.mjs';

const rider={y:'Yukira',a:'Agoni'};
const node=(type,text,cls)=>{
 const el=document.createElement(type);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
const selectOption=(select,label,value='')=>select.append(new Option(label,value));

export function mountLocalDuel({stage,registry,camera,refresh,time,feedback,unlock,testing,toggleHistory}){
 const viewport=stage.parentElement;
 const cockpit=node('section',null,'local-cockpit');
 cockpit.setAttribute('aria-label','D-Wheel field and hand');
 const board=node('div',null,'local-zones');
 const bins=node('div',null,'local-piles');
 const hand=node('div',null,'local-hand');
 hand.setAttribute('aria-label','Private hand');
 cockpit.append(board,bins,hand);
 stage.after(cockpit);

 const sidebar=node('aside',null,'v11-controls local-controls');
 const heading=node('h1','Standard Duel');
 const sub=node('p','Local two-player · Curated card pool','v11-note');
 const publicStatus=node('p',null,'v11-status');
 publicStatus.setAttribute('role','status');
 const setup=node('div',null,'local-setup');
 const yDeck=choice(Object.entries(decks).map(([id,d])=>[id,d.name]),()=>{},'Yukira deck');
 const aDeck=choice(Object.entries(decks).map(([id,d])=>[id,d.name]),()=>{},'Agoni deck');
 aDeck.value='interceptor';
 setup.append(field('Yukira',yDeck),field('Agoni',aDeck),button('Start Duel',start));
 const cameraPick=choice([['a','Camera A'],['b','Camera B']],value=>{camera(value);refresh();},'Gameplay camera');
 cameraPick.value=stage.dataset.view;
 const tools=node('div',null,'v11-actions local-tools');
 const full=button('Fullscreen',async ()=>{
  if(document.fullscreenElement===viewport){await document.exitFullscreen();return;}
  if(viewport.classList.contains('local-immersive')){viewport.classList.remove('local-immersive');return;}
  try{await viewport.requestFullscreen({navigationUI:'hide'});}
  catch{viewport.classList.add('local-immersive');}
 });
 const brevity=button('Shorter transitions',()=>{
  reduced=!reduced;brevity.setAttribute('aria-pressed',String(reduced));
 });
 brevity.setAttribute('aria-pressed','false');
 tools.append(full,cameraPick,brevity,button('Duel History',toggleHistory));
 const choices=node('section',null,'local-decisions');
 choices.setAttribute('aria-label','Legal actions');
 const chain=node('ol',null,'v11-chain');
 chain.setAttribute('aria-label','Chain');
 const inspect=node('section',null,'local-inspect');
 inspect.setAttribute('aria-label','Card Information');
 const session=node('details',null,'local-session');
 const importInput=node('input');
 importInput.type='file';importInput.accept='.json,application/json';
 importInput.setAttribute('aria-label','Load local duel replay');
 importInput.onchange=loadReplay;
 const save=button('Save local replay',downloadReplay);
 const restart=button('Return to duel setup',()=>{game=null;isReplay=false;replayInput=null;resetSelection();render(true);refresh(true);});
 const surrender=button('Surrender',()=>{
  if(!game||!seat||isReplay)return;
  if(!confirm(rider[seat]+' surrenders this duel?'))return;
  if(game.surrender(seat,game.prompt().version))updated();
 });
 session.append(node('summary','Duel session'),node('p','Replay files contain both opening hands and the shuffle state. Keep them private.','v11-note'),save,
  field('Load local replay',importInput),surrender,restart);
 const history=node('div',null,'v11-inspection');
 history.append(document.getElementById('duel-history'));
 sidebar.append(heading,sub,setup,publicStatus,tools,choices,chain,inspect,history,session);
 cockpit.after(sidebar);
 const transition=node('div',null,'local-handover');
 transition.setAttribute('aria-hidden','true');
 transition.hidden=true;
 const turnLabel=node('span'),turnRider=node('strong');
 transition.append(turnLabel,turnRider);
 stage.append(transition);

 let game,seat=null,selected=null,inspected=null,staged=null,viewSignature='',handSignature='',lastTransition=-1,promptPlayer=null;
 let presentation=createLocalPresentation(feedback),reduced=false,replayInput=null,isReplay=false,step=0,error='',pileName=null;
 function resetSelection(){seat=null;selected=null;inspected=null;staged=null;pileName=null;lastTransition=-1;viewSignature='';}
 function start(){
  unlock();
  game=createLocalDuel({deckY:yDeck.value,deckA:aDeck.value,...testing});
  promptPlayer=game.prompt().player;
  resetSelection();
  isReplay=false;replayInput=null;step=0;error='';
  presentation=createLocalPresentation(feedback);
  presentation.consume(game,time());
  camera(game.prompt().player==='y'?'a':'b');cameraPick.value=stage.dataset.view;
  render(true);refresh(true);
 }
 function updated(){
  presentation.consume(game,time());
  staged=null;selected=null;inspected=null;pileName=null;
  const p=game.prompt();
  promptPlayer=p.player;
  if(seat!==p.player)seat=null;
  render(true);refresh();
 }
 function submit(action){
  const prompt=game.prompt();
  if(!seat||!game.submit(seat,action.id,prompt.version))return;
  updated();
 }
 function downloadReplay(){
  if(!game||isReplay)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(game.recording(),null,2)],{type:'application/json'}));
  const link=node('a');link.href=url;link.download='mdvr-local-duel.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function loadReplay(){
  const file=importInput.files[0];
  importInput.value='';
  if(!file)return;
  try{
   if(file.size>1_000_000)throw new Error('Replay file is too large');
   const input=JSON.parse(await file.text());
   if(!Array.isArray(input.decisions)||input.decisions.length>5000)throw new Error('Invalid decision list');
   replayLocalDuel(input);
   game=createLocalDuel({...input.settings,testing:true});
   promptPlayer=game.prompt().player;
   replayInput=input;isReplay=true;step=0;error='';
   resetSelection();
   presentation=createLocalPresentation(feedback);
   presentation.consume(game,time());
   camera(game.prompt().player==='y'?'a':'b');cameraPick.value=stage.dataset.view;
   render(true);refresh(true);
  }catch(e){error='Replay could not be opened. '+e.message;render(true);}
 }
 function nextReplay(){
  const action=replayInput?.decisions[step];
  if(!action)return;
  const ok=action.surrender?game.surrender(action.surrender,action.version):game.submit(action.player,action.choiceId,action.version);
  if(ok){step++;updated();}
 }

 function pick(card){
  if(!card?.key||(!seat&&!card.face&&card.place!=='graveyard'))return;
  selected=card.id;inspected=card;staged=null;pileName=null;
  render(true);
 }
 function view(){
  if(!game)return null;
  return game.view(seat??promptPlayer);
 }
 function targetLabel(id,v){
  if(id===null)return 'Direct attack';
  const card=[...v.hand,...v.extra,...Object.values(v.players).flatMap(p=>[...p.field,...p.graveyard])].find(c=>c.id===id);
  return card?.key?cards[card.key].name:card?.zone?'Face-down '+card.zone:'Card';
 }
 function applyFilter(name,value){
  staged[name]=value;
  render(true);
 }
 function narrowed(){
  return staged.list.filter(a=>(staged.zone==null||a.zone===staged.zone)&&
   (staged.target===undefined||a.target===staged.target)&&
   (staged.targetLink==null||a.targetLink===staged.targetLink)&&
   (staged.materials==null||a.materials?.join(',')===staged.materials));
 }
 function beginAction(list){
  if(list.length===1&&!list[0].zone&&list[0].target===undefined&&!list[0].materials?.length){submit(list[0]);return;}
  staged={list,zone:null,target:undefined,targetLink:null,materials:null};
  render(true);
 }
 function renderStaged(v){
  const {list}=staged;
  const selector=(label,options,value,change)=>{
   const select=node('select');
   select.setAttribute('aria-label',label);
   selectOption(select,label);
   for(const [val,name] of options)selectOption(select,name,val);
   select.value=value??'';
   select.onchange=()=>change(select.value);
   return select;
  };
  const all=(key)=>[...new Set(list.map(a=>a[key]).filter(v=>v!==undefined))];
  const groups=[...new Map(list.filter(a=>a.materials?.length).map(a=>[a.materials.join(','),a.materials])).values()];
  if(groups.length)choices.append(selector('Materials',groups.map(ids=>[ids.join(','),ids.map(id=>targetLabel(id,v)).join(' + ')]),
   staged.materials,value=>applyFilter('materials',value||null)));
  const targets=all('target');
  if(targets.length)choices.append(selector('Target',targets.map(id=>[String(id),targetLabel(id,v)]),
   staged.target===undefined?'':String(staged.target),value=>applyFilter('target',value===''?undefined:value==='null'?null:Number(value))));
  const links=all('targetLink');
  if(links.length)choices.append(selector('Chain Link',links.map(i=>[i,'Chain Link '+i]),staged.targetLink,value=>applyFilter('targetLink',Number(value)||null)));
  const legal=narrowed();
  if(all('zone').length)choices.append(selector('Field zone',[...new Set(legal.map(a=>a.zone))].filter(Boolean).map(z=>[z,z]),staged.zone,
   value=>applyFilter('zone',value||null)));
  const confirmAction=button('Confirm',()=>{if(legal.length===1)submit(legal[0]);});
  confirmAction.classList.add('v11-primary');
  confirmAction.disabled=legal.length!==1||groups.length&&staged.materials==null||
   targets.length&&staged.target===undefined||all('zone').length&&staged.zone==null;
  choices.append(confirmAction,button('Cancel',()=>{staged=null;render(true);}));
 }
 function renderChoices(v,handover){
  choices.replaceChildren();
  if(!v)return;
  if(isReplay){
   if(step<replayInput.decisions.length)choices.append(button('Next recorded decision',nextReplay));
   else choices.append(node('p','End of recording'));
   return;
  }
  if(v.result)return;
  if(handover&&!reduced){
   choices.append(button('Skip turn animation',()=>{lastTransition=handover.turn;transition.hidden=true;
    camera(handover.player==='y'?'a':'b');cameraPick.value=stage.dataset.view;render(true);}));
   return;
  }
  if(!seat){
   const take=button('Take control · '+rider[v.prompt.player],()=>{seat=v.prompt.player;resetInspection();render(true);});
   take.classList.add('v11-primary');choices.append(take);return;
  }
  if(staged){renderStaged(v);return;}
  const args=v.prompt.choices;
  const selectedActions=args.filter(a=>a.source===selected&&selected!=null);
  const group=new Map();
  for(const a of [...selectedActions,...args.filter(a=>a.source==null)]){
   const k=a.type+':'+a.label;
   if(!group.has(k))group.set(k,[]);
   group.get(k).push(a);
  }
  for(const list of group.values())choices.append(button(list[0].label,()=>beginAction(list)));
  if(v.prompt.kind==='response'){
   const responders=[...new Set(args.filter(x=>x.source!=null).map(x=>x.source))];
   if(responders.length){
    choices.append(node('p','Eligible responses','v11-note'));
    for(const id of responders)choices.append(button(targetLabel(id,v),()=>{
     const card=[...v.hand,...v.players[seat].field].find(c=>c.id===id);pick(card);
    }));
   }
  }else if(v.prompt.kind==='mandatory')choices.append(node('p','Select a card to discard before ending the turn.','v11-note'));
  else if(!selectedActions.length&&args.some(a=>a.source!=null)&&v.prompt.kind==='open')
   choices.append(node('p','Select a card to see its legal actions.','v11-note'));
 }
 function resetInspection(){selected=null;inspected=null;staged=null;pileName=null;}
 function renderHand(v){
  const allowed=game&&!isReplay&&!!seat&&!v.result;
  const ids=allowed?v.hand.map(c=>c.id):[];
  const next=String(seat)+':'+ids.join(',');
  if(next!==handSignature){
   handSignature=next;hand.replaceChildren();
   if(allowed)for(const c of v.hand){
    const card=cards[c.key],b=button(card.name,()=>pick(c));
    b.dataset.id=c.id;b.dataset.cardType=card.type;
    b.replaceChildren();
    if(card.asset&&registry.resolve(card.asset).front){
     const im=node('img');im.src=registry.resolve(card.asset).front;im.alt=card.name;im.loading='lazy';b.append(im);
    }else{
     b.append(node('span',card.type==='monster'?(card.tuner?'TUNER':'MONSTER'):card.type.toUpperCase(),'local-card-kind'));
     b.append(node('strong',card.name));
     if(card.atk!=null)b.append(node('span',card.atk+' ATK','local-card-stat'));
    }
    b.setAttribute('aria-label',card.name);hand.append(b);
   }
  }
  for(const b of hand.children)b.setAttribute('aria-pressed',String(Number(b.dataset.id)===selected));
  hand.hidden=!allowed;
 }
 function renderBoard(v){
  board.replaceChildren();bins.replaceChildren();
  const player=seat??v?.turnPlayer??'y';
  const fields=v?.players[player].field??[];
  const opposing=v?.players[other(player)].field??[];
  const valid=staged&&new Set(narrowed().map(a=>a.zone));
  for(const zone of ['E1','E2',...monsterZones.filter(z=>z[0]==='M'),...spellZones]){
   const c=fields.find(x=>x.zone===zone),occupied=c||zone.startsWith('E')&&opposing.some(x=>x.zone===zone);
   const visible=c&&(c.face||seat===player)&&c.key;
   const name=visible?cards[c.key].name:occupied?'Face-down / occupied':'Empty';
   const target=c&&staged?.list.some(a=>a.target===c.id);
   const b=button('',()=>{
    if(valid?.has(zone)){applyFilter('zone',zone);return;}
    if(target){applyFilter('target',c.id);return;}
    if(visible)pick(c);
   });
   b.dataset.zone=zone;
   b.dataset.occupied=String(!!occupied);
   if(valid?.has(zone)||target)b.dataset.legal='true';
   b.setAttribute('aria-pressed',String(staged?.zone===zone||!!c&&selected===c.id));
   b.setAttribute('aria-label',zone+' · '+name);
   b.append(node('span',zone),node('strong',c&&!c.face&&!visible?'Set card':name));
   if(c?.position&&visible)b.append(node('small',c.position==='attack'?'ATK':'DEF'));
   b.disabled=!valid?.has(zone)&&!visible&&!target;
   board.append(b);
  }
  if(!v)return;
  const own=v.players[player];
  for(const [name,count,contents] of [['Deck',own.deck,null],['Extra',own.extraCount,seat===player&&!isReplay?v.extra:null],
   ['Graveyard',own.graveyard.length,own.graveyard],['Banished',own.banished.length,own.banished]]){
   const b=button(name+' '+count,()=>{pileName=pileName===name?null:name;inspected=null;render(true);});
   b.disabled=contents==null;
   b.setAttribute('aria-pressed',String(pileName===name));
   bins.append(b);
  }
  if(pileName&&!inspected){
   const pile={Extra:seat?v.extra:[],Graveyard:own.graveyard,Banished:own.banished}[pileName]??[];
   inspect.replaceChildren(node('h2',pileName));
   for(const c of pile)inspect.append(button(cards[c.key].name,()=>pick(c)));
   if(!pile.length)inspect.append(node('p','Empty','v11-note'));
   inspect.hidden=false;
  }
 }
 function render(force=false){
  const h=game&&presentation.handover();
  const handover=h&&h.turn!==lastTransition?h:null;
  const sig=[seat,!!handover,stage.dataset.view,step].join(':');
  if(!force&&sig===viewSignature)return;
  viewSignature=sig;
  const v=view();
  setup.hidden=!!game;session.hidden=!game&&!error;
  save.disabled=!game||isReplay;surrender.disabled=!game||!seat||isReplay||!!v?.result;
  sub.textContent=isReplay?'Recorded decisions · Read-only':testing?'Local two-player · Seeded practice':'Local two-player · Curated card pool';
  publicStatus.textContent=error||(!v?'Choose decks and start a duel.':v.result?
   (v.result.winner?rider[v.result.winner]+' wins':'Draw')+' · '+v.result.reason.replaceAll('-',' '):
   'Turn '+v.turn+' · '+rider[v.turnPlayer]+' · '+phases[v.phase]+
   (v.prompt.kind==='response'?' · '+rider[v.prompt.player]+' can respond':''));
  chain.replaceChildren(...(v?.chain??[]).map(l=>node('li','Chain '+l.number+' · '+rider[l.player]+' · '+cards[l.key].name)));
  chain.hidden=!chain.childElementCount;
  inspect.hidden=!inspected;
  if(inspected){
   const card=cards[inspected.key];
   inspect.replaceChildren(node('h2',card.name),node('p',card.text??(card.tuner?'Normal Tuner':'Normal Monster'),'v11-note'),
    ...(card.atk==null?[]:[node('p','Lv '+card.level+' · '+card.atk+' ATK / '+card.def+' DEF','local-card-stats')]),
    button('Close Card Information',()=>{inspected=null;render(true);}));
  }
  renderChoices(v,handover);
  renderHand(v);
  renderBoard(v);
 }
 function update(t){
  presentation.advance(t);
  if(game){
   const current=presentation.handover();
   const show=current&&current.turn!==lastTransition;
   if(show){
    const x=Math.min(1,(t-current.at)/handoverDuration(current));
    const handoffAt=reduced?.08:.43;
    const wanted=current.player==='y'?'a':'b';
    if(x>=handoffAt&&cameraPick.value!==wanted){camera(wanted);cameraPick.value=wanted;}
    transition.hidden=!!reduced;
    transition.style.setProperty('--fade',String(Math.min(1,x*5,(1-x)*4)));
    turnLabel.textContent=(current.variant==='critical'?'CRITICAL TURN':'TURN')+' '+String(current.turn).padStart(2,'0');
    turnRider.textContent=rider[current.player];
   }else transition.hidden=true;
   render();
  }
 }
 document.addEventListener('keydown',event=>{if(event.key==='Escape')viewport.classList.remove('local-immersive');});
 render(true);
 return {advance:update,snapshot:()=>game?presentation.snapshot(game,seat??promptPlayer):null};
}
