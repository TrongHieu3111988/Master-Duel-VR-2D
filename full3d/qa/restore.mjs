import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
for(const path of ['vendor','vendor/addons','vendor/addons/loaders','vendor/addons/utils','art','models'])mkdirSync('dist/'+path,{recursive:true})
for(const part of ['core','module'])copyFileSync('node_modules/three/build/three.'+part+'.min.js','dist/vendor/three.'+part+'.min.js')
copyFileSync('node_modules/three/LICENSE','dist/vendor/THREE-LICENSE')
for(const name of ['loaders/GLTFLoader','utils/BufferGeometryUtils']){
 let code=readFileSync('node_modules/three/examples/jsm/'+name+'.js','utf8').replaceAll("from 'three'","from '../../three.module.min.js'")
 writeFileSync('dist/vendor/addons/'+name+'.js',code)
}
for(const f of ['rajdhani','orbitron']){
 let path='node_modules/@fontsource/'+f
 copyFileSync(path+'/LICENSE','dist/art/'+f+'-OFL.txt')
 let file=f+'-latin-700-normal.woff2'
 copyFileSync(path+'/files/'+file,'dist/art/'+file)
}
