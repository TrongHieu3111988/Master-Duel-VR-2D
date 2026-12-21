import {T,V} from './parts.mjs'
const {clamp,smoothstep}=T.MathUtils
// Wrist key poses in vehicle coordinates. X uses the active hand's side.
const paths={
 start:[[.16,.2,1.14,.24],[.42,.18,1.4,.1],[.56,.37,1.31,.31],[.77,.33,1.19,.35]],
 select:[[.22,.26,1.14,.23],[.51,.13,1.18,.33],[.69,.11,1.15,.37],[.84,.22,1.12,.25]],
 chain:[[.19,.38,1.21,.06],[.38,.43,1.4,.15],[.59,.14,1.26,.36],[.8,.23,1.21,.32]],
 spell:[[.19,.2,1.15,.21],[.32,.14,1.29,.34],[.48,.46,1.39,.18],[.7,.44,1.32,.25],[.87,.29,1.18,.28]],
 trap:[[.14,.34,1.16,.12],[.4,.1,1.29,.29],[.54,.07,1.42,.16],[.68,.34,1.36,.21],[.83,.37,1.14,.2]],
 normal:[[.14,.18,1.16,.29],[.36,.16,1.31,.12],[.60,.34,1.25,.38],[.82,.27,1.13,.31]],
 special:[[.17,.28,1.14,.25],[.41,.43,1.29,.11],[.58,.21,1.46,.15],[.76,.28,1.4,.24],[.89,.25,1.21,.27]],
 draw:[[.25,.16,1.05,.39],[.56,.31,1.24,.18],[.85,.42,1.16,.24]],
 activate:[[.15,.24,1.18,.26],[.26,.12,1.24,.29],[.40,.20,1.35,.22],[.54,.51,1.30,.27],[.66,.47,1.27,.30],[.83,.32,1.20,.24]],
 handtrap:[[.12,.28,1.14,.18],[.24,.14,1.22,.21],[.36,.09,1.38,.12],[.48,.31,1.43,.19],[.54,.445,1.38,.24],[.72,.39,1.29,.20],[.88,.30,1.16,.25]],
 synchro:[[.045,.275,1.135,.23],[.102,.166,1.20,.24],[.155,.097,1.30,.12],[.195,.21,1.37,.08],[.246,.485,1.52,.135],[.272,.462,1.552,.145],[.323,.426,1.505,.158],[.418,.327,1.616,.125],[.51,.324,1.574,.122],[.615,.395,1.409,.218],[.744,.31,1.219,.22]],
 fusion:[[.18,.45,1.12,.16],[.45,.32,1.44,.15],[.72,.03,1.27,.27],[.87,.19,1.18,.32]],
 xyz:[[.20,.24,1.27,.17],[.53,.48,1.40,.10],[.71,.33,1.16,.30]],
 ritual:[[.23,.13,1.19,.16],[.51,.22,1.52,.10],[.81,.42,1.22,.21]],
 pendulum:[[.18,.12,1.3,.14],[.45,.48,1.21,.11],[.66,.32,1.43,.19],[.88,.09,1.20,.23]],
 link:[[.24,.31,1.43,.14],[.50,.14,1.28,.28],[.80,.46,1.30,.17]],
 attack:[[.17,.36,1.24,.04],[.275,.45,1.35,-.05],[.42,.24,1.32,.46],[.51,.20,1.26,.44],[.68,.22,1.25,.43],[.82,.28,1.22,.28]],
 victory:[[.20,.27,1.28,.16],[.43,.35,1.6,.064],[.7,.31,1.50,.083]],
 negate:[[.16,.33,1.24,.24],[.32,.21,1.40,.25],[.465,.08,1.31,.32],[.54,.11,1.28,.31],[.74,.25,1.22,.21]]
}
export function keyPose(action,p,pose,t,v,lean,id){
 const path=paths[action]||(['normal','special','flip'].includes(action)?paths.activate:null)
 const g=clamp(pose||0,0,1),rush=clamp(v/70,0,1)
 const side=action==='attack'||action==='draw'?-1:1
 const contact=id==='a'?V(.286,1.066,.230):V(.337,1.071,.199),wrist=contact.clone()
 if(path){
  let prev=path[0],next=path.at(-1)
  for(let i=1;i<path.length;i++)if(p<path[i][0]){next=path[i];prev=path[i-1];break}
  if(p>=next[0])prev=next
  const key=V(...prev.slice(1))
  if(prev!==next){
   // Non-uniform cubic tangents carry the wrist through the passing poses.
   const a=path[Math.max(0,path.indexOf(prev)-1)],b=path[Math.min(path.length-1,path.indexOf(next)+1)]
   const h=next[0]-prev[0],u=clamp((p-prev[0])/h,0,1)
   key.lerp(V(...next.slice(1)),u*u*(3-2*u))
   if(prev!==a)key.addScaledVector(V(...next.slice(1)).sub(V(...a.slice(1))),u*(1-u)**2*h/(next[0]-a[0]))
   if(next!==b)key.addScaledVector(V(...b.slice(1)).sub(V(...prev.slice(1))),u*u*(u-1)*h/(b[0]-prev[0]))
  }
  // Free the cuff vertically before it can sweep into the collar or end stop.
  // Running the same gate in reverse also seats the hand from above.
  wrist.y+=.067*smoothstep(g,.01,.33)
  wrist.lerp(key,smoothstep(g,.21,.82))
 }
 const hit=(action==='damage'||action==='negate')?g:0,down=action==='defeat'?g:0
 const effort=path?g:0,bank=clamp(lean,-.65,.65)
 const throttle=action==='acceleration'?g||.5:0
 const brake=action==='brake'?g||.5:0
 const inhale=.011*Math.sin(t*2.56)+.004*Math.sin(t*5.12+.55)+rush*.003*Math.sin(t*8.6)
 const impulse=hit*Math.sin(Math.PI*clamp(p*1.6,0,1))
 const tilt=(id==='a'?.49:.505)+.093*rush+inhale+.08*throttle-.088*brake+.066*effort-.11*impulse+.12*down
 const lift=(id==='a'?-.06:0)-tilt-.08-.034*effort+.17*hit+.42*down+.02*Math.sin(t*3.6)
 const windup=action==='synchro'?smoothstep(p,.018,.117)*(1-smoothstep(p,.154,.234)):0
 const release=action==='synchro'?smoothstep(p,.16,.255)*(1-smoothstep(p,.49,.73)):0
 if(g>0){wrist.z+=g*(.064*windup-.048*release);wrist.x+=g*.012*release}
 const stretch=path?smoothstep(g,.01,.84):0
 const sweep=(a,b,c,d)=>smoothstep(p,a,b)*(1-smoothstep(p,c,d))
 const digital=['activate','chain','handtrap','spell','trap'].includes(action)
 const spread=digital?sweep(.29,.495,.62,.84):action==='negate'?sweep(.13,.30,.45,.69):0
 const handOpen=digital?.32+.67*spread:action==='negate'?.39+.59*spread:action==='victory'?.07:action==='attack'?.5:action==='draw'?.42:action==='synchro'?1-windup*.9:.9
 const stamp=action==='synchro'?release:action==='attack'?sweep(.255,.42,.56,.79):spread
 const twist=-side*stretch*(action==='synchro'?.21-.19*windup+.065*release:action==='attack'?.29-.34*(1-stamp):digital?.10+.20*spread:action==='negate'?.24-.30*spread:.18)
 const chant=(path&&!['draw','victory','select'].includes(action))?g*(.52+.48*stamp):0
 // Acquire the card ahead of the sweep, then follow the projected energy.
 const focus=path?effort*sweep(.012,.10,.19,.35):0
 const scan=action==='turn'?-.36*g:action==='select'?.18*g:0
 const gaze=action==='select'?.18*g:action==='draw'?.11*g:-.085*stamp
 // Anticipate the wrist, then carry the chin through the hit and let it settle.
 const leadIn=effort*Math.exp(-(((p-.122)/.075)**2))
 const recover=effort*Math.sin((p-.29)*11)*smoothstep(p,.25,.4)*(1-smoothstep(p,.48,.81))
 return {rival:id==='a',action,progress:p,wrist,side,contact,tilt:tilt+.084*leadIn-.021*recover,lift:lift+gaze-.082*leadIn+.052*recover+.15*focus-.048*stamp*effort,hit,down,effort,rush,stretch,
  handOpen,stamp,chant,twist,bank,focus,ear:bank*.6+.05*Math.sin(.99*t)+effort*(.25-.42*p),
  look:scan+bank*.5+.045*Math.sin(.95*t)-side*effort*(.18-.20*stamp)+side*.29*focus,grin:action==='victory'||action==='draw'?g:0}
}
export {facePose} from './expression25.mjs'
import {racingMaterial,roadFinish} from './lacquer.mjs'
export {racingMaterial,roadFinish}

