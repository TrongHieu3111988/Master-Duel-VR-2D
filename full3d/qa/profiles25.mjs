import {canvas,model} from './head.mjs'
import {scene} from '../dist/world/scene.mjs'
import assert from 'node:assert/strict'
const cfg={quality:'Auto',cityArt:{},cut:true,low:false}
const c=canvas(640,360),g=c.getContext('webgl2'),s=scene(c,640,360,cfg,model)
await s.ready
for(const quality of ['Auto','Low','Medium','High','Ultra','High','Low','Auto']){
 cfg.quality=quality
 const ms=[]
 for(let i=-4;i<18;i++){
  const a=performance.now()
  s.render(1/30,{mode:'duel',angle:i<8?'A':'B',speed:165,distance:121+i*1.1})
  g.finish()
  if(i>=0)ms.push(performance.now()-a)
  assert.equal(g.getError(),0)
 }
 const {post,dpr}=s.stats()
 if(quality!=='Auto')assert.equal(dpr,({Low:.6,Medium:.82,High:1,Ultra:1.25})[quality])
 if(quality==='Low')assert(!post?.active)
 console.log(JSON.stringify({quality,dpr,post,memory:s.renderer.info.memory,mean:ms.reduce((a,b)=>a+b)/ms.length}))
}
s.dispose()
