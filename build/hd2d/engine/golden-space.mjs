import {W,H} from './canvas-art.mjs';

const unit = ([x,y,z]) => {
 const length = Math.hypot(x,y,z);
 return [x/length,y/length,z/length];
};
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const ratio = W/1536;

export const goldenRange = Object.freeze({start:214.5,end:241.5});
export const goldenCameras = Object.freeze({
 a: Object.freeze({
  eye: [-5.61544,1.17833,2], yaw: 2.26873, pitch: -.08748, roll: -.01288,
  focal: 899.42776, principal: [823.53377,403.11979],
  roadVanishing: [.755,.379], roadMask: [[0,.485],[.44,.414],[.755,.379],[.844,.395],[1,.652],[1,1],[0,1]]
 }),
 b: Object.freeze({
  eye: [-1.20113,1.45494,-10.15], yaw: .30431, pitch: .17027, roll: .05725,
  focal: 528.94759, principal: [757.76479,227.51171],
  roadVanishing: [.445,.391], roadMask: [[0,.543],[.36,.408],[.445,.391],[.57,.42],[1,.605],[1,1],[0,1]]
 })
});

export const goldenFormation = Object.freeze({
 y:Object.freeze({lane:-1.3,z:0}),
 a:Object.freeze({lane:1.3,z:-8.16693})
});

export function goldenView(camera) {
 const p=goldenCameras[camera];
 const {yaw,pitch,roll}=p;
 const forward=unit([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]);
 const right=[Math.cos(yaw),0,-Math.sin(yaw)];
 return {
  golden:camera, profile:camera==='a'?'goldenFirst':'goldenSecond',
  eye:goldenRoadPoint(p.eye[0],p.eye[2],p.eye[1]),
  forward,right,up:cross(forward,right),focal:p.focal*ratio,
  centerX:p.principal[0]*ratio,centerY:p.principal[1]*ratio,
  cosRoll:Math.cos(roll),sinRoll:Math.sin(roll),rear:camera==='b',direction:camera==='b'?-1:1,
  horizon:p.roadVanishing[1]*H,center:p.roadVanishing[0]*W,
  curvature:.59602,bank:0,grade:0,bend:0
 };
}

export function goldenRoadBasis(z) {
 const magnitude=Math.hypot(34,z),curve=.59602;
 const angle=Math.atan2(curve*z,magnitude);
 return [curve*(magnitude-34),Math.cos(angle),Math.sin(angle)];
}

export function goldenRoadPoint(lane,z,height) {
 const [x,cosine,sine]=goldenRoadBasis(z);
 return [x+lane*cosine,height,z-lane*sine];
}
