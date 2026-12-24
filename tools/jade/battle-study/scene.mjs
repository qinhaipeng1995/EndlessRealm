import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MINI} from '../../../build/integration_16_0_3/configs/mini.ts';

const root='build/integration_16_0_3/';
const files=JSON.parse(readFileSync(root+'build/subpackages/qiniu/manifest.json','utf8'));
const textures=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,'packs/'+f.group+'/assets/'+f.path]));
for(const k of MINI.assets){
    const local=root+'build/mini/wx/'+(textures[k]||'assets/'+k+'.webp');
    textures[k]='data:image/webp;base64,'+readFileSync(local).toString('base64');
}
const js=await build({entryPoints:['tools/jade/battle-study/field.mjs'],bundle:true,write:false});
const browser=await chromium.launch({channel:'msedge'});
try{
    const page=await browser.newPage();
    page.on('pageerror',e=>console.error(e.message));
    await page.goto(pathToFileURL(resolve(root+'build/mini/wx/game.json')).href,{timeout:120000});
    await page.addScriptTag({content:js.outputFiles[0].text});
    const data=await page.evaluate(files=>window.field(files),textures);
    writeFileSync('build/dev16/JV01-E/field.webp',Buffer.from(data,'base64'));
}finally{await browser.close()}
