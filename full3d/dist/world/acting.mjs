import {T,V} from './parts.mjs'
const {clamp,smoothstep}=T.MathUtils
// Wrist key poses in vehicle coordinates. X uses the active hand's side.
const paths={
 draw:[[.25,.16,1.05,.39],[.56,.31,1.24,.18],[.85,.42,1.16,.24]],
 activate:[[.24,.24,1.24,.17],[.57,.49,1.25,.14],[.85,.29,1.17,.36]],
 synchro:[[.08,.19,1.16,.29],[.18,.28,1.28,.12],[.29,.46,1.37,.17],[.42,.31,1.58,.14],[.56,.29,1.54,.17],[.78,.25,1.25,.33]],
 fusion:[[.18,.45,1.12,.16],[.45,.32,1.44,.15],[.72,.03,1.27,.27],[.87,.19,1.18,.32]],
 xyz:[[.20,.24,1.27,.17],[.53,.48,1.40,.10],[.71,.33,1.16,.30]],
 ritual:[[.23,.13,1.19,.16],[.51,.22,1.52,.10],[.81,.42,1.22,.21]],
 pendulum:[[.18,.12,1.3,.14],[.45,.48,1.21,.11],[.66,.32,1.43,.19],[.88,.09,1.20,.23]],
 link:[[.24,.31,1.43,.14],[.50,.14,1.28,.28],[.80,.46,1.30,.17]],
 attack:[[.24,.43,1.30,-.05],[.44,.24,1.24,.41],[.75,.19,1.21,.43]],
 victory:[[.20,.27,1.28,.16],[.43,.35,1.6,.064],[.7,.31,1.50,.083]],
 negate:[[.20,.25,1.36,.22],[.65,.065,1.27,.21]]
}
export function keyPose(action,p,pose,t,v,lean,id){
 const path=paths[action]||(['normal','special','flip'].includes(action)?paths.activate:null)
 const g=clamp(pose||0,0,1),rush=clamp(v/70,0,1)
 const side=action==='attack'||action==='draw'?-1:1
 const contact=V(.286,id==='a'?1.048:1.032,.197),wrist=contact.clone()
 if(path){
  let prev=path[0],next=path.at(-1)
  for(let i=1;i<path.length;i++)if(p<path[i][0]){next=path[i];prev=path[i-1];break}
  if(p>=next[0])prev=next
  const k=prev===next?1:smoothstep(p,prev[0],next[0])
  wrist.lerp(V(...prev.slice(1)).lerp(V(...next.slice(1)),k),Math.min(1,g*1.37))
 }
 const hit=(action==='damage'||action==='negate')?g:0,down=action==='defeat'?g:0
 const effort=path?g:0,bank=clamp(lean,-.65,.65)
 const throttle=action==='acceleration'?g||.5:0
 const brake=action==='brake'?g||.5:0
 const inhale=.014*Math.sin(t*3.92)+.008*Math.sin(t*5.37+.55)
 const impulse=hit*Math.sin(Math.PI*clamp(p*1.6,0,1))
 const tilt=.68+.14*rush+inhale+.11*throttle-.14*brake-.29*effort-.18*impulse+.12*down
 const lift=(id==='a'?-.06:0)-tilt-.08-.14*effort+.17*hit+.42*down+.02*Math.sin(t*3.6)
 const windup=action==='synchro'?smoothstep(p,.04,.18)*(1-smoothstep(p,.18,.34)):0
 const release=action==='synchro'?smoothstep(p,.25,.41)*(1-smoothstep(p,.52,.77)):0
 if(g>0){wrist.z+=g*(.064*windup-.09*release);wrist.x+=g*.046*release}
 const stretch=path?smoothstep(g,.01,.9):0
 const handOpen=action==='victory'?.07:action==='attack'?.5:action==='draw'?.42:action==='synchro'?1-windup*.9:.9
 const stamp=action==='synchro'?release:action==='attack'?smoothstep(p,.25,.45)*(1-smoothstep(p,.6,.85)):0
 const twist=-side*stretch*(action==='synchro'?.21-.19*windup+.11*release:action==='attack'?.27-.29*(1-stamp):.18)
 const chant=(path&&action!=='draw'&&action!=='victory')?g*(.52+.48*stamp):0
 return {wrist,side,contact,tilt,lift,hit,down,effort,rush,stretch,
  handOpen,stamp,chant,twist,bank,ear:bank*.6+.05*Math.sin(.99*t)+effort*(.25-.42*p),
  look:bank*.5+.08*Math.sin(.95*t)-side*effort*(.25-.20*stamp),grin:action==='victory'||action==='draw'?g:0}
}
export function facePose(faces,t,s){
 const {hit,down,grin,effort,chant}=s
 const blink=Math.max(Math.pow(Math.max(0,Math.cos(1.65*t+1.07)),260),hit*.52,down*.73)
 const pulse=clamp(.52+.32*Math.sin(t*15)+.17*Math.sin(t*21.55),0,1)
 for(const [a,keys] of faces){
  for(const [k,i] of keys){
   let w=0
   if(/eye_def_c$|eye_close1[rl]$|blink$/.test(k))w=blink
   else if(/blw_ang1|brw_ang[rl]|eye_ang1/.test(k))w=(.12+chant*.55+hit*.17)*(1-blink)
   else if(/blw_sap|brw_sad[rl]/.test(k))w=down*.7
   else if(/mth_smile1|mth_r1/.test(k))w=grin*.75
   else if(/mth_a$/.test(k))w=chant*(.12+pulse*.5)+hit*.16
   else if(/mth_o$/.test(k))w=chant*(1-pulse)*.23
   else if(/mth_i$/.test(k))w=hit*.22
   else if(/mth_e$/.test(k))w=chant*(1-pulse)*.16
   else if(/eye_smile1|eye_lgh[rl]$|blw_smile1/.test(k))w=grin*.43*(1-blink)
   else if(/mth_sap$/.test(k))w=down*.55
   a[i]=w
  }
 }
}
// Thin-lacquer reflection approximation. Sample two directions of light bars
// in the moving vehicle's view, without allocating another scene capture.
export function roadFinish(m,white,sweep,amount){
 const accent=white?'vec3(.05,.77,1.)':'vec3(.76,.18,1.)'
 m.customProgramCacheKey=()=>accent+':'+amount
 m.onBeforeCompile=shader=>{
  shader.uniforms.travel=sweep
  shader.fragmentShader='uniform float travel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 Vdir=normalize(vViewPosition);
    vec3 reflected=reflect(-Vdir,normal);
    float fres=1.-clamp(abs(dot(Vdir,normal)),0.,1.);
    fres=fres*fres;
    float horiz=reflected.y+reflected.x*.14;
    float soft=1.-smoothstep(.0,.24,abs(horiz-.12));
    float signBand=1.-smoothstep(.01,.048,abs(horiz-.18));
    float lamp=pow(max(.0,cos(5.*reflected.x-1.6*reflected.y+travel)),14.);
    vec3 wet=(soft*.23+signBand*.45+fres*.85)*${accent};
    wet+=vec3(.81,.87,1.)*(.03+lamp*.27)*smoothstep(-.08,.92,reflected.y);
    wet+=vec3(.68,.11,.43)*smoothstep(.77,.99,-reflected.y)*.22;
    outgoingLight=outgoingLight*(1.-.14*${amount.toFixed(3)})+wet*${amount.toFixed(3)};
    #include <opaque_fragment>`)
 }
}
export function racingMaterial(o){
 const m=o.material,name=m.name,skin=/Face|Skin/.test(name)
 const params={color:m.color,map:m.map,side:T.DoubleSide,alphaTest:m.alphaTest,transparent:m.transparent,depthWrite:m.depthWrite,name}
 // Respect authored transparent face layers. No geometry added over the eyes.
 if(/Cheek|Iris|Eyeline|Mouth/.test(name)){
  const face=new T.MeshBasicMaterial(params)
  if(name.includes('Iris'))face.color.multiplyScalar(1.15)
  return face
 }
 const hair=/Hair/.test(name),violet=name.startsWith('yuji'),metal=name.includes('BodyMetal')
 const mat=new T.MeshToonMaterial(params)
 const edge=violet?'vec3(.58,.18,.91)':hair?'vec3(.82,.12,.24)':'vec3(.08,.56,.94)'
 mat.customProgramCacheKey=()=>[edge,skin,hair,metal].join()
 mat.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(vViewPosition);
   float rim=1.-clamp(abs(dot(v,normal)),0.,1.);
   float edge=rim*rim*rim;
   float key=dot(normal,normalize(vec3(.36,.65,.63)));
   float diffuseStep=smoothstep(-.18,-.04,key);
   vec3 albedo=diffuseColor.rgb;
   ${skin?`
     vec3 tone=mix(vec3(.84,.61,.75),vec3(1.08,1.015,1.04),diffuseStep);
     outgoingLight=albedo*tone+edge*vec3(.17,.07,.20);
   `:hair?`
     float crown=dot(normal,normalize(vec3(-.25,.77,.19)));
     float ribbon=1.-smoothstep(.015,.105,abs(crown-.54));
     outgoingLight=albedo*(.76+.36*diffuseStep)+outgoingLight*.21;
     outgoingLight+=ribbon*vec3(.28,.21,.34)*(.44+.44*diffuseStep);
     outgoingLight+=edge*${edge}*.6+vec3(.05,.1,.21)*smoothstep(.85,1.,-normal.x);
   `:`
     float hit=pow(clamp(dot(normal,normalize(vec3(.42,.77,.38)+v)),0.,1.),${metal?'40.':'16.'});
     vec3 toon=albedo*mix(vec3(.55,.60,.85),vec3(1.09,1.05,1.09),diffuseStep);
     outgoingLight=mix(toon,outgoingLight,.24)+hit*vec3(.87,.83,1.)*${metal?'.54':'.073'};
     outgoingLight+=${edge}*edge*.61+vec3(.10,.23,.36)*edge*smoothstep(.1,.85,-normal.x);
   `}
   #include <opaque_fragment>`)
 }
 return mat
}

