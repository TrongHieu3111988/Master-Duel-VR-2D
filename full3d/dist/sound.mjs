export function sound(settings){
 let ctx,fx,music,motor,gain,beat=0
 function note(f,d,v=.11,wave='sine',wait=0,to=f,bus=fx){
  if(!ctx||settings.mute)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+wait
  o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.022);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(g);g.connect(bus);o.start(t);o.stop(t+d)
 }
 function start(){
  if(!window.AudioContext)return
  if(ctx){ctx.resume();return}
  ctx=new AudioContext();fx=ctx.createGain();music=ctx.createGain();fx.connect(ctx.destination);music.connect(ctx.destination)
  motor=ctx.createOscillator();motor.type='triangle';gain=ctx.createGain();gain.gain.value=0;motor.connect(gain);gain.connect(fx);motor.start()
  setInterval(()=>{
   if(document.hidden||settings.mute)return
   let root=[110,87.31,130.81,98][Math.floor(beat/8)%4]
   note(root*[1,1.5,2,3,4,3,2,1.5][beat%8],.61,.075,'triangle',0,root*[1,1.5,2,3,4,3,2,1.5][beat%8],music)
   if(beat%2===0)note(98,.3,.12,'sine',0,35,music)
   beat++
  },215)
 }
 return {start,tick(speed,cinema){
  if(!ctx)return
  fx.gain.value=settings.mute?0:settings.sfx;music.gain.value=settings.mute?0:settings.music*(cinema?.34:1)
  motor.frequency.value=32+speed*.52;gain.gain.value=speed>.1?.038:0
 },click(){note(610,.092,.06,'sine',0,1030)},play(e){
  if(e.type==='summon'){
   let k=({synchro:392,ritual:261,xyz:196,fusion:164,link:330,pendulum:440})[e.kind]||294
   ;[1,1.5,2,2.5,3].forEach((r,i)=>note(k*r,.97,.1,'triangle',i*.084))
   note(k/2,.94,.15,'sine',0,k)
  }else if(e.type==='attack-impact'||e.type==='damage'||e.type==='move')note(180,.4,.23,'triangle',0,33)
  else if(e.type==='turn')note(147,.6,.084,'sine',0,440)
  else note(280,.32,.074,'triangle',0,e.type==='activate'?780:140)
 }}
}
