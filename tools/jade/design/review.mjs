import {chromium} from 'playwright-core'
import {copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/b1/'
copyFileSync('tools/jade/design/looks.html',dir+'index.html')
const browser=await chromium.launch({channel:'msedge'})
try{
    const p=await browser.newPage()
    await p.goto(pathToFileURL(dir+'index.html').href)
    await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    for(const width of [1240,390,320]){
        await p.setViewportSize({width,height:830})
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('article')].every(a=>a.scrollHeight<=a.clientHeight+1)))
        if(width===1240)await p.locator('main').screenshot({path:dir+'looks.png'})
        if(width===390)for(let i=0;i<3;i++)await p.locator('article').nth(i).screenshot({path:dir+'b0'+(i+1)+'.png'})
        console.log(width,'ok')
    }
}finally{await browser.close()}
