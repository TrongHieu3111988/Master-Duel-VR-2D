import {W,H,box,label} from './canvas-art.mjs';
import {completeHologramSequence,episodeHologramInventory,hologramClips,pilotIds} from './hologram-clips.mjs';
import {button,choice,field} from './v11-ui.mjs';

export function mountHologramStudio({stage,renderer,episode,refresh,camera}){
 const registry=renderer.reg;
 const inventory=episodeHologramInventory(episode,registry);
 const byId=new Map(inventory.map(item=>[item.cid,item]));
 const ordered=[...pilotIds.map(cid=>byId.get(cid)),...inventory.filter(row=>!pilotIds.includes(row.cid))];
 const panel=document.createElement('aside');
 panel.className='v11-controls';
 const title=document.createElement('h1');title.textContent='Hologram Animation Studio';
 const controls=document.createElement('div');controls.className='v11-options';
 const clips=document.createElement('div');clips.className='v11-actions';
 const transport=document.createElement('div');transport.className='v11-actions';
 const status=document.createElement('output');status.className='v11-status';
 const review=document.createElement('p');review.className='v11-note';
 const info=document.createElement('p');info.className='v11-note';
 const ref=document.createElement('a');ref.textContent='Open source artwork';ref.target='_blank';ref.rel='noopener';
 const range=(min,max,step,value,label)=>{
  const el=document.createElement('input');Object.assign(el,{type:'range',min,max,step,value});el.setAttribute('aria-label',label);return el;
 };
 let cid=pilotIds[0],clip='idle',time=0,playing=true,loop=true,sequence=null,pausedFor=.9,view='free',background='dark',layers='both';
 const monster=choice(ordered.map(item=>[String(item.cid),item.name]),v=>{cid=+v;update();refresh();},'Monster');
 const cameraMode=choice([['free','Free inspection'],['a','Gameplay Camera A'],['b','Gameplay Camera B'],
  ['scale','Rider scale'],['multi','Multi-monster']],v=>{view=v;camera(v==='b'?'b':'a');refresh();},'View');
 const backdrop=choice([['dark','Neutral dark'],['light','Neutral light'],['clear','Transparent'],['game','Gameplay environment']],
  v=>{background=v;refresh();},'Background');
 const layer=choice([['both','Body and VFX'],['body','Body only'],['vfx','VFX only']],
  v=>{layers=v;refresh();},'Layers');
 const speed=choice([['.25','0.25×'],['.5','0.5×'],['1','1×'],['2','2×']],()=>{},'Playback speed');
 speed.value='1';
 const zoom=range(.55,1.4,.01,1,'Zoom');
 const pan=range(-360,360,1,0,'Horizontal pan');
 const rise=range(-180,180,1,0,'Vertical pan');
 const pause=range(.25,4,.25,.9,'Pause between actions');
 pause.oninput=()=>{pausedFor=Number(pause.value);};
 const azimuth=choice([['source','Source cutout only']],()=>{},'Azimuth coverage');
 azimuth.disabled=true;
 const timeline=range(0,3.6,'any',0,'Clip timeline');
 for(const el of [zoom,pan,rise])el.oninput=refresh;
 for(const pair of [['Monster',monster],['View',cameraMode],['Background',backdrop],['Layers',layer],
  ['Azimuth',azimuth],['Speed',speed],['Zoom',zoom],['Pan X',pan],['Pan Y',rise],['Idle between clips',pause]])controls.append(field(...pair));
 function active(){
  const segment=sequence?.find(row=>time>=row.at&&time<row.end)??sequence?.at(-1);
  return segment??{clip,at:0,end:hologramClips[clip].duration};
 }
 const length=()=>sequence?.at(-1).end??hologramClips[clip].duration;
 function update(){
  const item=byId.get(cid),activeClip=active();
  timeline.max=length();timeline.value=time;
  status.textContent=hologramClips[activeClip.clip].label+' · '+time.toFixed(2)+' / '+length().toFixed(2)+' s';
  review.textContent=item.motion+' · '+(item.source?'Single registered cutout. Additional azimuths and elevation require approved directional assets.':'Directional source cutout missing.');
  info.textContent='CID '+cid+' · '+item.attack+' · '+item.roles.join(', ')+' · '+item.approval+' · '+item.rights;
  ref.href=item.source||registry.resolve(cid).front;
 }
 function setClip(name){clip=name;sequence=null;time=0;playing=true;update();refresh();}
 for(const [id,desc] of Object.entries(hologramClips))clips.append(button(desc.label,()=>setClip(id)));
 const complete=button('Play complete sequence',()=>{
  sequence=completeHologramSequence(pausedFor);time=0;playing=true;update();refresh();
 });
 complete.className='v11-primary';clips.append(complete);
 timeline.oninput=()=>{time=Number(timeline.value);playing=false;update();refresh();};
 const loopInput=document.createElement('input');
 loopInput.type='checkbox';loopInput.checked=true;loopInput.onchange=()=>{loop=loopInput.checked;};
 for(const [name,fn] of [
  ['Play',()=>{if(time>=length())time=0;playing=true;}],['Pause',()=>playing=false],
  ['Stop',()=>{playing=false;time=0;}],['Restart',()=>{playing=true;time=0;}],
  ['Previous frame',()=>{playing=false;time=Math.max(0,time-1/30);}],
  ['Next frame',()=>{playing=false;time=Math.min(length(),time+1/30);}]
 ])transport.append(button(name,()=>{fn();update();refresh();}));
 panel.append(title,controls,clips,field('Timeline',timeline),transport,field('Loop',loopInput),status,review,info,ref);
 stage.after(panel);
 update();
 return {
  get fieldView(){return view!=='free'||background==='game';},
  get snapshot(){
   const {clip,at}=active(),origin=time-at;
   const motion={clip,at:-origin,body:layers!=='vfx',vfx:layers!=='body'};
   const field=view==='multi'?[...new Set([cid,...pilotIds])]:[cid];
   return {time,field,motion,cid,view,background};
  },
  tick(delta){
   if(!playing)return view!=='free'||background==='game';
   time+=delta*Number(speed.value);
   if(time>=length()){
    if(loop)time%=length();
    else{time=length();playing=false;}
   }
   update();
   return true;
  },
  draw(){
   const {motion}=this.snapshot,c=renderer.c;
   const card=registry.resolve(cid),h=H*.59*Number(zoom.value);
   c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
   c.clearRect(0,0,W,H);
   if(background!=='clear'){
    const light=background==='light',g=c.createRadialGradient(W/2,H*.43,90,W/2,H*.52,720);
    g.addColorStop(0,light?'#c9dae1':'#17354c');g.addColorStop(1,light?'#778a97':'#050b16');
    box(c,0,0,W,H,g);
   }else stage.dataset.checker='true';
   if(background!=='clear')delete stage.dataset.checker;
   const x=W/2+Number(pan.value),y=H*.79+Number(rise.value);
   renderer.monster(cid,{x,y,pixels:150},{t:time,quality:'high',hologramMotion:new Map([[cid,{...motion,at:time+motion.at}]])},h);
   label(c,card.name,W*.5,H*.92,30,background==='light'?'#13253a':'#d7edfa','center');
   c.restore();
  }
 };
}
