// Heading angles increase toward the rightward nose on screen. Each plate is
// independent, including the opposite-side views on asymmetric bikes.
export const azimuthStep=22.5;
export const elevationProfiles=Object.freeze({standard:12,elevated:30,low:3});
export const canonicalRig=Object.freeze({
 wheelbase:1.91,frontDiameter:.64,rearDiameter:.72,
 seat:[0,-.28,.86],pelvis:[0,-.28,1.04],head:[0,.09,1.98],
 grips:[[-.32,.62,1.13],[.32,.62,1.13]],pegs:[[-.24,-.27,.42],[.24,-.27,.42]],
 metresPerPixel:.00545,standardCanvas:[512,512]
});

const plate=(azimuth,key,index,direction,contacts)=>({azimuth,key,index,direction,contacts});
const standard={
 y:[
  plate(0,'yukira-straight-front',0,'front',[null,[265,483]]),
  plate(-40,'yukira-bank-left',0,'front-quarter-left'),
  plate(37,'yukira-riding',0,'front-quarter-right',[[108,466],[364,492]]),
  plate(-90,'yukira-directions',1,'left',[[404,500],[82,499]]),
  plate(90,'yukira-directions',0,'right',[[105,498],[424,502]]),
  plate(-140,'yukira-directions',2,'rear-quarter-left',[[336,503],[105,470]]),
  plate(142,'yukira-riding',3,'rear-quarter-right',[[167,490],[374,468]]),
  plate(180,'yukira-rear-riding',0,'rear',[[210,485],null])
 ],
 a:[
  plate(0,'agoni-directions',0,'front',[null,[289,504]]),
  plate(-42,'agoni-directions',5,'front-quarter-left',[[420,477],[163,505]]),
  plate(42,'agoni-riding',0,'front-quarter-right',[[97,456],[379,489]]),
  plate(-90,'agoni-directions',3,'left',[[467,503],[107,502]]),
  plate(90,'agoni-directions',2,'right',[[119,500],[484,504]]),
  plate(-139,'agoni-directions',4,'rear-quarter-left',[[398,506],[142,467]]),
  plate(143,'agoni-riding',3,'rear-quarter-right',[[197,489],[422,451]]),
  plate(180,'agoni-directions',1,'rear',[[289,504],null])
 ]
};
const banking={
 y:{left:plate(-43,'yukira-riding',5,'front-quarter-left',[[409,449],[139,492]]),
  right:plate(43,'yukira-riding',4,'front-quarter-right',[[93,446],[419,489]])},
 a:{left:plate(-42,'agoni-riding',4,'front-quarter-left',[[355,431],[112,472]]),
  right:plate(42,'agoni-riding',5,'front-quarter-right',[[108,441],[404,470]])}
};
const wrap=angle=>((angle+180)%360+360)%360-180;
const delta=(a,b)=>Math.abs(wrap(a-b));
const band=angle=>Math.abs(angle)<=67.5?'front':Math.abs(angle)>=112.5?'rear':'side';
function nearest(plates,angle){
 return plates.reduce((best,ref)=>delta(ref.azimuth,angle)<delta(best.azimuth,angle)?ref:best);
}
function matchesView(ref,azimuth){
 const sameSide=Math.sign(ref.azimuth)===Math.sign(azimuth);
 const axial=ref.azimuth===0||Math.abs(ref.azimuth)===180;
 return (sameSide||axial||Math.abs(azimuth)<.1)&&
  band(ref.azimuth)===band(azimuth);
}

export function resolveDirectionalSprite(owner,{azimuth,elevation=12,profile,previousAzimuth,bank=0,action,posePhase}){
 azimuth=wrap(azimuth);
 const bucket=wrap(Math.round(azimuth/azimuthStep)*azimuthStep);
 const carriers=standard[owner];
 const candidates=carriers.filter(ref=>matchesView(ref,azimuth));
 let ref=nearest(candidates.length?candidates:carriers,azimuth);
 // The earlier angle comes from the same authored camera shot. This retains
 // the previous directional plate near a boundary without stateful seek drift.
 if(previousAzimuth!=null){
  const older=nearest(candidates.length?candidates:carriers,previousAzimuth);
  if(delta(older.azimuth,azimuth)<=delta(ref.azimuth,azimuth)+4)ref=older;
 }
 const lean=banking[owner][profile==='bankLeft'?'left':profile==='bankRight'?'right':''];
 if(lean&&Math.abs(bank)>.27&&delta(lean.azimuth,azimuth)<31)ref=lean;
 const elevationProfile=elevation>=23?'elevated':elevation<=7?'low':'standard';
 return {...ref,bucket,elevationProfile,delta:delta(azimuth,ref.azimuth),
  banked:ref===lean,action,posePhase,
  exact:elevationProfile==='standard'&&delta(bucket,ref.azimuth)<=azimuthStep/2};
}

export function directionalInventory(){
 return ['y','a'].flatMap(owner=>Object.entries(elevationProfiles).flatMap(([elevationProfile,elevation])=>
  Array.from({length:16},(_,i)=>{
   const requested=wrap(i*azimuthStep);
   const ref=resolveDirectionalSprite(owner,{azimuth:requested,elevation});
   return {owner,requested,elevationProfile,source:[ref.key,ref.index],sourceAzimuth:ref.azimuth,
    direction:ref.direction,coverage:ref.exact?'within 11.25° of a registered plate':'preview fallback'};
  })));
}
export const standardPlates=Object.freeze(standard);
