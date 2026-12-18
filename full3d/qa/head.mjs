globalThis.loadArtImage=async path=>{const im=await loadImage("dist/"+path),c=createCanvas(im.width,im.height);c.getContext("2d").drawImage(im,0,0);return c}
import FS from 'node:fs'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const {createCanvas,loadImage,ImageData}=req('@napi-rs/canvas')
const gles=req('node-gles-webgl2')
globalThis.self=globalThis;globalThis.window=globalThis;globalThis.ImageData=ImageData
globalThis.cancelAnimationFrame??=clearTimeout
globalThis.document={createElement:type=>createCanvas(1,1),createElementNS:()=>createCanvas(1,1)}
globalThis.createImageBitmap=async blob=>{const image=await loadImage(Buffer.from(await blob.arrayBuffer()));const c=createCanvas(image.width,image.height);const ctx=c.getContext('2d');ctx.drawImage(image,0,0);return ctx.getImageData(0,0,c.width,c.height)}
globalThis.ProgressEvent=class{}
export function canvas(w,h){
 const gl=gles.createWebGLRenderingContext({width:w,height:h,majorVersion:3});console.log(gl.getParameter(gl.RENDERER))
 // node-gles returns numeric handles. Three r180 caches draw-buffer state
 // by framebuffer identity, which must be an object like WebGLFramebuffer.
 const create=gl.createFramebuffer.bind(gl)
 Object.defineProperty(gl,'createFramebuffer',{value:()=>({handle:create()})})
 for(const [key,idx] of [['bindFramebuffer',1],['deleteFramebuffer',0],['isFramebuffer',0]]){
  if(!gl[key])continue
  const submit=gl[key].bind(gl)
  Object.defineProperty(gl,key,{value:(...args)=>{args[idx]=args[idx]?.handle??args[idx];return submit(...args)}})
 }
 // A freed numeric texture ID can be reused immediately on a quality
 // change. Give the binding cache the same referential semantics as WebGL.
 const createTexture=gl.createTexture.bind(gl)
 Object.defineProperty(gl,'createTexture',{value:()=>({tex:createTexture()})})
 for(const [key,idx] of [['bindTexture',1],['deleteTexture',0],['isTexture',0],['framebufferTexture2D',3],['framebufferTextureLayer',2]]){
  if(!gl[key])continue
  const submit=gl[key].bind(gl)
  Object.defineProperty(gl,key,{value:(...args)=>{args[idx]=args[idx]?.tex??args[idx];return submit(...args)}})
 }
 for(const k of ['texImage2D','texSubImage2D']){
 const f=gl[k].bind(gl)
 Object.defineProperty(gl,k,{value:(...a)=>{let i=a.at(-1)
 if(i?.getContext)i=i.getContext('2d').getImageData(0,0,i.width,i.height)
 if(i?.data){if(a.length<9)a.splice(k==='texImage2D'?3:4,0,i.width,i.height,...(k==='texImage2D'?[0]:[]));let pixels=new Uint8Array(i.data.buffer)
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
