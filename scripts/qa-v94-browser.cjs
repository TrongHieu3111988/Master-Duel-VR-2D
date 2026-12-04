const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
 ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const build=path.resolve(__dirname,'../build');
const url='http://mdvr-runtime.local/hd2d/golden.html';
const media=new Map();
const launch=()=>chromium.launch({headless:true,executablePath:process.env.MDVR_CHROMIUM_BIN,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function open(browser,params,viewport={width:1920,height:1080},directory=build,extra={}){
 const page=await browser.newPage({viewport,deviceScaleFactor:1,...extra});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('http://mdvr-runtime.local/**',router=>{
  const p=decodeURIComponent(new URL(router.request().url()).pathname);
  const file=path.join(directory,p,p.endsWith('/')?'index.html':'');
  // Chromium's AAC seek relies on byte ranges. Exercise the same seek path
  // as a static origin instead of always responding with a full 200 body.
  if(/\.m4a$/i.test(file)&&fs.existsSync(file)){
   if(!media.has(file))media.set(file,fs.readFileSync(file));
   const bytes=media.get(file),headers={'accept-ranges':'bytes','content-type':'audio/mp4'};
   const range=router.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
   if(range){
    const from=Number(range[1]),to=range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;
    if(from>to)return router.fulfill({status:416,headers:{...headers,'content-range':`bytes */${bytes.length}`}});
    return router.fulfill({status:206,headers:{...headers,'content-range':`bytes ${from}-${to}/${bytes.length}`},body:bytes.subarray(from,to+1)});
   }
   return router.fulfill({status:200,headers,body:bytes});
  }
  return fs.existsSync(file)?router.fulfill({path:file}):router.fulfill({status:404,body:'Not found'});
 });
 await page.goto(url+'?'+new URLSearchParams(params));
 try{await page.waitForFunction(()=>!!window.MDVRGolden,{},{timeout:45000});}
 catch(e){throw Error(await page.locator('#notice').textContent()+' / '+errors.join(' / '));}
 return {page,errors};
}
const set=(page,t,v)=>page.evaluate(([t,v])=>MDVRGolden.renderAt(t,v),[t,v]);
const projection=(page,t,v)=>page.evaluate(([t,v])=>MDVRGolden.projection(t,v),[t,v]);
module.exports={build,launch,open,set,projection};
