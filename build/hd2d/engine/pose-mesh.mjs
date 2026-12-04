// Skin the pose plate with measured 2D landmarks. Geometry, UVs and influence
// weights are shared across every frame. Texture upload happens once per rig.
export function createPoseMesh(makeSurface,art,rig){
 const canvas=makeSurface(512,768);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false});
 if(!gl)return null;
 function shader(type,source){
  const id=gl.createShader(type);
  gl.shaderSource(id,source);
  gl.compileShader(id);
  if(!gl.getShaderParameter(id,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(id));
  return id;
 }
 const vertex=shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec2 position;
 layout(location=1) in vec2 coords;
 out vec2 uv;
 void main(){uv=coords;gl_Position=vec4(position.x*2.-1.,1.-position.y*2.,0.,1.);}
 `);
 const fragment=shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D art;
 uniform vec4 eyes[2];
 uniform vec2 tilt;
 uniform float blink, gaze;
 in vec2 uv;
 out vec4 rgba;
 mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  rgba=texture(art,uv);
  vec2 size=vec2(1024.,1536.);
  for(int i=0;i<2;i++){
   vec4 eye=eyes[i];
   vec2 p=rotation(-tilt[i])*(uv*size-eye.xy);
   float mask=1.-smoothstep(.65,1.,length(p/eye.zw));
   if(mask<=0.)continue;
   vec4 openEye=texture(art,uv-vec2(gaze*2.3*mask,0.)/size);
   vec2 skinSample=eye.xy+rotation(tilt[i])*vec2(p.x,eye.w+3.+p.y*.28);
   vec4 skin=texture(art,skinSample/size);
   float crease=1.-smoothstep(.75,1.8,abs(p.y+.11*abs(p.x)));
   skin.rgb=mix(skin.rgb,vec3(.14,.09,.13),crease*.85);
   rgba=mix(rgba,mix(openEye,skin,smoothstep(.24,.93,blink)),mask);
  }
 }
 `);
 const program=gl.createProgram();
 gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.deleteShader(vertex);gl.deleteShader(fragment);gl.useProgram(program);
 const texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
 const columns=32,rows=48,stride=columns+1;
 const uv=new Float32Array(stride*(rows+1)*2),weights=[],triangles=[];
 for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
  const i=y*stride+x,u=x/columns,v=y/rows;
  uv.set([u,v],i*2);
  const grounded=1-Math.min(1,Math.max(0,(v-.70)/.10));
  const local=rig.joints.map(([,jx,jy,rx,ry])=>Math.max(0,1-((u*1024-jx)/rx)**2-((v*1536-jy)/ry)**2)**2);
  const divisor=Math.max(.8,local.reduce((a,b)=>a+b,0));
  weights.push(local.flatMap((weight,j)=>weight>0?[j,weight*grounded/divisor]:[]));
  if(x<columns&&y<rows)triangles.push(i,i+1,i+stride,i+1,i+stride+1,i+stride);
 }
 gl.bindVertexArray(gl.createVertexArray());
 const positions=gl.createBuffer(),texcoords=gl.createBuffer(),indices=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,texcoords);
 gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,positions);
 gl.bufferData(gl.ARRAY_BUFFER,uv.byteLength,gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
 gl.uniform4fv(gl.getUniformLocation(program,'eyes[0]'),rig.eyes.flatMap(eye=>eye.slice(0,4)));
 gl.uniform2fv(gl.getUniformLocation(program,'tilt'),rig.eyes.map(eye=>eye[4]));
 const blink=gl.getUniformLocation(program,'blink'),gaze=gl.getUniformLocation(program,'gaze');
 const vertices=new Float32Array(uv.length),moves=new Float32Array(rig.joints.length*2);
 return {
  render(pose){
   if(gl.isContextLost())return null;
   for(const [i,[x,y]] of pose.joints.entries()){
    moves[i*2]=(x-rig.joints[i][1])/1024;
    moves[i*2+1]=(y-rig.joints[i][2])/1536;
   }
   for(const [i,bindings] of weights.entries()){
    let x=uv[2*i],y=uv[2*i+1];
    for(let n=0;n<bindings.length;n+=2){
     const j=bindings[n]*2,weight=bindings[n+1];
     x+=moves[j]*weight;y+=moves[j+1]*weight;
    }
    vertices[2*i]=x;vertices[2*i+1]=y;
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
   gl.uniform1f(blink,pose.blink);gl.uniform1f(gaze,pose.gaze);
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
   return canvas;
  }
 };
}
