export function createCardInspection(seconds=5){
 let card=null,touched=0,suppressed=false,dismissed=null,script=null;
 const pointers=new Set();
 const api={
  seconds,
  select(cid,now){
   if(suppressed)return false;
   card=cid;touched=now;dismissed=script;
   return true;
  },
  touch(now){if(card!=null)touched=now;},
  hold(pointer,now){if(card!=null)pointers.add(pointer);api.touch(now);},
  release(pointer,now){if(pointers.delete(pointer))api.touch(now);},
  clear(){card=null;pointers.clear();},
  close(){api.clear();dismissed=script;},
  reset(){api.clear();dismissed=null;script=null;suppressed=false;},
  update({track,state,cutIn},sequence,exposed,now){
   const nextScript=state==='CARD_SELECTED'?track?.id??null:null;
   if(nextScript!==script){script=nextScript;dismissed=null;}
   suppressed=!!sequence||!!cutIn||!!track&&state!=='CARD_SELECTED';
   if(suppressed||card!=null&&!exposed.has(card))api.clear();
   if(card!=null&&!pointers.size&&now-touched>=api.seconds*1000)api.clear();
   if(suppressed)return null;
   if(card!=null)return card;
   return script!==dismissed&&exposed.has(track?.cid)?track.cid:null;
  }
 };
 return api;
}
