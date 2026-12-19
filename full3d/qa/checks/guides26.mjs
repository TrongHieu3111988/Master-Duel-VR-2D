import assert from 'node:assert/strict'
import {guides} from '../../dist/world/guides26.mjs'
function widget(){return {children:[],append(...a){this.children.push(...a)},close(){this.closed=true}}}
globalThis.document={createElement:widget}
const controls={},ui=id=>controls[id]??=widget(),state={angle:'A'},settings={}
guides(ui,state,settings,()=>null)
const sliders=ui('lenses').children.map(x=>x.children[1])
assert.deepEqual(sliders.map(x=>+x.value),[1,36,0,0])
sliders[2].value='-.18'
sliders[2].oninput()
assert.equal(settings.lens.track,-.18)
ui('lensB').onclick()
assert.equal(state.angle,'B')
assert.deepEqual(sliders.map(x=>+x.value),[1,33,0,0])
assert.deepEqual(settings.lens,{})
console.log('Camera Studio neutral offsets, track and B preset reset OK')
