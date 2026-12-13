import {T,group,mesh,texture,tau,flat,ball} from './parts.mjs'
import {cards} from '../core/presentation.mjs'
import {stat,stats} from '../core/display.mjs'
import catalog from './catalog.mjs'
const adjustments=new Map()
function adjusted(k,base){
 if(!adjustments.has(k)){
  let o
  try{o=JSON.parse(localStorage.getItem('meridian:placement:'+k))}catch{}
  const safe=o?.scale>=.3&&o.scale<=1.6&&Array.isArray(o.pivot)&&o.pivot.length===2&&o.pivot.every(n=>Number.isFinite(n)&&n>=0&&n<=1)
  adjustments.set(k,safe?{...base,scale:Number(o.scale),pivot:o.pivot}:base)
 }
 return adjustments.get(k)
}
export function placement(k,value){
 if(!catalog[cards[k]?.cid])throw Error('Registered artwork required')
 if(value)localStorage.setItem('meridian:placement:'+k,JSON.stringify(value))
 else localStorage.removeItem('meridian:placement:'+k)
 adjustments.delete(k)
}
const cache=new Map(),pending=new Map(),badges=new Map()
export function record(k){
 const d=cards[k],a=catalog[d?.cid||k]
 if(a&&(a.key===k||d?.code&&k==='ocg'+d.code)&&a.name===d.name&&a.cid===d.cid&&['owner-private','public-approved'].includes(a.scope))return adjusted(k,a)
 const attack=({FIRE:'fire',WATER:'ice',LIGHT:'lightning',DARK:'magic'})[d?.attribute]
 return {key:k,cid:d?.cid,tier:'C',scope:'no approved artwork',idle:'floating',cut:'standard',attack:d?.raceName==='Machine'?'mechanical':d?.raceName==='Warrior'?'slash':attack||'projectile',pivot:[.5,.5],offset:[0,0],scale:1}
}
export const imageFor=k=>(cache.get(k+false)||cache.get(k+true))?.image
export function requestArt(k,low=false){
 const rec=record(k),id=k+low
 if(!rec.full)return Promise.resolve(null)
 if(!pending.has(id))pending.set(id,(async()=>{
  const path=low?rec.low:rec.full
  let im
  if(globalThis.loadArtImage)im=await globalThis.loadArtImage(path)
  else {im=new Image();im.src=path;await im.decode()}
  if(!im.width||Math.abs(im.width/im.height-rec.width/rec.height)>.02)throw Error('Wrong dimensions')
  const map=new T.Texture(im);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  cache.set(id,map);return map
 })().catch(()=>null))
 return pending.get(id)
}
export function badge(k,seat){
 const id=(k||'set')+seat
 if(!badges.has(id))badges.set(id,texture(512,214,g=>{
  const tint=seat==='y'?'#61faff':'#ec98ff'
  g.fillStyle='#060f29ed';g.strokeStyle=tint;g.lineWidth=4
  g.beginPath();g.moveTo(6,55);g.lineTo(61,8);g.lineTo(505,8);g.lineTo(505,156);g.lineTo(450,205);g.lineTo(6,205);g.closePath();g.fill();g.stroke()
  g.textAlign='center';g.fillStyle=tint;g.font='bold 27px Rajdhani, sans-serif'
  if(!k){g.fillText('◇   SET   ◇',256,116);return}
  const d=cards[k]
  g.fillText('C   /   ART PENDING     •     '+stat(d),256,53,404)
  g.font='bold 45px Rajdhani, sans-serif';g.fillStyle='#ffffff';g.fillText(d.name,256,122,460)
  g.font='bold 32px Rajdhani, sans-serif';g.fillStyle=tint;g.fillText(stats(d),256,171,392)
 }))
 return badges.get(id)
}
const tint=seat=>seat==='a'?0xe353ff:0x36eaff
function film(map,seat){
 const m=new T.MeshBasicMaterial({map,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,alphaTest:.012})
 m.name='Prism • alpha edge'
 const u=m.userData.prism={detail:{value:1},outgoing:{value:0},clock:{value:0},sideTint:{value:new T.Color(tint(seat))},reveal:{value:1},power:{value:0}}
 m.customProgramCacheKey=()=> 'edge-artwork-v21'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.fragmentShader='uniform float clock,reveal,power,detail,outgoing; uniform vec3 sideTint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 coord=vMapUv;
  float band=1.-smoothstep(.0,.085,abs(coord.y-fract(clock*.31)));
  float seed=fract(sin(dot(floor(coord*vec2(147.,106.)),vec2(53.1,12.7)))*3129.);
  float row=floor(coord.y*90.);
  float phase=fract(sin(row*32.+floor(clock*14.))*973.);
  float fault=smoothstep(.84,1.,phase)*band*detail;
  coord.x+=(.0006*band+.002*fault)*sin(90.*coord.y+clock*6.);
  vec4 art=texture2D(map,coord);
  vec2 stepUV=min(fwidth(coord)*1.22,vec2(.015));
  float nearA=texture2D(map,coord+vec2(stepUV.x,0.)).a+texture2D(map,coord-vec2(stepUV.x,0.)).a+
              texture2D(map,coord+vec2(0.,stepUV.y)).a+texture2D(map,coord-vec2(0.,stepUV.y)).a;
  float rim=clamp(abs(art.a-nearA*.25)*2.9,0.,1.);
  float ridge=0.;
  if(detail>.5){
   vec2 ds=stepUV*2.3;
   float diagonal=texture2D(map,coord+ds).a+texture2D(map,coord-ds).a
     +texture2D(map,coord+vec2(ds.x,-ds.y)).a+texture2D(map,coord+vec2(-ds.x,ds.y)).a;
   ridge=max(0.,diagonal*.25-art.a);
  }
  float field=mix(coord.y,length((coord-.5)*vec2(1.32,1.5)),outgoing);
  float sweep=reveal*1.34-.13-field+(seed-.5)*.145+.015*cos(coord.x*46.+clock*2.);
  float flare=1.-smoothstep(0.,.064,abs(sweep));
  float lines=sin(gl_FragCoord.y*1.88-clock*3.);
  vec3 energy=sideTint*(rim*(.78+.21*sin(clock*4.+coord.y*12.))+.09*band+flare*.88+power*.33);
  float spark=pow(max(0.,sin(23.*coord.x+7.*coord.y-clock*3.7)),8.);
  vec3 ice=mix(sideTint,vec3(1.),.55);
  energy+=ice*(rim*(.35+.65*spark)+ridge*.62+fault*.13+flare*.36);
  diffuseColor.rgb=art.rgb*(.984+.019*lines+.009*cos(clock*15.))+energy;
  diffuseColor.a*=min(1.,art.a*.975+rim*.42+ridge*.24)*smoothstep(-.03,.03,sweep);
  `)
 }
 return m
}
export function entity(c,low=false){
 const k=c.face?c.key:null,seat=c.controller,rec=record(k),root=group(null)
 const plane=mesh(root,new T.PlaneGeometry(),film(badge(k,seat),seat))
 plane.renderOrder=6
 const u=plane.material.userData.prism,orbits=[],markers=[]
 const h={root,o:root,plane,rec,width:1,height:1,loaded:false}
 function assign(map,art){
  plane.material.map=map
  const ratio=map.image.width/map.image.height
  h.width=plane.scale.x=Math.min(1,ratio);h.height=plane.scale.y=Math.min(1,1/ratio)
  h.loaded=art
 }
 const cached=cache.get(k+low)
 assign(cached||plane.material.map,!!cached)
 let alive=true
 h.ready=requestArt(k,low).then(map=>{if(alive&&map)assign(map,true);return h})
 if(k)for(const _ of c.materials||[])orbits.push(ball(root,flat(0xffcf4d),0,0,0,.026))
 if(k)for(const a of cards[k]?.markers||[]){
  const angle='→↗↑↖←↙↓↘'.indexOf(a)*Math.PI/4
  const arrow=mesh(root,new T.ConeGeometry(.043,.082,3),flat(0xff604a),.52*Math.cos(angle),(.5*h.height+.05)*Math.sin(angle),.01)
  arrow.rotation.z=angle-Math.PI/2;markers.push(arrow)
 }
 h.update=(t,open=1,charge=0,opt={})=>{
  const [px,py]=opt.pivot||rec.pivot
  plane.position.set((.5-px)*h.width,(py-.5)*h.height,0)
  u.outgoing.value=opt.dissolve?1:0;u.detail.value=low||opt.far?0:1;u.clock.value=t;u.reveal.value=open;u.power.value=charge;u.sideTint.value.setHex(tint(opt.seat||seat))
  root.visible=open>.001
  orbits.forEach((m,i)=>{const a=t*2.4+i*tau/orbits.length;m.position.set(.49*Math.cos(a),.28*Math.sin(a),.31*Math.sin(a))})
 }
 h.remove=h.dispose=()=>{alive=false;root.removeFromParent();for(const m of [plane,...orbits,...markers]){if(!orbits.includes(m))m.geometry.dispose();m.material.dispose()}}
 return h
}
