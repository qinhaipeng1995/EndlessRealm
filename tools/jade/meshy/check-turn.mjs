import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/m2/'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    await p.goto(pathToFileURL(dir+'index.html').href)
    const canvas=p.locator('canvas')
    for(const width of [1110,390]){
        await p.setViewportSize({width,height:900})
        for(let i=0;i<8;i++){
            await p.locator('button').nth(i).click({timeout:12000})
            await p.evaluate(()=>Promise.all(Array.from(document.images,x=>x.decode())))
            assert.equal(await p.locator('output').innerText(),i*45+'°')
            assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
            if(i===2){
                const before=await canvas.screenshot()
                await p.locator('input').uncheck()
                assert.ok(!before.equals(await canvas.screenshot()))
                await p.locator('input').check()
                await p.locator('section').screenshot({path:dir+'side_'+width+'.png'})
            }
        }
        const box=await canvas.boundingBox()
        await p.mouse.move(box.x+50,box.y+90)
        await p.mouse.down()
        await p.mouse.move(box.x+130,box.y+90)
        await p.mouse.up()
        assert.notEqual(await p.locator('output').innerText(),'315°')
        console.log(width,'ok')
    }
    assert.deepEqual(errors,[])
    await p.setViewportSize({width:1200,height:800})
    await p.evaluate(()=>{
        document.body.style.maxWidth='none'
        document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+
            Array.from({length:8},(_,i)=>'<div>'+45*i+'°<img src="jade_000'+(i+1)+'.png"></div>').join('')+'</div>'
        return Promise.all(Array.from(document.images,x=>x.decode()))
    })
    await p.screenshot({path:dir+'eight.png',fullPage:true})
}finally{await browser.close()}
