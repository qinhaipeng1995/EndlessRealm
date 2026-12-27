import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const root='director_r4/还我星杖_R4/'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage()
let errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}}))
await p.goto(pathToFileURL(root+'导演台.html').href)
console.log(errors)
p.setDefaultTimeout(4000)
for(let n=1;n<=7;n++){
let g='G0'+n
await p.locator('nav button').nth(n-1).click()
await p.waitForFunction(g=>document.querySelector('main h1').textContent.includes(g),g)
for(let [m,f] of [['full','整段复制'],['slim','精简执行']]){
await p.locator('[data-mode='+m+']').click()
await p.locator('.copy').click()
assert.equal(await p.evaluate(()=>window.copied),fs.readFileSync(root+'七段制作/'+g+'/'+f+'.txt','utf8').trim())
}
let shots=await p.evaluate(async()=>{
for(let i of document.images)await i.decode()
for(let pre of document.querySelectorAll('details pre')){
await cp(pre.id)
if(window.copied!==pre.textContent)throw Error(pre.id)
}
return document.querySelectorAll('details pre').length})
console.log(g,shots)
}
await p.selectOption('select','2')
await p.reload()
assert.equal(await p.inputValue('select'),'2')
assert.deepEqual(errors,[])
await p.pdf({path:root+'导演分镜册.pdf',preferCSSPageSize:true})
console.log('PASS')
}finally{await b.close()}
