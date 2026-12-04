// Small sprite compositor for localized animation. Canvas is still the
// presentation surface and WebGL2 performs the actual texel deformation.
const metrics={draws:0,uploads:0,uploadedBytes:0,residentBytes:0};
export const poseSurfaceMetrics=()=>({...metrics});

export function createPoseSurface(makeSurface, width, height, effect, uniforms, capacity=1) {
 const canvas=makeSurface(width,height);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false});
 if(!gl)return null;
 const compile=(type,source)=>{
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  return shader;
 };
 const program=gl.createProgram();
 const vertex=compile(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(p.x,1.0-p.y);
  gl_Position=vec4(2.0*p-1.0,0.0,1.0);
 }`);
 const fragment=compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;
 out vec4 rgba;
 uniform sampler2D sprite;
 ${effect}
 void main(){
  vec2 p=pose(uv);
  rgba=any(lessThan(p,vec2(0)))||any(greaterThan(p,vec2(1)))?vec4(0):texture(sprite,p);
 }
 `);
 gl.attachShader(program,vertex);
 gl.attachShader(program,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.deleteShader(vertex);
 gl.deleteShader(fragment);
 gl.useProgram(program);
 gl.bindVertexArray(gl.createVertexArray());
 const locations=uniforms.map(name=>gl.getUniformLocation(program,name));
 const textures=new Map();
 canvas.addEventListener?.('webglcontextlost',()=>{
  for(const entry of textures.values())metrics.residentBytes-=entry.bytes;
  textures.clear();
 });
 return {
  render(sprite, args){
   if(gl.isContextLost())return null;
   let entry=textures.get(sprite);
   if(!entry){
    const texture=gl.createTexture(),bytes=sprite.width*sprite.height*4;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sprite);
    entry={texture,bytes};
    metrics.uploads++;metrics.uploadedBytes+=bytes;metrics.residentBytes+=bytes;
   }else{
    textures.delete(sprite);
    gl.bindTexture(gl.TEXTURE_2D,entry.texture);
   }
   textures.set(sprite,entry);
   if(textures.size>capacity){
    const [key,evicted]=textures.entries().next().value;
    textures.delete(key);gl.deleteTexture(evicted.texture);metrics.residentBytes-=evicted.bytes;
   }
   args.forEach((v,index)=>{
    if(Array.isArray(v))gl.uniform2f(locations[index],...v);
    else gl.uniform1f(locations[index],v);
   });
   gl.drawArrays(gl.TRIANGLES,0,3);
   metrics.draws++;
   return canvas;
  }
 };
}
