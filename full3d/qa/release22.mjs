import {db,format} from '../dist/core/registry.mjs'
import {record} from '../dist/world/artwork.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.env.OUT||'evidence',read=k=>JSON.parse(readFileSync(out+'/'+k+'.json'))
const pre=read('loaded'),r=read('extended'),base=read('final-core')
const tested=new Set([96363153,14558127,23434538,13597785,59438930,97268402,10045474,94145021,73218792,84749824])
const table=[['passcode','CID','name','kind','level','rank','link','markers','scale','attribute','race','attack','defense','series','script_reference','passes_profile','open_profile','community_rarity','community_limit_'+format,'official_legality','core_read','script_callback','in_completed_mirrors','individual_fixture','targeted_interaction','art_tier','review','status']]
const stats={records:0,rarityMatched:0,scriptRefs:0,open:0,profile:0,profileWithScript:0,profileMonster:0,preflightRead:0,preflightScript:0,art:0,individual:0,interaction:0,artGaps:0}
for(const c of Object.values(db)){
 const {code,enabled,script}=c,k=code===44508094?'stardust':'ocg'+code
 const art=enabled&&c.kind==='Monster'?record(k):null,loaded=pre.loaded.includes(code),callback=!!script&&pre.scripts.includes(script.split('/').at(-1))
 const status=enabled?'development':c.supported?'no community match or forbidden':c.data.alias?'alias':!script&&!c.normal?'script not mapped':'outside validated configuration'
 table.push([code,c.cid,c.name,c.kind,c.level,c.rank,c.link,c.markers.join(' '),c.scale,c.attribute,c.raceName,c.atk,c.def,c.series.join(' / '),script,enabled,c.supported,c.md,c.limit??'unlisted','unverified',loaded,callback,r.loaded.includes(code),code===96363153,tested.has(code),art?.tier,art?.review,status])
 stats.records++;if(c.md)stats.rarityMatched++
 if(script)stats.scriptRefs++
 if(c.supported)stats.open++
 if(enabled)stats.profile++
 if(enabled&&script)stats.profileWithScript++
 if(enabled&&loaded)stats.preflightRead++
 if(enabled&&callback)stats.preflightScript++
 if(tested.has(code))stats.interaction++
 if(code===96363153)stats.individual++
 if(art){stats.profileMonster++;if(art.full)stats.art++;else stats.artGaps++}
}
const tables={}
for(const row of r.log){
 const t=tables[row.idx]??={matches:0,decisions:0,summons:{}}
 t.matches++;t.decisions+=row.decisions
 for(const k of row.summons)t.summons[k]=(t.summons[k]||0)+1
}
stats.completed=r.log.length;stats.decisions=r.log.reduce((s,m)=>s+m.decisions,0);stats.chains=r.counts.CHAIN_SOLVED
console.log(stats,tables)
writeFileSync(out+'/summary.json',JSON.stringify({stats,tables,baseline:{matches:base.runs,steps:base.steps,stardust:base.stardust,chains:base.totals.CHAIN_SOLVED,failures:base.failures}},null,2))
writeFileSync(out+'/cards.csv','\ufeff'+table.map(row=>row.map(x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n'))
