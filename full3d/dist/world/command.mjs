// Frameless action cel, hand projection and energy sweeps. Coordinates in HUD units.
import {ramp} from './cinema.mjs'
const hues={synchro:'#48ffbf',fusion:'#bc81ff',xyz:'#ffb95d',ritual:'#ffe19d',pendulum:'#6edbff',link:'#609bff'}
export function command(g,images,fx){
 const {event:e,progress:t,major,flash=.75}=fx
 const y=e.player==='y',sheet=images.command,seq=images[y?'facesY':'facesA']
 if(!seq||!sheet?.width||t>.88||!major)return
 const c=y?'#60ecff':'#ef73ff',h=hues[e.kind]||c
 const reprise=t>.52&&e.kind==='synchro'&&fx.duration>3
 const intro=reprise?ramp(.585,.619,t):ramp(.094,.132,t)
 const strike=ramp(.142,.212,t),exit=reprise?ramp(.632,.686,t):ramp(.232,.306,t)
 const force=Math.exp(-((t-(reprise?.628:.213))**2)/.001)
 if(!intro||exit===1)return
 g.save()
 g.globalAlpha*=intro*(1-exit)
 if(reprise){
  // The hand stops short of the hero's leftmost extent.
  g.translate(-14-78*(1-intro),92-33*intro)
  g.scale(.728,.728)
 }
 const fade=g.createLinearGradient(0,0,924,0);fade.addColorStop(0,'#020421f5');fade.addColorStop(.53,'#0c174da6');fade.addColorStop(1,'#06163900')
 g.beginPath();g.moveTo(0,140);g.lineTo(899,94);g.lineTo(740,493);g.lineTo(0,615);g.fillStyle=fade;g.fill()
 // Background speed strokes have different lengths and a different origin from the foreground.
 g.save();g.clip()
 for(let i=0;i<68;i++){
  const x=(i*223+2180*t)%1030-260,py=100+(i*157)%565
  g.fillStyle=i%5?c+'4c':'#ffffffad';g.beginPath();g.moveTo(x,py);g.lineTo(x+129+(i%7)*51,py-31-i%7*11);g.lineTo(x,py+1+i%4);g.fill()
 }
 g.restore()
 g.save()
 g.shadowColor=c;g.shadowBlur=13
 if(t<.147){
  const im=seq[t<.107?0:t<.125?1:2]
  g.drawImage(im,-267+144*intro,99,492,492)
 }else{
  const w=737+70*force-68*exit,sy=y?0:627
  const x=-195+80*strike-230*exit,top=156-22*force+20*exit
  g.translate(x,top);g.rotate(-.085*(1-strike)+.018*exit)
  g.drawImage(sheet,0,sy,1254,y?617:627,0,0,w,w*(y?617:627)/1254)
  g.shadowBlur=0
  g.globalCompositeOperation='lighter';g.translate(w*.837,w*.288)
  const energy=flash*Math.sin(Math.PI*(reprise?ramp(.591,.677,t):ramp(.151,.32,t)))
  g.globalAlpha*=energy
  const aura=g.createRadialGradient(0,0,0,0,0,130)
  aura.addColorStop(0,'white');aura.addColorStop(.13,c+'ce');aura.addColorStop(.44,h+'41');aura.addColorStop(1,c+'00')
  g.fillStyle=aura;g.fillRect(-130,-130,260,260)
  for(let i=0;i<3;i++){
   g.rotate(t*5+i);g.strokeStyle=i%2?'white':h;g.lineWidth=1.8
   g.beginPath();g.ellipse(0,0,47+i*18+force*29,28+i*13,0,0,4.8);g.stroke()
  }
  g.fillStyle='#efffff';g.fillRect(-105,-1,240,2)
 }
 g.restore()
 for(let i=0;i<20;i++){
  const x=(t*1220+i*145)%670,j=(x/670),py=535-i%5*14-x*.17
  g.fillStyle=i%2?h:c;g.fillRect(x,py,3+j*6,1+i%3)
 }
 g.restore()
}
export function impact(g,fx){
 const {event:e,progress:t,flash=.75}=fx
 const resolve=e.kind==='synchro'?.69:.615
 const hit=Math.exp(-((t-resolve)**2)/.00042),u=ramp(resolve-.072,resolve+.119,t)
 if(u===0||u===1||!flash)return
 g.save();g.translate(862,291);g.globalCompositeOperation='lighter';g.globalAlpha*=flash
 const c=hues[e.kind]||'#c6f5ff',a=g.createRadialGradient(0,0,0,0,0,690)
 a.addColorStop(0,'#ffffffdc');a.addColorStop(.42,c+'90');a.addColorStop(1,c+'00')
 g.fillStyle=a;g.save();g.globalAlpha*=hit*.31;g.fillRect(-864,-190,1440,900);g.restore()
 g.globalAlpha*=Math.sin(Math.PI*u)
 for(let i=0;i<66;i++){
  g.rotate(2.39996);const x=268+360*u+i%6*27
  g.fillStyle=i%3?c+'99':'white';g.beginPath();g.moveTo(x,0);g.lineTo(x+24+i%8*30,1+i%5);g.lineTo(x+37,2);g.fill()
 }
 g.restore()
}
