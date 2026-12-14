// Private, offline artwork factory. Invoke from repo root. No network or writes to the active build.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,relative,dirname,basename,join,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {db,eligible,presets} from '../dist/core/registry.mjs'
import {cards} from '../dist/core/presentation.mjs'
import live from '../dist/world/catalog.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const worker=join(root,'qa/artwork.mjs')
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const hashFile=p=>sha(fs.readFileSync(p))
const save=(f,body)=>{fs.mkdirSync(dirname(f),{recursive:true});fs.writeFileSync(f+'.tmp',body);fs.renameSync(f+'.tmp',f)}
const json=(f,d)=>save(f,JSON.stringify(d,null,2)+'\n')
const csv=(f,rows,keys=Object.keys(rows[0]))=>save(f,'\uFEFF'+[keys,...rows.map(x=>keys.map(k=>x[k]))].map(row=>row.map(v=>{
 const str=Array.isArray(v)?v.join(' | '):String(v??'')
 return '"'+(/^[=+@-]/.test(str)?"'":'')+str.replaceAll('"','""')+'"'
}).join(',')).join('\r\n')+'\r\n')
const check=(b,reason)=>{if(!b)throw Error(reason)}
function within(dir,p){
 check(typeof p==='string'&&p.length,'missing source path')
 const path=fs.realpathSync(resolve(dir,p))
 check(path.startsWith(fs.realpathSync(dir)+sep)&&fs.statSync(path).isFile(),'input outside artwork folder')
 return path
}
const group=c=>c.family|| (c.ritual?'ritual':c.scale!=null?'pendulum':'standard')
function profile(c){
 if(c.raceName==='Dragon')return 'dragon'
 if(c.raceName==='Machine'||c.raceName==='Cyberse')return 'mechanical'
 if(c.raceName==='Winged Beast')return 'flying'
 if((c.level||c.rank||7)<=2)return 'small'
 if(['Warrior','Spellcaster'].includes(c.raceName))return 'humanoid'
 return c.extra?'boss':'standard'
}
export function inventory(){
 const decks=Object.entries(presets).map(([name,d])=>[name,new Set([...d.main,...d.extra])])
 const rows=Object.values(db).filter(c=>eligible(c)&&c.kind==='Monster').map(c=>{
  const names=decks.filter(([,set])=>set.has(c.code)).map(([n])=>n)
  const hero=names.length&&(c.extra||c.ritual||c.level>=7||/Junk Meister/.test(c.name))
  const category=profile(c)
  return {code:c.code,cid:c.cid,name:c.name,priority:hero?'A':names.length?'B':'C',decks:names,
   status:'source unavailable',rights:'unresolved',publicDistribution:false,source:null,sourceHash:null,provenance:null,sourceWidth:null,sourceHeight:null,
   processed:null,alpha:null,emissive:null,runtime:null,low:null,bounds:[],pivot:[],scale:null,
   hologram:category,cut:category,summon:group(c),idle:null,attack:null,tier:'C',review:'unreviewed',quality:'missing',
   integrated:false,approved:false,errors:[]}
 })
 return rows.sort((a,b)=>a.priority.localeCompare(b.priority)||b.decks.length-a.decks.length||a.code-b.code)
}
// Optional conservative extraction of a flat, known studio backdrop. Keep enclosed pixels intact.
// Never infer foreground on a complex illustration. A reviewed alpha/vector mask is required there.
export function segment(rgba,w,h,[r,g,b],threshold){
 check([r,g,b].every(v=>Number.isInteger(v)&&v>=0&&v<=255)&&threshold>=1&&threshold<=90,'bad backdrop profile')
 const seen=new Uint8Array(w*h),q=new Uint32Array(w*h)
 let n=0
 function visit(p){
  if(seen[p])return
  seen[p]=1
  const i=4*p,d=Math.hypot(rgba[i]-r,rgba[i+1]-g,rgba[i+2]-b)
  if(d>threshold&&rgba[i+3]>0)return
  rgba[i+3]=Math.round(rgba[i+3]*Math.max(0,(d/threshold-.75)*4))
  q[n++]=p
 }
 for(let x=0;x<w;x++){visit(x);visit(x+w*(h-1))}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 for(let j=0;j<n;j++){
  const p=q[j];if(p%w)visit(p-1);if(p%w<w-1)visit(p+1)
  if(p>=w)visit(p-w);if(p<w*(h-1))visit(p+w)
 }
 return n
}
export async function normalize(job,src,mask,stage){
 const im=await loadImage(src),w=im.width,h=im.height
 check(w>=128&&h>=128&&w*h<=32000000,'source resolution outside review limits')
 const j={...job,source:src,mask}
 if(j.crop){
  const [x,y,l,t]=j.crop
  check(j.crop.length===4&&j.crop.every(Number.isInteger)&&x>=0&&y>=0&&l>0&&t>0&&x+l<=w&&y+t<=h,'crop outside source')
 }
 if(j.mask||j.background){
  const cv=createCanvas(w,h),g=cv.getContext('2d')
  if(j.background){
   if(j.crop){g.beginPath();g.rect(...j.crop);g.clip()}
   g.drawImage(im,0,0)
   const pixels=g.getImageData(0,0,w,h)
   segment(pixels.data,w,h,j.background.rgb,j.background.tolerance)
   g.putImageData(pixels,0,0);j.source=join(stage,'segmented.png');save(j.source,cv.toBuffer('image/png'))
  }
  if(j.mask&&j.maskMode==='gray'){
   const m=await loadImage(mask)
   check(m.width===w&&m.height===h,'mask dimensions')
   const mc=createCanvas(w,h),mg=mc.getContext('2d');mg.drawImage(m,0,0)
   const p=mg.getImageData(0,0,w,h)
   for(let i=0;i<p.data.length;i+=4)p.data[i+3]=Math.round(p.data[i]*p.data[i+3]/255)
   mg.putImageData(p,0,0);j.mask=join(stage,'mask.png');save(j.mask,mc.toBuffer('image/png'))
  }
 }
 return {j,w,h}
}
export function validateJob(j,c){
 check(c&&j.cid===c.cid&&j.name===c.name&&(!('code' in j)||j.code===c.code)&&cards[j.key]?.name===c.name&&cards[j.key]?.cid===c.cid,'CID, code, key or name mismatch')
 check(['owner-private','public-approved'].includes(j.scope)&&typeof j.provenance==='string'&&j.provenance.trim().length>=8,'rights unresolved')
 check(['B','A','S'].includes(j.tier),'invalid tier')
 check(!['S','A'].includes(j.tier)||Boolean(j.artReviewer&&j.approvedAt),'unreviewed promotion')
 check(c.code!==44508094||j.tier==='B'||j.completeSilhouette===true,'incomplete Stardust')
 check(!j.pivot||j.pivot.length===2&&j.pivot.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'pivot out of range')
 check(!('scale' in j)||j.scale>=.3&&j.scale<=1.6,'scale out of range')
}
export function cacheHit(file,key,out){
 try{
  const record=JSON.parse(fs.readFileSync(file))
  if(record.key===key&&record.files.length>=5&&record.files.every(([p,hash])=>hashFile(within(out,p))===hash))return record
 }catch{}
 return null
}
async function processOne(row,job,src,mask,out,key){
 const memo=join(out,'cache',row.cid+'.json')
 const hit=cacheHit(memo,key,out)
 if(hit)return {...hit,cached:true}
 const stage=fs.mkdtempSync(join(out,'.build-'))
 try{
  const {j,w,h}=await normalize(job,src,mask,stage)
  const input=join(stage,'job.json');json(input,j)
  fs.mkdirSync(join(stage,'dist/world'),{recursive:true})
  const p=spawnSync(process.execPath,[worker,input],{cwd:stage,encoding:'utf8',timeout:120000})
  check(p.status===0,p.stderr?.split('\n').find(s=>s.startsWith('Error:'))||p.error?.message||'texture compiler failed')
  const stem='art/holograms/'+row.cid
  const config=JSON.parse(fs.readFileSync(join(stage,'dist',stem+'.json')))
  config.sourceHash=hashFile(src)
  config.code=row.code
  config.summon=row.summon
  const [l,t,r,b]=config.bounds
  const issues=[]
  if(l===0||t===0||r===w||b===h)issues.push('source boundary contact')
  if(j.crop&&(l<=j.crop[0]||t<=j.crop[1]||r>=j.crop[0]+j.crop[2]||b>=j.crop[1]+j.crop[3]))issues.push('crop boundary contact')
  if(j.fade)issues.push('source fade')
  if(j.background)issues.push('review generated segmentation')
  if(row.code===44508094&&(!j.completeSilhouette||j.fade))issues.push('lower torso and tail missing, complete authorized RGBA required')
  if(Math.max(config.width,config.height)<512)issues.push('low resolution')
  config.review=issues.length?issues.join(' / '):'visual review pending'
  json(join(stage,'dist',stem+'.json'),config)
  const paths=[stem+'.png',config.alpha,config.full,config.low,config.emissive,stem+'.json'].filter(Boolean)
  const files=[]
  for(const rel of paths){
   const p=join(stage,'dist',rel)
   if(!p.endsWith('.json')){
    const tex=await loadImage(p)
    if(rel===config.low)check(Math.max(tex.width,tex.height)<=512,'LOD too large')
    else check(tex.width===config.width&&tex.height===config.height,'texture dimension mismatch')
   }
   save(join(out,rel),fs.readFileSync(p));files.push([rel,hashFile(p)])
  }
  const rec={key,files,config,w,h,issues}
  json(memo,rec);return rec
 }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
// PNG encoders can add time/profile chunks. Verify pixels when bytes differ.
async function sameTexture(a,b){
 if(!fs.existsSync(a)||!fs.existsSync(b))return false
 if(hashFile(a)===hashFile(b))return true
 if(!a.endsWith('.png'))return false
 async function pixels(path){
  const im=await loadImage(path)
  const g=createCanvas(im.width,im.height).getContext('2d')
  g.drawImage(im,0,0)
  return [im.width,im.height,sha(g.getImageData(0,0,im.width,im.height).data)].join('-')
 }
 return await pixels(a)===await pixels(b)
}
async function sheet(out,rows,page){
 const cv=createCanvas(1200,Math.ceil(rows.length/3)*320),g=cv.getContext('2d')
 g.fillStyle='#09172d';g.fillRect(0,0,cv.width,cv.height)
 for(const [i,r] of rows.entries()){
  const im=await loadImage(join(out,r.processed))
  const x=i%3*400,y=Math.floor(i/3)*320,s=Math.min(368/im.width,201/im.height)
  for(let a=0;a<31;a++)for(let b=0;b<17;b++){
   g.fillStyle=(a+b)%2?'#2a3851':'#1c273e';g.fillRect(x+14+a*12,y+14+b*12,12,12)
  }
  g.drawImage(im,x+200-im.width*s/2,y+116-im.height*s/2,im.width*s,im.height*s)
  g.fillStyle='#fff';g.font='bold 18px sans-serif';g.fillText(r.name,x+14,y+244,376)
  g.fillStyle='#88e5fb';g.font='14px sans-serif';g.fillText('#'+r.code+'   /   CID '+r.cid+'   /   '+r.sourceWidth+' × '+r.sourceHeight,x+14,y+266)
  g.fillStyle=r.quality==='requires correction'?'#ffbb77':'#bad4e8';g.fillText(r.review,x+14,y+290,372)
 }
 save(join(out,'contact-'+page+'.png'),cv.toBuffer('image/png'))
}
export async function batch(input,out,{register=false}={}){
 input=resolve(input);out=resolve(out)
 check(![resolve(root,'dist'),input].some(p=>out===p||out.startsWith(p+sep)),'use a separate output folder')
 fs.mkdirSync(out,{recursive:true})
 const rows=inventory(), jobs=new Map(), failures=[], catalog={}, seen=new Set()
 const version=sha([hashFile(worker),sha(fs.readFileSync(fileURLToPath(import.meta.url),'utf8').split('// PNG encoders')[0]),hashFile(join(root,'dist/core/registry.mjs'))].join(''))
 let processed=0,cached=0
 for(const f of fs.readdirSync(input).filter(f=>f.endsWith('.json')).sort()){
  try{
   const j=JSON.parse(fs.readFileSync(within(input,f)))
   check(rows.some(r=>r.cid===j.cid),'unknown or ineligible CID')
   if(jobs.has(j.cid)){jobs.set(j.cid,null);throw Error('duplicate CID')}
   jobs.set(j.cid,j)
  }catch(e){failures.push({file:f,error:e.message})}
 }
 for(const row of rows){
  if(!jobs.has(row.cid))continue
  const j=jobs.get(row.cid)
  try{
   check(j,'duplicate CID')
   validateJob(j,db[row.code])
   row.source=j.source;row.provenance=j.provenance;row.rights=j.scope;row.publicDistribution=j.scope==='public-approved'
   const src=within(input,j.source),mask=j.mask?within(input,j.mask):null
   row.sourceHash=hashFile(src)
   check(!seen.has(row.sourceHash),'duplicate artwork assigned to multiple cards')
   seen.add(row.sourceHash)
   row.status='ready for processing'
   const key=sha(JSON.stringify([version,j,row.sourceHash,mask?hashFile(mask):null]))
   const rec=await processOne(row,j,src,mask,out,key)
   const cfg=rec.config,active=live[row.cid]
   const matches=active&&active.sourceHash===row.sourceHash&&active.cid===row.cid&&active.name===row.name&&
    [cfg.full,cfg.low,cfg.alpha,cfg.emissive].filter(Boolean).every(p=>[active.full,active.low,active.alpha,active.emissive].includes(p))&&
    (await Promise.all([cfg.full,cfg.low,cfg.alpha,cfg.emissive].filter(Boolean).map(p=>sameTexture(join(root,'dist',p),join(out,p))))).every(Boolean)
   const approved=Boolean(!rec.issues.length&&j.artReviewer&&j.approvedAt&&j.completeSilhouette)
   Object.assign(row,{processed:'art/holograms/'+row.cid+'.png',alpha:cfg.alpha,emissive:cfg.emissive,
    runtime:cfg.full,low:cfg.low,bounds:cfg.bounds,pivot:cfg.pivot,scale:cfg.scale,sourceWidth:rec.w,sourceHeight:rec.h,
    width:cfg.width,height:cfg.height,hologram:cfg.category,idle:cfg.idle,attack:cfg.attack,cut:cfg.cut,tier:cfg.tier,
    status:matches?'runtime integrated':'processed',integrated:Boolean(matches),approved,review:cfg.review,
    quality:approved?'visually approved':rec.issues.length?'requires correction':'unreviewed'})
   catalog[row.cid]=cfg
   if(rec.cached)cached++;else processed++
  }catch(e){
   row.status=e.message==='rights unresolved'?'rights unresolved':e.code==='ENOENT'?'source unavailable':'requires correction'
   row.errors.push(e.message);failures.push({code:row.code,error:e.message})
  }
 }
 const counts=list=>({unique:list.length,processed:list.filter(r=>r.processed).length,
  integrated:list.filter(r=>r.integrated).length,approved:list.filter(r=>r.approved).length,
  missing:list.filter(r=>!r.integrated).length,correction:list.filter(r=>r.quality==='requires correction').length})
 const summary={compiler:version,community:counts(rows),presets:counts(rows.filter(r=>r.decks.length)),
  byDeck:Object.keys(presets).map(name=>({name,...counts(rows.filter(r=>r.decks.includes(name)))})),
  priority:['A','B','C'].map(priority=>({priority,...counts(rows.filter(r=>r.priority===priority))})),
  processed,cached,failures}
 json(join(out,'manifest.json'),rows);csv(join(out,'manifest.csv'),rows,[...new Set([...Object.keys(rows[0]),'width','height'])])
 json(join(out,'summary.json'),summary);csv(join(out,'coverage.csv'),summary.byDeck)
 csv(join(out,'requests.csv'),rows.filter(r=>!r.approved),['priority','name','code','cid','decks','status','review','rights','hologram','cut'])
 const ready=rows.filter(r=>r.processed)
 for(let n=0;n<ready.length;n+=18)await sheet(out,ready.slice(n,n+18),1+n/18)
 if(register){
  const dest=join(out,'world/catalog.mjs')
  if(!failures.length&&Object.keys(catalog).length)save(dest,'export default '+JSON.stringify(catalog,null,2)+'\n')
  else fs.rmSync(dest,{force:true})
 }
 return summary
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [out,input='private-art/mattes']=process.argv.slice(2).filter(s=>s!=='--register')
 check(out,'node qa/factory23.mjs OUTPUT [INPUT] [--register]')
 const summary=await batch(input,out,{register:process.argv.includes('--register')})
 console.log(JSON.stringify(summary,null,2))
 if(summary.failures.length)process.exitCode=1
}
