import {T,V,tau,flat,mesh,ring,group,box,glow,texture,rod} from './parts.mjs'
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
function asphalt(){
 const map=texture(1024,1024,(g,w,h)=>{
 g.fillStyle='#222841';g.fillRect(0,0,w,h)
 const noise=g.getImageData(0,0,w,h)
 let seed=32,rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let i=0;i<noise.data.length;i+=4){let v=22*rnd()-11;for(let j=0;j<3;j++)noise.data[i+j]+=v}
 g.putImageData(noise,0,0)
 for(let i=0;i<1200;i++){g.fillStyle='rgba(118,152,244,'+rnd()*.13+')';g.fillRect(w*rnd(),h*rnd(),rnd()*3,10+rnd()*190)}
 for(let i of [14,1006,176,344,512,680,848]){
  g.fillStyle=i===14||i===1006?'#5bfbff':'#c7e2ff';g.shadowBlur=8;g.shadowColor='#55beff'
  for(let j=0;j<2;j++)g.fillRect(i-3,j*512,6,i===14||i===1006?513:185)
 }
 })
 map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float edge=abs(vMapUv.x-.5)*2.;
 float f=vMapUv.y;
 float t=vMapUv.x*9.+sin(f*47.)*.036+sin(f*127.)*.02;
 vec3 c=mix(vec3(.01,.31,.68),vec3(.64,.016,.38),smoothstep(-.4,.4,sin(f*.94+t)));
 diffuseColor.rgb+=c*(.07+pow(edge,3.5))*(.15+pow(abs(cos(t*3.1)),8.))*(.52+.43*sin(f*5.+t));
 `)
 }
 return mat
}
export function city(scene,route,low=false){
 let seed=111,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {frame,len}=route,world=group(scene),jobs=new Map(),cyan=0x40eeff,pink=0xff56da,white=0xffedd0
 scene.background=new T.Color(0x0d1136);scene.fog=new T.FogExp2(0x2c3379,.0031)
 const sky=mesh(world,new T.SphereGeometry(840,30,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){vec3 d=normalize(v);float t=clamp(d.y*2.7,0.,1.);float u=length(d- normalize(vec3(.24,.32,-1.)));vec3 c=mix(vec3(.22,.22,.5),vec3(.014,.025,.115),sqrt(t))+vec3(.36,.62,1.)*(1.-smoothstep(.033,.035,u)+.29*exp(-u*12.));gl_FragColor=vec4(c,1.);}' }))
 function inst(mat,p,w,h,d,q){
  if(!jobs.has(mat))jobs.set(mat,[])
  jobs.get(mat).push(new T.Matrix4().compose(p,q||new T.Quaternion,V(w,h,d)))
 }
 function strip(a,b,mat,y=0,start=0,length=len,seg=490){
  const pos=[],uv=[],ix=[]
  for(let i=0;i<=seg;i++){
   const s=start+i/seg*length,k=frame(s)
   pos.push(...k.at(a,y).toArray(),...k.at(b,y).toArray());uv.push(0,s/23,1,s/23)
   let n=i*2;if(i<seg)ix.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix)
  return mesh(world,geo,mat)
 }
 strip(-9,9,asphalt(),0,0,len,low?1350:620)
 const tower=Array.from({length:7},(_,i)=>{
  let map=texture(256,512,(g,w,h)=>{
   const pal=['#59bcff','#ff78cf','#f9c487','#aad8ff','#877af9','#fcdbad','#40ede9']
   g.fillStyle=['#101632','#171934','#151525','#151434'][i%4];g.fillRect(0,0,w,h)
   for(let j=0;j<32;j++){
    const row=rand()>.3
    for(let l=0;l<16;l++){
     g.fillStyle=rand()<(row?.57:.13)?pal[rand()>.68?Math.floor(rand()*7):i]:'#2a3054'
     g.globalAlpha=.58+rand()*.57;g.fillRect(l*16+2,16*j+4,12,5+i%4)
    }
    g.globalAlpha=1;g.fillStyle='#080e20';g.fillRect(0,16*j+13,256,3)
   }
   for(let x=0;x<256;x+=64){g.fillStyle='#091020';g.fillRect(x,0,4,h)}
   g.fillStyle=pal[i];g.fillRect(0,0,256,3);g.fillRect(0,0,i%2?2:0,h)
  });map.anisotropy=2;return flat(0xffffff,{map})
 })
 const signs=['NEO  •  TOKYO','K A I R O','ARC  /  09','星 光 都 市','D U E L   Z O N E','◆  CHECKPOINT  ◆','M E R I D I A N','夜 間 飛 行'].map((label,i)=>{
  const map=texture(512,128,(g,w,h)=>{
   g.translate(0,h);g.scale(1,-1);g.fillStyle='#071334';g.fillRect(0,0,w,h);let col=['#ff49ba','#ffc655','#48f6ff','#ff3e99','#78fdff','#64ffef','#c684ff','#fb6dd1'][i]
   g.strokeStyle=g.shadowColor=col;g.shadowBlur=19;g.lineWidth=6;g.strokeRect(5,4,w-10,h-8);g.fillStyle=col;g.font='bold italic 59px sans-serif';g.textAlign='center';g.fillText(label,256,84,465);g.fillStyle='#fff';g.globalAlpha=.19;g.fillText(label,256,84,465)
  });map.flipY=false;return flat(0xffffff,{map})
 })
 const near=Array.from({length:240},(_,i)=>frame(i/240*len).p)
 for(let x=-550;x<830;x+=32)for(let z=-790;z<730;z+=32){
  let a=x+rand()*10,b=z+rand()*10;if(a>107&&a<200||rand()<.14)continue
  const dist=Math.min(...near.map(p=>Math.hypot(a-p.x,b-p.z)))
  if(dist<27||dist>(low?220:415))continue
  let height=11+Math.pow(rand(),2)*(dist>100?162:89),w=14+rand()*10,d=13+rand()*11,m=Math.floor(rand()*7)
  inst(tower[m],V(a,height/2,b),w,height,d)
  inst(0x15203b,V(a,height+.41,b),w+.6,.88,d+.6)
  if(dist<145||height>90){
   inst([cyan,pink,0x595dff,white][m%4],V(a,height-1,b),w+.27,.39,d+.27)
   if(m%2)inst(0x7c93ff,V(a-w/2,height/2,b+d/2),.29,height,.29)
   if(height>61){inst(tower[(m+2)%7],V(a,height+4,b),w*.72,8,d*.8);inst(0xff3399,V(a,height+11,b),.43,7,.43)}
   if(dist<80)for(let dir of [-1,1]){
    inst(signs[m],V(a,Math.min(height-3,29),b+dir*(d/2+.07)),w*.94,w*.24,.18)
    inst(signs[(m+2)%8],V(a+dir*(w/2+.1),Math.min(height-5,24),b),.3,d*.24,d*.95)
   }
  }
 }
 const roadCount=Math.ceil(len/5),ds=len/roadCount
 for(let i=0;i<roadCount;i++){
  const k=frame(ds*i),lamp=i%6===0,gate=i%37===0
  inst(0x131935,k.at(0,-.86),18.7,1.32,ds+.45,k.q)
  for(const sign of [-1,1]){
   inst(0x222647,k.at(sign*8.98,.47),.36,1,ds+.47,k.q)
   inst(sign>0?cyan:pink,k.at(sign*8.98,1.01),.42,.06,ds+.43,k.q)
   inst(i%14<7?0x477fff:0xff4e9c,k.at(sign*8.77,.45),.04,.08,ds+.45,k.q)
   if(lamp||gate){
    inst(0x39416b,k.at(sign*9,3.8),.18,7.6,.22,k.q)
    inst(white,k.at(sign*7.75,7.5),2.7,.1,.28,k.q)
    inst(cyan,k.at(sign*8.88,6),.08,3,.23,k.q)
   }
   if(i%9===0)inst(0x333354,k.at(sign*6,-18),1.8,35,2.3,k.q)
  }
  if(gate){
   inst(0x111d39,k.at(0,8),19,2.4,.58,k.q)
   inst(signs[i%2?4:5],k.at(0,8.06),10.2,2.36,.7,k.q)
   inst(cyan,k.at(0,6.8),18,.09,.75,k.q)
   for(let d of [-1,1])inst(cyan,k.at(d*8.6,3.86),.17,6.1,.4,k.q)
  }
  if(i>207&&i<228){inst(0x1a2140,k.at(0,9),19,1.5,ds+.6,k.q);inst(i%2?cyan:pink,k.at(0,8.19),15,.08,.25,k.q)}
 }
 for(let i=0;i<3;i++){
  const start=len*(.09+i*.31),dist=230
  for(let n=0;n<58;n++){
   let k=frame(start+n*dist/58),x=13+7*Math.sin(n*.063),y=10+2*Math.cos(n*.11)
   inst(0x252443,k.at(x,y),8,.88,5.8,k.q)
   inst(i===1?pink:cyan,k.at(x-3.97,y+.4),.12,.15,5.2,k.q)
   if(n%7===0)inst(0x383253,k.at(x,y-16),1.35,32,1.4,k.q)
  }
 }
 const water=box(world,0x102e55,120,-.55,0,2000,1,2000)
 for(let i=0;i<600;i++)inst(i%3?0x184276:0x396fab,V(110+rand()*90,.05,rand()*940-470),rand()*14,.04,rand()*.43)
 const spire=group(world,154,0,-110)
 rod(spire,0x323766,[0,0,0],[0,197,0],1,19,8)
 for(let i=0;i<8;i++){let a=i*tau/8;rod(spire,i%2?cyan:0xa38eff,[19*Math.sin(a),0,19*Math.cos(a)],[0,208,0],.23,.62)}
 for(let i=0;i<4;i++)ring(spire,i%2?pink:cyan,26-i*4,.4,0,132+i*8).rotation.x=Math.PI/2
 glow(spire,0x596cff,0,144,0,140,152,.57)
 const wheel=group(world,147,38,196)
 for(let j=0;j<3;j++)ring(wheel,j===1?pink:cyan,31-j*3,.28)
 for(let j=0;j<28;j++){const a=tau*j/28;rod(wheel,0x9854ff,[0,0,0],[30*Math.cos(a),30*Math.sin(a),0],.16);box(wheel,pink,31*Math.cos(a),31*Math.sin(a),0,2,2,2)}
 const cube=new T.BoxGeometry
 for(const [material,ms] of jobs){
  const batch=new T.InstancedMesh(cube,typeof material==='number'?flat(material):material,ms.length)
  ms.forEach((m,i)=>batch.setMatrixAt(i,m));batch.computeBoundingSphere();world.add(batch)
 }
 return (t,cam)=>{sky.position.copy(cam.position);wheel.rotation.z=.11*t;signs[2].color.setScalar(.76+.24*Math.sin(t*4))}
}
