import {command,impact} from './command.mjs'
import {imageFor,badge} from './artwork.mjs'
import {ramp} from './cinema.mjs'
import {cards,phases} from '../core/presentation.mjs'
import {names,colors,artIndex,type,stat,stats,describe} from '../core/display.mjs'
const cyan='#56edff',white='#f4fdff',dim='#a1c8dc',amber='#ffd47d',dark='#051025ed'
export function art(g,img,k,x,y,w,h){
 if(cards[k]?.type==='monster'){
  const image=imageFor(k)||badge(k,'y').image,scale=Math.min(w/image.width,h/image.height)
  g.drawImage(image,x+(w-image.width*scale)/2,y+(h-image.height*scale)/2,image.width*scale,image.height*scale)
  return
 }
 if(k.startsWith('ocg')){g.save();g.fillStyle='#65fff4';g.textAlign='center';g.font='bold 13px sans-serif';g.fillText(cards[k]?.type?.toUpperCase()||'MR5',x+w/2,y+h/2,w);g.restore();return}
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
   if(g.measureText(buf+' '+word).width>w&&buf){
    label(used===max-1?buf+'…':buf,x,y,n,col,'left',w)
    buf='';y+=n+2;if(++used>=max)return
   }
   buf+=(buf?' ':'')+word
  }
  if(buf)label(buf,x,y,n,col,'left',w)
 }
 const shade=g.createLinearGradient(0,0,0,810);shade.addColorStop(0,'#0105259c');shade.addColorStop(.21,'#08142700');shade.addColorStop(.6,'#08142700');shade.addColorStop(1,'#030a22dc');g.fillStyle=shade;g.fillRect(0,0,1440,810)

 function gradient(x,y,x2,y2,...stops){
  const c=g.createLinearGradient(x,y,x2,y2)
  stops.forEach((color,i)=>c.addColorStop(i/(stops.length-1),color));return c
 }
 function speedo(){
  const arc=(r,a,b,col,lw)=>{
   g.beginPath();g.arc(132,781,r,a,b);g.lineWidth=lw;g.strokeStyle=col;g.stroke()
  }
  g.save()
  const sweep=gradient(6,744,210,658,'#ef6dff','#66eaff','#1c717e')
  arc(140,3.17,5.37,'#04122ddb',33)
  arc(144,3.17,5.37,sweep,3)
  arc(107,3.2,5.45,'#134973',2)
  g.shadowColor=cyan;g.shadowBlur=6
  for(let i=0;i<46;i++){
   const a=3.21+i*.045,hi=i<speed*.168,r=120
   line([132+r*Math.cos(a),781+r*Math.sin(a),132+(r+(i%5===0?20:14))*Math.cos(a),781+(r+(i%5===0?20:14))*Math.sin(a)],hi?(i<9?'#f55bd8':cyan):'#264561',4.2)
  }
  g.shadowBlur=0
  label(Math.round(speed),134,752,48,white,'center',142,true)
  label('KM/H',145,779,19,cyan,'center')
  g.restore()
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
  const face=images[id==='y'?'facesY':'facesA']?.[0],im=images[id]
  if(face?.width)g.drawImage(face,0,0,face.width,face.height*.74,2,0,141,106)
  else if(im?.width)g.drawImage(im,im.width*.255,im.height*.014,im.width*.49,im.height*.18,16,13,119,88)
  g.restore()
  line([122,94,156,16,374,16],c+'aa',1.3)
  line([147,51,365,51],gradient(147,0,365,0,c+'15',c,c+'44'),1.2)
  line([128,94,126+220*Math.min(1,q.lp/8000),94],c,5)
  for(let j=0;j<3;j++)line([359+10*j,85,371+10*j,62],c,4)
  g.restore()
  const x=a?1304:136,al=a?'right':'left'
  label(names[id].toUpperCase(),x,42,23,c,al,211);label('LP   '+q.lp,x,79,33,white,al,211,true)
 }
 line([514,14,926,14,895,91,546,91],colors[v.turnPlayer],1.7,gradient(0,14,0,91,'#041529fa','#062239f7','#021126ec'))
 line([530,49,909,49],colors[v.turnPlayer]+'90',1.3)
 for(let x of [560,869])for(let i of [0,8])line([x+i,60,x+i+7,69,x+i,78],colors[v.turnPlayer],3.5)
 label('TURN '+String(v.turn).padStart(2,'0')+'    /    '+names[v.turnPlayer].split(' ')[0].toUpperCase()+(v.chain.length?'    •   CL '+v.chain.length:''),720,40,21,colors[v.turnPlayer],'center')
 label(phases[v.phase].toUpperCase(),720,74,25,white,'center',325,true)
 if(!cut&&!event){
  if(showLog){
   panel(1181,157,243,425,'#47c3e9')
   line([1193,193,1418,193,1418,165,1193,165],'#227099',1,'#14426187')
   label('DUEL HISTORY',1200,186,21,white)
   label('T'+v.turn,1405,186,18,cyan,'right')
   history.slice(-6).reverse().forEach((e,i)=>{
    let y=207+61*i
    const c=colors[e.player]||dim,im=images[e.player],played=cards[e.key]
    if(i===0)panel(1190,y-7,225,55,c+'9c',c+'1c')
    else line([1196,y-10,1409,y-10],'#336281',1)
    if(played)art(g,images.atlas,e.key,1197,y,38,39)
    else if(im?.width)g.drawImage(im,im.width*.285,im.height*.018,im.width*.431,im.height*.19,1198,y,37,39)
    const txt=describe(e).replace('chain-complete','Chain resolved').split(' · '),owner=names[e.player]?.split(' ')[0]
    if(owner&&txt[0]===owner)txt.shift()
    label((owner?owner+'  ':'')+txt.shift(),1242,y+15,18,e.type==='resolve'?amber:c,'left',164)
    label(txt.join(' · '),1242,y+37,17,white,'left',164)
   })
  }
  if(info&&cards[info.key]&&!event){
   const def=cards[info.key]
   panel(16,157,243,425,'#47c3e9')
   line([25,193,250,193,250,165,25,165],'#227099',1,'#14426187')
   label('CARD INFORMATION',32,186,21,white)
   line([34,202,240,202,240,343,34,343,34,202],def.type==='monster'?amber:cyan,2)
   art(g,images.atlas,info.key,38,206,198,133)
   label(def.name,31,370,23,white,'left',210)
   label(type(def).toUpperCase()+'  '+stat(def),31,398,18,cyan,'left',216)
   label(stats(def),31,422,18,amber)
   const long=(def.text?.length||0)>138
   copy(def.text||'Description unavailable',31,448,214,long?16.5:18,dim,long?6:7)
   if(long)label('Inspect in Deck Builder',32,571,16,cyan)
  }
  g.save()
  g.shadowColor='#00eaff';g.shadowBlur=8
  line([0,649,136,622,369,622,416,632,1024,632,1071,622,1304,622,1440,649,1440,812,0,812],cyan,2.8,gradient(0,620,0,810,'#0a3350ec','#05132af7','#010b1ce8'))
  line([0,659,138,630,361,630,409,643,1031,643,1079,630,1302,630,1440,659],'#2a83a4',1.6)
  for(let s of [1,-1]){
   g.save()
   if(s<0){g.translate(1440,0);g.scale(-1,1)}
   line([1,807,218,785,349,788,401,805,490,805],'#3da9bf',2)
   line([364,622,416,659,405,790,391,804],cyan,1.5)
   line([215,679,241,645,364,645,396,663],'#188399',1.6)
   for(let j=0;j<4;j++)line([312+10*j,636,319+10*j,646],cyan,3)
   g.restore()
  }
  line([519,633,559,594,881,594,921,633],cyan,2,dark)
  line([547,625,568,601,872,601,893,625,547,625],'#2c92a2',1.4,'#133952cf')
  label('AUTO PILOT    /    CAM '+angle,720,621,19,cyan,'center',289,true)
  g.restore()
  speedo()
  const me=v.players[v.player]
  for(const [i,[s,n]] of [['DECK',me.deck],['EXTRA',me.extraCount],['GY',me.graveyard.length],['BANISH',me.banished.length]].entries()){
   let x=[260,343,1097,1180][i]
   line([x-38,680,x-38,769,x-29,778,x+31,778,x+38,769,x+38,680],'#2b607e',1,'#06253aaf')
   const c=[cyan,cyan,'#a3b7ff','#f37dff'][i]
   line([x-10,663,x,657,x+10,663,x,670,x-10,663],c,1.6)
   if(i<=1)line([x-10,668,x,675,x+10,668],c,1.6)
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
   const text=event.kind.toUpperCase()+' SUMMON'
   const faceSeq=images[p==='y'?'facesY':'facesA']
   const syllable=t<.16?0:t<.27?1:t<.39?2:t<.48?1:t<.77?2:t<.84?1:0
   const bust=faceSeq?.[syllable]||images[p==='y'?'cutY':'cutA'],im=bust||images[p]
   if(images.command?.width&&fx.major)command(g,images,fx)
   else if(im?.width&&fx.major){
    const intro=ramp(.059,.192,t),exit=ramp(.48,.68,t)
    g.save();g.globalAlpha*=intro*(1-exit)
    g.translate(-147+intro*147-exit*142,0)
    const punch=Math.exp(-((t-.245)**2)/.004)
    g.translate(176,272);g.rotate(-.026*punch)
    g.scale(1+.072*punch,1+.072*punch);g.translate(-176,-272)
    const grad=gradient(0,0,548,0,'#070d3add','#0713406c','#00102100')
    g.fillStyle=grad;g.fillRect(0,99,548,475)
    for(let j=0;j<18;j++){
     const y=151+j*25,r=195+Math.cos(j*3.12)*96
     line([0,y,r+160*t,y-78],accent+'68',j%4?1:3)
    }
    g.shadowColor=accent;g.shadowBlur=18
    if(bust){
     const zoom=.97+.081*intro+.083*punch,drift=Math.sin(Math.PI*t)*14
     g.save()
     for(let j=0;j<12;j++){
      const phase=(j*.381+t*1.62)%1
      line([phase*510-110,445-220*phase+j*10,phase*510-48,412-220*phase+j*10],j%3?accent+'8c':white,j%3?1:2)
     }
     g.restore()
     g.drawImage(im,-55-drift,88-drift*.82,474*zoom,474*zoom)
    }
    else g.drawImage(im,0,0,im.width,im.height*.31,-86,93,569,491)
    g.restore()
   }
   if(fx.major)impact(g,fx)
   const sub=event.scales?.length?'SCALES '+event.scales.join('  |  ')+'    '+(event.group||[event.key]).map(k=>cards[k].name).join(' + '):event.materials?.map(c=>{
    const piece=cards[c.key]
    return (c.zone?c.zone+'  ':'')+((c.tuner??piece?.tuner)?'Tuner  ':'')+(piece?.name||'Material')+'  '+((c.level??piece?.level)?'LV '+(c.level??piece.level):piece?stat(piece):'')
   }).join('  +  ')
   if(fx.major){
    const plate=gradient(0,526,0,700,'#041730e9','#071535e1','#0b254cba')
    g.save()
    g.shadowColor=accent;g.shadowBlur=9
    g.scale(.805,1)
    line([0,696,61,543,552,543,497,696],accent,1.6,plate)
    line([12,700,497,700,538,593],accent+'91',2.7)
    line([25,552,49,512,308,512,282,552],accent,2,dark)
    label(names[p].toUpperCase(),66,540,22,white,'left',212)
    if(t>.18&&t<.56){
     const cue=({synchro:'Synchronize',fusion:'Converge',ritual:'Answer the call',xyz:'Overlay',link:'Connect',pendulum:'Open the gate'})[event.kind]
     if(cue){g.save();g.globalAlpha*=ramp(.18,.25,t)*(1-ramp(.48,.56,t));label(cue+'  /  '+d.name,40,497,23,white,'left',436);g.restore()}
    }
    g.shadowBlur=0
    if(event.materials?.length===2&&sub){
     const [first,second]=sub.split('  +  ')
     label(first,70,583,21,white,'left',425)
     label('+  '+second,62,608,21,white,'left',419)
    }else copy(sub||d.name,70,585,425,21,white,2)
    label(text,53,644,23,white,'left',440)
    g.shadowBlur=10
    label(d.name,39,680,31,accent,'left',445,true)
    g.restore()
   }
   const shift=fx.major?(1-ramp(.626,.716,t))*93:0
   g.save();g.translate(shift+240,0);g.scale(.8333,1)
   g.globalAlpha*=fx.major?ramp(.657,.718,t):1
   line([914,766,967,655,1420,655,1367,766],accent,2,gradient(935,0,1399,0,'#0d1a43ee','#03081bf5','#1c1740dd'))
   line([944,729,1386,729],accent+'96',1.6)
   line([1390,737,1416,681],accent,5)
   label(d.name.toUpperCase(),978,688,26,white,'left',416,true)
   if(!fx.major)label(text,971,715,18,cyan,'left',218)
   else if(d.level){
    for(let i=0;i<d.level;i++){
     const x=977+21*i,y=709
     g.beginPath();g.arc(x,y,8.4,0,Math.PI*2);g.fillStyle='#df4c14';g.fill()
     const coords=[]
     for(let j=0;j<10;j++){const a=j*Math.PI/5,r=j%2?3.44:7.23;coords.push(x+r*Math.sin(a),y-r*Math.cos(a))}
     line(coords,'#ffd269',.58,'#ffe65b')
    }
   }
   label(stat(d)||text,1371,716,20,amber,'right',220)
   label(stats({...d,...(v.players[p].field.find(c=>c.face&&c.id===event.card&&c.atk!=null)||{})}),955,757,22,white,'left',298,true)
   if(d.attribute)label(d.attribute.toUpperCase(),1360,757,20,accent,'right',95)
   g.restore()
  }else{
   const destination=state.before?.players[p==='y'?'a':'y'].field.find(c=>c.id===event.target)
   const text=event.type==='attack-impact'?d.name+' → '+(event.target?((destination?.face&&cards[destination.key]?.name)||'Set monster'):'Direct attack'):event.type==='turn'?names[p].split(' ')[0]+' • TURN '+event.turn:describe(event)
   const y=event.type==='attack-impact'?480:387
   if(event.type==='turn'){
    const u=ramp(0,.28,t)*(1-ramp(.74,1,t))
    g.save();g.translate((p==='y'?-1:1)*210*(1-u),0)
    line([308,347,1149,347,1110,436,269,436],accent,2,gradient(308,0,1149,0,'#030b2650','#060c24fb',accent+'69'))
    label('TURN   '+String(event.turn).padStart(2,'0'),687,406,41,white,'right',307,true)
    label(names[p].toUpperCase(),734,403,34,accent,'left',339)
    g.restore()
   }else if(event.type==='activate'&&event.key&&d){
    const u=ramp(.19,.512,t),q=ramp(.8,1,t),[x,y]=fx.palm||[720,716]
    g.save();g.globalAlpha*=ramp(.055,.17,t)
    g.translate(x+(720-x)*u,y+(376-y)*u-84*Math.sin(u*Math.PI)-q*131)
    g.rotate((1-u)*-.24);g.scale(.24+.76*u,.24+.76*u)
    panel(-116,-132,232,222,accent);art(g,images.atlas,event.key,-100,-117,200,162)
    label('CHAIN   '+event.chain,0,75,22,accent,'center',204,true)
    panel(-243,96,486,57,accent);label(d.name,0,134,30,white,'center',460)
    g.restore()
   }else{
    const neg=event.type==='negate-summon'||event.negated
    panel(392,y,656,71,neg?'#ff7194':accent);label(text.toUpperCase(),720,y+45,27,event.type==='damage'||neg?'#ff7194':white,'center',619,true)
   }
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
