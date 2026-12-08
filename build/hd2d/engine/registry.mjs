export class AssetRegistry{
 constructor(data){
  this.data=data;
  this.cards=new Map(data.cards.map(card=>[card.id,Object.freeze(card)]));
  this.images=new Map();
  this.metadata=new Map();
  this.failed=new Map();
  this.pending=new Map();
  this.queue=[];
  this.running=0;
  this.lazy=false;
  this.tasks=new Map(data.assets.map(asset=>[asset.key,asset]));
  for(const card of this.cards.values()){
   if(card.front)this.tasks.set('front:'+card.id,{key:'front:'+card.id,path:card.front});
   if(card.hologram)this.tasks.set('holo:'+card.id,{key:'holo:'+card.id,path:card.hologram});
  }
 }
 resolve(cid){const c=this.cards.get(Number(cid));if(!c)throw Error('Unregistered card '+cid);return c;}
 configure(loader,readJSON,onChange=()=>{},concurrency=4){
  this.loader=loader;
  this.readJSON=readJSON;
  this.onChange=onChange;
  this.concurrency=concurrency;
 }
 async load(loader,readJSON,include=()=>true){
  this.configure(loader,readJSON);
  await this.request([...this.tasks.keys()].filter(include));
  if(!this.images.get('card-back'))throw Error('Card back failed to load');
 }
 request(keys,{retry=false}={}){
  return Promise.all([...new Set(keys)].map(key=>this.enqueue(key,retry)));
 }
 enqueue(key,retry=false){
  if(this.images.has(key)||!this.tasks.has(key)||!this.loader)return;
  if(this.pending.has(key))return this.pending.get(key);
  if(this.failed.has(key)&&!retry)return;
  const asset=this.tasks.get(key);
  const job=new Promise(resolve=>this.queue.push({asset,resolve}));
  this.pending.set(key,job);
  this.failed.delete(key);
  this.pump();
  return job;
 }
 pump(){
  while(this.running<this.concurrency&&this.queue.length){
   const {asset,resolve}=this.queue.shift();
   this.running++;
   this.loadOne(asset).finally(()=>{
    this.running--;
    this.pending.delete(asset.key);
    resolve();
    this.pump();
    this.onChange(asset.key);
   });
  }
 }
 async loadOne({key,path,metadata}){
  try{
   const image=await this.loader(path,key);
   if(metadata)this.metadata.set(key,await this.readJSON(metadata));
   this.images.set(key,image);
  }catch(error){
   this.failed.set(key,{key,path,error:String(error)});
  }
 }
 retryFailed(){return this.request([...this.failed.keys()],{retry:true});}
 image(key){
  if(this.lazy&&!this.images.has(key))this.enqueue(key);
  return this.images.get(key);
 }
 hologram(cid){return this.image('holo:'+cid);}
 front(cid){return this.image('front:'+cid);}
 check(){return {loaded:this.images.size,pending:this.pending.size,failures:[...this.failed.values()],
  cards:this.cards.size,missingCutouts:this.data.missingCutouts};}
}
