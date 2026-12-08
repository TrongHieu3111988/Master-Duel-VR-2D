import {W,H,path,random,label} from './canvas-art.mjs';
import {agoniMood,speakingFrame} from './portrait-art.mjs';
import {smooth} from './timeline.mjs';
import {armGuards} from './left-hand.mjs';
import {openingActing,pilotCutInFrame} from './acting-pilot.mjs';
import {layeredFace,visemeTrack} from './layered-face.mjs';
import {vehicleGeometry} from './rider-art.mjs';

const faces={
 y:{asset:'yukira-cutin',mouth:[0,1,2,5],color:'#78efff',accent:'#ff3e62'},
 a:{asset:'agoni-cutin',mouth:[0,1,2,4],color:'#d481fe',accent:'#ef65cc'}
};

export function agoniReactionTrack(m,episode){
 const line=m.dialogue;
 if(m.v105&&m.composition&&!m.sequence&&!line){
  const failure=m.t-episode.failureAt,result=m.t-episode.resultAt;
  const beat=failure>=.42&&failure<2.67?[failure-.42,2.25,1]:
   result>=1.93&&result<4.08?[result-1.93,2.15,2]:null;
  if(beat){
   const [age,duration,painted]=beat;
   return {owner:'a',age,at:m.t-age,cutEnd:m.t-age+duration,reaction:true,painted};
  }
 }
 if(!m.v10||!m.composition||line?.speaker!=='AGONI'||m.sequence||
    !['anxiety','fear','realization','defeat'].includes(agoniMood(m)))return null;
 return {owner:'a',age:m.t-line.at,at:line.at,cutEnd:line.end,reaction:true};
}

export function cutInActing(m){
 const track=m.presentation.cutIn;
 if(!track)return null;
 const {owner,age}=track,design=faces[owner];
 const line=m.dialogue?.speaker.toUpperCase()===(owner==='y'?'YUKIRA':'AGONI')?m.dialogue:null;
 const mood=track.presentationKind==='defeat'?'defeat':track.presentationKind==='reaction'?'irritation':owner==='a'?agoniMood(m):'focused';
 const blink=owner==='y'&&((age+.97)%2.81)>2.68;
 const expression=owner==='a'&&['fear','anxiety','realization','defeat'].includes(mood);
 const lip=speakingFrame(line,m.t,design.mouth);
 const pilot=m.actingPilot?pilotCutInFrame(track,mood,line,m.t,blink,lip):null;
 const asset=expression&&!pilot?'acting-cels':design.asset;
 const frame=pilot?.frame??(expression?5:blink?4:lip);
 const heroFade=track.sequence?1-smooth(track.sequence.summon-.16,track.sequence.summon+.19,m.t):1;
 const opacity=heroFade*smooth(0,.22,age)*(1-smooth(track.cutEnd-track.at-.34,track.cutEnd-track.at,age));
 const faceMode=m.layeredPilot&&pilot?(owner==='y'?(line?'yukira':null):
  m.v10&&track.reaction?(m.state.result||m.state.failed?'defeat':'fear'):
  ['fear','defeat'].includes(pilot.expression)?pilot.expression:null):null;
 return {...design,asset,frame,opacity,owner,age,mood,line:!!line,action:m.hands?.[owner]?.weight??0,
  painted:track.painted,...(pilot?{expression:pilot.expression}:{}),...(faceMode?{faceMode,viseme:visemeTrack(m.t,faceMode,line)}:{})};
}

function openingMasks(ctx){
 const conceal=ctx.createLinearGradient(395,208,420,465);
 conceal.addColorStop(0,'transparent');
 conceal.addColorStop(.065,'transparent');
 conceal.addColorStop(.155,'#000');
 conceal.addColorStop(.48,'#000');
 conceal.addColorStop(1,'transparent');
 const silhouette=ctx.createRadialGradient(397,249,55,370,267,348);
 silhouette.addColorStop(0,'#000');
 silhouette.addColorStop(.64,'#000b');
 silhouette.addColorStop(1,'transparent');
 return [conceal,silhouette];
}

export function drawOpeningCutIn(renderer,m){
 const acting=openingActing(m.t);
 if(!acting||acting.opacity<=0)return false;
 const asset='yukira-cutin';
 const atlas=renderer.reg.image(asset),f=renderer.reg.metadata.get(asset)?.frames[acting.frame]?.frame;
 if(!atlas||!f)return false;
 const layer=renderer.openingCutInLayer??=renderer.makeSurface(512,512);
 const ctx=layer.getContext('2d');
 ctx.clearRect(0,0,512,512);
 const stable=m.layeredPilot?layeredFace(renderer,'opening',m.t,null,m.v10):null;
 if(stable)ctx.drawImage(stable,0,0);
 else ctx.drawImage(atlas,f.x,f.y,f.w,f.h,0,0,512,512);
 ctx.save();
 ctx.globalCompositeOperation='destination-in';
 const masks=renderer.openingMaskGradients??=openingMasks(ctx);
 for(const mask of masks){
  ctx.fillStyle=mask;
  ctx.fillRect(0,0,512,512);
 }
 ctx.restore();
 const c=renderer.c;
 c.save();
 c.globalAlpha*=acting.opacity;
 c.drawImage(layer,-35,102,530,530);
 c.restore();
 return true;
}

