import {build} from 'esbuild'
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises'
import path from 'node:path'
const dir='build/jade_volume/wardrobe/'
await mkdir(dir+'client',{recursive:true})
const html=await readFile('index.html','utf8')
const head=html.slice(0,html.indexOf('<main>'))
for(const [,file] of head.matchAll(/href="(client\/[\w-]+\.css)"/g))await cp(file,dir+file)
await cp('client/assets',dir+'client/assets',{recursive:true})
await cp('client/three-license.txt',dir+'client/three-license.txt')
await build({entryPoints:['client/wardrobeTrial.ts'],outfile:dir+'trial.js',bundle:true,minify:true,loader:{'.glb':'binary'},
plugins:[{name:'jade-preview',setup(ctx){
ctx.onLoad({filter:/modelWear\.ts$/},async args=>({contents:await readFile(args.path,'utf8')+'\nexport {blade,jewel};',loader:'ts',resolveDir:path.dirname(args.path)}))
ctx.onLoad({filter:/wardrobe(Trial|Scene)\.ts$/},async args=>{
const raw=await readFile(args.path,'utf8')
const contents=args.path.endsWith('Trial.ts')?
raw.replace("location.hash === '#jade'","true").replace('openTrial(0);','prepare().then(()=>openTrial(0));'):
raw.replace('const id = slot * 2',`if(!mage && !overlay && look.sets.every(s=>s>=0&&s<=2) && drawJade(renderer,g,angle,t,contact,look)){
    g.canvas.dataset.jade='true'
    return true
}
delete g.canvas.dataset.jade
const id = slot * 2`).replace("Element('canvas'));","Element('canvas'),640);")
if(contents===raw)throw Error('接入位置有变化')
return {contents:"import {prepare,drawJade} from '../tools/jade/fitting.mjs';\n"+contents,loader:'ts',resolveDir:path.dirname(args.path)}
})
}}]})
await writeFile(dir+'index.html',head.replace(/<title>.*?<\/title>/,'<title>御剑使 · 独立试穿</title>')+'<main><div id="veil"><section></section></div></main><script src="trial.js"></script></html>')
