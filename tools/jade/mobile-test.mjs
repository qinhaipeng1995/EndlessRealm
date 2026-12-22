import {build} from 'esbuild'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {measure} from './measure.mjs'
const dir='build/jade_volume/'
const source=fs.readFileSync('tools/jade/volume.mjs','utf8')
const result=await build({stdin:{resolveDir:'tools/jade',contents:source.replace(
    /const data=Uint8Array[\s\S]*?s.add\(h\)/,
    `import {unpackJade} from './mobile.mjs'
    const tex=new Image()
    tex.src='data:image/webp;base64,'+window.jadeTex
    await tex.decode()
    const bytes=Uint8Array.from(atob(window.jade),x=>x.charCodeAt(0))
    const {scene:h,animations}=unpackJade(bytes.buffer,tex)
    s.add(h)`)},bundle:true,minify:true,format:'esm',write:false})
const html=fs.readFileSync(dir+'index.html','utf8')
const from=file=>fs.readFileSync(dir+'mobile/'+file).toString('base64')
fs.writeFileSync(dir+'mobile.html',html.slice(0,html.indexOf('<script>'))+
    `<script>window.jade='${from('jade.bin')}';window.jadeTex='${from('jade.webp')}'</script>
    <script type=module>${result.outputFiles[0].text}</script>`)
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const errors=[]
    const pages=[]
    for(const url of ['index','mobile']){
        const p=await b.newPage({viewport:{width:640,height:720}})
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
        await p.goto(pathToFileURL(dir+url+'.html').href)
        await p.waitForSelector('body[data-tris]',{timeout:10000})
        assert.equal(await p.locator('body').getAttribute('data-rig'),'21/4')
        pages.push(p)
    }
    const stats=await measure(pages[1])
    for(const i of [0,8,2,3,10]){
        const frames=[]
        for(const p of pages){
            await p.bringToFront()
            await p.locator('button').nth(i).click()
            if(i===8)await p.waitForSelector('body[data-blink="1.000"]',{timeout:3000})
            const url=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(document.querySelector('canvas').toDataURL()))))
            frames.push(url)
            if(i===8)await p.locator('button').nth(i).click()
        }
        const report=await pages[1].evaluate(async frames=>{
            const read=async src=>{
                const image=new Image()
                image.src=src
                await image.decode()
                const c=document.createElement('canvas')
                c.width=image.width;c.height=image.height
                const g=c.getContext('2d')
                g.drawImage(image,0,0)
                return g.getImageData(0,0,c.width,c.height).data
            }
            const [a,b]=await Promise.all(frames.map(read))
            let sum=0,count=0,diff=0
            for(let j=0;j<a.length;j+=4){
                if(a[j+3]<128&&b[j+3]<128)continue
                count++
                if((a[j+3]<128)!==(b[j+3]<128))diff++
                for(let k=0;k<3;k++)sum+=Math.abs(a[j+k]-b[j+k])
            }
            return {error:sum/(count*3),iou:1-diff/count}
        },frames)
        stats['pose'+i]=report
        console.log(i,report)
        assert.ok(report.iou>.99&&report.error<6)
        await pages[1].locator('canvas').screenshot({path:dir+'mobile/'+i+'.png'})
    }
    fs.writeFileSync(dir+'mobile/metrics.json',JSON.stringify(stats,null,4))
    assert.deepEqual(errors,[])
}finally{await b.close()}
