import {smooth} from './timeline.mjs';

export const ridingCelAssets = [
 ...['a-y','a-a','b-y','b-a'].flatMap(key=>['banks','ending'].map(kind=>({
  key:key+'-v105-'+kind,path:'assets/v105/'+key+'-'+kind+'.webp'
 }))),
 {key:'v105-y-wrist',path:'assets/v105/y-wrist.webp'},
 {key:'v105-a-wrist',path:'assets/v105/a-wrist.webp'},
 {key:'v105-agoni-reaction',path:'assets/v105/agoni-reaction.webp'}
];

const bankLevels=[.12,.24,.39,.56,.73,.87,1];
const actingLevels=[.25,.55,.8,1];
const stripHeights={'a-y':554,'a-a':637,'b-y':532,'b-a':557};
const exposed=(amount,levels)=>levels.findIndex((key,i)=>amount<(key+(levels[i+1]??2))*.5);

export function ridingPerformanceCel(m,owner,episode){
 if(!m.v105||m.workshop||m.hands?.[owner]?.weight>.001)return null;
 const t=m.t;
 if(owner==='a'&&t>=episode.shots[116].start&&t<episode.shots[123].start){
  const fear=episode.shots[116].start,failed=episode.failureAt,result=episode.resultAt;
  if(t<failed+.48){
   const amount=smooth(fear,fear+1.35,t)*(.58+.42*smooth(failed-4.4,failed-.25,t));
   if(amount>.11)return {kind:'ending',cel:exposed(amount,actingLevels),phase:'Anxiety and braced grip'};
  }else if(t<result+1.25){
   const amount=smooth(failed+.48,failed+1.92,t);
   return {kind:'ending',cel:amount<.125?3:4+exposed(amount,actingLevels),phase:'Failed draw and realization'};
  }else{
   const amount=smooth(result+1.25,result+4.1,t);
   const recover=smooth(episode.shots[122].end-1.8,episode.shots[122].end,t);
   if(recover>=.95)return null;
   const cel=recover>=.125?12+exposed(recover,actingLevels):
    amount<.125?7:8+exposed(amount,actingLevels);
   return {kind:'ending',cel,phase:'Defeat and dropped shoulders'};
  }
 }
 if(owner==='y'){
  const final=episode.lines.findLast(line=>line.speaker==='YUKIRA'&&line.at<episode.shots[123].start);
  const amount=smooth(final.at-.23,final.at+.53,t)*(1-smooth(final.end-.36,final.end,t));
  if(amount>.10)return {kind:'ending',cel:exposed(amount,actingLevels),phase:'Calm final line'};
 }
 const curve=m.route.curve??0, speed=m.route.speed??0;
 const steering=curve+(m.curveLead??0)*.52;
 const amount=smooth(.145,.76,Math.abs(steering))*smooth(12,28,speed);
 if(amount<.095)return null;
 const right=steering<0,cel=exposed(amount,bankLevels);
 return {kind:'banks',cel:(right?bankLevels.length:0)+cel,
  phase:(right?'Right':'Left')+' bank · '+['entry','progressive lean','lean','sustained','sustained','maximum','maximum'][cel],
  steering,amount};
}

export function drawRidingCel(renderer,geometry,pose){
 if(!pose)return false;
 const {sprite,key,left,top,width,height}=geometry,w=sprite.width,h=stripHeights[key];
 const atlas=renderer.reg.image(key+'-v105-'+pose.kind);
 if(!atlas)return false;
 renderer.c.drawImage(sprite,left,top,width,height);
 renderer.c.drawImage(atlas,pose.cel%4*w,Math.floor(pose.cel/4)*h,w,h,left,top,width,height*h/sprite.height);
 return true;
}
