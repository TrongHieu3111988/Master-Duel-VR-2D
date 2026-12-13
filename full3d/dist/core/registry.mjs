import pool from './data/pool.mjs'
import list from './data/restrictions.mjs'
import files from './data/scripts.mjs'
const copies=(n,...ids)=>ids.flatMap(i=>Array(n).fill(i))
export const deck={
 main:[...copies(3,63977008,91215724,73218792,9742784,37799519,96363153,32295838,69247929,11091375,56651978,64491754),...copies(2,13597785,53129443,14087893),12375297],
 extra:copies(2,77075360,44508094,64880894,74860293,84664085,68431965,90953320)}
const allowed=new Set([...deck.main,...deck.extra,14558127,97268402,10045474,94145021,23434538,59438930,83764718,81439173,44095762,5318639,12580477,84749824])
export const format=list.date
export const db=Object.fromEntries(pool.map(c=>{
 const script='official/c'+c.code+'.lua',normal=c.line?.endsWith('/ Normal')
 const limit=list.regulation[c.cid]??null
 return [c.code,{...c,limit,script:files[script]?script:null,normal,
  enabled:allowed.has(c.code)&&!!c.md&&!!(normal||files[script])&&limit!==0,
  extra:/Synchro|Link|Xyz|Fusion/.test(c.line)}]
}))
export function validate({main,extra}){
 if(main.length<40||main.length>60||extra.length>15)throw Error('Deck size')
 const counts={}
 for(const pile of [main,extra])for(const id of pile){
  const c=db[id]
  if(!c?.enabled||c.extra!==(pile===extra))throw Error('Unsupported card or zone '+id)
  counts[id]=(counts[id]||0)+1
  if(counts[id]>(c.limit??3))throw Error('Copy limit '+id)
 }
}
const sets={Synchron:0x1017,Junk:0x43,Stardust:0xa3,Elfnote:0x1d0,Warrior:0x2066,'T.G.':0x27}
const token=s=>s.toUpperCase().replace(/[^A-Z]/g,'')
export function convert(O,c){
 const [race,...types]=(c.line||'').split(' / ')
 if(c.property&&c.property!=='Normal')types.push(c.property)
 const type=[c.kind,...types].reduce((v,x)=>{
  const bit=O.OcgType[token(x)]
  if(!bit)throw Error('Unknown type '+x)
  return v|bit
 },0)
 const r=race?O.OcgRace[token(race)]:0n
 if(r===undefined)throw Error('Unknown race '+race)
 return {code:c.code,type,race:r,alias:0,attribute:O.OcgAttribute[c.attribute]||0,attack:c.atk??0,defense:c.def??0,
 level:c.level??c.rank??0,lscale:c.pendulum_scale||0,rscale:c.pendulum_scale||0,link_marker:0,
 setcodes:(c.series||[]).map(x=>sets[x]).filter(Boolean)}
}
