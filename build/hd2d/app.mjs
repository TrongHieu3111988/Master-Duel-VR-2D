import {AssetRegistry} from './engine/registry.mjs';
import {Timeline,sample,stateAt,clamp} from './engine/timeline.mjs';
import {Renderer} from './engine/render.mjs';
const $=id=>document.getElementById(id),read=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p+' '+r.status);return r.json();};
const [episode,data]=await Promise.all([read('data/episode01.json'),read('data/registry.json')]);
const registry=new AssetRegistry(data),clock=new Timeline(episode),canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false});
async function loadImage(path,key){
 const image=new Image();
 image.src=path;
 await image.decode();
 if(key?.startsWith('front:')&&image.height>720&&typeof createImageBitmap==='function'){
  try{
   return await createImageBitmap(image,{resizeWidth:Math.round(image.width*720/image.height),resizeHeight:720,resizeQuality:'high'});
  }catch{
   return image;
  }
 }
 return image;
}
try{await registry.load(loadImage,read);}catch(error){$('load-status').textContent=String(error);throw error;}
const renderer=new Renderer(ctx,registry,episode);let overrides={};
const textureMiB=Math.round([...registry.images.values()].reduce((sum,im)=>sum+im.width*im.height*4,0)/1048576);
try{overrides=JSON.parse(localStorage.getItem('mdvr-v8-profiles')||'{}');}catch{}
function applyOverrides(){for(const [id,v] of Object.entries(overrides)){const c=registry.cards.get(Number(id));if(c)registry.cards.set(Number(id),Object.freeze({...c,...v}));}}
applyOverrides();const audio=new Audio(episode.audio.path);audio.preload='metadata';audio.volume=.65;let muted=false,title=true,studio=false,studioTab='cards',interactionIndex=0,hold=null,wasPlaying=false;
const interactions=[{at:45.8,end:51.4,label:'Confirm your session',action:'Accept'},{at:73.5,end:77,label:'Confirm Riding Duel',action:'Ready'},{at:96,end:99,label:'Launch D-Wheel',action:'Start Race'},...episode.cues.filter(c=>!['private','resolve','set','material','add'].includes(c.kind)).map(c=>({at:c.at-.5,end:c.at+3.6,label:registry.resolve(c.cid).name,action:c.kind==='handtrap'?'Confirm Response':'Confirm '+c.kind,cid:c.cid}))].sort((a,b)=>a.at-b.at);
function syncAudio(force=false){
 const active=clock.playing&&!muted&&!title&&!studio&&clock.time>=episode.audio.start;
 if(!active){audio.pause();return;}
 const target=Math.max(0,clock.time-episode.audio.shift);if(force||Math.abs(audio.currentTime-target)>.25)audio.currentTime=target;
 audio.playbackRate=clock.speed;audio.play().catch(()=>{});
}
function enter(mode){title=false;clock.mode=mode;clock.seek(0);clock.play();interactionIndex=0;hold=null;$('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;syncAudio(true);}
$('story').onclick=()=>enter('story');$('interactive').onclick=()=>enter('interactive');
$('home').onclick=()=>{clock.pause();title=true;syncAudio();$('title').hidden=false;$('toolbar').hidden=true;$('transport').hidden=true;$('interactive-action').hidden=true;};
$('play').onclick=()=>{clock.playing?clock.pause():clock.play();syncAudio(true);};$('replay').onclick=()=>{hold=null;interactionIndex=0;clock.replay();syncAudio(true);};
$('seek').max=episode.duration;$('seek').oninput=()=>{clock.seek(Number($('seek').value));hold=null;interactionIndex=interactions.findIndex(x=>x.at>clock.time);if(interactionIndex<0)interactionIndex=interactions.length;syncAudio(true);};
const jump=t=>{clock.seek(t);hold=null;syncAudio(true);};
$('previous').onclick=()=>{const s=episode.scenes.filter(s=>s.start<clock.time-1).at(-1);jump(s?.start||0);};$('next').onclick=()=>jump(episode.scenes.find(s=>s.start>clock.time+.2)?.start||episode.duration);
$('speed').onchange=()=>{clock.speed=Number($('speed').value);syncAudio(true);};
function quality(){const q=$('quality').value;const width=q==='low'?1280:q==='ultra'?2560:1920;canvas.width=width;canvas.height=width*9/16;renderer.opts.quality=q;}
if(matchMedia('(pointer: coarse)').matches)$('quality').value='low';quality();$('quality').onchange=quality;
$('camera').onchange=()=>{renderer.opts.camera=$('camera').value;};$('hud').onchange=()=>renderer.opts.hud=$('hud').checked;$('subtitles').onchange=()=>renderer.opts.subtitles=$('subtitles').checked;
$('volume').oninput=()=>{audio.volume=Number($('volume').value);};$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'Audio Off':'Audio On';syncAudio(true);};
$('settings-button').onclick=()=>{$('settings').hidden=!$('settings').hidden;};$('settings').querySelector('.close').onclick=()=>$('settings').hidden=true;
$('fullscreen').onclick=async()=>{const game=$('game');if(document.fullscreenElement){await document.exitFullscreen();return;}game.classList.add('cinema');if(game.requestFullscreen)try{await game.requestFullscreen({navigationUI:'hide'});}catch{}else if(canvas.webkitEnterFullscreen)canvas.webkitEnterFullscreen();};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)$('game').classList.remove('cinema');});
canvas.onclick=()=>{if($('game').classList.contains('cinema')){$('game').classList.remove('cinema');return;}if(title||studio)return;const hand=stateAt(episode,clock.time).hand;inspect(hand[0]||16386);};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('game').classList.remove('cinema');if(e.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();$('play').click();}});
function inspect(cid){const c=registry.resolve(cid);$('inspect-image').src=c.front;$('inspect-name').textContent=c.name;$('inspect-state').textContent='Level '+(c.stats.level??'—')+' · ATK '+(c.stats.atk??'—')+' / DEF '+(c.stats.def??'—');$('card-inspect').showModal();}
$('close-inspect').onclick=()=>$('card-inspect').close();
$('confirm').onclick=()=>{if(!hold)return;jump(hold.at+.02);hold=null;interactionIndex++;$('interactive-action').hidden=true;clock.play();syncAudio(true);};
function workshop(tab='cards'){wasPlaying=clock.playing;clock.pause();syncAudio();studio=true;studioTab=tab;$('workshop').hidden=false;drawStudio();}
$('workshops').onclick=()=>workshop();$('open-assets').onclick=()=>workshop();$('close-workshop').onclick=()=>{studio=false;$('workshop').hidden=true;if(wasPlaying)clock.play();syncAudio(true);};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{studioTab=b.dataset.tab;drawStudio();};
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
function previewAt(t){studio=false;$('workshop').hidden=true;title=false;$('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;jump(t);clock.play();syncAudio(true);}
function drawStudio(){const out=$('workshop-content');out.replaceChildren();
 if(['cards','monsters'].includes(studioTab)){
  const note=el('p',studioTab==='cards'?'Recovered artwork is shown beside the actual runtime hologram. Missing cutouts are explicitly marked.':'Scale uses Yukira standing height = 1 H. Changes are saved and applied to the episode renderer.','note');out.append(note);const grid=el('div',undefined,'gallery');out.append(grid);
  for(const card of registry.cards.values()){
   const box=el('article',undefined,'asset-card'),imgs=el('div',undefined,'asset-images');const front=el('img');front.src=card.front;front.alt=card.name+' card front';imgs.append(front);const holo=el('img');holo.src=card.hologram||card.front;holo.alt=card.hologram?'Runtime hologram':'Card artwork provisional';imgs.append(holo);box.append(imgs,el('h3',card.name),el('div','Cutout: '+card.approval,'status'),el('div',card.frontApproval||'Front: official-print verification pending','status'),el('p','CID '+card.id+' · '+card.source));
   if(studioTab==='monsters'&&card.type==='Monster'){const label=el('label','Field height '+card.scaleH.toFixed(2)+' H');const input=el('input');input.type='range';input.min='.2';input.max='7';input.step='.05';input.value=card.scaleH;input.oninput=()=>{overrides[card.id]={...overrides[card.id],scaleH:Number(input.value)};localStorage.setItem('mdvr-v8-profiles',JSON.stringify(overrides));applyOverrides();lastKey='';label.firstChild.textContent='Field height '+Number(input.value).toFixed(2)+' H';};label.append(input);box.append(label);}
   const b=el('button','Inspect Card');b.onclick=()=>inspect(card.id);const sequence=episode.sequences.find(s=>s.id===card.id),event=[...episode.events,...episode.normalEvents].find(e=>e.cards.includes(card.id)),cue=episode.cues.find(c=>c.cid===card.id&&c.kind!=='private');box.append(b);if(sequence||event||cue){const preview=el('button',event||sequence?'Preview Summon':'Preview Activation');preview.onclick=()=>previewAt(sequence?.from??(event?event.at-3:cue.at));box.append(preview);}grid.append(box);
  }
 }else if(studioTab==='characters'){
  out.append(el('p','New rider–bike and Accept key poses are provisional. Complete direction sets, intermediate cels and facial animation remain in production.','note'));
  for(const name of ['yukira-riding','agoni-riding','yukira-accept']){out.append(el('h3',name.replaceAll('-',' ').toUpperCase()));const im=el('img',undefined,'atlas');im.src=registry.data.assets.find(a=>a.key===name).path;im.alt=name+' runtime atlas';out.append(im);}
  const row=el('div',undefined,'studio-row');for(const [label,t] of [['Accept interaction',45.3],['Left corner',111],['Right corner',415],['Activation',episode.cues.find(c=>c.owner==='y').at]]){const b=el('button',label);b.onclick=()=>previewAt(t);row.append(b);}out.prepend(row);
 }else if(studioTab==='vfx'){
  out.append(el('p','All previews use the production episode renderer and the same event state.','note'));const review=el('a','Watch rendered motion benchmark clips');review.href='../';review.target='_blank';out.append(review);const row=el('div',undefined,'studio-row');out.append(row);
  for(const [name,t] of [['Normal / Special Summon',episode.events[0].at-3],['Ghost Ogre vs Regina',episode.ogreAt-2],...episode.sequences.map(s=>[registry.resolve(s.id).name,s.from]),['Card Storm',episode.events.at(-2).at],['Failed Draw',episode.failureAt-3]]){const b=el('button',name);b.onclick=()=>previewAt(t);row.append(b);}
 }else if(studioTab==='environment'){
  const im=el('img',undefined,'atlas');im.src=registry.data.assets.find(a=>a.key==='city').path;im.alt='Modular Neo-Tokyo architecture';out.append(im);const row=el('div',undefined,'studio-row');out.append(row);for(const [name,t] of [['City Overview',2],['Continuous Dive',12],['Traffic Merge',105],['Sunrise',890]]){const b=el('button',name);b.onclick=()=>previewAt(t);row.append(b);}out.append(el('p','Select a directed or tactical camera in Presentation settings. City depth and road projection follow the same route timeline.','note'));
 }else{
  out.append(el('p',`126 mapped source shots · 18 scenes · ${format(episode.duration)} · 17 Special Summon events · 35 successful draws. Replay Chain QA remains open where the screenplay leaves it unresolved.`,'note'));const row=el('div',undefined,'chapter-grid');out.append(row);for(const s of episode.scenes){const b=el('button',`${s.id} · ACT ${s.act} · ${format(s.start)}`);b.onclick=()=>previewAt(s.start);row.append(b);}for(const s of episode.shots){const b=el('button',`${s.id} · ${format(s.start)} · ${s.camera}`);b.onclick=()=>previewAt(s.start);row.append(b);}
 }
}
const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
let samples=[],fps=0,lastFps=performance.now(),renderMs=0,renderP95=0,lastKey='',lastControls='';
const writeDiagnostics=()=>{
 if($('diagnostics').hidden)return;
 $('diagnostics').textContent=JSON.stringify({
  preview:'V8.1 visual review',
  estimatedFrameRate:Math.round(fps),
  canvasSubmissionMedianMs:renderMs,
  canvasSubmissionP95Ms:renderP95,
  decodedArtworkMiB:textureMiB,
  resolution:[canvas.width,canvas.height],
  renderer:'Canvas 2D',
  ...registry.check()
 },null,2);
};
function frame(now){
 const t=clock.tick(now);
 if(clock.mode==='interactive'&&clock.playing&&!title&&!studio){
  const gate=interactions[interactionIndex];
  if(gate&&t>=gate.at){
   clock.seek(gate.at);clock.pause();hold=gate;syncAudio();
   $('next-label').textContent=gate.label;$('confirm').textContent=gate.action;
   $('interactive-action').hidden=false;
  }
 }
 const current=title?4:clock.time;
 const {quality,camera,hud,subtitles}=renderer.opts;
 const key=[current,quality,camera,hud,subtitles,canvas.width].join('/');
 let model;
 if(key!==lastKey){
  model=sample(episode,current,renderer.opts);
  const started=performance.now();
  renderer.draw(model);
  samples.push(performance.now()-started);
  lastKey=key;
  $('seek').value=clock.time;
  $('chapter').textContent=`ACT ${model.shot.act} · ${model.shot.scene} · ${model.shot.id}`;
 }
 const timeLabel=format(clock.time)+' / '+format(episode.duration);
 const controls=[timeLabel,clock.playing,title,studio,clock.time>=episode.duration-.001].join('/');
 if(controls!==lastControls){
  $('play').textContent=clock.playing?'Pause':'Resume';
  $('time').textContent=timeLabel;
  $('results').hidden=title||studio||clock.time<episode.duration-.001;
  lastControls=controls;
 }
 if(now-lastFps>=1000){
  fps=samples.length*1000/(now-lastFps);
  if(samples.length){
   samples.sort((a,b)=>a-b);
   renderMs=Number(samples[Math.floor(samples.length*.5)].toFixed(1));
   renderP95=Number(samples[Math.floor(samples.length*.95)].toFixed(1));
  }
  samples=[];lastFps=now;
  syncAudio();
  writeDiagnostics();
 }
 requestAnimationFrame(frame);
}
$('diagnostics-button').onclick=()=>{$('diagnostics').hidden=!$('diagnostics').hidden;writeDiagnostics();};
$('results-replay').onclick=()=>{$('results').hidden=true;clock.replay();syncAudio(true);};$('results-chapters').onclick=()=>workshop('timeline');$('results-title').onclick=()=>$('home').click();
$('loading').hidden=true;$('title').hidden=false;
const reviewTime=new URL(location.href).searchParams.get('t');
if(reviewTime!==null&&Number.isFinite(Number(reviewTime))){
 title=false;
 $('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;
 clock.seek(Number(reviewTime));
}
window.MDVR={episode,registry,clock,renderer,sample:t=>sample(episode,t),renderAt:t=>{clock.seek(t);renderer.draw(sample(episode,t,renderer.opts));return stateAt(episode,t);},diagnostics:()=>registry.check(),enter};
requestAnimationFrame(frame);
