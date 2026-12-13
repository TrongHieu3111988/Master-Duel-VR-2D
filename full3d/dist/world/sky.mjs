// Night district materials. The road carries continuous, world-metre UVs.
// Canvas base textures remain available to the CPU rasterizer.
import {T,flat,texture,mesh} from './parts.mjs'
export function nightSky(world){
 const sky=mesh(world,new T.SphereGeometry(810,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;
  float hash(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.123,.156,.159));
    q+=dot(q,q.yzx+27.27);
    return fract((q.x+q.y)*q.z);
  }
  float n(vec2 p){
   vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
   return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
  }
  void main(){
   vec3 d=normalize(v);
   float h=clamp(d.y*2.2,0.,1.);
   vec3 c=mix(vec3(.245,.325,.615),vec3(.023,.047,.18),sqrt(h));
   c+=vec3(.14,.02,.15)*exp(-abs(d.y)*15.);
   vec2 cloud=d.xz*5.2/max(.09,d.y+.09);
   float b=n(cloud)*.60+n(cloud*2.5)*.27+n(cloud*7.9)*.13;
   c=mix(c,vec3(.10,.18,.46)*(.65+.68*smoothstep(.66,.79,b)),smoothstep(.54,.67,b)*.63*smoothstep(.015,.17,d.y));
   vec2 uv=vec2(atan(d.z,d.x),asin(d.y))*128.;
   float star=hash(floor(uv));
   c+=vec3(.7,.82,1.)*smoothstep(.989,1.,star)*(1.-smoothstep(.015,.162,length(fract(uv)-.5)));
   vec3 moon=normalize(vec3(.32,.205,.94));
   float r=length(d-moon);
   c+=vec3(.35,.59,1.)*(.50*exp(-r*11.)+.28*exp(-r*35.));
   c=mix(c,vec3(.72,.87,1.)+.33*n(d.xy*106.)-.30*n(d.xy*287.)+.27*smoothstep(.025,.029,r),1.-smoothstep(.029,.0305,r));
   gl_FragColor=vec4(c,1.);
  }`
 }))
 sky.renderOrder=-10
 return sky
}
function repeat(map){
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=4
 return map
}
function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// Linear-light reflection field, baked streaks and two scales of specular breakup.
export function asphalt(low){
 const rnd=random(9281)
 const map=texture(1024,1024,(g,w,h)=>{
  g.fillStyle='#222942';g.fillRect(0,0,w,h)
  const noise=g.getImageData(0,0,w,h)
  for(let i=0;i<noise.data.length;i+=4){
   const v=(rnd()-.5)*26
   for(let j=0;j<3;j++)noise.data[i+j]+=v
  }
  g.putImageData(noise,0,0)
  for(let i=0;i<1250;i++){
   g.fillStyle='rgba(110,129,181,'+rnd()*.15+')'
   g.fillRect(w*rnd(),h*rnd(),rnd()*2.6,10+rnd()*246)
  }
  for(let i=0;i<6;i++)for(let dx of [43,126]){
   let shadow=g.createLinearGradient(0,0,64,0)
   shadow.addColorStop(0,'#01071b00');shadow.addColorStop(.5,'#01071b66');shadow.addColorStop(1,'#01071b00')
   g.save();g.translate(i*168+dx-24,0);g.fillStyle=shadow;g.fillRect(0,0,64,h);g.restore()
  }
  for(let i of [14,1006,176,344,512,680,848]){
   const edge=i===14||i===1006
   g.fillStyle=edge?'#84ddf5':'#c9ddff';g.shadowBlur=edge?8:3;g.shadowColor='#528ffa'
   for(let j=0;j<2;j++)g.fillRect(i-3.5,j*512,7,edge?513:174)
   if(edge)continue
   for(let j=0;j<2;j++){
    g.shadowColor='#ffb453';g.shadowBlur=15;g.fillStyle='#ffc675'
    g.fillRect(i-2,j*512+305,4,8)
   }
  }
 })
 map.wrapT=T.RepeatWrapping;map.anisotropy=low?2:8
 const bands=repeat(texture(512,1024,(g,w,h)=>{
   g.fillStyle='#000000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter'
   const pal=['#3ccfff','#2ea3ff','#926dff','#ff4bad','#ef73ff','#ffc168','#fff2ce']
   for(let j=0;j<90;j++){
    const x=rnd()*w,y=rnd()*h,f=j%4===0,
          color=pal[Math.floor(Math.pow(rnd(),1.27)*pal.length)],ww=f?6+rnd()*28:1+rnd()*6,hh=34+rnd()*171
    for(let off of [-h,0,h]){
     g.save()
     g.translate(x,y+off);g.scale(ww,hh)
     const fill=g.createRadialGradient(0,0,0,0,0,1)
     fill.addColorStop(0,color);fill.addColorStop(.46,color+'70');fill.addColorStop(1,color+'00')
     g.fillStyle=fill;g.globalAlpha=f?.54:.85;g.fillRect(-1,-1,2,2);g.restore()
    }
   }
 }))
 const mat=flat(0xffffff,{map,side:T.DoubleSide})
 mat.userData.roadLight={value:new T.Vector3()}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.roadLight=mat.userData.roadLight
  shader.uniforms.neonMap={value:bands}
  shader.fragmentShader='uniform vec3 roadLight; uniform sampler2D neonMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float edge=abs(vMapUv.x-.5)*2.;
   float s=vMapUv.y;
   float x=vMapUv.x;
   float roughness=clamp(diffuseColor.b*10.,.28,.85);
   vec2 p=vec2(x+roughness*.011+.0022*sin(s*79.)+.0009*sin(s*385.),s*.32);
   vec3 glare=texture2D(neonMap,p).rgb;
   vec3 lamp=texture2D(neonMap,vec2(x*.9-.018+roughness*.004,s*.063)).rgb;
   float rim=smoothstep(.38,.99,edge);
   float arc=pow(max(0.,cos(4.82*s)),12.);
   vec3 neon=mix(vec3(.02,.48,1.),vec3(.92,.06,.45),smoothstep(.1,.9,sin(s*.84+x*2.)));
   float stripLight=pow(max(0.,1.-abs(edge-.41+sin(s*65.)*.01)*3.),3.);
   diffuseColor.rgb+=roadLight*(.025+.69*stripLight*roughness+.13*rim)*(.68+.32*arc);
   diffuseColor.rgb+=neon*(.003+.024*rim+rim*rim*.11)
    +(glare*2.12+lamp*1.04)*(.32+rim*.62)*roughness
    +vec3(.21,.36,.63)*arc*(.042+.25*rim)*roughness
    +neon*pow(max(0.,1.-abs(edge-.72)*5.),3.)*(.022+.079*roughness)
      *(.73+.26*sin(s*28.+sin(s*163.)*2.));
  `)
 }
 return mat
}

