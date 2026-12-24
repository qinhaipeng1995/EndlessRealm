import {build} from 'esbuild'
import {copyFileSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
const r2=process.argv.includes('--r2')
const r4=process.argv.includes('--r4')
const r3=r4||process.argv.includes('--r3')
const base=r4?'build/dev16/JV01-D4/':r3?'build/dev16/JV01-D3/':r2?'build/dev16/JV01-D2/':'build/dev16/JV01-D/'
for(const key of ['original','wind','star','jade'])for(const tier of ['high','low','battle']){
    const name=base+key+'/jade_'+tier
    if(!existsSync(name+'.glb'))continue
    writeFileSync(name+'.js','window.receiveModel("'+key+'_'+tier+'","'+readFileSync(name+'.glb').toString('base64')+'")')
}
copyFileSync('client/three-license.txt',base+'three-license.txt')
const html=readFileSync('tools/jade/sword/index.html','utf8')
const advanced=html.replace('JV01-D　R1','JV01-D　R3').replaceAll('持剑动作','剑术与觉醒')
    .replace('<button id="clay">','<button id="fx" aria-pressed="true">剑光</button><button id="clay">')
    .replace('max="96"','max="216"').replace('</style>',`
    #moves button:first-child{grid-column:auto}
    #moves{grid-template-columns:repeat(3,1fr)}
    #moves button{text-align:center;padding:5px 2px}
    @media(max-width:850px){h1{font-size:17px}header .row{gap:3px}header button{padding:3px 5px}#moves{grid-template-columns:repeat(4,1fr)}}
    @media(max-width:360px){h1{font-size:15px}#moves button{font-size:12px}}
    #stride{width:100%;margin-top:8px}
    </style>`).replace('<div id="note">','<button id="stride" aria-pressed="false">侧面落脚对照</button><div id="note">')
const finish=advanced.replace('JV01-D　R3','JV01-D　R4').replaceAll('剑术与觉醒','神态与剑术')
    .replace('<nav id="angles"></nav>',`<nav id="angles"></nav>
        <nav id="views"><button id="full" aria-pressed="true">全身</button><button id="portrait" aria-pressed="false">神态</button><button id="fabric" aria-pressed="false">衣料</button><button id="hit" aria-pressed="true">命中反馈</button></nav>
        <div id="detail"></div>`)
    .replace('</style>',`figcaption span{background:#fffbf1e6;border-radius:6px;padding:2px 6px}figcaption{pointer-events:none}
    #views{margin:9px 0 4px}#views button{padding:4px;font-size:13px}#views #hit{flex:1.42}
    #detail{font-size:12px;color:#66503d;text-align:center;min-height:19px;margin-top:5px}
    </style>`)
    .replace('受击为动作示意，不改变伤害或保护规则。','金色接触点为预览示意，未接入伤害判定。')
writeFileSync(base+'index.html',r4?finish:r3?advanced:r2?html.replace('JV01-D　R1','JV01-D　R2'):html)
await build({entryPoints:['tools/jade/sword/stage.mjs'],define:{ADVANCED:String(r3),FINISH:String(r4)},bundle:true,minify:true,outfile:base+'stage.js'})
