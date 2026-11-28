import {W,H,TAU,box,path,oval,label,panel,gradient,random} from './canvas-art.mjs';
import {clamp,mix,smooth} from './timeline.mjs';
import {artworkRect} from './duel-choreography.mjs';
import {center} from './duel-composition.mjs';

const motifs={
 regal:{rgb:'#ffce77',dark:'#251a26',subtitle:'FLEUR'},
 celestial:{rgb:'#dfadff',dark:'#201732',subtitle:'HARMONIC RESONANCE'},
 machine:{rgb:'#87ecff',dark:'#101d31',subtitle:'KINETIC DRIVE'},
 dragon:{rgb:'#ff7291',dark:'#2d1427',subtitle:'CRIMSON RESONANCE'},
 halo:{rgb:'#ffe4a7',dark:'#211d32',subtitle:'ARC LIGHT'},
 ice:{rgb:'#a0e8ff',dark:'#101a38',subtitle:'ICE BARRIER'}
};

export function worldProfile(card){
 switch(card.animationProfile){
 case 'regal': return {lateral:-2.55,longitudinal:-5,elevation:.63};
 case 'celestial':return {lateral:3.78,longitudinal:-5.32,elevation:2.14};
 case 'machine':return {lateral:1.48,longitudinal:-1.75,elevation:.25};
 case 'dragon':return {lateral:-2.35,longitudinal:-10.5,elevation:2.8};
 case 'halo':return {lateral:1.58,longitudinal:-8,elevation:2.73};
 case 'ice':return {lateral:3.78,longitudinal:-14.5,elevation:2.8};
 case 'creature':return {lateral:-1.4,longitudinal:-2,elevation:.12};
 default:return {lateral:card.field.lateral*.84,longitudinal:-Math.min(3.8,card.field.longitudinal*.62),elevation:.18};
 }
}

export function formationHeight(card,pos){
 const scale={regal:1.32,celestial:1.47,machine:1.28,dragon:1.38,halo:1.24,ice:1.35};
 return card.scaleH*162*pos.s*(scale[card.animationProfile]??1.12);
}

export function summonArt(renderer,event,m){
 const c=renderer.c,age=m.t-event.at+3.1,revival=event.source==='Graveyard';
 for(const [index,cid] of event.cards.entries()){
  const card=renderer.reg.resolve(cid),profile=worldProfile(card);
  const final=renderer.monsterSlot(m,card,'y');
  const gate=revival?renderer.project('y',profile.lateral,profile.longitudinal,0,m):
   renderer.project('y',event.cards.length===1?1.75:index===0?.76:-1.66,2.75,0,m);
  if(!gate.visible)continue;
  const hue=revival?'#cea9f5':'#87eaff';
  const display=revival?null:renderer.revealPosition(m,'y',event.cards.length>1?(index===0?.9:-.9):0);
  const s=gate.s,h=display?.height??210*s,cardX=display?.x??gate.x,cardY=display?.y??gate.y-h*.67;
  const radius=(event.cards.length>1?83:112)*s*smooth(0,.58,age);
  const flip=Math.PI*(1-smooth(.82,1.7,age));
  const reveal=smooth(revival?1.34:1.86,3.63,age);
  const opacity=1-smooth(3.5,4.04,age);
  renderer.circle(gate.x,gate.y,radius,m,hue,opacity);
  if(!revival&&age>.5&&age<3.2){
   const cardAlpha=smooth(.5,.73,age)*(1-smooth(2.03,3.14,age));
   const flash=smooth(1.7,1.98,age)*(1-smooth(2.12,2.97,age));
   renderer.light(cardX,cardY-h*.087,h*.6,hue,flash*.8);
   renderer.card(cid,cardX,cardY,h,Math.cos(flip),flip>Math.PI/2,cardAlpha,smooth(1.96,2.48,age));
   if(age>2.05)debris(c,cardX,cardY-15*s,age-2.05,56*s,hue,22);
  }
  if(reveal>0){
   const travel=smooth(2.67,4.02,age);
   const h1=mix(29,formationHeight(card,{s:mix(s,final.s,travel)}),reveal);
   const artworkY=revival?gate.y:cardY-h*.087;
   const start=mix(artworkY+h1*.57,gate.y,reveal);
   const destination=final.visible?final:gate;
   c.save();
   if(reveal<.86){
    c.beginPath();
    c.ellipse(revival?gate.x:cardX,artworkY,18*s+reveal*h1*1.03,26*s+reveal*h1*1.21,0,0,TAU);
    c.clip();
   }
   renderer.monster(cid,{x:mix(revival?gate.x:cardX,destination.x,travel),y:mix(start,destination.y,travel)},m,h1,smooth(0,.25,reveal));
   c.restore();
   if(!revival&&reveal<.67)renderer.light(cardX,artworkY,94*s,hue,(1-reveal)*.58);
  }
  if(age>3&&event.cards.length===1)
   renderer.stats(cid,clamp(gate.x,210,W-210),Math.min(785,gate.y+53),.78);
 }
}