export function drawArchiveAgoni(renderer,m){
 if(!m.layeredPilot||m.composition||m.dialogue?.speaker!=='AGONI')return false;
 const mood=agoniMood(m);
 if(!['fear','realization','defeat'].includes(mood))return false;
 const mode=mood==='defeat'?'defeat':'fear';
 const face=layeredFace(renderer,mode,m.t,m.dialogue,m.v10,m.v102,m.emotion);
 if(!face)return false;
 const age=m.t-m.dialogue.at;
 const opacity=smooth(0,.19,age)*(1-smooth(m.dialogue.end-.24,m.dialogue.end,m.t));
 const layer=renderer.archiveActingLayer??=renderer.makeSurface(512,512);
 const c=layer.getContext('2d');
 c.clearRect(0,0,512,512);c.drawImage(face,0,0);
 c.save();c.globalCompositeOperation='destination-in';
 const fade=c.createLinearGradient(0,295,0,503);
 fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');
 c.fillStyle=fade;c.fillRect(0,0,512,512);c.restore();
 const stage=renderer.archiveFrameless??=renderer.makeSurface(800,450);
 const s=stage.getContext('2d');
 s.clearRect(0,0,stage.width,stage.height);
 s.save();s.scale(stage.width/W,stage.height/H);
 s.save();s.translate(1390,270);
 s.rotate(.007*Math.sin(age*4.3));
 s.drawImage(layer,-256,-160,498,498);
 s.restore();
 s.globalCompositeOperation='destination-out';
 for(const rider of renderer.lastObjects.filter(item=>item.type==='rider')){
  const geometry=vehicleGeometry(renderer,m,rider.owner,rider.pos);
  if(!geometry)continue;
  const {pin,pivot,scale,key,data}=geometry;
  const x=pin.x-pivot[0]*scale,y=pin.y-pivot[1]*scale;
  const sprite=renderer.reg.image(key),f=data.frame;
  if(sprite)s.drawImage(sprite,f.x,f.y,f.w,f.h,x-3,y-3,f.w*scale+6,f.h*scale+6);
 }
 s.restore();
 renderer.c.save();
 renderer.c.globalAlpha*=opacity;
 renderer.c.drawImage(stage,0,0,W,H);
 renderer.c.restore();
 return true;
}

function drawPaintedReaction(renderer,m,acting,atlas){
 const blockers=[...m.composition.idleHull,...m.composition.essential,
  ...m.formation.map(item=>item.bounds).filter(Boolean)];
 if(m.presentation.reveal)blockers.push(m.presentation.reveal.face);
 if(m.chainLabel)blockers.push(m.chainLabel.zone);
 const size=252;
 const candidates=[[16,H*.535],[82,H*.525],[19,H*.562],[280,H*.504],[W*.54,H*.515]];
 const position=candidates.find(([x,y])=>{
  const head={x:(x+size*.27)/W,y:y/H,w:size*.58/W,h:size*.56/H};
  return blockers.every(b=>{
   const w=Math.max(0,Math.min(head.x+head.w,b.x+b.w)-Math.max(head.x,b.x));
   const h=Math.max(0,Math.min(head.y+head.h,b.y+b.h)-Math.max(head.y,b.y));
   return w*h<head.w*head.h*.04;
  });
 });
 if(!position)return;
 const canvas=renderer.paintedReactionLayer??=renderer.makeSurface(512,512);
 const layer=canvas.getContext('2d');
 layer.clearRect(0,0,512,512);
 layer.drawImage(atlas,acting.painted*512,0,512,512,0,0,512,512);
 layer.save();
 layer.globalCompositeOperation='destination-in';
 const fade=layer.createLinearGradient(0,313,0,492);
 fade.addColorStop(0,'#000');
 fade.addColorStop(1,'transparent');
 layer.fillStyle=fade;
 layer.fillRect(0,0,512,512);
 layer.restore();
 const c=renderer.c;
 c.save();
 c.globalAlpha*=acting.opacity*.95;
 c.drawImage(canvas,...position,size,size);
 c.restore();
}

