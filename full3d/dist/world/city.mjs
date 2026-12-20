import {reserveStation} from './station26.mjs'
import {transit26,reserveTransit} from './transit26.mjs'
import {reserve} from './concourse251.mjs'
import {T,V,tau,flat,mesh,ring,group,box,glow,texture,rod} from './parts.mjs'
import {harbor} from './harbor.mjs'
export function route(){
 const path=new T.CatmullRomCurve3([[-80,18,-270],[20,21,-90],[27,16,165],[112,23,304],[271,35,310],[346,31,115],[287,25,-45],[335,19,-263],[158,14,-395],[-52,19,-377]].map(p=>V(...p)),true)
 path.arcLengthDivisions=1600
 const len=path.getLength(),wrap=t=>((t%len)+len)%len/len
 function frame(s){
  const t=wrap(s),p=path.getPointAt(t),Z=path.getTangentAt(t),X=V(0,1,0).cross(Z).normalize()
  const bank=T.MathUtils.clamp(path.getTangentAt(wrap(s+16)).dot(X)*1.15,-.135,.135)
  X.applyAxisAngle(Z,bank);const Y=Z.clone().cross(X)
  return {p,X,Y,Z,bank,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),at:(x,y,z=0)=>p.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z)}
 }
 return {len,frame,path}
}
import {nightSky,asphalt,windowGlass,barrier,water} from './sky.mjs'
function panels(images={}){
 // Preload the private city atlas once. Late repaints must also refresh
 // CPU rendering, whose texture cache is keyed by the canvas object.
 if(typeof Image!=='undefined'&&!images.atlas){
  const source=new Image()
  images.atlas=source
  source.src=new URL('../art/atlas.webp',import.meta.url).href
 }
 const tags=['ORBIT','STRATOS','AURORA','RELAY','MIDNIGHT','PULSE']
 const screens=tags.map((label,i)=>{
  const map=texture(256,352,()=>{}),mat=flat(0xffffff,{map})
  map.anisotropy=4;map.flipY=false
  function paint(refresh=false){
   if(refresh)map.image=document.createElement('canvas')
   if(refresh){map.image.width=256;map.image.height=352}

   const g=map.image.getContext('2d'),col=['#ff449b','#41d9ff','#b44cff','#fc6942','#9988ff','#ff51ef'][i]
   g.save();g.translate(0,352);g.scale(1,-1);g.fillStyle='#0c173e';g.fillRect(0,0,256,352)
   if(images?.atlas?.width){
    const a=images.atlas,j=[2,7,4,3,10,8][i],w=a.width/4,h=a.height/4
    g.drawImage(a,w*(j%4)+2,h*Math.floor(j/4)+2,w-4,h-4,10,34,236,252)
    g.fillStyle=col+'26';g.fillRect(10,34,236,252)
   }else{
    g.fillStyle=col
    for(let j=0;j<8;j++){g.beginPath();g.arc(128,162,108-j*10,.4*j,Math.PI*1.6+j*.4);g.strokeStyle=col;g.lineWidth=4;g.stroke()}
   }
   g.strokeStyle=g.shadowColor=col;g.shadowBlur=11;g.lineWidth=8;g.strokeRect(5,5,246,342)
   const footer=g.createLinearGradient(8,0,248,0)
   footer.addColorStop(0,col);footer.addColorStop(.19,'#172053');footer.addColorStop(1,'#101935')
   g.fillStyle=footer;g.fillRect(8,286,240,54)
   g.fillStyle=col;g.fillRect(8,286,240,3);g.fillRect(8,335,240,2)
   g.font='italic bold 37px sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(label,128,326,226)
   g.font='bold 15px sans-serif';g.fillText('N E O   /   T O K Y O',128,26)
   g.shadowBlur=0;g.fillStyle='#050e3430'
   for(let y=36;y<286;y+=4)g.fillRect(0,y,256,1)
   g.restore();map.needsUpdate=true
  }
  paint()
  return {mat,paint}
 })
 let loaded=!!images?.atlas?.width
 return {list:screens.map(s=>s.mat),update(t,light){
  if(!loaded&&images?.atlas?.width){screens.forEach(s=>s.paint(true));loaded=true}
  for(let i=0;i<screens.length;i++)screens[i].mat.color.setScalar((1.04+.12*Math.sin(t*1.47+i))*(1-.82*Math.min(1,light*2.5)))
 }}
}

