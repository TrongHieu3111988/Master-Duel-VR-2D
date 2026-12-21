import fs from 'node:fs'
import {presets,db} from '../dist/core/registry.mjs'
import registry from '../dist/world/catalog.mjs'
const list=new Map()
for(const [family,d] of Object.entries(presets)){
 for(const code of new Set([...d.main,...d.extra])){
  const c=db[code]
  if(c.kind!=='Monster')continue
  const a=registry[c.cid]
  if(!list.has(code))list.set(code,{c,a,sets:[]})
  list.get(code).sets.push(family)
 }
}
const rows=[['Priority','Code','CID','Name','Decks','Status','Request','Provenance','Approved final','Required permission']]
for(const {c,a,sets} of list.values()){
 const temp=a?.full&&fs.existsSync('dist/'+a.full)
 const priority=c.cid===7734?'0':c.ritual?'4':({synchro:'1',fusion:'2',xyz:'3',link:'5'})[c.family]||(sets.length>1?'6':'7')
 rows.push([priority,c.code,c.cid,c.name,sets.join(' | '),temp?'Temporary '+a.tier:'Missing',c.cid===7734?'Complete lower body and tail, uncropped wings':temp?'Full silhouette, review or replacement':'Uncropped full silhouette, transparent PNG or source with matte',a?.provenance||'Provide origin and permission for private runtime, adaptation and backup','No','Source provenance and approval for editing, private gameplay and backup'])
}
const [header,...items]=rows
items.sort((x,y)=>x[0].localeCompare(y[0])||x[3].localeCompare(y[3]))
fs.writeFileSync(process.env.OUT+'/Artwork.csv','\ufeff'+[header,...items].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))
console.log(items.length,items.filter(x=>x[5]==='Missing').length)
