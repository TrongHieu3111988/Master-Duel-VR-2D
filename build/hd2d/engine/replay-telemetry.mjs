const maxEvents=192;

export function replayTelemetry(){
 const events=[], longestGaps=[], offsets=new Uint32Array(1002);
 const coverage={a:{scenes:new Set(),shots:new Set()},b:{scenes:new Set(),shots:new Set()}};
 let frame=null,playingFrame=null,eventCount=0;
 let rendered=0,frames=0,wall=0,maxGap=0,step=0,recoveries=0,totalBuffering=0,gapCount=0,totalGap=0;
 let offsetCount=0,offsetTotal=0,offsetPeak=0,offsetAbove50Ms=0;
 function event(kind,details={}){
  events[eventCount++%maxEvents]={kind,wall:performance.now(),...details};
  if(kind==='seek'||kind==='pause'||kind==='resume'||kind==='visibility'||kind==='camera')playingFrame=null;
 }
 function complete(sample,{playing,continuity}){
  frame=sample;
  rendered++;
  if(!playing)return;
  frames++;
  coverage[sample.camera].scenes.add(sample.scene);
  coverage[sample.camera].shots.add(sample.shot);
  if(playingFrame){
   const gap=sample.completedAt-playingFrame.completedAt;
   wall+=gap;maxGap=Math.max(maxGap,gap);
   if(gap>=420){gapCount++;totalGap+=gap;}
   if(gap>=500&&(longestGaps.length<12||gap>longestGaps.at(-1).gap)){
    longestGaps.push({gap,before:playingFrame,after:sample});
    longestGaps.sort((a,b)=>b.gap-a.gap);
    if(longestGaps.length>12)longestGaps.pop();
   }
   if(Math.abs(playingFrame.audioOffset)>.05&&Math.abs(sample.audioOffset)>.05)offsetAbove50Ms+=gap;
   step=Math.max(step,sample.t-playingFrame.t);
  }
  if(continuity.reanchored){
   recoveries++;
   event('recovery',{t:sample.t,scene:sample.scene,shot:sample.shot,camera:sample.camera,...continuity.reanchored});
  }
  if(continuity.bufferedMs!==null)totalBuffering+=continuity.bufferedMs;
  if(sample.audioOffset!==null){
   const abs=Math.abs(sample.audioOffset);
   offsetCount++;offsetTotal+=abs;offsetPeak=Math.max(offsetPeak,abs);
   offsets[Math.min(offsets.length-1,Math.round(abs*1000))]++;
  }
  playingFrame=sample;
 }
 function quantile(fraction){
  if(!offsetCount)return null;
  let seen=0;
  for(let i=0;i<offsets.length;i++)if((seen+=offsets[i])>=offsetCount*fraction)return i;
  return null;
 }
 return {
  event,complete,
  latest:()=>frame,
  snapshot:()=>({
   rendered,presentedDuringPlayback:frames,activeWallMs:wall,effectiveFps:wall>0?1000*(frames-1)/wall:null,
   largestWallGapMs:maxGap,largeWallGapCount:gapCount,totalLargeGapMs:totalGap,largestTimelineStep:step,
   recoveries,totalBufferingMs:totalBuffering,longestGaps:longestGaps.slice(),
   mediaOffset:{samples:offsetCount,meanAbsolute:offsetCount?offsetTotal/offsetCount:null,peakAbsolute:offsetCount?offsetPeak:null,medianAbsMs:quantile(.5),p95AbsMs:quantile(.95),
    adjacentAbove50Ms:offsetAbove50Ms},
   coverage:Object.fromEntries(Object.entries(coverage).map(([camera,{scenes,shots}])=>[camera,{scenes:[...scenes],shots:[...shots]}])),
   latest:frame,events:eventCount<=maxEvents?events.slice():events.slice(eventCount%maxEvents).concat(events.slice(0,eventCount%maxEvents))
  })
 };
}