function debris(c,x,y,age,r,color,n){
 const u=clamp(age/1.4);
 if(u>=1)return;
 c.save();
 c.globalAlpha*=1-u;
 for(let i=0;i<n;i++){
  const angle=random(i*17)*TAU,v=.2+random(i+27)*1.7;
  const xx=x+Math.cos(angle)*age*r*v,yy=y+Math.sin(angle)*age*r*v-random(i+11)*age*35;
  box(c,xx,yy,2+random(i*7)*4,2+random(i*9)*5,color);
 }
 c.restore();
}

function bossAura(renderer,m,motif,accent,progress,front){
 const c=renderer.c,n=m.quality==='low'?25:52,t=m.t;
 const x=790,y=440,attack=front?.63:1;
 c.save();c.globalAlpha*=attack*progress;
 for(let i=0;i<n;i++){
  const a=TAU*random(i*21)+t*(i%3?.14:-.22);
  const r=187+(random(i*61)*410+t*29)%460;
  const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.65;
  const size=2+random(i*31)*9;
  c.globalAlpha=progress*attack*(.21+.57*random(i+47));
  if(motif==='regal'){
   oval(c,xx,yy,size*1.2,size*.45,i%4===0?'#fff0bb':accent,0,a);
  }else if(motif==='machine'){
   path(c,[[xx-size*3,yy+size],[xx,yy]],i%3===0?'#d2f5ff':accent,Math.min(3,size*.42));
  }else if(motif==='ice'){
   path(c,[[xx,yy-size*3],[xx+size*.7,yy],[xx,yy+size*1.6],[xx-size*.7,yy]],accent);
  }else if(motif==='celestial'){
   renderer.star(xx,yy,size*(i%4===0?1.3:.62),accent);
  }else if(motif==='dragon'){
   path(c,[[xx,yy],[xx-size*2,yy-size],[xx-size,yy-size*2.1]],accent,1.8);
  }else{
   oval(c,xx,yy,size*.5,size,i%3?'#fff4d0':accent,1.1,a);
  }
 }
 c.restore();
}

