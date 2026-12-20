// Hoshimi Bay. Metres in world space. The upper two-track guideway
// bridges both racing decks. The quay road passes under both decks.
// The inside return lane splits around the western waterfront district.
import {T,V,flat,group,mesh} from './parts.mjs'
const align=(points,loop=true)=>{
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),loop)
 path.arcLengthDivisions=1200
 const len=path.getLength(),n=Math.ceil(len/2.5)
 const pointsAt=Array.from({length:n+1},(_,i)=>path.getPointAt(i/n))
 function at(t){
  const u=T.MathUtils.clamp(t*n,0,n),i=Math.min(n-1,Math.floor(u))
  return pointsAt[i].clone().lerp(pointsAt[i+1],u-i)
 }
 function section(t){
  const p=at(t),e=1/n
  const z=at(loop?(t+e)%1:t+e).sub(at(loop?(1+t-e)%1:t-e)).normalize()
  const x=V(0,1,0).cross(z).normalize(),y=z.clone().cross(x)
  return {p,x,z,y,point:(u,v,w=0)=>p.clone().addScaledVector(x,u).addScaledVector(y,v).addScaledVector(z,w)}
 }
 return {pointsAt,len,section,n}
}
const rail=align([
 [-92,35,-99],[-78,35,-133],[-49,36,-150],[-28,36,-157],[-14,36,-160],
 [26,36,-180],[81,34,-223],[146,32,-231],[184,31,-206],[192,29,-161],
 [193,28,-82],[181,27,-21],[148,28,-5],[112,30,-20],[73,33,-41],
 [30,35,-42],[-6,36,-38],[-53,36,-33],[-87,36,-54]
])
const quay=align([
 [-66,10,84],[-46,9,55],[-10,8,49],[34,8,49],[78,10,47],[111,12,18],
 [116,13,-39],[116,12,-126],[117,12,-179],[138,12,-202],[171,11,-198],
 [189,10,-169],[187,11,-112],[177,14,-57],[164,17,-1],[163,19,60],
 [139,18,103],[89,14,119],[40,10,118],[-14,9,118],[-48,10,113]
])
// Avoid the high speed corridor, station lots, and central spire foundations.
// A widened inner lane leads into a shallower local arc and rejoins tangentially.
const marginal=align([
 [111,12,18],[111,12,2],[101,13,-24],[81,15,-57],[69,14,-112],
 [80,13,-143],[103,12,-163],[117,12,-179]
],false)
const corridors=[rail,quay,marginal]
const lots=new Set()
for(const line of corridors)for(const v of line.pointsAt){
 const x=Math.round(v.x/6),z=Math.round(v.z/6)
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<=16)lots.add(1000*(x+i)+z+j)
}
export const reserveTransit=(x,z)=>lots.has(1000*Math.round(x/6)+Math.round(z/6))

