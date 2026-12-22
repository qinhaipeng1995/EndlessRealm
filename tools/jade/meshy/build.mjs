import {build} from 'esbuild'
import {copyFileSync} from 'node:fs'
const dir='build/dev16/JV01/m2/'
copyFileSync('tools/jade/meshy/turn.html',dir+'index.html')
await build({entryPoints:['tools/jade/meshy/turn.mjs'],bundle:true,minify:true,
    loader:{'.glb':'binary'},outfile:dir+'turn.js'})
