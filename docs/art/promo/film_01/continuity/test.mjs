import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'msedge',headless:true})
try {
 const p=await b.newPage()
 p.on('pageerror',e=>console.log(e.message))
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}}))
 await p.goto(pathToFileURL('continuity/还我星杖_R2/从这里开始.html').href)
 console.log(await p.evaluate(async()=>{
 let tests=0
 for(let j=0;j<30;j++){
 location.hash=data[j].id;show()
 await Promise.all([...document.querySelectorAll('main img')].map(img=>img.decode()))
 for(const k of data[j].parts){
 tab(k);await document.getElementById('copy').onclick()
 if(!window.copied||window.copied!==data[j].text[k])throw Error(k)
 tests++
 }
 }
 return tests
 }))
 await p.selectOption('#state',{label:'需重做'});await p.reload()
 console.log(await p.inputValue('#state'))
}finally{await b.close()}