export function drawSynchro(renderer,m){
 const c=renderer.c,s=m.sequence,card=renderer.reg.resolve(s.id);
 const ref=motifs[s.motif]??motifs.celestial;
 const age=m.t-s.from,length=s.summon-s.from,phase=clamp(age/length);
 const exit=smooth(s.end-.76,s.end,m.t),enter=smooth(0,.48,age);
 const hero=smooth(s.summon-.52,s.summon+1.03,m.t);
 c.save();
 c.globalAlpha*=enter*(1-exit);
 box(c,0,0,W,H,gradient(c,0,H,[[0,'#060e1b'],[.56,hero>.45?ref.dark:'#112c33'],[1,'#050b16']]));
 const accent=ref.rgb;
 renderer.light(795,460,660,hero>.45?accent:'#5cf6ac',.29);
 const streaks=m.quality==='low'?17:33;
 const stream=smooth(.18,.52,phase)*(1-.52*hero);
 for(let i=0;i<streaks;i++){
  const a=random(i*19)*TAU,b=240+((age*184+random(i*72)*906)%620);
  const x=800+Math.cos(a)*b,y=456+Math.sin(a)*b*.77;
  const d=25+random(i*43)*154*stream;
  path(c,[[x,y],[x+Math.cos(a)*d,y+Math.sin(a)*d*.77]],i%3?accent+'46':'#99ffdb6a',1+random(i*61)*2);
 }
 const materialFade=1-smooth(.24,.5,phase);
 if(materialFade>.01&&s.materials.length){
  for(let i=0;i<s.materials.length;i++){
   const cid=s.materials[i],u=smooth(.10,.49,phase),x=mix(445+i*710,800,u),y=mix(646,478,u);
   renderer.monster(cid,{x,y},m,267*(1-u*.8),materialFade);
   if(phase<.33){
    panel(c,x-148,704,296,48,i===0?'#8affc4':'#cae5ef');
    label(c,renderer.reg.resolve(cid).name,x,728,18,'#e1f6fb','center');
   }
   renderer.light(x,y-80,160,i===0?'#6effbe':'#c8f8ff',smooth(.17,.3,phase)*materialFade);
  }
 }
 if(s.method==='effect-treated-as-synchro'){
  label(c,'CRIMSON DRAGON  /  LEVEL TRANSFER',800,183,23,'#d4e6f0','center');
 }else{
  const tuning=smooth(.13,.33,phase)*(1-smooth(.69,.99,phase));
  if(tuning>.01){
   c.save();c.globalAlpha*=tuning;
   for(let i=0;i<s.rings;i++){
    const y=330+i*41+Math.sin(age*3+i)*13,rx=213+i*9,tilt=Math.sin(age*1.3+i*.56)*.14;
    oval(c,800,y,rx,62,'#9effc5',3.2,tilt);
    oval(c,800,y,rx-17,47,'#f0fff4',1.15,tilt);
    oval(c,800,y,rx+19,74,'#38d577',1.2,tilt);
   }
   const pull=smooth(.32,.66,phase);
   for(let i=0;i<s.stars;i++){
    const a=i*TAU/Math.max(1,s.stars)+age*1.72,r=mix(410,72,pull);
    const x=800+Math.cos(a)*r,y=456+Math.sin(a)*r*.59;
    renderer.light(x,y,43,'#faffd2',.55);
    renderer.star(x,y,16-(pull*5),'#f6ffe0');
   }
   label(c,s.rings+' + '+s.stars+'   →   '+card.stats.level,800,155,32,'#c5ffdc','center',700);
   c.restore();
  }
 }
 const portal=smooth(.43,.76,phase)*(1-smooth(.2,.94,hero));
 const passage=435*portal;
 if(portal>.02){
  renderer.light(800,468,passage*1.16,'#aeffca',portal*.65);
  for(let i=0;i<5;i++)oval(c,800,459,passage*(1-i*.073),passage*(.72-i*.051),i%2?'#baffd7':'#52df91',i===0?5.4:1.65,i*.04);
  c.save();c.globalAlpha*=portal;
  for(let n=0;n<24;n++){
   const a=n*TAU/24+age*.39;
   const x=800+Math.cos(a)*passage,y=459+Math.sin(a)*passage*.72;
   path(c,[[x,y],[800+Math.cos(a)*passage*.91,459+Math.sin(a)*passage*.66]],n%3?'#6bffa6':'#e8fff5',n%3?1.3:2.7);
  }
  c.restore();
 }
 const converging=smooth(.42,.67,phase)*(1-smooth(.83,1,phase));
 if(converging>.01){
  const pull=smooth(.44,.855,phase),count=m.quality==='low'?14:32;
  c.save();c.globalAlpha*=converging*.8;
  for(let i=0;i<count;i++){
   const a=i*TAU/count+age*.62;
   const r=mix(640,60,pull)*( .58+random(i*15)*.42);
   const d=45+random(i*5+3)*230;
   const endX=800+Math.cos(a)*r,endY=446+Math.sin(a)*r*.69;
   const midX=800+Math.cos(a-.06)*(r+d*.42),midY=446+Math.sin(a-.06)*(r+d*.42)*.69;
   const rearX=800+Math.cos(a-.17)*(r+d),rearY=446+Math.sin(a-.17)*(r+d)*.69;
   path(c,[[rearX,rearY],[midX,midY],[endX,endY]],i%3?'#abf7c5b3':accent+'ad',i%3?1.2:2.6);
  }
  renderer.light(800,446,100+80*pull,'#aaffcf',pull*.74);
  c.restore();
 }
 const cardAlpha=smooth(s.reveal,s.reveal+.28,m.t)*(1-smooth(s.summon-.38,s.summon+.57,m.t));
 const handTravel=m.release?smooth(s.reveal,s.reveal+.49,m.t):1;
 const cardY=mix(m.release?.y??433,433,handTravel);
 const cardH=mix(28,424,handTravel);
 const cardX=mix(m.release?.x??800,800,handTravel);
 const front=renderer.reg.front(s.id),cardW=cardH*(front?front.width/front.height:59/86);
 const artwork=m.composition?center(artworkRect(s.id,{x:cardX-cardW/2,y:cardY-cardH/2,w:cardW,h:cardH})):
  {x:cardX,y:cardY-cardH*.087};
 const landing=m.composition?m.formationManager.lookup(m,s.id,'y','monster',s.end+.01):null;
 const depart=landing?smooth(s.end-1.62,s.end,m.t):0;
 if(cardAlpha>.01){
  const spin=Math.PI*(1-smooth(s.reveal,s.reveal+.78,m.t));
  renderer.light(artwork.x,m.composition?artwork.y:cardY-42,181,accent,.61*smooth(s.reveal+.8,s.summon-.3,m.t));
  renderer.card(s.id,cardX,cardY,cardH,Math.cos(spin),spin>Math.PI/2,cardAlpha,smooth(s.summon-.82,s.summon-.23,m.t));
 }
 if(hero>0){
  const air=hero*(1-exit);
  const burst=smooth(s.summon-.14,s.summon+.16,m.t)*(1-smooth(s.summon+.18,s.summon+.81,m.t));
  if(burst>.01){
   renderer.light(800,420,500,accent,.85*burst);
   c.save();c.globalAlpha*=burst;
   const pulse=smooth(s.summon-.14,s.summon+.82,m.t);
   oval(c,800,421,70+pulse*660,55+pulse*424,'#effff0',1+4*(1-pulse));
   c.restore();
  }
  c.save();c.globalAlpha*=air*.45;
  for(let i=0;i<4;i++){
   const v=i/4,rx=310+i*53;
   oval(c,799,541-i*25,rx,69+i*21,accent,i===0?2.5:1.1,(v-.5)*.24);
  }
  if(s.motif==='regal'){
   for(const sign of [-1,1])for(let i=0;i<5;i++){
    const x=809+sign*(225+i*42),y=584-i*54;
    path(c,[[x+sign*81,y-98],[x,y],[x-sign*27,y+91]],i%2?'#f8cb7749':'#f8cb7729',2);
   }
  }
  c.restore();
  const im=renderer.reg.hologram(s.id),b=card.alphaBounds??(im?[0,0,im.width,im.height]:null);
  const aspect=b?(b[2]-b[0])/(b[3]-b[1]):1;
  const tall=m.composition?(card.cinematicScale?.heroHeightFraction??.82)*H:728;
  const heroHeight=mix(m.composition?13:50,Math.min(tall,1410/aspect),hero);
  const height=mix(heroHeight,landing?.height??heroHeight,depart);
  const heroX=mix(mix(artwork.x,810,hero),landing?.pos.x??810,depart);
  const heroY=mix(mix(artwork.y+heroHeight*(m.composition?.52:.56),767,hero),landing?.pos.y??767,depart);
  bossAura(renderer,m,s.motif,accent,hero,false);
  c.save();
  if(hero<.78){
   c.beginPath();
   c.ellipse(artwork.x,artwork.y,28+hero*height*1.16,35+hero*height*1.39,0,0,TAU);
   c.clip();
  }
  if(landing&&depart>0)c.globalAlpha=1;
  renderer.monster(s.id,{x:heroX,y:heroY},m,height,hero);
  c.restore();
  bossAura(renderer,m,s.motif,accent,hero*.48,true);
  debris(c,cardX,cardY-34,m.t-s.summon+.52,170,accent,44);
  if(hero>.62)renderer.stats(s.id,1302,171,.97);
 }
 panel(c,62,53,292,77,accent,'#091522bd');
 label(c,'SYNCHRO SUMMON',81,80,22,'#f1f7fa');
 label(c,ref.subtitle,81,109,14,accent);
 c.restore();
}
