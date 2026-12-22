import {chromium} from 'playwright-core'
import {copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir='build/dev16/JV01/a2/'
copyFileSync('tools/jade/study/refit.html',dir+'index.html')
copyFileSync('docs/art/jade_turnaround.png',dir+'reference.png')
const browser=await chromium.launch({channel:'msedge'})
try {
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const visit=()=>page.goto(pathToFileURL(dir+'index.html').href)
    const decode=()=>page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    const click=async(selector,index)=>{
        await page.locator(selector+' button').nth(index).click()
        await decode()
    }
    const shot=async(selector,name)=>page.locator(selector).screenshot({path:dir+name+'.png'})
    for(const width of [1440,390,320]){
        await page.setViewportSize({width,height:860})
        await visit()
        await decode()
        if(width===1440){
            await shot('#compare','profile')
            await shot('main','gallery')
        }
        for(const mode of [0,1]){
            await click('header nav',mode)
            for(const angle of [0,2,1]){
                await click('#angle',angle)
                assert.equal(await page.locator('#current').getAttribute('src'),(mode?'clay':'pose')+'_000'+(angle+1)+'.png')
                assert.equal(await page.locator('#bare').isVisible(),angle===1)
                assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
                if(width===1440&&angle===1&&mode===1)await shot('#compare','profile_clay')
                if(width===1440&&angle===0&&mode===0)await shot('#compare','front')
            }
            await page.locator('input').fill('50')
            assert.equal(await page.locator('#mix').evaluate(el=>el.style.opacity),'0.5')
            await page.locator('input').fill('0')
            for(const revision of [0,1]){
                await click('#version',revision)
                for(const [j,ids] of [[1,2,3,4],[5,6],[7,8,9]].entries()){
                    const card=page.locator('article').nth(j)
                    for(const [i,id] of ids.entries()){
                        await card.locator('button').nth(i).click()
                        await decode()
                        assert.equal(await card.locator('img').getAttribute('src'),
                            (revision?'':'../a1/')+(mode?'clay':'pose')+'_000'+id+'.png')
                        assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
                    }
                }
            }
            if(width===1440){
                await shot('main',mode?'clay_turn':'turn')
                await click('article:first-child nav',1)
                await click('article:nth-child(3) nav',1)
                await shot('main',mode?'clay':'bend')
            }
        }
        await page.locator('summary').click()
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        console.log(width,'ok')
    }
    await page.route('**/pose_0005.png',r=>r.abort())
    await visit()
    assert.equal(await page.locator('.fail:visible').count(),1)
    await click('header nav',1)
    assert.equal(await page.locator('.fail:visible').count(),0)
    assert.deepEqual(errors,[])
}finally{
    await browser.close()
}
