import {record} from './world/artwork.mjs'
import {cards,decks,validateDeck,ruleset} from './core/local-duel.mjs'
import {type,stat,artIndex,stats} from './core/display.mjs'
import {exportDeck,importDeck} from './core/brain.mjs'
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const unique=arr=>[...new Set(arr)]
export const button=(label,act,cls='',attr='')=>'<button class="'+cls+'" data-do="'+esc(act)+'" '+attr+'>'+label+'</button>'
export const options=(pairs,val)=>Object.entries(pairs).map(([k,n])=>'<option value="'+esc(k)+'" '+(String(val)===String(k)?'selected':'')+'>'+esc(n)+'</option>').join('')
export const select=(k,label,pairs,val)=>'<label class="field"><span>'+label+'</span><select id="'+k+'">'+options(pairs,val)+'</select></label>'
export const attrs={stardust:'Wind',alexandrite:'Light',megalosmasher:'Water',luster:'Wind',gene:'Earth',elf:'Earth',mystic:'Light',soldier:'Earth',magician:'Dark',blueeyes:'Light',tune:'Earth',water:'Water',guard:'Fire',ogre:'Light',gaia:'Earth',archfiend:'Earth',baronne:'Wind'}
const local={dawn:'Light',dusk:'Dark',luna:'Dark',sol:'Light',ember:'Fire',apex:'Wind',jet:'Fire',velocity:'Wind',rail:'Light',vector:'Dark',echo:'Light',silence:'Water'}
export function face(key,action,cls=''){
 const d=cards[key],a=artIndex[key],col=({spell:'#37e8b5',quick:'#30f0ce',trap:'#f378c6',xyz:'#a7b7d5',fusion:'#ca88ff',link:'#609bff',synchro:'#effbff',ritual:'#6ee6ff',pendulum:'#52ffd6'})[type(d)]||'#ffbd6b'
 const art=record(key)
 const thumb=d.type==='monster'?(art.low?'<i class="art cut" style="background-image:url('+art.low+')"></i>':'<i class="art pending">C · ART PENDING</i>'):'<i class="art" style="--x:'+a%4*100/3+'%;--y:'+Math.floor(a/4)*100/3+'%"></i>'
 return button('<strong>'+d.name+'</strong>'+thumb+'<small>'+((d.level||d.rank||d.link)?(d.link?'L':d.rank?'R':'★')+(d.level||d.link||d.rank)+'  •  '+d.atk:type(d).toUpperCase())+'</small>',action,'card '+(key==='stardust'?'hero ':'')+cls,'style="--edge:'+col+'" title="'+esc(d.name+' · '+stat(d)+' '+stats(d)+' '+(d.text||''))+'" aria-label="'+esc(d.name)+'"')
}
const dbkey='meridian.decks.v3'
let custom={}
try{custom=Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(dbkey)||'{}')).filter(([k,d])=>/^u\d+$/.test(k)&&validateDeck(d)))}catch{}
export const library=()=>({...decks,...custom})
export const deckNames=()=>Object.fromEntries(Object.entries(library()).map(([k,d])=>[k,d.name]))
const id=k=>document.getElementById(k)
export function builder({modal,close,notify,collection=false,active,choose}){
 let key=active,d=structuredClone(library()[key]||decks.meridian),selected=d.main[0],filters={search:'',kind:'',attr:'',level:'',family:'',rating:'',limit:'',order:'name'}
 function save(){try{localStorage.setItem(dbkey,JSON.stringify(custom));return true}catch{return false}}
 function open(){
 const opts=arr=>Object.fromEntries(arr.map(x=>[x,x]))
 modal(collection?'Card collection':'Deck builder','<div class="row between">'+(collection?'<span>'+Object.keys(cards).length+' local cards • Illustrative art</span>':'<select id="preset">'+options({...deckNames(),new:'New deck'},key)+'</select><input id="name" maxlength="40" aria-label="Deck name" value="'+esc(d.name)+'">'+button('Save & use','save','primary')+button('Duplicate','copy')+button('Import','import')+button('Export','export')+(custom[key]?button('Delete','delete'):'')+'<input id="in" hidden type="file" accept=".json">')+'</div><div class="builder"><div class="cell"><div class="filters"><input placeholder="Find a card" aria-label="Find a card" id="search" value="'+esc(filters.search)+'">'+Object.entries({kind:{'':'All types',monster:'All monsters',...opts(unique(Object.values(cards).map(type)))},attr:{'':'Attribute',...opts(['Light','Dark','Wind','Water','Fire','Earth'])},level:{'':'Level',...opts([1,2,3,4,5,6,7,8,10])},rating:{'':'Rank / Link',R4:'Rank 4',L2:'Link 2',L3:'Link 3'},limit:{'':'Local limits',1:'Limited to 1',3:'Up to 3'},family:{'':'Deck family',...Object.fromEntries(Object.entries(decks).map(([k,x])=>[k,x.name]))},order:{name:'Name',atk:'ATK',level:'Level'}}).map(([k,row])=>'<select aria-label="'+k+'" id="'+k+'">'+options(row,filters[k])+'</select>').join('')+'</div><div class="cards" id="library"></div></div><div class="cell"><div id="details"></div><div id="numbers"></div><div id="decklist" class="decklist"></div></div></div>',true)
 const modalNode=id('overlay').querySelector('.modal')
 for(const k in filters)id(k).oninput=e=>{filters[k]=e.target.value;refresh()}
 if(!collection){
  id('name').oninput=e=>d.name=e.target.value
  id('preset').onchange=e=>{key=e.target.value;d=key==='new'?{name:'New deck',main:[],extra:[]}:structuredClone(library()[key]);open()}
  id('in').onchange=async e=>{try{const f=e.target.files[0];if(f.size>32000)throw Error();d=importDeck(await f.text());key='new';open()}catch{notify('Invalid deck file. Use a legal Meridian JSON deck.')}}
 }
 modalNode.onclick=e=>{
  const act=e.target.closest('button')?.dataset.do;if(!act||act==='close')return
  e.stopPropagation()
  const [a,k]=act.split(':')
  if(a==='inspect'){selected=k;details();return}
  if(a==='plus'||a==='minus'){
   const pile=cards[k].extra?d.extra:d.main
   if(a==='minus')pile.splice(pile.indexOf(k),1)
   else if(pile.filter(x=>x===k).length>=(ruleset.limits[k]||3)||pile.length>=(cards[k].extra?15:60))return notify('Card or deck limit reached')
   else pile.push(k)
   refresh();return
  }
  if(a==='copy'){key='new';d.name=(d.name+' copy').slice(0,40);open();return}
  if(a==='delete'){if(!confirm('Delete this saved deck?'))return;delete custom[key];save();key='meridian';d=structuredClone(decks[key]);choose(key);open();return}
  if(a==='import')return id('in').click()
  if(!d.name.trim()||!validateDeck(d))return notify('Choose a name, 40–60 main cards and up to 15 extra cards.')
  if(a==='save'){
   if(!custom[key])key='u'+Date.now()
   custom[key]=structuredClone(d);const saved=save();choose(key);close();notify(saved?'Deck saved and selected':'Session only. Export your deck before closing this tab.');return
  }
  if(a==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportDeck(d)],{type:'application/json'}));a.download='Meridian-deck.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 }
 refresh()
 }
 function details(){
 const c=cards[selected]
 id('details').innerHTML='<div class="row between"><h3>'+c.name+'</h3>'+(collection?'':button('+ Add','plus:'+selected,'primary'))+'</div><div class="cyan">'+type(c).toUpperCase()+' '+stat(c)+' '+stats(c)+'</div><p>'+(c.text||'Normal Monster')+'</p>'
 }
 function refresh(){
 const {kind,level,attr,order,search,family}=filters
 const keys=Object.keys(cards).filter(k=>{
  const c=cards[k]
  return (!filters.rating||filters.rating===(c.link?'L'+c.link:'R'+c.rank))&&(!filters.limit||filters.limit==(ruleset.limits[k]??3))&&(!kind||type(c)===kind||c.type===kind)&&(!level||c.level==level)&&(!attr||(attrs[k]||local[k]||'')===attr)&&(!family||[...decks[family].main,...decks[family].extra].includes(k))&&(c.name+' '+(c.text||'')).toLowerCase().includes(search.toLowerCase())
 }).sort((a,b)=>order==='name'?cards[a].name.localeCompare(cards[b].name):(cards[b][order]||0)-(cards[a][order]||0))
 id('library').innerHTML=keys.map(k=>face(k,'inspect:'+k)).join('')||'No matches'
 if(!keys.includes(selected)&&keys.length)selected=keys[0];details()
 if(collection)return
 id('numbers').innerHTML='<span class="'+(validateDeck(d)?'cyan':'gold')+'">Main '+d.main.length+' / 40–60　Extra '+d.extra.length+' / 15</span>　'+d.main.filter(k=>cards[k].type==='monster').length+' monsters'
 id('decklist').innerHTML=unique([...d.main,...d.extra]).map(k=>button('−　'+[...d.main,...d.extra].filter(x=>x===k).length+' × '+cards[k].name,'minus:'+k,cards[k].extra?'violet':'')).join('')
 }
 open()
}
