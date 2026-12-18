// Coordinates measured in the hand bind frame of the private Yukira v8
// asset (millimetres). Three phalanges, four ordered control points per ray.
// The gloved fingers share one sheet at the proximal crease, with separate
// geometry beyond 89 mm. Use a short blended web before the first joint.
import {T,V} from './parts.mjs'
const rays={
 Pinky:[[46,86,14],[50,105,14],[50,119,16],[50,135,19]],
 Ring:[[54,89,33],[64,113,35],[66,130,37],[71,147,40]],
 Middle:[[59,89,56],[72,111,57],[81,129,59],[87,143,62]],
 Index:[[54,89,78],[65,109,79],[71,123,81],[77,137,84]],
 Thumb:[[10,53,77],[14,72,88],[16,89,96],[17,107,102]]
}
const {smoothstep}=T.MathUtils
export function bindDigits(model){
 const body=model.getObjectByName('Yukira_Body')
 if(!body?.isSkinnedMesh||model.getObjectByName('Character1_LeftHandIndex1'))return
 const original=body.skeleton,bones=[...original.bones],inv=[...original.boneInverses]
 const geo=body.geometry.clone(),{position,skinIndex,skinWeight}=geo.attributes
 const pos=V()
 for(const [side,sign] of [['Left',1],['Right',-1]]){
  const name='Character1_'+side+'Hand',palm=model.getObjectByName(name)
  const base=bones.indexOf(palm),handIndex={}
  if(base===-1)return
  for(const [nameDigit,ray] of Object.entries(rays)){
   const last=V();let parent=palm
   handIndex[nameDigit]=bones.length
   for(let j=0;j<ray.length;j++){
    const [x,y,z]=ray[j],b=new T.Bone(),at=V(sign*x,-y,z).multiplyScalar(.001)
    b.name=name+nameDigit+(j+1);b.position.copy(at).sub(last)
    parent.add(b);parent=b;last.copy(at)
    bones.push(b)
    inv.push(new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z).multiply(inv[base]))
   }
  }
  const local=inv[base].clone().multiply(body.bindMatrix)
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)!==base)continue
   pos.fromBufferAttribute(position,i).applyMatrix4(local).multiplyScalar(1000)
   const x=sign*pos.x,depth=-pos.y,z=pos.z
   const thumb=x<31&&z>67
   const s=smoothstep(depth,88,120)
   const digit=thumb?'Thumb':z>67.8+1.9*s?'Index':z>45.2+2.5*s?'Middle':z>23.8+1.4*s?'Ring':'Pinky'
   const ray=rays[digit],start=handIndex[digit]
   if(depth<ray[0][1]-10)continue
   const influence=thumb?smoothstep(z,67,86)*(1-smoothstep(x,20,31)):1
   const m=smoothstep(depth,ray[0][1]-10,ray[0][1]+6)*influence
   const a=smoothstep(depth,ray[1][1]-6,ray[1][1]+6)
   const b=smoothstep(depth,ray[2][1]-5,ray[2][1]+5)
   skinIndex.setXYZW(i,base,start,start+1,start+2)
   skinWeight.setXYZW(i,1-m,m*(1-a),m*(a-b),m*b)
  }
 }
 body.geometry=geo
 // Preserve the other meshes' original skeleton and skinning.
 body.bind(new T.Skeleton(bones,inv),body.bindMatrix)
}
export function articulate(digit,angle,baseQ,rotation,sign,twist,thumb){
 // Curl about a common transverse axis as seen from the motorcycle.
 // Rotate this axis with the palm when it leaves the grip.
 const axis=V(1,0,0).applyQuaternion(rotation).applyQuaternion(baseQ)
 const bend=new T.Quaternion().setFromAxisAngle(axis,thumb?-angle:angle)
 if(twist)bend.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0).applyQuaternion(rotation).applyQuaternion(baseQ),twist*sign))
 const q=digit.parent.getWorldQuaternion(new T.Quaternion())
 digit.quaternion.premultiply(q.clone().invert().multiply(bend).multiply(q))
}
