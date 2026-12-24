import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
const out='build/dev16/JV01-E02-R7/'
const browser=await chromium.launch({channel:'msedge'})
const errors=[],summary=[]
try{
    for(const [platform,file,armed] of [['wx','review.html',false],['tt','review_tt.html',true]]){
        const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1})
        p.on('pageerror',e=>{console.error(e.message.slice(-300));errors.push(e.message)})
        await p.goto(pathToFileURL(out+file).href+(armed?'':'#original'),{timeout:120000})
        await p.waitForTimeout(2800)
        await p.screenshot({path:out+platform+'_start.png'})
        await p.touchscreen.tap(195,489)
        await p.waitForFunction(()=>window.reviewFrames>2,null,{timeout:60000})
        const c=await p.context().newCDPSession(p)
        for(const [type,x] of [['touchStart',70],['touchMove',128]])
            await c.send('Input.dispatchTouchEvent',{type,touchPoints:[{x,y:716}]})
        await p.waitForFunction(()=>window.lastFrame>=24,null,{timeout:40000})
        await p.screenshot({path:out+platform+'_trial.png'})
        const n=await p.evaluate(()=>window.reviewFrames)
        await p.waitForFunction(v=>window.reviewFrames>=v+12,n,{timeout:60000})
        const sample=await p.evaluate(()=>({armed:window.armed,n:window.lastFrame,frames:window.reviewFrames,storage:localStorage.length}))
        console.log(platform,sample)
        await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        assert.equal(sample.storage,0)
        assert.equal(sample.armed,armed)
        assert.ok(sample.n>=24)
        summary.push({platform,...sample})
        await p.close()
    }
    assert.deepEqual(errors,[])
    write(out+'touch.json',JSON.stringify(summary))
}finally{await browser.close()}
