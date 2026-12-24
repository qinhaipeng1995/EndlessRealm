import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const r4=process.argv.includes('--r4')
const r3=r4||process.argv.includes('--r3')
const base=r4?'build/dev16/JV01-D4/':r3?'build/dev16/JV01-D3/':process.argv.includes('--r2')?'build/dev16/JV01-D2/':'build/dev16/JV01-D/'
const out=base
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const width=880,height=440
function u24(n){
    const b=Buffer.alloc(3)
    b.writeUIntLE(n,0,3)
    return b
}
function chunk(key,data){
    const head=Buffer.alloc(8)
    head.write(key)
    head.writeUInt32LE(data.length,4)
    return Buffer.concat([head,data,Buffer.alloc(data.length%2)])
}
function encode(frames){
    const header=Buffer.concat([Buffer.from([2,0,0,0]),u24(width-1),u24(height-1)])
    const chunks=[Buffer.from('WEBP'),chunk('VP8X',header),chunk('ANIM',Buffer.alloc(6))]
    for(const [i,frame] of frames.entries()){
        const length=Math.round((i+1)*1000/24)-Math.round(i*1000/24)
        const meta=Buffer.concat([Buffer.alloc(6),u24(width-1),u24(height-1),u24(length),Buffer.from([2])])
        const data=Buffer.from(frame.split(',')[1],'base64')
        let image
        for(let offset=12;offset+8<=data.length;){
            const size=data.readUInt32LE(offset+4)
            const next=offset+8+size+(size%2)
            if(data.toString('ascii',offset,offset+4)==='VP8 ')image=data.subarray(offset,next)
            offset=next
        }
        assert(image)
        chunks.push(chunk('ANMF',Buffer.concat([meta,image])))
    }
    return chunk('RIFF',Buffer.concat(chunks))
}
try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::ERR_FAILED'))errors.push(m.text().slice(0,160))})
    const open=()=>page.goto(pathToFileURL(base+'index.html').href)
    const click=q=>page.locator(q).click()
    const select=(id,i)=>click('#'+id+' button:nth-child('+(i+1)+')')
    const wait=(suit,tier)=>page.waitForSelector('canvas[data-suit='+suit+'][data-tier='+tier+']',{timeout:40000})
    const go=async f=>page.locator('#time').evaluate((el,n)=>{
        el.value=n
        el.dispatchEvent(new Event('input'))
    },f)
    const state=()=>page.locator('canvas').evaluate(el=>({...el.dataset}))
    await open()
    await wait('original','high')
    if(!process.argv.includes('--test')){
        // Sample both cameras from the GLB at authored times, independent of browser speed.
        const count=r3?216:96
        const frames=await page.evaluate(({width,height,count,r4})=>{
            const board=document.createElement('canvas')
            board.width=width
            board.height=height
            const ctx=board.getContext('2d')
            const model=document.querySelector('canvas')
            const time=document.getElementById('time')
            const results=[]
            for(let f=0;f<count;f++){
                time.value=f
                time.dispatchEvent(new Event('input'))
                ctx.fillStyle='#f3ebe2'
                ctx.fillRect(0,0,width,height)
                for(const [i,view] of (r4?[0,1]:f>=96?[0,1]:[1,2]).entries()){
                    if(r4)document.getElementById(i?'full':'portrait').click()
                    document.getElementById('angles').children[view].click()
                    ctx.drawImage(model,i*440,0,440,440)
                }
                results.push(board.toDataURL('image/webp',.93))
            }
            return results
        },{width,height,count,r4})
        const preview=encode(frames)
        writeFileSync(out+'sword.webp',preview)
        const duration=await page.evaluate(async src=>{
            const decoder=new ImageDecoder({data:await (await fetch(src)).arrayBuffer(),type:'image/webp'})
            await decoder.tracks.ready
            let ms=0
            for(let i=0;i<decoder.tracks.selectedTrack.frameCount;i++){
                const {image}=await decoder.decode({frameIndex:i})
                ms+=image.duration/1000
                image.close()
            }
            return [decoder.tracks.selectedTrack.frameCount,ms]
        },'data:image/webp;base64,'+preview.toString('base64'))
        assert.deepEqual(duration,[count,1000*count/24])
        console.log('DECODED',duration)
    }
    const frames=r3||process.argv.includes('--r2')?[[1,2,14,2],[2,3,32.5,1],[3,5,58.5,2]]:[[1,2,14,7],[2,3,31,1],[3,5,56,2]]
    if(r3)frames.push([4,11,104,1],[5,15,174,0],[6,15,182,1],[7,11,120,1],[8,11,135,2])
    for(const [i,move,f,view] of frames){
        await select('angles',view)
        await select('moves',move)
        await go(f)
        assert.equal(Number((await state()).frame),f)
        await page.screenshot({path:out+'d0'+i+'.png',fullPage:true})
    }
    if(r3){
        await click('#stride')
        await go(8)
        assert.equal((await state()).angle,'90')
        await page.screenshot({path:out+'stride.png',fullPage:true})
        await click('#stride')
        await click('#fx')
        assert.equal(await page.locator('#fx').getAttribute('aria-pressed'),'false')
        await click('#fx')
        for(const [n,last] of [[8,112],[9,128],[10,144],[12,168],[13,192],[14,216]]){
            await select('moves',n)
            await page.waitForSelector('canvas[data-playing=false][data-frame="'+last+'"]')
        }
    }
    await select('moves',1)
    await page.waitForSelector('canvas[data-playing=false][data-frame="6"]')
    await select('moves',4)
    await page.waitForSelector('canvas[data-playing=false][data-frame="48"]')
    await select('moves',3)
    await click('#slow')
    await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.frame)>27)
    await go(31.5)
    await click('#clay')
    await page.screenshot({path:out+'clay.png',fullPage:true})
    await click('#clay')
    for(const [i,key] of ['original','wind','star','jade'].entries()){
        await select('suits',i)
        await wait(key,i===0?'high':'battle')
        for(const [k,tier] of ['high','low','battle'].entries()){
            await select('tiers',k)
            await wait(key,tier)
            const d=await state()
            assert.equal(d.frame,'31.5')
            assert.equal(d.angle,'90')
            assert.equal(d.white,'false')
            assert.equal(d.selected,'3')
            if(r4){
                await click('#portrait')
                assert.equal((await state()).mood,'专注')
                await click('#fabric')
                assert.equal((await state()).focus,'fabric')
                await click('#full')
                assert.equal((await state()).focus,'full')
            }
        }
        console.log('PASS',key)
    }
    for(const width of [320,390,1240]){
        await page.setViewportSize({width,height:860})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    }
    await page.route('**/jade_high.js',r=>r.abort())
    await open()
    await wait('original','low')
    assert.match(await page.locator('#status').textContent(),/已转轻量/)
    assert.deepEqual(errors,[])
    console.log('PASS motion, tiers, mobile and missing high')
}finally{await browser.close()}
