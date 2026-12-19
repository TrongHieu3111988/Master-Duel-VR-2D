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
   gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
   #include <colorspace_fragment>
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
export function asphalt(low,len=1968.38){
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
  // Longitudinal wet tracks remain visible on the canvas fallback.
  for(let i=0;i<115;i++){
   const x=rnd()*w,y=rnd()*h,spread=12+rnd()*142
   const hue=['#63c9ff','#4497ff','#9f65df','#fc5995','#ffd09e'][i%5]
   const stripe=g.createLinearGradient(0,y-spread,0,y+spread)
   stripe.addColorStop(0,hue+'00');stripe.addColorStop(.5,hue+'4f');stripe.addColorStop(1,hue+'00')
   g.fillStyle=stripe;g.fillRect(x,y-spread,1+rnd()*6,spread*2)
  }
  // Herringbone gutter and rubber tracks, baked into the canvas fallback.
  for(const edge of [0,1]){
   g.save();g.translate(edge*w,0);g.scale(edge?-1:1,1)
   g.fillStyle='#0c1428';g.fillRect(0,0,30,h)
   g.fillStyle='#374669';g.fillRect(30,0,2,h)
   for(let i=0;i<h;i+=8){g.fillStyle=i%128?'#51668d':'#f8b678';g.fillRect(2,i,24,3)}
   for(let i=0;i<2;i++){
    const y=512*i+201
    g.fillStyle='#adc7e899'
    for(let k=0;k<4;k++)g.fillRect(41+k*9,y,5,81-k*16)
    g.beginPath();g.moveTo(78,y+2);g.lineTo(154,y+85);g.lineTo(154,y+100);g.lineTo(78,y+17);g.fill()
   }
   g.restore()
  }
  for(let i=0;i<3;i++){
   g.save();g.translate(210+i*333,0);g.globalAlpha=.42
   for(let j=0;j<210;j++){
    const off=rnd()*18
    g.fillStyle=rnd()<.4?'#1c274b':'#050916'
    g.fillRect(54+off,h*rnd(),1+rnd(),7+120*rnd())
    g.fillRect(136+off,h*rnd(),1+rnd(),7+120*rnd())
   }
   g.restore()
  }
  // Asphalt expansion joints and flush amber corner markers.
  for(let i of [192,704]){
   g.fillStyle='#0813248a';g.fillRect(0,i,w,2)
   g.fillStyle='#597abb82';g.fillRect(0,i+2,w,1)
   for(const x of [34,983]){
    g.fillStyle='#ffd68f'
    for(let j=0;j<3;j++)g.fillRect(x,i+12+j*9,10,5)
   }
  }
  for(let i of [35,989,176,344,512,680,848]){
   const edge=i===35||i===989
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
 // Repeating tangent-space ripple normals. Interpolate derivatives using
 // mipmaps so distant highlights do not turn into high-frequency shimmer.
 const ripple=repeat(texture(256,256,(g,w,h)=>{
  const pixels=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=(x+y*w)*4,u=x*Math.PI/128,v=y*Math.PI/128
   pixels.data[j]=126+22*Math.sin(14*u+7*v+Math.cos(17*v+4*u))+121*(rnd()-.5)
   pixels.data[j+1]=126+31*Math.sin(27*v+2*Math.sin(u*4+7*v))+151*(rnd()-.5)
   pixels.data[j+2]=126+49*Math.sin(3*u+5*v)+33*Math.sin(4*u+10*v)+65*(rnd()-.5)
   pixels.data[j+3]=255
  }
  g.putImageData(pixels,0,0)
 }))
 ripple.colorSpace=T.NoColorSpace
 // Cylindrical proxy of the emissive architecture along the spline.
 // UV x follows distance travelled, y is height above the rail. Render both
 // sides in a single atlas, using identical station and pylon coordinates.
 const proxy=repeat(texture(low?1024:2048,256,(g,w,h)=>{
  g.fillStyle='#060d1f';g.fillRect(0,0,w,h)
  for(const side of [0,1]){
   g.save();g.translate(0,(side+1)*128);g.scale(w/len,-4)
   for(let i=0;i<140;i++){
    const x=len/140*i,accent=['#8acfff','#776efe','#ffc782','#fc53a8'][i%4]
    g.fillStyle=accent
    for(let y=4;y<32;y+=3)for(let j=0;j<4;j++)if(rnd()<.4){
     g.globalAlpha=.31+.68*rnd()
     g.fillRect(x+j*3,y,1.7,1.1)
    }
    g.globalAlpha=1
   }
   if(!side){
    for(let j=0;j<24;j++){
     if(j<4||j%3===1)continue
     g.fillStyle=['#3d92fe','#ea49aa','#95bbff'][j%3];g.fillRect((j+.16)*len/24-4,4,8,11)
    }
    for(const a of [55,161]){
     g.fillStyle=a===55?'#75eeff':'#fc47c5'
     g.fillRect(a,2.4,60,.42);g.fillRect(a,8.6,60,.42);g.fillRect(a+20,3,20,4.6)
     g.fillStyle='#d7f1ff'
     for(let k=0;k<6;k++)g.fillRect(a+10*k,3,.63,7)
    }
   }
   g.restore()
  }
 }))
 const mat=flat(0xffffff,{map,side:T.DoubleSide})
 mat.userData.roadLight={value:new T.Vector3()}
 mat.userData.moto={value:[new T.Vector4(),new T.Vector4()]}
 mat.userData.axis={value:new T.Vector3(0,0,1)}
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{roadLight:mat.userData.roadLight,neonMap:{value:bands},
    rippleMap:{value:ripple},quayMap:{value:proxy},trackLength:{value:len},bikePos:mat.userData.moto,laneAxis:mat.userData.axis})
  shader.vertexShader='attribute vec3 roadCross;varying vec3 roadPoint,across;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nacross=roadCross;roadPoint=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader=`
   uniform vec3 roadLight, laneAxis;
   uniform vec4 bikePos[2];
   uniform float trackLength;uniform sampler2D neonMap,rippleMap,quayMap;
   varying vec3 roadPoint,across;
   vec3 wheelLight(vec3 base, vec4 bike, vec3 tint, float grain){
    vec3 d=roadPoint-bike.xyz;
    float z=dot(d,laneAxis);
    float crossDist=max(0.,dot(d,d)-z*z);
    float lat=sqrt(crossDist);
    float ao=.71*exp2(-6.*crossDist-1.75*z*z)+.85*exp2(-57.*crossDist-32.*pow(abs(abs(z)-.76),2.));
    float bloom=exp2(-7.*crossDist-.47*z*z);
    float beam=exp2(-crossDist/(.42+.031*z*z)-.097*(z-3.)*(z-3.))*smoothstep(.8,1.6,z);
    float tail=exp2(-13.*crossDist-.32*(z+1.9)*(z+1.9))*smoothstep(.8,1.45,-z);
    float twin=exp2(-84.*(lat-.21)*(lat-.21)-.13*(z+2.)*(z+2.));
    vec3 light=tint*(.27*bloom+.19*twin)+mix(vec3(.67,.88,1.),tint,.61)*beam*.45+vec3(.74,.034,.18)*tail;
    return (base+light*bike.w*grain)*(1.-clamp(ao*bike.w,0.,.92));
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float edge=abs(vMapUv.x-.5)*2.;
   float s=vMapUv.y;
   float x=vMapUv.x;
   float dist=distance(roadPoint,cameraPosition);
   float near=1.-smoothstep(10.,86.,dist);
   vec3 normalTex=texture2D(rippleMap,vMapUv*vec2(1.74,3.1)).rgb;
   vec2 tilt=(normalTex.xy-.5)*near;
   float mask=texture2D(rippleMap,vMapUv*vec2(.86,.39)).b;
   float pool=smoothstep(.435,.62,.7*mask+.3*normalTex.b);
   float glaze=clamp(.13+normalTex.b*.43+tilt.y*.26+pool*.45,.07,1.);
   // Specular strips from overhead lamps and both rows of coloured rails.
   vec2 p=vec2(x+tilt.x*.013+tilt.y*.008,s*.29+.027*tilt.y);
   vec3 glare=texture2D(neonMap,p).rgb;
   vec3 lamp=texture2D(neonMap,vec2(x*1.75+.008*tilt.x-.123,s*.147+.017*tilt.y)).rgb;
   float rim=smoothstep(.32,.98,edge);
   float arc=pow(max(0.,cos(4.82*s+tilt.y)),7.);
   vec3 neon=mix(vec3(.02,.54,1.),vec3(1.,.036,.46),smoothstep(.38,.62,x));
   float wobble=edge+.026*tilt.x+.019*tilt.y;
   float stripLight=pow(max(0.,1.-abs(wobble-.41)*3.),3.);
   float railGlint=pow(max(0.,1.-abs(wobble-.71)*4.5),4.);
   float scatter=(.18+.82*glaze)*(.29+.71*near);
   // Intersect the eye ray reflected about the banked road normal with
   // each side of the light proxy, in the local frame of the travelled lane.
   vec3 E=normalize(roadPoint-cameraPosition);
   vec3 lateral=normalize(across);
   vec3 up=normalize(cross(dFdx(roadPoint),dFdy(roadPoint)));
   vec3 along=normalize(cross(lateral,up));
   vec3 ray=reflect(E,up);
   float dx=dot(ray,lateral);
   float reach=(16.4-sign(dx)*(x-.5)*18.)/max(abs(dx),.05);
   float hit=s*23.+reach*dot(ray,along);
   float rise=dot(ray,up)*reach;
   vec2 lookup=vec2((hit+tilt.x*2.4)/trackLength,(.5+.5*step(0.,dx))-clamp((rise+tilt.y*5.)/64.,.013,.49));
   vec3 quay=texture2D(quayMap,lookup).rgb;
   float fresnel=pow(1.-abs(dot(E,up)),2.);
   float attenuation=(1.-smoothstep(24.,32.,rise))*(1.-smoothstep(45.,126.,reach));
   vec3 mirror=quay*attenuation*(.16+.84*fresnel)*(.25+pool*.93);
   // Paired station arches span the whole expressway. The floor catches
   // their highlights only where the reflected ray intersects a light bar.
   float projection=7.6/max(.03,dot(ray,up));
   float acrossGate=(x-.5)*18.+dx*projection;
   float mark=s*23.+projection*dot(ray,along)+tilt.y*3.5;
   float gap=min(abs(mark-69.),min(abs(mark-183.),min(abs(mark-823.),min(abs(mark-1197.),abs(mark-1647.)))));
   vec3 gate=(abs(mark-69.)<16.||abs(mark-823.)<16.)?vec3(1.,.031,.42):vec3(.035,.67,1.);
   mirror+=gate*(.51+.86*pool)*exp2(-1.67*pow(abs(gap-1.9),2.))*(1.-smoothstep(4.,8.,abs(acrossGate)));
   diffuseColor.rgb*=1.-glaze*.38;
   // Long Fresnel lobes split by tread and puddle breakup in road UV space.
   float grainBand=sin(283.*x+2.7*mask)+sin(81.*x+.46*s+1.5*mask);
   float trafficWear=smoothstep(.56,.98,abs(sin((x-.5)*16.7+.09*mask)));
   vec3 reflectedDeck=texture2D(neonMap,vec2((hit+tilt.x*3.5)*.004,clamp(rise*.035,.01,.96))).rgb;
   float lowAngle=pow(1.-abs(dot(E,up)),4.);
   diffuseColor.rgb*=1.-trafficWear*near*(.10+.049*grainBand);
   diffuseColor.rgb+=mirror*(.85+.34*pool)+reflectedDeck*attenuation*lowAngle*(.19+.6*pool);
   diffuseColor.rgb+=vec3(.014,.037,.077)*pool*lowAngle*(1.-trafficWear*.44);
   
   diffuseColor.rgb*=.64+glaze*.36;
   diffuseColor.rgb+=roadLight*(.024+.69*stripLight*glaze+.17*rim)*(.72+.28*arc);
   diffuseColor.rgb+=neon*(.003+.034*rim+rim*rim*.08)
    +(glare*1.13+lamp*.79)*(.45+rim*.6)*scatter
    +vec3(.68,.75,1.)*arc*(.016+.23*rim)*glaze
    +neon*railGlint*(.087+.47*glaze)*(.75+.25*sin(s*28.+tilt.y*4.));
   if(dist<25.){
    diffuseColor.rgb=wheelLight(diffuseColor.rgb,bikePos[0],vec3(.026,.75,1.),glaze*.86);
    diffuseColor.rgb=wheelLight(diffuseColor.rgb,bikePos[1],vec3(.84,.094,1.),glaze*.86);
   }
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
   float phase=fract(dot(instanceMatrix[3].xz,vec2(.061,.253)));
   
   panes=vec3(.69+.31*abs(normal.z),arc,abs(dot(normal,viewRay)));
   vMapUv=uv*vec2(mix(size.z,size.x,abs(normal.z))/21.,size.y/47.)+vec2(phase,phase*.71);
  `)
  shader.fragmentShader='varying vec3 panes;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float halo=pow(max(0.,1.-panes.z),2.);
    // Fresnel spill from illuminated neighbouring facades on unlit panes.
    vec2 reflected=vec2(-vMapUv.x*.62+panes.z*.95, vMapUv.y*.78);
    vec3 proxy=texture2D(map,reflected).rgb;
    float film=sin(vMapUv.x*23.+vMapUv.y*6.)*.5+.5;
    diffuseColor.rgb+=proxy*halo*(.11+.19*film);
    diffuseColor.rgb*=.64+.21*film;
    diffuseColor.rgb+=vec3(.015,.04,.12)*halo*smoothstep(20.,110.,panes.y);
   
    float street=1.-smoothstep(8.,57.,panes.y);
    float blue=sin(vMapUv.x*6.2+panes.z*18.)*.5+.5;
    diffuseColor.rgb=diffuseColor.rgb*(panes.x*1.02)+vec3(.012,.029,.082)*halo+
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
