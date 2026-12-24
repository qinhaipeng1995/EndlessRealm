import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {example} from '../../../../build/integration_16_0_17/tests/eq01-scenes.mjs'
import {viewport} from '../../../../build/integration_16_0_17/client/mini/host.ts'
const dir='build/dev16/JV01-E02-R7/',out=dir+'mobile/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
const errors=[]
try{
    for(const platform of ['wx','tt']){
        const folder='build/integration_16_0_17/build/mini/'+platform+'/'
        const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true})
        p.on('pageerror',e=>{console.error(e.message.slice(-350));errors.push(e.message)})
        const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{left:0,right:390,top:24,bottom:826}}
        const view=viewport({getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56})})
        const battle=example()
        battle.shield=0
        if(platform==='wx')battle.inventory.worn.fill(0)
        const value=JSON.stringify({version:1,platform,battle})
        await p.goto(pathToFileURL(folder+'game.json').href,{timeout:90000})
        const atlas='data:image/webp;base64,'+read(dir+'jade_82.webp').toString('base64')
        await p.evaluate(({platform,info,value,view,atlas})=>{
            document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>'
            const canvas=document.querySelector('canvas')
            const storage={['endless-realm.mini.'+platform+'.v1']:value}
            let current
            const log=window.log=[]
            window.r7world=(x,y,h,face,clock,phase,angle)=>current={x,y,h,face,clock,phase,angle}
            window.r7draw=(n,armed,g,phase,ready,arc)=>{
                const {a,b,c,d,e,f}=g.getTransform()
                log.push({...current,n,armed,phase,ready,arc,transform:[a,b,c,d,e,f]})
            }
            const host=window[platform]={
                getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56}),
                createCanvas:()=>canvas,createImage:()=>{
                    const img=new Image(),set=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src').set
                    Object.defineProperty(img,'src',{set(url){set.call(img,url.includes('assets/jade_')?atlas:url)}})
                    return img
                },
                getStorageSync:k=>storage[k],setStorageSync:(k,v)=>storage[k]=v,
                getNetworkType:o=>o.success({networkType:'wifi'}),loadSubpackage:o=>o.success(),
                onMemoryWarning:fn=>window.memory=fn,
                createInnerAudioContext:()=>({play(){},stop(){},destroy(){}})
            }
            const handlers={}
            for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])
                host['on'+name]=fn=>handlers[name]=fn
            window.requestAnimationFrame=fn=>window.pending=fn
            let now=100
            window.step=()=>{const fn=window.pending;window.pending=null;fn?.(now+=17);return log.at(-1)?.n}
            window.touch=(kind,x,y)=>handlers['Touch'+kind]({changedTouches:[{identifier:7,clientX:view.x+x*view.scale,clientY:view.y+y*view.scale}]})
        },{platform,info,value,view,atlas})
        await p.addScriptTag({path:dir+platform+'.js'})
        await p.waitForFunction(()=>!!window.pending,null,{polling:60,timeout:90000})
        await p.evaluate(()=>{step();touch('Start',195,412);touch('End',195,412);step()})
        await p.waitForFunction(()=>step()!=null,null,{polling:100,timeout:90000})
        await p.evaluate(()=>{while(window.log.at(-1).clock<32)step()})
        const screen=name=>p.screenshot({path:out+platform+'_'+name+'.png',timeout:90000})
        await screen('idle')
        const report=await p.evaluate(()=>{
            const shots={},copies=window.copies={},canvas=document.querySelector('canvas')
            function shot(k,n){
                if(!k||shots[k]!==undefined)return
                const copy=copies[k]=canvas.cloneNode(false)
                copy.getContext('2d').drawImage(canvas,0,0)
                shots[k]=n
            }
            touch('Start',70,634);touch('Move',130,634)
            for(let i=0;i<98;i++){
                const n=step()
                shot(n===29?'run':n>=48&&n<60?'hit':n>=36&&n<48?'ready':n>=60?'recover':'',n)
                if(n>=24)shot('walk_'+n%12,n)
            }
            touch('End',130,634)
            touch('Start',140,634);touch('Move',65,634)
            for(let i=0;i<82;i++){
                const n=step()
                if(log.at(-1)?.face<0&&i>7)shot(n>=48&&n<60?'left_hit':n>=36&&n<48?'left_ready':n>=24&&n<36?'left':'',n)
            }
            touch('End',65,634)
            for(let i=0;i<28;i++)step()
            const last=log.length
            window.memory()
            for(let i=0;i<18;i++)step()
            return {frames:shots,log,after:log.length-last}
        })
        await screen('low')
        for(const name of Object.keys(report.frames)){
            await p.evaluate(k=>document.body.replaceChildren(copies[k]),name)
            await screen(name)
        }
        console.log(platform,report.frames,report.after,report.log.length)
        write(out+platform+'.json',JSON.stringify(report))
        await p.close()
    }
    assert.deepEqual(errors,[])
}finally{await browser.close()}
