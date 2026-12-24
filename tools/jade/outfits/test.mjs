import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const refine=process.argv.includes('--refine')
const polish=refine||process.argv.includes('--polish')
const dir=refine?'build/dev16/JV01-C2/':polish?'build/dev16/JV01/polish/':'build/dev16/JV01/outfits/'
const counts=JSON.parse(readFileSync(dir+'assets.json'))
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:1340,height:900}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,180))})
    const visit=()=>page.goto(pathToFileURL(dir+'index.html').href)
    const click=q=>page.locator(q.startsWith('[data-frame')?'button'+q:q).click()
    const wait=t=>page.waitForSelector('canvas[data-version="'+t+'"]',{timeout:25000})
    const state=()=>page.locator('canvas').evaluate(el=>({...el.dataset}))
    const shot=async name=>{
        await page.locator('img').evaluate(el=>el.decode())
        await page.locator('#pair').screenshot({path:dir+name+'.png'})
    }
    await visit()
    await wait('high')
    await page.screenshot({path:dir+'desktop.png'})
    for(const tier of polish?['high','battle','low']:['high','low']){
        await click('#'+tier)
        await wait(tier)
        const imgs=[]
        for(const [i,key] of ['wind','star','jade'].entries()){
            await click('#suits button:nth-child('+(i+1)+')')
            if(refine){
                await click('#angles button:first-child')
                await click('[data-frame="13"]')
            }
            await shot(key+'_'+tier)
            const data=await state()
            console.log(key,tier,data)
            assert.equal(+data.triangles,counts[key][tier].active)
            for(const j of [1,2,3,4,5,6,7,8]){
                await click('#angles button:nth-child('+j+')')
                imgs.push(await page.locator('canvas').evaluate(el=>el.toDataURL()))
            }
        }
        const sheet=await page.evaluate(async imgs=>{
            const c=document.createElement('canvas')
            c.width=1248
            c.height=2232
            const ctx=c.getContext('2d')
            ctx.fillStyle='#efe7de'
            ctx.fillRect(0,0,c.width,c.height)
            for(const [i,src] of imgs.entries()){
                const img=new Image()
                img.src=src
                await img.decode()
                ctx.drawImage(img,(i%4)*312,Math.floor(i/4)*372,312,372)
            }
            return c.toDataURL()
        },imgs)
        writeFileSync(dir+tier+'_turn.png',Buffer.from(sheet.split(',')[1],'base64'))
        const front=await page.evaluate(async imgs=>{
            const c=document.createElement('canvas')
            c.width=1260
            c.height=500
            const ctx=c.getContext('2d')
            ctx.fillStyle='#f4ede4'
            ctx.fillRect(0,0,c.width,c.height)
            for(const [i,src] of imgs.entries()){
                const img=new Image()
                img.src=src
                await img.decode()
                ctx.drawImage(img,i*420,0,420,500)
            }
            return c.toDataURL()
        },imgs.filter((_,i)=>i%8===0))
        writeFileSync(dir+tier+'_front.png',Buffer.from(front.split(',')[1],'base64'))
        await click('#reset')
        if(refine)await click('#angles button:first-child')
        await click('#mix')
        await shot('mix_'+tier)
        await click('#bare')
        await shot('bare_'+tier)
        for(let i=0;i<8;i++){
            await click('[data-slot="'+i+'"][data-suit="'+(i%3)+'"]')
            assert.equal(Number((await state()).parts.split(',')[i]),i%3)
        }
    }
    await click('#angles button:nth-child(3)')
    await click('[data-frame="25"]')
    await click('#clay')
    const before=await state()
    await click('#high')
    await wait('high')
    const after=await state()
    for(const k of ['angle','frame','parts'])assert.equal(before[k],after[k])
    await shot('kneel')
    await click('#clay')
    await click('[data-frame="55"]')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.frame>56)
    await click('#play')
    if(refine){
        await click('#angles button:first-child')
        await click('[data-frame="13"]')
    }
    await click('#compare')
    assert.equal(await page.locator('#plate').isVisible(),false)
    await click('#compare')
    for(const width of [390,320]){
        await page.setViewportSize({width,height:844})
        await click('#reset')
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        assert.ok((await page.locator('#frame').boundingBox()).width>180)
        await page.screenshot({path:dir+'width_'+width+'.png',fullPage:true})
    }
    await page.route('**/high.js',r=>r.abort())
    await visit()
    await wait('low')
    assert.match(await page.locator('#status').textContent(),/已切换/)
    assert.deepEqual(errors,[])
    console.log('PASS')
}finally{await browser.close()}
