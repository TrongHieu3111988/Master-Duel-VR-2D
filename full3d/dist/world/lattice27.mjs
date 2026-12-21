import {T,mesh,tau} from './parts.mjs'

// A single turning, open tube, viewed down its axis. UV curves represent speed
// and direction only. The number of material heads comes from Core, never here.
export function lattice(parent,animate,low){
 const pos=[],uv=[],index=[],N=low?36:72,M=low?12:25
 for(let j=0;j<=M;j++){
  const v=j/M,z=-18+23*v
  for(let i=0;i<=N;i++){
   const a=tau*i/N+.58*v*v,r=1.98+.36*Math.cos(v*4)
   pos.push(Math.cos(a)*r-.56*(1-v),Math.sin(a)*r-.25*(1-v),z)
   uv.push(i/N,v)
   if(i*j){
    const k=j*(N+1)+i
    index.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index)
 const flight={value:0},power={value:0}
 const mat=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{flight,power},
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float flight,power;
   float stripe(float x,float w){
    float f=max(.0001,fwidth(x));
    return (1.-smoothstep(w,w+f,abs(fract(x)-.5)))*min(1.,w/f);
   }
   void main(){
    float v=st.y,u=st.x-.055*flight+.06*sin(6.*v-4.*flight);
    float beam=17.*u;
    float section=floor(beam);
    float sweep=fract(v*2.65-1.8*flight+.618*section);
    float streak=stripe(beam,.053)*smoothstep(.15,.87,sweep)*(1.-smoothstep(.87,.98,sweep));
    float warp=6.*v-3.65*flight;
    float notch=smoothstep(.22,.35,fract(st.x*16.+.3*flight));
    float band=stripe(warp,.036)*notch+stripe(warp+.103,.015)*.54;
    float flash=stripe(beam*3.+.128,.027)*smoothstep(.52,.97,sweep);
    vec3 energy=vec3(.19,.62,1.)*(.63*band+flash)+vec3(.05,1.,.63)*(streak+.035)+vec3(.61,.96,.94)*.6*stripe(beam,.013)*sweep;
    gl_FragColor=vec4(energy,power*smoothstep(.02,.31,v)*(1.-smoothstep(.89,1.,v)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const tunnel=mesh(parent,geo,mat)
 tunnel.renderOrder=0
 animate((p,t,b)=>{
  const u=T.MathUtils.smoothstep(p,.399,.636)
  tunnel.visible=u>0&&u<1
  if(!tunnel.visible)return
  flight.value=u*u
  power.value=(.35+.37*b)*Math.sin(Math.PI*u)
  tunnel.rotation.z=-.33*u
  tunnel.position.set(-.27*(1-u),-.31*(1-u),-1+3.75*u*u)
 })
}
