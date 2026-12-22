import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

import {Battle} from '../../build/integration_15_9_1/shared/battle.ts'
const bag=new Battle()
Object.assign(bag,{started:true,level:23,job:'御剑使',shield:5000})
Object.assign(bag.inventory,{gold:3000,stones:120,next:22})
for(let id=1;id<=21;id++){
    bag.inventory.items.push({id,slot:(id-1)%8,set:id<=8?0:2,quality:id===1?5:3,level:18,plus:0,fail:0,affix:'attack',amount:1,enchant:null})
    if(id<=8)bag.inventory.worn[id-1]=id
}
const root='build/jade_volume/mini/'
const glb=fs.readFileSync('build/jade_volume/jade.glb')
const scene=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
const triangleCount=scene.meshes.reduce((sum,m)=>sum+scene.accessors[m.primitives[0].indices].count/3,0)
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
for(const platform of ['wx','tt']){
    const dir=root+platform+'/'
    assert.doesNotMatch(fs.readFileSync(dir+'game.js','utf8'),/\b(document|window|localStorage|structuredClone)\b/)
    const data=fs.readFileSync(dir+'packs/wardrobe/assets/jade.bin','base64')
    for(const mode of ['normal','missing','damaged']){
        const p=await b.newPage({viewport:{width:390,height:693}})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,400))})
        const allowed=new Set(fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')))
        await p.route('**/*',route=>{
            const url=new URL(route.request().url())
            const file=url.pathname.slice(1)
            if(url.origin!=='https://jade.test'||!allowed.has(file)){
                console.log('missing',file)
                return route.abort()
            }
            return route.fulfill({path:dir+file})
        })
        await p.goto('https://jade.test/game.json')
        await p.evaluate(({platform,value,data,mode})=>{
            document.body.innerHTML='<canvas style="position:fixed;inset:0;width:390px;height:693px"></canvas>'
            const canvas=document.querySelector('canvas')
            const ctx=canvas.getContext('2d')
            const original=ctx.fillText.bind(ctx)
            window.labels=[]
            ctx.fillText=(s,...rest)=>{labels.push(s);original(s,...rest)}
            const key='endless-realm.mini.'+platform+'.v1'
            const storage={[key]:value}
            const handlers={},warnings=[]
            let time=0,step
            window.calls=0
            window.reads=0
            window.warn=()=>warnings.forEach(fn=>fn())
            window.frame=()=>{labels.length=0;calls=0;step?.(time+=50)}
            window.fire=(x,y,event='TouchStart')=>{
                handlers[event]({changedTouches:[{identifier:5,clientX:x,clientY:y}]})
                frame()
            }
            window.requestAnimationFrame=fn=>{step=fn;window.loaded=true}
            const host=window[platform]={
                createCanvas:()=>canvas,
                createOffscreenCanvas(){
                    const c=document.createElement('canvas')
                    window.surface=c; const gl=c.getContext('webgl2',{alpha:true,antialias:true})
                    const draw=gl.drawElements.bind(gl)
                    gl.drawElements=(m,n,...rest)=>{calls+=n/3;return draw(m,n,...rest)}
                    return c
                },
                createImage:()=>new Image(),
                getSystemInfoSync:()=>({windowWidth:390,windowHeight:693,pixelRatio:platform==='wx'?2:1}),
                getStorageSync:k=>storage[k],
                setStorageSync:(k,v)=>storage[k]=v,
                onMemoryWarning:fn=>warnings.push(fn),
                loadSubpackage({name,success,fail}){if(mode==='missing'||name!=='wardrobe')fail();else success()},
                getFileSystemManager:()=>({readFileSync(path){
                    if(!path.endsWith('jade.bin'))throw Error('unavailable')
                    reads++
                    return mode==='damaged'?new ArrayBuffer(16):Uint8Array.from(atob(data),s=>s.charCodeAt(0)).buffer
                }})
            }
            for(const id of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])host['on'+id]=fn=>handlers[id]=fn
        },{platform,value:JSON.stringify({version:1,platform,battle:bag}),data,mode})
        await p.addScriptTag({path:dir+'game.js'})
        await p.waitForFunction(()=>window.loaded,null,{polling:50,timeout:12000})
        await p.evaluate(()=>{frame();frame();fire(195,412);frame();fire(345,103);frame();if(labels.some(t=>String(t).includes('套装  ')))fire(366,496)})
        if(mode!=='missing')await p.waitForFunction(()=>window.reads>0,null,{polling:50,timeout:6000}).catch(()=>{})
        const state=await p.evaluate(()=>{frame();return {calls,reads,side:surface.width,labels:labels.slice(-6)}})
        console.log(platform,mode,state,errors)
        await p.screenshot({path:root+platform+'-'+mode+'.png'})
        assert.ok(state.calls>0)
        if(mode==='normal'){
            assert.equal(state.calls,triangleCount)
            assert.equal(state.side,platform==='wx'?556:384)
            await p.evaluate(()=>{fire(182,173);fire(223,173,'TouchMove');fire(223,173,'TouchEnd');frame()})
            await p.screenshot({path:root+platform+'-side.png'})
            await p.evaluate(()=>{fire(348,30);frame()})
            assert.equal(await p.evaluate(()=>calls),0)
            await p.evaluate(()=>{fire(348,30);frame()})
            assert.equal(await p.evaluate(()=>calls),state.calls)
            await p.evaluate(()=>{warn();frame()})
            assert.ok(await p.evaluate(()=>calls>0&&calls!==0))
            assert.notEqual(await p.evaluate(()=>calls),state.calls)
        }else assert.notEqual(state.calls,triangleCount)
        assert.deepEqual(errors,[])
        await p.close()
    }
}
}finally{await b.close()}
