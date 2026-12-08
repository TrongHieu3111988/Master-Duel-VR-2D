import {poseSurfaceMetrics} from './pose-surface.mjs';

export function performanceDiagnostics(stage,canvas,road,backend,configuration,readRuntime){
 const panel=document.createElement('section');
 panel.className='mdvr-diagnostics';
 panel.setAttribute('aria-label','Runtime performance diagnostics');
 const title=document.createElement('h2');
 title.textContent='Replay performance';
 const metrics=document.createElement('pre');
 const note=document.createElement('p');
 note.textContent='Benchmark: 03:35–03:50 at 1× in each camera. CPU timings measure frame submission. GPU timing, when available, covers the highway pass.';
 const download=document.createElement('button');
 download.type='button';download.textContent='Download benchmark JSON';
 panel.append(title,metrics,note,download);
 stage.after(panel);
 const gl=backend?road.getContext('webgl2'):null;
 const renderer=gl?.getExtension('WEBGL_debug_renderer_info');
 const device=renderer?gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL):backend?'WebGL2 renderer not disclosed':'Canvas 2D';
 const timer=gl?.getExtension('EXT_disjoint_timer_query_webgl2');
 const frames=[],longFrames=[];
 const observer=typeof PerformanceObserver==='function'&&PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')
  ?new PerformanceObserver(records=>{
   for(const frame of records.getEntries()){
    longFrames.push({startTime:frame.startTime,duration:frame.duration,blockingDuration:frame.blockingDuration,
     renderStart:frame.renderStart,styleAndLayoutStart:frame.styleAndLayoutStart});
    if(longFrames.length>96)longFrames.shift();
   }
  }):null;
 observer?.observe({type:'long-animation-frame'});
 let previous=0,lastText=0,query=null,measuring=false,gpuMs=null;
 function startRoad(){
  if(!timer||gl.isContextLost())return;
  if(query&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
   if(!gl.getParameter(timer.GPU_DISJOINT_EXT))gpuMs=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
   gl.deleteQuery(query);query=null;
  }
  if(!query){
   query=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query);measuring=true;
  }
 }
 function stopRoad(){
  if(!measuring)return;
  gl.endQuery(timer.TIME_ELAPSED_EXT);measuring=false;
 }
 function average(key){
  return frames.reduce((sum,frame)=>sum+(frame[key]??0),0)/Math.max(1,frames.length);
 }
 function snapshot(last){
  const intervals=frames.map(frame=>frame.interval).filter(value=>value>0).sort((a,b)=>a-b);
  const total=intervals.reduce((a,b)=>a+b,0);
  const slow=intervals.slice(-Math.max(1,Math.ceil(intervals.length*.01)));
  const slowMs=slow.reduce((sum,ms)=>sum+ms,0);
  const audio=readRuntime?.().audio;
  return {
   backend:backend?'WebGL2 + Canvas 2D':'Canvas 2D',device,
   software:/swiftshader|llvmpipe|software/i.test(device),
   highway:[road.width,road.height],composite:[canvas.width,canvas.height],
   browser:navigator.userAgent,
   dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],quality:configuration(),
   audioClock:audio?.source??null,pictureOffsetMs:audio?.pictureOffset==null?null:audio.pictureOffset*1000,
   samples:frames.length,fps:total?1000*intervals.length/total:null,
   medianMs:intervals[Math.floor((intervals.length-1)*.50)]??null,
   longAnimationFrames:observer?longFrames.slice():null,
   p95Ms:intervals[Math.floor((intervals.length-1)*.95)]??null,
   p99Ms:intervals[Math.floor((intervals.length-1)*.99)]??null,
   onePercentLowFps:intervals.length>=100?1000*slow.length/slowMs:null,
   intervalsMs:intervals.map(ms=>Math.round(ms*10)/10),
   intervalsAbove33ms:intervals.filter(ms=>ms>1000/30).length,
   cpu:{state:average('state'),highway:average('road'),composite:average('canvas'),hud:average('hud'),total:average('total')},
   gpuHighwayMs:gpuMs,drawCalls:last?.drawCalls??null,triangles:last?.triangles??null,roadTextures:last?.textures??null,
   pose:poseSurfaceMetrics(),heapBytes:performance.memory?.usedJSHeapSize??null
  };
 }
 let lastHighway;
 download.onclick=()=>{
  const report={capturedAt:new Date().toISOString(),
   ...snapshot(lastHighway),...readRuntime?.()};
  const file=new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'});
  const link=Object.assign(document.createElement('a'),{href:URL.createObjectURL(file),download:'MDVR-device-benchmark.json'});
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 function push(phases,highway,playing){
  lastHighway=highway;
  const now=performance.now(),interval=playing&&previous?now-previous:0;
  previous=playing?now:0;
  frames.push({...phases,interval});
  if(frames.length>150)frames.shift();
  if(now-lastText>750){
   const v=snapshot(highway);
   const fmt=x=>x==null?'unavailable':x.toFixed(2);
   metrics.textContent=[
    v.device, v.backend+' | '+v.quality,
    'Highway '+v.highway.join(' × ')+' | composite '+v.composite.join(' × ')+' | DPR '+v.dpr,
    'FPS '+fmt(v.fps)+' | p95 '+fmt(v.p95Ms)+' ms | 1% low '+fmt(v.onePercentLowFps)+' | samples '+v.samples,
    'CPU '+fmt(v.cpu.total)+' ms | state '+fmt(v.cpu.state)+' | highway '+fmt(v.cpu.highway)+' | composite '+fmt(v.cpu.composite)+' | HUD '+fmt(v.cpu.hud),
    'Highway GPU '+fmt(v.gpuHighwayMs)+' ms | draw calls '+(v.drawCalls??'unavailable'),
    'Pose uploads '+v.pose.uploads+' | resident '+(v.pose.residentBytes/1048576).toFixed(1)+' MiB',
    'Audio '+(v.audioClock??'unavailable')+' | picture offset '+fmt(v.pictureOffsetMs)+' ms'
   ].join('\n');
   lastText=now;
  }
 }
 function clear(){frames.length=0;longFrames.length=0;observer?.takeRecords();previous=0;lastText=0;}
 return {startRoad,stopRoad,push,snapshot,clear,dispose(){observer?.disconnect();panel.remove();}};
}
