// The studio samples the Episode renderer. Its loop bounds and review controls
// are viewer state and never modify the screenplay or Duel Ledger.
export function mountAnimationStudio({episode, clock, stage, render, readFrame, onSeek, onTransport}) {
 const panel = document.createElement('section');
 panel.id = 'animation-studio';
 panel.setAttribute('aria-label','Character Animation Studio');
 const clips = [
  {name:'Yukira and Agoni · riding loop',from:104,to:108},
  {name:'Starting Grid to launch',from:91.3,to:103},
  {name:'Corner and checkpoint',from:120,to:136.8},
  {name:"Yukira · Let's Duel",from:51.34,to:52.72},
  {name:'Yukira · Regina activation',from:214.98,to:219},
  {name:'Agoni · Ghost Ogre',from:222.5,to:234},
  {name:'Yukira · Baronne Synchro',from:episode.sequences[0].from-3.6,to:episode.sequences[0].end},
  {name:'Agoni · fear and realization',from:803.5,to:808},
  {name:'Agoni · Deck Out',from:episode.failureAt-1,to:episode.resultAt+6},
  {name:'Yukira · seated sunrise',from:880.3,to:898.3},
  {name:'Yukira · standing idle study',from:0,to:4,standing:'Yukira'},
  {name:'Agoni · standing idle study',from:0,to:4,standing:'Agoni'}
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
 const loop = control('Loop',document.createElement('input'));
 loop.type='checkbox';loop.checked=true;
 const anchors = control('Contact and palm guides',document.createElement('input'));
 anchors.type='checkbox';
 const frame = document.createElement('output');
 const note = document.createElement('p');
 note.textContent='Standing studies use recovered front reference artwork. Pose and grip approvals remain pending.';
 const selected=()=>clips[Number(clip.value)];
 function seek(t){
  const {from,to}=selected();
  clock.pause();
  onSeek(Math.min(to,Math.max(from,t)));
  onTransport();
 }
 clip.onchange=()=>seek(selected().from);
 anchors.onchange=()=>render(clock.time);
 button('Restart clip',()=>seek(selected().from));
 button('Previous frame',()=>seek(clock.time-1/30));
 button('Next frame',()=>seek(clock.time+1/30));
 const baseline = document.createElement('a');
 baseline.href='review/v96/';
 baseline.textContent='V9.6 baseline review';
 panel.append(baseline,frame,note);
 stage.after(panel);
 function update(){
  const data=readFrame(),clipTime=clock.time-selected().from;
  const palm=data?.hands?.y??data?.hands?.a;
  frame.textContent=`${selected().name} · ${Math.max(0,clipTime).toFixed(3)} s / ${(selected().to-selected().from).toFixed(2)} s · ${data?.shot.id??''}`+
   (palm?` · ${palm.phase} · left palm ${palm.point.x.toFixed(1)}, ${palm.point.y.toFixed(1)} · right grip ${palm.rightOccluded?'occluded':'registered'}`:'');
 }
 return {
  get guides(){return anchors.checked;},
  get standing(){return selected().standing;},
  tick(){
   const {from,to}=selected();
   if(!clock.playing)return;
   if(clock.time<from || clock.time>=to){
    if(loop.checked)onSeek(from);
    else seek(to);
   }
  },
  update,
  start(){seek(selected().from);}
 };
}
