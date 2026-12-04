const stages=['load','lift','peg'];
export const launchInsertLength=1.05;
export const gridAssets=stages.map(stage=>({key:'v104-grid-'+stage,path:'assets/v104/grid-'+stage+'.webp',
 metadata:'assets/v104/grid-registration.json'}));

export const raceLaunch=episode=>episode.shots[13].start;
export const gridReadyTime=(episode,owner)=>episode.shots[owner==='a'?9:10].start+.92;

function phaseTimes(episode,owner){
 const launch=raceLaunch(episode),ready=gridReadyTime(episode,owner);
 const anticipation=owner==='y'?.53:.70;
 const lift=owner==='y'?.17:.12,settle=owner==='y'?.53:.46;
 return [[ready-.12,'load'],[ready+.78,null],[launch-anticipation,'load'],
  [launch+lift,'lift'],[launch+settle,'peg'],[launch+launchInsertLength,null]];
}

export const gridKeyTimes=episode=>[0,...new Set(['y','a'].flatMap(owner=>phaseTimes(episode,owner).map(([t])=>t))),raceLaunch(episode)]
 .sort((a,b)=>a-b);

export function startingGridCel(episode,time,owner){
 const stage=phaseTimes(episode,owner).findLast(([at])=>time>=at)?.[1];
 return stage?'v104-grid-'+stage:null;
}

export function firstLaunchInsert(episode,time){
 const age=time-raceLaunch(episode);
 return age>=0&&age<launchInsertLength;
}
