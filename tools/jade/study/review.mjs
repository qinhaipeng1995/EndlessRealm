import {chromium} from 'playwright-core'
import {copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/a1/'
copyFileSync('tools/jade/study/review.html',dir+'index.html')
copyFileSync('docs/art/jade_turnaround.png',dir+'reference.png')
const browser=await chromium.launch({channel:'msedge'})
try{
    const page=await browser.newPage()
    const issues=[]
    page.on('pageerror',e=>issues.push(e.message))
    const visit=async()=>page.goto(pathToFileURL(dir+'index.html').href)
    const decode=()=>page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    for(const width of [1240,390,320]){
        await page.setViewportSize({width,height:810})
        await visit()
        await decode()
        if(width===1240)await page.locator('main').screenshot({path:dir+'gallery.png'})
        for(const mode of ['彩模','白模']){
            await page.getByRole('button',{name:mode}).click()
            await decode()
            for(const [j,ids] of [[1,2,3,4],[5,6],[7,8,9]].entries()){
                const card=page.locator('article').nth(j)
                for(const [i,id] of ids.entries()){
                    await card.locator('button').nth(i).click()
                    await decode()
                    assert.equal(await card.locator('img').getAttribute('src'),(mode==='彩模'?'pose':'clay')+'_000'+id+'.png')
                    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1))
                }
            }
            if(width===1240&&mode==='白模'){
                await page.locator('article').first().getByText('侧面',{exact:true}).click()
                await decode()
                await page.locator('main').screenshot({path:dir+'clay.png'})
            }
        }
        for(const idx of [0,2,1]){
            await page.locator('.refnav button').nth(idx).click()
            await decode()
            assert.equal(await page.locator('#neutral').getAttribute('src'),'pose_000'+(idx+1)+'.png')
        }
        if(width===1240)await page.locator('#compare').screenshot({path:dir+'profile.png'})
        await page.locator('input').fill('50')
        assert.equal(await page.locator('#mix').evaluate(el=>el.style.opacity),'0.5')
        await page.locator('summary').first().click()
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        console.log(width,'ok')
    }
    await page.route('**/pose_0005.png',r=>r.abort())
    await visit()
    assert.equal(await page.locator('.fail:visible').count(),1)
    await page.getByRole('button',{name:'白模'}).click()
    await decode()
    assert.equal(await page.locator('.fail:visible').count(),0)
    assert.deepEqual(issues,[])
}finally{await browser.close()}