export function windowGlass(i){
 const rand=random(3+i),cols=[9,12,10,8,14,9,10,11],rows=16,
 color=['#5dcdff','#ff82e5','#ffbd61','#94adff','#69eefe','#ffe1ae','#bf79ff','#f399be'][i]
 const map=repeat(texture(256,512,(g,w,h)=>{
  const dx=w/cols[i],dy=h/rows
  const grad=g.createLinearGradient(0,0,w,0)
  grad.addColorStop(0,'#101935');grad.addColorStop(.24,'#252756');grad.addColorStop(.65,'#0c1735');grad.addColorStop(.83,'#203961');grad.addColorStop(1,'#0d1833')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let y=0;y<rows;y++){
   const start=dy*y,open=rand()>.29
   const gap=i%3===1?2:i===3?1:4, sill=i%3===0?6:i===4?2:9
   g.fillStyle=i%3===0?'#08132c':'#090f25';g.fillRect(0,start,w,3+sill)
   g.fillStyle='#405182';g.fillRect(0,start,w,1)
   for(let x=0;x<cols[i];x++){
    const left=dx*x,lit=rand()<(open?.62:.085)
    const pick=rand()>.72?(rand()>.56?'#ffc580':'#82caff'):color
    if(lit){
     g.shadowColor=pick;g.shadowBlur=8
     g.fillStyle=pick;g.globalAlpha=.51+rand()*.47
     g.fillRect(left+gap,start+sill+4,dx-gap-2,dy-sill-10)
     g.shadowBlur=0
     g.fillStyle='#fff9dd';g.fillRect(left+gap,start+sill+4,dx-gap-2,2.2)
     g.globalAlpha=.37;g.fillStyle='#170e46'
     if(rand()>.25)g.fillRect(left+gap+rand()*6,start+dy-10,dx-gap-9,5)
     if(rand()>.7)g.fillRect(left+dx*.5,start+sill+4,2,dy-sill-10)
    }else{
     g.globalAlpha=.34;g.fillStyle=rand()>.24?'#10122c':'#326298'
     g.fillRect(left+gap,start+sill+4,dx-gap-2,dy-sill-9)
    }
    g.globalAlpha=1
    g.fillStyle='#090f23';g.fillRect(left,start,2,dy)
   }
  }
  if(i%2===0)for(let x=0;x<w;x+=w/3){g.fillStyle='#0a142d';g.fillRect(x,0,5,h);g.fillStyle='#5879bc';g.fillRect(x,0,1,h)}
 }))
 const glass=flat(0xffffff,{map})
 glass.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 panes;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   float arc=(instanceMatrix*vec4(position,1.)).y;
   vec3 viewRay=normalize(cameraPosition-(instanceMatrix*vec4(position,1.)).xyz);
   panes=vec3(.69+.31*abs(normal.z),arc,abs(dot(normal,viewRay)));
   vMapUv=uv*vec2(mix(size.z,size.x,abs(normal.z))/21.,size.y/40.);
  `)
  shader.fragmentShader='varying vec3 panes;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float halo=pow(1.-panes.z,2.);
    float street=1.-smoothstep(8.,57.,panes.y);
    float blue=sin(vMapUv.x*6.2+panes.z*18.)*.5+.5;
    diffuseColor.rgb=diffuseColor.rgb*(panes.x*1.19)+vec3(.017,.052,.14)*halo+
      mix(vec3(.026,.004,.046),vec3(.001,.024,.069),blue)*street;
  `)
 }
 return glass
}
export function barrier(sign){
 const map=texture(1024,128,(g,w,h)=>{
  g.translate(0,h);g.scale(1,-1)
  const grad=g.createLinearGradient(0,0,0,h)
  for(const [step,c] of [[0,'#4e6598'],[.15,'#202c55'],[.3,'#131d36'],[.7,'#101932'],[.75,'#425a8f'],[.93,'#1b2743'],[1,'#070e27']])grad.addColorStop(step,c)
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  const main=sign>0?'#fc52cd':'#58eaff'
  for(let x=0;x<1024;x+=128){
   g.fillStyle='#080e22';g.fillRect(x,0,3,h);g.fillStyle='#647ca3';g.fillRect(x+3,0,2,12)
   g.shadowBlur=18;g.shadowColor=main
   g.fillStyle=main;g.fillRect(x,1,126,4)
   g.fillStyle='#fff1ff';g.fillRect(x,2,126,1.5)
   g.shadowColor='#ff8e3b';g.fillStyle='#ffcd81';g.fillRect(x+15,106,79,4)
   g.fillStyle='#fff1dc';g.fillRect(x+16,106,76,2)
   g.shadowBlur=0
   for(let delta of [15,42]){
    g.beginPath();g.moveTo(x+delta,21);g.lineTo(x+delta+21,52);g.lineTo(x+delta,82)
    g.lineWidth=14;g.strokeStyle=main;g.shadowBlur=18;g.shadowColor=main;g.stroke()
    g.globalAlpha=.72;g.strokeStyle='#fff4ff';g.lineWidth=8;g.stroke();g.globalAlpha=1
   }
   g.shadowBlur=0
  }
  for(let i=10;i<84;i+=4){g.fillStyle='#160b2b35';g.fillRect(0,i,w,1)}
 })
 map.flipY=false;map.wrapS=T.RepeatWrapping;map.anisotropy=4
 return flat(0xffffff,{map,side:T.DoubleSide})
}
export function water(){
 const rand=random(113),map=repeat(texture(1024,512,(g,w,h)=>{
  g.fillStyle='#0f1a47';g.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){
   const x=rand()*w,y=rand()*h
   const color=['#57caff','#738cff','#fe55de','#ffba81','#5a37f4'][i%5]
   for(let j=0;j<38;j++){
    g.globalAlpha=.03+rand()*.42
    g.fillStyle=color;g.fillRect(x+rand()*19,y+rand()*110,8+rand()*17,1+rand()*1.5)
   }
  }
  g.globalAlpha=1
 }))
 map.repeat.set(10,9)
 const material=flat(0xffffff,{map})
 const clock={value:0}
 material.onBeforeCompile=shader=>{
  shader.uniforms.clock=clock
  shader.fragmentShader='uniform float clock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 s=vMapUv;
   s.x+=sin(s.y*104.+clock*.8)*.003+cos(s.y*340.-clock*.51)*.002;
   diffuseColor.rgb=texture2D(map,s).rgb*1.55+vec3(.005,.024,.053);
  `)
 }
 return {material,clock}
}
