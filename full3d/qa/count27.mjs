import fs from 'node:fs'
for(const file of process.argv.slice(2)){
 const r=JSON.parse(fs.readFileSync(file)).results
 const metrics={file,n:r.length,idPass:r.filter(x=>x.idBuffer).length}
 for(const k of ['face','artBike','labelBike','shoulder','labelLabel','collapsed','lost']){
  const v=r.map(x=>k==='lost'?x.idBuffer?.fraction||0:x[k])
  metrics[k]=[v.filter(Boolean).length,Math.max(...v)]
 }
 console.log(metrics)
 console.log(r.filter(x=>x.idBuffer?.lost||x.face||x.labelBike||x.labelLabel).slice(0,3).map(x=>[x.angle,x.key,x.i,x.w]))
}
