import {build} from 'esbuild'
import fs from 'node:fs'
const dir='build/jade_volume/'
await build({entryPoints:['tools/jade/volume.mjs'],bundle:true,format:'esm',outfile:dir+'view.js',minify:true})
fs.copyFileSync('node_modules/three/LICENSE',dir+'LICENSE')
fs.writeFileSync(dir+'index.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>青玉白袍 · 御剑使</title>
<style>body{margin:0;background:radial-gradient(ellipse at 50% 40%,#fff9e6,#bfdacd);font:16px system-ui;text-align:center;color:#16453d;min-height:100vh}header{padding:2vh 0;letter-spacing:.25em}main{width:min(100vw,76vh);margin:auto;background:radial-gradient(ellipse 29% 3% at 50% 93%,#4b423680,transparent)}canvas{width:100%;touch-action:none;cursor:grab}button{font:inherit;padding:7px 12px;background:#16453d;color:white;border:none;border-radius:18px;margin:3px}</style>
<header>御剑使　/　青玉白袍　·　分件纹理试作</header><main style="position:relative;overflow:hidden"><img src="../../docs/art/wardrobe_jade_concept.png" style="width:135.417%;height:240.625%;position:absolute;left:-17.708%;top:-15.278%;opacity:0;pointer-events:none;z-index:2"></main><label>叠加原稿 <input type=range value=0></label><br>
${'展示角度 正面 侧面 背面 自动旋转 白模 待机开关 切换佩剑 闭眼检查 另一侧 斜侧 平视检查'.split(' ').map(t=>'<button>'+t+'</button>').join('')}
<script>window.jade='${fs.readFileSync(dir+'jade.glb','base64')}'</script><script type=module>${fs.readFileSync(dir+'view.js','utf8')}</script>`)
