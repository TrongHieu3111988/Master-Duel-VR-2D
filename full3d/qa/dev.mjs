import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {extname,resolve} from 'node:path'
const root=resolve('dist'), port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||5173
createServer(async (req,res)=>{
 try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 const p=resolve(root,'.'+(path==='/'?'/index.html':path))
 if(!p.startsWith(root+'/'))throw Error()
 const file=readFileSync(p)
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.json':'application/json'})[extname(p)]||'application/octet-stream')
 res.end(file)
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'0.0.0.0')
