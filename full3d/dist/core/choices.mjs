import {db} from './registry.mjs'
export function choices(O,name,m){
 const out=[],type=O.OcgResponseType[name]
 function add(verb,response,c,extra=''){
  const hidden=c&&c.controller!==m.player&&(c.location===1||c.location===2||c.location===64||c.position&10)
  const code=hidden?0:c?.code
  const title=c?((db[code]?.name||'Card')+' · '+({1:'Deck',2:'Hand',4:'M',8:'S',16:'GY',32:'Out',64:'EX'}[c.location]||'')+(hidden&&[1,2,64].includes(c.location)?'':c.sequence+1)):''
  out.push({verb,label:[verb,title,extra].filter(Boolean).join(' '),code,response:{type,...response}})
 }
 const commands=(groups,verbs)=>groups.forEach((key,action)=>m[key].forEach((c,index)=>add(verbs[action],{action,index},c)))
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
  function walk(i,ids){
   if(out.length>2048)throw Error('Selection too large')
   if(ids.length>=m.min)add(name==='SELECT_CARD'?'Choose':'Tribute',{indicies:ids},m.selects[ids[0]],ids.slice(1).map(j=>'#'+(j+1)).join(' '))
   if(ids.length<m.max)for(let j=i;j<m.selects.length;j++)walk(j+1,[...ids,j])
  }
  walk(0,[])
  if(m.can_cancel)add('Cancel',{indicies:null})
  break
 }
 case 'SELECT_UNSELECT_CARD':
  m.select_cards.forEach((c,index)=>add('Select',{index},c))
  m.unselect_cards.forEach((c,i)=>add('Remove',{index:i+m.select_cards.length},c))
  if(m.can_finish||m.can_cancel)add(m.can_finish?'Finish':'Cancel',{index:null})
  break
 case 'SELECT_PLACE':
  if(m.count!==1)throw Error('Unsupported multi-place')
  for(let i=0;i<32;i++)if(!(m.field_mask&(1<<i))){
   const player=m.player^(i>>4),location=i&8?8:4,sequence=i%8
   add('Place',{places:[{player,location,sequence}]},null,(player===m.player?'':'Opp ')+(location===4?'M':'S')+(sequence+1))
  }
  break
 case 'SELECT_POSITION':
  for(const [i,s] of ['Attack position','Set attack','Defense','Face down'].entries())if(m.positions&(1<<i))add(s,{position:1<<i})
  break
 case 'SELECT_EFFECTYN':case 'SELECT_YESNO':
  for(const yes of [true,false])add(yes?'Yes':'No',{yes},m.code?m:null)
  break
 case 'SELECT_OPTION':m.options.forEach((opt,index)=>add('Option',{index},null,String(index+1)+' · '+opt));break
 case 'SORT_CARD':add('Keep order',{order:null});break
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
