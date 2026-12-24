// JC01-01 R1. Only pack the approved emblem. Text, frame and feedback remain live.
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const art = await readFile('docs/art/jc01/jade_wings.png','base64');
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const page = await browser.newPage();
    const data = await page.evaluate(async src=>{
        const badge=new Image();
        badge.src='data:image/png;base64,'+src;
        await badge.decode();
        const c=document.createElement('canvas');
        c.width=c.height=84;
        const g=c.getContext('2d');
        g.imageSmoothingQuality='high';
        g.drawImage(badge,0,0,c.width,c.height);
        return c.toDataURL('image/webp',.83);
    },art);
    assert(data.startsWith('data:image/webp;'));
    const bytes=Buffer.from(data.split(',')[1],'base64');
    await writeFile('client/mini/assets/jade_wings.webp',bytes);
    await writeFile('client/assets/jade_wings.webp',bytes);
    console.log('JC01 star badge',bytes.length,'bytes');
} finally {
    await browser.close();
}
