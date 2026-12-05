import assert from 'node:assert/strict';
import {Timeline} from '../build/hd2d/engine/timeline.mjs';
import {presentationAudioGate,replayClock} from '../build/hd2d/engine/replay-clock.mjs';
import {replayTelemetry} from '../build/hd2d/engine/replay-telemetry.mjs';

const duration=100;
const mix={start:36,end:duration,shift:26.5};
const clock=new Timeline({duration});
const audio={currentTime:0,paused:true,readyState:4,playbackRate:1,
 pause(){this.paused=true;},play(){this.paused=false;return Promise.resolve();}};
const leases=[];
let foregroundResumes=0;
const gate={
 unlock(){},resume(){foregroundResumes++;},close(){return audio.currentTime-.10;},
 refresh(before){leases.push(before);},state:'mock'
};
const transport=replayClock(clock,audio,mix,duration,{boundaries:[36,53.1,59.3,66.3,71.3,78.3],gate});
clock.seek(53);
clock.play();
transport.sync({playing:true,seek:true,retry:true});
transport.presented(53,0);
await Promise.resolve();
assert.equal(transport.tick(1).time,53);
audio.currentTime+=.195;
assert.equal(transport.tick(196).time,53.1,'normal playback presents the boundary before catching up');
transport.presented(53.1,200);
audio.currentTime+=28.212;
const stall=transport.tick(28408);
assert.equal(stall.time,53.1,'no jump after a 28-second stall');
assert.equal(stall.recovery.reason,'callback-gap');
assert.equal(audio.paused,true);
await new Promise(setImmediate);
assert.equal(transport.presented(53.1,28418).reanchored.reason,'callback-gap');
assert.equal(audio.currentTime,53.1-mix.shift,'same media stream reanchored to the drawn frame');
audio.currentTime+=.15;
const next=transport.tick(28568);
assert.ok(next.time>53.1&&next.time<53.3);
assert.ok(transport.presented(next.time,28570).bufferedMs>0);
assert.ok(leases.length>0);

clock.pause();
transport.sync();
const paused=clock.time;
assert.equal(transport.tick(40000).time,paused);
assert.equal(audio.paused,true);
assert.equal(audio.currentTime,paused-mix.shift);
clock.seek(66.15);
clock.play();
transport.sync({seek:true,retry:true});
transport.presented(66.15,40100);
await new Promise(setImmediate);
transport.tick(40101);
audio.currentTime+=.31;
assert.equal(transport.tick(40411).time,66.3,'forward seek resets the boundary cursor');
transport.presented(66.3,40415);
transport.sync({hidden:true});
assert.equal(transport.tick(51001).time,66.3);
assert.equal(audio.paused,true);
transport.sync({hidden:false});
assert.equal(foregroundResumes,1,'a previously unlocked audio context is resumed on foreground');
transport.sync({audible:false});
transport.tick(51002);
const silentGap=transport.tick(54212);
assert.equal(silentGap.time,66.3,'muted fallback cannot jump either');
assert.equal(silentGap.recovery.reason,'callback-gap');

clock.seek(0);
transport.sync({seek:true,audible:false});
transport.presented(0,54300);
transport.tick(54301);
assert.ok(transport.tick(54510).time<.3);
clock.seek(99.9);
transport.sync({seek:true});
transport.presented(99.9,55000);
transport.tick(55005);
assert.equal(transport.tick(55250).time,duration);

const events=[];
const param={
 value:1,cancelScheduledValues(t){events.push(['cancel',t]);},
 setValueAtTime(v,t){events.push(['value',v,t]);},linearRampToValueAtTime(v,t){events.push(['ramp',v,t]);}
};
let context;
class MockAudioContext{
 constructor(){context=this;this.currentTime=8;this.state='running';this.destination={};}
 createGain(){return {gain:param,connect(){}};}
 createMediaElementSource(){return {connect(){}};}
}
const output=presentationAudioGate(audio,MockAudioContext);
output.unlock();
audio.currentTime=30;
output.refresh(30);
assert.ok(events.some(([type,value,time])=>type==='ramp'&&value===0&&time===8.34),'the audio thread gets a finite deadline');
context.currentTime+=28;
audio.currentTime+=28;
assert.ok(output.close()<30.35,'only the short lease can have been audible while JS stalled');

const telemetry=replayTelemetry();
const sample=(t,completedAt,shot)=>({t,completedAt,shot,scene:'S02',camera:'a',audioOffset:0});
const continuous={playing:true,continuity:{reanchored:null,bufferedMs:null}};
telemetry.complete(sample(53,50,'V4-007'),continuous);
telemetry.complete(sample(53.1,28400,'V4-007'),continuous);
telemetry.event('seek',{t:100});
telemetry.complete(sample(100,28500,'V4-013'),continuous);
assert.equal(telemetry.snapshot().largestWallGapMs,28350);
assert.ok(telemetry.snapshot().largestTimelineStep<.11,'intentional seek excluded');
console.log('PASS bounded Replay time, audio lease, shot boundaries, pause, seek, visibility, muted stalls and telemetry');
