import {clamp,mix,smooth} from './timeline.mjs';
import {drawWristCel} from './wrist-cels.mjs';

const shape=(thumb,index,middle,ring,little,spread)=>({curl:[thumb,index,middle,ring,little],spread});

// Each digit keeps calibrated bone lengths. These are flexion weights, followed
// by knuckle spread. The names are shared by Replay and Rig Inspection.
export const handLibrary=Object.freeze({
 relaxed:shape(.43,.41,.49,.56,.62,.24),
 grip:shape(.75,.94,.96,.98,1,.02),
 approach:shape(.33,.34,.49,.61,.70,.23),
 select:shape(.55,.07,.81,.88,.93,.12),
 hud:shape(.51,.10,.66,.78,.87,.18),
 open:shape(.17,.09,.11,.17,.25,.61),
 activate:shape(.21,.13,.17,.24,.33,.46),
 confident:shape(.29,.14,.17,.30,.43,.53),
 tense:shape(.52,.23,.38,.56,.66,.31),
 recover:shape(.57,.69,.76,.81,.88,.12)
});

const poseTracks={
 y:[[0,'grip'],[.19,'approach'],[.37,'select'],[.51,'hud'],[.68,'relaxed'],[.87,'open'],[1,'activate'],[1.38,'confident'],[1.75,'relaxed']],
 a:[[0,'grip'],[.16,'approach'],[.29,'select'],[.49,'hud'],[.62,'tense'],[.82,'open'],[1,'confident'],[1.37,'tense'],[1.75,'recover']]
};
export function handKeyTimes(track){
 const release=track.sequence?.reveal??track.revealAt;
 return poseTracks[track.owner].map(([phase])=>phase<=1?
  mix(track.select,release,phase):release+(phase-1)*.88).filter(time=>time<track.poseEnd);
}
const lengths=[[15,11],[15,10,7],[16,12,8],[14,11,7],[12,9,6]];
const origins=[[28,-14],[54,-13],[58,-4],[55,5],[51,13]];
const baseAngles=[-.69,-.17,-.02,.11,.24];
const spreads=[-1.18,-.48,-.08,.27,.62];

export function sampleHand(track,time,attached,tension=0){
 const release=track.sequence?.reveal??track.revealAt;
 const phase=time<=release?clamp((time-track.select)/Math.max(.001,release-track.select)):
  1+clamp((time-release)/.88,0,.75);
 const keys=poseTracks[track.owner];
 const next=keys.findIndex(([at])=>at>phase);
 const [a,b]=next>0?[keys[next-1],keys[next]]:[keys.at(-1),keys.at(-1)];
 const u=a[0]===b[0]?0:smooth(a[0],b[0],phase);
 const begin=handLibrary[a[1]],end=handLibrary[b[1]];
 const active=clamp(attached);
 const stress=track.owner==='a'?clamp(tension)*smooth(.48,1.12,phase):0;
 return {
  name:u>.49?b[1]:a[1],phase,
  curl:begin.curl.map((v,i)=>mix(handLibrary.grip.curl[i],clamp(mix(v,end.curl[i],u)+stress*.19),active)),
  spread:mix(handLibrary.grip.spread,mix(begin.spread,end.spread,u)*(1-.32*stress),active)
 };
}

export function handGeometry(pose,wrist,palm,key){
 const dx=palm[0]-wrist[0],dy=palm[1]-wrist[1];
 const scale=Math.hypot(dx,dy)/43;
 const angle=Math.atan2(dy,dx),ux=Math.cos(angle),uy=Math.sin(angle);
 // Camera B observes the back of the glove. The thumb side switches in
 // projected hand space only. Character and vehicle transforms are untouched.
 const side=key[0]==='a'?1:-1;
 const project=([x,y])=>[wrist[0]+scale*(ux*x-uy*y*side),wrist[1]+scale*(uy*x+ux*y*side)];
 const digits=lengths.map((bones,i)=>{
  const joints=[origins[i]];
  let theta=baseAngles[i]+spreads[i]*pose.spread-pose.curl[i]*(i===0?-.64:.16);
  for(const [j,length] of bones.entries()){
   const [x,y]=joints.at(-1);
   theta+=pose.curl[i]*(i===0?.39:(j===0?.29:j===1?.95:1.20));
   joints.push([x+Math.cos(theta)*length,y+Math.sin(theta)*length]);
  }
  return {local:joints,world:joints.map(project)};
 });
 return {wrist,palm,angle,side,scale,pose,digits};
}

const glove={
 y:{dark:'#191c29',mid:'#414b5c',light:'#777f8b',trim:'#a3abb5',accent:'#c32745',skin:'#cb8d80',litSkin:'#efb798'},
 a:{dark:'#16121e',mid:'#3c314b',light:'#766087',trim:'#84718f',accent:'#893bd2',skin:'#775765',litSkin:'#c58a80'}
};

export function drawArticulatedHand(ctx,hand,owner,atlas){
 if(hand.cel&&atlas){drawWristCel(ctx,hand,atlas);return;}
 const colors=glove[owner];
 ctx.save();
 ctx.translate(...hand.wrist);
 ctx.rotate(hand.angle);ctx.scale(hand.scale,hand.scale*hand.side);
 for(const i of [4,3,2,1,0]){
  const points=hand.digits[i].local;
  const width=i===0?14:i===4?9.3:11.1;
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let j=0;j<points.length-1;j++){
   const [x,y]=points[j],[a,b]=points[j+1];
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);
   ctx.lineWidth=width-j*1.55;
   ctx.strokeStyle=colors.dark;ctx.stroke();
   const tip=j===points.length-2;
   ctx.beginPath();ctx.moveTo(tip?mix(x,a,.14):x,tip?mix(y,b,.14):y);ctx.lineTo(a,b);
   ctx.lineWidth=(width-j*1.55)*.73;
   ctx.strokeStyle=tip?colors.skin:colors.mid;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x,y-1.4);ctx.lineTo(a,b-1.4);
   ctx.lineWidth=(width-j*1.55)*.28;
   ctx.strokeStyle=tip?colors.litSkin:colors.light;ctx.stroke();
  }
 }
 ctx.beginPath();
 ctx.moveTo(-8,-11);ctx.quadraticCurveTo(7,-15,21,-15);
 ctx.bezierCurveTo(33,-20,49,-19,55,-14);
 ctx.quadraticCurveTo(61,-5,54,14);
 ctx.bezierCurveTo(45,18,38,18,30,16);
 ctx.quadraticCurveTo(9,13,-8,11);ctx.closePath();
 const shade=ctx.createLinearGradient(0,-20,0,21);
 shade.addColorStop(0,colors.light);shade.addColorStop(.45,colors.mid);shade.addColorStop(1,colors.dark);
 ctx.fillStyle=shade;ctx.fill();
 ctx.lineWidth=1.9;ctx.strokeStyle=colors.dark;ctx.stroke();
 ctx.beginPath();ctx.moveTo(11,-13);ctx.lineTo(15,-14);ctx.lineTo(14,12);ctx.lineTo(9,11);ctx.closePath();
 ctx.fillStyle=colors.trim;ctx.fill();
 ctx.beginPath();ctx.moveTo(34,-12);ctx.quadraticCurveTo(47,-17,54,-12);
 ctx.lineWidth=2.4;ctx.strokeStyle=colors.accent;ctx.stroke();
 ctx.restore();
}
