import {smooth} from './timeline.mjs';
import {voicePoses} from './voice-poses.mjs';

const groups={
 pau:'rest',m:'seal',b:'seal',p:'seal',f:'bite',v:'bite',th:'dental',dh:'dental',
 s:'hiss',z:'hiss',sh:'hiss',zh:'hiss',ch:'hiss',jh:'hiss',l:'tip',
 d:'tip',t:'tip',n:'tip',k:'narrow',g:'narrow',ng:'narrow',y:'narrow',
 ih:'narrow',iy:'narrow',eh:'narrow',ey:'narrow',ax:'narrow',
 aa:'open',ae:'open',ah:'open',ao:'open',aw:'open',ay:'open',hh:'open',
 er:'r',r:'r',ow:'round',uw:'round',uh:'round',oy:'round',w:'round'
};
export const openingTrack=[
 [.735,'pau'],[.773,'l'],[.854,'eh'],[.9,'t'],[.944,'s'],[.984,'pau'],
 [1.028,'d'],[1.178,'uw'],[1.245,'ah'],[1.323,'l'],[1.47,'pau']
];

const empty={shape:'rest',next:'rest',amount:0,phoneme:null,from:null,to:null};

export const shapeForPhoneme=phoneme=>groups[phoneme]??'narrow';

export function speechTrack(line,opening=false){
 if(opening)return {origin:51,cues:openingTrack,source:'Opening cue registration'};
 if(!line)return null;
 const cues=voicePoses.get(Math.round(line.at*1000));
 return cues?{origin:line.at,cues,source:'Existing authorized-mix alignment'}:null;
}

export function sampleSpeech(track,time){
 const relative=track?time-track.origin:-1;
 if(relative<0)return empty;
 const index=track.cues.findIndex(([end])=>end>relative);
 if(index<0)return empty;
 const [end,phoneme]=track.cues[index],shape=shapeForPhoneme(phoneme);
 const next=groups[track.cues[index+1]?.[1]]??'rest';
 const start=track.cues[index-1]?.[0]??0;
 const lead=Math.min((end-start)*.43,next==='seal'?.024:.042);
 return {shape,next,amount:smooth(end-lead,end,relative),phoneme,from:track.origin+start,to:track.origin+end};
}
