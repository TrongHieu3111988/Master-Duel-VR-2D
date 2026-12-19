// Non-destructive edits in rest-space metres. Apply the same displacement to
// coincident UV splits. Preserve all source morph deltas and skin influences.
import {T} from './parts.mjs'
export function refineProfile(o){
 const g=o.geometry.clone(),p=g.attributes.position, smooth=T.MathUtils.smoothstep
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const front=smooth(z,.041,.078)
  const jaw=front*(1-smooth(y,1.582,1.635))
  const tip=front*Math.exp(-(((y-1.648)/.014)**2+(x/.013)**2))*smooth(z,.094,.112)
  const cheek=front*Math.exp(-(((y-1.645)/.025)**2+((Math.abs(x)-.051)/.025)**2))
  p.setXYZ(i,x*(1+.047*jaw),y+.0031*jaw-.0008*tip,z-.0042*tip+.0015*cheek)
 }
 // Keep custom split normals on eye, lash and lip islands.
 g.computeBoundingBox()
 g.computeBoundingSphere()
 o.geometry=g
}

// Both irises share the teal island in the provided Eyeball atlas.
// Independent highlights on the upper cornea and lower tear film.
export const irisLight=`
 #ifdef USE_MAP
   vec2 q=(vMapUv-vec2(.7149,.09524))/vec2(.04339,.04352);
   float aa=clamp(fwidth(q.y)*.68,.016,.19);
   float radius=length(q);
   float inside=(1.-smoothstep(.94-aa,1.0+aa,radius))*smoothstep(.018,.17,pigment.g-pigment.r);
   float irisLit=smoothstep(-.57,.82,q.y);
   vec3 jade=mix(vec3(.012,.032,.092),vec3(.065,.78,.62),irisLit);
   jade+=vec3(.041,.12,.09)*irisLit*pow(abs(sin(atan(q.x,q.y+.001)*12.)),6.)*max(0.,1.-aa*6.);
   jade=mix(jade,vec3(.008,.019,.061),smoothstep(.68,.99,radius));
   float pupil=length((q-vec2(.0,-.058))*vec2(1.12,.87));
   jade=mix(vec3(.004,.008,.048),jade,smoothstep(.335-aa,.39+aa,pupil));
   jade+=vec3(.16,.42,.34)*smoothstep(.32,.7,q.y)*(1.-smoothstep(.52,.81,radius));
   jade+=vec3(.96,1.,1.)*(1.-smoothstep(.125-aa,.17+aa,length(q-vec2(.32,-.25))));
   jade+=vec3(.48,.89,1.)*(1.-smoothstep(.045,.13+aa,length(q-vec2(-.39,.26))));
   outgoingLight=mix(outgoingLight,jade,inside);
 #endif
`
export const faceShadows=`
 vec3 rest=vFaceRest;
 float ax=abs(rest.x);
 float cheek=exp(-dot(vec2((ax-.043)*48.,(rest.y-1.658)*101.),vec2((ax-.043)*48.,(rest.y-1.658)*101.)));
 float cheekMask=smoothstep(.058,.082,rest.z)*smoothstep(.11,.65,pigment.r);
 float fringe=smoothstep(1.688,1.717,rest.y-.008*cos(136.*rest.x));
 outgoingLight*=mix(vec3(1.),vec3(.86,.70,.78),fringe*cheekMask);
 outgoingLight*=mix(vec3(1.),vec3(1.025,.84,.83),cheek*cheekMask);
 float line=smoothstep(.82,1.,grazing)*smoothstep(.042,.061,ax);
 outgoingLight*=1.-.22*line;
`
