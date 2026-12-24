import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base='build/dev16/JV01-D4/'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1100))})
    await page.goto(pathToFileURL(base+'index.html').href)
    await page.waitForSelector('[data-suit=original]',{timeout:25000})
    const run=async list=>page.evaluate(list=>{
        const sheet=document.createElement('canvas')
        sheet.width=1440
        sheet.height=Math.ceil(list.length/3)*480
        const ctx=sheet.getContext('2d')
        const $=id=>document.getElementById(id)
        const canvas=document.querySelector('canvas')
        ctx.fillStyle='#f3ebe2'
        ctx.fillRect(0,0,sheet.width,sheet.height)
        list.forEach(([view,frame,a],i)=>{
            $(view).click()
            $('angles').children[a].click()
            $('time').value=frame
            $('time').dispatchEvent(new Event('input'))
            ctx.drawImage(canvas,(i%3)*480,Math.floor(i/3)*480,480,480)
        })
        return sheet.toDataURL()
    },list)
    const portrait=await run([['portrait',85,0],['portrait',33,0],['portrait',68,0],
        ['portrait',85,2],['portrait',85,5],['portrait',85,7],['fabric',85,0],['full',33,1],['full',181,1]])
    console.log(errors)
    assert.deepEqual(errors,[])
    writeFileSync(base+'details.png',Buffer.from(portrait.split(',')[1],'base64'))
    for(const [file,list] of [['expressions',[['portrait',85,0],['portrait',33,0],['portrait',68,0]]],
        ['contact',[['full',32,1],['full',33,1],['full',35,1]]]]){
        const strip=await run(list)
        writeFileSync(base+file+'.png',Buffer.from(strip.split(',')[1],'base64'))
    }
    for(const [label,view,f,a] of [['portrait','portrait',85,0],['focus','portrait',33,0],
        ['cloth','fabric',85,0],['locks','portrait',85,5],['hit','full',33,1]]){
        await run([[view,f,a]])
        await page.screenshot({path:base+label+'.png',fullPage:true})
    }
    await page.click('#hit')
    await page.screenshot({path:base+'miss.png',fullPage:true})
    assert.equal(await page.locator('canvas').getAttribute('data-feedback'),'false')
    assert.deepEqual(errors,[])
}finally{await browser.close()}
