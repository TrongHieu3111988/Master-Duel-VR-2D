const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {launch,projection}=require('./qa-v94-browser.cjs');
const {golden,assertWebGL}=require('./qa-v961-browser.cjs');

async function exportPose(page,{key,hand,time}){
 return page.evaluate(async({key,hand,time})=>{
  const {drawLeftHand,leftHandRigs}=await import('/hd2d/engine/left-hand.mjs');
  const {drawLockedLayers}=await import('/hd2d/engine/layered-rider.mjs');
  const makeSurface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const idle=key+'-idle',donor=(leftHandRigs[key].donor??key)+'-idle';
  const cels=new Map();
  for(const ref of new Set([key,idle,donor])){
   const image=new Image();image.src='/hd2d/assets/v92/'+ref+'.webp';await image.decode();
   cels.set(ref,image);
  }
  const sprite=cels.get(key),surface=makeSurface(sprite.width,sprite.height);
  const c=surface.getContext('2d');
  const renderer={c,makeSurface,reg:{image:name=>cels.get(name)},light(){}};
  const g={key,sprite,left:0,top:0,height:sprite.height,width:sprite.width};
  if(!drawLeftHand(renderer,g,hand,time))throw Error('No evaluated activation pose');
  const alpha=c.getImageData(0,0,surface.width,surface.height).data;
  let opaque=0,transparent=0;
  for(let i=3;i<alpha.length;i+=4){if(alpha[i]>=250)opaque++;if(!alpha[i])transparent++;}
  const png=surface.toDataURL().split(',')[1];
  c.clearRect(0,0,surface.width,surface.height);
  drawLockedLayers(renderer,g);
  const rebuilt=c.getImageData(0,0,surface.width,surface.height).data;
  c.clearRect(0,0,surface.width,surface.height);c.drawImage(sprite,0,0);
  const original=c.getImageData(0,0,surface.width,surface.height).data;
  let changedBytes=0,maxDelta=0;
  for(let i=0;i<original.length;i++){
   const delta=Math.abs(rebuilt[i]-original[i]);
   if(delta){changedBytes++;maxDelta=Math.max(delta,maxDelta);}
  }
  const {bike,lower}=renderer.layeredVehicles.get(key);
  return {png,bike:bike.toDataURL().split(',')[1],lower:lower.toDataURL().split(',')[1],
   opaque,transparent,width:surface.width,height:surface.height,changedBytes,maxDelta};
 },{key,hand,time});
}

(async()=>{
 const out=path.resolve(process.argv[2]??'../v961-work/poses');
 await fs.mkdir(path.join(out,'planes'),{recursive:true});
 const browser=await launch(),rows=[];
 try{
  const {page,errors}=await golden(browser,'combo',216.19);
  await assertWebGL(page);
  for(const camera of ['a','b'])for(const [owner,time] of [['y',216.19],['a',223.69]]){
   const {hand,release}=await projection(page,time,camera),key=camera+'-'+owner;
   const {png,bike,lower,...stats}=await exportPose(page,{key,hand:hand[owner],time});
   assert.ok(stats.opaque>1000&&stats.transparent>1000);
   await fs.writeFile(path.join(out,key+'.png'),Buffer.from(png,'base64'));
   await fs.writeFile(path.join(out,'planes',key+'-bike.png'),Buffer.from(bike,'base64'));
   await fs.writeFile(path.join(out,'planes',key+'-lower.png'),Buffer.from(lower,'base64'));
   rows.push({key,time,...stats,hand:'anatomical left',joints:hand[owner].local,rightGrip:hand[owner].rightGrip,release});
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,'activation-poses.json'),JSON.stringify(rows,null,2)+'\n');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
