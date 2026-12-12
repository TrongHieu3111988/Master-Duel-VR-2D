import FS from 'node:fs'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const {createCanvas,loadImage,ImageData}=req('@napi-rs/canvas')
const gles=req('node-gles-webgl2')
globalThis.self=globalThis;globalThis.window=globalThis;globalThis.ImageData=ImageData
globalThis.document={createElement:type=>createCanvas(1,1),createElementNS:()=>createCanvas(1,1)}
globalThis.createImageBitmap=async blob=>{const image=await loadImage(Buffer.from(await blob.arrayBuffer()));const c=createCanvas(image.width,image.height);const ctx=c.getContext('2d');ctx.drawImage(image,0,0);return ctx.getImageData(0,0,c.width,c.height)}
globalThis.ProgressEvent=class{}
export function canvas(w,h){
 const gl=gles.createWebGLRenderingContext({width:w,height:h,majorVersion:3});console.log(gl.getParameter(gl.RENDERER))
 for(const k of ['texImage2D','texSubImage2D']){
 const f=gl[k].bind(gl)
 Object.defineProperty(gl,k,{value:(...a)=>{let i=a.at(-1)
 if(i?.getContext)i=i.getContext('2d').getImageData(0,0,i.width,i.height)
 if(i?.data){if(a.length<9)a.splice(k==='texImage2D'?3:4,0,i.width,i.height,...(k==='texImage2D'?[0]:[]));let pixels=new Uint8Array(i.data.buffer)
 if(gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL)){const tmp=pixels.slice(),b=i.width*4;for(let j=0;j<i.height;j++)pixels.set(tmp.subarray(j*b,j*b+b),(i.height-j-1)*b)}
 a[a.length-1]=pixels}
 return f(...a)}})
 }
 return {width:w,height:h,style:{},addEventListener(){},setAttribute(){},removeEventListener(){},getContext:()=>gl,capture(){
 let px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px)
 const c=createCanvas(w,h),ctx=c.getContext('2d'),out=ctx.createImageData(w,h)
 for(let i=0;i<h;i++)out.data.set(px.subarray(i*w*4,(i+1)*w*4),(h-1-i)*w*4)
 ctx.putImageData(out,0,0);return c
 }}
}
export async function model(path){const {GLTFLoader}=await import('../dist/vendor/addons/loaders/GLTFLoader.js')
 const buf=FS.readFileSync('dist/'+path)
 return (await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'')).scene}
