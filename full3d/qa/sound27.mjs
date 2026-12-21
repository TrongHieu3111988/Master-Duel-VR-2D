// npm install node-web-audio-api@2.3.0 into OUT or set AUDIO_MODULE to its index.js.
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {env} from './core-env.mjs'
import {observe} from '../dist/core/observe.mjs'
import {sound} from '../dist/sound.mjs'
import {score} from '../dist/score27.mjs'
const rate=48000,out=process.env.OUT||'evidence/sound'
fs.mkdirSync(out,{recursive:true})
const {OfflineAudioContext}=await import(resolve(process.env.AUDIO_MODULE||out+'/node_modules/node-web-audio-api/index.js'))
function samples(buffer){
 const data=new Float32Array(buffer.length*2)
 for(let c=0;c<2;c++){
  const ch=buffer.getChannelData(c)
  for(let i=0;i<ch.length;i++)data[i*2+c]=ch[i]
 }
 return data
}
function wav(file,x){
 const b=Buffer.alloc(44+x.length*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22)
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34)
 b.write('data',36);b.writeUInt32LE(b.length-44,40)
 for(let i=0;i<x.length;i++)b.writeInt16LE(Math.round(x[i]*32767),44+2*i)
 fs.writeFileSync(file,b)
}
function levels(x){
 let peak=0,s=0
 for(const y of x){peak=Math.max(peak,Math.abs(y));s+=y*y}
 return {peak,rms:Math.sqrt(s/x.length)}
}
async function synth(f,skip=false){
 const {duration:d,event:e}=f
 const ctx=new OfflineAudioContext(2,Math.round(rate*d),rate),audio=sound({sfx:.42},ctx)
 audio.start()
 const started=performance.now()
 audio.play(e,d)
 const scheduled=performance.now()
 const pause=skip?ctx.suspend(2.25):null
 const pending=ctx.startRendering()
 if(skip){
  await pause;audio.skip();await ctx.resume()
 }
 const x=samples(await pending)
 const {peak,rms}=levels(x)
 assert(peak<1&&rms>.001)
 return {x,meta:{duration:d,parts:d<1.08?1:score(e).length,peak,rms,scheduleMs:scheduled-started,renderMs:performance.now()-scheduled}}
}
const levelsByEvent={}
for(const k of ['stardust','fusion','xyz','link','pendulum','ritual']){
 const {fx,seed,step}=observe(env,k,'Full',k==='stardust'?5:1)
 const {x,meta}=await synth(fx)
 levelsByEvent[k]={seed,step,...meta}
 wav(out+'/'+k+'.wav',x)
 console.log(k,meta)
 if(k==='stardust'){
  const skip=await synth(fx,true)
  const tail=levels(skip.x.subarray(Math.ceil(2.28*rate)*2))
  assert.equal(tail.peak,0)
  levelsByEvent.skipAfter2280ms=tail
  for(const mode of ['Fast','Competitive']){
   const other=observe(env,k,mode,5)
   assert.deepEqual(other.fx.event,fx.event)
   levelsByEvent[mode]=(await synth(other.fx)).meta
  }
 }
}
fs.writeFileSync(out+'/levels.json',JSON.stringify(levelsByEvent,null,2))
