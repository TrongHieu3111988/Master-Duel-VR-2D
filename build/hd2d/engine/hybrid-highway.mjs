import * as T from '../vendor/three.module.min.js';
import {W,H} from './canvas-art.mjs';
import {viewPoint,screenPoint} from './race-space.mjs';

const near=.85, far=470, width=7.45, start=-240, sections=161;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const hash=n=>((Math.imul(n,1597334677)^Math.imul(n^97,3812015801))>>>0)/4294967296;
const object=new T.Object3D();

export function setHybridCamera(camera,v){
 const {right:r,up:u,forward:d,eye:e,focal:f,cosRoll:c,sinRoll:s,centerX:x,centerY:y}=v;
 camera.matrixWorldInverse.set(...r,-dot(r,e),...u,-dot(u,e),...d,-dot(d,e),0,0,0,1);
 camera.matrixWorld.copy(camera.matrixWorldInverse).invert();
 camera.projectionMatrix.set(
  2*f/W*c,2*f/W*s,2*x/W-1,0,
  -2*f/H*s,2*f/H*c,1-2*y/H,0,
  0,0,(far+near)/(far-near),-2*far*near/(far-near),0,0,1,0
 );
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

const ribbonVertex=`
 attribute vec2 roadUV;
 uniform float worldTravel;
 varying vec2 road;
 varying float depth;
 void main(){
  road=vec2(roadUV.x,roadUV.y+worldTravel);
  vec4 p=modelViewMatrix*vec4(position,1.);
  depth=p.z;
  gl_Position=projectionMatrix*p;
 }`;
const atmosphere=`
 vec3 haze(vec3 c,float d){
  return mix(c,vec3(.065,.095,.18),smoothstep(43.,245.,d)*.74);
 }
 float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float pulse(float x,float w){return clamp(1.-abs(x)/w,0.,1.);}
 float fourth(float x){float square=x*x;return square*square;}
`;
const asphaltFragment=`
 varying vec2 road; varying float depth;
 uniform float speed;
 uniform float detail;
 uniform float finish;
 ${atmosphere}
 void main(){
  vec2 p=road;
  vec2 footprint=fwidth(p);
  float asphalt=hash(floor(p*vec2(58.,39.)));
  float grain=mix(asphalt,mix(.5,asphalt,1.-smoothstep(.019,.12,max(footprint.x,footprint.y))),finish);
  vec3 col=vec3(.095,.112,.199)+vec3(.04,.05,.082)*grain;
  float blur=smoothstep(0.,50.,speed)*(1.-smoothstep(4.,60.,depth));
  col*=.85+.15*sin(p.x*2.1-.4)*sin(p.x*.64);
  float wet=fourth(hash(floor(p*vec2(34.,.22))));
  float lamp=fourth(max(0.,1.-abs(fract(p.y/30.)-.5)*2.));
  for(int side=0;side<2;side++){
   float a=float(side)*2.-1., lane=p.x*a;
   float local=p.y+float(side)*12.;
   float block=floor(local/31.);
   float streak=fourth(max(0.,1.-abs(fract(local/31.)-.5)*(2.12-.86*blur)));
   float lateral=pulse(lane-4.83-(hash(vec2(block,5.))-.5)*2.85,4.1);
   vec3 glow=side==0?vec3(.19,.67,1.):vec3(.99,.125,.71);
   if(hash(vec2(block,1.))>.74)glow=vec3(1.,.52,.15);
   float ripple=.27+.73*hash(floor(vec2(lane*55.,p.y*1.2)));
   col+=glow*streak*lateral*(.10+.18*ripple+(1.01+.44*blur)*wet)*detail;
   col+=glow*.085*pulse(lane-6.85,2.3);
   if(finish>0.5){
    // World-registered light pools near the parapets. Soft lobes fade before
    // the centerline so the rider and white lane marking remain readable.
    float band=pow(pulse(lane-5.2,2.9),1.8);
    float seam=pow(max(0.,1.-abs(fract((local+9.)/30.)-.5)*2.),1.75);
    float sheet=.48+.32*sin(lane*13.+sin(local*.43))+.2*sin(lane*4.+local*.17);
    float edgeReflection=pow(pulse(lane-6.86,.94),1.2);
    vec3 skyTint=side==0?vec3(.38,.56,1.):vec3(.66,.28,1.);
    col+=band*seam*(glow*.20+skyTint*.10)*(.53+.47*sheet)*detail;
    col+=glow*edgeReflection*.11*(.52+.48*seam);
   }
   col+=vec3(1.,.57,.25)*lamp*pulse(lane-6.6,3.7)*(.10+wet*.63);
  }
  float lane=abs(p.x);
  float divider=abs(lane-2.40);
  float aa=max(fwidth(p.x)*.68,.013);
  float dash=fract(p.y/9.);
  float dashAA=max(.016,min(.12,footprint.y/9.));
  float mark=(1.-smoothstep(.055,.060+aa,divider))*mix(
   smoothstep(.31,.33,dash),smoothstep(.31-dashAA,.31+dashAA,dash)*(1.-smoothstep(.975-dashAA,.975+dashAA,dash)),finish);
  float edge=1.-smoothstep(.052,.057+aa,abs(lane-6.96));
  col=mix(col,vec3(.80,.86,.96),max(mark,edge*.63)*(.82+.15*grain));
  gl_FragColor=vec4(haze(col,depth),1.);
 }`;
const railFragment=`
 varying vec2 road; varying float depth;
 ${atmosphere}
 void main(){
  float h=fract(road.x),tick=fract(road.y/6.1);
  float fork=1.-smoothstep(.06,.23,abs(tick-(.29+.57*abs(h-.48))));
  float upper=1.-smoothstep(.012,.07,abs(h-.82));
  float glow=1.-smoothstep(.12,.30,abs(h-.78));
  vec3 tint=road.x<1.?vec3(.13,.67,.91):vec3(.91,.18,.70);
  vec3 base=vec3(.09,.11,.20)*(1.+h*.52)+tint*(fork*.72+upper*.91+glow*.14);
  gl_FragColor=vec4(haze(base,depth),1.);
 }`;
const facadeVertex=`
 attribute vec2 tile;
 varying vec2 uvTile;
 varying vec2 atlasTile;
 varying float depth;
 varying float topFace;
 void main(){
  uvTile=uv;
  atlasTile=tile;
  topFace=abs(normal.y);
  vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
  depth=p.z;
  gl_Position=projectionMatrix*p;
 }`;
const facadeFragment=`
 uniform sampler2D atlas;
 uniform vec2 smear;
 varying vec2 uvTile; varying vec2 atlasTile;
 varying float depth; varying float topFace;
 ${atmosphere}
 void main(){
  vec2 tileSize=vec2(.25,.5);
  vec2 uv=clamp(uvTile,.0,1.);
  vec2 st=(uv*.960+.020+atlasTile)*tileSize;
  vec3 color=texture2D(atlas,st).rgb;
  vec2 brush=smear*(1.-smoothstep(5.,35.,depth));
  vec3 sampleColor=texture2D(atlas,(clamp(uv+brush,.0,1.)*.960+.020+atlasTile)*tileSize).rgb;
  color=mix(color,sampleColor,.23);
  color*=.76+smoothstep(.03,.44,uvTile.y)*.25;
  color=mix(color,vec3(.11,.135,.203),topFace*.86);
  gl_FragColor=vec4(haze(color,depth),1.);
 }`;

function ribbon(material,keys){
 const geom=new T.BufferGeometry(), columns=keys.length, count=sections*columns;
 const pos=new Float32Array(count*3),uv=new Float32Array(count*2),idx=[];
 for(let row=0;row<sections-1;row++)for(let col=0;col<columns-1;col++){
  const v=row*columns+col;
  idx.push(v,v+1,v+columns,v+1,v+columns+1,v+columns);
 }
 for(let row=0;row<sections;row++)for(let col=0;col<columns;col++){
  const offset=(row*columns+col)*2;
  uv[offset]=keys[col][2];uv[offset+1]=start+row*3;
 }
 geom.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geom.setAttribute('roadUV',new T.BufferAttribute(uv,2));
 geom.setIndex(idx);
 const mesh=new T.Mesh(geom,material);mesh.frustumCulled=false;
 function update(at){
  for(let i=0;i<sections;i++){
   const z=start+i*3;
   for(let j=0;j<columns;j++){
    const [x,y]=keys[j],k=i*columns+j;
    pos.set(at(x,z,y),k*3);
   }
  }
  geom.attributes.position.needsUpdate=true;
 }
 return {mesh,update};
}
function batch(scene,material,count,atlas=false){
 const geo=new T.BoxGeometry();
 if(atlas)geo.setAttribute('tile',new T.InstancedBufferAttribute(new Float32Array(count*2),2));
 const mesh=new T.InstancedMesh(geo,material,count);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
 scene.add(mesh);
 let index=0;
 return {reset(){index=0;},put(point,angle,dims,tile){
  object.position.set(...point);object.rotation.set(0,angle,0);object.scale.set(...dims);object.updateMatrix();
  mesh.setMatrixAt(index,object.matrix);
  if(atlas)geo.attributes.tile.setXY(index,tile%4,Math.floor(tile/4));
  index++;
 },finish(){
  mesh.count=index;
  for(const attr of atlas?[mesh.instanceMatrix,geo.attributes.tile]:[mesh.instanceMatrix]){
   if(!index)continue;
   attr.clearUpdateRanges();
   attr.addUpdateRange(0,index*attr.itemSize);
   attr.needsUpdate=true;
  }
 }};
}
function signTexture(label,accent){
 const c=document.createElement('canvas');c.width=512;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#0a1a32';ctx.fillRect(0,0,512,128);
 ctx.shadowColor=accent;ctx.shadowBlur=10;ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.strokeRect(8,8,496,112);
 ctx.fillStyle=accent;ctx.font='italic 800 53px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(label,256,68,455);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
}

export async function createHybridHighway(canvas,outputWidth){
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'});
 gl.setClearColor(0x000000,0);
 const context=gl.getContext(),ext=context.getExtension('WEBGL_debug_renderer_info');
 const device=ext?context.getParameter(ext.UNMASKED_RENDERER_WEBGL):context.getParameter(context.RENDERER);
 const scene=new T.Scene(),camera=new T.Camera();
 camera.matrixWorldAutoUpdate=false;
 const atlas=await new T.TextureLoader().loadAsync(new URL('../assets/v94/facades.webp',import.meta.url).href);
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy());
 const roadMat=new T.ShaderMaterial({vertexShader:ribbonVertex,fragmentShader:asphaltFragment,side:T.DoubleSide,
  uniforms:{worldTravel:{value:0},speed:{value:0},detail:{value:1},finish:{value:0}}});
 const railMat=new T.ShaderMaterial({vertexShader:ribbonVertex,fragmentShader:railFragment,side:T.DoubleSide,uniforms:{worldTravel:{value:0}}});
 const surfaces=[ribbon(roadMat,[[-width,0,-width],[0,0,0],[width,0,width]])];
 for(const side of [-1,1]){
  const u=side<0?0:1;
  surfaces.push(ribbon(railMat,[[side*width,0,u],[side*width,.88,u+.86],
   [side*(width+.39),.9,u+.99],[side*(width+.44),-.07,u]]));
 }
 surfaces.forEach(piece=>scene.add(piece.mesh));
 const facadeMat=new T.ShaderMaterial({vertexShader:facadeVertex,fragmentShader:facadeFragment,
  uniforms:{atlas:{value:atlas},smear:{value:new T.Vector2()}},side:T.DoubleSide});
 const rooms=batch(scene,facadeMat,158,true);
 const solid=(color,count)=>batch(scene,new T.MeshBasicMaterial({color,side:T.DoubleSide}),count);
 const steel=solid(0x23334d,230),cyan=solid(0x7feaff,100),magenta=solid(0xf468df,100),lamp=solid(0xffe4a4,65);
 const batches=[rooms,steel,cyan,magenta,lamp];
 function signs(label,accent,n){
  const mat=new T.MeshBasicMaterial({map:signTexture(label,accent),side:T.DoubleSide});
  const geometry=new T.PlaneGeometry(9.5,2.375);
  const signs=Array.from({length:n},()=>new T.Mesh(geometry,mat));
  signs.forEach(sign=>scene.add(sign));
  return signs;
 }
 const checkpoints=signs('CHECKPOINT','#8ef5ff',5), bridges=signs('NEO-TOKYO','#ff90f0',4);

 // Initialize the limited set of road textures and programs while loading.
 // The materials have no per-scene shader variants.
 const prepStart=performance.now();
 gl.initTexture(atlas);
 for(const sign of [checkpoints[0],bridges[0]])gl.initTexture(sign.material.map);
 await gl.compileAsync(scene,camera);
 const preparationMs=performance.now()-prepStart;
 let mode,stats;
 function render(m,quality){
  const tick=performance.now();
  if(mode!==quality){
   mode=quality;
   const width=outputWidth??(quality==='low'?1280:1920);
   gl.setSize(width,Math.round(width*9/16),false);
  }
  const {pointAt:at}=m.view,distance=m.travel, direction=m.golden==='a'?-1:1;
  setHybridCamera(camera,m.view);
  surfaces.forEach(piece=>piece.update(at));
  roadMat.uniforms.worldTravel.value=distance;
  railMat.uniforms.worldTravel.value=distance;
  roadMat.uniforms.speed.value=m.route.speed;
  roadMat.uniforms.finish.value=m.v10?1:0;
  roadMat.uniforms.detail.value=quality==='low'?.89:1.11;
  facadeMat.uniforms.smear.value.set(direction*Math.min(.054,m.route.speed*.0011),0);
  batches.forEach(b=>b.reset());
  const outer=quality==='low'?158:207, from=distance+(direction<0?-outer:-28), to=distance+(direction<0?28:outer);
  function transform(s){
   const d=s-distance,a=at(0,d),b=at(0,d+.45);
   return [d,Math.atan2(b[0]-a[0],b[2]-a[2])];
  }
  for(let i=Math.floor(from/21);i<=Math.ceil(to/21);i++)for(const side of [-1,1]){
   const seed=i*17+side*31, [d,a]=transform(i*21+hash(seed)*4.8);
   const x=(24+hash(seed+12)*15)*side;
   const ht=8+hash(seed+27)*27,facility=6+hash(seed+7)*4;
   const l=12+hash(seed+99)*7,w=10+hash(seed+67)*6;
   rooms.put(at(x,d,facility*.5-3),a,[w+4,facility,l],4+Math.floor(hash(seed+6)*4));
   rooms.put(at(x+side*1.5,d+1,ht*.5+facility-3),a,[w,ht,l-3],Math.floor(hash(seed+53)*4));
   if(seed%3!==0)rooms.put(at(x+side*2.3,d+3,ht+facility+1),a,[w*.72,8,l*.65],Math.floor(hash(seed+41)*4));
   steel.put(at(x,d,facility-3),a,[w+4.5,.40,l+.54]);
   (side<0?cyan:magenta).put(at(x-side*(w*.50+2.2),d,3.4),a,[.16,.14,l*.79]);
  }
  for(let i=Math.floor(from/10);i<=Math.ceil(to/10);i++)for(const side of [-1,1]){
   const [d,a]=transform(i*10);
   steel.put(at(side*7.89,d,.55),a,[.22,1.14,.45]);
   if(i%3!==0)continue;
   steel.put(at(side*9.15,d,2.85),a,[.19,6.1,.22]);
   steel.put(at(side*8.1,d,5.85),a,[2.34,.15,.2]);
   lamp.put(at(side*7.08,d,5.68),a,[.74,.16,.53]);
  }
  function structure(entries,spacing,offset,draw){
   const first=Math.floor((from-offset)/spacing)*spacing+offset;
   entries.forEach((sign,i)=>{
    const world=first+i*spacing;
    sign.visible=world<to+32;
    if(!sign.visible)return;
    const [d,a]=transform(world);
    sign.rotation.y=a+(direction<0?Math.PI:0);
    draw(sign,d,a);
   });
  }
  structure(checkpoints,131,0,(sign,d,a)=>{
   for(const side of [-1,1]){
    steel.put(at(side*9.8,d,3.23),a,[.72,6.9,.68]);
    cyan.put(at(side*9.41,d,3.23),a,[.13,6.69,.15]);
   }
   steel.put(at(0,d,6.46),a,[20.25,.42,.56]);
   sign.position.set(...at(0,d-direction*.42,5.83));
  });
  structure(bridges,213,39,(sign,d,a)=>{
   for(const side of [-1,1])steel.put(at(side*11.3,d,5.4),a,[1.3,11.54,2.35]);
   steel.put(at(0,d,10.5),a,[38.4,2.03,8.9]);
   magenta.put(at(0,d-direction*4.57,11.02),a,[37.2,.20,.2]);
   cyan.put(at(0,d-direction*4.57,10.2),a,[37.2,.15,.2]);
   sign.position.set(...at(4,d-direction*4.7,12.15));
  });
  batches.forEach(b=>b.finish());
  gl.render(scene,camera);
  stats={renderer:device,profile:quality,width:canvas.width,height:canvas.height,drawCalls:gl.info.render.calls,
   triangles:gl.info.render.triangles,textures:gl.info.memory.textures,renderMs:performance.now()-tick,route:m.view.routeShape};
 }
 function compareProjection(view,world){
  setHybridCamera(camera,view);
  const actual=new T.Vector3(...world).project(camera),expected=screenPoint(view,viewPoint(view,world));
  return Math.hypot(expected.x-(actual.x+1)*W/2,expected.y-(1-actual.y)*H/2);
 }
 return {render,compareProjection,preparationMs,stats:()=>stats};
}
