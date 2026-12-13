import * as O from 'ocgcore-wasm'
import {readFile} from 'node:fs/promises'
import {loadLua} from '../dist/core/load-lua.mjs'
import {db,convert,validate,deck} from '../dist/core/registry.mjs'
validate(deck)
for(const c of Object.values(db))if(c.enabled)convert(O,c)
const scripts=await loadLua(async(p,v)=>{
 if(process.env.LUA_ROOT)return readFile(process.env.LUA_ROOT+'/'+p,'utf8')
 const r=await fetch('https://raw.githubusercontent.com/ProjectIgnis/CardScripts/'+v+'/'+p)
 if(!r.ok)throw Error('Cannot acquire '+p)
 return r.text()
})
export const env={O,lib:await O.default({sync:true}),scripts}
