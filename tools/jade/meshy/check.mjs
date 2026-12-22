import {chromium} from 'playwright-core'
import {copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/m1/'
copyFileSync('tools/jade/meshy/review.html',dir+'index.html')
copyFileSync('docs/art/jade_turnaround.png',dir+'reference.png')
const browser=await chromium.launch({channel:'msedge'})
try{
    const p=await browser.newPage()
    await p.goto(pathToFileURL(dir+'index.html').href)
    for(const width of [1280,390]){
        await p.setViewportSize({width,height:844})
        for(let i=0;i<8;i++){
            await p.locator('button').nth(i).click()
            await p.evaluate(()=>Promise.all(Array.from(document.images,x=>x.decode())))
            assert.ok(await p.evaluate(n=>document.documentElement.scrollWidth<=innerWidth&&
                document.images.length===4&&Array.from(document.querySelectorAll('main img')).every(x=>x.src.endsWith(n+'.png')),i+1))
        }
    }
    await p.setViewportSize({width:1200,height:800})
    await p.evaluate(()=>{
        document.body.innerHTML='<main style="grid-template-columns:repeat(4,1fr)">'+
            Array.from({length:8},(_,i)=>'<div>'+45*i+'°<img src="silk_000'+(i+1)+'.png"></div>').join('')+'</main>'
        return Promise.all(Array.from(document.images,x=>x.decode()))
    })
    await p.screenshot({path:dir+'eight.png',fullPage:true})
}finally{await browser.close()}
