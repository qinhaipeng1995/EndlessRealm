import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {liveBuild} from './live-build.mjs';
const src='tools/jade/battle-study/',out='build/dev16/JV01-E/',art='docs/art/jv01_e/';
mkdirSync(art,{recursive:true});
const files=[out+'field.webp',...['jade','cloth_fit'].map(k=>'build/integration_16_0_3/build/mini/wx/'+(k==='jade'?'packs/heroes/assets/'+JSON.parse(readFileSync('build/integration_16_0_3/build/subpackages/qiniu/manifest.json')).jade.path:'assets/cloth_fit.webp')),...[0,1,2,3].map(n=>out+'suit'+n+'.webp')];
for(const w of [192,176])for(let i=0;i<4;i++)files.push(out+'suit'+i+'_'+w+'.webp');
const data=files.map(f=>'data:image/webp;base64,'+readFileSync(f).toString('base64'));
const app=await build({stdin:{contents:readFileSync(src+'review.mjs','utf8')+'\nwindow.orbitProbe='+probe.toString(),resolveDir:process.cwd()+'/'+src},format:'esm',bundle:true,minify:true,write:false});
const live=await liveBuild();
const html=readFileSync(src+'index.html','utf8')
    .replace('/*DATA*/',()=> 'window.pictures='+JSON.stringify(data))
    .replace('/*APP*/',()=>live+';(async()=>{'+app.outputFiles[0].text+'})();');
writeFileSync('docs/jade_battle.html',html);
const browser=await chromium.launch({channel:'msedge'});
try {
    const page=await browser.newPage({viewport:{width:1140,height:956},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
    await page.goto(pathToFileURL('docs/jade_battle.html').href,{timeout:90000});
    await page.waitForSelector('body[data-ready]',{timeout:40000});
    const overlap=await page.evaluate(()=>window.orbitProbe());
    console.log(overlap);
    writeFileSync(out+'eyes.json',JSON.stringify(overlap,null,2));
    for(const [id,mode,t,suit] of [['e01',0,0,0],['e02',1,389,0],['e03',2,0,1],['star',2,1290,2],['wind',2,1900,3],['run',1,0,0]]){
        const views=await page.evaluate(([mode,t,suit])=>{
            window.snap(mode,t,suit);
            const url=c=>c.toDataURL('image/png').split(',')[1];
            const zoom=document.createElement('canvas');
            zoom.width=824;zoom.height=408;
            const g=zoom.getContext('2d');
            g.fillStyle='#fffdf6';
            g.fillRect(0,0,824,408);
            g.drawImage(document.getElementById('oldZoom'),0,0);
            g.drawImage(document.getElementById('newZoom'),416,0);
            return [url(document.getElementById('old')),url(document.getElementById('new')),url(zoom)];
        },[mode,t,suit]);
        if(id==='e02')continue; // 旧稿已退回，保留用户指明的原文件。
        for(const [j,part] of ['old','new','zoom'].entries())
            writeFileSync(art+id+'_'+part+'.png',Buffer.from(views[j],'base64'));
        if(id.startsWith('e'))await page.screenshot({path:art+id+'.png',fullPage:true});
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('#modes button').first().click();
    for(const w of [192,176,208]){
        await page.locator('#density').selectOption(String(w));
        await page.waitForFunction(w=>Number(document.querySelector('#new').dataset.density)===w,w);
        await page.locator('#newZoom').screenshot({path:out+'sample_'+w+'.png'});
    }
    await page.locator('#looks').selectOption('2');
    await page.locator('#flip').click();
    await page.locator('#next').click();
    await page.locator('#play').click();
    await page.waitForFunction(()=>Number(document.querySelector('#slide').value)>90);
    await page.locator('#play').click();
    await page.screenshot({path:out+'mobile.png',fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
    await page.locator('#gear select').first().selectOption('1');
    await page.waitForFunction(()=>document.querySelector('#new').dataset.parts,null,{timeout:120000});
    for(const [slot,part] of ['Sword','Crown','Robe','Trousers','Boots','Necklace','FingerRing','Bracers'].entries()){
        const owner=(slot+1)%4;
        await page.locator('#gear select').nth(slot).selectOption(String(owner-1));
        await page.waitForFunction(([key,owner])=>(JSON.parse(document.querySelector('#new').dataset.parts)[key]??0)===owner,[part,owner],{timeout:20000});
    }
    await page.locator('#modes button').nth(1).click();
    await page.locator('#next').click();
    await page.screenshot({path:out+'custom.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('Review board OK');
}finally{await browser.close()}

function probe(){
    window.snap(0,0,0);
    const c=document.createElement('canvas');
    c.width=c.height=408;
    const g=c.getContext('2d',{willReadFrequently:true});
    const samples=180;
    const counts=[];
    for(const updated of [false,true]){
        let frames=0;
        for(let i=0;i<samples;i++){
            const ms=span*i/samples;
            draw(g,updated,ms,true,true);
            const before=g.getImageData(200,127,30,14).data;
            draw(g,updated,ms,true);
            const after=g.getImageData(200,127,30,14).data;
            if(after.some((v,j)=>Math.abs(v-before[j])>24))frames++;
        }
        counts.push(frames);
    }
    return {samples,old:counts[0],proposal:counts[1]};
}
