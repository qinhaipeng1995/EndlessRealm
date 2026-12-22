import {measure} from './measure.mjs'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:640,height:720}})
p.on('pageerror',console.error)
const dir='build/jade_volume/'
await p.goto(pathToFileURL(dir+'index.html').href)
await p.waitForSelector('body[data-tris]',{timeout:10000})
console.log(await p.locator('body').getAttribute('data-tris'))
console.log('骨架与周期',await p.locator('body').getAttribute('data-rig'))
const result=await measure(p)
console.log(result)
fs.writeFileSync(dir+'metrics.json',JSON.stringify(result,null,4))
const idle=p.locator('button').nth(6)
const pose=()=>p.locator('body').getAttribute('data-motion')
const start=await pose()
await idle.click()
await p.waitForFunction(x=>document.body.dataset.motion!==x,start,{timeout:4000})
await p.waitForTimeout(900)
await p.locator('canvas').screenshot({path:dir+'idle.png'})
await idle.click()
await p.waitForFunction(x=>document.body.dataset.motion===x,start,{timeout:4000})
const blinkButton=p.locator('button').nth(8)
await blinkButton.click()
await p.waitForSelector('body[data-blink="1.000"]',{timeout:4000})
await p.locator('canvas').screenshot({path:dir+'blink.png'})
await blinkButton.click()
await p.waitForSelector('body[data-blink="0.000"]',{timeout:4000})
for(const i of [0,2,3,1,9,10,5,7]){
await p.locator('button').nth(i).click()
await p.waitForTimeout(350)
await p.locator('canvas').screenshot({path:dir+i+'.png'})
}
const group=process.argv[2]||'clay'
for(const i of [2,9,10,3,0]){
    await p.locator('button').nth(i).click()
    await p.waitForTimeout(350)
    await p.locator('canvas').screenshot({path:dir+group+'/'+i+'.png'})
}
await p.locator('button').nth(11).click()
for(const i of [2,9,10,3,0]){
    await p.locator('button').nth(i).click()
    await p.waitForTimeout(350)
    await p.locator('canvas').screenshot({path:dir+'level/'+i+'.png'})
}
await p.locator('input').evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'))})
if(await p.locator('img').evaluate(el=>!el.naturalWidth||el.style.opacity!=='0.5'))throw Error('叠图失败')
}finally{await b.close()}
