import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}}))
 await p.goto(pathToFileURL('还我星杖_R3/导演台.html').href)
 assert.equal(await p.locator('#title').textContent(),'SH02-A　树下熟睡')
 for (const width of [390,1280]){
   await p.setViewportSize({width,height:860})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 console.log(await p.evaluate(async()=>{
   let tests=0
   for(let j=0;j<data.length;j++){
    history.replaceState(null,'','#'+data[j].code);show()
    for(const k of data[j].parts||Object.keys(data[j].texts)){
     tab(k);await $('copy').onclick()
     if(!window.copied||window.copied!==data[j].texts[k])throw Error(k)
     if(k==='失败修正'&&document.querySelectorAll('#pics img').length!==1)throw Error(k)
     if(k.includes('导演稿')&&$('pics').querySelectorAll('img').length!==(data[j].sh==='SH30'?1:(window.copied.match(/@图片/g)||[]).length))throw Error(data[j].code)
     await Promise.all([...document.querySelectorAll('figure img')].map(async x=>{try{await x.decode()}catch{throw Error(decodeURI(x.src))}}))
     tests++
    }
   }
   return tests
 }))
 await p.selectOption('#state',{label:'需重做'})
 await p.fill('#memo','review')
 await p.reload()
 assert.equal(await p.inputValue('#state'),'需重做')
 assert.equal(await p.inputValue('#memo'),'review')
 assert.deepEqual(errors,[]);console.log('OK')
}finally{await b.close()}
