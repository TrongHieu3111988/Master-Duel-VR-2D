// Generated locally. An event owns all of its voices, including scheduled
// future notes. The continuous drivetrain and music are independent.
import {score} from './score27.mjs'
export function sound(settings,offlineContext){
 let tap,ctx,fx,music,motor,gain,ambient,wind,noise,beat=0,clock
 const voices=new Set()
 function part(c,epoch,d=1,offset=0,bus=fx){
  if(!ctx||settings.mute||c.at+c.len<=offset)return
  const {hz,end,at,len,shape,pan=0,amp,attack=.035,hold=.07}=c
  const t=epoch+Math.max(0,at-offset)*d,u=Math.max(0,(offset-at)/len),span=d*len
  const air=shape==='air',source=air?ctx.createBufferSource():ctx.createOscillator()
  const filter=air?ctx.createBiquadFilter():null
  if(filter){
   source.buffer=noise;source.loop=true
   filter.type='bandpass';filter.Q.value=.82
   source.connect(filter)
  }else source.type=shape
  const frequency=filter?filter.frequency:source.frequency
  frequency.setValueAtTime(hz*(end/hz)**u,t)
  frequency.exponentialRampToValueAtTime(end,t+span*(1-u))
  const env=ctx.createGain(),stop=t+span*(1-u),panner=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null
  const decay=Math.max(attack,hold)
  const level=u<attack?amp*u/attack:u<=decay?amp:amp*(.0001/amp)**((u-decay)/(1-decay))
  env.gain.setValueAtTime(Math.max(.0001,level),t)
  if(u<attack)env.gain.linearRampToValueAtTime(amp,t+span*(attack-u))
  if(u<decay)env.gain.setValueAtTime(amp,t+span*(decay-u))
  env.gain.exponentialRampToValueAtTime(.0001,stop)
  ;(filter||source).connect(env)
  if(panner){panner.pan.value=pan;env.connect(panner);panner.connect(bus)}else env.connect(bus)
  const voice={source,env}
  if(bus===fx)voices.add(voice)
  source.onended=()=>{voices.delete(voice);source.disconnect();filter?.disconnect();env.disconnect();panner?.disconnect()}
  source.start(t);source.stop(stop)
 }
 function note(hz,len,amp=.11,shape='sine',at=0,end=hz,bus=fx){
  if(ctx)part({hz,len,amp,shape,at,end},ctx.currentTime,1,0,bus)
 }
 function skip(){
  clock=null
  if(!ctx)return
  const t=ctx.currentTime
  for(const {source,env} of voices){
   const g=env.gain
   if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(t)
   else{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}
   g.linearRampToValueAtTime(0,t+.012)
   source.stop(t+.014)
  }
  voices.clear()
 }
 function start(){
  if(!offlineContext&&!globalThis.AudioContext)return
  if(ctx){if(!offlineContext&&ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  ctx=offlineContext||new AudioContext()
  if(!offlineContext&&ctx.createMediaStreamDestination)tap=ctx.createMediaStreamDestination()
  function channel(volume){
   const g=ctx.createGain();g.gain.value=settings.mute?0:volume
   g.connect(ctx.destination);if(tap)g.connect(tap);return g
  }
  fx=channel(settings.sfx??.42)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  let seed=13271
  for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/2147483648-1}
  if(offlineContext)return
  music=channel(settings.music??.18);ambient=channel(settings.ambience??.5)
  motor=ctx.createOscillator();motor.type='triangle';gain=ctx.createGain();gain.gain.value=0;motor.connect(gain);gain.connect(ambient);motor.start()
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=880
  wind=ctx.createGain();wind.gain.value=0
  src.buffer=noise;src.loop=true;src.connect(filter);filter.connect(wind);wind.connect(ambient);src.start()
  setInterval(()=>{
   if(document.hidden||settings.mute||ctx.state!=='running'||settings.music===0)return
   let root=[110,87.31,130.81,98][Math.floor(beat/8)%4]
   const f=root*[1,1.5,2,3,4,3,2,1.5][beat%8]
   note(f,.61,.075,'triangle',0,f,music)
   if(beat%2===0)note(98,.3,.12,'sine',0,35,music)
   beat++
  },215)
 }
 function summon(e,duration,offset){
  const d=duration??(settings.reduce||settings.tempo==='Competitive'?.34:settings.tempo==='Full'?6:2.35)
  if(d<1.08){note(390,.21,.07,'sine',0,780);return}
  if(!ctx||settings.mute)return
  const layers=score(e),epoch=ctx.currentTime+(offlineContext?0:.016)
  clock={epoch,d,offset}
  for(const p of layers)part(p,epoch,d,offset)
 }
 function progress(fallback){
  if(!clock)return fallback
  if(ctx.state!=='running'||settings.mute){skip();return fallback}
  return Math.max(clock.offset,clock.offset+(ctx.currentTime-clock.epoch)/clock.d)
 }
 const previous={}
 function target(param,key,v,tau){
  if(previous[key]===v)return
  previous[key]=v;param.setTargetAtTime(v,ctx.currentTime,tau)
 }
 return {start,skip,progress,stream:()=>tap?.stream,tick(speed,cinema){
  if(!ctx||offlineContext)return
  target(fx.gain,'sfx',settings.mute?0:settings.sfx??.42,.012)
  target(music.gain,'music',settings.mute?0:(settings.music??.18)*(clock&&cinema?.08:cinema?.34:1),cinema?.037:.15)
  target(ambient.gain,'ambient',settings.mute?0:(settings.ambience??.5)*(cinema?.37:1),cinema?.05:.21)
  target(wind.gain,'wind',.00019*speed,.11)
  target(motor.frequency,'motor',32+speed*.52,.075);target(gain.gain,'drive',speed>.1?.038:0,.055)
 },click(){note(610,.092,.06,'sine',0,1030)},play(e,duration,offset=0){
  skip()
  if(e.type==='summon')summon(e,duration,offset)
  else if(e.type==='activate'){
   const d=duration||1
   note(900,.36*d,.13,'air',0,3800)
   note(523,.16*d,.09,'triangle',.23*d,1046)
   note(658,.33*d,.095,'sine',.44*d,784)
   note(270,.31*d,.14,'triangle',.49*d,71)
   if(e.chain>1)note(1318,.23*d,.055,'sine',.59*d,1760)
  }else if(e.type==='attack'||e.type==='attack-impact'){
   note(106,.24,.12,'triangle',0,524)
   if(e.type==='attack-impact'){
    const t=(duration||1)*.46
    note(180,.4,.23,'triangle',t,33);note(4700,.236,.18,'air',t,148)
   }
  }else if(e.type==='negate-summon'||e.type==='negate'){
   note(390,.42,.11,'triangle',0,73)
   note(494,.24,.05,'sawtooth',.07,68)
  }
  else if(e.type==='damage'||e.type==='move')note(180,.4,.23,'triangle',0,33)
  else if(e.type==='resolve')note(e.negated?174:659,.29,.08,'sine',0,e.negated?62:988)
  else if(e.type==='result')[262,330,392,523].forEach((f,i)=>note(e.winner===(settings.rider||'y')?f:520-f*.8,.55,.07,'triangle',i*.15))
  else if(e.type==='turn'){note(147,.6,.084,'sine',0,440);note(230,.45,.15,'air',0,1800)}
  else note(280,.32,.074,'triangle',0,140)
 }}
}
