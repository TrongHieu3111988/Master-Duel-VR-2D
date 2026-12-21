import assert from 'node:assert/strict'
import {sound} from '../dist/sound.mjs'
// Exercise live gain automation, which the offline score intentionally bypasses.
const calls=[]
class Node {
 constructor(){this.gain=this.frequency=this}
 connect(){} start(){}
 setTargetAtTime(value,time,tau){
  assert.ok([value,time,tau].every(Number.isFinite)&&tau>0)
  calls.push([value,time,tau])
 }
}
globalThis.AudioContext=class {
 currentTime=0
 createOscillator(){return new Node()}
 createGain(){return new Node()}
 createBufferSource(){return new Node()}
 createBiquadFilter(){return new Node()}
 createBuffer(){return {getChannelData:()=>new Float32Array(32)}}
}
const realTimer=globalThis.setInterval
const settings={}
const bus=sound(settings)
try{globalThis.setInterval=()=>0;bus.start()}finally{globalThis.setInterval=realTimer}
bus.tick(146,false)
assert.equal(calls.length,6)
bus.tick(146,false)
assert.equal(calls.length,6)
bus.tick(0,true)
assert.equal(calls.at(-1)[0],0)
settings.mute=true
bus.tick(120,false)
console.log('Drive and ducking parameters valid',calls.length)
