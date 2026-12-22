import {build} from 'esbuild'
import fs from 'node:fs'
const armed=process.argv.includes('armed')
const dir='build/dev16/JV01/'+(process.argv.includes('r4')?'r4/':process.argv.includes('r3')?'r3/':process.argv.includes('r2')?'r2/':'')+(armed?'armed/':'')
const js=await build({entryPoints:['tools/jade/figure/viewer.mjs'],bundle:true,write:false,format:'esm',minify:true})
fs.copyFileSync('node_modules/three/LICENSE',dir+'LICENSE')
fs.copyFileSync(armed?'docs/art/wardrobe_jade_concept.png':'docs/art/jade_turnaround.png',dir+'reference.png')
const glb=fs.readFileSync(dir+'jade_figure.glb')
const data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString())
console.log('triangles',data.meshes.reduce((count,m)=>count+m.primitives.reduce((n,p)=>n+data.accessors[p.indices].count/3,0),0))
fs.writeFileSync(dir+'index.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>青玉白袍 · 御剑使</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#112f2d;color:#fff7e8;font:16px/1.6 system-ui,sans-serif}
main{max-width:1110px;margin:auto;padding:3vh 3vw}header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
h1{font-size:clamp(22px,3vw,34px);margin:3px 0 14px}small,#status{color:#b8d9cf;font-size:13px}
section{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(290px,1fr);gap:3vw;align-items:center}
#frame{position:relative;aspect-ratio:1;overflow:hidden;background:radial-gradient(#ffefe2,#d9ccbf);border-radius:18px;touch-action:none;cursor:grab;user-select:none}
#frame [hidden]{display:none!important}
canvas,#photo,#ref{width:100%;position:absolute;inset:0;pointer-events:none}#ref{width:200%;z-index:2;opacity:0}
nav,#modes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:14px 0}
#modes{grid-template-columns:repeat(3,1fr)}
button{font:inherit;font-size:14px;color:inherit;padding:9px 2px;border:1px solid #48736a;border-radius:8px;background:#173d38;cursor:pointer}
button[aria-pressed=true]{background:#f2d198;color:#1a342d}button:hover{border-color:#ffdc96}
input{accent-color:#ecbb6c;width:100%;margin:8px 0}p{font-size:14px;color:#deeee8}a{color:#efca8f}
details{margin-top:20px}summary{cursor:pointer}#grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;margin:16px 0}
#grid img{display:block;width:100%}footer{font-size:14px;margin-top:15px}
@media(max-width:710px){section{display:block}#grid{grid-template-columns:1fr 1fr}main{padding:12px}
nav,#modes{margin:8px 0}button{padding:6px 2px}.row{margin-top:9px}h1{margin-bottom:8px}}
</style>
<main data-pose="${armed?'armed':'neutral'}"><header><h1>青玉白袍 · 御剑使</h1><small>JV01　/　${armed?'持剑':'造型'}校对</small></header>
<section><div id="frame"><img id="photo" src="view_0.png" alt="Blender 渲染"><img id="ref" src="reference.png" alt="三视图参考"></div>
<aside><div class="row"><strong id="angle">正面　0°</strong><small id="type">载入中</small></div>
<nav aria-label="方向"></nav>
<div id="modes"><button>渲染图</button><button>实时模型</button><button>白模</button></div>
<label id="status" for="mix">原三视图叠加</label><input id="mix" type="range" value="0" min="0" max="100">
<label><input id="lite" type="checkbox" style="width:auto"> 轻量模型</label>
<label><input id="ribbons" type="checkbox" style="width:auto"> 隐藏飘带</label>
<p>横拖人物进入实时转身，按左右键逐面检查。勾选轻量模型可在同一角度检查减面效果。实时材质和光照经过简化。</p>
<small>${armed?'持剑原稿只有正面。其他七面为同一模型转身渲染。':'原稿正侧面省略了飘带。模型保留两条飘带，转身时会出现自然遮挡。'}</small>
</aside></section>
<details open><summary>八个固定机位 · 点击看大图</summary><div id="grid">${Array.from({length:8},(_,i)=>'<a href="view_'+i+'.png"><img alt="'+45*i+'度" src="view_'+i+'.png"></a>').join('')}</div></details>
<footer><a href="reference.png">${armed?'持剑原稿':'原三视图'}</a><a download href="jade_figure.blend">Blender 工程</a><a download href="jade_figure.glb">完整模型</a><a download href="jade_lite.glb">轻量模型</a></footer>
</main><script>window.asset='${glb.toString('base64')}';window.lite='${fs.readFileSync(dir+'jade_lite.glb').toString('base64')}'</script><script type="module">${js.outputFiles[0].text}</script></html>`)
