import {T} from './parts.mjs'

// Linear RGB, before the shared output transform. Use the scene's own key and
// secondary lights, but shade the terminator independently of their intensity.
const lighting = `
 vec3 eyeDir=normalize(vViewPosition);
 vec3 keyDir=normalize(vec3(.3,.65,.62));
 #if NUM_DIR_LIGHTS > 0
   keyDir=directionalLights[0].direction;
 #endif
 vec3 halfDir=normalize(eyeDir+keyDir+.0001);
 float grazing=1.-clamp(abs(dot(eyeDir,normal)),0.,1.);
 float facing=dot(keyDir,normal);
 float kick=smoothstep(-.28,.8,dot(normal,normalize(vec3(-.86,.29,-.41))));
 float wrap=dot(normal,vec3(.2,.55,.35));
 vec3 pigment=diffuseColor.rgb;
 vec3 glow=min(outgoingLight,vec3(1.35));
 float edge=grazing*grazing;
 float ndh=clamp(dot(halfDir,normal),0.,1.);
 float surface=smoothstep(-.16,-.035,.74*facing+.26*wrap);
`
const skin = `
 float lit=smoothstep(-.21,.04,.64*facing+.36*wrap);
 vec3 blush=mix(vec3(.88,.585,.64),vec3(1.11,1.02,.99),lit);
 outgoingLight=pigment*blush*(.93+.08*max(0.,normal.y))+.078*glow;
 outgoingLight+=vec3(1.,.72,.62)*(.021*pow(ndh,25.)+.021*lit);
 outgoingLight+=edge*kick*vec3(.10,.16,.21);
`
// Atlas coordinates are those of the supplied yuji_Skin material. Keep the
// painted eye shape, darken the limbus and restore contrast against the sclera.
const jade = `
 #ifdef USE_MAP
   vec2 ij=(vMapUv-vec2(.855,.094))/.043;
   float radius=length(ij);
   float inside=(1.-smoothstep(.86,1.04,radius))*smoothstep(.03,.12,pigment.g-pigment.r);
   vec3 jade=mix(vec3(.025,.076,.116),vec3(.105,.82,.73),smoothstep(-.56,.86,ij.y));
   jade*=.28+.72*(1.-smoothstep(.68,.94,radius));
   jade*=.21+.79*smoothstep(.24,.41,length(ij-vec2(0.,-.16)));
   jade+=vec3(1.)*(1.-smoothstep(.11,.22,length(ij-vec2(.32,-.34))));
   outgoingLight=mix(outgoingLight,jade,inside);
 #endif
`
// Derive a flow axis in the deformed vertex frame, avoiding seams between
// unconnected atlas islands. The dual band follows the projected lock tangent.
const hair = `
 vec3 upDir=normalize(vAxis+.00001);
 vec3 flow=normalize(upDir-normal*dot(upDir,normal)+.0001);
 float height=smoothstep(.02,.92,vLock.y);
 float lobes=vLock.x*59.+vLock.z*31.;
 float comb=sin(lobes)*.025+sin(lobes*3.3)*.012;
 float cone=dot(flow,halfDir)-.32+comb;
 float primary=1.-smoothstep(.025,.13,abs(cone));
 float secondary=1.-smoothstep(.006,.054,abs(cone-.188));
 float lightMask=smoothstep(-.07,.42,facing+.25*wrap)*smoothstep(.15,.4,height);
 float strength=(primary*.128+secondary*.045)*lightMask;
 vec3 ink=mix(vec3(.48,.43,.74),vec3(1.01,.86,1.),surface);
 outgoingLight=pigment*ink*mix(.76,1.,height)+.17*glow;
 outgoingLight+=strength*mix(vec3(.77,.52,.97),vec3(.69,.82,1.),height);
 outgoingLight+=edge*(.052+.26*kick)*signColor;
 outgoingLight+=vec3(.08,.22,.29)*edge*kick;
 outgoingLight*=1.-.45*smoothstep(.78,.996,grazing);
`
const suit = `
 float value=dot(pigment,vec3(.25,.63,.12));
 float leather=1.-smoothstep(.062,.19,value);
 float weave=pow(ndh,9.)*(.015+.023*leather);
 float sheen=smoothstep(.82,.988,ndh)*leather;
 outgoingLight=pigment*mix(vec3(.46,.42,.68),vec3(.91,.89,.97),surface)+.17*glow;
 outgoingLight+=vec3(.76,.85,1.)*(weave+sheen*.055);
 outgoingLight+=signColor*edge*(.078+.22*kick);
 outgoingLight*=1.-.46*smoothstep(.76,.997,grazing);
`
const hardware = `
 vec3 refl=reflect(-eyeDir,normal);
 float sky=smoothstep(.10,.16,refl.y);
 outgoingLight=pigment*(.37+.73*sky)+.28*glow;
 outgoingLight+=vec3(.72,.83,.94)*(.39*pow(ndh,43.)+.17*sky);
 outgoingLight+=signColor*(edge*.39+.21*(1.-smoothstep(.018,.088,abs(refl.y))));
`

