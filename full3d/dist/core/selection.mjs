// A draft belongs to one pending Core request. Only Finish or a legal Cancel
// produces a wire response. Cardinality checks run before enumerating anything.
export function largeSet(n,k){
 if(k<=1)return false
 let count=1
 for(let i=1;i<=Math.min(n,k);i++){
  count=count*(n-i+1)/i
  if(count>128)return true
 }
 return false
}
const values=c=>[...new Set([c.amount&65535,c.amount>>>16].filter(Boolean))]
const plus=(a,b)=>a+b
// DP over contributions, not subsets. For overshoot retain the greatest
// achievable minimum contribution at each total. A smaller minimum cannot
// validate a total that a larger one rejects.
export function sumFeasible(m,ids,finish=false){
 const limit=Math.min(m.max||m.selects.length,m.selects.length)
 if(ids.length>limit||finish&&ids.length<m.min)return false
 const required=[...m.selects_must,...ids.map(i=>m.selects[i])]
 const remaining=finish?[]:m.selects.filter((_,i)=>!ids.includes(i))
 const states=[new Map([[0,Infinity]])]
 function extend(src,dst,c){
  const choices=values(c)
  for(const [total,min] of src){
   for(const x of choices){
    const n=total+x,low=Math.min(min,x)
    if(m.select_max?n-low>=m.amount:n>m.amount)continue
    if(low>(dst.get(n)??-1))dst.set(n,low)
   }
  }
 }
 for(const c of required){
  const dst=new Map()
  extend(states[0],dst,c)
  if(!dst.size)return false
  states[0]=dst
 }
 const valid=(s,i)=>ids.length+i>=m.min&&(m.select_max?[...s.keys()].some(n=>n>=m.amount):s.has(m.amount))
 if(valid(states[0],0))return true
 for(const c of remaining){
  for(let i=Math.min(states.length,limit-ids.length);i>0;i--){
   const dst=states[i]??=new Map()
   extend(states[i-1],dst,c)
   if(valid(dst,i))return true
  }
 }
 return false
}
export function draft(out,add,path,items,{min,max,verb='Select',name,encode,feasible,cancel,card=false,ordered=false}){
 const selected=path.map(i=>name(items[i]))
 const summary=selected.join(ordered?' → ':' + ')
 out.selection=(ordered?'Order':'Selected')+' '+path.length+' / '+max+(summary?' · '+summary:'')
 if((feasible?feasible(path,true):path.length>=min)){
  add('Finish',encode(path),null,summary||'No cards')
 }
 if(path.length<max){
  for(let i=0;i<items.length;i++){
   if(path.includes(i))continue
   const next=[...path,i]
   if(feasible&&!feasible(next,false))continue
   add(verb,null,card?items[i]:null,(ordered?'#'+next.length+' ':'')+(card?'':name(items[i])))
   out.at(-1).edit=next
  }
 }
 if(path.length){
  add('Undo',null,null,selected.at(-1))
  out.at(-1).edit=path.slice(0,-1)
 }
 if(cancel)add(cancel.label,cancel.response)
}
export function counters(out,add,path,m,title){
 const i=path.length,used=path.reduce(plus,0)
 out.selection='Counters '+used+' / '+m.count
 if(i===m.cards.length){
  add('Finish',{counters:path},null,path.map((n,j)=>n+' × '+title(m.cards[j])).join(' · '))
 }else{
  const later=m.cards.slice(i+1).reduce((s,c)=>s+c.count,0)
  for(let n=Math.max(0,m.count-used-later);n<=Math.min(m.count-used,m.cards[i].count);n++){
   add('Select',null,m.cards[i],n+' counters')
   out.at(-1).edit=[...path,n]
  }
 }
 if(i){add('Undo',null,null,title(m.cards[i-1]));out.at(-1).edit=path.slice(0,-1)}
}
