import {db,convert} from './registry.mjs'
import {largeSet,draft,sumFeasible,counters} from './selection.mjs'
export function choices(O,name,m,path=[]){
 const out=[],type=O.OcgResponseType[name]
 const hiddenCard=c=>c&&c.controller!==m.player&&([1,2,64].includes(c.location)||!!(c.position&10))
 const zone=c=>({1:'Deck',2:'Hand',4:'M',8:'S',16:'GY',32:'Out',64:'EX'}[c.location]||'Zone')+(hiddenCard(c)&&[1,2,64].includes(c.location)?'':c.sequence+1)
 const title=c=>(hiddenCard(c)?'Card':db[c.code]?.name||'Card')+' · '+zone(c)
 function add(verb,response,c,extra=''){
  const code=hiddenCard(c)?0:c?.code
  const effect=code&&c?.description&&Number(BigInt(c.description)>>20n)===code?'Effect '+(Number(BigInt(c.description)&1048575n)+1):''
  out.push({verb,controller:c&&['y','a'][c.controller],location:c?.location,label:[verb,c&&title(c),effect,extra].filter(Boolean).join(' '),code,response:response&&{type,...response}})
 }
 const commands=(groups,verbs)=>groups.forEach((key,action)=>m[key].forEach((c,index)=>add(verbs[action],{action,index},c)))
 const subsets=(items,min,max,fn,path=[],i=0)=>{
  if(path.length>=min&&fn(path)===false)return
  if(path.length<max)for(let j=i;j<items.length;j++)subsets(items,min,max,fn,[...path,j],j+1)
 }
 const cancel=m.can_cancel?{label:'Cancel',response:{indicies:null}}:null
 switch(name){
 case 'SELECT_IDLECMD':
  commands(['summons','special_summons','pos_changes','monster_sets','spell_sets','activates'],['Summon','Special','Position','Set','Set spell','Activate'])
  if(m.to_bp)add('Battle',{action:6,index:null})
  if(m.to_ep)add('End',{action:7,index:null})
  break
 case 'SELECT_BATTLECMD':
  commands(['chains','attacks'],['Activate','Attack'])
  if(m.to_m2)add('Main 2',{action:2,index:null})
  if(m.to_ep)add('End',{action:3,index:null})
  break
 case 'SELECT_CHAIN':
  m.selects.forEach((c,index)=>add('Chain',{index},c,m.forced?'Mandatory':''))
  if(m.forced)out.selection='Mandatory response · choose the next link'
  if(!m.forced)add('Pass',{index:null})
  break
 case 'SELECT_CARD':case 'SELECT_TRIBUTE':{
  const tribute=name==='SELECT_TRIBUTE'
  if(largeSet(m.selects.length,m.max)){
   const feasible=tribute?(ids,finish)=>{
    const value=ids.reduce((n,i)=>n+m.selects[i].release_param,0)
    if(finish)return value>=m.min&&ids.length>0
    const rest=m.selects.filter((c,i)=>!ids.includes(i)).map(c=>c.release_param).sort((a,b)=>b-a)
    return rest.slice(0,m.max-ids.length).reduce((s,x)=>s+x,value)>=m.min
   }:null
   draft(out,add,path,m.selects,{min:m.min,max:Math.min(m.max,m.selects.length),name:title,card:true,
    encode:indicies=>({indicies}),feasible,cancel})
   break
  }
  subsets(m.selects,tribute?1:m.min,m.max,ids=>{
   if(tribute&&ids.reduce((n,i)=>n+m.selects[i].release_param,0)<m.min)return
   add(tribute?'Tribute':'Choose',{indicies:ids},m.selects[ids[0]],ids.slice(1).map(j=>title(m.selects[j])).join(' + '))
  })
    if(m.can_cancel)add('Cancel',{indicies:null})
  break
 }
 case 'SELECT_UNSELECT_CARD':
  m.select_cards.forEach((c,index)=>add('Select',{index},c))
  m.unselect_cards.forEach((c,i)=>add('Remove',{index:i+m.select_cards.length},c))
  if(m.can_finish||m.can_cancel)add(m.can_finish?'Finish':'Cancel',{index:null})
  break
 case 'SELECT_DISFIELD':case 'SELECT_PLACE':{
  const zones=[]
  for(let i=0;i<32;i++)if(!(m.field_mask&(1<<i))){
   const player=m.player^(i>>4),location=i&8?8:4,sequence=i%8
   zones.push({player,location,sequence})
  }
  if(largeSet(zones.length,m.count)){
   draft(out,add,path,zones,{min:m.count,max:m.count,name:z=>(z.player===m.player?'':'Opp ')+(z.location===4?'M':'S')+(z.sequence+1),
    encode:ids=>({places:ids.map(i=>zones[i])})})
   break
  }
  subsets(zones,m.count,m.count,ids=>{
   const places=ids.map(i=>zones[i])
   add('Place',{places},null,places.map(z=>(z.player===m.player?'':'Opp ')+(z.location===4?'M':'S')+(z.sequence+1)).join(' + '))
  })
  break
 }
 case 'SELECT_POSITION':
  for(const [i,s] of ['Attack position','Set attack','Defense','Face down'].entries())if(m.positions&(1<<i))add(s,{position:1<<i})
  break
 case 'SELECT_EFFECTYN':case 'SELECT_YESNO':
  for(const yes of [true,false])add(yes?'Yes':'No',{yes},m.code?m:null)
  break
 case 'SELECT_OPTION':m.options.forEach((opt,index)=>{
  const id=BigInt(opt),source=db[Number(id>>20n)]
  const hint=source?source.name+' · Effect '+(Number(id&1048575n)+1):'Text #'+String(opt)
  add('Option',{index},null,String(index+1)+' · '+hint)
 });break
 case 'SELECT_SUM':{
  if(largeSet(m.selects.length,m.max||m.selects.length)){
   draft(out,add,path,m.selects,{min:m.min,max:m.max||m.selects.length,name:title,card:true,
    encode:indicies=>({indicies}),feasible:(ids,finish)=>sumFeasible(m,ids,finish)})
   out.selection+=' · '+(m.select_max?'≥ ':'= ')+m.amount+(m.selects_must.length?' · Required '+m.selects_must.map(title).join(' + '):'')
   break
  }
  subsets(m.selects,m.min,m.max||m.selects.length,ids=>{
   if(!sumFeasible(m,ids,true))return
   const selected=[...m.selects_must,...ids.map(i=>m.selects[i])]
   add('Choose',{indicies:ids},null,selected.map(title).join(' + ')+' · '+(m.select_max?'≥ ':'= ')+m.amount)
  })
  break
 }
 case 'SORT_CHAIN':case 'SORT_CARD':{
  if(m.cards.length>=5){
   const type=O.OcgResponseType.SORT_CARD
   draft(out,add,path,m.cards,{min:m.cards.length,max:m.cards.length,name:title,card:true,ordered:true,
    encode:ids=>({type,order:m.cards.map((_,i)=>ids.indexOf(i))}),
    cancel:{label:'Keep order',response:{type,order:null}}})
   break
  }
  function permute(seq,left){
   if(!left.length)add('Order',{type:O.OcgResponseType.SORT_CARD,order:m.cards.map((_,i)=>seq.indexOf(i))},null,seq.map(i=>title(m.cards[i])).join(' → '))
   else for(const i of left)permute([...seq,i],left.filter(n=>n!==i))
  }
  add('Keep order',{type:O.OcgResponseType.SORT_CARD,order:null})
  permute([],m.cards.map((_,i)=>i))
  break
 }
 case 'ANNOUNCE_ATTRIB':case 'ANNOUNCE_RACE':{
  const race=name==='ANNOUNCE_RACE',entries=Object.entries(race?O.OcgRace:O.OcgAttribute).filter(([k,v])=>typeof v===typeof m.available&&v&&(v&m.available)===v&&Number.isInteger(Math.log2(Number(v))))
  if(largeSet(entries.length,m.count)){
   draft(out,add,path,entries,{min:m.count,max:m.count,name:e=>e[0],encode:ids=>({[race?'races':'attributes']:ids.map(i=>entries[i][1])})})
   break
  }
  subsets(entries,m.count,m.count,ids=>add('Announce',{[race?'races':'attributes']:ids.map(i=>entries[i][1])},null,ids.map(i=>entries[i][0]).join(' + ')))
  break
 }
 case 'ANNOUNCE_NUMBER':m.options.forEach((n,value)=>add('Announce',{value},null,String(n)));break
 case 'ANNOUNCE_CARD':
  for(const c of Object.values(db))if(O.cardMatchesOpcode(convert(O,c),m.opcodes))add('Announce',{card:c.code},null,c.name+' #'+c.code)
  break
 case 'ROCK_PAPER_SCISSORS':['Rock','Paper','Scissors'].forEach((verb,i)=>add(verb,{value:i+1}));break
 case 'SELECT_COUNTER':{
  if(m.cards.reduce((n,c)=>n*(Math.min(c.count,m.count)+1),1)>256){
   counters(out,add,path,m,title)
   break
  }
  function split(i,left,values){
   if(i===m.cards.length){if(!left)add('Take',{counters:values},null,values.map((x,j)=>x+' × '+title(m.cards[j])).join(' · '));return}
   for(let x=0;x<=Math.min(left,m.cards[i].count);x++)split(i+1,left-x,[...values,x])
  }
  split(0,m.count,[])
  break
 }
 }
 if(!out.length)throw Error('No representable response for '+name+' · restart Duel and report this prompt')
 // Identical display names (including hidden choices) still need distinct buttons.
 const labels=new Map()
 for(const a of out)labels.set(a.label,(labels.get(a.label)||0)+1)
 for(const [i,a] of out.entries())if(labels.get(a.label)>1)a.label+=' · choice '+(i+1)
 return out
}
export function decide(actions,step=0){
 const priority=['Finish','Special','Summon','Battle','Attack','Activate','End','Yes','Select','Choose','Attack position','Chain','Pass']
 function score(a){
  const i=priority.indexOf(a.verb)
  if(a.verb==='Chain'&&[14087893,53129443].includes(a.code))return 50
  if(a.verb==='Activate'&&step%7===6)return 60
  return (i<0?30:i)+(a.verb==='Special'&&a.code===44508094?-.4:0)
 }
 return actions.slice().sort((a,b)=>score(a)-score(b))[0]
}
