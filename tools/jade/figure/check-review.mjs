import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const root='build/dev16/JV01/'
const revision=process.argv.includes('r7')?'r7':process.argv.includes('r6')?'r6':'r5'
const dir=root+revision+'/wardrobe/'
function geometry(version,file){
    const buf=fs.readFileSync(root+version+'/'+file)
    const end=20+buf.readUInt32LE(12)
    const json=JSON.parse(buf.subarray(20,end))
    return json.meshes.map(m=>{
        const p=m.primitives[0]
        return [p.indices,p.attributes.POSITION,p.attributes.NORMAL].map(i=>{
            const a=json.accessors[i],v=json.bufferViews[a.bufferView]
            const bytes=a.type==='SCALAR'?2:a.componentType===5122?6:3
            const from=end+8+v.byteOffset+(a.byteOffset||0)
            const raw=Buffer.alloc(bytes*a.count)
            for(let j=0;j<a.count;j++){
                const pos=from+j*(v.byteStride||bytes)
                buf.copy(raw,j*bytes,pos,pos+bytes)
            }
            return raw
        })
    })
}
for(const name of ['armed/jade_wear.glb','jade_lite.glb']){
    assert.deepEqual(geometry(revision,name),geometry(['r6','r7'].includes(revision)?revision+'/source':'r4',name))
}
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    for(const width of [1280,390]){
        const p=await browser.newPage({viewport:{width,height:960}})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
        await p.goto(pathToFileURL(dir+'review.html').href)
        const canvas=p.locator('canvas')
        for(const pose of [0,1,2,3,0]){
            if(pose!==0||await p.locator('body').getAttribute('data-ready')==='3')await p.locator('#poses button').nth(pose).click()
            await p.waitForSelector('body[data-ready="'+pose+'"]',{timeout:8000})
            assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
            if(width===1280)await p.locator('section').screenshot({path:dir+'review_'+pose+'.png'})
        }
        const mix=p.locator('#mix')
        await mix.evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'))})
        assert.equal(await p.locator('#overlay').evaluate(e=>e.style.opacity),'0.5')
        if(width===1280)await p.locator('#preview').screenshot({path:dir+'overlay.png'})
        await p.locator('#angles button').nth(2).click()
        assert.ok(await mix.isDisabled())
        assert.equal(await p.locator('#overlay').evaluate(e=>e.style.opacity),'0')
        await p.locator('#angles button').first().click()
        await mix.evaluate(el=>{el.value=0;el.dispatchEvent(new Event('input'))})
        const first=await canvas.screenshot()
        await p.locator('#pitch').uncheck()
        assert.ok(await mix.isDisabled())
        assert.ok(!first.equals(await canvas.screenshot()))
        if(width===1280){
            for(let i=0;i<8;i++){
                await p.locator('#angles button').nth(i).click()
                await canvas.screenshot({path:dir+'angle_'+i+'.png'})
            }
            await p.locator('#poses button').nth(1).click()
            await p.waitForSelector('body[data-ready="1"]')
            for(let i=0;i<8;i++){
                await p.locator('#angles button').nth(i).click()
                await canvas.screenshot({path:dir+'neutral_'+i+'.png'})
            }
            if(['r6','r7'].includes(revision)){
                await p.locator('#poses button').nth(2).click()
                await p.waitForSelector('body[data-ready="2"]')
                const before=await canvas.screenshot()
                await p.locator('#hide').check()
                assert.ok(!before.equals(await canvas.screenshot()))
                await p.locator('section').screenshot({path:dir+'profile.png'})
            }
        }
        assert.deepEqual(errors,[])
        await p.close()
        console.log(width,'ok')
    }
}finally{await browser.close()}
