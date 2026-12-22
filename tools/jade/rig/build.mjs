import {build} from 'esbuild'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
const dir='build/dev16/JV01/rig/'
copyFileSync('tools/jade/rig/lab.html',dir+'index.html')
copyFileSync('client/three-license.txt',dir+'three-license.txt')
for(const tier of ['high','low']){
    const encoded=readFileSync(dir+'jade_'+tier+'.glb').toString('base64')
    writeFileSync(dir+'jade_'+tier+'.js','window.'+tier+'="'+encoded+'"')
}
await build({entryPoints:['tools/jade/rig/lab.mjs'],bundle:true,minify:true,outfile:dir+'lab.js'})
