// Collect GPU timers asynchronously, without forcing a pipeline flush.
export function profiler(world){
 const r=world?.renderer,gl=r?.isWebGLRenderer?r.getContext():null
 const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2')
 const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
 const renderer=gl?.getParameter(dbg?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)||'Canvas 2D'
 const backend=!gl?'CPU fallback':/swiftshader|llvmpipe|softpipe|software|warp/i.test(renderer)?'Software WebGL2':'WebGL2 (verify device)'
 const pending=[],times=[]
 let active=null
 function dispose(){for(const q of pending)gl.deleteQuery(q);pending.length=0}
 function begin(){
  if(!ext||gl.isContextLost())return
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){dispose();times.length=0;return}
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=pending.shift()
   times.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
   if(times.length>120)times.shift()
   gl.deleteQuery(q)
  }
  if(pending.length<6&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
   active=gl.createQuery()
   if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active)
  }
 }
 function end(){
  if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(active);active=null}
 }
 function report(){
  return {...world?.stats(),renderer,backend,version:gl?.getParameter(gl.VERSION),buffers:{...r?.info?.memory},
   gpuMs:times.length?+(times.reduce((a,b)=>a+b,0)/times.length).toFixed(2):null,gpuSamples:times.length}
 }
 return {begin,end,report,dispose}
}
