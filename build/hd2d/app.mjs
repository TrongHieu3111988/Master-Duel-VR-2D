import {calibrationPanel,environmentPanel,goldenCameraPanel} from './engine/calibration.mjs';
import {handtrapEvents} from './engine/handtrap-art.mjs';
import {AssetRegistry} from './engine/registry.mjs';
import {Timeline,stateAt} from './engine/timeline.mjs';
import {Renderer} from './engine/render.mjs';
import {directedSample} from './engine/presentation.mjs';
import {createViewerHud} from './engine/viewer-hud.mjs';
import {inspectAtlas} from './engine/atlas-inspector.mjs';
import {pilotDialogue} from './engine/acting-pilot.mjs';
import {faceAsset} from './engine/layered-face.mjs';
const $=id=>document.getElementById(id),read=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p+' '+r.status);return r.json();};
const [episode,data,driveInventory,cardMetadata]=await Promise.all([read('data/episode01.json'),read('data/registry.json'),read('data/drive-inventory.json').catch(()=>null),read('data/card-metadata.json').catch(()=>({}))]);
const requestedPilot=new URLSearchParams(location.search).get('pilot');
if(requestedPilot==='layered')data.assets.push(faceAsset);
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
const renderer=new Renderer(ctx,registry,episode),viewerHud=createViewerHud(episode,registry,cardMetadata);
renderer.opts.gameHud=true;
renderer.opts.actingPilot=requestedPilot==='acting'||requestedPilot==='layered';
renderer.opts.layeredPilot=requestedPilot==='layered';
let overrides={};
const isPortrait=matchMedia('(orientation: portrait)');
let cinemaControlTimer;
const textureMiB=Math.round([...registry.images.values()].reduce((sum,im)=>sum+im.width*im.height*4,0)/1048576);
try{overrides=JSON.parse(localStorage.getItem('mdvr-v8-profiles')||'{}');}catch{}
function applyOverrides(){for(const [id,v] of Object.entries(overrides)){const c=registry.cards.get(Number(id));if(c)registry.cards.set(Number(id),Object.freeze({...c,...v}));}}
applyOverrides();const audio=new Audio(episode.audio.path);audio.preload='metadata';audio.volume=.65;
let muted=false,title=true,studio=false,studioTab='cards',wasPlaying=false,perspective='y';
const sceneNames=['Neo-Tokyo Cold Open','Login and Teleport','Starting Grid','Racing and Checkpoint','Welcome Home','Regina and Ghost Ogre','Baronne de Fleur','Patron and Ash Blossom','Junk Armor and Stardust','Rhapsodia and Strelitzia','Magnamhut and Ghost Belle','Junk Speeder','Crimson Dragon','Herald of the Arc Light','Trishula','Faimena and Baronne','Deck Out','Sunrise'];
function setPerspective(owner){
 perspective=owner==='a'?'a':'y';
 $('game').dataset.perspective=perspective;
 $('menu-owner').textContent=perspective==='y'?'Yukira':'Agoni';
 for(const button of document.querySelectorAll('.character-choice'))button.setAttribute('aria-pressed',String(button.dataset.perspective===perspective));
}
for(const button of document.querySelectorAll('.character-choice'))button.onclick=()=>setPerspective(button.dataset.perspective);
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>$(button.dataset.close).close();
const gridArt=registry.image('starting-grid-poses');
if(gridArt)for(const preview of document.querySelectorAll('[data-bike]')){
 const {frame,bounds}=registry.metadata.get('starting-grid-poses').frames[preview.dataset.bike==='y'?0:2];
 const [x,y,right,bottom]=bounds;
 const h=preview.height,w=Math.round(h*(right-x)/(bottom-y));
 preview.getContext('2d').drawImage(gridArt,frame.x+x,frame.y+y,right-x,bottom-y,(preview.width-w)/2,0,w,h);
}
function syncAudio(force=false){
 const active=clock.playing&&!muted&&!title&&!studio&&clock.time>=episode.audio.start;
 if(!active){audio.pause();return;}
 const target=Math.max(0,clock.time-episode.audio.shift);if(force||Math.abs(audio.currentTime-target)>.25)audio.currentTime=target;
 audio.playbackRate=clock.speed;audio.play().catch(()=>{});
}
function enter(_mode='story',start=0){
 leaveCinema();
 $('cinematic-mode').checked=false;
 studio=false;$('workshop').hidden=true;$('results').hidden=true;
 title=false;renderer.opts.camera='auto';renderer.opts.debug=false;
 $('camera').value='auto';$('projection-debug').checked=false;
 $('settings').hidden=true;$('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;
 clock.mode='story';clock.seek(start);clock.play();syncAudio(true);
}
function showPerspective(play){
 $('perspective-play').textContent=play?'Start Episode':'Apply Perspective';
 $('perspective-play').onclick=()=>{
  $('perspective-dialog').close();
  if(play)enter();
 };
 $('perspective-dialog').showModal();
}
$('story').onclick=()=>showPerspective(true);
$('open-perspective').onclick=()=>showPerspective(false);
const replayEpisode=()=>enter();
$('menu-replay').onclick=replayEpisode;
$('home').onclick=()=>{
 leaveCinema();clock.pause();title=true;syncAudio();$('title').hidden=false;
 $('toolbar').hidden=true;$('transport').hidden=true;$('settings').hidden=true;
};
$('play').onclick=()=>{if(!title){clock.playing?clock.pause():clock.play();syncAudio(true);}};
$('replay').onclick=replayEpisode;
$('seek').max=episode.duration;
$('seek').oninput=()=>jump(Number($('seek').value));
const jump=t=>{clock.seek(t);syncAudio(true);};
$('previous').onclick=()=>{const s=episode.scenes.filter(s=>s.start<clock.time-1).at(-1);jump(s?.start||0);};$('next').onclick=()=>jump(episode.scenes.find(s=>s.start>clock.time+.2)?.start||episode.duration);
$('speed').onchange=()=>{clock.speed=Number($('speed').value);syncAudio(true);};
function quality(){const q=$('quality').value;const width=q==='low'?1280:q==='ultra'?2560:1920;canvas.width=width;canvas.height=width*9/16;renderer.opts.quality=q;}
if(matchMedia('(pointer: coarse)').matches)$('quality').value='low';quality();$('quality').onchange=quality;
$('camera').onchange=()=>{renderer.opts.camera=$('camera').value;};$('projection-debug').onchange=()=>renderer.opts.debug=$('projection-debug').checked;$('hud').onchange=()=>renderer.opts.hud=$('hud').checked;$('subtitles').onchange=()=>renderer.opts.subtitles=$('subtitles').checked;
$('volume').oninput=()=>{audio.volume=Number($('volume').value);};$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'Audio Off':'Audio On';syncAudio(true);};
$('settings-button').onclick=$('menu-settings').onclick=()=>{$('settings').hidden=!$('settings').hidden;};$('settings').querySelector('.close').onclick=()=>$('settings').hidden=true;
function leaveCinema(){
 clearTimeout(cinemaControlTimer);
 $('game').classList.remove('cinema');$('exit-cinema').hidden=true;
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 screen.orientation?.unlock?.();
}
$('fullscreen').onclick=async()=>{
 const game=$('game');
 if(game.classList.contains('cinema')){leaveCinema();return;}
 $('settings').hidden=true;
 game.classList.add('cinema');showCinemaControl();
 if(!game.requestFullscreen)return;
 try{
  await game.requestFullscreen({navigationUI:'hide'});
  if(isPortrait.matches)await screen.orientation?.lock?.('landscape');
 }catch{}
};
$('exit-cinema').onclick=leaveCinema;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)leaveCinema();});
function showCinemaControl(){
 clearTimeout(cinemaControlTimer);
 $('exit-cinema').hidden=false;
 cinemaControlTimer=setTimeout(()=>$('exit-cinema').hidden=true,2600);
}
canvas.onclick=()=>{if($('game').classList.contains('cinema'))showCinemaControl();};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('game').classList.contains('cinema'))leaveCinema();
 if(e.code==='Space'&&!title&&!studio&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();$('play').click();}
});
for(const [index,scene] of episode.scenes.entries()){
 const option=document.createElement('option'),button=document.createElement('button');
 option.value=scene.start;option.textContent=sceneNames[index];$('scene-select').append(option);
 const time=String(Math.floor(scene.start/60)).padStart(2,'0')+':'+String(Math.floor(scene.start%60)).padStart(2,'0');
 button.textContent=time+' · '+sceneNames[index];
 button.onclick=()=>{
  $('scene-dialog').close();
  if(title)enter('story',scene.start);else jump(scene.start);
 };
 $('scene-list').append(button);
}
const showScenes=()=>$('scene-dialog').showModal();
$('open-scenes').onclick=$('player-scenes').onclick=showScenes;
$('scene-select').onchange=()=>jump(Number($('scene-select').value));
function inspect(cid){const c=registry.resolve(cid);$('inspect-image').src=c.front;$('inspect-name').textContent=c.name;$('inspect-state').textContent='Level '+(c.stats.level??'—')+' · ATK '+(c.stats.atk??'—')+' / DEF '+(c.stats.def??'—');$('card-inspect').showModal();}
$('close-inspect').onclick=()=>$('card-inspect').close();
function workshop(tab='cards'){wasPlaying=clock.playing;clock.pause();syncAudio();studio=true;studioTab=tab;$('workshop').hidden=false;drawStudio();}
$('workshops').onclick=()=>workshop();$('open-assets').onclick=()=>workshop();$('close-workshop').onclick=()=>{studio=false;$('workshop').hidden=true;if(wasPlaying)clock.play();syncAudio(true);};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{studioTab=b.dataset.tab;drawStudio();};
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
function previewAt(t){studio=false;$('workshop').hidden=true;title=false;$('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;jump(t);clock.play();syncAudio(true);}
function drawStudio(){const out=$('workshop-content');out.replaceChildren();
 if(['cards','monsters'].includes(studioTab)){
  if(studioTab==='monsters'&&driveInventory){const dl=el('a','Drive hologram inventory');dl.href='data/drive-inventory.json';dl.target='_blank';out.append(dl);}
  const note=el('p',studioTab==='cards'?'Recovered artwork is shown beside the actual runtime hologram. Missing cutouts are explicitly marked.':'Scale uses Yukira standing height = 1 H. Changes are saved and applied to the episode renderer.','note');out.append(note);const grid=el('div',undefined,'gallery');out.append(grid);
  for(const card of registry.cards.values()){
   const box=el('article',undefined,'asset-card'),imgs=el('div',undefined,'asset-images');const front=el('img');front.src=card.front;front.alt=card.name+' card front';imgs.append(front);const holo=el('img');holo.src=card.hologram||card.front;holo.alt=card.hologram?'Runtime hologram':'Card artwork provisional';imgs.append(holo);box.append(imgs,el('h3',card.name),el('div','Cutout: '+card.approval,'status'),el('div',card.frontApproval||'Front: official-print verification pending','status'),el('p','CID '+card.id+' · '+card.source));
   if(studioTab==='monsters'&&card.type==='Monster'){const label=el('label','Field height '+card.scaleH.toFixed(2)+' H');const input=el('input');input.type='range';input.min='.2';input.max='7';input.step='.05';input.value=card.scaleH;input.oninput=()=>{overrides[card.id]={...overrides[card.id],scaleH:Number(input.value)};localStorage.setItem('mdvr-v8-profiles',JSON.stringify(overrides));applyOverrides();lastKey='';label.firstChild.textContent='Field height '+Number(input.value).toFixed(2)+' H';};label.append(input);box.append(label);}
   const b=el('button','Inspect Card');b.onclick=()=>inspect(card.id);const sequence=episode.sequences.find(s=>s.id===card.id),event=[...episode.events,...episode.normalEvents].find(e=>e.cards.includes(card.id)),cue=episode.cues.find(c=>c.cid===card.id&&c.kind!=='private');box.append(b);if(sequence||event||cue){const preview=el('button',event||sequence?'Preview Summon':'Preview Activation');preview.onclick=()=>previewAt(sequence?.from??(event?event.at-3:cue.at));box.append(preview);}grid.append(box);
  }
 }else if(['characters','dwheels','environment'].includes(studioTab)){
  const keys={
   characters:['acting-cels','yukira-login-rear','yukira-cutin','agoni-cutin','yukira-sunrise'],
   dwheels:['yukira-directions','agoni-directions','yukira-bank-left','agoni-bank-side','yukira-rear-riding','yukira-riding','agoni-riding'],
   environment:['city-modules','city-districts']
  }[studioTab];
  const samples={
   characters:[['Rear Accept',45.3],['Yukira Cut-In',193.68],['Agoni Cut-In',22.4],['Sunrise',880.3]],
   dwheels:[['Rear chase',101.8],['Side tracking',107.8],['Left bank',112.3],['Right bank',409.8]],
   environment:[['City overview',0],['City dive',14],['Night highway',105.3],['Sunrise',880.3]]
  }[studioTab];
  const row=el('div',undefined,'studio-row');out.append(row);
  if(studioTab==='environment')out.append(environmentPanel(renderer,registry,episode));
  if(studioTab==='characters'){
   const link=el('a','Open Character Animation Studio');
   link.href='golden.html?episode=1&studio=1';out.append(link);
  }
  else out.append(calibrationPanel(registry,episode));
  for(const [title,t] of samples){const b=el('button',title);b.onclick=()=>previewAt(t);row.append(b);}
  const gallery=el('div',undefined,'gallery');out.append(gallery);
  for(const name of keys){const atlas=inspectAtlas(registry,name);if(atlas)gallery.append(atlas);}
 }else if(studioTab==='camera'){
  out.append(goldenCameraPanel(registry,episode,(t,camera)=>{
   $('camera').value=camera;renderer.opts.camera=camera;
   previewAt(t);clock.pause();syncAudio();
  }));
  const row=el('div',undefined,'studio-row');out.append(row);
  for(const [label,t,camera] of [['Rear chase',103,'rearY'],['Rear three-quarter · Turn 2 framing',186,'goldenSecond'],['Front reverse',142,'reverseY'],['Side',116.8,'sideY'],['Elevated',123.8,'elevated'],['Wheel level',97.2,'wheelY'],['Yukira foreground',793.5,'reverseY'],['Agoni foreground',804.3,'profileA']]){
   const button=el('button',label);
   button.onclick=()=>{
    $('camera').value=camera;renderer.opts.camera=camera;
    $('projection-debug').checked=true;renderer.opts.debug=true;previewAt(t);
   };
   row.append(button);
  }
 }else if(studioTab==='vfx'){
  out.append(el('p','All previews use the production episode renderer and the same event state.','note'));const review=el('a','Watch rendered motion benchmark clips');review.href='review/v84/';review.target='_blank';out.append(review);const row=el('div',undefined,'studio-row');out.append(row);
  for(const [name,t] of [['Normal / Special Summon',episode.events[0].at-3],...handtrapEvents(episode).map(h=>[registry.resolve(h.cue.cid).name+' · impact',h.resolve-1.4]),...episode.sequences.map(s=>[registry.resolve(s.id).name,s.from]),['Card Storm',episode.events.at(-2).at],['Failed Draw',episode.failureAt-3]]){const b=el('button',name);b.onclick=()=>previewAt(t);row.append(b);}
 }else{
  out.append(el('p',`126 mapped source shots · 18 scenes · ${format(episode.duration)} · 17 Special Summon events · 35 successful draws. Replay Chain QA remains open where the screenplay leaves it unresolved.`,'note'));const row=el('div',undefined,'chapter-grid');out.append(row);for(const s of episode.scenes){const b=el('button',`${s.id} · ACT ${s.act} · ${format(s.start)}`);b.onclick=()=>previewAt(s.start);row.append(b);}for(const s of episode.shots){const b=el('button',`${s.id} · ${format(s.start)} · ${s.camera}`);b.onclick=()=>previewAt(s.start);row.append(b);}
 }
}
const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
let samples=[],fps=0,lastFps=performance.now(),renderMs=0,renderP95=0,lastKey='',lastControls='';
const writeDiagnostics=()=>{
 if($('diagnostics').hidden)return;
 $('diagnostics').textContent=JSON.stringify({
  preview:'V9.1 cinematic QA',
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
 clock.tick(now);
 const current=title?4:clock.time;
 const {quality,camera,hud,subtitles,debug}=renderer.opts;
 const uiCaption=!title&&subtitles;
 const isMobileCaption=isPortrait.matches&&uiCaption;
 const cameraCinema=$('cinematic-mode').checked;
 const key=[current,quality,camera,hud,subtitles,debug,canvas.width,isMobileCaption,perspective,title,studio,cameraCinema,JSON.stringify(renderer.opts.environment)].join('/');
 let model;
 if(key!==lastKey){
  model=directedSample(episode,current,{...renderer.opts,perspective,hud:hud&&!cameraCinema,subtitles:subtitles&&!isMobileCaption});
  viewerHud.update(model,{active:!title&&!studio,cameraCinema,hud});
  const hudCaption=uiCaption&&hud&&!cameraCinema&&!model.trimHud&&!model.ending&&['race','checkpoint','selection','pilot','duel'].includes(model.hudState.stage);
  const dialogue=renderer.opts.actingPilot?pilotDialogue(current,model.dialogue):model.dialogue;
  const caption=isMobileCaption||hudCaption?dialogue:null;
  model.subtitles=subtitles&&!caption;
  $('game').dataset.captionHud=String(hudCaption);
  $('mobile-caption').hidden=!caption;
  if(caption){
   $('caption-speaker').textContent=caption.speaker;
   $('caption-speaker').dataset.owner=caption.speaker;
   $('caption-line').textContent=caption.text;
  }
  const started=performance.now();
  renderer.draw(model);
  samples.push(performance.now()-started);
  lastKey=key;
  $('seek').value=clock.time;
  $('portrait-chapters').hidden=title||studio;
  const scene=episode.scenes.find(scene=>scene.id===model.shot.scene);
  if(scene)$('scene-select').value=scene.start;
  $('chapter').textContent=`ACT ${model.shot.act} · ${model.shot.scene} · ${model.shot.id}`;
 }
 const timeLabel=format(clock.time)+' / '+format(episode.duration);
 const controls=[timeLabel,clock.playing,title,studio,clock.time>=episode.duration-.001].join('/');
 if(controls!==lastControls){
  $('play').textContent=clock.playing?'Pause':'Resume';
  $('time').textContent=timeLabel;
  const finished=!title&&!studio&&clock.time>=episode.duration-.001;
  $('results').hidden=!finished;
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
$('results-replay').onclick=replayEpisode;$('results-chapters').onclick=showScenes;$('results-title').onclick=()=>$('home').click();
$('loading').hidden=true;$('title').hidden=false;
const reviewQuery=new URL(location.href).searchParams;
const reviewTime=reviewQuery.get('t');
setPerspective(reviewQuery.get('p'));
if(reviewTime!==null&&Number.isFinite(Number(reviewTime))){
 title=false;
 $('title').hidden=true;$('toolbar').hidden=false;$('transport').hidden=false;
 const reviewCamera=reviewQuery.get('camera');
 if([...$('camera').options].some(option=>option.value===reviewCamera)){
  $('camera').value=reviewCamera;renderer.opts.camera=reviewCamera;
 }
 clock.seek(Number(reviewTime));
}
window.MDVR={episode,registry,clock,renderer,sample:t=>directedSample(episode,t,{...renderer.opts,perspective}),renderAt:t=>{clock.seek(t);renderer.draw(directedSample(episode,t,{...renderer.opts,perspective,subtitles:renderer.opts.subtitles&&!isPortrait.matches}));return stateAt(episode,t);},diagnostics:()=>registry.check(),enter};
requestAnimationFrame(frame);
