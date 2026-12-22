import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01/rig/'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:1190,height:880}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,230))})
    const visit=()=>page.goto(pathToFileURL(dir+'index.html').href)
    const click=q=>page.locator(q).click()
    const wait=t=>page.waitForSelector('canvas[data-version="'+t+'"]',{timeout:13000})
    const shot=async name=>{
        await page.locator('img').evaluate(el=>el.decode())
        await page.locator('#pair').screenshot({path:dir+name+'.png'})
    }
    const sheet=async name=>{
        await page.evaluate(()=>{
            const grid=document.createElement('div')
            grid.id='turntable'
            grid.style.cssText='width:1120px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#f6f3e9'
            document.body.prepend(grid)
            for(const btn of document.querySelectorAll('#angles button')){
                btn.click()
                const item=document.createElement('div')
                item.style.cssText='padding:8px;text-align:center;background:#e3e6db'
                const img=new Image()
                img.src=document.querySelector('canvas').toDataURL()
                item.append(img,document.createTextNode(btn.textContent))
                grid.append(item)
            }
        })
        await page.locator('#turntable').screenshot({path:dir+name+'.png'})
        await page.locator('#turntable').evaluate(el=>el.remove())
    }
    await visit()
    for(const tier of ['high','low']){
        await click('#'+tier)
        await wait(tier)
        console.log(tier,await page.locator('canvas').evaluate(o=>({...o.dataset})))
        await click('#reset')
        assert.equal(await page.locator('canvas').getAttribute('data-clip'),'3')
        if(tier==='high')await sheet('color_turn')
        for(const i of [1,2,3,4,5,6,7,8,9]){
            await click('#views button:nth-child('+i+')')
            if(tier==='high'||[2,5].includes(i))await shot(tier+i)
        }
        await click('#reset')
        await click('#bare')
        assert.equal(await page.locator('canvas').getAttribute('data-parts'),'000000')
        await shot(tier+'Base')
        if(tier==='high')await sheet('base_turn')
        for(let i=1;i<=6;i++)await click('#parts label:nth-child('+i+')')
        assert.equal(await page.locator('canvas').getAttribute('data-parts'),'111111')
        await click('#parts label:nth-child(3)')
        await shot(tier+'Off')
        await click('#wear')
        await click('#clay')
        if(tier==='high')await sheet('clay_turn')
        for(let i=1;i<=8;i++){
            await click('#angles button:nth-child('+i+')')
            assert.equal(await page.locator('canvas').getAttribute('data-angle'),String(45*(i-1)))
        }
        await click('#views button:nth-child(2)')
        await shot(tier+'White')
        await click('#reset')
        await page.locator('#frame').fill('73')
        await click('#reset')
        await page.locator('#frame').fill('59')
        await shot(tier+'Run')
        await click('#play')
        await page.waitForFunction(()=>document.querySelector('canvas').dataset.frame!=='59')
        await click('#play')
        await click('#reset')
    }
    for(const width of [390,320]){
        await page.setViewportSize({width,height:850})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await click('#views button:nth-child(5)')
        await page.screenshot({path:dir+'phone'+width+'.png',fullPage:true})
    }
    assert.deepEqual(errors,[])
    await page.route('**/jade_high.js',r=>r.abort())
    await visit()
    await wait('low')
    assert.match(await page.locator('#status').innerText(),/已切换/)
    console.log('low fallback ok')
    console.log('ok')
}finally{await browser.close()}
