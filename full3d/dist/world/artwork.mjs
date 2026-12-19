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
const cache=new Map(),pending=new Map(),badges=new Map(),emission=new Map()
async function bitmap(path,rec){
 let im
 if(globalThis.loadArtImage)im=await globalThis.loadArtImage(path)
 else {im=new Image();im.src=path;await im.decode()}
 if(!im.width||!im.height||Math.abs(im.width/im.height-rec.width/rec.height)>.02)throw Error('Wrong dimensions')
 return im
}
// A missing highlight mask must never block or suppress the base artwork.
function loadLight(k,rec){
 if(!rec.emissive||emission.has(k))return
 emission.set(k,null)
 bitmap(rec.emissive,rec).then(im=>{
  const texture=new T.Texture(im)
  texture.needsUpdate=true;emission.set(k,texture)
 }).catch(()=>emission.delete(k))
}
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
  const im=await bitmap(path,rec)
  if(!low)loadLight(k,rec)
  const map=new T.Texture(im);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  cache.set(id,map);return map
 })().catch(()=>{pending.delete(id);return null}))
 return pending.get(id)
}
// Only public card identities reach this fallback. The set design never uses the hidden key.
export function badge(k,seat,compact=false){
 const id=(k||'set')+seat+(compact?'mini':'')
 if(!badges.has(id)){
  const tex=texture(640,226,g=>{
   const tint=seat==='y'?'#77faff':'#ff9dff'
   const path=points=>{g.beginPath();for(const [i,[x,y]] of points.entries())i?g.lineTo(x,y):g.moveTo(x,y);g.closePath()}
   const shade=g.createLinearGradient(28,0,611,194)
   shade.addColorStop(0,seat==='y'?'#0d5477f2':'#532273f2')
   shade.addColorStop(.38,'#070f27fa');shade.addColorStop(.84,'#101532fa')
   shade.addColorStop(1,seat==='y'?'#143f61f0':'#5a2662f0')
   g.fillStyle=shade;g.strokeStyle=tint;g.lineWidth=5
   path([[17,68],[79,17],[620,17],[620,158],[560,209],[17,209]])
   g.fill();g.stroke()
   g.fillStyle=tint
   path([[16,42],[61,8],[76,8],[16,58]]);g.fill()
   path([[625,168],[567,218],[604,218],[625,194]]);g.fill()
   g.fillRect(26,148,576,1.6)
   g.textAlign='center'
   if(!k){g.font='bold 54px Rajdhani, sans-serif';g.fillText('◇   SET   ◇',320,125);return}
   const d=cards[k]
   if(compact){
    g.fillStyle='#fff';g.font='bold 92px Rajdhani, sans-serif'
    const wrap=d.name.split(' ').slice(1).reduce((a,_,i)=>{
     const j=d.name.split(' ').slice(0,i+1).join(' ').length
     return Math.abs(d.name.length/2-j)<Math.abs(d.name.length/2-a)?j:a
    },0)
    if(wrap&&d.name.length>15){
     g.font='bold 63px Rajdhani, sans-serif'
     g.fillText(d.name.slice(0,wrap),334,80,526)
     g.fillText(d.name.slice(wrap+1),318,137,552)
    }else g.fillText(d.name,320,121,546)
    g.fillStyle=tint;g.font='bold 58px Rajdhani, sans-serif';g.fillText('C    /    '+stats(d),304,196,450)
    return
   }
   g.font='bold 30px Rajdhani, sans-serif'
   g.fillText('TIER C    /    '+(d.extra||d.attribute||'MONSTER').toUpperCase()+'     •     '+stat(d),329,56,490)
   g.fillStyle='#fff';g.font='bold 63px Rajdhani, sans-serif';g.fillText(d.name,320,127,558)
   g.font='bold 42px Rajdhani, sans-serif';g.fillStyle=tint;g.fillText(stats(d),307,193,474)
  })
  if(badges.size>=48){
   const oldest=badges.keys().next().value
   badges.get(oldest).dispose();badges.delete(oldest)
  }
  badges.set(id,tex)
 }
 return badges.get(id)
}
const tint=seat=>seat==='a'?0xe353ff:0x36eaff
function film(map,seat){
 const m=new T.MeshBasicMaterial({map,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,alphaTest:.012})
 m.name='Prism • alpha edge'
 const u=m.userData.prism={silhouette:{value:0},isArt:{value:0},lightMap23:{value:map},maskOn:{value:0},detail:{value:1},outgoing:{value:0},clock:{value:0},sideTint:{value:new T.Color(tint(seat))},reveal:{value:1},power:{value:0}}
 m.customProgramCacheKey=()=> 'iris26'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.fragmentShader='uniform float silhouette,clock,reveal,power,detail,outgoing,isArt,maskOn; uniform sampler2D lightMap23; uniform vec3 sideTint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 coord=vMapUv;
  float distanceFade=smoothstep(8.5,16.,gl_FragCoord.w>0.?1./gl_FragCoord.w:10.);
  float band=1.-smoothstep(.0,.085,abs(coord.y-fract(clock*.31)));
  float seed=fract(sin(dot(floor(coord*vec2(147.,106.)),vec2(53.1,12.7)))*3129.);
  float row=floor(coord.y*90.);
  float phase=fract(sin(row*32.+floor(clock*14.))*973.);
  float fault=isArt*smoothstep(.84,1.,phase)*band*detail;
  coord.x+=(.0006*band+.002*fault)*sin(90.*coord.y+clock*6.);
  vec4 art=texture2D(map,coord);
  vec2 stepUV=min(fwidth(vMapUv)*1.12,vec2(.014));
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
  float arc=sin(coord.x*18.+coord.y*8.+clock*4.);
  float emission=maskOn>.5?texture2D(lightMap23,coord).r:0.;
  float light=emission*art.a*(.09+.21*band+.1*arc*arc+.19*power);
  float pulse=pow(max(0.,cos(clock*3.3-atan(coord.y-.48,coord.x-.5)*4.)),9.);
  float sweep=reveal*1.34-.13-field+(seed-.5)*.145+.015*cos(coord.x*46.+clock*2.);
  float flare=1.-smoothstep(0.,.064,abs(sweep));
  float lines=sin(gl_FragCoord.y*1.88-clock*3.);
  vec3 energy=sideTint*(rim*(.78+.21*sin(clock*4.+coord.y*12.))+.09*band+flare*.88+power*.33);
  float spark=pow(max(0.,sin(23.*coord.x+7.*coord.y-clock*3.7)),8.);
  vec3 ice=mix(sideTint,vec3(1.),.55);
  energy+=ice*(rim*(.35+.65*spark)+ridge*.15+fault*.13+flare*.36);
  energy*=mix(.26,1.,isArt);
  energy+=ice*(light+isArt*(pulse*rim*.68+flare*.25+ridge*.07));
  vec3 body=art.rgb*(.988+.018*lines+.009*cos(clock*11.));
  diffuseColor.rgb=mix(body,vec3(.16,.25,.44),.11*distanceFade)+energy;
  float wipe=smoothstep(.02,.32,silhouette-.19*(coord.x-.5)+.16*(coord.y-.5));
  vec3 backlight=vec3(.016,.026,.086)+ice*(rim*1.33+ridge*.23+flare*.08);
  diffuseColor.rgb=mix(diffuseColor.rgb,backlight,wipe*step(.0001,silhouette));
  float keyline=isArt*smoothstep(.038,.38,ridge)*(1.-smoothstep(.06,.64,art.a+rim*.39));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.012,.053),keyline*.96);
  diffuseColor.a*=min(1.,art.a*.982+rim*.38+keyline*.86)*smoothstep(-.03,.03,sweep);
  `)
 }
 return m
}
// A single transparent, depth-tested projector disc with anti-aliased ticks
// and rising motes lives under each approved matte. No fullscreen glow pass.
function projector(root,u){
 const mat=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 v;
  void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform float clock,reveal,power,detail;
  uniform vec3 sideTint;
  void main(){
   vec2 a=(v-vec2(.5,.19))*vec2(2.12,6.);
   float r=length(a),w=max(.012,fwidth(r));
   float angle=atan(a.y,a.x);
   float spokes=smoothstep(.82,.94,cos(36.*angle-2.*clock));
   float blade=smoothstep(-.32,.32,cos(3.*angle+clock*2.));
   float inner=1.-smoothstep(.008,.008+w,abs(r-.67));
   float outer=1.-smoothstep(.012,.012+w,abs(r-.85));
   float edge=(inner*.52+outer*(.29+.55*blade)+spokes*(1.-smoothstep(.03,.03+w,abs(r-.945)))*detail)*.021/max(.021,w);
   float glow=exp(-abs(r-.83)*9.)*.24+exp(-r*r*3.)*.3;
   vec2 m=v*vec2(19.,2.);
   float seed=fract(sin(floor(m.x)*23.6)*762.5);
   m.y-=clock*(.33+seed*.55)+seed;
   float point=(1.-smoothstep(.019,.14,length((fract(m)-.5)*vec2(1.,1.8))))*smoothstep(.22,.35,v.y)*(1.-smoothstep(.46,1.,v.y));
   float fade=smoothstep(.0,.25,reveal)*(1.-smoothstep(.96,1.13,abs(a.x)));
   gl_FragColor=vec4(mix(sideTint,vec3(1.),.19+point*.41),fade*(glow+edge+point*detail)*(.84+power*.32));
   #include <colorspace_fragment>
  }`
 })
 const disc=mesh(root,new T.PlaneGeometry(),mat)
 disc.renderOrder=5
 return disc
}
export function entity(c,low=false){
 const k=c.face?c.key:null,seat=c.controller,rec=record(k),root=group(null)
 const plane=mesh(root,new T.PlaneGeometry(),film(badge(k,seat),seat))
 plane.renderOrder=6
 const u=plane.material.userData.prism,orbits=[],markers=[]
 let disc,mini=false
 const h={root,o:root,plane,rec,width:1,height:1,loaded:false}
 function assign(map,art){
  plane.material.map=map
  const ratio=map.image.width/map.image.height
  h.width=plane.scale.x=Math.min(1,ratio);h.height=plane.scale.y=Math.min(1,1/ratio)
  h.loaded=art;u.isArt.value=art?1:0
  if(art&&!disc){
   disc=projector(root,u)
   disc.scale.set(Math.min(.85,.92*h.width),Math.min(.53,.68*h.height),1)
  }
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
  if(!h.loaded&&k&&mini!==!!opt.compact){
   mini=!!opt.compact
   plane.material.map=badge(k,seat,mini)
  }
  if(disc){
   disc.position.set(plane.position.x,plane.position.y-.43*h.height+.31*disc.scale.y,-.025)
   disc.visible=open>.025&&!opt.far
   const mask=emission.get(k)
   u.maskOn.value=mask&&!low&&!opt.far?1:0
   u.lightMap23.value=mask||plane.material.map
  }
  u.silhouette.value=opt.silhouette||0;u.outgoing.value=opt.dissolve?1:0;u.detail.value=low||opt.far?0:1;u.clock.value=opt.reduce?0:t;u.reveal.value=open;u.power.value=charge;u.sideTint.value.setHex(tint(opt.seat||seat))
  plane.material.opacity=opt.opacity??1
  root.visible=open>.001&&plane.material.opacity>.01
  orbits.forEach((m,i)=>{const a=(opt.reduce?0:t)*2.4+i*tau/orbits.length;m.position.set(.49*Math.cos(a),.28*Math.sin(a),.31*Math.sin(a))})
 }
 h.remove=h.dispose=()=>{alive=false;root.removeFromParent();for(const m of [plane,...orbits,...markers,...(disc?[disc]:[])]){if(!orbits.includes(m))m.geometry.dispose();m.material.dispose()}}
 return h
}
