import {build} from 'esbuild'
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'

const revision=process.argv.includes('r7')?'r7':process.argv.includes('r6')?'r6':process.argv.includes('r5')?'r5':'r4'
const dir='build/dev16/JV01/'+revision+'/wardrobe/'
await mkdir(dir+'client',{recursive:true})
const html=await readFile('index.html','utf8')
const head=html.slice(0,html.indexOf('<main>'))
for(const [,file] of head.matchAll(/href="(client\/[-\w]+\.css)"/g))await cp(file,dir+file)
await cp('client/assets',dir+'client/assets',{recursive:true})
await cp('client/three-license.txt',dir+'client/three-license.txt')
const entryPoints={trial:'client/wardrobeTrial.ts'}
if(revision!=='r4')entryPoints.review='tools/jade/figure/review.mjs'
await build({entryPoints,outdir:dir,bundle:true,minify:true,
    loader:{'.glb':'binary'},define:{JADE_HEAD:String(revision==='r7'),JADE_POSE:String(['r6','r7'].includes(revision)),JADE_FINISH:String(revision!=='r4')},plugins:[{name:'jade-'+revision,setup(ctx){
        ctx.onResolve({filter:/r5\/jade_lite\.glb$/},()=>({path:path.resolve(dir,'../jade_lite.glb')}))
        ctx.onResolve({filter:/r4\/armed\/jade_wear\.glb$/},()=>({path:path.resolve(dir,'../armed/jade_wear.glb')}))
        ctx.onLoad({filter:/modelWear\.ts$/},async args=>({contents:await readFile(args.path,'utf8')+'\nexport {blade};',loader:'ts',resolveDir:path.dirname(args.path)}))
        ctx.onLoad({filter:/wardrobe(Trial|Scene)\.ts$/},async args=>{
            const raw=await readFile(args.path,'utf8')
            const trial=args.path.endsWith('Trial.ts')
            const contents=trial?
                raw.replace("location.hash === '#jade'","true").replace('openTrial(0);','prepare().then(()=>openTrial(0));'):
                raw.replace('const id = slot * 2',`if(!overlay){
                    g.canvas.dataset.sets=look.sets.join(',')
                    if(!mage && look.sets.length===8 && look.sets.every((s,i)=>i===0?s>=0&&s<=2:s===0) && drawFigure(renderer,g,angle,contact,look)){
                        g.canvas.dataset.jade='${revision}'
                        return true
                    }
                    delete g.canvas.dataset.jade
                }
                const id = slot * 2`).replace("Element('canvas'));","Element('canvas'),640);")
            if(!contents.includes(trial?'prepare().then':'drawFigure('))throw Error('试穿入口已变化')
            return {contents:"import {prepare,drawFigure} from '../tools/jade/figure/fitting.mjs';\n"+contents,
                loader:'ts',resolveDir:path.dirname(args.path)}
        })
    }}]})
await writeFile(dir+'index.html',head.replace(/<title>.*?<\/title>/,'<title>青玉白袍 · '+revision.toUpperCase()+' 独立试穿</title>')+
    '<main><div id="veil"><section></section></div></main><script src="trial.js"></script></html>')
if(revision!=='r4'){
    const review=await readFile('tools/jade/figure/review.html','utf8')
    await writeFile(dir+'review.html',review.replaceAll('R5',revision.toUpperCase()))
    await cp('docs/art/jade_turnaround.png',dir+'standing.png')
    await cp('docs/art/wardrobe_jade_concept.png',dir+'sword.png')
}
