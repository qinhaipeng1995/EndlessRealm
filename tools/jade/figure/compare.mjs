import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const version=process.argv.includes('r4')?'r4':process.argv.includes('r3')?'r3':'r2'
const previous=version==='r4'?'r3':'r2'
const root='build/dev16/JV01/'+version+'/'
const cards=[
    ['右侧',2,934,625,1094,'profile.png'],
    ['正面',0,427,50,624,'clay_0.png'],
    ['背面',4,1385,1170,1730,'clay_4.png']
]
const panels=cards.map(([name,i,x,left,right,clay])=>`
<section><h2>${name}</h2>
<div class="row">
<figure><figcaption>原三视图</figcaption><div><img alt="${name}原稿" class="source" src="reference.png"
style="left:${(443.5-x)/887*100}%;clip-path:inset(0 ${(1774-right)/17.74}% 0 ${left/17.74}%)"></div></figure>
<figure><figcaption><span>${version.toUpperCase()}</span> · Blender</figcaption><div><img alt="${name}彩色模型" src="view_${i}.png"></div></figure>
<figure><figcaption>实时白模${i===2?' · 已隐藏飘带':''}</figcaption><div><img alt="${name}白模" src="${clay}"></div></figure>
</div></section>`).join('')
fs.writeFileSync(root+'compare.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>青玉白袍 · 三视图校对</title>
<style>
body{margin:0 auto;padding:20px;max-width:1800px;background:#102928;color:#fff6de;font:16px system-ui}
header,.row{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
header{justify-content:space-between}a{color:#f4d599}h1,h2{margin:0}h1{font-size:24px}h2{font-size:20px;padding:12px 0}
nav{display:flex;gap:16px}section{margin:18px auto;background:#1e403e;border-radius:14px;padding:0 16px 16px}
figure{margin:0;flex:1;min-width:0}figcaption{padding-bottom:10px;color:#d9e7dc}
figure div{aspect-ratio:1;overflow:hidden;position:relative;background:#dfd5d0;border-radius:9px}
img{width:100%;display:block}.source{position:absolute;width:200%;top:${16.5/887*100}%}
@media(max-width:800px){body{padding:10px}.row{display:block}figcaption{padding-top:10px}}
</style>
<header><h1>青玉白袍 · 三视图校对</h1><nav><a href="index.html">空手转身</a><a href="armed/index.html">持剑转身</a></nav></header>
${version!=='r2'?`<p><label><input id="prior" type="checkbox"> 回看 ${previous.toUpperCase()} 的彩色模型和白模</label></p>
<script>
document.querySelector('#prior').onchange=event=>{
    const prior=event.target.checked
    for(const img of document.querySelectorAll('figure img:not(.source)')){
        img.src=(prior?'../${previous}/':'')+img.getAttribute('src').split('/').pop()
    }
    for(const tag of document.querySelectorAll('figcaption span'))tag.textContent=prior?'${previous.toUpperCase()}':'${version.toUpperCase()}'
}
</script>`:''}
${panels}</html>`)
if(process.argv.includes('check')){
    const browser=await chromium.launch({channel:'msedge'})
    try{
        for(const width of [390,1620]){
            const p=await browser.newPage({viewport:{width,height:1000}})
            await p.goto(pathToFileURL(root+'compare.html').href)
            if(version!=='r2')for(const prior of [true,false]){
                await p.locator('#prior').setChecked(prior)
                await p.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())))
                if(await p.locator('figcaption span').first().innerText()!==(prior?previous.toUpperCase():version.toUpperCase()))throw Error('版本切换失败')
            }
            if(!await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
                [...document.images].every(i=>i.naturalWidth>0)))throw Error('检查图片完整性或页面宽度')
            if(width>800)for(const [j,[,i]] of cards.entries()){
                await p.locator('section').nth(j).screenshot({path:root+'compare_'+i+'.png'})
            }
            await p.close()
        }
    }finally{await browser.close()}
}
