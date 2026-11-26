import {W,box,label,panel,path} from './canvas-art.mjs';
import {clamp,smooth} from './timeline.mjs';
import {voicePoses} from './voice-poses.mjs';

const actionKinds=new Set(['spell','trap','handtrap','effect','normal','special','synchro']);

export function speakingFrame(line,t,frames){
 if(!line||t<line.at||t>=line.end)return frames[0];
 const track=voicePoses.get(Math.round(line.at*1000));
 if(track){
  const phoneme=track.find(row=>row[0]>t-line.at)?.[1];
  if(!phoneme||['pau','m','b','p'].includes(phoneme))return frames[0];
  if(['aa','ae','ah','ay','aw','ao'].includes(phoneme))return frames[2];
  if(['uw','ow','uh','oy','w'].includes(phoneme))return frames[3];
  return frames[1];
 }
 const letters=line.text.toLowerCase().replace(/[’']/g,'');
 const index=Math.floor(clamp((t-line.at)/(line.end-line.at))*letters.length);
 const ch=letters[index]??' ';
 const next=letters[index+1]??' ';
 if(/[ .,!?:;bmp]/.test(ch))return frames[0];
 if(/[ou]/.test(ch))return frames[3];
 if(/[aeiy]/.test(ch))return frames[2];
 return /[aeiou]/.test(next)?frames[1]:frames[0];
}

export function portraitCue(m){
 if(m.city||m.login||(m.t>=36&&m.t<51.3))return null;
 const line=m.dialogue,who=line?.speaker?.toUpperCase(),cue=m.cue;
 if(cue&&actionKinds.has(cue.kind)&&!m.ending){
  const age=m.t-cue.at;
  const owner=cue.owner;
  const window=cue.kind==='handtrap'?2.45:2.15;
  const opacity=smooth(-.45,-.10,age)*(1-smooth(window-.5,window,age));
  if(opacity>.008){
   const spoken=owner==='y'?who==='YUKIRA':who==='AGONI';
   const frames=owner==='y'?[0,1,2,5]:m.state.deck<18?[4,1,2,4]:[0,1,2,4];
   const silent=smooth(.25,.55,age)>0&&age<1.2?frames[1]:frames[0];
   const frame=spoken?speakingFrame(line,m.t,frames):silent;
   return {owner,pose:cue.kind==='handtrap'?'interrupt':cue.kind==='synchro'?'chant':'activation',opacity,frame,age:age+.45,line};
  }
 }
 if(who!=='YUKIRA'&&who!=='AGONI')return null;
 const owner=who==='YUKIRA'?'y':'a';
 const {at,end}=line;
 const age=m.t-at;
 let pose='dialogue';
 if(m.t<59.3&&m.t>=51.3)pose='teleport';
 else if(m.ending)return null;
 else if(m.sequence&&owner==='y'&&m.t<m.sequence.summon+.25)pose='chant';
 else if(owner==='a'&&(m.cold||m.state.failed))pose='fear';
 else if(owner==='a'&&m.state.deck<=2)pose='realization';
 else if(cue?.owner===owner&&cue.kind==='handtrap')pose='interrupt';
 else if(cue?.owner===owner&&cue.kind!=='private')pose='activation';
 else if(owner==='y'&&!m.ending&&m.t<135)return null;
 else if(owner==='a'&&m.t>75&&m.t<135)return null;
 const grace=.38;
 const opacity=smooth(0,.24,age)*(1-smooth(end-grace,end,m.t));
 if(opacity<.008)return null;
 let frame;
 if(owner==='y'){
  frame=speakingFrame(line,m.t,pose==='chant'?[0,3,2,5]:[0,1,2,5]);
  if(frame===0&&age>.45&&age%2.85>2.71)frame=4;
 }else{
  const anxious=m.state.deck<18;
  const frames=pose==='fear'?[4,2,3,3]:pose==='realization'?[5,4,2,4]:anxious?[4,1,2,4]:[0,1,2,4];
  frame=speakingFrame(line,m.t,frames);
 }
 return {owner,pose,opacity,frame,age,line};
}

export function reactionCue(m){
 if(m.city||m.ending||m.cue?.kind!=='handtrap'||m.cue.owner!=='a')return null;
 const age=m.t-m.cue.at;
 const opacity=smooth(.86,1.21,age)*(1-smooth(2.1,2.72,age));
 if(opacity<.008)return null;
 return {owner:'y',pose:'reaction',opacity,frame:age<1.63?4:0,age:age-.86};
}

function portraitGeometry(v){
 return [
  [v.x,v.y],[v.x+v.sign*v.w,v.y],
  [v.x+v.sign*(v.w-82),v.y+v.h],[v.x,v.y+v.h]
 ];
}

export function drawPortrait(renderer,m){
 const v=portraitCue(m);
 renderer.lastPortrait=v;
 const reaction=reactionCue(m);
 renderer.lastReaction=reaction;
 if(v)drawCutIn(renderer,v);
 if(reaction)drawCutIn(renderer,reaction);
}

function drawCutIn(renderer,v){
 const {owner,pose,opacity,age,frame}=v;
 const cutKey=owner==='y'?'yukira-cutin':'agoni-cutin';
 if(!renderer.reg.image(cutKey))return;
 const c=renderer.c,left=owner==='y',sign=left?1:-1;
 const hue=left?'#65ecff':'#d493ff',bright=left?'#c5f8ff':'#f1d5ff';
 const teleport=pose==='teleport',hero=pose==='chant';
 const reaction=pose==='reaction';
 const width=reaction?345:teleport?525:hero?421:480;
 const height=reaction?163:teleport?257:hero?374:410;
 const edge=(left?0:W)-sign*(56*(1-opacity));
 const y=reaction?378:teleport?317:hero?234:242;
 const panelPoints=portraitGeometry({x:edge,y,w:width,h:height,sign});
 c.save();c.globalAlpha*=opacity;
 const g=c.createLinearGradient(edge,y,edge+sign*width,y);
 g.addColorStop(0,left?'#102e48e5':'#311c45ed');g.addColorStop(1,'#0b142cee');
 path(c,panelPoints,g);
 c.save();
 c.beginPath();panelPoints.forEach(([x,yy],i)=>i?c.lineTo(x,yy):c.moveTo(x,yy));c.closePath();c.clip();
 renderer.light(edge+sign*width*.56,y+height*.44,270,hue,.34);
 for(let i=0;i<6;i++){
  const shift=((age*80+i*93)%440)*sign;
  path(c,[[edge+shift,y],[edge+shift-135*sign,y+height]],hue+'25',i%3===0?5:1.2);
 }
 const imageHeight=reaction?477:teleport?542:height*1.065;
 const x=edge+sign*width*.49;
 const offset=Math.sin(age*3.4)*1.35+6*(1-opacity);
 if(teleport){
  renderer.atlas(cutKey,frame,x,y+height+187+offset,imageHeight,1);
  const conceal=c.createLinearGradient(0,y,0,y+height);
  conceal.addColorStop(0,'#030c1bd4');conceal.addColorStop(.59,'#081c36af');conceal.addColorStop(1,'#122b5d22');
  box(c,edge,y,width,height,conceal);
 }else if(reaction){
  renderer.atlas(cutKey,frame,x-83,y+418+offset,imageHeight,1);
 }else{
  renderer.atlas(cutKey,frame,x,y+height+offset,imageHeight,1);
 }
 c.restore();
 path(c,[panelPoints[1],panelPoints[2]],hue+'43',13);
 path(c,[panelPoints[1],panelPoints[2]],hue,2.5);
 const tabX=left?edge+21:edge-width+96;
 panel(c,tabX,y+height-6,Math.min(294,width-100),39,hue,left?'#061928f4':'#170d27f4');
 label(c,left?'YUKIRA FUZINSKI':'AGONI',tabX+15,y+height+13,19,bright,'left',800);
 c.restore();
}
