// 只从已批准的原始分帧图集构建低端联机资源，不调整角色姿势或主图。
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({channel:'msedge',headless:true,timeout:220000});
try {
    const p = await browser.newPage();
    const src = 'data:image/webp;base64,' + fs.readFileSync('client/assets/vanguard.webp').toString('base64');
    const result = await p.evaluate(async src => {
        const source = new Image();
        source.src = src;
        await source.decode();
        if(source.width!==1280||source.height!==1776) throw Error('vanguard.webp');
        const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
        const images = {};
        // 宽高均按 1/16 的整数倍。每格身体、原刃与 12 步相独立收缩，避免邻格串色。
        for (const width of [640]) {
            const scale=width/1280;
            canvas.width=width;
            canvas.height=1776*scale;
            g.imageSmoothingQuality='high';
            for (const [y,w,h,n] of [[0,320,240,18],[1200,160,144,12],[1488,160,96,24]]) {
                for(let i=0;i<n;i++){
                    // 身体格 1、2 是整身跑姿。swordCell 的左右跑只使用 12、13 配独立的步相和原刃。
                    if (y===0 && (i===1||i===2)) continue;
                    const sx=i*w%1280, sy=y+Math.floor(i*w/1280)*h;
                    g.drawImage(source,sx,sy,w,h,sx*scale,sy*scale,w*scale,h*scale);
                }
            }
            // 两个闲置身体格保留原分辨率头像，避免小窗再次放大。
            g.drawImage(source,125,51,78,78,336,496,78,78);
            g.drawImage(source,764,284,78,78,496,496,78,78);
            for (const q of [.75]) images['d'+width+'-'+q]=canvas.toDataURL('image/webp',q).split(',')[1];
        }
        return images;
    },src);
    fs.mkdirSync('build/jv02-low',{recursive:true});
    for (const [key,data] of Object.entries(result)) {
        const buf=Buffer.from(data,'base64');
        console.log(key,buf.length);
        assert.equal(buf.toString('ascii',8,12),'WEBP');
        fs.writeFileSync('build/jv02-low/blade_lite.webp',buf);
    }
} finally { await browser.close(); }
