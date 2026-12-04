import {createPoseSurface} from './pose-surface.mjs';
import {W,H,oval,label} from './canvas-art.mjs';

export const standingAssets=['Yukira','Agoni'].map(name=>({
 key:'standing-'+name,path:'assets/v10-standing/'+name+'-front.png'
}));

const traits={
 Yukira:{breath:5.7,sway:3.2,coat:1.75,accent:'#7afbff',width:753,height:1536},
 Agoni:{breath:7.4,sway:4.5,coat:3.2,accent:'#dd82ff',width:878,height:1792}
};
const standingWarp=`
 uniform vec2 chest;
 uniform vec2 movement;
 uniform float cloth;
 vec2 pose(vec2 p){
  float upper=(1.0-smoothstep(0.37,0.58,p.y));
  float torso=(1.0-smoothstep(.025,.23,abs(p.y-chest.y)));
  float ribs=1.0-smoothstep(.065,.37,abs(p.x-chest.x));
  float coat=smoothstep(.08,.22,abs(p.x-.5))*smoothstep(.34,.46,p.y)*(1.0-smoothstep(.53,.76,p.y));
  float x=movement.x*upper+(p.x-.5)*movement.y*torso*.47+cloth*coat;
  float y=-movement.y*torso*ribs;
  return p-vec2(x,y);
 }
`;

export function standingPose(time,name){
 const spec=traits[name],a=2*Math.PI*(((time%4)+4)%4)/4;
 return {
  move:[spec.sway*(Math.sin(a-.58)+.21*Math.sin(a*2+.32))/spec.width,
   spec.breath*Math.sin(a-.18)/spec.height],
  cloth:spec.coat*Math.sin(a-.86)/spec.width
 };
}

function matte(makeSurface,image){
 const c=makeSurface(image.width,image.height),ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0);
 const {width:w,height:h}=c, pixels=ctx.getImageData(0,0,w,h),data=pixels.data;
 const work=new Int32Array(w*h),seen=new Uint8Array(w*h);
 let head=0,tail=0;
 const seed=i=>{
  if(seen[i])return;
  seen[i]=1;
  if(Math.max(data[i*4],data[i*4+1],data[i*4+2])<=10){work[tail++]=i;data[i*4+3]=0;}
 };
 for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}
 for(let y=1;y<h-1;y++){seed(y*w);seed(y*w+w-1);}
 while(head<tail){
  const i=work[head++],x=i%w;
  if(x>0)seed(i-1);
  if(x<w-1)seed(i+1);
  if(i>=w)seed(i-w);
  if(i<w*(h-1))seed(i+w);
 }
 ctx.putImageData(pixels,0,0);
 return c;
}

export function drawStandingReview(renderer,name,t,guides) {
 const art=renderer.reg.image('standing-'+name),s=traits[name],c=renderer.c;
 c.save();
 c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
 c.clearRect(0,0,W,H);
 const g=c.createRadialGradient(W*.5,H*.48,38,W*.5,H*.49,660);
 g.addColorStop(0,'#172739');g.addColorStop(1,'#05090f');
 c.fillStyle=g;c.fillRect(0,0,W,H);
 if(!art){label(c,'Standing reference unavailable',W/2,H/2,24,'#eaf2ff','center');c.restore();return null;}
 renderer.standingPlates??=new Map();
 if(!renderer.standingPlates.has(name))renderer.standingPlates.set(name,matte(renderer.makeSurface,art));
 const plate=renderer.standingPlates.get(name);
 if(renderer.standingSurface===undefined){
  try{renderer.standingSurface=createPoseSurface(renderer.makeSurface,512,1024,standingWarp,['chest','movement','cloth']);}
  catch(error){console.warn('Standing pose surface unavailable:',error.message);renderer.standingSurface=null;}
 }
 const pose=standingPose(t,name);
 const frame=renderer.standingSurface?.render(plate,[[.5,.264],pose.move,pose.cloth]);
 const h=706,w=h*art.width/art.height,x=(W-w)/2,y=82;
 oval(c,W/2,y+h-7,w*.34,15,'#0009');
 if(frame)c.drawImage(frame,x,y,w,h);
 else{
  // Canvas fallback moves the upper body in adjacent samples, leaving both
  // feet in their original pixels. It is deliberately kept small.
  for(let row=0;row<art.height;row+=18){
   const slice=Math.min(18,art.height-row),p=row/art.height;
   const weight=Math.max(0,1-p/.57)**2;
   const next=Math.max(0,1-(p+slice/art.height)/.57)**2;
   c.drawImage(plate,0,row,art.width,slice,x+pose.move[0]*w*weight,
    y+p*h-pose.move[1]*h*weight,w,slice/art.height*h+(weight-next)*pose.move[1]*h);
  }
 }
 if(guides){
  for(const pin of [[.28,.985],[.73,.985]])oval(c,x+w*pin[0],y+h*pin[1],5,5,s.accent);
  c.fillStyle=s.accent;c.fillRect(x+w*.5-2,y+h*.264-2,4,4);
 }
 c.restore();
 return {name,time:t,backend:frame?'WebGL2':'Canvas',pose};
}
