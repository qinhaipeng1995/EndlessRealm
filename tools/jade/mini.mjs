import {build,transform} from 'esbuild'
import {readFile,writeFile,cp,mkdir,stat} from 'node:fs/promises'
import {MUSIC,measure} from '../subpackages.mjs'
import path from 'node:path'
const baseline='build/integration_15_9_1/'
const root='build/jade_volume/mini/'
const files=JSON.parse(await readFile(baseline+'build/subpackages/qiniu/manifest.json','utf8'))
const license=await readFile(baseline+'client/three-license.txt','utf8')
const patches={name:'jade-test',setup(ctx){
    ctx.onLoad({filter:/[\\/]three[\\/]build[\\/]three(\.core|\.module)?\.js$/},async args=>{
        const {code}=await transform(await readFile(args.path,'utf8'),{define:{window:'undefined','document.createElementNS':'unsupportedElement'}})
        return {contents:'function unsupportedElement(){throw Error("宿主不支持页面节点")}\n'+code}
    })
    ctx.onResolve({filter:/tools\/jade\/(native|fitting)\.mjs$/},args=>({path:path.resolve('tools/jade',path.basename(args.path))}))
    ctx.onResolve({filter:/client\/(modelWear|modelParts|tailoring)\.ts$/},args=>({path:path.resolve(baseline,'client',path.basename(args.path))}))
    ctx.onLoad({filter:/(modelWear\.ts|wardrobeScene\.ts|fitting\.(ts|mjs))$/},async args=>{
        const from=await readFile(args.path,'utf8')
        let contents
        if(args.path.endsWith('modelWear.ts'))contents=from+'\nexport {blade,jewel};'
        if(args.path.endsWith('fitting.mjs'))contents=from.replace(/^import (bytes |\{GLTFLoader\}).*$/gm,'').replace(/export async function prepare[\s\S]+?export function installJade/,'export function installJade')
        if(args.path.endsWith('fitting.ts'))contents=`import {requestJade} from '../../tools/jade/native.mjs';\n`+from.replace('const inv = b.inventory;', 'if(!b.isMage)requestJade(this.host);const inv = b.inventory;')
            .replace('const offscreen =', 'const detail=this.host.getSystemInfoSync().pixelRatio>=2?556:384;const offscreen =')
            .replace(/\b288\b/g,'detail')
        if(args.path.endsWith('wardrobeScene.ts'))contents=`import {drawJade,releaseJade} from '../tools/jade/fitting.mjs';\n`+from.replace('const id = slot * 2',`if(!mage && look.sets.every(s=>s>=0&&s<=2)){
                try{if(drawJade(renderer,g,angle,t,contact,look,overlay))return true}catch{releaseJade()}
            }
            const id = slot * 2`)
        return {contents,loader:'ts',resolveDir:path.dirname(args.path)}
    })
}}
await mkdir(root,{recursive:true})
for(const platform of ['wx','tt']){
    const dir=root+platform
    await cp(baseline+'build/mini/'+platform,dir,{recursive:true})
    for(const f of Object.values(files)){
        const p=dir+'/packs/'+f.group+'/assets/'+f.path
        if((await stat(p)).size!==f.bytes)throw Error(p)
    }
    for(const f of ['jade.bin','jade.webp'])await cp('build/jade_volume/mobile/'+f,dir+'/packs/wardrobe/assets/'+f)
    await build({entryPoints:[baseline+'client/mini/start.ts'],plugins:[patches],platform:'neutral',bundle:true,format:'iife',target:'es2018',minify:true,
        charset:'utf8',inject:[baseline+'client/mini/compat.ts'],banner:{js:'/*!\n'+license+'\n*/'},
        define:{HD_PACK:JSON.stringify({base:'',files,music:MUSIC}),AUDIO_PREVIEW:'false',PLATFORM:JSON.stringify(platform),PARTY_URL:JSON.stringify('http://127.0.0.1:4399/party')},
        outfile:dir+'/game.js'})
    await measure(dir)
}
