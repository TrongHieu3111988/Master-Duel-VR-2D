// Units in metres. Disc + spider rotate with the rim. Carrier, hose and
// axle cap stay on the fork. Material instances are batched with the bike.
import {T,tau,mesh,rod,panel} from './parts.mjs'

function boss(parent,m,sign,x,y,z,r,length,n=8){
 return rod(parent,m,[sign*x,y,z],[sign*(x+length),y,z],r,r*.91,n)
}
function rim(parent,m,sign,x,y,z,r,inner,n=36){
 const disc=mesh(parent,new T.RingGeometry(inner,r,n),m,sign*x,y,z)
 disc.rotation.y=sign*Math.PI/2
}
export function brakes(wheel,frame,front,white,{steel,black,light,stripe,tire,armor}){
 const outer=front?.153:.139,inner=outer-.033,x=front?.098:.132,cz=front?.756:-.756
 for(const s of [-1,1]){
  const at=(r,a,delta=0)=>[s*(x+delta),Math.cos(a)*r,Math.sin(a)*r]
  rim(wheel,steel,s,x,0,0,outer,inner,48)
  rim(wheel,black,s,x+.0009,0,0,outer-.002,outer-.004,48)
  rim(wheel,black,s,x+.0015,0,0,inner+.003,inner-.018)
  for(let j=0;j<12;j++){
   const a=tau*j/12
   // Cast spider and through-slot relief
   panel(wheel,black,at(.046,a,.001),at(inner,a+.1,.001),at(inner,a+.38,.001),at(.046,a+.33,.001))
   panel(wheel,steel,at(.048,a+.24,.002),at(inner-.012,a+.32,.002),at(inner-.012,a+.36,.002),at(.048,a+.31,.002))
   for(let k=0;k<2;k++){
    const b=a+k*.25
    panel(wheel,tire,at(inner+.006,b,.0015),at(outer-.008,b+.062,.0015),at(outer-.008,b+.095,.0015),at(inner+.006,b+.043,.0015))
   }
   if(j%2===0){
    const [,y,z]=at(inner-.006,a+.24)
    boss(wheel,steel,s,x+.002,y,z,.007,.004,6)
    boss(wheel,tire,s,x+.006,y,z,.0034,.001,6)
   }
  }
  if(!front)continue
  // Twin opposed piston blocks with a relieved bridge and hydraulic line.
  const face=(m,...v)=>panel(frame,m,...v.map(([x,y,z])=>[s*x,y,z]))
  const outline=[[.296,.643],[.316,.579],[.384,.573],[.435,.613],[.426,.654],[.358,.659]]
  const cover=outline.map(([y,z])=>[.165,y,z])
  face(stripe,...cover)
  for(let j=0;j<outline.length;j++){
   const a=cover[j],b=cover[(j+1)%cover.length]
   face(j===1?steel:black,a,b,[.108,b[1],b[2]],[.108,a[1],a[2]])
  }
  for(const [y,z] of [[.333,.612],[.39,.618]]){
   boss(frame,black,s,.165,y,z,.022,.004,12)
   boss(frame,steel,s,.169,y,z,.015,.005,8)
   boss(frame,tire,s,.174,y,z,.008,.002,6)
  }
  for(let i=0;i<3;i++){
   const z=.64+.006*i
   face(i===1?light:armor,[.167,.326,z],[.167,.406,z+.005],[.167,.404,z+.008],[.167,.324,z+.003])
  }
  const path=[[.147,.411,.617],[.152,.48,.593],[.163,.53,.608],[.144,.585,.652],[.142,.739,.58]]
  for(let i=1;i<path.length;i++){
   const pair=[path[i-1],path[i]].map(([x,y,z])=>[s*x,y,z])
   rod(frame,i===1?steel:tire,...pair,i===1?.008:.004)
  }
  for(const [y,z] of [[.477,.711],[.528,.688],[.597,.658]]){
   rod(frame,black,[s*.11,y,z],[s*.11,y+.012,z-.0056],.048)
   rod(frame,steel,[s*.11,y+.012,z-.0056],[s*.11,y+.016,z-.0076],.049)
  }
  boss(frame,steel,s,.135,.348,cz,.043,.027,12)
  boss(frame,black,s,.162,.348,cz,.033,.014,8)
  boss(frame,steel,s,.176,.348,cz,.022,.007,6)
  boss(frame,tire,s,.183,.348,cz,.012,.002,6)
  rim(frame,light,s,.177,.348,cz,.029,.025,18)
 }
}

export function duct(parent,sign,white,{black,tire,steel,armor,light,stripe}){
 const point=([x,y,z])=>[sign*x,y,z]
 const face=(m,...v)=>panel(parent,m,...v.map(point))
 const tube=(m,a,b,r)=>rod(parent,m,point(a),point(b),r,r,6)
 // Wrap a recessed, stepped intake around the lower side fairing.
 const A=[.301,.681,.335],B=[.32,.614,.094],C=[.32,.386,.06],D=[.297,.324,.29]
 face(black,A,B,C,D)
 face(tire,[.317,.638,.301],[.325,.604,.105],[.327,.404,.092],[.312,.381,.277])
 face(armor,A,[.314,.647,.302],[.318,.377,.282],D)
 face(stripe,D,[.318,.377,.282],C,[.266,.276,.212])
 face(steel,B,[.33,.602,.111],[.333,.401,.094],C)
 for(let j=0;j<4;j++){
  const y=.402+.057*j,z=.268+.007*j
  face(black,[.324,y,z],[.344,y+.044,.181],[.339,y+.037,.094],[.328,y+.01,.116])
  face(steel,[.324,y,z],[.344,y+.044,.181],[.34,y+.035,.166],[.325,y-.006,z])
  if(j===1||!white)tube(light,[.34,y+.027,.169],[.338,y+.022,.108],.0023)
 }
 for(const a of [A,B,C,D])boss(parent,steel,sign,a[0],a[1],a[2],.007,.005,6)
 const p=[.189,.428,-.365],q=[.194,.648,-.852]
 for(const t of [.18,.24,.74,.81]){
  const at=f=>p.map((v,k)=>v+(q[k]-v)*f)
  tube(t===.74?stripe:steel,at(t),at(t+.03),.070-.023*t)
 }
 tube(black,[.19,.413,-.361],[.19,.613,-.797],.055)
 tube(steel,[.19,.618,-.795],[.194,.651,-.857],.066)
 tube(tire,[.194,.651,-.857],[.194,.663,-.881],.053)
 tube(light,[.194,.663,-.881],[.194,.664,-.883],.046)
 tube(black,[.194,.664,-.883],[.194,.665,-.885],.035)
}
