import {clamp} from './timeline.mjs';

export function replayClock(timeline, audio, track, end) {
 let pending = null;
 let blocked = false;
 let suspended = false;
 let following = false;
 let active = false;
 let enabled = true;
 let source = 'paused';

 const position = time => Math.max(0,time-track.shift);
 const inTrack = () => timeline.time>=track.start && timeline.time<track.end;
 const canFollow = () => active && enabled && !suspended && timeline.playing && inTrack() && !audio.error;
 const align = () => {
  if(!audio.error)audio.currentTime=position(timeline.time);
 };

 function follow(){
  if(!following){
   align();
   following=true;
  }
  if(audio.playbackRate!==timeline.speed)audio.playbackRate=timeline.speed;
  if(audio.paused&&!pending&&!blocked&&!audio.ended){
   pending=audio.play().catch(error=>{
    if(error.name!=='AbortError')blocked=true;
   }).finally(()=>{pending=null;});
  }
 }

 function sync({playing=active,audible=enabled,seek=false,retry=false,hidden=suspended}={}){
  active=playing;
  enabled=audible;
  if(hidden!==suspended){
   timeline.last=null;
   suspended=hidden;
  }
  if(retry)blocked=false;
  if(seek){
   audio.pause();
   align();
   following=canFollow();
  }
  if(canFollow())follow();
  else{
   if(!audio.paused)audio.pause();
   following=false;
  }
 }

 function tick(now){
  if(!active||!timeline.playing||suspended){
   source=suspended?'hidden':'paused';
   return timeline.time;
  }
  if(canFollow()&&!blocked&&!audio.ended){
   follow();
   // On a seek or a media stall, keep the last coherent picture until the
   // element has decoded the requested position. No wall-clock correction.
   if(audio.readyState<2||audio.seeking||audio.paused){
    source='buffering';
   }else{
    source='media';
    timeline.time=clamp(Math.max(timeline.time,audio.currentTime+track.shift),0,end);
   }
   timeline.last=now;
  }else{
   if(!audio.paused)audio.pause();
   following=false;
   source='monotonic';
   timeline.tick(now);
   if(canFollow()&&!blocked&&!audio.ended)follow();
  }
  if(timeline.time>=end){
   timeline.seek(end);
   timeline.pause();
   audio.pause();
  }
  return timeline.time;
 }

 function snapshot(renderedTime){
  return {
   paused:audio.paused,readyState:audio.readyState,sourceTime:audio.currentTime,
   expected:position(timeline.time),enabled,blocked,source,
   seeking:audio.seeking,suspended,mediaError:audio.error?.code??null,
   pictureOffset:Number.isFinite(renderedTime)&&!audio.paused
    ? audio.currentTime+track.shift-renderedTime : null
  };
 }
 return {sync,tick,snapshot};
}
