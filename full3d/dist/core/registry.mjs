import list from './data/restrictions.mjs'
import files from './data/scripts.mjs'
const copies=(n,...ids)=>ids.flatMap(i=>Array(n).fill(i))
export const deck={
 main:[...copies(3,63977008,91215724,73218792,9742784,37799519,96363153,32295838,69247929,11091375,56651978,64491754),...copies(2,13597785,53129443,14087893),12375297],
 extra:copies(2,77075360,44508094,64880894,74860293,84664085,68431965,90953320)}
const allowed=new Set([...deck.main,...deck.extra,14558127,97268402,10045474,94145021,23434538,59438930,83764718,81439173,44095762,5318639,12580477,84749824])
import rows from './data/catalog.mjs'
const pack=(main,extra=[],single=53129443)=>({main:[...copies(3,...main),single],extra:copies(3,...extra)})
export const presets={
 'Elfnote × Synchron':deck,
 'Branded Fusion':pack([68468459,62962630,99543666,18973184,36637374,24094653,61173621,34773082,36577931,69247929,11091375,32295838,89631139],[70534340,87746184,44146295,41373230,10817524],44362883),
 'Galaxy-Eyes':pack([93717133,46659709,65367484,43147039,98881931,69247929,11091375,32295838,47226949,80965043,63528891,14505685,8567955],[84013237,61344030,31801517,39030163,16195942]),
 'Cyberse Link':pack([36694815,63528891,14505685,8567955,75130221,16188701,10705656,18789533,80965043,24154052,36211150,47226949,32295838],[1861629,98978921,77637979,72336818,41999284]),
 'Draconia Pendulum':pack([17390179,43785278,21970285,77994337,48940337,73779005,82114013,68182934,69512157,75195825,14105623,16178681,69247929],[84013237,77637979]),
 'Ritual Arts':pack([95492061,23401839,57617178,5405694,55761792,30243636,80811661,91782219,76806714,46052429,13048472,89631139,69247929])
}
presets['Elfnote × Herald']={main:[...deck.main.filter(id=>id!==69247929&&id!==32295838),...copies(3,80054655,14558127)],extra:[...new Set(deck.extra),79606837,84815190,...copies(2,42302563,77075360,44508094)]}
for(const d of Object.values(presets))for(const id of [...d.main,...d.extra])allowed.add(id)
const raceNames='Warrior|Spellcaster|Fairy|Fiend|Zombie|Machine|Aqua|Pyro|Rock|Winged Beast|Plant|Insect|Thunder|Dragon|Beast|Beast-Warrior|Dinosaur|Fish|Sea Serpent|Reptile|Psychic|Divine-Beast|Creator-God|Wyrm|Cyberse|Illusion'.split('|')
const attrs=['EARTH','WATER','FIRE','WIND','LIGHT','DARK','DIVINE']
export const format=list.date, db={}
export const eligible=(c,mode='community')=>!!c?.supported&&(mode==='open'||(!!c.md&&c.limit!==0))
export const maxCopies=(c,mode)=>eligible(c,mode)?mode==='open'?3:c.limit??3:0
for(const [code,name,ot,alias,setcodes,bits,atk,def,packed,race,attr,category,cid,md,series,hash,terms] of rows){
 const monster=!!(bits&1),kind=monster?'Monster':bits&2?'Spell':'Trap',rating=packed&255
 const link=bits&0x4000000?rating:null,rank=bits&0x800000?rating:null
 const family=link?'link':rank?'xyz':bits&8192?'synchro':bits&64?'fusion':null
 const tuner=!!(bits&4096),ritual=!!(bits&128),normal=monster&&(bits&16)!==0&&!(bits&(32|128|16384|0x1000000))
 const raceName=raceNames[Math.log2(race)],attribute=attrs[Math.log2(attr)]
 const lscale=packed>>>24,rscale=packed>>>16&255,scale=bits&0x1000000?lscale:null
 const line=[raceName||kind,family&&family[0].toUpperCase()+family.slice(1),scale!=null&&'Pendulum',ritual&&'Ritual',tuner&&'Tuner',normal&&'Normal',bits&32&&'Effect'].filter(Boolean).join(' / ')
 const script=hash?'official/c'+code+'.lua':null
 const supported=!!(ot&3)&&!alias&&!(bits&16384)&&(normal&&!hash||allowed.has(code)&&!!hash)
 if(script&&supported)files[script]=hash
 const c=db[code]={code,name,cid,md,series,kind,category,line,tuner,normal,ritual,raceName,attribute,extra:!!family,family,atk,def:link?null:def,link,rank,level:rank||link?null:rating,scale,pendulum_scale:scale,terms,
 markers:link?['↙','↓','↘','←','','→','↖','↑','↗'].filter((s,i)=>s&&(def&(1<<i))):[],script,limit:list.regulation[cid]??null,supported,
 data:{code,alias,setcodes,type:bits,attack:atk,defense:link?0:def,level:rating,race:BigInt(race),attribute:attr,lscale,rscale,link_marker:link?def:0}}
 c.enabled=eligible(c)
}
export function convert(O,c){return c.data}
export function validate(d,mode='community'){
 if(!['community','open'].includes(mode))throw Error('Unknown format')
 if(!Array.isArray(d?.main)||!Array.isArray(d?.extra)||d.main.length<40||d.main.length>60||d.extra.length>15)throw Error('Main 40–60 · Extra 0–15')
 const counts={}
 for(const pile of [d.main,d.extra])for(const id of pile){
  const c=db[id]
  if(!Number.isSafeInteger(id)||!eligible(c,mode)||c.extra!==(pile===d.extra))throw Error('Unsupported card or zone '+id)
  counts[id]=(counts[id]||0)+1
  if(counts[id]>maxCopies(c,mode))throw Error('Copy limit '+id)
 }
 return true
}