export function racingMaterial(o){
 const m=o.material,name=m.name,agoni=name.startsWith('yuji')
 const params={color:m.color,map:m.map,side:T.DoubleSide,alphaTest:m.alphaTest,transparent:m.transparent,
  depthWrite:m.depthWrite,name,vertexColors:m.vertexColors,opacity:m.opacity}
 if(/Cheek|Eyeline|Mouth/.test(name))return new T.MeshBasicMaterial(params)
 const role=/Iris/.test(name)?'iris':/Face|Skin/.test(name)?'skin':
  /Hair/.test(name)?'hair':/BodyMetal/.test(name)?'hardware':'suit'
 const mat=role==='iris'?new T.MeshBasicMaterial(params):new T.MeshToonMaterial(params)
 const locks=name==='yuji_HairSweep'
 mat.customProgramCacheKey=()=>['Meridian25',role,agoni,locks].join()
 mat.userData.finish=role
 mat.onBeforeCompile=sh=>{
  if(role==='iris'){
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_MAP
     vec2 uv=vMapUv;
     outgoingLight*=.78+.4*smoothstep(.24,.6,uv.y);
     outgoingLight+=vec3(.28,.64,1.)*.2*(1.-smoothstep(.008,.085,length(uv-vec2(.56,.66))));
     outgoingLight+=vec3(.96,1.,1.)*(1.-smoothstep(.018,.037,length(uv-vec2(.54,.38))));
    #endif
    #include <opaque_fragment>`)
   return
  }
  if(role==='hair'){
   const varying='varying vec3 vAxis, vLock;\n'
   sh.vertexShader=varying+sh.vertexShader.replace('#include <skinnormal_vertex>',`
    #include <skinnormal_vertex>
    vec3 up=vec3(0.,1.,0.);
    #ifdef USE_SKINNING
      up=mat3(skinMatrix)*up;
    #endif
    vAxis=normalMatrix*up;
    vLock=(position-vec3(0.,${locks?'4.':agoni?'1.54':'1.37'},0.))*${locks?'.055':'4.'};
   `)
   sh.fragmentShader=varying+sh.fragmentShader
  }
  const color=agoni?'vec3(.68,.28,1.)':role==='hair'?'vec3(1.,.16,.31)':'vec3(.07,.57,.99)'
  const style={skin:skin+(agoni?jade:''),suit,hair,hardware}[role]
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
   lighting+'\nvec3 signColor='+color+';\n'+style+'\n#include <opaque_fragment>')
 }
 return mat
}

// A local strip-light reflection proxy in world space. The stripe frequency is
// set by road travel. No camera-anchored scrolling, reflection pass or cubemap.
export function roadFinish(m,white,sweep,role){
 const [strength,gloss]={
  shell:[white?.23:.34,.91],visor:[.62,1],paint:[.22,.79],
  carbon:[.14,.44],alloy:[.47,.83],rubber:[.037,.15]
 }[role]
 m.customProgramCacheKey=()=>['Meridian25',role,white].join()
 m.userData.finish=role
 m.onBeforeCompile=sh=>{
  sh.uniforms.travel=sweep
  sh.fragmentShader='uniform float travel;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=normalize(vViewPosition);
   vec3 R=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
   float incidence=1.-clamp(dot(ray,normal),0.,1.);
   float fresnel=incidence*incidence;
   vec3 neon=${white?'vec3(.045,.64,1.)':'vec3(.67,.16,1.)'};
   float gloss=${gloss.toFixed(3)};
   float strength=${strength.toFixed(3)};
   float h=R.y+R.x*.09;
   float width=mix(.175,.019,gloss)+min(.15,fwidth(h));
   float rail=1.-smoothstep(.0,width,abs(h-.06));
   float wash=1.-smoothstep(.03,.25,abs(h+.01));
   float canopy=smoothstep(.25,.31,h)*(.26+.6*smoothstep(.63,.82,h));
   float bar=cos(7.*R.x+3.*R.z+travel);
   float lamp=smoothstep(mix(.3,.86,gloss),.996,bar)*smoothstep(.0,.4,h);
   vec3 neonLight=neon*(fresnel*.61+rail*.64+wash*.22);
   vec3 softbox=vec3(.78,.86,1.)*(lamp*.40+canopy*.52);
   softbox+=vec3(.80,.22,.48)*.24*(1.-smoothstep(.015,.118,abs(h+.37)));
   vec3 paint=outgoingLight;
   paint/=1.+.32*max(vec3(.0),paint-.45);
   outgoingLight=paint*(1.-.31*strength)+strength*(neonLight+softbox);
   ${role==='rubber'? 'outgoingLight*=.81;':''}
   #include <opaque_fragment>`)
 }
}
