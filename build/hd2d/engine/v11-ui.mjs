const node=(tag,text,cls)=>{
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
export function button(label,action){
 const b=node('button',label);
 b.type='button';b.onclick=action;
 return b;
}
export function choice(options,onchange,label){
 const select=node('select');
 select.setAttribute('aria-label',label);
 for(const [value,title] of options)select.add(new Option(title,value));
 select.onchange=()=>onchange(select.value);
 return select;
}
export function field(label,input){
 const el=node('label',label);
 el.append(input);
 return el;
}
export function mountV11Navigation(tab){
 const header=node('header',null,'v11-navigation');
 const nav=node('nav');
 nav.setAttribute('aria-label','Master Duel VR production');
 for(const [id,title,query] of [
  ['demo','Gameplay Demo','demo=1'],['character','Character Animation Studio','episode=1&studio=1'],
  ['holograms','Hologram Animation Studio','lab=holograms'],['ui','UI & Cut-In Studio','demo=1&lab=ui'],
  ['replay','Replay','episode=1']
 ]){
  const a=node('a',title);a.href='golden.html?'+query;
  if(id===tab)a.setAttribute('aria-current','page');
  nav.append(a);
 }
 header.append(node('a','MASTER DUEL VR','v11-brand'),nav);
 header.firstChild.href='../';
 document.body.prepend(header);
 document.body.dataset.v11=tab;
 return header;
}

export function demoControls({game,registry,stage,refresh,camera,play,toggleLog,unlock,ui}){
 const section=node('aside',null,'v11-controls');
 section.id='demo-controls';
 const title=node('h1',ui?'UI & Cut-In Studio':'Riding Duel');
 const subtitle=node('p','Sandbox can change the field. The Episode 01 scenario follows the verified chain.','v11-note');
 const mode=choice([['sandbox','Sandbox'],['canonical','Episode 01 · Regina / Ghost Ogre']],v=>{
  game.reset(v);refresh(true);
 },'Gameplay mode');
 const view=choice([['a','Camera A'],['b','Camera B']],v=>{camera(v);refresh();},'Gameplay camera');
 view.value=stage.dataset.view;
 const viewport=choice([['auto','Fit to device'],['desktop','Desktop 16:9'],['laptop','Laptop 16:10'],['wide','Landscape 20:9'],['mobile','Mobile 19.5:9'],['tablet','Tablet 4:3']],
  v=>document.body.dataset.viewport=v,'Preview size');
 const top=node('div',null,'v11-options');
 top.append(field('Mode',mode),field('Camera',view),field('Composition',viewport));
 section.append(title,subtitle,top);
 if(ui){
  const states=node('div',null,'v11-actions');
  for(const [kind,label] of [['standard','Standard Cut-In'],['quick','Quick Effect'],['boss','Boss Summon'],
   ['negation','Negation'],['reaction','Reaction'],['defeat','Defeat']]){
   states.append(button(label,()=>{unlock();game.preview(kind);refresh();}));
  }
  section.append(states);
 }
 const info=node('p',null,'v11-status');
 info.setAttribute('role','status');
 const chain=node('ol',null,'v11-chain');
 chain.setAttribute('aria-label','Chain');
 const live=node('div',null,'v11-actions');
 const fieldSet=node('div',null,'v11-field');
 const controls=node('div',null,'v11-actions');
 const playback=button('Pause motion',()=>{const active=play();playback.textContent=active?'Pause motion':'Resume motion';});
 controls.append(playback,button('Duel History',toggleLog),button('Reset demo',()=>{game.reset();refresh(true);}));
 section.append(info,live,chain,fieldSet,controls);
 const panels=node('div',null,'v11-inspection');
 panels.append(document.getElementById('card-info'),document.getElementById('duel-history'));
 section.append(panels);
 stage.after(section);
 let activeUnit=null,key='';
 const action=(label,data)=>button(label,()=>{unlock();if(game.stage(data))refresh();});
 const cardName=id=>registry.resolve(id).name;
 function update(s){
  if(!s.units.some(p=>p.id===activeUnit))activeUnit=null;
  const actor=s.units.find(p=>p.id===activeUnit&&!p.removing);
  const sig=JSON.stringify([s.selected,s.status,s.pending,s.links,s.units.map(p=>[p.id,p.cid,p.removing]),s.busy,activeUnit,s.step,s.mode,s.phase]);
  if(key===sig)return;
  key=sig;mode.value=s.mode;
  info.textContent=s.phase+' · '+s.status;
  const focus=document.activeElement?.dataset.action;
  live.replaceChildren();
  fieldSet.replaceChildren();
  chain.replaceChildren(...s.links.map((l,i)=>node('li',String(i+1)+' · '+cardName(l.cid),l.owner==='a'?'rival':'')));
  chain.hidden=!s.links.length;
  const fieldTitle=node('h2','Battlefield');
  fieldSet.append(fieldTitle);
  if(s.mode==='sandbox'&&s.units.length<6){
   const add=choice([['','Add opponent hologram'],...s.summonable.map(cid=>[String(cid),cardName(cid)])],value=>{
    if(value){game.addFixture(Number(value),'a');refresh();}
   },'Add opponent hologram');
   add.disabled=s.busy;
   fieldSet.append(add);
  }
  for(const p of s.units){
   const b=button((p.owner==='y'?'Yukira · ':'Agoni · ')+cardName(p.cid),()=>{
    activeUnit=p.id;game.inputCard(p.cid);refresh();
   });
   b.dataset.action='unit-'+p.id;
   b.dataset.owner=p.owner;
   b.setAttribute('aria-pressed',String(p.id===activeUnit));
   b.disabled=p.removing;
   fieldSet.append(b);
  }
  if(!s.units.length)fieldSet.append(node('p','Field is clear.','v11-note'));
  if(s.pending){
   const p=s.pending;
   const abilities={summon:p.synchro?'Declare Synchro Summon':'Activate selected card',
    effect:'Activate monster effect',attack:'Declare attack',destroy:'Destroy monster',response:'Add Ghost Ogre as Chain Link',resolve:'Resolve chain'};
   live.append(node('strong',abilities[p.type]??'Confirm action','v11-action-title'));
   if(p.synchro){
    const needed=s.materialIds[p.cid]??[];
    live.append(node('p','Materials: '+needed.map(cardName).join(' + '),'v11-note'));
    for(const piece of s.units.filter(unit=>unit.owner==='y'&&!unit.removing&&needed.includes(unit.cid))){
     const b=button(cardName(piece.cid),()=>{game.toggleMaterial(piece.id);refresh();});
     b.setAttribute('aria-pressed',String(p.materials.includes(piece.id)));
     live.append(b);
    }
   }
   if(p.type==='attack'||p.type==='effect'&&s.mode==='sandbox'&&[16386,8732].includes(actor?.cid)){
    const targets=s.units.filter(p=>!p.removing&&actor&&p.owner!==actor.owner);
    const pick=choice([['','Choose target'],...targets.map(x=>[x.id,cardName(x.cid)])],v=>{if(v)game.setTarget(Number(v));refresh();},'Target');
    pick.value=p.target??'';
    live.append(pick);
   }
   const confirm=button('Confirm',()=>{unlock();game.confirm();refresh();});
   confirm.className='v11-primary';
   confirm.disabled=Boolean(p.synchro&&p.materials.length!==(s.materialIds[p.cid]?.length??0)||
    (p.type==='attack'||p.type==='effect'&&s.mode==='sandbox'&&[16386,8732].includes(actor?.cid))&&!p.target);
   live.append(confirm,button('Cancel',()=>{game.cancel();refresh();}));
  }else{
   const controls=[];
   if(s.mode==='sandbox'){
    if(s.selected&&s.zones.hand.includes(s.selected)&&s.summonable.includes(s.selected)){
     controls.push(action('Activate card / Summon',{type:'summon',cid:s.selected}));
     if(s.materialIds[s.selected]){
      controls.push(button('Place test materials',()=>{game.prepareMaterials(s.selected);refresh();}),
       action('Declare Synchro',{type:'summon',cid:s.selected,synchro:true}));
     }
    }
    if(actor)controls.push(action('Activate monster effect',{type:'effect',actor:actor.id}),
     action('Select attack target',{type:'attack',actor:actor.id}),
     action('Destroy selected',{type:'destroy',target:actor.id}));
   }else if(s.step===0&&actor?.cid===22523)controls.push(action('Activate Regina’s effect',{type:'effect',actor:actor.id}));
   if(s.links.length){
    if(!s.links.some(l=>l.owner==='a'))controls.push(action('Opponent response / Add Link',{type:'response'}));
    if(s.mode==='sandbox'||s.step===2)controls.push(action('Resolve Chain',{type:'resolve'}));
   }
   if(!controls.length&&s.mode==='sandbox')live.append(node('p','Select a card in the hand or choose a field monster.','v11-note'));
   for(const b of controls){b.disabled=s.busy;live.append(b);}
   if(controls[0])controls[0].className='v11-primary';
  }
  if(focus)section.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
 }
 return {update};
}

export function demoSound(){
 let context;
 function unlock(){
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
  if(!Audio)return;
  context??=new Audio();
  if(context.state!=='running')context.resume().catch(()=>{});
 }
 function play(kind){
  if(context?.state!=='running')return;
  const tones={'Summon complete':[280,580],'Synchro Summon':[190,640],
   'DestroyImpact':[130,46],'Attack impact':[170,52],'Card activated':[380,590],
   'Effect activated':[290,470],'Ghost Ogre response':[480,240],'Chain resolved':[350,570]};
  const shape=tones[kind];
  if(!shape)return;
  const start=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
  osc.type=shape[0]>shape[1]?'triangle':'sine';
  osc.frequency.setValueAtTime(shape[0],start);osc.frequency.exponentialRampToValueAtTime(shape[1],start+.14);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.10,start+.016);
  gain.gain.exponentialRampToValueAtTime(.0001,start+.18);
  osc.connect(gain).connect(context.destination);osc.start(start);osc.stop(start+.19);
 }
 return {unlock,play};
}
