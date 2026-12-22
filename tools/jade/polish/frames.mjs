import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
const parent='build/dev16/JV01/'
const dest=parent+'polish/'
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:1480,height:940}})
    page.on('pageerror',err=>console.log(err.message))
    for(const key of process.argv.slice(2)){
        if(!['outfits','polish'].includes(key))throw Error(key)
        await page.goto(pathToFileURL(parent+key+'/index.html').href)
        await page.waitForSelector('canvas[data-version="high"]')
        for(const [id,views] of [['stride',[90,0]],['turn',[45,135]]]){
            const img=await page.evaluate(async views=>{
                const c=document.createElement('canvas')
                c.width=1400
                c.height=670
                const ctx=c.getContext('2d')
                ctx.fillStyle='#f2ebe2'
                ctx.fillRect(0,0,c.width,c.height)
                const frame=document.getElementById('frame')
                for(const [k,angle] of views.entries()){
                    document.getElementById('angles').children[angle/45].click()
                    for(const [i,f] of [55,57,59,62,64,67,71].entries()){
                        frame.value=f
                        frame.dispatchEvent(new Event('input'))
                        const canvas=document.querySelector('canvas')
                        ctx.drawImage(canvas,i*200-34,k*335,268,320)
                        ctx.fillStyle='#dac6ad'
                        ctx.fillRect(i*200,285.62+k*335,200,1)
                        ctx.fillStyle='#775037'
                        ctx.font='15px sans-serif'
                        ctx.fillText(angle+'°   /   '+f,i*200+60,k*335+317)
                    }
                }
                return c.toDataURL()
            },views)
            writeFileSync(dest+key+'_'+id+'.png',Buffer.from(img.split(',')[1],'base64'))
        }
    }
}finally{await browser.close()}
