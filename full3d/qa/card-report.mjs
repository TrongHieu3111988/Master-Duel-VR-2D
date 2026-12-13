import {record} from '../dist/world/artwork.mjs'
import fs from 'node:fs'
import {cards,decks,ruleset} from '../dist/core/local-duel.mjs'
import {artIndex,type} from '../dist/core/display.mjs'
const {coverage}=JSON.parse(fs.readFileSync('qa/regression.json'))
const rows=[['key','name','category','level','rank','link','markers','scale','atk','def','local_effect','local_limit','local_version','presets','cid','tier','art_scope','attack_profile','summons','activations','resolution_events','scale_placements','local_status','retail_status']]
for(const [k,d] of Object.entries(cards)){
 const r=coverage[k]||{}
 rows.push([k,d.name,type(d),d.level,d.rank,d.link,d.markers?.join(' '),d.scale,d.atk,d.def,d.effect||d.extra||(d.ritual?'ritual':d.scale?'scale':'base'),ruleset.limits[k]||3,ruleset.cardVersion,Object.keys(decks).filter(key=>decks[key].main.concat(decks[key].extra).includes(k)).join(' | '),d.cid,...(d.type==='monster'?[record(k).tier,record(k).scope,record(k).attack]:['','shared tile','']),r.summon||0,r.activate||0,r.resolve||0,r.scale||0,coverage[k]?'implemented, observed':'implemented, unobserved','unverified'])
}
fs.writeFileSync('qa/card-report.csv','\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
