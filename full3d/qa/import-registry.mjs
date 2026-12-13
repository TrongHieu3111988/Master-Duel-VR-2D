// Build an isolated metadata snapshot. No artwork, rules text or Lua is copied.
import {readFile,writeFile,rename} from 'node:fs/promises'
import {join} from 'node:path'
const version='17a4a264b31205edd5c8507948f0f083c609b8a6',restrictionVersion='8a5a1feac740311a5fda869dad3d17bc2679b651'
const ids=[44508094,63977008,9742784,5318639,14087893,53129443,91152256,15025844,69247929,11091375,46986414,89631139,14943837,90953320,74860293,44095762,24224830,27204311,23434538,14558127,97268402,10045474,94145021,84664085,19642774,50091196,83764718,81439173,1861629,97843505,76184692,67270095,77075360,37799519,71971554,76774528,21123811,64880894,12143771,27288416,44146295,24094653,44362883,12580477,79335209,84013237,59438930,73218792,32295838,15839054,33420078,82732705,91800273,84327329,84749824,70368879,12375297,13597785,91215724,64491754,56651978,96363153,27572350,55063751,68431965,20001443,46169154,10817524,45379225,17732278,80696379,16960120,53262004,82385847,42829885]
if(process.argv[2]){
 const more=JSON.parse(await readFile(process.argv[2],"utf8"))
 for(const id of more){
  if(!Number.isInteger(id)||id<=0||id>=1e8)throw Error("Invalid card passcode")
  if(!ids.includes(id))ids.push(id)
 }
}
async function json(repo,rev,path){
 if(process.env.YAML_ROOT)return JSON.parse(await readFile(join(process.env.YAML_ROOT,repo,path),'utf8'))
 const r=await fetch('https://cdn.jsdelivr.net/gh/DawnbrandBots/'+repo+'@'+rev+'/data/'+path)
 if(!r.ok)throw Error(repo+' '+path+' '+r.status)
 return r.json()
}
const list=await json('yaml-yugi-limit-regulation',restrictionVersion,'master-duel/current.vector.json')
if(list.date!=='2026-12-04'||Object.values(list.regulation).some(n=>![0,1,2].includes(n)))throw Error('Check list format')
const cards=[],seen=new Set()
for(let i=0;i<ids.length;i+=6){
 const batch=await Promise.all(ids.slice(i,i+6).map(async id=>{
  const {konami_id:cid,password:code,name,card_type:kind,monster_type_line:line,attribute,level,atk,def,rank,link_arrows,pendulum_scale,property,series,master_duel_rarity:md}=await json('yaml-yugi',version,'cards/'+String(id).padStart(8,'0')+'.json')
  if(code!==id||!cid||!name?.en||seen.has(cid))throw Error('Identity '+id)
  seen.add(cid)
  return {cid,code,name:name.en,kind,line,attribute,level,atk,def,rank,link_arrows,pendulum_scale,property,series,md}
 }))
 cards.push(...batch)
}
for(const [file,rev,body] of [['pool',version,cards],['restrictions',restrictionVersion,list]]){
 const dst='dist/core/data/'+file+'.mjs'
 await writeFile(dst+'.tmp',"export const version='"+rev+"'\nexport default "+JSON.stringify(body).replaceAll('},{','},\n{')+'\n')
 await rename(dst+'.tmp',dst)
}
console.log('Metadata records',cards.length,'List',list.date)
