import assert from 'node:assert/strict';
import {Timeline} from '../build/hd2d/engine/timeline.mjs';
import {replayClock} from '../build/hd2d/engine/replay-clock.mjs';

const timeline=new Timeline({duration:921.3});
const track={start:36,end:921.3,shift:26.5};
const audio={
 currentTime:0,playbackRate:1,paused:true,readyState:4,seeking:false,error:null,ended:false,plays:0,
 play(){this.paused=false;this.plays++;return Promise.resolve();},
 pause(){this.paused=true;}
};
const clock=replayClock(timeline,audio,track,921.3);

timeline.seek(51.74);
timeline.play();
clock.sync({playing:true,seek:true,retry:true});
clock.presented(timeline.time,2000);
await new Promise(setImmediate);
assert.equal(audio.currentTime,51.74-track.shift);
timeline.speed=2;
clock.sync();
assert.equal(audio.playbackRate,2);
clock.tick(2050);
audio.currentTime+=.36;
assert.ok(Math.abs(clock.tick(2230).time-52.1)<.001);
clock.presented(timeline.time,2231);
audio.seeking=true;
audio.currentTime+=.4;
assert.ok(Math.abs(clock.tick(2280).time-52.1)<.001);
assert.equal(clock.snapshot(timeline.time).source,'buffering');

clock.sync({audible:false});
assert.ok(audio.paused);
assert.equal(clock.snapshot(timeline.time).gate,'direct');
clock.tick(2290);
assert.ok(Math.abs(clock.tick(2440).time-52.4)<.001);

timeline.seek(921.20);
clock.sync({seek:true});
clock.presented(timeline.time,2500);
clock.tick(2501);
assert.equal(clock.tick(2601).time,921.3);
clock.presented(timeline.time,2602);
timeline.pause();
clock.sync();
assert.ok(audio.paused);
assert.equal(clock.tick(3813).time,921.3);
console.log('PASS retained media seek, playback rate, mute, paused buffering and exact episode end');
