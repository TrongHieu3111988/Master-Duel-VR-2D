export const wristAssets = [
 {key:'v104-y-hand',path:'assets/v104/yukira-left-hand.webp'},
 {key:'v104-a-hand',path:'assets/v104/agoni-left-hand.webp'}
];

// Landmark pairs measured in the authored 512 px cells before atlas reduction.
// Each hand stays locked to the animated wrist and physical palm using a similarity transform.
const landmarks = {
 'a-y':[[[167,278],[268,274]],[[163,278],[269,273]],[[165,279],[270,272]]],
 'b-y':[[[154,261],[274,259]],[[153,261],[270,259]],[[155,260],[271,258]]],
 'a-a':[[[161,274],[266,271]],[[156,274],[264,269]],[[159,276],[266,269]]],
 'b-a':[[[157,270],[271,269]],[[157,272],[269,269]],[[157,269],[270,269]]]
};

export function wristCel(key, hand) {
 const {name,phase}=hand.pose;
 const selecting=phase<.55&&['approach','select','hud'].includes(name);
 const extending=phase>=.76&&phase<1.27;
 const column=selecting?0:extending?1:2;
 const [wrist,palm]=landmarks[key][column];
 return {name:['Index selection','Palm presentation','Recovery curl'][column],
  column,row:key[0]==='a'?0:1,wrist,palm};
}

export function drawWristCel(ctx,hand,atlas) {
 const {cel,wrist,palm}=hand;
 const x=cel.palm[0]-cel.wrist[0],y=cel.palm[1]-cel.wrist[1];
 const scale=Math.hypot(palm[0]-wrist[0],palm[1]-wrist[1])/Math.hypot(x,y);
 ctx.save();
 ctx.translate(...wrist);
 ctx.rotate(hand.angle-Math.atan2(y,x));
 ctx.scale(scale,scale);
 ctx.drawImage(atlas,cel.column*256,cel.row*256,256,256,-cel.wrist[0],-cel.wrist[1],512,512);
 ctx.restore();
}

const joinedLandmarks={
 y:[[112,204,184,191],[117,202,209,187],[116,204,187,199],[117,208,203,195]],
 a:[[108,210,201,201],[117,204,217,184],[111,211,197,201],[113,204,213,182]]
};

export function drawJoinedWrist(ctx,hand,owner,atlas){
 const phase=hand.pose.phase;
 if(!atlas||!hand.cel||phase<.715||phase>1.48)return false;
 const recovery=phase>(owner==='y'?1.13:1.23),dorsal=hand.side<0;
 const column=(recovery?2:0)+(dorsal?1:0);
 // A shows the left palm with the thumb below the finger axis; B
 // observes the dorsal side. The bake registers both around the same palm.
 const [wx,originalY,px,originalPalmY]=joinedLandmarks[owner][column];
 const wy=383-originalY,py=383-originalPalmY;
 const scale=Math.hypot(hand.palm[0]-hand.wrist[0],hand.palm[1]-hand.wrist[1])/Math.hypot(px-wx,py-wy);
 ctx.save();
 ctx.translate(...hand.wrist);
 ctx.rotate(hand.angle-Math.atan2(py-wy,px-wx));
 ctx.scale(scale,scale);
 ctx.drawImage(atlas,column*384,0,384,384,-wx,-wy,384,384);
 ctx.restore();
 return true;
}
