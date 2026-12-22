import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const dir='build/jade_volume/wardrobe/'
try{
for(const [width,height] of [[390,693],[320,568],[390,844]]){
    const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='warning')console.log(e.text().slice(0,140))})
    await p.goto(pathToFileURL(dir+'index.html').href)
    const model=p.locator('canvas[data-jade=true]')
    await model.waitFor({timeout:12000})
    console.log(await model.boundingBox())
    await p.screenshot({path:dir+height+'.png'})
    assert.equal(await p.locator('.gear-grid > button').count(),13)
    const mode=p.locator('.wear-mode')
    await mode.tap()
    assert.equal(await model.getAttribute('data-view'),'flat')
    await mode.tap()
    assert.equal(await model.getAttribute('data-view'),'model')
    const r=await model.boundingBox()
    await p.mouse.move(width/2,r.y+r.height*.5)
    await p.mouse.down()
    await p.mouse.move(width/2+64,r.y+r.height*.5,{steps:3})
    await p.mouse.up()
    await p.screenshot({path:dir+height+'-side.png'})
    await p.locator('.gear-grid button').first().tap()
    await p.locator('[data-action=toggle]').tap()
    assert.ok(await p.locator('.gear-grid').isVisible())
    await p.screenshot({path:dir+height+'-changed.png'})
    assert.equal(await model.getAttribute('data-sets'),'2,0,0,0,0,0,0,0')
    if(height===693){
        await p.emulateMedia({reducedMotion:'no-preference'})
        await p.reload()
        await model.waitFor()
        const first=await model.screenshot()
        await p.waitForTimeout(870)
        const second=await model.screenshot()
        assert.notDeepEqual(first,second)
        await p.screenshot({path:dir+'moving.png'})
    }
    assert.deepEqual(errors,[])
    await p.close()
}
}finally{await b.close()}
