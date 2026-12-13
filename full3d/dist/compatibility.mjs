import {record} from './world/artwork.mjs'
import {cards,ruleset} from './core/local-duel.mjs'
import {type} from './core/display.mjs'
import {esc} from './decks.mjs'
export function matrix(){
 return Object.entries(cards).map(([key,c])=>{
  const hero=key==='stardust',monster=c.type==='monster'
  return {key,name:c.name,cid:c.cid||'',type:type(c),limit:ruleset.limits[key]??3,script:c.effect||'Base rules',data:ruleset.cardVersion,
   effectTest:['dai','stardust'].includes(key)?'Targeted':'Not certified',interaction:['called','stardust','ember','rail','rotor','twin','warden'].includes(key)?'Targeted':'Not certified',
   art:monster?record(key).scope:'Shared tile',model:monster?record(key).tier:'—',animation:monster?record(key).idle:'—',
   cinematic:hero?'Synchro hero':c.extra||(c.ritual?'ritual':c.scale?'pendulum':'standard'),knownIssue:hero?'Local destruction subset':'Local profile only',masterDuel:'Unverified'}
 })
}
export function dashboard(modal,registry){
 const rows=matrix()
 modal('Card status','<div class="row between"><p>'+rows.length+' local records · '+ruleset.id+' · 0 certified for Master Duel</p><input type="search" id="statusFilter" placeholder="Find name or effect" aria-label="Filter compatibility"></div><p>Local copy limits only. Targeted checks cover specific scenarios. Tier C means no approved cutout. Hero texture is '+esc(registry?.hero||'unavailable')+'.</p><div class="statusGrid"><table><thead><tr>'+['Card','Type','Limit','Script','Effect tests','Interactions','Artwork','Art tier','Animation','Reveal','Limits'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody id="statusRows"></tbody></table></div>',true)
 const input=document.querySelector('#statusFilter')
 input.oninput=()=>document.querySelector('#statusRows').innerHTML=rows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(input.value.toLowerCase())).map(r=>'<tr>'+[r.name,r.type,r.limit,r.script,r.effectTest,r.interaction,r.art,r.model,r.animation,r.cinematic,r.knownIssue].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')
 input.oninput()
}
