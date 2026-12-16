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
const result=await measure(p)
console.log(result)
fs.writeFileSync(dir+'metrics.json',JSON.stringify(result,null,4))
for(const i of [0,2,3,1,5,7]){
await p.locator('button').nth(i).click()
await p.waitForTimeout(350)
await p.locator('canvas').screenshot({path:dir+i+'.png'})
}
await p.locator('input').evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'))})
if(await p.locator('img').evaluate(el=>!el.naturalWidth||el.style.opacity!=='0.5'))throw Error('叠图失败')
}finally{await b.close()}
