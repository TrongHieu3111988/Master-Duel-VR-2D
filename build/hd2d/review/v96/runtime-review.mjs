const stage=document.getElementById('renders');
const status=document.getElementById('status');
const download=document.getElementById('download');
const canvas=document.getElementById('capture-preview');
const context=canvas.getContext('2d',{alpha:false});
const {fps,riding,opening}=await (await fetch('capture-spec.json')).json();
const buttons=[...document.querySelectorAll('[data-job]')];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const same=(first,second)=>JSON.stringify(first)===JSON.stringify(second);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let outputUrl;

function assert(check,message){
 if(!check)throw new Error(message);
}

async function open({bench,camera,pilot=false,t}){
 const url=new URL(bench?'../../golden.html':'../../',location.href);
 url.searchParams.set('t',t);
 if(bench)for(const [key,value] of Object.entries({bench,camera,capture:'1',quality:'low'}))url.searchParams.set(key,value);
 if(pilot)url.searchParams.set('pilot','acting');
 const frame=document.createElement('iframe');
 frame.src=url.href;
 frame.title=pilot?'V9.6 pilot renderer':'V9.5 renderer';
 stage.append(frame);
 for(let i=0;i<300;i++){
  const api=bench?frame.contentWindow?.MDVRGolden:frame.contentWindow?.MDVR;
  if(api)return {api,doc:frame.contentDocument,frame,hybrid:bench&&frame.contentDocument.getElementById('stage').dataset.hybrid==='true'};
  await sleep(150);
 }
 frame.remove();
 throw new Error('Renderer timed out for '+(bench??'Episode 01'));
}

function draw(runtime,t,camera,x){
 runtime.api.renderAt(t,camera);
 const doc=runtime.doc;
 context.fillStyle='#061221';
 context.fillRect(x,32,768,432);
 if(runtime.hybrid)context.drawImage(doc.getElementById('highway'),x,32,768,432);
 context.drawImage(doc.getElementById(runtime.hybrid||camera?'picture':'screen'),x,32,768,432);
}

function labels(label,t,camera,hybrid){
 context.fillStyle='#0c2035';context.fillRect(0,0,1536,32);
 context.fillStyle='#e0f3ff';context.font='600 17px sans-serif';
 context.fillText('V9.5 · '+t.toFixed(2)+' s',12,22);
 context.fillText((camera?'Camera '+camera.toUpperCase()+' · ':'')+label,191,22);
 context.fillText('V9.6 · '+t.toFixed(2)+' s',780,22);
 context.fillText(camera?(hybrid?'WebGL2 + Canvas':'Canvas compatibility'):'Episode 01 archive · Canvas',1242,22);
 context.fillStyle='#224767';context.fillRect(767,0,2,464);
}

async function capture(job){
 const camera=job==='Opening'?undefined:job.toLowerCase();
 const parts=camera?riding:opening;
 let views,previous;
 const chunks=[];
 for(const part of parts){
  if(!views||part.bench!==previous){
   stage.replaceChildren();
   const options={bench:part.bench,camera,t:part.from};
   views=await Promise.all([open(options),open({...options,pilot:true})]);
   if(camera)assert(views[0].hybrid===views[1].hybrid,'The two renderer modes differ');
   previous=part.bench;
  }
  const count=Math.round((part.to-part.from)*fps);
  for(let i=0;i<count;i++){
   const t=part.from+i/fps;
   draw(views[0],t,camera,0);
   draw(views[1],t,camera,768);
   labels(part.label,t,camera,views[0].hybrid);
   const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.89));
   assert(jpeg?.size>5000,'Capture produced an empty frame');
   chunks.push(jpeg);
   if(i%10===0)status.textContent=part.label+' · '+i+'/'+count;
  }
 }
 return {
  file:new Blob(chunks,{type:'image/jpeg'}),name:'MDVR-V96-'+job+'.mjpeg',
  note:'Render hoàn tất · '+chunks.length+' khung hình ở '+fps+' fps.'
 };
}

