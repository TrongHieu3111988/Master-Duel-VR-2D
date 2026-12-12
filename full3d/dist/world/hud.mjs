import {cards,phases} from '../core/local-duel.mjs'
import {names,colors,artIndex,type,stat,stats,describe} from '../core/display.mjs'
const cyan='#56edff',white='#f4fdff',dim='#a1c8dc',amber='#ffd47d',dark='#051025ed'
export function art(g,img,k,x,y,w,h){
 const i=artIndex[k]??0
 if(img?.width)g.drawImage(img,img.width/4*(i%4)+2,img.height/4*Math.floor(i/4)+2,img.width/4-4,img.height/4-4,x,y,w,h)
}
export function hud(g,images,state){
 const {view:v,angle,mode,speed,history=[],fx,info,showLog,lead='y',counter,laps=0,remaining,tip}=state
 const W=g.canvas.width,H=g.canvas.height
 g.save();g.scale(W/1440,H/810)
 const font=(n,strong=false)=>'bold '+n+'px '+(strong?'Orbitron':'Rajdhani')+', sans-serif'
 function label(s,x,y,n=22,col=white,align='left',max=500,strong=false){
  g.font=font(n,strong);g.textAlign=align;g.fillStyle=col;g.fillText(String(s),x,y,max)
 }
 function line(coords,col=cyan,lw=2,fill=null){
  g.beginPath();for(let i=0;i<coords.length;i+=2)i===0?g.moveTo(...coords.slice(i,i+2)):g.lineTo(...coords.slice(i,i+2))
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}g.strokeStyle=col;g.lineWidth=lw;g.stroke()
 }
 const panel=(x,y,w,h,col=cyan,bg=dark)=>line([x+11,y,x+w,y,x+w,y+h-12,x+w-11,y+h,x,y+h,x,y+12],col,1.6,bg)
 function copy(s,x,y,w,n=20,col=white,max=7){
  let buf='',used=0;g.font=font(n)
  for(let word of s.split(' ')){
   if(g.measureText(buf+' '+word).width>w&&buf){label(buf,x,y,n,col);buf='';y+=n+2;if(++used>=max)return}
   buf+=(buf?' ':'')+word
  }
  if(buf)label(buf,x,y,n,col)
 }
 const shade=g.createLinearGradient(0,0,0,810);shade.addColorStop(0,'#0105259c');shade.addColorStop(.21,'#08142700');shade.addColorStop(.6,'#08142700');shade.addColorStop(1,'#030a22dc');g.fillStyle=shade;g.fillRect(0,0,1440,810)
 function speedo(){
  for(let i=0;i<56;i++){
   const a=3.25+i*.044,hi=i<speed*.202,r=137
   line([159+r*Math.cos(a),804+r*Math.sin(a),159+(r+16)*Math.cos(a),804+(r+16)*Math.sin(a)],hi?(i<36?cyan:'#ff5790'):'#304665',3.6)
  }
  label(Math.round(speed),149,760,55,white,'center',163,true);label('KM/H',154,785,20,cyan,'center')
 }
 if(mode==='race'){
  label(counter>0?'STARTING GRID':'DUEL HIGHWAY',720,78,33,white,'center',700,true)
  label('CHECKPOINT  '+laps+' / 3    •    '+Math.ceil(remaining)+' M',720,116,22,cyan,'center')
  if(counter>0)label(Math.ceil(counter),720,384,163,cyan,'center',400,true)
  speedo();g.restore();return
 }
 if(!v){g.restore();return}
 const event=fx?.event,cut=event?.type==='summon',p=event?.player||v.turnPlayer,d=cards[event?.key],accent=colors[p]
 for(const id of ['y','a']){
  const a=id==='a',q=v.players[id],c=colors[id]
  g.save()
  if(a){g.translate(1440,0);g.scale(-1,1)}
  g.shadowColor=c;g.shadowBlur=9
  line([28,16,387,16,348,94,7,94],c,2,dark);g.shadowBlur=0
  g.save();g.clip()
  const im=images[id];if(im?.width)g.drawImage(im,im.width*.255,im.height*.014,im.width*.49,im.height*.18,16,13,119,88)
  g.restore()
  line([128,94,126+220*q.lp/8000,94],c,6)
  g.restore()
  const x=a?1304:136,al=a?'right':'left'
  label(names[id].toUpperCase(),x,42,23,c,al,211);label('LP   '+q.lp,x,79,33,white,al,211,true)
 }
 line([514,14,926,14,895,91,546,91],colors[v.turnPlayer],2,dark)
 label('TURN '+String(v.turn).padStart(2,'0')+'    /    '+names[v.turnPlayer].split(' ')[0].toUpperCase()+(v.chain.length?'    •   CL '+v.chain.length:''),720,40,21,colors[v.turnPlayer],'center')
 label(phases[v.phase].toUpperCase(),720,74,25,white,'center',325,true)
 if(!cut){
  if(showLog){
   panel(1181,133,243,439,'#47c3e9')
   label('DUEL HISTORY',1200,169,22,cyan)
   history.slice(-6).reverse().forEach((e,i)=>{
    let y=193+62*i
    line([1196,y-8,1409,y-8],'#336281',1)
    copy(describe(e),1200,y+15,203,18,colors[e.player]||dim,2)
   })
  }
  if(info&&cards[info.key]){
   const def=cards[info.key]
   panel(16,133,243,443,'#47c3e9')
   label('CARD INFORMATION',33,164,21,cyan);art(g,images.atlas,info.key,38,180,198,158)
   label(def.name,31,370,23,white,'left',210)
   label(type(def).toUpperCase()+'  '+stat(def),31,398,18,cyan,'left',216)
   label(stats(def),31,422,18,amber)
   copy(def.text||'Normal Monster',31,449,213,18,dim,6)
  }
  line([0,642,225,613,432,630,1008,630,1215,613,1440,642,1440,812,0,812],cyan,3,'#021126e8')
  line([0,652,225,624,474,643,966,643,1215,624,1440,652],'#328eb5',2)
  line([538,630,565,594,875,594,902,630],cyan,2,dark)
  label('AUTO PILOT    /    CAM '+angle,720,620,20,cyan,'center',285,true)
  speedo()
  const me=v.players[v.player]
  for(const [i,[s,n]] of [['DECK',me.deck],['EXTRA',me.extraCount],['GY',me.graveyard.length],['BANISH',me.banished.length]].entries()){
   let x=[292,370,1070,1153][i]
   label(s,x,706,18,dim,'center');label(n,x,745,28,white,'center',63,true)
  }
  if(state.paintHand){
   const size=Math.min(106,600/Math.max(v.hand.length,1))
   v.hand.forEach((c,i)=>{
    const x=720+(i-v.hand.length/2)*size,y=651
    const def=cards[c.key]
    panel(x,y,size-5,141,def.type==='monster'?amber:cyan)
    art(g,images.atlas,c.key,x+4,y+18,size-13,88);label(def.name,x+5,y+14,14,white,'left',size-16)
    label(stat(def)||def.type,x+4,y+129,16,white,'left',size-15)
   })
  }
  if(tip){panel(444,536,552,46,'#5c99c3');label(tip,720,566,22,white,'center',524)}
 }
 if(event){
  const t=fx.progress,alpha=Math.min(1,(1-t)*7,t*10)
  g.globalAlpha=Math.max(0,alpha)
  if(cut){
   const im=images[p],text=event.kind.toUpperCase()+' SUMMON'
   if(im?.width&&fx.major){
    g.save();g.translate(-148+Math.min(1,t*6)*120,0)
    const grad=g.createLinearGradient(0,0,562,0);grad.addColorStop(0,'#090d34ed');grad.addColorStop(1,'#00102100')
    g.fillStyle=grad;g.fillRect(0,130,563,525)
    for(let j=0;j<22;j++){const y=144+j*23;line([0,y,Math.sin(j*76)*90+293,y-54],accent+'6e',1.5)}
    g.shadowColor=accent;g.shadowBlur=26;g.drawImage(im,0,0,im.width,im.height*.42,-33,108,512,466)
    g.restore()
   }
   panel(24,574,540,166,accent)
   label(names[p].toUpperCase(),48,611,22,accent)
   label(text,48,655,32,white,'left',485,true)
   const sub=event.scales?.length?'SCALES '+event.scales.join('  |  ')+'    '+event.group.map(k=>cards[k].name).join(' + '):event.materials?.map(c=>cards[c.key].name+'  '+stat(cards[c.key])).join('  +  ')
   copy(sub||'Go, '+d.name+'!',48,691,482,20,dim,2)
   panel(920,639,493,129,accent)
   label(d.name.toUpperCase(),944,683,28,white,'left',437,true);label(stat(d)+'      '+stats(d),944,733,26,amber,'left',444)
  }else{
   const destination=state.before?.players[p==='y'?'a':'y'].field.find(c=>c.id===event.target)
   const text=event.type==='attack-impact'?d.name+' → '+(event.target?(cards[destination?.key]?.name||'Set monster'):'Direct attack'):event.type==='turn'?names[p].split(' ')[0]+' • TURN '+event.turn:describe(event)
   const y=event.type==='attack-impact'?480:387
   panel(392,y,656,71,accent);label(text.toUpperCase(),720,y+45,27,event.type==='damage'?'#ff7194':white,'center',619,true)
  }
 }
 if(!fx&&v.result){
  const r=v.result,c=colors[r.winner]||white
  panel(401,301,638,168,c)
  label(r.winner?names[r.winner].toUpperCase()+' WINS':'DRAW',720,376,37,c,'center',592,true)
  label(r.reason.replaceAll('-',' ').toUpperCase()+'    /    TURN '+v.turn,720,429,25,white,'center')
 }
 g.restore()
}
// Matte the dark surround when importing the portrait into the in-game overlay.
export function portrait(im){
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height
 const ctx=c.getContext('2d');ctx.drawImage(im,0,0);let px=ctx.getImageData(0,0,c.width,c.height)
 for(let j=0;j<px.data.length;j+=4)if(Math.max(...px.data.subarray(j,j+3))<=6)px.data[j+3]=0
 ctx.putImageData(px,0,0);return c
}
