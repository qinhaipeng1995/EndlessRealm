import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';
const out='build/dev16/JV01-E02-R3/';
const src='tools/jade/charge/';
const original=readFileSync('tools/jade/sword/stage.mjs','utf8');
const parser=original.slice(original.indexOf('const waiting='),original.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src='jade_'")
    .replace('ADVANCED?swordLight','false?swordLight');
const code=readFileSync(src+'stage.mjs','utf8').replace('/*MODEL*/',parser).replace('model.obj.updateMatrixWorld(true);',`
    const pony=model.obj.getObjectByName('Ponytail');
    if(!pony.userData.base)pony.userData.base=pony.quaternion.clone();
    pony.quaternion.copy(pony.userData.base);
    pony.rotateY((window.roll||0)*Math.PI/180);
    model.obj.updateMatrixWorld(true);`);
await build({stdin:{contents:code,resolveDir:process.cwd()+'/'+src},outfile:out+'angles.js',bundle:true,minify:true,define:{FINISH:'true'}});
writeFileSync(out+'angles.html',readFileSync(out+'index.html','utf8').replace('study.js','angles.js'));
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try{
    const page=await browser.newPage({viewport:{width:1080,height:650}});
    await page.goto(pathToFileURL(out+'angles.html').href,{waitUntil:'commit'});
    await page.waitForSelector('#hero[data-ready]',{timeout:120000});
    await page.evaluate(()=>{
        const grid=document.createElement('div');
        grid.style='position:absolute;left:0;top:0;z-index:99;display:grid;grid-template-columns:repeat(3,355px);background:white';
        document.body.append(grid);
        for(const a of [0,18,32,-18,-32,-48]){
            const w=document.createElement('div');
            const c=document.createElement('canvas');
            c.style='width:355px;height:278px';
            c.width=355;c.height=278;
            window.roll=a;
            window.pose(17,48);
            c.getContext('2d').drawImage(document.querySelector('#hero'),40,45,560,440,0,0,355,278);
            w.append(String(a),c);
            grid.append(w);
        }
    });
    await page.screenshot({path:out+'angles.png',timeout:90000});
}finally{await browser.close()}
