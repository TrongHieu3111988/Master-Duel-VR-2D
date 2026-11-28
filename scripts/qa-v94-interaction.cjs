const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch,open,set,projection}=require('./qa-v94-browser.cjs');

async function main(){
 const browser=await launch();
 try{
  const {page,errors}=await open(browser,{quality:'low'},{width:1280,height:720});
  assert.equal(await page.locator('#menu').isVisible(),true);
  await page.locator('#start').click();await page.waitForFunction(()=>+document.querySelector('#seek').value>214.65);
  await set(page,219.5,'a');
  await page.locator('#settings').click();
  const timeout=page.locator('#inspection-time');
  assert.equal(await timeout.inputValue(),'5');
  await timeout.selectOption('3');
  await page.locator('#settings').click();
  const panel=page.locator('#card-info');
  await page.locator('#hand button').first().click();
  assert.equal(await panel.isVisible(),true);
  const point=await page.locator('#card-heading').boundingBox();
  await page.mouse.move(point.x+point.width*.35,point.y+point.height*.5);await page.mouse.down();
  await page.waitForTimeout(3400);
  assert.equal(await panel.isVisible(),true);
  await page.mouse.up();
  await panel.waitFor({state:'hidden',timeout:5500});
  const sample={};
  for(const camera of ['a','b']){
   const start=await page.evaluate(()=>MDVRGolden.episode.cues.find(c=>c.cid===11708).at+2.15);
   const a=await projection(page,start,camera),b=await projection(page,start+.22,camera);
   const first=a.manifestation;
   assert.ok(first&&first.cid===11708&&first.u<.001);
   assert.ok(Math.hypot(first.x-first.origin.x,first.y-first.origin.y)<.001);
   assert.ok(b.manifestation.height>first.height);
   assert.deepEqual(a.riders,b.riders);
   sample[camera]={origin:first.origin,elapsed:first.u,initialHeight:first.height,nextHeight:b.manifestation.height};
  }
  assert.deepEqual(errors,[]);
  const out=process.env.MDVR_QA_OUTPUT;
  fs.writeFileSync(path.join(out,'interaction-extra.json'),JSON.stringify({
   menuStart:true,threeSecondSetting:true,activePointerHeld:true,artworkOrigin:sample
  },null,2)+'\n');
  console.log(sample);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
