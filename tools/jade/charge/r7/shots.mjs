import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {writeFileSync as write,readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const out='build/dev16/JV01-E02-R7/',art='docs/art/jv01_e/charge_r7/',src='tools/jade/charge/'
const text=p=>read(src+p,'utf8').replaceAll('\r','')
const old=text('../sword/stage.mjs')
const parser=old.slice(old.indexOf('const waiting='),old.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src='../JV01-E02-R5/jade_'").replace('ADVANCED?swordLight','false?swordLight')
const atlas=text('atlas.mjs')
const light=atlas.slice(atlas.indexOf('        const seen=new Set();'),atlas.indexOf('    renderer.setClearColor(0,0);')).trimEnd().slice(0,-1)
const stage=text('stage.mjs').replace('/*MODEL*/',parser).replace('scene.add(item.obj);',light+'\nscene.add(item.obj);')
const bundle=await build({stdin:{contents:stage,resolveDir:process.cwd()+'/'+src},bundle:true,write:false,define:{R4:'true',R5:'true',FINISH:'true'}})
write(out+'r6.js',bundle.outputFiles[0].text)
write(out+'r6.html',text('index.html').replace('src="track.js"','src="../JV01-E02-R5/track.js"').replace('src="study.js"','src="r6.js"'))
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
    const p=await browser.newPage({viewport:{width:390,height:844}})
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(-300))})
    p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-600))})
    for(const [file,plan] of [
        ['index.html',[['strike',17],['ready',13],['carry',3],['follow',22],['recover',27],['side',17,90],['back',14,140],['front',13,0],['clay_side',17,90,true],['clay_back',14,140,true],['clay_front',13,48,true]]],
        ['r6.html',[['r6_strike',17],['r6_ready',13],['r6_back',14,140]]],
        ['index.html?tier=low',[['low',13]]],['index.html?tier=battle',[['battle',13]]]
    ]){
        await p.goto(pathToFileURL(out+file.split('?')[0]).href+(file.includes('?')?'?'+file.split('?')[1]:''),{waitUntil:'commit',timeout:120000})
        await p.waitForSelector('#hero[data-ready]',{timeout:180000})
        for(const [name,t,a=48,clay=false] of plan){
            const url=await p.evaluate(([t,a,clay])=>{
                const button=document.getElementById('white')
                if(clay!==(button.getAttribute('aria-pressed')==='true'))button.click()
                window.pose(t,a)
                return document.getElementById('hero').toDataURL()
            },[t,a,clay])
            write(art+name+'.png',Buffer.from(url.split(',')[1],'base64'))
            console.log(name)
        }
        if(file==='index.html'){
            await p.evaluate(()=>{document.getElementById('white').click();document.getElementById('play').click()})
            await p.waitForFunction(()=>+document.getElementById('hero').dataset.frame!==13,null,{timeout:30000})
            await p.evaluate(()=>window.pose(17,48))
            await p.screenshot({path:art+'phone.png'})
            await p.evaluate(()=>document.getElementById('ruler').click())
            for(const n of [14,17,18,20]){
                const url=await p.evaluate(t=>{
                    window.pose(t,90)
                    return document.getElementById('hero').toDataURL()
                },n)
                write(art+'support_'+n+'.png',Buffer.from(url.split(',')[1],'base64'))
            }
        }
    }
    assert.deepEqual(errors,[])
}finally{await browser.close()}
