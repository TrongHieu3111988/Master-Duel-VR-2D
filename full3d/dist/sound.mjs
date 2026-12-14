// All tones are synthesized locally. Voices started by a presentation event
// are tracked separately from the music and drivetrain so skip can stop them.
export function sound(settings){
 let tap,ctx,fx,music,motor,gain,ambient,wind,beat=0
 const voices=new Set()
 function note(f,d,v=.11,wave='sine',wait=0,to=f,bus=fx){
  if(!ctx||settings.mute)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+wait
  o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.022,d*.35));g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(g);g.connect(bus);o.start(t);o.stop(t+d)
  if(bus===fx)voices.add(o)
  o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()}
 }
 function skip(){
  for(const voice of voices)voice.stop()
  voices.clear()
 }
 function start(){
  if(!window.AudioContext)return
  if(ctx){ctx.resume();return}
  ctx=new AudioContext();fx=ctx.createGain();music=ctx.createGain();fx.connect(ctx.destination);music.connect(ctx.destination)
  if(ctx.createMediaStreamDestination){
   tap=ctx.createMediaStreamDestination();fx.connect(tap);music.connect(tap)
  }
  motor=ctx.createOscillator();motor.type='triangle';gain=ctx.createGain();gain.gain.value=0;motor.connect(gain);motor.start();ambient=ctx.createGain();gain.connect(ambient);ambient.connect(ctx.destination);if(tap)ambient.connect(tap)
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=880
  wind=ctx.createGain();wind.gain.value=0
  src.buffer=noise;src.loop=true;src.connect(filter);filter.connect(wind);wind.connect(ambient);src.start()
  setInterval(()=>{
   if(document.hidden||settings.mute)return
   let root=[110,87.31,130.81,98][Math.floor(beat/8)%4]
   note(root*[1,1.5,2,3,4,3,2,1.5][beat%8],.61,.075,'triangle',0,root*[1,1.5,2,3,4,3,2,1.5][beat%8],music)
   if(beat%2===0)note(98,.3,.12,'sine',0,35,music)
   beat++
  },215)
 }
 function summon(e,duration){
  const d=duration??(settings.reduce||settings.tempo==='Competitive'?.34:settings.tempo==='Full'?6:2.35)
  if(d<1.08){note(390,.21,.07,'sine',0,780);return}
  const tone=(f,at,span,volume,wave='sine',end=f)=>note(f,span*d,volume,wave,at*d,end)
  tone(82,.035,.16,.11,'triangle',164)
  tone(98,.605,.31,.14,'sine',39)
  tone(1175,.62,.27,.045,'sine',1568)
  switch(e.kind){
   case 'synchro':{
    const n=(e.materials||[]).filter(c=>c.tuner).reduce((n,c)=>n+(c.level||0),0)||1
    for(let i=0;i<n;i++)tone(392*(1+i/4),.19+.19*i/n,.13,.075)
    tone(131,.24,.31,.08,'triangle',1568)
    for(const [i,f] of [392,588,784,988,1176].entries())tone(f,.49+i*.026,.26,.092)
    tone(98,.54,.32,.17,'sine',49)
    break
   }
   case 'fusion':
    for(let i=0;i<4;i++)tone(i%2?420:122,.07+i*.09,.24,.075,'triangle',220)
    tone(220,.44,.35,.14,'sine',660)
    break
   case 'ritual':
    for(let f of [147,220,294,349,441,587])tone(f,.19,.65,.054)
    for(let i=0;i<3;i++)tone(1174,.14+.16*i,.19,.05,'triangle')
    break
   case 'xyz':
    for(let i=0;i<(e.materials?.length||2);i++)tone(294,.14+.084*i,.24,.116,'triangle',49)
    tone(78,.42,.37,.22,'sine',36)
    tone(784,.55,.23,.078,'sine',392)
    break
   case 'pendulum':
    for(let i=0;i<6;i++)tone(i%2?660:440,.1+i*.09,.12,.079,'triangle')
    tone(220,.6,.25,.132,'sine',440)
    break
   case 'link':
    for(let i=0;i<12;i++)tone([330,440,660,880][i%4],.07+i*.038,.043,.041,'square')
    tone(330,.52,.29,.093,'triangle',990)
    break
   default:note(292,.28,.096,'triangle',0,585)
  }
 }
 return {start,skip,stream:()=>tap?.stream,tick(speed,cinema){
  if(!ctx)return
  fx.gain.value=settings.mute?0:settings.sfx;music.gain.value=settings.mute?0:settings.music*(cinema?.34:1)
  ambient.gain.value=settings.mute?0:(settings.ambience??.5)*(cinema?.46:1)
  wind.gain.setTargetAtTime(.00019*speed,ctx.currentTime,.11)
  motor.frequency.value=32+speed*.52;gain.gain.value=speed>.1?.038:0
 },click(){note(610,.092,.06,'sine',0,1030)},play(e,duration){
  skip()
  if(e.type==='summon')summon(e,duration)
  else if(e.type==='activate'){
   note(523,.18,.09,'triangle',0,1046)
   note(658,.33,.07,'sine',.12,784)
  }else if(e.type==='attack'){
   note(106,.24,.12,'triangle',0,524)
  }else if(e.type==='negate-summon'||e.type==='negate'){
   note(390,.42,.11,'triangle',0,73)
   note(494,.24,.05,'sawtooth',.07,68)
  }
  else if(e.type==='attack-impact'||e.type==='damage'||e.type==='move')note(180,.4,.23,'triangle',0,33)
  else if(e.type==='resolve')note(e.negated?174:659,.29,.08,'sine',0,e.negated?62:988)
  else if(e.type==='result')[262,330,392,523].forEach((f,i)=>note(e.winner===settings.rider?f:520-f*.8,.55,.07,'triangle',i*.15))
  else if(e.type==='turn')note(147,.6,.084,'sine',0,440)
  else note(280,.32,.074,'triangle',0,e.type==='activate'?780:140)
 }}
}
