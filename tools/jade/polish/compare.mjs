import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const base='build/dev16/JV01/'
const out=base+'polish/'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const width=1000,height=632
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
    const page=await browser.newPage({viewport:{width:1500,height:980}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message)})
    page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
    const clips=[]
    for(const key of ['outfits','polish']){
        await page.goto(pathToFileURL(base+key+'/index.html').href)
        await page.waitForSelector('canvas[data-version=high]')
        clips.push(await page.evaluate(()=>{
            if(document.getElementById('play').textContent==='暂停')document.getElementById('play').click()
            const result=[]
            const frame=document.getElementById('frame')
            for(const j of [2,0]){
                document.getElementById('angles').children[j].click()
                const clip=[]
                for(let i=55;i<73;i++){
                    frame.value=i
                    frame.dispatchEvent(new Event('input'))
                    const c=document.querySelector('canvas')
                    clip.push(c.toDataURL())
                }
                result.push(clip)
            }
            return result
        }))
    }
    for(const [j,angle] of ['side','front'].entries()){
        const frames=await page.evaluate(async clips=>{
            const c=document.createElement('canvas')
            c.width=1000
            c.height=632
            const ctx=c.getContext('2d')
            const frames=[]
            for(let i=0;i<18;i++){
                ctx.fillStyle='#f5efe6'
                ctx.fillRect(0,0,1000,632)
                ctx.textAlign='center'
                ctx.fillStyle='#dbd0c4'
                ctx.fillRect(499,22,2,584)
                ctx.fillRect(22,555,956,1)
                for(let k=0;k<2;k++){
                    const x=250+k*500
                    ctx.fillStyle=k?'#175e55':'#716355'
                    ctx.font='bold 23px Microsoft YaHei'
                    ctx.fillText(k?'精修跑步   /   C01 R1':'原跑步   /   B 版',x,44)
                    const img=new Image()
                    img.src=clips[k][i]
                    await img.decode()
                    const glow=ctx.createRadialGradient(x,555,2,x,555,150)
                    glow.addColorStop(0,'rgba(63,36,20,.20)')
                    glow.addColorStop(1,'rgba(63,36,20,0)')
                    ctx.save()
                    ctx.translate(x,555)
                    ctx.scale(1,.075)
                    ctx.translate(-x,-555)
                    ctx.fillStyle=glow
                    ctx.fillRect(x-155,401,310,310)
                    ctx.restore()
                    ctx.drawImage(img,x-240,44,480,572)
                }
                ctx.font='17px Microsoft YaHei'
                ctx.fillStyle='#6b5b49'
                ctx.fillText('同机位  ·  第 '+(55+i)+' 帧  /  24 fps  ·  御剑使独立模型',500,610)
                frames.push(c.toDataURL('image/webp',.935))
            }
            return frames
        },clips.map(pair=>pair[j]))
        const file=out+'run_'+angle+'.webp'
        writeFileSync(file,encode(frames))
        const result=await page.evaluate(async src=>{
            const decoder=new ImageDecoder({data:await (await fetch(src)).arrayBuffer(),type:'image/webp'})
            await decoder.tracks.ready
            let ms=0
            for(let j=0;j<decoder.tracks.selectedTrack.frameCount;j++){
                const {image}=await decoder.decode({frameIndex:j})
                ms+=image.duration/1000
                image.close()
            }
            return [decoder.tracks.selectedTrack.frameCount,ms]
        },'data:image/webp;base64,'+readFileSync(file).toString('base64'))
        console.log(file,result)
        assert.deepEqual(result,[18,750])
    }
    assert.deepEqual(errors,[])
}finally{await browser.close()}
