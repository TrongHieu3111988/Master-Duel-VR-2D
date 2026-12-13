// Local testing only. Do not publish the generated third-party tree.
import {env} from './core-env.mjs'
import {mkdir,writeFile,copyFile,readdir} from 'node:fs/promises'
const dest='dist/vendor/mr5/',src='node_modules/ocgcore-wasm/dist/'
await mkdir(dest+'lua/official',{recursive:true})
for(const file of await readdir(src))if(file.endsWith('.js'))await copyFile(src+file,dest+file)
for(const [n,s] of Object.entries(env.scripts))await writeFile(dest+'lua/'+(/^c\d/.test(n)?'official/':'')+n,s)
