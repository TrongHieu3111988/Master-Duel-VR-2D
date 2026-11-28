import {W,H,label,oval,path} from './canvas-art.mjs';
import {armGuards} from './left-hand.mjs';
import {overlap,rect} from './duel-composition.mjs';
import {smooth} from './timeline.mjs';

export function fieldCueAt(m,history){
 if(m.workshop)return null;
 return history.findLast(row=>row.at<=m.t&&m.t<row.at+1.34&&row.cid&&
  /Summon|Graveyard|Banished|Destroyed/.test(row.kind)&&!(row.kind==='Sent to Graveyard'&&row.owner==='a'));
}

export function drawFieldCue(renderer,m){
 const event=m.fieldCue;
 if(!event)return;
 const {c}=renderer,age=m.t-event.at;
 const material=m.formationManager.lookup(m,event.cid,event.owner,'monster',event.at+.008)
  ??m.formationManager.lookup(m,event.cid,event.owner,'monster',event.at-.008);
 if(!material?.pos.visible)return;
 const {pos,height}=material,color=event.owner==='a'?'#efacff':'#9bfaff';
 const gone=/Graveyard|Banished|Destroyed/.test(event.kind),radius=height*(.22+.24*age);
 const title=gone?(event.kind==='Banished'?'BANISHED':'TO GRAVEYARD'):'ON FIELD';
 const x=Math.min(W*.79,Math.max(W*.213,pos.x)),y=Math.min(H*.66,Math.max(H*.23,pos.y+18));
 const zone=rect((x-83)/W,(y-15)/H,166/W,32/H);
 const blocked=[...m.composition.hull,...armGuards(m.hands),...(m.presentation.reveal?[m.presentation.reveal.face]:[])];
 c.save();
 c.globalAlpha*=smooth(0,.18,age)*(1-smooth(.83,1.34,age));
 oval(c,pos.x,pos.y,radius,radius*.27,color,2.6);
 if(!blocked.some(b=>overlap(b,zone)>0)){
  c.fillStyle='#071829e7';c.fillRect(x-82,y-15,164,29);
  path(c,[[x-82,y+14],[x+82,y+14]],color,1.5);
  label(c,title,x,y+5,16,color,'center');
 }
 c.restore();
}
