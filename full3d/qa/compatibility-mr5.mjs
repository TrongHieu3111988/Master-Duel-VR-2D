import {db,format} from '../dist/core/registry.mjs'
import {readFileSync} from 'node:fs'
import {record} from '../dist/world/artwork.mjs'
const proof=JSON.parse(readFileSync(process.argv[2],'utf8'))
const targeted=new Set([96363153,14558127,23434538,13597785,59438930,97268402,10045474,94145021,73218792,84749824])
const rows=[['Passcode','CID','Name','Type','Level','Rank','Attribute','ATK','DEF','Lua reference','MR5 deck allowlist','Loaded in 100 mirrors','Observed resolution in mirrors','Individual effect fixture','Interaction fixture','Artwork tier','Community restriction '+format,'Master Duel compatibility']]
for(const c of Object.values(db)){
 const k=c.code===44508094?'stardust':'ocg'+c.code
 rows.push([c.code,c.cid,c.name,c.line||c.kind,c.level,c.rank,c.attribute,c.atk,c.def,c.script||'',c.enabled,proof.scripts.includes(c.script?.split('/').pop()),proof.resolved.includes(k),c.code===96363153,targeted.has(c.code),c.kind==='Monster'?record(k).tier:'',c.limit??'unlisted','unverified'])
}
console.log('\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\n'))