// Indexed vertex-lit sections use reflected amber from road lights, blue steel
// near the guideway, a deep reveals strip and ivory marker rails.
const ink=0x0c1430,steel=0x364c77,cladding=0x8da0be,rim=0xe0ebff,shadow=0x1c2545
const glow=c=>new T.Color(c).multiplyScalar(2.4)
const gold=glow(0xffab59),day=glow(0xa4fdff),sun=glow(0xffebba),red=glow(0xff3d6a)
function builder(){
 const p=[],c=[],ix=[],uv=[],color=new T.Color()
 function face(a,b,d,e,tint){
  const start=p.length/3
  color.set(tint)
  for(const v of [a,b,d,e]){
   p.push(v.x,v.y,v.z);c.push(color.r,color.g,color.b)
  }
  ix.push(start,start+1,start+2,start,start+2,start+3)
  uv.push(0,0,1,0,1,1,0,1)
 }
 function beam(a,b,w,h,tint){
  const z=b.clone().sub(a).normalize(),x=V(0,1,0).cross(z)
  if(x.lengthSq()<1e-7)x.set(1,0,0)
  x.normalize()
  const y=z.clone().cross(x).multiplyScalar(h*.5)
  x.multiplyScalar(w*.5)
  const end=p=>[p.clone().add(x).add(y),p.clone().sub(x).add(y),p.clone().sub(x).sub(y),p.clone().add(x).sub(y)]
  const lo=end(a),hi=end(b)
  for(let i=0;i<4;i++)face(lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i],new T.Color(tint).multiplyScalar([1,.59,.25,.84][i]))
  face(...lo,tint);face(...hi,tint)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  for(const [key,raw,size] of [['position',p,3],['uv',uv,2],['color',c,3]])g.setAttribute(key,new T.Float32BufferAttribute(raw,size))
  g.setIndex(ix)
  g.computeBoundingBox();g.computeBoundingSphere();return g
 }
 return {face,beam,geometry}
}
function span(g,a,b,guide,w,i,ramp,detail){
 const band=(x,y,X,Y,c)=>g.face(a(x,y),a(X,Y),b(X,Y),b(x,y),c)
 if(!detail){
  band(-w,0,w,0,guide?steel:shadow)
  band(-w+.93,-1.53,w-.93,-1.53,ink)
  for(const d of [-1,1]){
   const edge=(offset,h)=>[d*(w+offset),h]
   const strip=(o,h,O,H,c)=>band(...edge(o,h),...edge(O,H),c)
   strip(0,.78,0,-.32,steel)
   strip(-.21,.86,-.21,.01,cladding)
   strip(-.21,.86,0,.78,guide?day:gold)
   strip(.01,.59,.01,.77,guide?day:sun)
   strip(0,-.32,-.93,-1.53,shadow)
   strip(-.42,-.86,-.97,-1.52,steel)
   strip(-.23,-.57,-.46,-.85,guide?gold:day)
   if(guide){
    for(const u of [1.21,2.76])band(d*(u-.1),.06,d*(u+.1),.06,cladding)
   }else if(!ramp)band(d*.09,.06,d*.22,.06,0xfcb248)
  }
 }else{
  // Recessed diagonal stay panels at the edges, with paired maintenance
  // light bars on the soffit, marker lamps and continuous lane paint.
  for(const d of [-1,1]){
   const skin=(r,y)=>[d*(w+r),y]
   band(...skin(-.97,-1.54),...skin(-1.26,-1.54),i%7===0?day:i%5?gold:ink)
   band(...skin(-.55,.03),...skin(-.68,.03),rim)
   const u=d*(w+.013),h=i%2?.43:-.19,H=.24-h
   g.face(a(u,h),a(u,h+.09),b(u,H+.09),b(u,H),cladding)
   const edge=d*(w-.5)
   if(i%3===0)g.face(a(edge,-1.28),a(.41*d,-1.69),a(.41*d,-1.52),a(edge,-1),steel)
   if(i%5===0){
    g.beam(a(u,-.07),a(u,.91),.12,.15,ink)
    g.beam(a(u,.85),a(u,1.01),.17,.19,day)
   }
  }
 }
}
function footing(g,k,w){
 const p=k.point,H=k.p.y
 // Reinforced flared capitals and split Y bents are centred over a
 // single battered pile. Base extends beneath sea level.
 const r=Math.min(5,.46*H)
 g.beam(p(0,-1.52,-.93),p(0,-1.52,.93),w*2-.91,.48,steel)
 g.beam(p(0,-H-1),p(0,-r),2.23,2.05,steel)
 g.beam(p(0,-H-1),p(0,-H+1),3.81,3.8,shadow)
 for(const d of [-1,1]){
  g.beam(p(d*.58,-r-.61),p(d*(w-1.42),-1.65),1.24,1.35,cladding)
  g.beam(p(d*.75,-r-.74,.76),p(d*(w-1.29),-1.7,.76),.21,.19,day)
 }
}
const within=(p,line,r)=>line.pointsAt.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<r*r)
function segments(stage,road,line,low,material){
 const guide=line===rail,ramp=line===marginal,w=guide?4.25:ramp?1.92:4.38
 const name=guide?'Hoshimi • Aurora rail':ramp?'Quay • coast branch':'Quay • harbor road'
 const roadPoints=Array.from({length:Math.ceil(road.len/4)},(_,i)=>road.frame(i*4))
 const interferes=k=>{
  const p=k.p
  for(const a of roadPoints){
   const j=p.clone().sub(a.p)
   if(j.lengthSq()<1400&&Math.abs(j.dot(a.Z))<4&&j.dot(a.X)>-15.5&&j.dot(a.X)<23)return true
  }
  return guide&&(within(p,quay,7)||within(p,marginal,6))||ramp&&within(p,quay,7)
 }
 const count=Math.ceil(line.len/195),pieces=[]
 const divisions=Math.ceil(line.len/(count*(low?6:3.9)))
 const n=divisions*count
 let last=-12
 for(let c=0;c<count;c++){
  const core=builder(),trim=low?null:builder()
  let a=line.section(c/count)
  for(let j=0;j<divisions;j++){
   const i=c*divisions+j,b=line.section((i+1)/n)
   if(!ramp||i>0&&i<n-1){
    span(core,a.point,b.point,guide,w,i,ramp,false)
    if(trim)span(trim,a.point,b.point,guide,w,i,ramp,true)
   }
   const stride=Math.ceil(34/(line.len/n))
   if(i-last>=stride&&!interferes(a)&&n-i>stride/2){
    footing(core,a,w);last=i
   }
   a=b
  }
  for(const [batch,detail] of [[core,false],[trim,true]])if(batch){
   const g=batch.geometry(),object=mesh(stage,g,material)
   object.name=name+' / '+(detail?'lamps ':'deck ')+(c+1)
   pieces.push({object,detail,bounds:g.boundingBox,triangles:g.index.count/3})
  }
 }
 return pieces
}

