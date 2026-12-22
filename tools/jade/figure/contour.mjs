// Estimate left/right envelope offsets in original artwork pixels.
// The reference has a graduated opaque background. Discard threshold-sensitive rows.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'

const src='data:image/png;base64,'+fs.readFileSync('docs/art/jade_turnaround.png').toString('base64')
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
    for(const revision of process.argv.includes('r4')?['r4']:['r2','r3']){
        const dir='build/dev16/JV01/'+revision+'/'
        const p=await browser.newPage()
        await p.goto(pathToFileURL(dir+'index.html').href)
        await p.waitForSelector('body[data-loaded]')
        await p.locator('#modes button').nth(2).click()
        const report=[]
        for(const [angle,center,left,right] of [[0,427,50,623],[4,1385,1170,1730],[2,934,624,1094]]){
            await p.locator('nav button').nth(angle).click()
            if(angle===2)await p.locator('#ribbons').check()
            const result=await p.evaluate(async({src,center,left,right})=>{
                function pixels(source){
                    const c=document.createElement('canvas')
                    c.width=source.width
                    c.height=source.height
                    const g=c.getContext('2d')
                    g.drawImage(source,0,0)
                    return g.getImageData(0,0,c.width,c.height).data
                }
                const img=new Image()
                img.src=src
                await img.decode()
                const ref=pixels(img),model=pixels(document.querySelector('canvas'))
                const rows=[]
                for(let y=20;y<=807;y++){
                    function edge(start,end,s,threshold){
                        const bg=(y*1774+start)*4
                        let n=0
                        for(let x=start;x!==end;x+=s){
                            const i=(y*1774+x)*4
                            const diff=Math.max(...[0,1,2].map(k=>Math.abs(ref[bg+k]-ref[i+k])))
                            n=diff>=threshold?n+1:0
                            if(n===3)return x-2*s
                        }
                        return NaN
                    }
                    const line=Math.floor((y+17)*960/887)
                    let a=960,b=-1
                    for(let x=0;x<960;x++)if(model[4*(line*960+x)+3]>=128){
                        a=Math.min(a,x)
                        b=x
                    }
                    if(a>b)continue
                    for(const [start,end,s,x] of [[left,right,1,a],[right,left,-1,b]]){
                        const lo=edge(start,end,s,10),hi=edge(start,end,s,19)
                        if(!(Math.abs(lo-hi)<=4))continue
                        const actual=center+(x+.5-480)*887/960
                        rows.push([y,s,lo,+(actual-lo).toFixed(2)])
                    }
                }
                return rows
            },{src,center,left,right})
            for(const [part,y0,y1] of [['hair',20,244],['face',245,335],['torso',336,530],['hem',531,676],['boots',677,807]]){
                const sample=result.filter(([y])=>y>=y0&&y<=y1)
                const absolute=sample.map(row=>Math.abs(row[3])).sort((a,b)=>a-b)
                const n=absolute.length
                report.push({angle:angle*45,part,n,mae:+(absolute.reduce((a,b)=>a+b,0)/n).toFixed(2),
                    p90:absolute[Math.floor(n*.9)]})
            }
            fs.writeFileSync(dir+'contour_'+angle+'.json',JSON.stringify(result))
        }
        console.log(revision)
        console.table(report)
        fs.writeFileSync(dir+'contour.json',JSON.stringify(report,null,4))
        await p.close()
    }
}finally{await browser.close()}
