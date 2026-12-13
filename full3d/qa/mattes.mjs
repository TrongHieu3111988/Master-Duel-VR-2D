import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {db} from '../dist/core/registry.mjs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const dir='private-art/mattes/',jobs=[],ids=new Set(),seen=new Set()
for(const file of readdirSync(dir).filter(p=>p.endsWith('.json'))){
 const j=JSON.parse(readFileSync(dir+file)),c=Object.values(db).find(c=>c.cid===j.cid)
 if(!c||!c.supported||c.name!==j.name||c.kind!=='Monster'||ids.has(c.cid)||!['owner-private','public-approved'].includes(j.scope)||!j.provenance)throw Error('Review identity / scope '+file)
 const hash=createHash('sha256').update(readFileSync(dir+j.source)).digest('hex')
 if(seen.has(hash))throw Error('Duplicate source '+j.name)
 ids.add(c.cid);seen.add(hash);jobs.push([file,c])
}
const canvas=createCanvas(960,Math.ceil(jobs.length/3)*288),g=canvas.getContext('2d')
g.fillStyle='#07142b';g.fillRect(0,0,canvas.width,canvas.height)
for(const [i,[file,c]] of jobs.entries()){
 execFileSync(process.execPath,['qa/artwork.mjs',dir+file],{stdio:'inherit'})
 const base='dist/art/holograms/'+c.cid
 const cfg=JSON.parse(readFileSync(base+'.json')),im=await loadImage(base+'.png')
 if(!existsSync(base+'-low.webp')||cfg.width!==im.width||cfg.height!==im.height)throw Error('Texture mismatch')
 const x=i%3*320,y=Math.floor(i/3)*288,r=Math.min(296/im.width,206/im.height)
 for(let j=0;j<18;j++)for(let k=0;k<24;k++){
  g.fillStyle=(j+k)%2?'#202f45':'#192737';g.fillRect(x+16+k*12,y+8+j*12,12,12)
 }
 g.drawImage(im,x+160-im.width*r/2,y+116-im.height*r/2,im.width*r,im.height*r)
 g.fillStyle='#ffffff';g.font='bold 16px sans-serif';g.fillText(c.name,x+16,y+246,289)
 g.fillStyle='#6ce7fc';g.font='13px sans-serif';g.fillText('#'+c.code+' · '+cfg.tier+' · '+cfg.review,x+16,y+266,291)
}
writeFileSync(process.argv[2]||'contact.png',canvas.toBuffer('image/png'))
