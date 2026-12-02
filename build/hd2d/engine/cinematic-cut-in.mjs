import {W,H,path,random} from './canvas-art.mjs';
import {agoniMood,speakingFrame} from './portrait-art.mjs';
import {smooth} from './timeline.mjs';
import {armGuards} from './left-hand.mjs';
import {openingActing,pilotCutInFrame} from './acting-pilot.mjs';

const faces={
 y:{asset:'yukira-cutin',mouth:[0,1,2,5],color:'#78efff',accent:'#ff3e62'},
 a:{asset:'agoni-cutin',mouth:[0,1,2,4],color:'#d481fe',accent:'#ef65cc'}
};

export function cutInActing(m){
 const track=m.presentation.cutIn;
 if(!track)return null;
 const {owner,age}=track,design=faces[owner];
 const line=m.dialogue?.speaker.toUpperCase()===(owner==='y'?'YUKIRA':'AGONI')?m.dialogue:null;
 const mood=owner==='a'?agoniMood(m):'focused';
 const blink=owner==='y'&&((age+.97)%2.81)>2.68;
 const expression=owner==='a'&&['fear','anxiety','realization','defeat'].includes(mood);
 const lip=speakingFrame(line,m.t,design.mouth);
 const pilot=m.actingPilot?pilotCutInFrame(track,mood,line,m.t,blink,lip):null;
 const asset=expression&&!pilot?'acting-cels':design.asset;
 const frame=pilot?.frame??(expression?5:blink?4:lip);
 const heroFade=track.sequence?1-smooth(track.sequence.summon-.16,track.sequence.summon+.19,m.t):1;
 const opacity=heroFade*smooth(0,.22,age)*(1-smooth(track.cutEnd-track.at-.34,track.cutEnd-track.at,age));
 return {...design,asset,frame,opacity,owner,age,mood,line:!!line,action:m.hands?.[owner]?.weight??0,...(pilot?{expression:pilot.expression}:{})};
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
 ctx.drawImage(atlas,f.x,f.y,f.w,f.h,0,0,512,512);
 ctx.save();
 ctx.globalCompositeOperation='destination-in';
 const conceal=ctx.createLinearGradient(395,208,420,465);
 conceal.addColorStop(0,'transparent');
 conceal.addColorStop(.065,'transparent');
 conceal.addColorStop(.155,'#000');
 conceal.addColorStop(.48,'#000');
 conceal.addColorStop(1,'transparent');
 ctx.fillStyle=conceal;
 ctx.fillRect(0,0,512,512);
 const silhouette=ctx.createRadialGradient(397,249,55,370,267,348);
 silhouette.addColorStop(0,'#000');
 silhouette.addColorStop(.64,'#000b');
 silhouette.addColorStop(1,'transparent');
 ctx.fillStyle=silhouette;
 ctx.fillRect(0,0,512,512);
 ctx.restore();
 const c=renderer.c;
 c.save();
 c.globalAlpha*=acting.opacity;
 c.drawImage(layer,-35,102,530,530);
 c.restore();
 return true;
}

export function drawCinematicCutIn(renderer,m){
 const acting=cutInActing(m);
 if(!acting||acting.opacity<.006)return;
 const {owner,age,opacity,asset,frame,color,accent,action}=acting;
 const atlas=renderer.reg.image(asset),f=renderer.reg.metadata.get(asset)?.frames[frame]?.frame;
 if(!atlas||!f)return;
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
 c.rotate((1-intro)*-.018+Math.sin(age*2.2)*.008-action*.026);
 c.translate(-w*.52,-h*.39);
 // A specimen keeps the face in a single cel. The outer strips carry hair drag,
 // shoulder lift and collar movement without blending duplicate faces.
 for(let i=0;i<7;i++){
  const q=(i+.5)/7,outer=Math.max(0,1-q/.45);
  const wind=Math.sin(age*6.7+q*4)*outer*6,shoulder=action*5*Math.abs(q-.48);
  c.drawImage(atlas,f.x+f.w*i/7,f.y,f.w/7,f.h,w*i/7,wind,w/7+.44,h+shoulder);
 }
 c.restore();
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
