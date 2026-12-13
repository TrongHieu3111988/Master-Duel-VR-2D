// node qa/artwork.mjs private-art/mattes/7734.json
import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import {cards} from '../dist/core/presentation.mjs'
const job=process.argv[2],j=JSON.parse(read(job)),c=cards[j.key]
if(!Object.hasOwn(cards,j.key)||c.type!=='monster'||c.name!==j.name||(c.cid??null)!==(j.cid??null)||!['owner-private','public-approved'].includes(j.scope)||!j.provenance||!['S','A','B'].includes(j.tier))throw Error('Check identity, provenance, scope and tier')
const src=read(resolve(dirname(job),j.source)),im=await loadImage(src)
const {width:w,height:h}=im,ctx=createCanvas(w,h).getContext('2d')
if(j.matte)ctx.clip(new Path2D(j.matte))
if(j.crop){ctx.beginPath();ctx.rect(...j.crop);ctx.clip()}
ctx.drawImage(im,0,0)
if(j.mask){const mask=await loadImage(resolve(dirname(job),j.mask));if(mask.width!==w||mask.height!==h)throw Error('Mismatch');ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0)}
const data=ctx.getImageData(0,0,w,h),a=data.data
let l=w,r=0,t=h,b=0,count=0
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(x+y*w)*4+3
 if(j.fade)a[i]*=Math.min(1,Math.max(0,(j.fade[1]-y)/(j.fade[1]-j.fade[0])))
 if(a[i]<3){a[i]=0;continue}
 count++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
}
if(!count||count/((r-l+1)*(b-t+1))>.95)throw Error('Empty or rectangular art. Supply a reviewed alpha mask.')
ctx.putImageData(data,0,0)
const W=r-l+17,H=b-t+17,base='art/holograms/'+(c.cid||j.key),dst='dist/'+base
mkdirSync(dirname(dst),{recursive:true})
const master=createCanvas(W,H)
master.getContext('2d').drawImage(ctx.canvas,8-l,8-t)
let cx=0,cy=0
for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(a[(x+y*w)*4+3]){cx+=x;cy+=y}
const bounds=[l,t,r+1,b+1],edge=l===0||r===w-1||t===0||b===h-1
const pivot=[.5+(cx/count-l+8-W/2)/W*.23,.5+(cy/count-t+8-H/2)/H*.23]
const config={bounds,review:edge?'verify crop at source boundary':'reviewed alpha',category:c.raceName||'monster',idle:c.attribute==='WIND'?'flying':'floating',attack:'projectile',cut:W/H>1.6?'wide':H/W>1.4?'tall':'standard',scale:c.level>=7?1.06:c.level<3?.74:.92,tier:'B',...j,source:undefined,matte:undefined,crop:undefined,mask:undefined,fade:undefined,sourceHash:createHash('sha256').update(src).digest('hex'),width:W,height:H,alpha:base+'-alpha.png',emissive:j.emission?base+'-light.png':null,full:base+'.webp',low:base+'-low.webp',pivot:j.pivot||pivot,offset:j.offset||[0,0],summon:c.extra||'standard',layers:j.layers||[],depth:j.depth||null}
for(const [suffix,scale] of [['',1],['-low',Math.min(1,512/Math.max(W,H))]]){
 const w=Math.round(W*scale),h=Math.round(H*scale),g=createCanvas(w,h).getContext('2d')
 g.imageSmoothingQuality='high';g.drawImage(master,0,0,w,h)
 const pixels=g.getImageData(0,0,w,h).data,filled=new Uint8Array(w*h)
 for(let i=0;i<w*h;i++)filled[i]=pixels[4*i+3]>0
 for(let k=0;k<7;k++){
  const old=filled.slice()
  for(let i=0;i<w*h;i++)if(!old[i]){
   const near=[i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1].find(j=>old[j])
   if(near!==undefined){pixels.set(pixels.subarray(4*near,4*near+3),4*i);filled[i]=1}
  }
 }
 function encode(ext,input,fmt='rgba'){
  execFileSync('convert',['-size',w+'x'+h,'-depth','8',fmt+':-','-define','webp:lossless=true','-define','webp:exact=true',dst+ext],{input})
 }
 encode(suffix+'.webp',pixels)
 if(!suffix){
  encode('.png',pixels)
  encode('-alpha.png',pixels.filter((_,i)=>i%4===3),'gray')
  if(j.emission)encode('-light.png',Uint8Array.from(filled,(_,i)=>pixels[4*i+3]*Math.max(0,pixels[4*i+1]-150)/105),'gray')
 }
}
write(dst+'.json',JSON.stringify(config,null,2))
const entries=readdirSync(dirname(dst)).filter(x=>x.endsWith('.json')).map(x=>JSON.parse(read(dirname(dst)+'/'+x)))
write('dist/world/catalog.mjs','export default '+JSON.stringify(Object.fromEntries(entries.map(j=>[j.cid||j.key,j])),null,2)+'\n')
console.log(config.key,W,H,config.scope)