function districtLights(parent,lights){
 // One additive draw for street lamps, bridge flares and façade spill.
 const p=[],c=[],radius=[]
 for(const [v,col,r,a] of lights){
  p.push(...v.toArray());c.push(...new T.Color(col).multiplyScalar(a).toArray());radius.push(r)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('spark',new T.Float32BufferAttribute(c,3))
 geo.setAttribute('radius',new T.Float32BufferAttribute(radius,1))
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,
  vertexShader:`attribute vec3 spark;attribute float radius;varying vec3 col;
  void main(){
   vec4 eye=modelViewMatrix*vec4(position,1.);
   float z=max(1.,-eye.z);
   col=spark*(1.-smoothstep(130.,395.,z))*smoothstep(1.,5.,z);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp(radius*850./z,1.,176.);
  }`,
  fragmentShader:`varying vec3 col;void main(){
   vec2 uv=gl_PointCoord-.5;
   float r=dot(uv,uv);
   float a=.29*exp(-17.*r)+.53*exp(-98.*r)+.35*exp(-675.*r);
   gl_FragColor=vec4(col,a*(1.-smoothstep(.17,.25,r)));
   #include <colorspace_fragment>
  }`
 })
 parent.add(new T.Points(geo,mat))
}

function traffic(parent,deck,low){
 const n=low?12:30
 const geo=new T.BoxGeometry(),cars=new T.InstancedMesh(geo,flat(0xffffff),n*5),scratch=new T.Matrix4(),q=new T.Quaternion()
 cars.frustumCulled=false;cars.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++){
  const color=[0x717ca8,0x92a1c2,0x9a4159,0x3d5289,0x365a67][i%5]
  ;[color,0x18223d,0xff577a,0xf3fffb,i%2?0xb6dfff:0xff927b].forEach((c,j)=>cars.setColorAt(i*5+j,new T.Color(c)))
 }
 parent.add(cars)
 const side=V(0,0,1),v=V(),center=V(),scale=V()
 return t=>{
  for(let i=0;i<n;i++){
   const dir=i%2===0?1:-1,s=T.MathUtils.euclideanModulo(i/n+t*(dir===1?.013:-.009),1),j=s*deck.length
   const a=deck[j|0],b=deck[((j|0)+1)%deck.length]
   v.copy(a.p).lerp(b.p,j%1).addScaledVector(a.X,-dir*1.65)
   q.setFromUnitVectors(side,a.Z)
   const part=(k,y,z,w,h,d)=>cars.setMatrixAt(5*i+k,scratch.compose(center.copy(v).addScaledVector(a.Z,z*dir).addScaledVector(a.Y,y),q,scale.set(w,h,d)))
   part(0,.43,0,1.73,.69,4.15);part(1,.97,-.1,1.51,.42,2.2);part(2,.56,-2.09,1.62,.17,.12);part(3,.56,2.09,1.69,.13,.14);part(4,.38,-3.15,.73,.045,2.2)
  }
  cars.instanceMatrix.needsUpdate=true
 }
}

