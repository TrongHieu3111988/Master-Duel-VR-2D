// Timings are fractions of an *accepted* event. No audio callback touches
// the core. Studio seeks and offline review use the same instrument score.
export function score(e){
 const layers=[]
 function hit(at,len,hz,amp,shape='sine',end=hz,pan=0,attack=.03,hold=.055){
  layers.push({at,len:Math.min(len,1-at),hz,amp,shape,end,pan,attack,hold})
 }
 const swish=(at,len,from,to,gain,pan=0)=>hit(at,len,from,gain,'air',to,pan,.4,.51)
 const bell=(at,f,pan=0,gain=.10,span=.135)=>{
  hit(at,span,f,gain,'sine',f,pan,.013)
  hit(at,.68*span,f*2.014,gain*.31,'sine',f*2.008,pan,.009)
  hit(at,.31*span,f*3.19,gain*.08,'sine',f*3.11,pan,.008)
 }
 const seat=e.player==='a'?.56:-.56
 // Sleeve movement, fingertip acknowledgment, card projection and cast.
 swish(.009,.098,1550,495,.18,seat)
 hit(.048,.102,110,.14,'sine',44)
 hit(.093,.061,880,.065,'triangle',1319,seat)
 bell(.108,1318,seat,.055,.083)
 swish(.142,.137,265,4100,.27,-seat)
 hit(.211,.115,183,.21,'sine',49,-seat)
 const mats=e.materials||[],count=Math.max(1,Math.min(12,mats.length))
 const level=tuner=>Math.min(12,Math.max(1,mats.reduce((v,m)=>v+(!!m.tuner===tuner?Number(m.level)||0:0),0)))
 let key=196
 switch(e.kind){
  case 'synchro':{
   const rings=level(true),stars=level(false)
   for(let i=0;i<rings;i++){
    const at=.283+.118*i/rings
    const f=196*[1,1.5,2,3,4,5][i%6]
    hit(at,.093,f,.117,'triangle',f*2,-.68+i/rings,.05)
    swish(at,.089,680,3950,.14,-.61)
   }
   for(let i=0;i<stars;i++)bell(.328+.115*i/stars,[784,988,1175,1568,1760,1976][i%6],.8-i/stars,.071)
   // Accelerating tunnel, alternate left and right reflections, then a brief vacuum.
   hit(.404,.223,49,.205,'triangle',392,0,.60,.69)
   hit(.43,.207,147,.097,'sine',1760,0,.72,.80)
   swish(.415,.228,174,5320,.36)
   for(let i=0;i<9;i++){
    const u=1-(1-i/9)**1.74,t=.448+.176*u,p=i%2?-.81:.81
    hit(t,.035,196*(1+2*u),.067,'triangle',784*(1+u),p,.15)
    swish(t,.036,3020,410,.225,p)
   }
   hit(.628,.042,117,.25,'sine',37)
   break
  }
  case 'fusion':
   key=146.832
   for(let i=0;i<6;i++){
    const p=i%2?-1:1,at=.234+.045*i
    swish(at,.155,3600,265,.235,p*.83)
    hit(at,.138,p>0?587:110,.093,'triangle',147,p*.55,.35,.44)
   }
   hit(.399,.19,61,.19,'sine',587,0,.61,.75)
   break
  case 'ritual':
   key=220
   for(const [i,f] of [220,330,446,523,659].entries()){
    bell(.235+.051*i,f,i*.33-.66,.123,.26)
    hit(.249,.365,f*.999,.062,'triangle',f,i*.18-.36,.43,.69)
   }
   break
  case 'xyz':
   key=130.813
   for(let i=0;i<count*2;i++){
    const p=Math.sin(2*Math.PI*i/(count*2)+.76),at=.244+.282*i/(count*2)
    hit(at,.109,523,.12,'triangle',53,p,.18)
    swish(at,.103,987,90,.22,-p)
   }
   hit(.391,.197,197,.29,'sine',31,0,.31,.49)
   break
  case 'pendulum':
   key=164.814
   for(let i=0;i<7;i++){
    const p=i%2?1:-1
    bell(.239+.046*i,p>0?659:494,p*.87,.137)
    swish(.225+.046*i,.085,440,2450,.18,p*.57)
   }
   break
  case 'link':
   key=246.942
   for(let i=0;i<16;i++){
    const at=.248+.019*i
    hit(at,.027,[494,740,988,1480][i%4],.046,'square',i%4===3?1976:988,(i%4-1.5)*.52)
    if(i%4===0)hit(at,.097,249,.155,'triangle',52)
   }
   swish(.447,.135,197,7200,.24)
   break
  default:return []
 }
 const reveal=e.kind==='synchro'?.69:.618
 swish(reveal-.041,.052,849,5650,.22)
 hit(reveal,.21,147,.31,'sine',44)
 hit(reveal,.091,48,.165,'triangle',32)
 hit(reveal,.104,7900,.30,'air',410,0,.007,.021)
 for(const [i,ratio] of [1,1.5,2,2.5,3,4].entries()){
  hit(reveal+.005*i,.256,key*ratio,.095,'sine',key*ratio*1.001,i*.28-.70,.052,.24)
 }
 bell(reveal+.012,key*4,-.26,.085,.222)
 bell(reveal+.058,key*6,.44,.052,.184)
 swish(.831,.142,3810,197,.225,seat)
 bell(.858,key*3,seat,.084,.136)
 hit(.9,.092,125,.14,'sine',47)
 return layers
}
