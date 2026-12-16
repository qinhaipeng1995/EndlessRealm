import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const dir = 'build/wardrobe/stardust/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 1200, height: 530 },
        reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(pathToFileURL(dir + 'index.html').href);
    const shot = (name) => page.screenshot({ path: dir + name + '.png' });
    assert.equal(await page.locator('canvas').count(), 4);
    await shot('sword');
    await page.locator('#mode').click();
    await shot('grades');
    await page.locator('#mode').click();
    await page.locator('input').fill('170');
    await shot('back');
    await page.locator('input').fill('-14');
    await page.locator('button').first().click();
    await shot('mage');
    await page.setViewportSize({ width: 390, height: 740 });
    await page.locator('a').click();
    assert.equal(
        await page.locator('.wear-toggle canvas').getAttribute('data-view'),
        'model',
    );
    await shot('bag');
    await page.locator('.wear-mode').click();
    await shot('atlas');
    const bundle = await build({
        stdin: {
            resolveDir: process.cwd(),
            contents: `
            import {createScene} from './client/scene.ts';
            import {Battle} from './shared/battle.ts';
            import {createGear} from './shared/equipment.ts';
            import {MOTION} from './configs/motion.ts';
            import {RULES} from './configs/battle.ts';
            let t=0;
            for(const mage of [false,true]){
                const source=document.createElement('canvas');
                const render=createScene(source,mage);
                if(!render)throw Error('WebGL 2');
                for(const set of [-1,1,0,2]){
                    const b=new Battle(mage?'法师':'剑士');
                    b.enemies=[];
                    const inv=b.inventory=createGear(true);
                    inv.worn.fill(0);
                    if(set>=0)for(let slot=0;slot<8;slot++){
                        const id=inv.next++;
                        inv.items.push({...inv.items[0],id,slot,set,quality:5});
                        inv.worn[slot]=id;
                    }
                    for(const [mode,x,y] of [[0,0,1],[1,1,0],[2,0,-1],[3,0.4,1],[4,1,0]]){
                        b.pending=mode===3?{left:0}:undefined;
                        if(mode===4){
                            b.timer+=MOTION.stepMs;
                            b.player.x+=MOTION.stepMs*RULES.speed/1000;
                        }
                        for(let j=0;j<3;j++)render(b,{x,y},t+=60);
                        const cell=document.createElement('canvas');
                        cell.width=cell.height=296;
                        const g=cell.getContext('2d');
                        g.drawImage(source,(source.width-222)/2,source.height/2-131,222,222,0,0,296,296);
                        document.body.append(cell);
                    }
                }
            }
        `,
        },
        bundle: true,
        write: false,
    });
    await page.goto('about:blank');
    await page.setViewportSize({ width: 772, height: 1258 });
    await page.setContent(
        '<style>body{display:grid;grid-template-columns:repeat(5,148px);gap:4px;background:#d4dfab;text-align:center;color:#263b22}canvas{width:148px;background:#edf2d7}</style>正面<b>侧面</b><b>背面</b><b>抬臂</b><b>迈步</b>',
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('canvas').count(), 40);
    await shot('battle');
    await page.addStyleTag({
        content:
            'body{grid-template-columns:repeat(5,296px)}canvas{width:296px}',
    });
    await page.setViewportSize({ width: 1512, height: 2442 });
    await shot('battle-detail');
} finally {
    await browser.close();
}