export function city(scene,route,low=false,images){
 let seed=111,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {frame,len}=route,world=group(scene),jobs=new Map(),lights=[],cyan=0x60f5ff,pink=0xff55cf,white=0xffe0a8
 world.name='Meridian • Bayside ring'
 scene.background=new T.Color(0x0b1238);scene.fog=new T.FogExp2(0x2e438c,.00266)
 const sky=nightSky(world),quarter=harbor(world,route,low)
 let reserved=false
 function inst(mat,p,w,h,d,q){
  if(reserved)return
  if(!jobs.has(mat))jobs.set(mat,[])
  jobs.get(mat).push(new T.Matrix4().compose(p,q||new T.Quaternion,V(w,h,d)))
 }
 const roadMat=asphalt(low,len),count=low?660:890,span=len/count
 const samples=Array.from({length:count},(_,i)=>frame(i*span))
 // Offset a continuous two-way flyover. Keep the gameplay sky corridor clear.
 const deck=samples.map((k,i)=>{
  const phase=i/count*tau,x=15.4+1.6*Math.sin(phase*8-.84)+10*(1-T.MathUtils.smoothstep(Math.abs(k.p.x-152),0,39))
  const y=8.05+1.45*Math.cos(phase*5)+.63*Math.sin(phase*8)
  return {x,p:k.at(x,0).add(V(0,y,0))}
 })
 for(let i=0;i<count;i++){
  const k=deck[i],p=k.p,Z=deck[(i+1)%count].p.clone().sub(deck[(i+count-1)%count].p).normalize(),X=V(0,1,0).cross(Z).normalize()
  const Y=Z.clone().cross(X)
  Object.assign(k,{Z,X,Y,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),at:(x,y,z=0)=>p.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z)})
 }
 function strip(track,a,b,mat,uv='road'){
  const pos=[],coords=[],ix=[]
  for(let i=0;i<=count;i++){
   const s=i*span,k=track[i%count],n=i*2
   pos.push(...k.at(...a).toArray(),...k.at(...b).toArray())
   if(uv==='road')coords.push(0,s/23,1,s/23)
   else if(uv==='rail')coords.push(s/11.8,0,s/11.8,1)
   else coords.push(.333,s/23,.667,s/23)
   if(i<count)ix.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geo.setIndex(ix)
  if(uv!=='rail'){
   const axes=[]
   for(let i=0;i<=count;i++){
    const X=track[i%count].X
    axes.push(...X.toArray(),...X.toArray())
   }
   geo.setAttribute('roadCross',new T.Float32BufferAttribute(axes,3))
  }
  return mesh(world,geo,mat)
 }
 strip(samples,[-9,0],[9,0],roadMat)
 strip(deck,[-3.5,0],[3.5,0],roadMat,'fly')
 strip(deck,[-3.56,-.94],[3.56,-.94],flat(0x161935,{side:T.DoubleSide}),'fly')
 const beams=flat(0x343d66,{side:T.DoubleSide}),rail=flat(0xffbc66,{side:T.DoubleSide})
 for(let d of [-1,1]){
  strip(samples,[d*8.73,.09],[d*8.73,1.14],barrier(d),'rail')
  strip(deck,[d*3.49,-.95],[d*3.49,.55],beams,'fly')
  strip(deck,[d*3.51,-.51],[d*3.51,-.43],rail,'fly')
 }
 const drive=traffic(world,deck,low)
 for(let i=0;i<count;i++){
  const k=deck[i]
  if(i%18===0){
   inst(0x252b50,k.p.clone().multiply(V(1,.5,1)),1.4,k.p.y,1.43)
   inst(0x41477a,k.p.clone().multiply(V(1,.5,1)),.68,k.p.y-2,1.45)
   inst(0x545f88,k.p.clone().multiply(V(1,.5,1)),1.42,k.p.y-2,.71)
   inst(0x566196,k.at(0,-1.33),6.8,1.1,1.46,k.q)
   inst(cyan,k.at(0,-2),1.61,.16,1.57,k.q)
  }
  if(!low&&i%4===0){
   inst(0x29335b,k.at(0,-1.04),7.05,.18,.4,k.q)
   for(let d of [-1,1])inst(0xffc478,k.at(d*2.97,-1.16),.19,.08,2.7,k.q)
  }
  if(i%3!==0)continue
  for(let d of [-1,1]){
   const accent=i%9===0?white:d===1?pink:cyan
   inst(accent,k.at(d*3.54,.27),.19,.15,span*1.95,k.q)
   if(!low||i%6===0)lights.push([k.at(d*3.75,.32),accent,4.3,.74])
  }
 }
 const tower=Array.from({length:8},(_,i)=>windowGlass(i)),ads=panels(images)
 const signs=['NEO-TOKYO','K A I R O','ARC  /  09','NIGHT LINE','DUEL  ZONE','CHECKPOINT','MERIDIAN','BAY  LOOP'].map((label,i)=>{
  const map=texture(512,128,(g,w,h)=>{
   g.translate(0,h);g.scale(1,-1)
   const col=['#ff49ba','#ffc655','#48f6ff','#ff3e99','#78fdff','#64ffef','#c684ff','#fb6dd1'][i]
   const field=g.createLinearGradient(0,0,w,0)
   field.addColorStop(0,col);field.addColorStop(.14,'#0b2953');field.addColorStop(.52,'#090e33');field.addColorStop(.86,'#0b2953');field.addColorStop(1,col)
   g.fillStyle=field;g.fillRect(0,0,w,h)
   g.strokeStyle=g.shadowColor=col;g.shadowBlur=12;g.lineWidth=6;g.strokeRect(5,4,w-10,h-8)
   g.fillStyle='#fff';g.font='bold italic 60px sans-serif';g.textAlign='center';g.fillText(label,256,84,362)
   for(let d of [-1,1])for(let j=0;j<2;j++){
    let x=256+d*(189+j*19)
    g.beginPath();g.moveTo(x,28);g.lineTo(x+23*d,64);g.lineTo(x,100);g.stroke()
   }
  });map.flipY=false;map.anisotropy=4;return flat(0xffffff,{map})
 })
 const near=samples.filter((_,i)=>i%4===0).map(k=>k.p)
 // Keep the swept corridor clear. Give nearby frontage articulated podiums and lit crowns.
 const n=low?32:28
 for(let x=-520;x<810;x+=n)for(let z=-795;z<745;z+=n){
  let a=x+rand()*5,b=z+rand()*5
  if(a>99&&a<205||rand()<.077)continue
  let d2=1e9,anchor=null
  for(let k of near){const dd=(a-k.x)**2+(b-k.z)**2;if(dd<d2){d2=dd;anchor=k}}
  if(d2<1250||d2>(low?255**2:445**2))continue
  const dist=Math.sqrt(d2),floors=dist>90?153:76
  let height=14+Math.pow(rand(),1.75)*floors,w=12+rand()*9,d=11+rand()*10,m=Math.floor(rand()*8)
  const tint=[cyan,pink,white,0xb673ff][m%4],close=dist<115
  const podium=close?5+rand()*6:0
  reserved=reserve(a,b)||reserveStation(a,b)||reserveTransit(a,b)
  inst(tower[m],V(a,height/2,b),w,height,d)
  inst(0x182448,V(a,height+.32,b),w+.42,.79,d+.42)
  if(dist<159||height>87){
   inst(tint,V(a,height-.89,b),w+.26,.42,d+.26)
   if(m%2===1||m===2){
    inst(0x485180,V(a+w*.5,height*.5,b+d*.5),.69,height,.76)
    inst(tint,V(a+w*.5+.28,height*.5,b+d*.5+.28),.24,height,.26)
   }
   if(close&&height<=57){
    inst(0x354365,V(a-w*.16,height+1.32,b+d*.14),w*.43,2.48,d*.48)
    inst(0x657596,V(a-w*.16,height+2.56,b+d*.14),w*.47,.17,d*.51)
    inst(0x26305b,V(a+w*.28,height+1.12,b-d*.19),w*.25,1.57,d*.38)
    inst(tint,V(a-w*.16,height+2.09,b+d*.14),w*.44,.19,d*.49)
   }
   if(height>57){
    const top=3+rand()*13
    inst(tower[(m+3)%8],V(a,height+top*.5,b),w*.72,top,d*.77)
    inst(0x303765,V(a,height+top,b),w*.76,1,d*.8)
    inst(tint,V(a,height+top-.63,b),w*.78,.42,d*.81)
    for(let j=0;j<(m%3)+1;j++){
     let l=2+rand()*10,s=a+w*.28*(j-1)
     inst(0x5d709b,V(s,height+top+l*.5,b),.28,l,.28)
     inst(0xff558e,V(s,height+top+l,b),.36,.77,.36)
     if(!reserved&&j===0)lights.push([V(s,height+top+l,b),0xff2368,6,.9])
    }
   }
   if(close){
    inst(tower[(m+1)%8],V(a,podium*.5,b),w+4,podium,d+4)
    inst(white,V(a,podium-1,b),w+4.48,.41,d+4.48)
    if(m===3||m===4){
     inst(tower[(m+1)%8],V(a-w*.45,height*.37,b),w*.32,height*.74,d*.8)
     inst(pink,V(a-w*.45,height*.74,b),w*.36,.38,d*.84)
    }
    if((m===7||m===6)&&!low){
     // Alternating setback terraces. Avoid uniform tower silhouettes
     // without adding a draw call to the district batches.
     for(let j=1;j<=3;j++){
      const level=height*(.33+.165*j),over=3.8-.78*j
      inst(0x182448,V(a,level,b),w+over,.85,d+over)
      inst(j===3?tint:0x485180,V(a,level+.44,b),w+over+.13,.17,d+over+.13)
     }
    }
    if(m===0||m===5)for(let j=0;j<3;j++)inst(0x42518a,V(a,height*.81+j*1.4,b),w+.91,.42,d+.91)
    const dx=anchor.x-a,dz=anchor.z-b,side=Math.abs(dx)>Math.abs(dz),dir=Math.sign(side?dx:dz),sx=side?d:w
    const vertical=height>28&&rand()>.36
    const hh=vertical?Math.min(height-podium-1,sx*1.19):sx*.221,ww=vertical?hh*.72:sx*.93
    const y=Math.max(podium+hh*.5,Math.min(height-1-hh*.5,anchor.y+7+rand()*10))
    const mat=vertical?ads.list[Math.floor(rand()*6)]:signs[[0,1,2,3,6,7][Math.floor(rand()*6)]]
    const normal=side?V(dir,0,0):V(0,0,dir),center=V(a,y,b).addScaledVector(normal,(side?w:d)*.5+.94)
    const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),normal)
    if((vertical&&m%3!==0)||(!vertical&&m%2===0))continue
    inst(0x11192e,center.clone().addScaledVector(normal,-.54),ww+.85,hh+.72,1.18,q)
    inst(mat,center.clone().addScaledVector(normal,.27),ww,hh,.19,q)
    if(!reserved)lights.push([center.clone().addScaledVector(normal,.82),tint,hh*1.6,.43])
   }
  }
 }
 reserved=false
 // Paired outriggers at the station. Braces are mounted beyond the
 // shoulder at constant local clearance even on the banked approach.
 for(const station of [69,183,823,1197,1647]){
  const k=frame(station),shade=station===69||station===823?pink:cyan
  const cross=(x,y,z,a,b,c,w,h,col)=>{
   const start=k.at(x,y,z),end=k.at(a,b,c)
   const Z=end.clone().sub(start).normalize(),X=k.Z.clone().cross(Z).normalize(),Y=Z.clone().cross(X)
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z))
   inst(col,start.clone().lerp(end,.5),w,h,start.distanceTo(end),q)
  }
  for(const d of [-1,1]){
   for(const z of [-1.9,1.9]){
    cross(d*9.68,0,z,d*7.64,6,z,.71,.52,0x384978)
    cross(d*7.64,6,z,d*4.43,8,z,.72,.53,0x506295)
    cross(d*4.43,8,z,d*0,8,z,.73,.53,0x344574)
    cross(d*9.28,.06,z,d*7.27,5.74,z,.14,.51,shade)
    cross(d*7.27,5.74,z,d*4.24,7.58,z,.14,.51,shade)
    cross(d*4.24,7.58,z,0,7.58,z,.14,.51,shade)
   }
   for(const [x,y] of [[9.1,2],[8.1,5],[6.88,6.6],[5.2,7.6],[3.3,8],[1.5,8]]){
    inst(0x36406b,k.at(d*x,y),.33,.32,4,k.q)
    inst(white,k.at(d*x,y-.17),.27,.044,3.31,k.q)
   }
   inst(0x162042,k.at(d*5.96,7.52),.42,.38,4.9,k.q)
   lights.push([k.at(d*5.96,7.1),shade,6.68,.88])
  }
 }
 const ds=len/Math.ceil(len/5)
 for(let i=0;i<Math.ceil(len/5);i++){
  const k=frame(ds*i),lamp=i%6===0,gate=i%37===0&&i!==37
  inst(0x161d39,k.at(0,-.86),18.7,1.32,ds+.45,k.q)
  for(const sign of [-1,1]){
   inst(0x293454,k.at(sign*9.12,.53),.39,1.2,ds+.47,k.q)
   inst(sign>0?pink:cyan,k.at(sign*8.99,1.17),.44,.048,ds+.43,k.q)
   inst(i%14<7?0x558bff:0xfe578c,k.at(sign*8.74,.076),.08,.06,ds+.45,k.q)
   if(i%3===0){
    // Staggered beacon fins create parallax in both directions.
    inst(0x293454,k.at(sign*8.94,1.07),.34,1.87,.22,k.q)
    inst(i%6?white:sign===1?pink:cyan,k.at(sign*8.73,1.59),.17,.72,.24,k.q)
   }
   if(lamp||gate){
    inst(0x39416b,k.at(sign*9,3.25),.18,6.5,.22,k.q)
    inst(0x434f82,k.at(sign*7.75,6.51),2.7,.17,.36,k.q)
    inst(white,k.at(sign*7.62,6.38),2.42,.09,.28,k.q)
    inst(cyan,k.at(sign*8.88,5),.08,2,.23,k.q)
    lights.push([k.at(sign*7.59,6.23),white,6,.91])
   }
   if(i%4===0)lights.push([k.at(sign*8.44,.71),sign>0?pink:cyan,5,.55])
   if(i%9===0)inst(0x333354,k.at(sign*6,-18),1.8,35,2.3,k.q)
  }
  if(gate){
   inst(0x111d39,k.at(0,8.42),19,2.03,.64,k.q)
   inst(signs[i%2?4:5],k.at(0,8.41),11.25,1.98,.75,k.q)
   inst(cyan,k.at(0,7.38),18,.1,.75,k.q)
   for(let d of [-1,1]){
    inst(0x24366a,k.at(d*8.6,4.56),.46,7.5,.89,k.q)
    inst(cyan,k.at(d*8.33,4.56),.17,7.5,1.02,k.q)
    inst(cyan,k.at(d*7.13,8.45),2.5,.29,.72,k.q)
    lights.push([k.at(d*8.13,7.21),cyan,6.86,.96])
   }
  }
  // Split canopy keeps the central aperture clear of wings and summon FX.
  if(i>207&&i<228)for(const d of [-1,1]){
   inst(0x1a2140,k.at(d*7.31,8.32),4.6,.74,ds+.6,k.q)
   inst(i%2?cyan:pink,k.at(d*7.31,7.91),4.4,.09,.23,k.q)
   inst(0x303755,k.at(d*9.25,4.44),.56,7.88,.75,k.q)
   inst(i%2?cyan:pink,k.at(d*8.94,4.44),.15,7.88,.21,k.q)
  }
 }
 // Overlapping skyways on shallow diagonals. Segment frames follow the
 // turn of the road, with an independent arch and suspended guide lamps.
 for(let i=2;i<7;i++){
  const station=i===0?56:i===1?223:i*len/7,dir=i%2===0?1:-1,shade=dir===1?pink:cyan
  const centre=t=>{
   const k=frame(station+t)
   return k.at(dir*t*.68,14.8+Math.cos(t*.049)*1.65+2.15*(i%3))
  }
  const A=V(0,1,0)
  for(let j=-8;j<=8;j++){
   const t=j*6,lo=centre(t-3),hi=centre(t+3),p=lo.clone().lerp(hi,.5)
   const Z=hi.clone().sub(lo).normalize(),X=A.clone().cross(Z).normalize(),Y=Z.clone().cross(X)
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),span=lo.distanceTo(hi)+.35
   const bar=(mat,x,y,b,h,l=span)=>inst(mat,p.clone().addScaledVector(Y,y).addScaledVector(X,x),b,h,l,q)
   bar(0x161d39,0,.15,6.78,1.12)
   bar(0x343d66,0,-.41,6.85,.19)
   for(const m of [-1,1]){
    bar(0x39416b,m*3.3,1,.27,1.02)
    bar(shade,m*3.46,1.4,.06,.16)
    bar(white,m*3.45,-.05,.12,.11,span*.85)
    if(!low)bar(shade,m*2.97,-.56,.15,.08,span*.51)
   }
   // Enclose both ends in station buildings so a crossing never
   // terminates in open air on the waterfront or a long straight.
   if(Math.abs(j)===8){
    const height=p.y+8
    bar(tower[(i+3)%8],0,8-height/2,11,height,11)
    bar(0x39416b,0,8,11.8,.75,11.8)
    bar(shade,0,7.38,11.65,.2,11.65)
    bar(0x161d39,0,2,7.6,4.7,11.35)
    bar(white,0,4.4,7.6,.12,11.46)
   }
   if(j%2===0)lights.push([p.clone().addScaledVector(Y,-.62),shade,4.75,.72])
  }
 }
 // Driver-facing advertising pylons along the outside of the service
 // corridor. Cant both faces inward, leaving the central line of sight open.
 for(let j=0;j<24;j++){
  if(j<4||j%3===1)continue
  const k=frame((j+.16)*len/24),q=k.q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),.46))
  const col=j%3?pink:cyan,H=9.8+1.1*(j%4)
  const mount=(mat,x,y,z,w,h,d)=>inst(mat,k.at(-17.2,0).add(V(0,y,0)).add(V(x,0,z).applyQuaternion(q)),w,h,d,q)
  mount(0x161d39,0,-14,0,1.45,41,1.2)
  mount(0x293454,0,9.5,0,H*.74+.44,H+.51,1.03)
  mount(ads.list[(j*5+1)%6],0,9.5,0,H*.74,H,1.21)
  for(const sign of [-1,1]){
   mount(col,sign*(H*.37+.19),9.5,0,.09,H+.51,1.26)
   mount(white,0,9.5+sign*(H*.5+.33),0,H*.74,.13,1.24)
  }
  lights.push([k.at(-15.2,7.5,1.2),col,H*1.35,.54])
 }
 const basin=water()
 const bay=mesh(world,new T.PlaneGeometry(1960,1960),basin.material,125,0,0)
 bay.rotation.x=-Math.PI/2
 for(let x of [95,209]){
  inst(0x354568,V(x,1,0),10,2,1530)
  inst(white,V(x,2,0),10.3,.31,1530)
  for(let z=-535;z<544;z+=15){
   inst(0x354568,V(x,4,z),.37,4,.37);inst(white,V(x,6,z),.84,.69,.84)
   lights.push([V(x,6.56,z),z%3?white:pink,13,.85])
  }
 }
 const spire=group(world,154,0,-110)
 rod(spire,0x323766,[0,0,0],[0,197,0],1,19,8)
 for(let i=0;i<8;i++){let a=i*tau/8;rod(spire,i%2?cyan:0xa38eff,[19*Math.sin(a),0,19*Math.cos(a)],[0,208,0],.43,.91)}
 for(let i=0;i<4;i++)ring(spire,i%2?pink:cyan,26-i*4,.5,0,132+i*8).rotation.x=Math.PI/2
 glow(spire,0x797cff,0,144,0,140,152,.57)
 const wheel=group(world,147,38,196)
 for(let j=0;j<3;j++)ring(wheel,j===1?pink:cyan,31-j*3,.28)
 const spokes=new T.InstancedMesh(new T.BoxGeometry(),flat(0x9854ff),28),pods=new T.InstancedMesh(new T.BoxGeometry(),flat(pink),28)
 for(let j=0;j<28;j++){
  const a=tau*j/28,cos=Math.cos(a),sin=Math.sin(a)
  spokes.setMatrixAt(j,new T.Matrix4().compose(V(15*cos,15*sin,0),new T.Quaternion().setFromAxisAngle(V(0,0,1),a),V(30,.27,.28)))
  pods.setMatrixAt(j,new T.Matrix4().compose(V(31*cos,31*sin,0),new T.Quaternion(),V(2,2,2)))
 }
 wheel.add(spokes,pods)
 for(let d of [-1,1])rod(world,0x4661ac,[147+d*14,0,196-2],[147,38,196-2],.74,1.37)
 // Batch static transforms by district. Repack only when the visible set changes.
 const cube=new T.BoxGeometry,cells=new Map(),batches=[],vp=new T.Matrix4(),frustum=new T.Frustum()
 function district(m){
  const e=m.elements,small=m.getMaxScaleOnAxis()<3.8,key=(small?'trim:':'main:')+Math.floor(e[12]/29)+':'+Math.floor(e[14]/29)
  let cell=cells.get(key)
  if(!cell){
   cell={small,bounds:new T.Box3(),visible:false}
   cells.set(key,cell)
  }
  const bounds=V(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]),Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]),Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10])).multiplyScalar(.5)
  const v=V(e[12],e[13],e[14])
  cell.bounds.expandByPoint(v.clone().sub(bounds))
  cell.bounds.expandByPoint(v.add(bounds))
  return cell
 }
 // Opaque untextured boxes share one instance buffer. Textured and
 // animated materials retain their programs and independent uniforms.
 const tint=new Map(),solid=[]
 for(const [color,list] of jobs)if(typeof color==='number'){
  const value=new T.Color(color)
  for(const m of list){solid.push(m);tint.set(m,value)}
  jobs.delete(color)
 }
 const shared=flat(0xffffff)
 if(solid.length)jobs.set(shared,solid)
 for(const [material,ms] of jobs){
  const batch=new T.InstancedMesh(cube,material,ms.length)
  const partitions=new Map()
  if(material===shared)batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(ms.length*3),3).setUsage(T.DynamicDrawUsage)
  for(const m of ms){
   const cell=district(m)
   if(!partitions.has(cell))partitions.set(cell,{data:[],rgb:[]})
   const part=partitions.get(cell)
   part.data.push(...m.elements)
   if(material===shared)tint.get(m).toArray(part.rgb,part.rgb.length)
  }
  batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batches.push({batch,groups:[...partitions].map(([cell,{data,rgb}])=>({cell,data:new Float32Array(data),rgb:new Float32Array(rgb)}))})
  world.add(batch)
 }
 jobs.clear();solid.length=0;tint.clear()
 function cull(cam,quality){
  const trimRange=({Low:95,Medium:155,High:230,Ultra:350})[quality]??(low?145:210)
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const cell of cells.values()){
   const value=frustum.intersectsBox(cell.bounds)&&(!cell.small||cell.bounds.distanceToPoint(cam.position)<trimRange+(cell.visible?15:0))
   cell.changed=value!==cell.visible
   cell.visible=value
  }
  for(const {batch,groups} of batches){
   if(!groups.some(g=>g.cell.changed)&&batch.userData.ready)continue
   batch.userData.ready=true
   let offset=0
   for(const g of groups)if(g.cell.visible){
    batch.instanceMatrix.array.set(g.data,offset)
    batch.instanceColor?.array.set(g.rgb,offset/16*3)
    offset+=g.data.length
   }
   batch.count=offset/16
   batch.visible=offset>0
   if(offset){
    if(batch.instanceColor){
     batch.instanceColor.clearUpdateRanges()
     batch.instanceColor.addUpdateRange(0,offset/16*3)
     batch.instanceColor.needsUpdate=true
    }
    batch.instanceMatrix.clearUpdateRanges()
    batch.instanceMatrix.addUpdateRange(0,offset)
    batch.instanceMatrix.needsUpdate=true
   }
  }
 }
 districtLights(world,lights)
 const carPosition=V(),tx=transit26(world,route,low)
 const update=(t,cam,light=0,tint=0x99ddff,riders,quality)=>{
  quarter.update(cam);tx.update(t,cam,quality)
  const positions=roadMat.userData.moto.value
  for(let i=0;i<2;i++){
   const car=riders?.[i?'a':'y']?.base
   positions[i].w=0
   if(!car?.visible)continue
   car.getWorldPosition(carPosition)
   positions[i].set(carPosition.x,carPosition.y,carPosition.z,1)
   if(i===0)roadMat.userData.axis.value.set(0,0,1).transformDirection(car.matrixWorld)
  }
  roadMat.userData.roadLight.value.set((tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255).multiplyScalar(light)
  cull(cam,quality);sky.position.copy(cam.position);wheel.rotation.z=.11*t;signs[2].color.setScalar(.96+.16*Math.sin(t*3))
  basin.clock.value=t;drive(t);ads.update(t,light)
 }

 update.dispose=()=>{tx.dispose();cube.dispose();shared.dispose();for(const {batch} of batches)batch.dispose()}
 update.stats=()=>({...tx.stats(),...quarter.state,cells:cells.size,visibleCells:[...cells.values()].filter(c=>c.visible).length,instances:batches.reduce((n,{batch})=>n+batch.count,0)})
 return update
}
