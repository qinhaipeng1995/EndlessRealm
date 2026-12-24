import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {writeFileSync as write} from 'node:fs'
const root='docs/art/jv01_e/charge_r7/'
const browser=await chromium.launch({channel:'msedge'})
try{
    const page=await browser.newPage({viewport:{width:1110,height:920}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(root+'index.html').href,{timeout:120000})
    const count=await page.evaluate(async()=>{
        document.body.classList.add('capture')
        const files=new Set()
        const check=async()=>Promise.all([...document.images].map(async im=>{await im.decode();files.add(im.src)}))
        await check()
        for(const role of document.querySelectorAll('#versions button:not([data-id="full"])')){
            role.click()
            for(const s of document.querySelectorAll('#states button')){
                s.click()
                await check()
            }
        }
        return files.size
    })
    for(const [id,file,width] of [['blade','ready_pair',916],['hero','compare',1150],['mobile','mobile',1180],['locks','clay',1040],['support','support',1150],['walk','steps',1110]]){
        await page.setViewportSize({width,height:920})
        await page.locator('#'+id).screenshot({path:root+file+'.png',timeout:90000})
    }
    await page.evaluate(()=>{document.body.classList.remove('capture');document.querySelector('[data-id="full"]').click()})
    for(const width of [360,390,430]){
        await page.setViewportSize({width,height:844})
        assert(await page.evaluate(()=>document.body.scrollWidth===innerWidth))
    }
    assert.deepEqual(errors,[])
    console.log(count,'images validated; 360,390,430 layouts')
    write('build/dev16/JV01-E02-R7/gallery.json',JSON.stringify({images:count,widths:[360,390,430],errors}))
}finally{await browser.close()}
