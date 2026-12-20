import {T} from './parts.mjs'

// World only. UI, lettering and menus stay in the native canvas color space.
// No full-resolution blur buffers, no post pass on CPU or the Low preset.
export function optics(renderer,settings){
 if(!renderer.isWebGLRenderer)return null
 const gl=renderer.getContext(),float=!!gl.getExtension('EXT_color_buffer_float')
 if(!float)return null
 const screen=new T.Scene(), camera=new T.Camera(), size=new T.Vector2()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const tri=new T.Mesh(geo,null);tri.frustumCulled=false;screen.add(tri)
 const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,depthBuffer:depth,depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null,
  minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
 const world=target(true),half=target(),spread=target()
 const u={image:{value:world.texture},zMap:{value:world.depthTexture},light:{value:half.texture},
  pixel:{value:new T.Vector2()},axis:{value:new T.Vector2()},bloom:{value:0},focus:{value:0},ao:{value:0},
  grade:{value:0},clip:{value:new T.Vector2()}}
 const shader=body=>new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
  fragmentShader:`varying vec2 v;
   uniform sampler2D image,light,zMap;
   uniform vec2 pixel,axis,clip;
   uniform float bloom,focus,ao,grade;
   float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
   `+body})
 const highlights=shader(`
 vec3 bright(vec2 offset){
   vec3 c=texture2D(image,v+offset*pixel).rgb;
   float k=max(max(c.r,c.b),c.g);
   return min(c,vec3(3.))*smoothstep(.78,1.62,k)*smoothstep(.17,.75,lum(c));
 }
 void main(){gl_FragColor=.25*vec4(bright(vec2(1.))+bright(vec2(-1.))+bright(vec2(1.,-1.))+bright(vec2(-1.,1.)),4.);}`)
 const blur=shader(`void main(){
   vec3 b=texture2D(light,v).rgb*.227027;
   b+=(texture2D(light,v-axis*1.384615).rgb+texture2D(light,v+axis*1.384615).rgb)*.316216;
   b+=(texture2D(light,v-axis*3.230769).rgb+texture2D(light,v+axis*3.230769).rgb)*.070270;
   gl_FragColor=vec4(b,1.);
 }`)
 const finish=shader(`
 float depth(vec2 p){return clip.x*clip.y/(clip.y-texture2D(zMap,p).x*(clip.y-clip.x));}
 float cavity(vec2 dir,float z){
   float dz=z-depth(v+pixel*dir);
   return smoothstep(.028,.12,dz)*(1.-smoothstep(.24,.73,dz));
 }
 void main(){
   float d=depth(v);
   vec3 c=texture2D(image,v).rgb;
   vec2 delta=pixel*(.55+focus*smoothstep(14.,56.,d)*1.6);
   vec3 a=texture2D(image,v+vec2(delta.x,0.)).rgb;
   vec3 b=texture2D(image,v-vec2(delta.x,0.)).rgb;
   vec3 e=texture2D(image,v+vec2(0.,delta.y)).rgb;
   vec3 f=texture2D(image,v-vec2(0.,delta.y)).rgb;
   vec3 around=(a+b+e+f)*.25;
   float edge=abs(lum(c)-lum(around));
   float farBlur=focus*smoothstep(14.,56.,d);
   c=mix(c,around,max(.22*smoothstep(.07,.54,edge),farBlur*.66));
   if(ao>0.&&d<12.){
    float occ=cavity(vec2(3.,1.),d)+cavity(vec2(-3.,-1.),d)+cavity(vec2(-1.,3.),d)+cavity(vec2(1.,-3.),d);
    c*=1.-.052*occ*ao;
   }
   if(bloom>0.) c+=texture2D(light,v).rgb*bloom;
   // Soft highlight shoulder and a cool toe. Preserve detail in white jackets.
   c=max(vec3(0.),c);
   vec3 excess=max(c-.68,0.);
   c=min(c,.68)+.32*excess/(excess+.32);
   c=mix(c,c*vec3(1.034,1.025,1.01)+vec3(.0007,.0016,.004)*(1.-lum(c)),grade);
   vec2 corner=v-.5;
   c*=1.-grade*.23*smoothstep(.15,.48,dot(corner,corner));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`)
 const pass=(material,rt)=>{tri.material=material;renderer.setRenderTarget(rt);renderer.render(screen,camera)}
 let active=false,bytes=0
 function render(root,cam,fx,ratio){
  const q=settings.quality||'Auto',auto=q==='Auto',budget=auto&&(settings.low||ratio<.77)
  if(q==='Low'||settings.optics==='Off'||budget||settings.inspect){
   if(active){for(const rt of [world,half,spread])rt.dispose();active=false;bytes=0}
   renderer.render(root,cam);return
  }
  active=true
  renderer.getDrawingBufferSize(size)
  const w=size.x,h=size.y,div=q==='Ultra'?4:5,m=Math.ceil(w/div),n=Math.ceil(h/div)
  world.setSize(w,h);half.setSize(m,n);spread.setSize(m,n)
  u.pixel.value.set(1/w,1/h);u.clip.value.set(cam.near,cam.far)
  const high=q!=='Medium',amount=high&&!settings.reduce&&fx?.major?Math.sin(Math.PI*fx.progress):0
  // The transparent artwork does not write depth. Pull focus before
  // materialization to avoid treating the subject as distant scenery.
  u.focus.value=amount*(1-T.MathUtils.smoothstep(fx?.progress||0,.42,.55));u.ao.value=high?1:0;u.grade.value=1
  u.bloom.value=settings.optics==='Clean'||!high?0:.12+.055*amount*(fx?.flash??.7)
  bytes=w*h*12+(u.bloom.value?16*m*n:0)
  renderer.info.autoReset=false;renderer.info.reset()
  try{
   renderer.setRenderTarget(world);renderer.render(root,cam)
   if(u.bloom.value){
    pass(highlights,half)
    u.light.value=half.texture;u.axis.value.set(4/div/m,0);pass(blur,spread)
    u.light.value=spread.texture;u.axis.value.set(0,4/div/n);pass(blur,half)
   }
   u.light.value=half.texture
   pass(finish,null)
  }finally{renderer.setRenderTarget(null);renderer.info.autoReset=true}
 }
 return {render,stats:()=>({active,bytes}),dispose(){for(const r of [world,half,spread,geo,highlights,blur,finish])r.dispose()}}
}