async function regress(){
 const report={camera:{},checks:[],archive:{}};
 const options={bench:'combo',camera:'a',t:214.55};
 const [base,candidate]=await Promise.all([open(options),open({...options,pilot:true})]);
 assert(base.hybrid===candidate.hybrid,'The two renderer modes differ');
 report.renderer=base.hybrid?'WebGL2 + Canvas':'Canvas compatibility';
 const overlaps=(projection)=>projection.revealOverlap.every(value=>value===0);
 for(const view of ['a','b']){
  const samples=[];
  for(const [owner,at] of [['y',215.9],['a',223.4]]){
   const atRelease=at+.29;
   const baseline=base.api.projection(atRelease,view);
   const result=candidate.api.projection(atRelease,view);
   const posed=result.hand[owner];
   const before=candidate.api.projection(at-.47,view);
   const landed=candidate.api.projection(at+.83,view);
   const finished=candidate.api.projection(at+2.58,view);
   assert(posed?.owner===owner&&posed.view===view,'Wrong registered left hand');
   assert(distance(posed.point,result.release)<.001,'Reveal did not originate from the palm');
   assert(distance(posed.rightGrip,baseline.hand[owner].rightGrip)<.001,'Right grip drift');
   assert(same(result.riders,baseline.riders),'Rider or motorcycle projection drift');
   assert(same(result.formation,baseline.formation),'Rider spacing drift');
   assert(overlaps(landed)&&landed.reveal?.transit===1,'Card Reveal obscures a rider after travel');
   assert(before.hand[owner]?.phase==='selection'&&finished.hand[owner]==null,'Selection or recovery is missing');
   assert(distance(posed.point,before.hand[owner].point)>2,'Gesture has no amplitude');
   assert(same(result,candidate.api.projection(atRelease,view)),'Seek result changed');
   if(result.hybrid)assert(result.hybrid.error<.001,'Hybrid projection drift');
   samples.push({owner,t:atRelease,palm:posed.point,release:result.release,rightGrip:posed.rightGrip,
    rightGripOccluded:posed.rightOccluded,overlap:landed.revealOverlap,acting:landed.acting?.expression});
  }
  const atArt=candidate.api.projection(225.55,view);
  assert(atArt.manifestation?.cid===11708,'Unexpected artwork manifestation');
  assert(distance(atArt.manifestation,atArt.manifestation.origin)<.001,'Artwork-origin drift');
  const handtrapAt=candidate.api.projection(223.85,view);
  assert(handtrapAt.acting?.expression==='aggressive'&&handtrapAt.acting.line,'Agoni expression not tied to his dialogue');
  report.camera[view]={samples,artworkOrigin:atArt.manifestation.origin,hybridError:atArt.hybrid?.error??null};
 }
 const {doc}=candidate;
 candidate.api.renderAt(222,'b');
 assert(!doc.getElementById('log').textContent.includes('Destroyed by Ghost Ogre'),'Future event disclosed');
 doc.querySelector('#hand button').click();
 assert(!doc.getElementById('card-info').hidden,'Contextual Card Information did not open');
 candidate.api.renderAt(223.85,'b');
 assert(doc.getElementById('card-info').hidden,'Card Information and Cut-In conflict');
 candidate.api.renderAt(233.3,'b');
 assert(doc.getElementById('log').textContent.includes('Destroyed by Ghost Ogre'),'Ghost Ogre resolution missing');
 report.checks.push('Camera A/B, left-palm release, right-grip and wheel projection, deterministic seeking, artwork origin, contextual inspection and duel history');
 stage.replaceChildren();
 const synchro=await open({bench:'synchro',camera:'a',pilot:true,t:285});
 for(const view of ['a','b']){
  const pose=synchro.api.projection(285.1,view);
  assert(pose.hand.y?.view===view&&pose.acting?.expression==='declaration','Synchro Chant is not staged');
 }
 stage.replaceChildren();
 const battlefield=await open({bench:'battlefield',camera:'a',pilot:true,t:108});
 const rosterA=battlefield.api.projection(108,'a').field;
 const rosterB=battlefield.api.projection(108,'b').field;
 const roster=items=>items.map(({cid,slot})=>({cid,slot}));
 assert(rosterA.length===6&&same(roster(rosterA),roster(rosterB)),'Six-monster battlefield differs by camera');
 report.checks.push('Synchro Chant in A/B and six-monster workshop formation');
 stage.replaceChildren();
 for(const pilot of [false,true]){
  const archive=await open({pilot,t:132.4});
  const {api}=archive;
  const errors=[];
  archive.frame.contentWindow.addEventListener('error',event=>errors.push(event.message));
  const {shots,events,draws,duration,failureAt,resultAt}=api.episode;
  assert(same([shots.length,duration,events.length,draws.length],[126,921.3,17,35]),'Episode ledger totals changed');
  const [meister,scrap]=events.slice(-2);
  assert(meister.cards[0]===22310&&meister.deck===0&&meister.draws===1,'Junk Meister Deck Out order changed');
  assert(scrap.cards[0]===21904&&scrap.deck===0&&scrap.draws===0&&scrap.at<failureAt&&failureAt<resultAt,'Scrap Synchron failure order changed');
  assert(!api.renderAt(scrap.at).failed&&api.renderAt(failureAt+.05).failed,'Failed draw does not match the ledger');
  assert(api.renderAt(resultAt+.05).result,'Final Deck Out not visible in state');
  const from=132;
  api.renderAt(from);
  archive.doc.getElementById('play').click();
  for(let i=0;i<96&&api.clock.time<136;i++)await sleep(125);
  const to=api.clock.time;
  archive.doc.getElementById('play').click();
  assert(to>=136&&errors.length===0,'Live playback failed to cross 02:14');
  report.archive[pilot?'pilot':'baseline']={shots:shots.length,duration,summons:events.length,draws:draws.length,
   meister:meister.at,scrap:scrap.at,failureAt,resultAt,playback:{from,to,errors}};
  archive.frame.remove();
 }
 report.checks.push('Canonical Deck Out and live archive playback across 02:14 in both variants');
 return {file:new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),name:'MDVR-V96-runtime-QA.json',
  note:'Hồi quy runtime đã vượt qua '+report.checks.length+' nhóm kiểm tra.'};
}

async function run(job){
 buttons.forEach(button=>button.disabled=true);
 download.hidden=true;
 status.textContent='Đang tải renderer…';
 try{
  const result=await (job==='QA'?regress():capture(job));
  if(outputUrl)URL.revokeObjectURL(outputUrl);
  outputUrl=URL.createObjectURL(result.file);
  download.href=outputUrl;
  download.download=result.name;
  download.textContent='Tải '+result.name;
  download.hidden=false;
  status.textContent=result.note;
 }catch(error){
  status.textContent=error.message;
  console.error(error);
 }finally{
  stage.replaceChildren();
  buttons.forEach(button=>button.disabled=false);
 }
}

for(const button of buttons)button.addEventListener('click',()=>run(button.dataset.job));
