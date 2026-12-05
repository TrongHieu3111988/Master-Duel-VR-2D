import {clamp} from './timeline.mjs';

const stallMs=420;
const maximumStep=.30;
const maximumLead=.40;
const audioLease=.34;

// The browser audio thread can enforce this deadline while JS and drawing are
// stalled. The original mix remains a single streaming media element.
export function presentationAudioGate(audio,AudioContext=globalThis.AudioContext??globalThis.webkitAudioContext){
 let context,gain,until=0,leaseMediaTime=0,leaseSpeed=1,deadline=0;
 const resume=()=>{if(context&&context.state!=='running'&&context.state!=='closed')context.resume().catch(()=>{});};
 return {
  resume,
  unlock(){
   if(!AudioContext)return;
   if(!context){
    try{
     context=new AudioContext();
     gain=context.createGain();
     gain.gain.value=0;
     gain.connect(context.destination);
     context.createMediaElementSource(audio).connect(gain);
    }catch{
     context?.close().catch(()=>{});
     context=null;gain=null;
    }
   }
   resume();
  },
  refresh(inaudibleBefore){
   if(!gain||context.state!=='running')return;
   const now=context.currentTime;
   const delay=Math.max(0,(inaudibleBefore-audio.currentTime)/audio.playbackRate);
   if(delay>=audioLease)return;
   deadline=now+audioLease;
   const level=gain.gain;
   level.cancelScheduledValues(now);
   level.setValueAtTime(delay>0?0:1,now);
   level.setValueAtTime(1,now+delay);
   // Keep level flat before the last 12 ms of the lease.
   level.setValueAtTime(1,Math.max(now+delay,deadline-.012));
   level.linearRampToValueAtTime(0,deadline);
   until=now;
   leaseMediaTime=audio.currentTime;
   leaseSpeed=audio.playbackRate;
  },
  close(){
   if(!gain)return null;
   const now=context.currentTime;
   const possibleAudioEnd=leaseMediaTime+Math.max(0,Math.min(deadline,now)-until)*leaseSpeed;
   gain.gain.cancelScheduledValues(now);
   gain.gain.setValueAtTime(0,now);
   until=deadline=now;
   return Math.min(audio.currentTime,possibleAudioEnd);
  },
  get state(){return context?.state??'direct';}
 };
}

