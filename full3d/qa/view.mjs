import {model,canvas} from './head.mjs'
import {T,V} from '../dist/world/parts.mjs'
import {bike} from '../dist/world/rider.mjs'
import fs from 'node:fs'
const c=canvas(900,520),r=new T.WebGLRenderer({canvas:c}),s=new T.Scene(),cam=new T.PerspectiveCamera(35,900/520,.01,300)
s.background=new T.Color(0x455476);s.add(new T.HemisphereLight(0xfffaff,0xcaaaff,1.4));let l=new T.DirectionalLight(0xe5efff,2.1);l.position.set(3,5,4);s.add(l)
for(let i=0;i<2;i++){
let b=bike(s,i?'a':'y');b.base.position.set(i*1.6-.8,0,.3-i*.6);b.bind(await model('models/'+(i?'yuji-rider':'Yukira_v8')+'.glb'));b.update(1,.01,0,0,0)
}
cam.position.set(2.8,1.5,3);cam.lookAt(0,.8,0);r.render(s,cam);fs.writeFileSync('/tmp/view.jpg',c.capture().toBuffer('image/jpeg'))
