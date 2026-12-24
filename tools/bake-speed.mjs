// Bake only the illustrated skin and three poses from the approved SP01-01 R2 art.
// Text, tap regions, selection and pause/close symbols are drawn by the clients.
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const source = await readFile('docs/art/sp01/r2/sp01_01_r2.png');
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const page = await browser.newPage();
    const result = await page.evaluate(async bytes=>{
        const sheet = new Image();
        sheet.src = 'data:image/png;base64,'+bytes;
        await sheet.decode();
        const tile = document.createElement('canvas');
        tile.width=840; tile.height=480;
        const g=tile.getContext('2d');
        const part=(sx,sy,w,h,x,y,dw=w,dh=h)=>g.drawImage(sheet,sx,sy,w,h,x,y,dw,dh);
        // Header with flower, hourglass and raised title plate. Keep the cap clear for text.
        g.save();
        g.clip(new Path2D('M3 163 L3 126 Q7 76 69 57 L76 55 C56 10 160 -4 167 9 L175 36 Q189 24 204 24 L199 46 L227 51 Q283 20 423 20 Q543 20 625 50 Q663 68 708 51 Q823 7 836 114 L836 163 Z'));
        part(54,150,840,164,0,0);
        part(345,197,13,76,303,47,247,76);
        // Remove the baked cross while keeping the gilded rim.
        const field=g.createRadialGradient(755,91,1,760,102,25);
        field.addColorStop(0,'#fffbea'); field.addColorStop(1,'#ffe9ad');
        g.fillStyle=field;g.beginPath();g.arc(760,101,23,0,Math.PI*2);g.fill();
        g.restore();
        // One stretchable horizontal strip and the lower page, separate from the choice art.
        part(54,307,840,6,0,165,840,8);
        g.save();
        g.clip(new Path2D('M4 176 H836 V211 Q838 290 752 285 C655 277 215 277 111 285 Q4 292 4 206 Z'));
        part(54,494+175,840,115,0,175);
        part(204,693,60,43,213,199,415,43);
        g.restore();
        // Three independent illustrations including the little grass platforms.
        for(const [x,w,dx] of [[106,235,0],[366,229,280],[615,235,560]]) {
            const y=337,h=179;
            g.save();
            g.beginPath();g.roundRect(dx,296,w,h,19);g.clip();
            part(x,y,w,h,dx,296);
            if(!dx) {
                g.save();
                g.beginPath();g.rect(dx+169,296,66,50);g.clip();
                part(127,358,39,38,dx+169,296,66,50);
                g.restore();
            }
            g.restore();
        }
        const atlas=document.createElement('canvas');
        const candidates=[];
        for(const width of [756,672,588,504]) {
            atlas.width=width;atlas.height=width*4/7;
            const ctx=atlas.getContext('2d');
            ctx.imageSmoothingQuality='high';
            ctx.drawImage(tile,0,0,atlas.width,atlas.height);
            for(const quality of [0.89,0.81,0.73,0.65]) {
                const data=atlas.toDataURL('image/webp',quality).split(',')[1];
                const size=atob(data).length;
                candidates.push({width,quality,size});
                if(size<=22800)return {data,candidates};
            }
        }
        return {candidates};
    }, source.toString('base64'));
    console.table(result.candidates);
    assert(result.data);
    await writeFile('client/assets/speed_book.webp',Buffer.from(result.data,'base64'));
} finally {
    await browser.close();
}
