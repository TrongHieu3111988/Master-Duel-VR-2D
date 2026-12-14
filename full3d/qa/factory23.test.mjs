import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {createCanvas} from '@napi-rs/canvas'
import {db} from '../dist/core/registry.mjs'
import {inventory,validateJob,cacheHit,segment,batch} from './factory23.mjs'
const tmp=()=>fs.mkdtempSync(join(tmpdir(),'m23-'))
const clean=dir=>fs.rmSync(dir,{recursive:true,force:true})
const job=JSON.parse(fs.readFileSync('private-art/mattes/7734.json'))
const c=db[44508094]
test('build one Community row per card and deduplicate preset cards',()=>{
 const rows=inventory()
 assert.equal(rows.length,747);assert.equal(new Set(rows.map(m=>m.code)).size,747)
 assert.equal(rows.filter(m=>m.decks.length).length,78)
 assert.equal(rows.find(m=>m.code===44508094).priority,'A')
})
test('reject wrong identifiers, scope, unsupported tier escalation and wrong key',()=>{
 validateJob(job,c)
 for(const d of [{code:1},{key:'other'},{cid:5},{name:'X'},{scope:'unknown'},{provenance:null},{tier:'S'},{tier:'S',artReviewer:'review',approvedAt:'2026-12-14'}])
  assert.throws(()=>validateJob({...job,...d},c))
})
test('flat backdrop flood preserves enclosed matching colors and soft edges',()=>{
 const a=new Uint8ClampedArray(7*7*4)
 for(let i=0;i<49;i++)a.set([0,255,0,255],4*i)
 for(let y=1;y<6;y++)for(let x=1;x<6;x++)if(x===1||x===5||y===1||y===5)a.set([255,255,0,255],4*(y*7+x))
 a[0]=17
 assert.equal(segment(a,7,7,[0,255,0],20),24)
 assert.equal(a[3],102);assert.equal(a[7],0);assert.equal(a[24*4+3],255);assert.equal(a[8*4],255)
})
test('skip verified outputs only, detect missing textures and byte corruption',()=>{
 const root=tmp()
 try{
  const cache=join(root,'cache.json'),img=join(root,'a.png')
  fs.writeFileSync(img,'A')
  fs.writeFileSync(cache,JSON.stringify({key:'x',files:Array(5).fill(['a.png',createHash('sha256').update('A').digest('hex')])}))
  assert(cacheHit(cache,'x',root));assert(!cacheHit(cache,'y',root))
  fs.writeFileSync(img,'bad');assert(!cacheHit(cache,'x',root))
  fs.unlinkSync(img);assert(!cacheHit(cache,'x',root))
 }finally{clean(root)}
})
test('bad sources isolate failures and prevent publishing a partial registry',async()=>{
 const root=tmp(),input=join(root,'in'),out=join(root,'out')
 try{
  fs.mkdirSync(input)
  fs.writeFileSync(join(input,'unreadable.json'),'{')
  fs.writeFileSync(join(input,'7734.json'),JSON.stringify(job))
  fs.writeFileSync(join(input,'12950.json'),JSON.stringify({...JSON.parse(fs.readFileSync('private-art/mattes/12950.json')),scope:'unverified'}))
  const s=await batch(input,out,{register:true})
  assert.equal(s.failures.length,3);assert.equal(s.community.processed,0)
  assert.equal(fs.existsSync(join(out,'world/catalog.mjs')),false)
  const rows=JSON.parse(fs.readFileSync(join(out,'manifest.json')))
  assert.equal(rows.find(r=>r.cid===12950).status,'rights unresolved')
  assert.equal(rows.find(r=>r.cid===7734).status,'source unavailable')
 }finally{clean(root)}
})
test('opaque rectangles are rejected rather than becoming holograms',async()=>{
 const root=tmp(),input=join(root,'in'),out=join(root,'out')
 try{
  fs.mkdirSync(input)
  fs.writeFileSync(join(input,'7734.json'),JSON.stringify({...job,matte:null,fade:null}))
  const cv=createCanvas(160,160),g=cv.getContext('2d')
  g.fillStyle='white';g.fillRect(0,0,160,160)
  fs.writeFileSync(join(input,job.source),cv.toBuffer('image/png'))
  const s=await batch(input,out)
  assert.equal(s.failures.length,1)
  assert.match(s.failures[0].error,/rectangular/)
 }finally{clean(root)}
})
