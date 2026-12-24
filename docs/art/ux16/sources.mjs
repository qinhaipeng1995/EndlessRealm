import {chromium} from 'playwright-core';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const dest=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(dest,'../../..');
const dir=path.join(repo,'build/integration_16_0_18');
const sources={};
for(const name of ['game','bag','spoils_full','boss_king_charge','spoils_map','boss_king_rage'])
    sources[name+'.png']=path.join(dir,'.test-mini_wx_'+name+'.png');
for(const [file,source] of Object.entries(sources))
    fs.copyFileSync(source,path.join(dest,file));
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
    const p=await browser.newPage({viewport:{width:940,height:900}});
    await p.goto(pathToFileURL(path.join(dest,'game.png')).href);
    const assets=['friends.png','wardrobe_items_hd.webp','hero_states','creatures','map_sprites','skill_badges','jelly_faces','waymarks','camp','gear','flora','hero_moves','wardrobe_garden','map_frame','speed_book'];
    const list=assets.map(f=>pathToFileURL(f.includes('.')?path.join(dest,'../fb01_b',f):f==='gear'?path.join(dir,'client/mini/assets/gear.webp'):path.join(repo,'client/assets',f+'.webp')).href);
    await p.evaluate(async ({assets,list})=>{
        document.body.innerHTML='';
        document.body.style='display:grid;grid-template-columns:repeat(4,1fr);background:#c1d1cf;color:#143b4b;margin:0;font:14px sans-serif';
        for(const [i,url] of list.entries()){
            const el=document.createElement('div'),im=new Image();
            im.src=url;await im.decode();
            el.textContent=assets[i]+' '+im.width+'x'+im.height;
            im.style='width:224px;height:196px;object-fit:contain;display:block';
            el.append(im);document.body.append(el)
        }
    },{assets,list});
    await p.screenshot({path:path.join(dest,'sources.png')});
}finally{await browser.close()}
