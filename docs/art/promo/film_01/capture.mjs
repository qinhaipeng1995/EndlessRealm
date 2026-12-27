import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage({viewport:{width:390,height:693},deviceScaleFactor:2})
p.on('pageerror',e=>console.log(e.message))
await p.goto(pathToFileURL('../../../../build/mini/mini-wx.html').href)
await p.waitForTimeout(1900)
await p.evaluate(()=>{
let c=document.querySelector('canvas'),chunks=[]
let rec=new MediaRecorder(c.captureStream(24),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6500000})
window.done=new Promise(res=>{rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{let r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks))}})
rec.start();setTimeout(()=>rec.stop(),8000)
})
let t=Date.now()
for(let i=0;i<8;i++){
await p.waitForTimeout(Math.max(1,t+[100,950,1550,2400,3400,4750,6200,7750][i]-Date.now()))
if(i===1)await p.mouse.click(285,235)
if(i===2)await p.mouse.click(195,583)
if(i===3){await p.mouse.move(89,555);await p.mouse.down();await p.mouse.move(160,530,{steps:4})}
if(i===5)await p.mouse.up()
await p.screenshot({path:'raw/g'+i+'.png'})
}
fs.writeFileSync('raw/play.webm',Buffer.from(await p.evaluate(()=>window.done),'base64'))
}finally{await b.close()}
