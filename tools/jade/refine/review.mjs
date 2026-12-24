import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const base='build/dev16/JV01-C2/'
const out=base
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const width=880,height=524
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
    const page=await browser.newPage({viewport:{width:1380,height:910}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    const click=q=>page.locator(q).click()
    const data=()=>page.locator('canvas').evaluate(el=>({...el.dataset}))
    const wait=t=>page.waitForSelector('canvas[data-version="'+t+'"]',{timeout:30000})
    const shot=async name=>{
        await page.locator('img').evaluate(img=>img.decode())
        await page.locator('#pair').screenshot({path:out+name+'.png'})
    }
    const save=(name,src)=>writeFileSync(out+name+'.png',Buffer.from(src.split(',')[1],'base64'))
    await page.goto(pathToFileURL(base+'original.html').href)
    await wait('high')
    await click('button[data-frame="1"]')
    await shot('side')
    await click('#angles button:first-child')
    await shot('front')
    const {frames,steps}=await page.evaluate(({width,height})=>{
        const c=document.createElement('canvas')
        c.width=width
        c.height=height
        const board=document.createElement('canvas')
        board.width=960
        board.height=366
        const ctx=c.getContext('2d')
        const photo=board.getContext('2d')
        photo.fillStyle='#f3ece1'
        photo.fillRect(0,0,board.width,board.height)
        const frame=document.querySelector('#frame')
        const model=document.querySelector('canvas')
        const poses=[51,55,62]
        const frames=[]
        for(let f=49;f<91;f++){
            frame.value=f>=73?f-18:f
            frame.dispatchEvent(new Event('input'))
            ctx.fillStyle='#f3ece1'
            ctx.fillRect(0,0,width,height)
            for(const [k,i] of [2,1].entries()){
                document.querySelector('#angles').children[i].click()
                ctx.drawImage(model,k*440,0,440,524)
                if(k===0&&poses.includes(f))photo.drawImage(model,poses.indexOf(f)*320,0,312,372)
            }
            frames.push(c.toDataURL('image/webp',.94))
        }
        return {frames,steps:board.toDataURL()}
    },{width,height})
    save('steps',steps)
    const takeoff=encode(frames)
    writeFileSync(out+'takeoff.webp',takeoff)
    const duration=await page.evaluate(async src=>{
        const decoder=new ImageDecoder({data:await (await fetch(src)).arrayBuffer(),type:'image/webp'})
        await decoder.tracks.ready
        let ms=0
        for(let j=0;j<decoder.tracks.selectedTrack.frameCount;j++){
            const {image}=await decoder.decode({frameIndex:j})
            ms+=image.duration/1000
            image.close()
        }
        return [decoder.tracks.selectedTrack.frameCount,ms]
    },'data:image/webp;base64,'+takeoff.toString('base64'))
    assert.deepEqual(duration,[42,1750])
    await page.goto(pathToFileURL(base+'index.html').href)
    await wait('high')
    await click('#flight')
    await click('#angles button:nth-child(2)')
    await click('#suits button:nth-child(2)')
    assert.equal((await data()).frame,'62')
    assert.equal((await data()).angle,'45')
    await click('#mix')
    await shot('mixed')
    await click('#slow')
    await click('#launch')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.time>=55)
    await click('#play')
    await click('#slow')
    const grid=await page.evaluate(async()=>{
        const board=document.createElement('canvas')
        board.width=708
        board.height=882
        const ctx=board.getContext('2d')
        ctx.fillStyle='#f2ede4'
        ctx.fillRect(0,0,708,882)
        const model=document.querySelector('canvas')
        for(const [row,key] of ['high','low','battle'].entries()){
            document.getElementById(key).click()
            while(model.dataset.version!==key)await new Promise(r=>requestAnimationFrame(r))
            ctx.textAlign='center'
            ctx.fillStyle='#2a5148'
            ctx.font='bold 23px Microsoft YaHei'
            ctx.fillText(['高清','轻量','战斗试样'][row],354,row*294+32)
            for(const [i,angle] of [0,2,5].entries()){
                document.querySelector('#suits').children[i].click()
                document.querySelector('#angles').children[angle].click()
                document.getElementById(['phase','push','flight'][i]).click()
                ctx.drawImage(model,i*236,24+294*row,236,236*930/780)
            }
        }
        return board.toDataURL()
    })
    save('distance',grid)
    await page.goto(pathToFileURL(base+'review.html').href)
    await page.evaluate(()=>Promise.all([...document.images].map(el=>el.decode())))
    for(const width of [1320,390,320]){
        await page.setViewportSize({width,height:844})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        if(width===390){
            for(const [i,s] of (await page.locator('section').all()).entries())await s.screenshot({path:out+'c0'+(i+1)+'.png'})
        }
    }
    assert.deepEqual(errors,[])
    console.log('PASS',duration)
}finally{await browser.close()}
