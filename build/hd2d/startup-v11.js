(async()=>{
 const body=document.body;
 const params=new URLSearchParams(location.search);
 const tab=params.get('duel')==='1'?'duel':params.get('lab')==='holograms'?'holograms':params.get('lab')==='ui'?'ui':params.get('demo')==='1'?'demo':
  params.get('studio')==='1'?'character':params.get('episode')==='1'?'replay':null;
 const nav=document.getElementById('product-navigation');
 nav.hidden=!tab;
 if(tab){
  body.dataset.v11=tab;
  nav.querySelector('[data-tab="'+tab+'"]')?.setAttribute('aria-current','page');
 }
 const shell=document.getElementById('startup-shell');
 shell.hidden=tab!=='duel'&&tab!=='demo'&&tab!=='ui'&&tab!=='holograms';
 if(tab==='duel')shell.querySelector('h1').textContent='Standard Duel';
 if(tab==='holograms')shell.querySelector('h1').textContent='Hologram Animation Studio';
 if(tab==='ui')shell.querySelector('h1').textContent='UI & Cut-In Studio';
 const notice=document.getElementById('notice');
 const message=document.getElementById('startup-message');
 const retry=document.getElementById('startup-retry');
 retry.onclick=()=>location.reload();
 let watchdog;
 function fail(error){
  notice.hidden=false;
  message.textContent=error+' Use Retry to load the private preview again.';
  retry.hidden=false;
  document.getElementById('startup-heading').textContent='Preview could not start';
 }
 try{
  watchdog=setTimeout(()=>fail('Startup is taking longer than expected.'),42000);
  const {boot}=await import('./golden.mjs');
  await boot();
  body.dataset.startup='ready';
  notice.hidden=true;
  shell.hidden=true;
 }catch(error){
  body.dataset.startup='failed';
  fail(error.message||String(error));
  console.error('Preview startup',error);
 }finally{clearTimeout(watchdog);}
})();