export function drawCinematicCutIn(renderer,m){
 const acting=cutInActing(m);
 if(!acting||acting.opacity<.006)return;
 const {owner,age,opacity,asset,frame,color,accent,action}=acting;
 const headline={summon:'SUMMON',effect:'ACTIVATE EFFECT',chain:'QUICK EFFECT',synchro:'SYNCHRO DECLARATION',
  negation:'NEGATION',reaction:'REACTION',defeat:'DEFEAT'}[m.presentation.cutIn.presentationKind];
 const atlas=renderer.reg.image(asset),f=renderer.reg.metadata.get(asset)?.frames[frame]?.frame;
 if(!atlas||!f)return;
 const painted=acting.painted==null?null:renderer.reg.image('v105-agoni-reaction');
 if(painted){drawPaintedReaction(renderer,m,acting,painted);return;}
 const canvas=renderer.cutInLayer??=renderer.makeSurface(700,396);
 const c=canvas.getContext('2d'),sx=canvas.width/W,sy=canvas.height/H;
 c.clearRect(0,0,canvas.width,canvas.height);
 c.save();c.scale(sx,sy);
 const intro=smooth(0,.37,age);
 // Diagonal atmosphere carries the eye into the scene. Only the actor has broad opacity.
 const gradient=c.createRadialGradient(160,420,8,166,423,360);
 gradient.addColorStop(0,owner==='y'?'#16375ed9':'#351f56de');
 gradient.addColorStop(.63,owner==='y'?'#11213765':'#2e164174');gradient.addColorStop(1,'transparent');
 c.fillStyle=gradient;c.fillRect(0,130,570,600);
 for(let i=0;i<(m.quality==='low'?16:27);i++){
  const n=random(45+i*7),offset=(n+age*(.32+n*.22))%1;
  const x=-240+offset*735,y=147+random(i+203)*512;
  c.globalAlpha=(.10+n*.32)*(1-smooth(290,544,x));
  path(c,[[x,y],[x+82+n*192,y-26-n*62]],i%4===0?accent:color,i%5===0?2.7:1.28);
 }
 c.globalAlpha=1;
 const endX=m.golden==='a'?400:491,dx=endX-445-(1-intro)*143;
 const fit=(m.golden==='a'?448:488)/f.h;
 const w=f.w*fit,h=f.h*fit,y=232+(1-intro)*18-action*9;
 const vx=dx+(410-w)*.46;
 c.save();c.translate(vx+w*.52,y+h*.39);
 c.rotate((1-intro)*-.018+Math.sin(age*2.2)*.008-action*.026+(owner==='a'?(m.emotion?.tension??0)*.014:0));
 c.translate(-w*.52,-h*.39);
 // A specimen keeps the face in a single cel. The outer strips carry hair drag,
 // shoulder lift and collar movement without blending duplicate faces.
 const stable=acting.faceMode?layeredFace(renderer,acting.faceMode,m.t,m.dialogue,m.v10,m.v102,owner==='a'?m.emotion:null):null;
 if(stable){
  const seam=312,body=(Math.sin(age*2.9)*1.25+action*4)*fit;
  c.drawImage(stable,0,0,512,seam,0,0,w,seam*fit);
  c.drawImage(stable,0,seam,512,512-seam,0,seam*fit,w,(512-seam)*fit+body);
 }else for(let i=0;i<7;i++){
  const q=(i+.5)/7,outer=Math.max(0,1-q/.45);
  const wind=Math.sin(age*6.7+q*4)*outer*6,shoulder=action*5*Math.abs(q-.48);
  c.drawImage(atlas,f.x+f.w*i/7,f.y,f.w/7,f.h,w*i/7,wind,w/7+.44,h+shoulder);
 }
 c.restore();
 if(headline){
  const position=29+(1-intro)*-40;
  path(c,[[position,202],[position+191,202],[position+207,228],[position,228]],'#080f20ec');
  path(c,[[position,228],[position+207,228]],color,2.6);
  label(c,headline,position+10,216,16,color);
 }
 c.globalCompositeOperation='destination-out';
 const fade=c.createLinearGradient(0,510,0,685);
 fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
 c.fillStyle=fade;c.fillRect(0,510,W,H-510);
 const diagonal=c.createLinearGradient(351,632,541,517);
 diagonal.addColorStop(0,'#0000');diagonal.addColorStop(.63,'#0004');diagonal.addColorStop(1,'#000');
 c.fillStyle=diagonal;c.fillRect(0,0,W,H);
 const blockers=[...m.composition.idleHull,...m.composition.essential,...armGuards(m.hands)];
 if(m.presentation.reveal)blockers.push(m.presentation.reveal.face);
 if(m.chainLabel)blockers.push(m.chainLabel.zone);
 c.fillStyle='#000';
 for(const b of blockers)c.fillRect(b.x*W,b.y*H,b.w*W,b.h*H);
 c.restore();
 renderer.c.save();renderer.c.globalAlpha*=opacity;
 renderer.c.drawImage(canvas,0,0,W,H);
 renderer.c.restore();
}
