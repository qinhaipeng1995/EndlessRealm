import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:640,height:720}})
p.on('pageerror',console.error)
const dir='build/jade_studio/'
await p.goto(pathToFileURL(dir+'index.html').href)
await p.waitForSelector('body[data-tris]',{timeout:10000})
console.log(await p.locator('body').getAttribute('data-tris'))
for(const i of [6,2,3,1,5,7]){
await p.locator('button').nth(i).click()
await p.waitForTimeout(350)
await p.locator('canvas').screenshot({path:dir+i+'.png'})
}
await p.locator('input').evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'))})
if(await p.locator('img').evaluate(el=>!el.naturalWidth||el.style.opacity!=='0.5'))throw Error('叠图失败')
}finally{await b.close()}
