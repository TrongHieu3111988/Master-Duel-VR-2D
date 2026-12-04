export const mouthAsset={key:'v104-mouth-cels',path:'assets/v104/viseme-mouths.webp'};

const actionCell={rest:0,seal:0,tip:1,dental:1,bite:2,hiss:2,narrow:2,open:3,round:4,r:4};
// Crop measured against the actual painted marks. The first point is the ink baseline.
const marks=[
 [[218,185,104,24],[652,178,95,29],[1086,181,101,31],[1524,153,99,31],[1955,175,48,49]],
 [[217,555,109,25],[652,542,107,32],[1086,544,118,29],[1523,526,115,33],[1955,539,52,53]]
];

export function drawMouthCel(ctx,atlas,pose,viseme,mode) {
 const row=mode==='opening'||mode==='yukira'?0:1;
 // An explicit cel change with anticipation, preserving bilabial closures up to the cue.
 const shape=viseme.amount>=.72?viseme.next:viseme.shape;
 const index=actionCell[shape]??0;
 const [x,y,rise,above]=marks[row][index];
 const below=[30,57,44,112,79][index];
 const scale=(row===0?.085:.094)*(mode==='opening'?.94:1);
 ctx.save();
 ctx.translate(...pose.center);
 ctx.rotate(pose.tilt);
 ctx.scale(pose.scale[0]*scale,pose.scale[1]*scale);
 ctx.drawImage(atlas,(x-rise)/2,(y-above)/2,rise,(above+below)/2,-rise,-above,rise*2,above+below);
 ctx.restore();
}
