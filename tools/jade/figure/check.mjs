import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const armed=process.argv.includes('armed')
const dir='build/dev16/JV01/'+(process.argv.includes('r4')?'r4/':process.argv.includes('r3')?'r3/':process.argv.includes('r2')?'r2/':'')+(armed?'armed/':'')
const glb=fs.readFileSync(dir+'jade_figure.glb')
const data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
for(const m of data.materials){
    if(!m.pbrMetallicRoughness.baseColorFactor)assert.ok(['FaceVertex','HairVertex','Catchlight'].includes(m.name),m.name)
}
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    for(const width of [390,1200]){
        const p=await browser.newPage({viewport:{width,height:width===390?760:960}})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
        await p.goto(pathToFileURL(dir+'index.html').href)
        await p.waitForSelector('body[data-loaded]',{timeout:10000})
        const nav=p.locator('nav button')
        const frame=p.locator('#frame')
        const button=p.locator('#modes button')
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.images].every(x=>x.naturalWidth>0)))
        if(width===1200)await p.locator('#grid').screenshot({path:dir+'eight.png'})
        if(width===390)await p.screenshot({path:dir+'phone.png'})
        for(let i=0;i<8;i++){
            await nav.nth(i).click()
            assert.equal(await p.locator('#mix').isEnabled(),armed?i===0:[0,2,4].includes(i))
            assert.equal(await p.locator('#photo').getAttribute('src'),'view_'+i+'.png')
        }
        await nav.nth(0).click()
        await p.locator('#mix').evaluate(e=>{e.value=50;e.dispatchEvent(new Event('input'))})
        assert.equal(await p.locator('#ref').evaluate(e=>e.style.opacity),'0.5')
        for(const [i,cx] of armed?[[0,478]]:[[0,427],[2,934],[4,1385]]){
            await nav.nth(i).click()
            const ref=await p.locator('#ref').boundingBox()
            const f=await frame.boundingBox()
            assert.ok(Math.abs(ref.x-f.x+ref.width*cx/(armed?941:1774)-f.width/2)<.1)
            assert.ok(Math.abs(ref.y-f.y+ref.height*(armed?467.58/1672:427/887)-f.height/2)<.1)
            if(width===1200)await frame.screenshot({path:dir+'overlay_'+i+'.png'})
        }
        await nav.nth(0).click()
        await p.locator('#mix').evaluate(e=>{e.value=0;e.dispatchEvent(new Event('input'))})
        const box=await frame.boundingBox()
        const x=box.x+box.width*.45,y=box.y+box.height*.55
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x+70,y)
        await p.mouse.up()
        assert.match(await p.locator('#angle').innerText(),/自由/)
        assert.equal(await p.locator('#type').innerText(),'实时模型')
        const triangles=Number(await p.locator('body').getAttribute('data-tris'))
        assert.ok(triangles>250000)
        await nav.nth(2).click()
        await button.nth(2).click()
        await p.locator('#ribbons').check()
        assert.ok(Number(await p.locator('body').getAttribute('data-tris'))<triangles-6000)
        if(width===1200){
            await frame.screenshot({path:dir+'profile.png'})
            if(!armed){
                await p.locator('#mix').evaluate(e=>{e.value=50;e.dispatchEvent(new Event('input'))})
                await frame.screenshot({path:dir+'profile_overlay.png'})
                await p.locator('#mix').evaluate(e=>{e.value=0;e.dispatchEvent(new Event('input'))})
            }
        }
        await p.locator('#ribbons').uncheck()
        assert.equal(Number(await p.locator('body').getAttribute('data-tris')),triangles)
        for(const mode of [1,2]){
            await button.nth(mode).click()
            for(const i of [0,2,4,6]){
                await nav.nth(i).click()
                if(width===1200)await frame.screenshot({path:dir+(mode===1?'live_':'clay_')+i+'.png'})
            }
        }
        await button.nth(1).click()
        const stats=[]
        for(const i of width===1200?[0,1,2,3,4,5,6,7]:[0,2]){
            await nav.nth(i).click()
            const result=await p.evaluate(()=>{
                const lite=document.querySelector('#lite')
                const ctx=document.createElement('canvas')
                ctx.width=ctx.height=960
                const g=ctx.getContext('2d',{willReadFrequently:true})
                function sample(){
                    g.clearRect(0,0,960,960)
                    g.drawImage(document.querySelector('canvas'),0,0)
                    return g.getImageData(0,0,960,960).data
                }
                const a=sample()
                lite.click()
                const b=sample()
                let common=0,union=0,error=0
                for(let j=0;j<a.length;j+=4){
                    if(a[j+3]>=128||b[j+3]>=128)union++
                    if(a[j+3]<128||b[j+3]<128)continue
                    common++
                    for(let k=0;k<3;k++)error+=Math.abs(a[j+k]-b[j+k])
                }
                return {iou:common/union,mae:error/common/3,tris:+document.body.dataset.tris}
            })
            stats.push({degrees:i*45,...result})
            if(i===0||i===2)await frame.screenshot({path:dir+'lite_'+i+'.png'})
            await p.locator('#lite').uncheck()
        }
        console.table(stats)
        if(width===1200)fs.writeFileSync(dir+'lite.json',JSON.stringify(stats,null,4))
        assert.ok(stats.every(m=>m.iou>.99&&m.mae<6&&m.tris<100000&&m.tris>0))
        await button.nth(0).click()
        assert.ok(await p.locator('canvas').isHidden())
        assert.deepEqual(errors,[])
        console.log(width,triangles,errors)
        await p.close()
    }
}finally{await browser.close()}
