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
async function start(t){
 timeline.seek(t);
 timeline.play();
 clock.sync({playing:true,seek:true,retry:true});
 await Promise.resolve();
 await Promise.resolve();
}

await start(51.74);
assert.equal(audio.currentTime,51.74-track.shift);
audio.currentTime=28;
assert.equal(clock.tick(2000),54.5);
audio.currentTime=28.14;
assert.ok(Math.abs(clock.tick(4100)-54.64)<.001);
assert.equal(audio.currentTime,28.14,'A long frame does not seek the soundtrack');
assert.equal(audio.plays,1);
audio.seeking=true;
audio.currentTime=30;
assert.ok(Math.abs(clock.tick(4150)-54.64)<.001);
assert.equal(clock.snapshot(54.64).source,'buffering');
audio.seeking=false;
assert.equal(clock.tick(4170),56.5);
timeline.pause();
clock.sync();
assert.ok(audio.paused);
assert.equal(clock.tick(9000),56.5);
await start(40);
assert.equal(clock.tick(9200),40);
clock.sync({hidden:true});
assert.ok(audio.paused);
assert.equal(clock.tick(26000),40);
clock.sync({hidden:false});
assert.equal(clock.tick(26100),40);
timeline.speed=2;
clock.sync();
assert.equal(audio.playbackRate,2);
clock.sync({audible:false});
assert.ok(audio.paused);
assert.equal(clock.tick(26600),41);
await start(920);
clock.sync({audible:true,seek:true});
audio.currentTime=894.8;
assert.equal(clock.tick(30000),921.3);
assert.equal(timeline.playing,false);
assert.ok(audio.paused);
console.log('PASS: seek, stall, hidden tab, pause, resume, rate, mute and exact episode end');