// Swept cab sections, flush dark glazing, light bar, running lamps and
// asymmetric front/rear. One draw per vehicle family including all lighting.
function rollingStock(tram){
 const g=builder()
 const hull=tram?[
  [-3.59,.27,.96,2.07],[-3.21,.09,1.33,2.55],[2.69,.09,1.33,2.55],[3.35,.18,1.23,1.88],[3.79,.34,.96,1.14]
 ]:[
  [-2.05,.19,.76,.81],[-1.31,.12,.87,1.16],[-.84,.12,.89,1.32],[.33,.12,.88,1.32],[1.34,.17,.86,.71],[2.13,.22,.76,.54]
 ]
 const rings=hull.map(([z,y,w,h])=>[[0,y],[w,y+.07],[w,h*.49],[w,h*.56],[w*.96,h*.6],[w*.82,h-.12],[w*.68,h],[0,h]].map(([x,v])=>V(x,v,z)))
 for(const d of [-1,1]){
  const section=rings.map(r=>r.map(v=>V(v.x*d,v.y,v.z)))
  for(let j=1;j<section.length;j++){
   const a=section[j-1],b=section[j]
   const paint=tram?[shadow,cladding,day,steel,ink,rim,steel]:[ink,steel,0xff9982,steel,ink,cladding,j===4?ink:steel]
   for(let k=0;k<7;k++)g.face(a[k],a[k+1],b[k+1],b[k],paint[k])
  }
  for(const [ring,front] of [[section[0],false],[section.at(-1),true]]){
   for(let k=1;k<7;k++)g.face(ring[0],ring[k],ring[k+1],ring[0],k===4?ink:steel)
   const z=ring[0].z+(front?.02:-.02),p=(x,y)=>V(d*x,y,z)
   const t=tram?.79:.38
   g.face(p(.11,t),p(.76,t),p(.64,t+.13),p(.23,t+.13),front?day:red)
   if(tram)g.face(p(0,.98),p(.75,.98),p(.68,front?1.11:1.79),p(0,front?1.11:1.79),ink)
  }
  if(tram)for(let j=-3;j<3;j++){
   const p=(z,y)=>V(d*(1.29-.16*(y-1.47)),y,z*.92)
   g.face(p(j,1.6),p(j+.74,1.6),p(j+.74,2.23),p(j,2.23),j%2?sun:cladding)
  }
 }
 return g.geometry()
}
function fleet(stage,material,line,trams,low){
 const count=trams?6:low?10:16,cars=trams?4:1,capacity=count*cars
 const batch=new T.InstancedMesh(rollingStock(trams),material,capacity)
 batch.name=trams?'Aurora • four unit trains':'Quay • passenger vehicles'
 batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);stage.add(batch)
 const q=new T.Matrix4(),s=V(),dir=V(),cross=V(),up=V(),center=V(),roadY=V(0,1,0)
 function update(t,cam,frustum,range){
  let j=0
  for(let train=0;train<count;train++){
   const d=train%2?-1:1,speed=trams?(d>0?21:17):(d>0?13:10)
   for(let car=0;car<cars;car++){
    // Absolute time, independent of the frame rate. Same-speed convoys on
    // a given track ensure constant headway and no overtaking conflicts.
    const u=T.MathUtils.euclideanModulo(train/count+(t*speed-car*7.94)*d/line.len,1)*line.n
    const i=Math.floor(u),a=line.pointsAt[i],b=line.pointsAt[i+1]
    center.lerpVectors(a,b,u-i)
    if(cam.position.distanceToSquared(center)>range**2||!frustum.containsPoint(center))continue
    dir.subVectors(b,a).normalize().multiplyScalar(d)
    cross.crossVectors(roadY,dir).normalize();up.crossVectors(dir,cross)
    s.copy(center).addScaledVector(cross,-2.01).addScaledVector(up,.09)
    batch.setMatrixAt(j++,q.makeBasis(cross,up,dir).setPosition(s))
   }
  }
  batch.visible=j>0;batch.count=j
  if(j){batch.instanceMatrix.clearUpdateRanges();batch.instanceMatrix.addUpdateRange(0,16*j);batch.instanceMatrix.needsUpdate=true}
 }
 return {batch,update}
}
export function transit26(root,road,low=false){
 const stage=group(root),material=flat(0xffffff,{vertexColors:true,side:T.DoubleSide})
 stage.name='Hoshimi • North Quay interchange'
 const sectors=corridors.flatMap(line=>segments(stage,road,line,low,material))
 const fleets=[fleet(stage,material,rail,true,low),fleet(stage,material,quay,false,low)]
 const vp=new T.Matrix4(),frustum=new T.Frustum()
 const readout={transportDraws:0,transportTriangles:0,railCars:0,quayCars:0}
 return {
  update(t,cam,quality){
   const range=({Low:115,Medium:170,High:255,Ultra:345})[quality]??(low?160:235)
   const r=readout
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   r.transportDraws=0;r.transportTriangles=0
   for(const sector of sectors){
    const {object,detail,bounds,triangles}=sector
    const d=bounds.distanceToPoint(cam.position)
    object.visible=d<(detail?Math.min(130,range*.43):Math.min(480,range*1.65))&&frustum.intersectsBox(bounds)
    if(object.visible){r.transportDraws++;r.transportTriangles+=triangles}
   }
   for(const f of fleets){
    f.update(t,cam,frustum,range)
    if(f.batch.visible){r.transportDraws++;r.transportTriangles+=f.batch.count*f.batch.geometry.index.count/3}
   }
   r.railCars=fleets[0].batch.count;r.quayCars=fleets[1].batch.count
  },
  stats:()=>({...readout}),
  dispose(){
   stage.removeFromParent()
   for(const o of stage.children){o.geometry.dispose();if(o.isInstancedMesh)o.dispose()}
   material.dispose()
  }
 }
}
