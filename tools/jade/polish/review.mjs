import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/polish/'
const counts=JSON.parse(readFileSync(dir+'assets.json'))
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:1070,height:968}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}})
    const click=q=>page.locator(q).click()
    const wait=t=>page.waitForSelector('canvas[data-version="'+t+'"]',{timeout:20000})
    const state=()=>page.locator('canvas').evaluate(el=>({...el.dataset}))
    const shot=async name=>{
        await page.locator('img').evaluate(el=>el.decode())
        await page.locator('#pair').screenshot({path:dir+name+'.png'})
    }
    for(const entry of ['original','index']){
        await page.goto(pathToFileURL(dir+entry+'.html').href)
        await wait('high')
        if(entry==='original'){
            await click('[data-frame="1"]')
            await shot('base_side')
            await click('#angles button:first-child')
            await shot('base_front')
            await click('#angles button:nth-child(3)')
        }
        for(const tier of ['high','low','battle']){
            await click('#'+tier)
            await wait(tier)
            assert.equal(+(await state()).triangles,counts[entry==='original'?'original':'wind'][tier].active)
            for(const [id,f] of [['phase',55],['push',60],['flight',62]]){
                await click('#'+id)
                assert.equal(+(await state()).frame,f)
            }
            if(entry==='original'&&tier==='battle')await shot('base_battle')
        }
        await click('#slow')
        await click('#play')
        await page.waitForFunction(()=>+document.querySelector('canvas').dataset.frame>=65)
        await click('#play')
        await click('#slow')
        if(entry==='index'){
            await click('#mix')
            await click('#flight')
            await shot('mix_flight')
            await click('#high')
            await wait('high')
            assert.equal(+(await state()).frame,62)
            await shot('mix_flight_high')
        }
        await page.setViewportSize({width:320,height:820})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320)
        await page.setViewportSize({width:1070,height:968})
    }
    await page.goto(pathToFileURL(dir+'review.html').href)
    await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
    for(const width of [1260,390,320]){
        await page.setViewportSize({width,height:844})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        if(width===390){
            for(const [i,section] of (await page.locator('section').all()).entries()){
                await section.screenshot({path:dir+'c0'+(i+1)+'.png'})
            }
        }
    }
    assert.deepEqual(errors,[])
    console.log('PASS original, mixed, playback and review')
}finally{await browser.close()}
