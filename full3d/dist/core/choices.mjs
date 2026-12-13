import {db,convert} from './registry.mjs'
export function choices(O,name,m){
 const out=[],type=O.OcgResponseType[name]
 function add(verb,response,c,extra=''){
  const hidden=c&&c.controller!==m.player&&(c.location===1||c.location===2||c.location===64||c.position&10)
  const code=hidden?0:c?.code
  const title=c?((db[code]?.name||'Card')+' · '+({1:'Deck',2:'Hand',4:'M',8:'S',16:'GY',32:'Out',64:'EX'}[c.location]||'')+(hidden&&[1,2,64].includes(c.location)?'':c.sequence+1)):''
  out.push({verb,controller:c&&['y','a'][c.controller],location:c?.location,label:[verb,title,extra].filter(Boolean).join(' '),code,response:{type,...response}})
 }
 const commands=(groups,verbs)=>groups.forEach((key,action)=>m[key].forEach((c,index)=>add(verbs[action],{action,index},c)))
 const subsets=(items,min,max,fn,path=[],i=0)=>{
  if(out.length>=4096)throw Error('Combination safety limit · '+name)
  if(path.length>=min&&fn(path)===false)return
  if(path.length<max)for(let j=i;j<items.length;j++)subsets(items,min,max,fn,[...path,j],j+1)
 }
 const title=c=>(c.controller!==m.player&&([1,2,64].includes(c.location)||c.position&10)?'Card':db[c.code]?.name||'Card')+' ['+c.location+'·'+(c.sequence+1)+']'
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
  m.selects.forEach((c,index)=>add('Chain',{index},c))
  if(!m.forced)add('Pass',{index:null})
  break
 case 'SELECT_CARD':case 'SELECT_TRIBUTE':{
  const tribute=name==='SELECT_TRIBUTE'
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
 case 'SELECT_OPTION':m.options.forEach((opt,index)=>add('Option',{index},null,String(index+1)+' · '+opt));break
 case 'SELECT_SUM':{
  const amounts=c=>[c.amount&65535,c.amount>>>16].filter(Boolean)
  subsets(m.selects,m.min,m.max||m.selects.length,ids=>{
   const selected=[...m.selects_must,...ids.map(i=>m.selects[i])]
   let sums=[0]
   for(const c of selected)sums=[...new Set(sums.flatMap(x=>amounts(c).map(a=>a+x)))]
   const min=Math.min(...selected.flatMap(amounts))
   if(sums.some(n=>m.select_max?n>=m.amount&&n-min<m.amount:n===m.amount))
    add('Choose',{indicies:ids},null,selected.map(title).join(' + ')+' · '+(m.select_max?'≥ ':'= ')+m.amount)
   if(Math.min(...sums)>=m.amount)return false
  })
  break
 }
 case 'SORT_CHAIN':case 'SORT_CARD':{
  function permute(seq,left){
   if(!left.length)add('Order',{type:O.OcgResponseType.SORT_CARD,order:m.cards.map((_,i)=>seq.indexOf(i))},null,seq.map(i=>title(m.cards[i])).join(' → '))
   else for(const i of left)permute([...seq,i],left.filter(n=>n!==i))
  }
  add('Keep order',{type:O.OcgResponseType.SORT_CARD,order:null})
  if(m.cards.length<=6)permute([],m.cards.map((_,i)=>i))
  break
 }
 case 'ANNOUNCE_ATTRIB':case 'ANNOUNCE_RACE':{
  const race=name==='ANNOUNCE_RACE',entries=Object.entries(race?O.OcgRace:O.OcgAttribute).filter(([k,v])=>typeof v===typeof m.available&&v&&(v&m.available)===v&&Number.isInteger(Math.log2(Number(v))))
  subsets(entries,m.count,m.count,ids=>add('Announce',{[race?'races':'attributes']:ids.map(i=>entries[i][1])},null,ids.map(i=>entries[i][0]).join(' + ')))
  break
 }
 case 'ANNOUNCE_NUMBER':m.options.forEach((n,value)=>add('Announce',{value},null,String(n)));break
 case 'ANNOUNCE_CARD':
  for(const c of Object.values(db))if(O.cardMatchesOpcode(convert(O,c),m.opcodes))add('Announce',{card:c.code},null,c.name+' #'+c.code)
  break
 case 'ROCK_PAPER_SCISSORS':['Rock','Paper','Scissors'].forEach((verb,i)=>add(verb,{value:i+1}));break
 case 'SELECT_COUNTER':{
  function split(i,left,values){
   if(i===m.cards.length){if(!left)add('Take',{counters:values},null,values.map((x,j)=>x+' × '+title(m.cards[j])).join(' · '));return}
   for(let x=0;x<=Math.min(left,m.cards[i].count);x++)split(i+1,left-x,[...values,x])
  }
  split(0,m.count,[])
  break
 }
 }
 if(!out.length)throw Error('Unsupported decision '+name)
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