export function replayClock(timeline,audio,track,end,{boundaries=[],gate=presentationAudioGate(audio)}={}){
 let pending=null,blocked=false,suspended=false,following=false,active=false,enabled=true;
 let source='paused',lastTick=null,lastPresented=null,recovery=null,bufferSince=null,suppressUntil=0;
 let nextBoundary=0;
 const position=time=>Math.max(0,time-track.shift);
 const inTrack=()=>timeline.time>=track.start&&timeline.time<track.end;
 const canFollow=()=>active&&enabled&&!suspended&&timeline.playing&&inTrack()&&!audio.error&&!blocked&&!audio.ended;
 const align=()=>{if(!audio.error)audio.currentTime=position(timeline.time);};
 const resetBoundaries=()=>{nextBoundary=boundaries.findIndex(at=>at>timeline.time);};
 const closeAudio=()=>{
  const heard=gate.close();
  if(!audio.paused)audio.pause();
  following=false;
  return heard;
 };

 function follow(){
  if(!following){
   align();
   following=true;
  }
  if(audio.playbackRate!==timeline.speed)audio.playbackRate=timeline.speed;
  if(audio.paused&&!pending){
   const play=audio.play();
   pending=Promise.resolve(play).catch(error=>{
    if(error.name!=='AbortError')blocked=true;
   }).finally(()=>{pending=null;});
  }
 }

 function sync({playing=active,audible=enabled,seek=false,retry=false,hidden=suspended}={}){
  const foreground=suspended&&!hidden;
  const changed=playing!==active||audible!==enabled||hidden!==suspended||!timeline.playing;
  active=playing;enabled=audible;suspended=hidden;
  if(retry){
   blocked=false;
   if(enabled&&!suspended)gate.unlock();
  }else if(foreground&&enabled)gate.resume?.();
  if(changed||seek){
   lastTick=null;recovery=null;bufferSince=null;
  }
  if(seek){
   closeAudio();
   suppressUntil=0;lastPresented=null;
   resetBoundaries();
   align();
   following=canFollow();
  }
  if(canFollow())follow();
  else if(following||!audio.paused){
   const heard=closeAudio();
   if(!seek&&heard!==null)suppressUntil=Math.max(suppressUntil,heard);
   align();
  }
  if(!timeline.playing||suspended)source=suspended?'hidden':'paused';
 }

 function tick(now){
  if(!active||!timeline.playing||suspended)return {time:timeline.time};
  const elapsed=lastTick===null?0:Math.max(0,now-lastTick);
  lastTick=now;
  const media=canFollow();
  const mediaReady=media&&following&&!audio.paused&&audio.readyState>=2&&!audio.seeking;
  const lead=audio.currentTime+track.shift-timeline.time;
  if(lastPresented!==null&&(elapsed>=stallMs||mediaReady&&lead>maximumLead*timeline.speed)){
   const heard=closeAudio();
   if(heard!==null)suppressUntil=Math.max(suppressUntil,heard);
   recovery={reason:elapsed>=stallMs?'callback-gap':'audio-lead',elapsed,lead:mediaReady?lead:null};
   bufferSince??=now;
   source='buffering';
   return {time:timeline.time,recovery,redraw:true};
  }
  let target=timeline.time+elapsed*.001*timeline.speed;
  if(media){
   follow();
   if(!mediaReady){
    source='buffering';
    bufferSince??=now;
    return {time:timeline.time};
   }
   source='media';
   target=audio.currentTime+track.shift;
  }else{
   if(following||!audio.paused)closeAudio();
   source='monotonic';
  }
  target=clamp(target,timeline.time,Math.min(end,timeline.time+maximumStep*timeline.speed));
  while(nextBoundary>=0&&boundaries[nextBoundary]<=timeline.time){
   nextBoundary++;
   if(nextBoundary===boundaries.length)nextBoundary=-1;
  }
  if(nextBoundary>=0&&boundaries[nextBoundary]<target)target=boundaries[nextBoundary];
  timeline.time=target;
  return {time:target};
 }

 function presented(time,now){
  const reanchored=recovery;
  if(reanchored){
   recovery=null;
   // Begin the next advance at this completed frame, never at the advanced
   // HTMLMediaElement clock that caused the discontinuity.
   lastTick=now;
   if(active&&enabled&&!suspended&&timeline.playing&&inTrack()&&!audio.error){
    // An unresponsive renderer can outlast the end of the file. Reset its
    // ended state by seeking before deciding whether to resume the mix.
    if(audio.ended)align();
    if(canFollow())follow();
   }
  }
  if(canFollow()&&source==='media'&&!audio.paused&&!audio.seeking)gate.refresh(suppressUntil);
  const bufferedMs=time>lastPresented&&lastPresented!==null&&bufferSince!==null?now-bufferSince:null;
  if(bufferedMs!==null||lastPresented===null&&source!=='buffering')bufferSince=null;
  lastPresented=time;
  return {reanchored,bufferedMs};
 }

 function snapshot(renderedTime){
  return {
   paused:audio.paused,readyState:audio.readyState,sourceTime:audio.currentTime,
   expected:position(timeline.time),enabled,blocked,source,gate:gate.state,
   seeking:audio.seeking,suspended,mediaError:audio.error?.code??null,
   pictureOffset:Number.isFinite(renderedTime)&&!audio.paused
    ?audio.currentTime+track.shift-renderedTime:null
  };
 }
 resetBoundaries();
 return {sync,tick,presented,snapshot,get buffering(){return bufferSince!==null;}};
}
