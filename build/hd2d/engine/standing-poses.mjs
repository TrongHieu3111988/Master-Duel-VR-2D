// Landmarks are measured in the 1024 x 1536 standing production plates.
// Each key's position deltas follow the order of its character's landmarks.
export const standingRigs={
 Yukira:{
  file:'Yukira-contrapposto.png',duration:4.8,accent:'#7afbff',
  joints:[
   ['pelvis',493,638,272,305],['ribcage',476,417,190,224],['head',485,193,149,133],
   ['hip hand',622,590,99,89],['left elbow',711,467,110,106],['low hand',317,821,83,105],
   ['right shoulder',366,350,108,108],['pony tip',368,267,96,127],
   ['support knee',435,986,84,220],['free knee',665,983,95,208]
  ],
  footprints:[[428,1506],[627,1485]],eyes:[[468,194,22,10,-.14],[534,199,20,10,.13]],
  keys:[
   ['Settle',0,[],0],
   ['Load right foot',.68,[[-8,4],[-1,3],[4,0],[-7,4],[-3,3],[-5,6],[-3,2],[8,6],[-2,0],[-6,6]],-.15],
   ['Observe',1.36,[[-10,3],[4,-6],[10,-5],[-9,2],[2,-1],[-9,-4],[-1,-2],[1,8],[-1,0],[-7,5]],.23],
   ['Quiet inhale',2.1,[[-6,1],[2,-8],[7,-9],[-5,1],[1,-4],[-6,-8],[-1,-4],[-5,1],[0,0],[-4,3]],.18],
   ['Release',3.22,[[4,5],[-3,1],[-5,-1],[4,5],[2,4],[5,3],[1,2],[-9,-6],[0,0],[2,4]],-.18],
   ['Recover',4.12,[[1,1],[-2,0],[-3,1],[1,1],[0,1],[2,1],[1,1],[-3,-3],[0,0],[1,1]],0],
   ['Settle',4.8,[],0]
  ],
  blinks:[[.85,.10],[3.49,.13]]
 },
 Agoni:{
  file:'Agoni-cuff.png',duration:5.6,accent:'#de95ff',
  joints:[
   ['pelvis',478,628,256,300],['ribcage',492,369,190,201],['head',503,141,126,141],
   ['cuff contact',655,528,110,105],['crossed elbow',384,461,112,105],
   ['low hand',671,762,75,115],['far shoulder',360,295,112,119],
   ['coat tail',235,1005,124,222],['lead knee',585,981,84,198],['rear knee',388,974,85,204]
  ],
  footprints:[[383,1428],[680,1507]],eyes:[[463,137,19,9,-.23],[520,122,22,9,-.24]],
  keys:[
   ['Poised',0,[],.05],
   ['Load rear boot',.82,[[-8,5],[-6,4],[-3,3],[-4,3],[-9,6],[-3,6],[-9,4],[9,6],[-4,4],[1,3]],-.11],
   ['Cuff check',1.61,[[-6,2],[-2,-2],[5,-1],[-8,-13],[-7,-8],[2,-10],[-4,-4],[14,8],[-2,3],[1,2]],.2],
   ['Challenge',2.58,[[6,0],[6,-9],[10,-12],[4,-4],[2,-7],[8,-1],[2,-7],[-10,0],[4,1],[3,1]],.29],
   ['Hold',3.33,[[7,0],[5,-7],[8,-8],[6,-2],[3,-4],[7,2],[4,-5],[-18,-3],[4,1],[3,1]],.22],
   ['Relax',4.58,[[1,5],[1,2],[0,1],[0,5],[1,5],[2,9],[0,1],[5,-7],[1,2],[2,2]],-.11],
   ['Poised',5.6,[],.05]
  ],
  blinks:[[1.94,.103],[4.45,.115]]
 }
};

const mix=(a,b,t)=>a+(b-a)*t;
export function standingPose(time,name){
 const rig=standingRigs[name],wrapped=time%rig.duration;
 const elapsed=wrapped<0?wrapped+rig.duration:wrapped;
 const phase=rig.duration-elapsed<1e-9?0:elapsed;
 const next=rig.keys.findIndex(key=>key[1]>phase);
 const [key,start,from,fromGaze]=rig.keys[next-1];
 const [,end,to,toGaze]=rig.keys[next];
 const t=(phase-start)/(end-start),u=t*t*(3-2*t);
 const blink=rig.blinks.reduce((value,[at,width])=>{
  const p=Math.abs(phase-at)/width;
  return Math.max(value,p<1?(1-p*p)**2:0);
 },0);
 const joints=rig.joints.map(([,x,y],i)=>{
  const a=from[i]??[0,0],b=to[i]??[0,0];
  return [x+mix(a[0],b[0],u),y+mix(a[1],b[1],u)];
 });
 return {key,phase,joints,blink,gaze:mix(fromGaze,toGaze,u)};
}