// Additional swept locks for the existing short-haired Agoni rig.
// Control points live in the source GLB's centimetre head coordinates.
export function sweptHair(head){
 const pos=[],cols=[]
 const tri=(a,b,c,m)=>{pos.push(...a,...b,...c);const x=new T.Color(m);for(let i=0;i<3;i++)cols.push(x.r,x.g,x.b)}
 function lock(a,b,c,width,normal,shade){
  const curve=new T.QuadraticBezierCurve3(V(...a),V(...b),V(...c))
  let prev
  for(let i=0;i<=5;i++){
   const t=i/5,p=curve.getPoint(t),forward=curve.getTangent(t)
   const tangent=forward.clone().cross(V(...normal)).normalize()
   const n=tangent.clone().cross(forward)
   const w=width*(1-t)*(.82+.55*Math.sin(t*Math.PI))
   const row=[[1,0],[.42,.38],[.16,.48],[-.75,.17],[-1,-.14],[0,-.63]].map(([u,v])=>p.clone().addScaledVector(tangent,w*u).addScaledVector(n,w*v).toArray())
   if(prev)for(let j=0;j<6;j++){
    const idx=(j+1)%6,col=[shade,0xc694fd,0x7944aa,0x582281,0x32185b,0x432267][j]
    tri(prev[j],prev[idx],row[j],col)
    if(i!==5)tri(row[j],prev[idx],row[idx],col)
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
  lock(root([2,15,6]),root([4.6,13.7,12.8]),root([7.9,7.4+delta,9.6]),2.5,[0,.08,1],0xaa78ca)
  lock(root([1,12,-6]),root([2,11,-15]),root([8,8+delta,-19]),3.4,[0,.2,-1],0x73439b)
 }
 lock([-1,14,5.4],[-5,21.6,-3],[-4,23,-11],4.3,[0,1,.12],0x8156bc)
 lock([0,16,5.5],[3,14.8,13.2],[-2,7.5,11.7],3.2,[0,0,1],0x8561c3)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x160527}));m.name='Agoni swept locks';head.add(m)
}
