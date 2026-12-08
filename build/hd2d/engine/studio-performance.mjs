import {drawArticulatedHand} from './hand-performance.mjs';
import {sampleSpeech,speechTrack} from './speech-performance.mjs';

export function studioPerformance(panel,episode,waveforms,handAtlas){
 const section=document.createElement('section');
 section.className='animation-detail';
 const hand=document.createElement('canvas');
 hand.width=260;hand.height=148;
 const sound=document.createElement('canvas');
 sound.width=420;sound.height=70;
 sound.setAttribute('aria-label','Waveform of the original soundtrack mix');
 const caption=document.createElement('output');
 section.append(hand,sound,caption);
 panel.append(section);
 const byLine=new Map();
 function setWaveforms(rows){
  byLine.clear();
  for(const {i,...value} of rows)byLine.set(episode.lines[i],value);
 }
 setWaveforms(waveforms);

 function drawHand(pose){
  const c=hand.getContext('2d'),rig=pose.fingers;
  c.clearRect(0,0,260,148);
  const points=[rig.wrist,rig.palm,...rig.digits.flatMap(digit=>digit.world)];
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const padding=rig.cel?45:15;
  const scale=Math.min(224/(w+padding),115/(h+padding));
  c.save();c.translate(130-(x+w/2)*scale,74-(y+h/2)*scale);c.scale(scale,scale);
  drawArticulatedHand(c,rig,pose.owner,handAtlas?.(pose.owner));
  c.restore();
  hand.setAttribute('aria-label','Left hand · '+(rig.cel?.name??rig.pose.name));
 }

 function drawSound(wave,time){
  const c=sound.getContext('2d'),w=sound.width,h=sound.height;
  c.clearRect(0,0,w,h);
  c.fillStyle='#408395';
  const dx=w/Math.max(1,wave.rms.length);
  wave.rms.forEach((value,i)=>c.fillRect(i*dx,h/2-value*.108,Math.max(1,dx-.65),Math.max(1,value*.216)));
  const x=(time-wave.from)*dx/.04;
  if(x>=0&&x<w){c.fillStyle='#f4dc9a';c.fillRect(x,0,2,h);}
 }

 function inspect(pose,line,time,opening,rigInspection){
  const articulated=pose?.fingers;
  hand.hidden=!articulated||!rigInspection;
  if(!hand.hidden)drawHand(pose);
  const wave=byLine.get(line);
  sound.hidden=!wave;
  if(wave)drawSound(wave,time);
  const cue=sampleSpeech(speechTrack(line,opening),time);
  caption.textContent=line?
   [line.text,cue.phoneme?cue.phoneme+' → '+cue.shape:'No registered phoneme at this frame',wave?'Original mix waveform':''].filter(Boolean).join(' · '):
   articulated?'Left hand · '+articulated.pose.name:'';
  section.hidden=!line&&hand.hidden;
 }
 inspect.setWaveforms=setWaveforms;
 return inspect;
}
