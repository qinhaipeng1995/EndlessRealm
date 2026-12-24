import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2] || '../shots';mkdirSync(dir,{recursive:true});
const v=process.argv[3]||'.', m=process.argv[4]||'.';
const entry="export {drawVanguard} from '"+v+"/client/vanguard.ts';export {drawCaster} from '"+m+"/client/casters.ts';export {drawJade} from './client/jade.ts';export * from './client/mini/wear.ts';export * from './client/costume.ts';";
const {outputFiles:[source]}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'actor',write:false});
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await browser.newPage();
await p.addScriptTag({content:source.text});
const assets=[v+'/client/assets/vanguard','client/assets/jade',m+'/client/assets/casters','client/assets/cloth_fit','client/mini/assets/cloth_fit'];
await p.evaluate(async urls=>{window.maps=await Promise.all(urls.map(async s=>{const im=new Image();im.src=s;await im.decode();return im}))},assets.map(f=>'data:image/webp;base64,'+readFileSync(f+'.webp').toString('base64')));
for(const [name,mode] of [['stand',0],['run',1],['strike',2],['base',3],['parts',4]]){
 const {image,unique}=await p.evaluate(mode=>{
 const jobs=['剑士','血怒战士','御剑使','法师','元素术士','星界召唤师'];
 const plate=document.createElement('canvas'),count=mode===4?10:5,w=mode===4?151:231;
 plate.width=count*w;plate.height=6*w;
 const g=plate.getContext('2d'),tile=document.createElement('canvas');tile.width=tile.height=444;const pen=tile.getContext('2d');
 const hashes=new Set();
 for(let i=0;i<6;i++) for(let n=0;n<count;n++){
 const sets=mode===4?Array.from({length:8},(_,k)=>k===n?(k+i)%3:n===8?1:n===9?2:-1):n===4?[1,2,0,0,2,0,1,2]:Array(8).fill(n-1);
 const look={sets,qualities:Array(8).fill(2),glow:n===4?10:0};
 const phase=mode===1?66:-1,arc=mode===2?{time:65,stage:1}:undefined;
 const job=jobs[i],armed=sets[0]>=0;
 pen.save();pen.fillStyle=['#f0dfce','#abca9c','#89b298','#f0dfce','#e4e5cd'][mode];pen.fillRect(0,0,444,444);
 pen.translate(222,222);pen.scale(.92,.92);pen.translate(-222,-222);
 const pose=i<2?actor.drawVanguard(pen,maps[0],job,armed,phase,arc):
 i===2?actor.drawJade(pen,maps[1],job,armed,phase,arc,false,undefined,180):
 actor.drawCaster(pen,maps[2],job,armed,phase,arc,false,undefined,1,0);
 if (!pose)throw Error('no pose '+job);
 const before=pose.join(',');
 actor.drawPeerWear(pen,look,pose,i>=3,maps[mode===3?4:3],180,phase,job);
 if(before!==pose.join(','))throw Error('pose overwritten');
 pen.restore();
 const pix=pen.getImageData(0,0,444,444).data;
 let hash=0;for(let k=0;k<pix.length;k+=4)hash=(hash*31+pix[k]+pix[k+1]*257)|0;
 hashes.add(hash);
 g.drawImage(tile,w*n,i*w,w,w);
 }
 return {image:plate.toDataURL().split(',')[1],unique:hashes.size};
 },mode);
 writeFileSync(dir+'/field_'+name+'.png',Buffer.from(image,'base64'));
 console.log(name,unique);assert.equal(unique,mode===4?60:30);
}
}finally{await browser.close()}
