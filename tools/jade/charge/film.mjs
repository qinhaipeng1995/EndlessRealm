import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dir as dir,art,r4} from './revision.mjs';
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
const width=500,height=700;
function u24(n){
    const b=Buffer.alloc(3);
    b.writeUIntLE(n,0,3);
    return b;
}
function chunk(key,data){
    const head=Buffer.alloc(8);
    head.write(key);
    head.writeUInt32LE(data.length,4);
    return Buffer.concat([head,data,Buffer.alloc(data.length%2)]);
}
function encode(frames,w,h){
    const header=Buffer.concat([Buffer.from([2,0,0,0]),u24(w-1),u24(h-1)]);
    const chunks=[Buffer.from('WEBP'),chunk('VP8X',header),chunk('ANIM',Buffer.alloc(6))];
    for(const [i,frame] of frames.entries()){
        const length=Math.round((i+1)*1000/24)-Math.round(i*1000/24);
        const meta=Buffer.concat([Buffer.alloc(6),u24(w-1),u24(h-1),u24(length),Buffer.from([2])]);
        const data=Buffer.from(frame.split(',')[1],'base64');
        let image;
        for(let offset=12;offset+8<=data.length;){
            const size=data.readUInt32LE(offset+4);
            const next=offset+8+size+(size%2);
            if(data.toString('ascii',offset,offset+4)==='VP8 ')image=data.subarray(offset,next);
            offset=next;
        }
        assert(image);
        chunks.push(chunk('ANMF',Buffer.concat([meta,image])));
    }
    return chunk('RIFF',Buffer.concat(chunks));
}
try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(dir+'index.html').href,{waitUntil:'commit',timeout:90000});
    await page.waitForSelector('#hero[data-ready]',{timeout:120000});
    const frames=[],small=[];
    for(let i=0;i<54;i++){
        const [full,little]=await page.evaluate(n=>{
            window.pose(n,48);
            const shot=(w,h)=>{
                const c=document.createElement('canvas');
                c.width=w;
                c.height=h;
                const g=c.getContext('2d');
                g.imageSmoothingQuality='high';
                g.drawImage(document.querySelector('canvas'),0,0,w,h);
                return c.toDataURL('image/webp',.91);
            };
            return [shot(500,700),shot(168,236)];
        },i);
        frames.push(full);
        small.push(little);
    }
    for(const [name,list,w,h] of [['charge',frames,width,height],['small',small,168,236]]){
        assert.equal(new Set(list).size,54);
        const data=encode(list,w,h);
        const dimensions=await page.evaluate(async url=>{
            const image=new Image();
            image.src=url;
            await image.decode();
            return [image.naturalWidth,image.naturalHeight];
        },'data:image/webp;base64,'+data.toString('base64'));
        assert.deepEqual(dimensions,[w,h]);
        writeFileSync(art+name+'.webp',data);
        writeFileSync(dir+name+'.webp',data);
        console.log(name,dimensions,data.length);
    }
    assert.deepEqual(errors,[]);
}finally{await browser.close()}
