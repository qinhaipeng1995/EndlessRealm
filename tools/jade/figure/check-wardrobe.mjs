import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const revision=process.argv.includes('r7')?'r7':process.argv.includes('r6')?'r6':process.argv.includes('r5')?'r5':'r4'
const dir='build/dev16/JV01/'+revision+'/wardrobe/'
try{
    for(const [width,height] of [[390,693],[320,568],[390,844]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
        p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,150))})
        const url=pathToFileURL(dir+'index.html').href
        await p.goto(url)
        const model=p.locator('canvas[data-jade='+revision+']')
        await model.waitFor({timeout:12000})
        await p.screenshot({path:dir+height+'.png'})
        assert.equal(await p.locator('.gear-grid > button').count(),13)
        const mode=p.locator('.wear-mode')
        await mode.tap()
        assert.equal(await model.getAttribute('data-view'),'flat')
        await mode.tap()
        assert.equal(await model.getAttribute('data-view'),'model')
        const r=await model.boundingBox()
        const first=await model.screenshot()
        await p.mouse.move(width/2,r.y+r.height*.5)
        await p.mouse.down()
        await p.mouse.move(width/2+64,r.y+r.height*.5,{steps:3})
        await p.mouse.up()
        assert.notDeepEqual(await model.screenshot(),first)
        await p.screenshot({path:dir+height+'-side.png'})
        await p.locator('.gear-grid button').first().tap()
        await p.locator('[data-action=toggle]').tap()
        await p.locator('canvas[data-sets="2,0,0,0,0,0,0,0"]').waitFor({timeout:5000})
        assert.equal(await model.count(),1)
        await p.screenshot({path:dir+height+'-changed.png'})
        if(width===390&&height===693){
            await p.goto(url+'#fallback')
            await p.reload()
            await p.locator('canvas[data-sets="0,0,0,0,0,0,0,0"]').waitFor({timeout:5000})
            assert.equal(await model.count(),0)
            await p.screenshot({path:dir+'fallback.png'})
        }
        assert.deepEqual(errors,[])
        console.log(width,height,'ok')
        await p.close()
    }
}finally{await browser.close()}
