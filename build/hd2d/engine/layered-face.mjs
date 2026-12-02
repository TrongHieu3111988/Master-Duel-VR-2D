import {smooth,mix} from './timeline.mjs';
import {voicePoses} from './voice-poses.mjs';

export const faceAsset={key:'v961-face-bases',path:'assets/v961/face-bases.webp'};

// Half width, upper lip height, lower lip height, corner lift, visible teeth,
// tongue. Consonants and vowel families use different curves and profiles.
const shapes={
 rest:[9,.15,.25,.1,0,0],seal:[10,.12,.2,.5,0,0],
 dental:[12,1.35,2.6,.4,.9,0],bite:[8,1.35,3.9,.2,.78,0],
 hiss:[11,1.6,2.4,.48,.7,0],tip:[9,2.15,5,.7,.32,.8],
 narrow:[11,2.5,5.1,.65,.65,.2],open:[11,3.8,10.6,1,.42,.48],
 round:[6.1,4.2,7.9,.15,.18,.38],r:[7.5,3.15,5.2,.38,.4,.18]
};
const groups={
 pau:'rest',m:'seal',b:'seal',p:'seal',f:'bite',v:'bite',th:'dental',dh:'dental',
 s:'hiss',z:'hiss',sh:'hiss',zh:'hiss',ch:'hiss',jh:'hiss',l:'tip',
 d:'tip',t:'tip',n:'tip',k:'narrow',g:'narrow',ng:'narrow',y:'narrow',
 ih:'narrow',iy:'narrow',eh:'narrow',ey:'narrow',ax:'narrow',
 aa:'open',ae:'open',ah:'open',ao:'open',aw:'open',ay:'open',hh:'open',
 er:'r',r:'r',ow:'round',uw:'round',uh:'round',oy:'round',w:'round'
};
const poses={
 opening:{cel:0,center:[402,241],tilt:.29,scale:[.95,.92]},
 yukira:{cel:0,center:[402,241],tilt:.29,scale:[1.04,1.04]},
 fear:{cel:1,center:[231,192],tilt:-.23,scale:[1.73,1.45]},
 defeat:{cel:2,center:[233,226],tilt:.075,scale:[1.28,.82]}
};
const openingTrack=[
 [.735,'pau'],[.773,'l'],[.854,'eh'],[.9,'t'],[.944,'s'],[.984,'pau'],
 [1.028,'d'],[1.178,'uw'],[1.245,'ah'],[1.323,'l'],[1.47,'pau']
];

export function visemeTrack(t,mode,line){
 const track=mode==='opening'?openingTrack:line&&voicePoses.get(Math.round(line.at*1000));
 const relative=mode==='opening'?t-51:t-(line?.at??0);
 if(!track||relative<0)return {shape:'rest',next:'rest',amount:0};
 const index=track.findIndex(([end])=>end>relative);
 if(index<0)return {shape:'rest',next:'rest',amount:0};
 const [end,phoneme]=track[index],name=groups[phoneme]??'narrow';
 const next=groups[track[index+1]?.[1]]??'rest';
 const start=track[index-1]?.[0]??0;
 const lead=Math.min((end-start)*.43,next==='seal' ? .024 : .042);
 return {shape:name,next,amount:smooth(end-lead,end,relative)};
}

function mouthPath(c,x,up,down,lift){
 c.beginPath();
 c.moveTo(-x,lift*.18);
 c.bezierCurveTo(-x*.57,-up*.8,x*.33,-up*1.18,x,-lift);
 c.bezierCurveTo(x*.55,down*.94,-x*.28,down*1.27,-x,lift*.18);
 c.closePath();
}

function drawMouth(c,pose,viseme,mode){
 const from=shapes[viseme.shape],to=shapes[viseme.next];
 const [x,up,down,lift,teeth,tongue]=from.map((v,i)=>mix(v,to[i],viseme.amount));
 c.save();c.translate(...pose.center);c.rotate(pose.tilt);c.scale(...pose.scale);
 mouthPath(c,x,up,down,lift);
 c.fillStyle=mode==='opening'||mode==='yukira'?'#673c3e':'#502e3a';c.fill();
 if(down>1){
  c.save();c.clip();
  const cavity=c.createLinearGradient(0,-up,0,down);
  cavity.addColorStop(0,'#311e2b');cavity.addColorStop(1,'#9b555d');
  c.fillStyle=cavity;c.fillRect(-x-1,-up-1,x*2+2,up+down*1.5+2);
  if(teeth>.014){
   c.beginPath();c.moveTo(-x*.9,-up*.8);
   c.quadraticCurveTo(x*.07,-up*1.02,x*.95,-up*.53);
   c.lineTo(x*.7,up*.25+teeth*1.3);
   c.quadraticCurveTo(-x*.14,up*.1+teeth*1.03,-x*.9,0);
   c.fillStyle='rgba(255,235,221,'+Math.min(1,teeth*1.65)+')';c.fill();
  }
  if(tongue>.03){
   c.beginPath();c.ellipse(x*.11,down*.91,x*.64,down*.36,-.13,0,Math.PI*2);
   c.fillStyle='rgba(219,125,132,'+Math.min(.9,tongue*1.6)+')';c.fill();
  }
  c.restore();
 }
 c.restore();
}

export function layeredFace(renderer,mode,t,line){
 const atlas=renderer.reg.image(faceAsset.key);
 if(!atlas)return null;
 const pose=poses[mode],canvas=renderer.layeredFaceSurface??=renderer.makeSurface(512,512);
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,512,512);
 ctx.drawImage(atlas,pose.cel*512,0,512,512,0,0,512,512);
 drawMouth(ctx,pose,visemeTrack(t,mode,line),mode);
 return canvas;
}
