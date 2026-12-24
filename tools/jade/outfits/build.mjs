import {build} from 'esbuild'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
const refine=process.argv.includes('--refine')
const polish=refine||process.argv.includes('--polish')
const dir=refine?'build/dev16/JV01-C2/':polish?'build/dev16/JV01/polish/':'build/dev16/JV01/outfits/'
let html=readFileSync('tools/jade/outfits/lab.html','utf8')
if(polish){
    html=html.replace('B01–03　独立模型验收','C01–03 R1　动态审稿')
        .replace('御剑使 · 八槽试穿','御剑使 · 跑步精修')
        .replace('<article>','<article><nav style="margin-bottom:10px"><a href="original.html">青玉白袍</a><a href="index.html">三套混搭</a><a href="review.html">新旧跑步对比</a></nav>')
        .replace('</style>', 'a{color:#1e6157;text-underline-offset:4px}body.original section{grid-template-columns:1fr}body.original main{max-width:1100px}body.original aside{display:none}</style>')
        .replace('轻量</button>','轻量</button><button id="battle">战斗</button>')
        .replace('<small role="status"',`<nav id="rates"><button id="slow">半速</button><button id="phase">落脚</button><button id="push">蹬地</button><button id="flight">腾空</button></nav>
<footer>JV01-C01 跑步 · C02 材质与轮廓 · C03 战斗减面　/　独立试样，未接入游戏</footer>
<small role="status"`)
    if(refine){
        html=html.replace('C01–03 R1','C01–03 R2').replace('新旧跑步对比','审稿总览')
            .replace('<main>','<main data-refine>')
            .replace('id="phase"','id="launch">起跑</button><button id="phase"')
            .replace('上衣包含肩饰、腰扣和双飘带。','切换整套保留动作和朝向。')
            .replace('min="1" max="73"','min="1" max="73" step="0.5"')
            .replace('</style>','#rates button{padding:3px}#frameText{width:76px}#frame{min-width:0}</style>')
    }
    writeFileSync(dir+'original.html',html.replace(/<main(.*?)>/,'<body class="original"><main$1>'))
    copyFileSync(refine?'tools/jade/refine/review.html':'tools/jade/polish/review.html',dir+'review.html')
}
writeFileSync(dir+'index.html',html)
copyFileSync('client/three-license.txt',dir+'three-license.txt')
for(const tier of polish?['high','low','battle']:['high','low']){
    const encoded=['wind','star','jade'].map(k=>readFileSync(dir+k+'/jade_'+tier+'.glb').toString('base64'))
    writeFileSync(dir+tier+'.js','window.'+tier+'='+JSON.stringify(encoded))
    if(polish){
        const raw=readFileSync(dir+'original/jade_'+tier+'.glb').toString('base64')
        writeFileSync(dir+'original/'+tier+'.js','window.'+tier+'='+JSON.stringify([raw]))
    }
}
await build({entryPoints:['tools/jade/outfits/lab.mjs'],bundle:true,minify:true,outfile:dir+'lab.js'})
