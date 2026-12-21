import assert from 'node:assert/strict'
import {guides} from '../../dist/world/guides26.mjs'
function widget(){return {children:[],append(...a){this.children.push(...a)},close(){this.closed=true}}}
globalThis.document={createElement:widget}
const controls={},ui=id=>controls[id]??=widget(),state={angle:'A'},settings={}
guides(ui,state,settings,()=>null)
const sliders=ui('lenses').children.map(x=>x.children[1])
assert.deepEqual(sliders.slice(0,4).map(x=>+x.value),[1,36,0,0])
sliders[2].value='-.18'
sliders[2].oninput()
assert.equal(settings.rig.A.track,-.18)
ui('lensB').onclick()
assert.equal(state.angle,'B')
assert.deepEqual(sliders.slice(0,4).map(x=>+x.value),[.926,33,.331,-.048])
assert.equal(settings.rig.A.track,-.18)
const rig=JSON.stringify(settings.rig)
ui('resetLens').onclick()
assert.equal(settings.rig.A.track,0)
const load=txt=>ui('importLens').onchange({target:{files:[{text:()=>txt}]}})
await load(JSON.stringify({rig:JSON.parse(rig)}))
assert.equal(settings.rig.A.track,-.18)
await load('{"rig":{"A":{"range":-5}}}')
assert.equal(JSON.stringify(settings.rig),rig)
console.log('Camera Studio neutral offsets, track and B preset reset OK')
