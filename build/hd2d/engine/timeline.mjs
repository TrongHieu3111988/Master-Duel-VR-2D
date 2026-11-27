export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u);};
export const mix=(a,b,u)=>a+(b-a)*u;
export function lastAt(rows,t,key='at'){let lo=0,hi=rows.length;while(lo<hi){const m=(lo+hi)>>>1;if(rows[m][key]<=t)lo=m+1;else hi=m;}return rows[lo-1];}
export function stateAt(e,t){
 const later=lastAt(e.states,t);
 if(later)return structuredClone(later);
 const done=e.events.filter(x=>x.at<=t),draws=e.draws.filter(d=>d.arrival<=t).length;
 const field=[];if(done.some(x=>x.id==='R01'))field.push({cid:22119,owner:'y'});
 if(done.some(x=>x.id==='R02')&&t<e.ogreAt)field.push({cid:22523,owner:'y'});
 if(done.some(x=>x.id==='R03'))field.push({cid:22116,owner:'y'});
 const hand=[...e.openingHand];
 if(t>e.shots[21].start)hand.splice(hand.indexOf(22159),1);
 if(t>e.shots[22].end)hand.splice(hand.indexOf(20206),1);
 if(done.some(x=>x.id==='R02'))hand.splice(hand.indexOf(22523),1);
 return {deck:35-draws,drawCount:draws,field,hand,banished:[],negate:true,herald:false,failed:false,result:false,chain:[],trap:null};
}
export function routeAt(e,t){
 const launch=e.shots[13].start,finish=e.shots[19].end,ending=e.shots[123].start;
 const speed=38*smooth(launch,launch+9,t)*(1-smooth(ending,ending+10,t));
 const travelTime=Math.min(t,ending+10);
 const decel=clamp((travelTime-ending)/10);
 const raceTime=Math.max(0,travelTime-launch);
 const acceleration=clamp(raceTime/9);
 const distance=38*(9*(acceleration**3-.5*acceleration**4)+Math.max(0,raceTime-9)-10*(decel**3-.5*decel**4));
 const first= smooth(launch+9,launch+16,t)*(1-smooth(launch+22,launch+29,t));
 const right=smooth(400,411,t)*(1-smooth(423,435,t));
 const bend=first*.95-right*.72+.14*Math.sin(distance*.0009)*smooth(finish,finish+5,t);
 const route=t<launch?'STARTING GRID':t<launch+12?'TRAFFIC MERGE':t<finish-7?'FIRST CORNER':t<finish?'CHECKPOINT':t<ending?'ELEVATED DUEL BRANCH':'FINAL OVERLOOK';
 return {distance,speed:speed*(1-.2*Math.abs(bend)),curve:bend,route,traffic:t>launch+3&&t<finish-4,laneY:.28+.17*smooth(launch+12,finish,t),laneA:-.32,lead:mix(5,-8,smooth(launch+18,finish-3,t))};
}
export function sample(e,t,options={}){
 t=clamp(t,0,e.duration);const shot=lastAt(e.shots,t,'start')||e.shots[0];
 const cold=t<36,city=t<22,login=t>=37.3&&t<51.3;
 const state=stateAt(e,cold?e.events.find(x=>x.id==='R16').at+4:t);
 const cue=e.cues.findLast(c=>t>=c.at-.6&&t<Math.min(c.end,c.at+5.3));
 const sequence=e.sequences.find(s=>t>=s.from&&t<s.end);
 const dialogue=e.lines.findLast(l=>t>=l.at&&t<l.end&&!(
  l.at>=e.shots[123].start&&/^you wanted to draw[,.] i simply let you[.]$/i.test(l.text)
 ));
 const camera=options.camera==='auto'||!options.camera?(sequence?'hero':shot.camera):options.camera;
 return {t,shot,authoredCamera:!options.camera||options.camera==='auto',progress:(t-shot.start)/shot.duration,state,route:routeAt(e,cold?800+t-22:t),cold,city,login,cue,sequence,dialogue,ending:t>=e.shots[123].start,sunrise:smooth(e.shots[123].start,e.duration-6,t),...options,camera};
}
export class Timeline{
 constructor(episode){this.episode=episode;this.time=0;this.playing=false;this.speed=1;this.last=null;this.mode='story';}
 seek(t){this.time=clamp(t,0,this.episode.duration);this.last=null;return this.time;}
 play(){if(this.time>=this.episode.duration)this.time=0;this.playing=true;this.last=null;}
 pause(){this.playing=false;this.last=null;}
 tick(now){if(this.last!==null&&this.playing)this.time=clamp(this.time+(now-this.last)/1000*this.speed,0,this.episode.duration);this.last=now;if(this.time===this.episode.duration)this.pause();return this.time;}
 replay(){this.seek(0);this.play();}
}
