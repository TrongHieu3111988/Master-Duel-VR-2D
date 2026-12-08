const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open}=require('./qa-v94-browser.cjs');
const view={width:1366,height:860};
const report={};
const click=(page,name)=>page.getByRole('button',{name,exact:true}).click({timeout:20000});
const select=(page,name,value)=>page.getByLabel(name,{exact:true}).selectOption(value);
const summary=page=>page.evaluate(()=>MDVRGolden.demoSnapshot());
const field=page=>page.evaluate(()=>({field:MDVRGolden.interactiveField(),engine:MDVRGolden.renderStats()?.renderer}));
const wait=(page,kind)=>page.waitForFunction(kind=>MDVRGolden.demoSnapshot().zones.publicRows.some(row=>row.kind===kind),kind,{timeout:20000});
const capture=(page,dir,name)=>page.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:90});
const drawHash=page=>page.evaluate(()=>{
 const c=document.getElementById('picture'),ctx=c.getContext('2d');
 const bytes=ctx.getImageData(128,68,1280,720).data;
 let hash=2166136261;
 for(let i=0;i<bytes.length;i+=9)hash=Math.imul(hash^bytes[i],16777619);
 return hash>>>0;
});

async function gameplay(browser,dir){
 const {page,errors}=await open(browser,{demo:1,capture:1,quality:'low'},view);
 await click(page,'Baronne de Fleur');
 await page.getByRole('heading',{name:'Baronne de Fleur',exact:true}).waitFor();
 await click(page,'Close Card Information');
 await click(page,'Activate card / Summon');
 await click(page,'Cancel');
 assert.ok((await summary(page)).zones.hand.includes(16386));
 await click(page,'Activate card / Summon');
 await click(page,'Confirm');
 await wait(page,'Hero pose complete');
 const before=await field(page);
 await select(page,'Gameplay camera','b');
 const after=await field(page);
 assert.deepEqual(after.field.map(p=>[p.cid,p.slot]),before.field.map(p=>[p.cid,p.slot]));
 await select(page,'Gameplay camera','a');
 await click(page,'Duel History');
 await capture(page,dir,'V11_Gameplay_Baronne');
 await click(page,'Yukira · Baronne de Fleur');
 await click(page,'Select attack target');
 await select(page,'Target',{label:'Elfnote Regina'});
 await click(page,'Confirm');
 await wait(page,'Destroyed');
 assert.ok((await summary(page)).zones.graveyard.includes(22523));
 assert.equal((await summary(page)).lp.a,7000);

 const sizes=[[1920,1080],[1366,768],[1440,900],[844,390],[880,396],[1024,768]];
 report.viewports=[];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const x=await page.evaluate(()=>{
   const stage=document.querySelector('#stage').getBoundingClientRect(), controls=document.querySelector('#demo-controls').getBoundingClientRect();
   return {overflow:document.documentElement.scrollWidth-innerWidth,
    overlap:Math.max(0,Math.min(stage.right,controls.right)-Math.max(stage.left,controls.left))*
     Math.max(0,Math.min(stage.bottom,controls.bottom)-Math.max(stage.top,controls.top)),stageWidth:stage.width};
  });
  assert.ok(x.overflow<=1&&x.overlap<=1&&x.stageWidth>=340,JSON.stringify({width,height,x}));
  report.viewports.push({width,height,...x});
 }
 await page.setViewportSize({width:844,height:390});
 await capture(page,dir,'V11_Mobile_Layout');
 await page.setViewportSize(view);
 await select(page,'Gameplay mode','canonical');
 await click(page,'Yukira · Elfnote Regina');
 await click(page,'Activate Regina’s effect');await click(page,'Confirm');
 await click(page,'Opponent response / Add Link');await click(page,'Confirm');
 assert.deepEqual((await summary(page)).zones.chain,[22523,11708]);
 await click(page,'Resolve Chain');await click(page,'Confirm');
 await wait(page,'Special Summon from Deck');
 const resolved=await summary(page);
 assert.ok(resolved.zones.graveyard.includes(22523)&&resolved.zones.graveyard.includes(11708));
 assert.ok(resolved.zones.field.includes(22116)&&!resolved.zones.field.includes(22523));
 assert.equal(errors.length,0,errors.join('\n'));
 report.gameplay={before,after,canonical:resolved.zones};
 await page.close();
}

async function holograms(browser,dir){
 const {page,errors}=await open(browser,{lab:'holograms',capture:1,quality:'low'},view);
 const names=['Summon','Hero Pose Appear','Flying Pose Idle','Activate Effect','Attack','Destroyed'];
 const proof=[];
 for(const cid of [13868,16386,8732]){
  await select(page,'Monster',String(cid));
  for(const name of names){
   await click(page,name);await click(page,'Pause');
   const slider=page.getByLabel('Clip timeline',{exact:true});
   const duration=Number(await slider.getAttribute('max'));
   const scrub=seconds=>slider.evaluate((control,value)=>{
    control.value=String(value);control.dispatchEvent(new Event('input',{bubbles:true}));
   },seconds);
   await scrub(duration*.25);
   const a=await drawHash(page);
   await scrub(duration*.67);
   const b=await drawHash(page);
   assert.notEqual(b,a,cid+' '+name);
   if(cid===8732&&name==='Attack')await capture(page,dir,'V11_Trishula_Attack');
   proof.push({cid,clip:name,duration});
  }
 }
 await click(page,'Play complete sequence');
 await select(page,'View','multi');
 await page.waitForFunction(()=>MDVRGolden.interactiveField().length===3);
 assert.equal(errors.length,0,errors.join('\n'));
 report.holograms=proof;
 await page.close();
}

async function character(browser,dir){
 const {page,errors}=await open(browser,{studio:1,episode:1,capture:1,quality:'low'},view);
 const angle=page.getByLabel('Azimuth',{exact:true});
 await angle.selectOption('45');
 await page.locator('#picture[data-directional-frame="y:45"]').waitFor();
 const before=await drawHash(page);
 const clipNow=await page.locator('#seek').inputValue();
 await angle.selectOption('225');
 await page.locator('#picture[data-directional-frame="y:225"]').waitFor();
 const after=await drawHash(page);
 assert.notEqual(after,before);
 assert.equal(await page.locator('#seek').inputValue(),clipNow);
 await capture(page,dir,'V11_Directional_Rider');
 assert.equal(errors.length,0,errors.join('\n'));
 report.directional={preservedTime:clipNow,angles:[45,225]};
 await page.close();
}

(async()=>{
 const dir=path.resolve(process.argv[2]);
 await fs.mkdir(dir,{recursive:true});
 const browser=await launch();
 try{
  await gameplay(browser,dir);
  console.log('PASS gameplay, Canonical scenario and six viewports');
  await holograms(browser,dir);
  console.log('PASS 18 rendered pilot clips and multi-monster field');
  await character(browser,dir);
  console.log('PASS directional rider phase continuity');
  await fs.writeFile(path.join(dir,'QA.json'),JSON.stringify(report,null,2)+'\n');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
