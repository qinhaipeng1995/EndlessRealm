import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {outputFiles:[source]}=await build({stdin:{contents:"export * from './client/wardrobeScene.ts';export {webJadeFit} from './client/webJadeFit.ts';",resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'preview',write:false});
const dir=process.argv[2] || '../shots';mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const p=await browser.newPage();
p.on('pageerror',e=>console.log(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-500))});
await p.addScriptTag({content:source.text});
await p.evaluate(async ()=>{window.jade=await preview.webJadeFit();window.studio=preview.makeStudio();if(!studio) throw Error('WebGL 2 not available')})
for(const angle of [0.15,1.75,3.15]){
 const {image,unique}=await p.evaluate((a)=>{
 const jobs=['剑士','血怒战士','御剑使','法师','元素术士','星界召唤师'];
 const plate=document.createElement('canvas');plate.width=1620;plate.height=4*276;
 const g=plate.getContext('2d'),tile=document.createElement('canvas'); tile.width=tile.height=444;const pen=tile.getContext('2d');
 g.fillStyle='#f9eee0';g.fillRect(0,0,plate.width,plate.height);
 const hashes=new Set();
 for(let n=0;n<4;n++) for(let i=0;i<6;i++){
 const set=n===3?[1,2,0,0,2,0,1,2]:Array(8).fill(n);
 const armor=['light','heavy','light','cloth','cloth','leather'][i];
 const look={sets:set,qualities:Array(8).fill(2),glow:0,armor:[undefined,armor,armor,armor,armor]};
 if(!studio(pen,i>=3,look,a*(i>=3?-1:1),1,0,i===2?window.jade:undefined,jobs[i]))throw Error(jobs[i]);
 const pix=pen.getImageData(0,0,444,444).data;
 let hash=0,ink=0;for(let k=0;k<pix.length;k+=4){hash=(hash*31+pix[k]+pix[k+1]*257)|0;if(pix[k+3]>190)ink++}
 if(ink<11000)throw Error('blank '+jobs[i]);
 hashes.add(hash);
 g.drawImage(tile,270*i,n*276,270,270);
 }
 return {image:plate.toDataURL().split(',')[1],unique:hashes.size};
 },angle);
 writeFileSync(dir+'/model_'+angle+'.png',Buffer.from(image,'base64'));
 console.log('angle',angle,'unique',unique);assert.equal(unique,24);
}
const sequence=await p.evaluate(()=>{
    const mix=[1,2,0,0,2,0,1,2];
    const plate=document.createElement('canvas'),im=document.createElement('canvas');
    plate.width=1332;plate.height=888;im.width=im.height=444;
    const g=plate.getContext('2d'),pen=im.getContext('2d');
    g.fillStyle='#f9eee0';g.fillRect(0,0,1332,888);
    const states=[mix,mix,mix,[2,...mix.slice(1)],[-1,...mix.slice(1)],Array(8).fill(-1),mix];
    const frames=[];
    for(const [index,sets] of states.entries()){
        const angle=[.15,1.52,3.08,.15,.15,.15,.15][index];
        if(!studio(pen,false,{sets,glow:0},angle,1,0,window.jade,'御剑使'))throw Error('R7 studio');
        frames.push(im.toDataURL());
        if(index<6)g.drawImage(im,index%3*444,Math.floor(index/3)*444);
    }
    if(frames[0]!==frames[6]||new Set(frames).size!==6) throw Error('swap did not restore');
    return plate.toDataURL().split(',')[1];
});
writeFileSync(dir+'/jade_mix.png',Buffer.from(sequence,'base64'));
console.log('R7 mixed turn, blade swap, unarmed, unequipped, full restoration OK');
}finally{await browser.close()}
