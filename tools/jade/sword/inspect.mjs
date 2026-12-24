import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const r4=process.argv.includes('--r4')
const r3=r4||process.argv.includes('--r3')
const base=r4?'build/dev16/JV01-D4/':r3?'build/dev16/JV01-D3/':process.argv.includes('--r2')?'build/dev16/JV01-D2/':'build/dev16/JV01-D/'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    const page=await browser.newPage({viewport:{width:1240,height:960},reducedMotion:'reduce'})
    page.on('pageerror',err=>console.log(err.message))
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
    await page.goto(pathToFileURL(base+'index.html').href)
    await page.waitForSelector('[data-suit=original]')
    await page.screenshot({path:base+'desktop.png'})
    const result=await page.evaluate(r3=>{
        const board=document.createElement('canvas')
        board.width=1440
        board.height=r3?1200:960
        const ctx=board.getContext('2d')
        ctx.fillStyle='#f2e9df'
        ctx.fillRect(0,0,board.width,board.height)
        const frame=document.getElementById('time')
        const model=document.querySelector('canvas')
        const rows=r3?[[1,6,14,31.5,33,56,58],[2,6,14,31.5,33,56,58],
            [0,101,104,107,116,122,135],[1,101,104,107,116,122,135],[1,151,164,174,181,194,205]]:
            [0,1,2,7].map(a=>[a,6,20,29,31.5,34,56])
        for(const [j,[a,...times]] of rows.entries()){
            document.getElementById('angles').children[a].click()
            for(const [i,f] of times.entries()){
                frame.value=f
                frame.dispatchEvent(new Event('input'))
                ctx.drawImage(model,i*240,j*240,240,240)
                ctx.fillStyle='#6d563e'
                ctx.fillText(a*45+'° / '+f,i*240+5,j*240+15)
            }
        }
        return board.toDataURL()
    },r3)
    writeFileSync(base+'check.png',Buffer.from(result.split(',')[1],'base64'))
    if(process.argv.includes('--r2')||r3){
        // Draw the same four instants from each real rig using an identical camera.
        let board=null
        for(const [row,folder] of (r4?['JV01-D4','JV01-D3']:r3?['JV01-D3','JV01-D2']:['JV01-D2','JV01-D']).entries()){
            if(row){
                await page.goto(pathToFileURL('build/dev16/'+folder+'/index.html').href)
                await page.waitForSelector('[data-suit=original]')
            }
            board=await page.evaluate(async ({row,board,r3,r4})=>{
                const sheet=document.createElement('canvas')
                sheet.width=1280
                sheet.height=794
                const c=sheet.getContext('2d')
                c.fillStyle='#f5eee5'
                c.fillRect(0,0,sheet.width,sheet.height)
                if(board){
                    const img=new Image()
                    img.src=board
                    await img.decode()
                    c.drawImage(img,0,0)
                }
                const y=row?52:425
                c.fillStyle=row?'#786856':'#16685d'
                c.fillRect(0,y,1280,42)
                c.fillStyle='#ffffff'
                c.font='bold 21px Microsoft YaHei'
                c.fillText(r4?(row?'R3    原版':'R4    精修后'):r3?(row?'R2    原动作':'R3    调整后'):(row?'R1    原动作':'R2    调整后'),24,y+29)
                const time=document.getElementById('time')
                const canvas=document.querySelector('canvas')
                c.fillStyle='#443525'
                c.textAlign='center'
                const shots=r4?[[85,0,'待机 · 正面'],[33,1,'移动斩 · 接触'],[68,0,'受击 · 回防'],[181,1,'御剑 · 接触']]:[[14,2,'持剑跑 · 侧面'],[31.5,0,'移动出剑 · 正面'],[33,2,'过刃 · 侧面'],[58.5,2,'定身斩 · 侧面']]
                for(const [i,[f,a,title]] of shots.entries()){
                    document.getElementById('angles').children[a].click()
                    time.value=f
                    time.dispatchEvent(new Event('input'))
                    c.drawImage(canvas,320*i,y+42,320,320)
                    if(!row)c.fillText(title,160+320*i,35)
                }
                return sheet.toDataURL()
            },{row,board,r3,r4})
        }
        writeFileSync(base+'compare.png',Buffer.from(board.split(',')[1],'base64'))
    }
}finally{await browser.close()}
