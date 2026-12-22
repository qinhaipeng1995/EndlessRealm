import {build} from 'esbuild'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
const polish=process.argv.includes('--polish')
const dir=polish?'build/dev16/JV01/polish/':'build/dev16/JV01/outfits/'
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
    writeFileSync(dir+'original.html',html.replace('<main>','<body class="original"><main>'))
    copyFileSync('tools/jade/polish/review.html',dir+'review.html')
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