// Additional swept locks for the existing short-haired Agoni rig.
// Control points live in the source GLB's centimetre head coordinates.
export function sweptHair(head){
 // A continuous curved blade, ridge and narrow reflected band along each lock.
 // Work indexed while computing smooth normals. Expand for the DCC writer.
 const pos=[],cols=[],index=[]
 function lock(a,b,c,width,normal,shade){
  const curve=new T.QuadraticBezierCurve3(V(...a),V(...b),V(...c))
  const section=[[-1,-.10,.3],[-.83,.065,.62],[-.45,.285,.78],[.04,.44,1],[.24,.48,1.05],[.405,.42,.91],[.47,.397,1.23],[.535,.36,1.04],[.9,.084,.78],[1,-.04,.5],[.36,-.38,.43],[-.44,-.34,.36]]
  const n=section.length,guide=V(...normal).normalize(),tone=new T.Color(shade)
  const h=new T.Color(0xae76fb), base=new T.Color(0x271346)
  let prev
  for(let i=0;i<=10;i++){
   const t=i/10,p=curve.getPoint(t),forward=curve.getTangent(t)
   const cross=forward.clone().cross(guide).normalize(),axis=cross.clone().cross(forward)
   const w=width*(1-t)*(.89+.48*Math.sin(t*Math.PI)),row=pos.length/3
   const gleam=Math.exp(-((t-.52)**2)/.023)
   const count=i===10?1:n
   for(let j=0;j<count;j++){
    const [u,v,f]=section[j]
    const color=base.clone().lerp(tone,.49+.51*smoothstep(t,0,.34))
     .lerp(h,(.09+.38*gleam+.13*t)*Math.max(0,v+.41)).multiplyScalar(f)
    const q=p.clone().addScaledVector(cross,w*u).addScaledVector(axis,w*v)
    pos.push(q.x,q.y,q.z);cols.push(color.r,color.g,color.b)
   }
   if(i)for(let j=0;j<n;j++){
    const k=(j+1)%n
    if(i===10)index.push(prev+j,row,prev+k)
    else index.push(prev+j,row+j,prev+k,prev+k,row+j,row+k)
   }
   prev=row
  }
 }
 for(let sign of [-1,1]){
  const root=([x,y,z])=>[sign*x,y,z],delta=sign===1?1:0
  for(let i=0;i<5;i++){
   lock(root([.6+i*1.43,16.1-i*.87,4.4-i*1.6]),
        root([4.4+i*1.95,21.7-i*1.36,-3.2-i*2.1]),
        root([8.4+i*1.9,20-i*3.27+delta,-12-i*1.53]),3.3-i*.16,[sign*.45,.85,-.2],0x553089)
  }
  lock(root([3,14,4.5]),root([9.5,15,8]),root([13.2,9,-1]),3.75,[sign*.55,.24,.85],0x7d56a6)
  lock(root([7,12,1.7]),root([9.3,9.7,-4.8]),root([14,4.3,-10]),2.8,[sign,0,0],0x5e3d86)
  lock(root([6,9,-2]),root([8.9,6.4,-8]),root([9.5,2,-14]),2.8,[sign,0,0],0x553680)
  lock(root([5.8,13.7,5.8]),root([9.8,12.4,9.7]),root([10.1,6.4+delta,5.2]),1.14,[sign*.55,.18,.85],0x824aca)
  lock(root([4,12,2]),root([10.8,12,-4.8]),root([15.4,7.6+delta,-12.8]),1.23,[sign*.78,.5,.18],0x723db0)
  lock(root([2,15,6]),root([4.6,13.7,12.8]),root([7.9,7.4+delta,9.6]),2.5,[0,.08,1],0xaa78ca)
  lock(root([1,12,-6]),root([2,11,-15]),root([8,8+delta,-19]),3.4,[0,.2,-1],0x73439b)
 }
 lock([-1,14,5.4],[-5,21.6,-3],[-4,23,-11],4.3,[0,1,.12],0x8156bc)
 lock([0,16,5.5],[3,14.8,13.2],[-2,7.5,11.7],3.2,[0,0,1],0x8561c3)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 g.setIndex(index);g.computeVertexNormals()
 const m=new T.Mesh(g.toNonIndexed(),new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide,name:"yuji_HairSweep"}));m.name='Agoni swept locks';m.material=racingMaterial(m);head.add(m)
}
