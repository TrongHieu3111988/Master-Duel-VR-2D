import {goldenRoadPoint} from './golden-space.mjs';
import {mix,smooth} from './timeline.mjs';

const TAU=Math.PI*2;
const step=2, first=-800, last=32000, count=(last-first)/step+1;
const route=new Float64Array(count*3);

function heading(s){
 return .34*Math.tanh(2.2*Math.sin(s*TAU/820))+.21*Math.sin(s*TAU/1980);
}
for(let i=1;i<count;i++){
 const s=first+(i-.5)*step, a=heading(s);
 route[i*3]=route[(i-1)*3]+Math.sin(a)*step;
 route[i*3+1]=.76*Math.sin(s*TAU/620)+.24*Math.sin(s*TAU/275);
 route[i*3+2]=route[(i-1)*3+2]+Math.cos(a)*step;
}
function point(s){
 const index=Math.max(0,Math.min(count-1.0001,(s-first)/step)), i=Math.floor(index)*3,u=index%1;
 return [mix(route[i],route[i+3],u),mix(route[i+1],route[i+4],u),mix(route[i+2],route[i+5],u)];
}

export function highwayFrame(view,distance){
 const center=point(distance),a=heading(distance),ca=Math.cos(a),sa=Math.sin(a);
 function pointAt(lane,z,height=0){
  // Cut-ins, both bikes and all regular field slots share the calibrated near corridor.
  if(Math.abs(z)<=17)return goldenRoadPoint(lane,z,height);
  const s=distance+z, [x,y,d]=point(s), b=heading(s)-a;
  const bank=(heading(s+9)-heading(s-9))*.22;
  const u=smooth(17,110,Math.abs(z)), edge=goldenRoadPoint(lane,z,height);
  return [
   mix(edge[0],(x-center[0])*ca-(d-center[2])*sa+lane*Math.cos(b),u),
   mix(edge[1],y-center[1]+height+lane*bank,u),
   mix(edge[2],(d-center[2])*ca+(x-center[0])*sa-lane*Math.sin(b),u)
  ];
 }
 const curve=heading(distance+34)-heading(distance-34);
 return {...view,pointAt,routeShape:Math.abs(curve)<.065?'straight':curve>0?'right':'left'};
}
