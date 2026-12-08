import {standingRigs} from './standing-poses.mjs';
import {handKeyTimes} from './hand-performance.mjs';
import {studioPerformance} from './studio-performance.mjs';
import {gridKeyTimes} from './starting-grid-cels.mjs';

// The studio samples the Episode renderer. Its loop bounds and review controls
// are viewer state and never modify the screenplay or Duel Ledger.
export function mountAnimationStudio({episode, clock, stage, render, readFrame, readPoses, onSeek, onTransport,waveforms=[],handAtlas}) {
 const panel = document.createElement('section');
 panel.id = 'animation-studio';
 panel.setAttribute('aria-label','Character Animation Studio');
 const clips = [
  {name:'Yukira and Agoni · riding loop',from:104,to:108},
  {name:'Starting Grid to launch',from:episode.shots[9].start,to:103,grid:true},
  {name:'Left bank · entry to checkpoint',from:105,to:132},
  {name:"Yukira · Let's Duel",from:51.34,to:52.72},
  {name:'Yukira · Regina activation',from:214.98,to:219},
  {name:'Agoni · Ghost Ogre',from:222.5,to:234},
  {name:'Yukira · Baronne Synchro',from:episode.sequences[0].from-3.6,to:episode.sequences[0].end},
  {name:'Agoni · fear and realization',from:803.5,to:808},
  {name:'Agoni · Deck Out',from:episode.failureAt-1,to:episode.resultAt+6},
  {name:'Yukira · seated sunrise',from:880.3,to:898.3},
  ...Object.entries(standingRigs).map(([standing,rig])=>({
   name:standing+' · standing idle',from:0,to:rig.duration,standing
  })),
  {name:'Yukira · final dialogue',from:861.3,to:867.3},
  {name:'Right bank · entry and recovery',from:400,to:437}
 ];
 function control(label, element){
  const container = document.createElement('label');
  container.append(label, element);
  panel.append(container);
  return element;
 }
 function button(label,action){
  const el = document.createElement('button');
  el.textContent=label;
  el.type='button';
  el.onclick=action;
  panel.append(el);
 }
 const clip = control('Animation',document.createElement('select'));
 for(const [index,{name}] of clips.entries())clip.add(new Option(name,String(index)));
 const mode=control('View',document.createElement('select'));
 for(const [title,key] of [['Animation Review','review'],['Reference','reference'],['Rig Inspection','rig'],['Production Playback','production']]){
  mode.add(new Option(title,key));
 }
 const dialogue=control('Dialogue',document.createElement('select'));
 dialogue.add(new Option('Follow timeline',''));
 for(const [i,line] of episode.lines.entries())dialogue.add(new Option(line.speaker+' · '+line.text.slice(0,43),String(i)));
 const timeline=control('Clip timeline',document.createElement('input'));
 timeline.type='range';timeline.min='0';timeline.step='any';
 const rate=control('Speed',document.createElement('select'));
 for(const value of ['0.25','0.5','1','2'])rate.add(new Option(value+'×',value));
 rate.value='1';
 const loop = control('Loop',document.createElement('input'));
 loop.type='checkbox';loop.checked=true;
 const anchors = control('Contact and palm guides',document.createElement('input'));
 anchors.type='checkbox';
 const silhouette=control('Silhouette',document.createElement('input'));
 silhouette.type='checkbox';
 const directionPanel=document.createElement('div');directionPanel.className='directional-review';
 const character=document.createElement('select');
 character.add(new Option('Yukira · Sport Bike','y'));character.add(new Option('Agoni · Hell Cat','a'));
 const azimuth=document.createElement('select');
 azimuth.add(new Option('Gameplay camera',''));
 for(let angle=0;angle<360;angle+=45)azimuth.add(new Option(angle+'°',String(angle)));
 const elevation=document.createElement('select');elevation.add(new Option('Standard · source elevation','12'));
 const slider=(min,max,value,step)=>{
  const input=document.createElement('input');Object.assign(input,{type:'range',min,max,step,value});return input;
 };
 const zoom=slider(.65,1.35,1,.01),pan=slider(-360,360,0,1),vertical=slider(-170,170,0,1);
 const transparent=document.createElement('input');transparent.type='checkbox';
 const source=document.createElement('input');source.type='checkbox';
 for(const [title,field] of [['Rider and D-Wheel',character],['Azimuth',azimuth],['Elevation coverage',elevation],
  ['Zoom',zoom],['Pan X',pan],['Pan Y',vertical],['Transparent view',transparent],['Source comparison',source]]){
  const label=document.createElement('label');label.append(title,field);directionPanel.append(label);
  field.setAttribute('aria-label',title);
  field.oninput=()=>render(clock.time);
 }
 panel.append(directionPanel);
 const frame = document.createElement('output');
 const note = document.createElement('p');
 note.textContent='Standing pose candidates. A-pose artwork is available in Reference view.';
 const chosen=()=>clips[Number(clip.value)];
 const selected=()=>{
  if(mode.value==='production')return {name:'Episode 01',from:0,to:episode.duration};
  if(dialogue.value==='')return chosen();
  const line=episode.lines[Number(dialogue.value)];
  const opening=line.speaker==='YUKIRA'&&line.text==="Let's Duel.";
  return {name:line.speaker,from:opening?51.57:line.at,to:opening?52.47:line.end,line,opening};
 };
 function seek(t){
  const {from,to}=selected();
  clock.pause();
  onSeek(Math.min(to,Math.max(from,t)));
  onTransport();
 }
 clip.onchange=()=>{
  dialogue.value='';
  if(mode.value==='reference'&&!chosen().standing)mode.value='review';
  seek(selected().from);
 };
 mode.onchange=()=>{
  if(mode.value==='reference')dialogue.value='';
  if(mode.value==='reference'&&!chosen().standing)clip.value='10';
  seek(mode.value==='production'?Math.max(chosen().from,clock.time):selected().from);
 };
 dialogue.onchange=()=>{
  if(dialogue.value!=='')mode.value='review';
  seek(selected().from);
 };
 timeline.oninput=()=>seek(selected().from+Number(timeline.value));
 rate.onchange=()=>{
  const speed=document.getElementById('speed');
  if(![...speed.options].some(option=>Number(option.value)===Number(rate.value)))speed.add(new Option(rate.value+'×',rate.value));
  speed.value=[...speed.options].find(option=>Number(option.value)===Number(rate.value)).value;
  speed.dispatchEvent(new Event('change'));
 };
 anchors.onchange=()=>render(clock.time);
 silhouette.onchange=()=>render(clock.time);
 button('Restart clip',()=>seek(selected().from));
 button('Stop',()=>seek(selected().from));
 button('Previous frame',()=>seek(clock.time-1/30));
 button('Next frame',()=>seek(clock.time+1/30));
 function poseStep(direction){
  const {standing,from,to,grid}=selected();
  const data=readFrame();
  const track=data?.presentation?.track??data?.choreography?.tracks.find(item=>item.select<to&&item.poseEnd>=from);
  const times=standing?standingRigs[standing].keys.map(key=>key[1]):
   grid?gridKeyTimes(episode).filter(time=>time>=from&&time<=to):
   track?[...new Set([track.select,track.at,...handKeyTimes(track),track.sequence?.reveal??track.revealAt,track.poseEnd])].sort((a,b)=>a-b).filter(time=>time>=from&&time<=to):[from,to];
  const next=direction>0?times.find(time=>time>clock.time+.002):times.findLast(time=>time<clock.time-.002);
  if(next!=null)seek(next);
 }
 button('Previous key pose',()=>poseStep(-1));
 button('Next key pose',()=>poseStep(1));
 const baseline = document.createElement('a');
 baseline.href='golden.html?episode=1&studio=1&art=v104';
 baseline.textContent='Compare V10.4 artwork';
 panel.append(baseline,frame,note);
 const inspect=studioPerformance(panel,episode,waveforms,handAtlas);
 stage.after(panel);
 function update(){
  const data=readFrame(),clipTime=clock.time-selected().from;
  const palm=data?.hands?.y??data?.hands?.a;
  const {standing:standingStatus,face}=readPoses();
  timeline.max=String(selected().to-selected().from);
  timeline.value=String(Math.max(0,clipTime));
  note.hidden=mode.value==='production';
  silhouette.disabled=!selected().standing;
  azimuth.disabled=clip.value!=='0'||dialogue.value!=='';
  directionPanel.hidden=mode.value==='production';
  note.textContent=!azimuth.disabled&&azimuth.value!==''?'Directional Riding Idle uses eight registered plates. Directional action variants and alternate elevations are pending.':'Standing motion is registered to the front source. A-pose artwork is available in Reference view.';
  frame.textContent=`${selected().name} · ${Math.max(0,clipTime).toFixed(3)} s / ${(selected().to-selected().from).toFixed(2)} s · ${data?.shot.id??''}`+
   (palm?` · ${palm.phase} · left palm ${palm.point.x.toFixed(1)}, ${palm.point.y.toFixed(1)} · right grip ${palm.rightOccluded?'occluded':'registered'}`:'')+
   (standingStatus?.pose?` · ${standingStatus.pose.key} · ${standingStatus.backend}`:'')+
   (face?` · ${face.mode} · viseme ${face.viseme}`:'')+
   (data?.riderPerformance?` · Yukira ${data.riderPerformance.y.state} · Agoni ${data.riderPerformance.a.state}`:'')+
   (data?.ridingCels?.y||data?.ridingCels?.a?' · '+[data.ridingCels.y?.phase,data.ridingCels.a?.phase].filter(Boolean).join(' / '):'')+
   (data?.emotion?` · Agoni ${data.emotion.name} ${Math.round(data.emotion.amount*100)}%`:'');
  const currentClip=selected();
  const opening=currentClip.line?currentClip.opening:face?.mode==='opening';
  const line=currentClip.line??(opening?episode.lines.find(l=>l.text==="Let's Duel."):data?.dialogue);
  inspect(palm,line,clock.time,opening,mode.value==='rig');
 }
 return {
  get guides(){return anchors.checked||mode.value==='rig';},
  get standing(){return selected().standing;},
  get reference(){return mode.value==='reference';},
  get silhouette(){return !!selected().standing&&silhouette.checked;},
  get directional(){return clip.value==='0'&&dialogue.value===''&&mode.value!=='production'&&azimuth.value!==''?{
   owner:character.value,azimuth:Number(azimuth.value),elevation:Number(elevation.value),zoom:Number(zoom.value),
   pan:Number(pan.value),vertical:Number(vertical.value),transparent:transparent.checked,reference:source.checked
  }:null;},
  get inspection(){return {zoom:Number(zoom.value),pan:Number(pan.value),vertical:Number(vertical.value),transparent:transparent.checked};},
  tick(){
   const {from,to}=selected();
   if(!clock.playing||mode.value==='production')return;
   if(clock.time<from || clock.time>=to){
    if(loop.checked)onSeek(from);
    else seek(to);
   }
  },
  update,
  setWaveforms(rows){inspect.setWaveforms(rows);update();},
  start(){seek(selected().from);}
 };
}
