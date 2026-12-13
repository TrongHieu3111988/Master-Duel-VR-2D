export function faces(images,seat,sheet){
 const key=seat==='a'?'A':'Y',size=sheet.width/3
 const frames=[0,1,2].map(i=>{
  const c=document.createElement('canvas');c.width=c.height=size
  const ctx=c.getContext('2d')
  if(seat==='a'){ctx.translate(size,0);ctx.scale(-1,1)}
  ctx.drawImage(sheet,i*size,0,size,size,0,0,size,size)
  return c
 })
 images['faces'+key]=frames;images['cut'+key]=frames[2]
}
