import {presets,db,format,eligible,maxCopies,validate} from './core/registry.mjs'
import {encode,decode} from './core/deck-io.mjs'
const $=id=>document.getElementById(id),all=Object.values(db).sort((a,b)=>a.name.localeCompare(b.name))
const storage='meridian:decks22',saved=new Map(),mode=()=>$('format').value
try{
 for(const [n,d] of JSON.parse(localStorage.getItem(storage)||'[]'))if(!Object.hasOwn(presets,n)&&typeof n==='string')saved.set(n,d)
 const prev=JSON.parse(localStorage.getItem('mr5-deck'))
 if(prev&&!localStorage.getItem(storage)){validate(prev);saved.set('Imported V2.1',prev)}
}catch{}
const get=n=>saved.get(n)||presets[n]
export const selection=()=>['mine','rival'].map(k=>structuredClone(get($(k).value)))
let draft,page=0
function sync(name){
 for(const id of ['mine','rival','library']){
  const el=$(id),old=id==='rival'?el.value:name||el.value
  el.replaceChildren(...[...Object.keys(presets),...saved.keys()].map(n=>new Option(n,n)))
  if(get(old))el.value=old
 }
}
sync()
$('format').options[0].textContent+=' · '+format
for(const [id,label,values] of [['attr','Attribute',all.map(c=>c.attribute)],['race','Type',all.map(c=>c.raceName)],['kind','Category',['Monster','Spell','Trap','Synchro','Fusion','Xyz','Ritual','Pendulum','Link','Tuner','Normal']],['rating','LV / Rank / Link',Array.from({length:13},(_,i)=>i+1)]]){
 $(id).replaceChildren(new Option(label,''),...Array.from(new Set(values.filter(Boolean)),x=>new Option(x,x)))
}
const info=t=>$('count').textContent=t
function load(name){
 $('library').value=name;draft=structuredClone(get(name));$('deckname').value=name;render()
}
function persist(next){
 localStorage.setItem(storage,JSON.stringify([...next]))
 saved.clear();for(const [k,v] of next)saved.set(k,v)
}
function action(id,fn){$(id).onclick=async()=>{try{await fn()}catch(e){info(e.message)}}}
for(const id of ['duplicate','rename','save','delete'])action(id,()=>{
 const old=$('library').value,next=new Map(saved)
 let n=$('deckname').value.trim()
 if(id==='delete'){
  if(!saved.has(old)||!confirm('Delete '+old+'?'))return
  next.delete(old);persist(next);sync();return load($('library').value)
 }
 validate(draft,mode())
 if(id==='duplicate'||Object.hasOwn(presets,n)&&id==='save')n+=' copy'
 if(!n||Object.hasOwn(presets,n)||saved.has(n)&&(n!==old||id==='duplicate'))throw Error('Choose a unique deck name')
 if(id==='rename')next.delete(old)
 next.set(n,structuredClone(draft));persist(next);sync(n);load(n);info('Saved · '+n)
})
action('clear',()=>{draft={main:[],extra:[]};render()})
action('import',()=>$('upload').click())
$('upload').onchange=async e=>{
 try{const f=e.target.files[0];if(!f||f.size>65536)throw Error('Invalid deck file')
 draft=decode(await f.text(),mode());$('deckname').value=f.name.replace(/\.[^.]+$/,'');render()
 }catch(err){info(err.message)}finally{e.target.value=''}
}
for(const ext of ['json','ydk'])action(ext,()=>{
 validate(draft,mode())
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ext==='json'?JSON.stringify(draft):encode(draft)]))
 a.download='Meridian.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
})
function row(c,remove){
 const el=document.createElement('article'),b=document.createElement('button'),pile=c.extra?draft.extra:draft.main,n=pile.filter(x=>x===c.code).length,max=maxCopies(c,mode())
 b.textContent=remove?'−':'+'
 b.disabled=!remove&&(n>=max||pile.length>=(c.extra?15:60))
 b.onclick=()=>{if(remove)pile.splice(pile.indexOf(c.code),1);else pile.push(c.code);render()}
 el.append(b,n+' × '+c.name+' · '+(max?'≤ '+max:c.supported?'Restricted':'Unsupported'))
 if(!remove){
  const sub=document.createElement('div')
  sub.textContent='#'+c.code+'　'+c.line+'　'+(c.attribute||'')+' '+(c.link?'LINK '+c.link:c.rank?'Rank '+c.rank:c.level?'Lv '+c.level:'')+' '+(c.kind==='Monster'?c.atk+(c.link?'':' / '+c.def):'')
  el.append(sub)
 }
 return el
}
function render(){
 const name=$('library').value
 $('rename').disabled=$('delete').disabled=!saved.has(name)
 const words=$('filter').value.trim().toLowerCase().split(/\s+/)
 const [flag,attr,race,kind,rating]=['eligible','attr','race','kind','rating'].map(id=>$(id).value)
 const items=all.filter(c=>{
  if(flag!=='all'&&(flag==='yes'?!eligible(c,mode()):flag==='no'?eligible(c,mode()):String(c.limit)!==flag))return false
  if(attr&&attr!==c.attribute||race&&race!==c.raceName||kind&&c.kind!==kind&&!c.line.includes(kind)||rating&&Number(rating)!==(c.rank||c.link||c.level))return false
  const text=[c.code,c.name,...c.series,c.terms].join(' ').toLowerCase()
  return words.every(w=>text.includes(w))
 })
 const list=$('list'),pos=list.scrollTop
 list.replaceChildren(...items.slice(0,60*(page+1)).map(c=>row(c,false)))
 if(items.length>list.childElementCount){
  const b=document.createElement('button');b.textContent='More results';b.onclick=()=>{page++;render()};list.append(b)
 }
 list.scrollTop=pos
 $('found').textContent=items.length+' matches / '+all.length+' records · '+$('format').selectedOptions[0].text
 const side=$('pile');side.replaceChildren()
 for(const k of ['main','extra'])side.append(k.toUpperCase()+'　'+draft[k].length,...Array.from(new Set(draft[k]),id=>row(db[id],true)))
 try{validate(draft,mode());info('Valid for this MR5 profile · Save to equip')}catch(e){info(e.message)}
}
$('library').onchange=()=>load($('library').value)
for(const id of ['filter','eligible','race','kind','attr','rating'])$(id).oninput=()=>{page=0;$('list').scrollTop=0;render()}
$('registry').onclick=()=>{load($('mine').value);$('builder').showModal()}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
if(location.hash==='#decks')$('registry').click()
