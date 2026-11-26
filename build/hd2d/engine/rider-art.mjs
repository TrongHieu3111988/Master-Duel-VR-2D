import {path,oval} from './canvas-art.mjs';
import {smooth} from './timeline.mjs';

// The contact points are measured in each 512 px combined rider/bike cel.
const wheelContacts={
 y:[[244,496],[238,495],[242,495],[260,495],[267,494],[275,495]],
 a:[[240,496],[237,496],[246,496],[255,491],[232,468],[266,474]]
};
export function drawRider(renderer,m,owner,pos) {
 const c=renderer.c,bend=m.route.curve;
 const rear=m.view.rear;
 const age=m.cue?.owner===owner&&m.cue.kind!=='private'?m.t-m.cue.at:-10;
 const action=age>=-.4&&age<2.2;
 const tension=owner==='a'&&m.state.deck<=4;
 const lean=!m.ending?smooth(.13,.81,Math.abs(bend)):0;
 const frame=rear?3:action?(owner==='y'&&age>.42?2:1):lean>.59?((bend>0)===(owner==='y')?4:5):tension?2:0;
 const height=(owner==='y'?397:365)*pos.s;
 const tint=owner==='y'?'#40cede':'#b283fa';
 const key=owner==='y'?'yukira-riding':'agoni-riding';
 const contact=wheelContacts[owner][frame];
 const speed=m.route.speed,moving=smooth(0,22,speed);
 const bump=Math.sin(m.route.distance*.39)*moving;
 const drive=rear?1:-1;
 const arc=(frame===4||frame===5)?1-lean:lean;
 const steer=(!action&&!rear?bend*arc*.068:0);
 renderer.light(pos.x-drive*66*pos.s,pos.y-1,112*pos.s,tint,.23);
 oval(c,pos.x-53*pos.s,pos.y-1,171*pos.s,15*pos.s,'#050a12b0');
 oval(c,pos.x-30*pos.s,pos.y+3,115*pos.s,7*pos.s,'#04091195');
 if(moving>.15) {
  for(let i=0;i<3;i++) {
   const off=(m.route.distance*.7+i*35)%100;
   path(c,[[pos.x+drive*(67+off)*pos.s,pos.y+3+2*i],[pos.x+drive*(112+off)*pos.s,pos.y+11+2*i]],i===0?tint:'#b9e8f333',(2-i*.5)*pos.s);
  }
 }
 c.save();
 c.translate(pos.x,pos.y);
 c.transform(1,0,steer,1+bump*.004,0,0);
 renderer.atlas(key,frame,0,0,height,1,contact);
 c.restore();
 if(m.hud!==false&&!m.sequence&&!m.ending&&!m.cold&&m.t>=renderer.e.shots[20].end) {
  const hand=owner==='y'?m.state.hand:[null,null,null],s=pos.s;
  const x=pos.x+(rear?-22:75)*s,y=pos.y-height*.74,w=78*s;
  c.save();
  c.globalAlpha=.78;
  path(c,[[x-w*.5,y+15*s],[x-w*.44,y-14*s],[x+w*.52,y-14*s],[x+w*.47,y+15*s]],'#071a25d0');
  path(c,[[x-w*.5,y+15*s],[x-w*.44,y-14*s],[x+w*.52,y-14*s]],tint,1.2*s);
  for(let i=0;i<Math.min(5,hand.length);i++){
   renderer.card(hand[i],x+(-29+i*14)*s,y,17*s,1,owner==='a');
  }
  path(c,[[x+w*.22,y+22*s],[x+w*.49,y+22*s],[x+w*.49,y+30*s],[x+w*.22,y+30*s]],'#101b31');
  path(c,[[x+w*.22,y+22*s],[x+w*.49,y+22*s]],tint,s);
  c.restore();
 }
}
