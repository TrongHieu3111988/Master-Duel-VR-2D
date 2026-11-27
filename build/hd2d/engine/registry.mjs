export class AssetRegistry{
 constructor(data){this.data=data;this.cards=new Map(data.cards.map(c=>[c.id,Object.freeze(c)]));this.images=new Map();this.failures=[];this.metadata=new Map();}
 resolve(cid){const c=this.cards.get(Number(cid));if(!c)throw Error('Unregistered card '+cid);return c;}
 async load(loader,readJSON,include=()=>true){
  let tasks=this.data.assets.map(a=>({key:a.key,path:a.path,metadata:a.metadata}));
  for(const c of this.cards.values()){tasks.push({key:'front:'+c.id,path:c.front});if(c.hologram)tasks.push({key:'holo:'+c.id,path:c.hologram});}
  tasks=tasks.filter(({key})=>include(key));
  // Bounded decode queue avoids a single unbounded mobile image burst.
  for(let i=0;i<tasks.length;i+=4)await Promise.all(tasks.slice(i,i+4).map(async a=>{
   try{this.images.set(a.key,await loader(a.path,a.key));if(a.metadata)this.metadata.set(a.key,await readJSON(a.metadata));}
   catch(error){this.failures.push({key:a.key,path:a.path,error:String(error)});}
  }));
  if(!this.images.get('card-back'))throw Error('Card back failed to load');
 }
 image(key){return this.images.get(key);}
 hologram(cid){return this.image('holo:'+cid);}
 front(cid){return this.image('front:'+cid);}
 check(){return {loaded:this.images.size,failures:this.failures,cards:this.cards.size,missingCutouts:this.data.missingCutouts};}
}
