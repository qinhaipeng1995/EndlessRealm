// Read the built files verbatim. Only observe canvas calls. Never replace an image or game clock.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {example} from './eq01-scenes.mjs'
import {viewport} from '../client/mini/host.ts'
import assert from 'node:assert/strict'
const root=process.argv[2]?.endsWith('/')?process.argv[2]:''
const fallback=process.argv.includes('--fallback')
const fitting=process.argv.includes('--fit')
const out='build/jv02/'+(root?'public/':'candidate/')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',timeout:180000,args:fitting?['--disable-gpu','--disable-webgl']:['--disable-gpu']})
const errors=[]
try{
    if(!fitting)for(const mode of (fallback?['offline','missing']:['normal']))for(const platform of ['wx','tt'])for(const modeId of [0,1]){
        const rage=modeId===1,job=rage?'血怒战士':'剑士',label=platform+(rage?'_rage':'_sword')
        const folder=root+'build/mini/'+platform+'/'
        const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true})
        p.setDefaultTimeout(180000)
        p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
        const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{left:0,right:390,top:24,bottom:826}}
        const view=viewport({getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56})})
        const battle=example()
        battle.job=job; battle.shield=0;
        if(platform==='wx')battle.inventory.worn.fill(0)
        const value=JSON.stringify({version:1,platform,battle})
        await p.goto(pathToFileURL(folder+'game.json').href,{waitUntil:'domcontentloaded',timeout:240000})
        await p.evaluate(({platform,info,value,view,mode})=>{
            document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>'
            const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
            const storage={['endless-realm.mini.'+platform+'.v1']:value}
            const log=window.log=[]
            window.steps=new Set();window.baseFrames=0
            window.groups=[]
            const paint=ctx.drawImage.bind(ctx)
            ctx.drawImage=(img,...args)=>{
                if(/\/assets\/(hero_moves|hero_states|run_legs)\.webp/.test(img.src))window.baseFrames++
                if(img.width===1280&&img.height===1776){
                    if(args[1]<1200&&args[2]===320){
                        log.push({n:args[0]/320+args[1]/60,face:Math.sign(ctx.getTransform().a),blade:0})
                    }else if(args[1]>=1488)window.steps.add(args[0]/160+(args[1]-1488)/12)
                    else if(args[2]===160)log.at(-1).blade++
                }
                paint(img,...args)
            }
            const host=window[platform]={
                getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56}),
                createCanvas:()=>canvas,createImage:()=>new Image(),
                getStorageSync:k=>storage[k],setStorageSync:(k,v)=>storage[k]=v,
                getNetworkType:o=>o.success({networkType:mode==='offline'?'none':'wifi'}),
                loadSubpackage:o=>{groups.push(o.name);if(mode==='missing'&&o.name==='guide')o.fail();else o.success()},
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
        },{platform,info,value,view,mode})
        await p.addScriptTag({path:folder+'game.js'})
        await p.waitForFunction(()=>!!window.pending,null,{polling:60,timeout:240000})
        await p.evaluate(()=>{step();touch('Start',195,412);touch('End',195,412);step()})
        if(fallback){
            await p.evaluate(()=>{touch('Start',70,634);touch('Move',130,634)})
            for(let i=0;i<6;i++){
                await p.evaluate(()=>{for(let j=0;j<10;j++)step()})
                await p.waitForTimeout(110)
            }
            const result=await p.evaluate(()=>({baseFrames,groups,vanguard:log.length}))
            console.log(platform,mode,result)
            await p.screenshot({path:out+label+'_'+mode+'.png'})
            assert.equal(result.vanguard,0)
            assert.ok(result.baseFrames>15)
            if(mode==='offline')assert.equal(result.groups.length,0)
            else assert(result.groups.includes('guide'))
            await p.close()
            continue
        }
        await p.waitForFunction(()=>step()!=null,null,{polling:100,timeout:240000})
        await p.evaluate(()=>step())
        const report=await p.evaluate(rage=>{
            const frames={},canvas=document.querySelector('canvas'),shots=window.shots={}
            function shot(k,n){
                if(k&&!shots[k]){
                    const frame=shots[k]=canvas.cloneNode(false)
                    frame.getContext('2d').drawImage(canvas,0,0)
                    frames[k]=n
                }
            }
            shot('idle',log.at(-1).n)
            touch('Start',70,634);touch('Move',130,634)
            for(let run=0;run<2;run++){
                if(run){touch('Start',140,634);touch('Move',65,634)}
                for(let i=0;i<115;i++){
                    const n=step()
                    if(i<4 || Math.sign(log.at(-1).face)!==(run?-1:1))continue
                    const key=rage?(n===9?'raise':n===10?'slam':n===17?'lowrun':n===16?'run':'')
                        :(n===12?'run':n===13?'lowrun':n===14?'ready':n===15?'hit':'')
                    if(key)shot((run?'left_':'')+key,n)
                }
                touch('End',run?65:130,634)
            }
            for(let i=0;i<180;i++){
                const n=step()
                if(rage && (n===9||n===10))shot(n===9?'raise':'slam',n)
                if(!rage && (n===3||n===4))shot(n===3?'ready':'hit',n)
            }
            const last=log.length
            window.memory()
            for(let i=0;i<18;i++)step()
            shot('low',-1)
            return {frames,log,steps:[...steps],after:log.length-last}
        },rage)
        const {frames,log,after}=report
        for(const k of Object.keys(frames)){
            await p.evaluate(k=>document.body.replaceChildren(window.shots[k]),k)
            await p.screenshot({path:out+label+'_'+k+'.png',timeout:240000})
        }
        const steps=report.steps
        console.log(label,frames,'steps',steps.length,'after warning',after,'errors',errors)
        write(out+label+'.json',JSON.stringify({frames,steps,log,after}))
        assert.equal(after,0)
        assert.equal(steps.length,12)
        assert(log.every(l=>l.blade===Number(platform==='wx')))
        for(const k of ['idle','run','left_lowrun','low',...(rage?['raise','slam']:['hit','ready'])])assert(k in frames,k)
        await p.close()
    }
    if(!fallback)for(const equipped of [false,true]){
        const page=await browser.newPage({viewport:{width:390,height:780},hasTouch:true})
        page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
        const hero=example()
        hero.shield=0;hero.job=equipped?'血怒战士':'剑士'
        if(!equipped)hero.inventory.worn.fill(0)
        await page.addInitScript(save=>{
            localStorage.setItem('endless-realm.preview.1',save)
            const paint=CanvasRenderingContext2D.prototype.drawImage
            window.parts=[]
            CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
                if(img.width===1280&&img.height===1776)parts.push(args.slice(0,4))
                return paint.call(this,img,...args)
            }
        },JSON.stringify(hero))
        await page.goto(pathToFileURL(root+'index.html').href,{timeout:240000})
        await page.getByText('继续冒险',{exact:true}).first().tap({timeout:180000})
        await page.waitForFunction(()=>window.parts.length>=6,null,{timeout:180000})
        if(fitting){
            await page.locator('#bag').tap({timeout:120000})
            const cell=equipped?11:5
            await page.waitForFunction(cell=>document.querySelector('.gear-model canvas')?.dataset.view==='flat' &&
                window.parts.some(a=>a[2]===320&&a[0]/320+a[1]/60===cell),cell,{timeout:120000})
            await page.screenshot({path:out+'web_fit_'+(equipped?'rage':'sword')+'.png',timeout:90000})
            console.log('web fit',hero.job,'front cell',cell)
            await page.close()
            continue
        }
        await page.keyboard.down('d')
        await page.waitForFunction(()=>window.parts.some(p=>p[1]>=1488),null,{timeout:180000})
        await page.screenshot({path:out+'web_'+(equipped?'gear':'sword')+'.png'})
        await page.keyboard.up('d')
        const parts=await page.evaluate(()=>window.parts)
        assert.equal(parts.some(a=>a[1]>=1200&&a[1]<1488),!equipped)
        console.log('web',equipped?'gear':'sword','OK',parts.length)
        await page.close()
    }
    assert.deepEqual(errors,[])
}finally{await browser.close()}
