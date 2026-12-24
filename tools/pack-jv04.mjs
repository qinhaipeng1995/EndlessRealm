// JV04 combat cells. Pass the preceding release path to preserve its king cells.
// Requires sharp for offline packing only. Nothing here is imported by the game.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {crc32} from 'node:zlib';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {venomCell} from './venom-cell.mjs';
const sharp = createRequire(import.meta.url)('sharp');
const base = process.argv[2];
assert(base && resolve(base) !== resolve('.'), 'node tools/pack-jv04.mjs <previous release>');
const cdn = 'build/hd/cdn/';
const get = path => JSON.parse(readFileSync(path,'utf8'));
const before = get(base+'/'+cdn+'manifest.json'), manifest = get(cdn+'manifest.json');
const art = name => 'docs/art/jv04/source/'+name+'.png';
const cell = (file,left,top,width,height,mirror=false) =>
    ({file:art(file),rect:{left,top,width,height},mirror});
const row = (file,n,boxes) => boxes.map(([x,w])=>{
    const split=file==='common'?494:512;
    return cell(file,x,n*split,w,n?1024-split:split);
});
const common = [...row('common',0,[[0,507],[516,498],[1021,515]]),
    ...row('common',1,[[0,501],[515,495],[1024,512]])];
const attack = [...row('attack',0,[[0,500],[510,500],[1024,512]]),
    ...row('attack',1,[[0,507],[510,505],[1026,510]])];
const hurt = [...row('hurt',0,[[0,528],[530,480],[1024,512]]),
    ...row('hurt',1,[[0,529],[536,477],[1027,509]])];
const ranged = [...row('ranged',0,[[0,498],[500,541],[1050,486]]),
    ...row('ranged',1,[[0,499],[501,537],[1051,485]])];
const [raise, back, ram] = [0,1,2].map(i=>cell('sides',724*i,0,724,724));
const [hit, away, lean] = [0,1,2].map(i=>cell('jelly',724*i,0,724,724));
hit.mirror = lean.mirror = true;
hurt[4].mirror = hurt[5].mirror = true;
const fx = [0,1,2,3].map(i=>cell('projectiles',i%2*627,(i>>1)*627,627,627));
const cached=new Map();
async function isolate(s) {
    if(cached.has(s)) return cached.get(s);
    const {data,info} = await sharp(s.file).extract(s.rect).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let x=info.width,y=info.height,r=0,b=0;
    for(let j=0;j<info.height;j++)for(let i=0;i<info.width;i++){
        const k=(j*info.width+i)*4+3;
        if(data[k]<24) {data[k]=0;continue;}
        x=Math.min(x,i);y=Math.min(y,j);r=Math.max(i,r);b=Math.max(j,b);
    }
    assert(x>0 && y>0 && r<info.width-1 && b<info.height-1, s.file+' cell clips '+[x,y,r,b]);
    const width=r-x+1,height=b-y+1;
    let stream=sharp(data,{raw:info}).extract({left:x,top:y,width,height});
    if(s.mirror) stream=stream.flop();
    const result={input:await stream.png().toBuffer(),width,height};
    cached.set(s,result);
    return result;
}
const put = (p,b)=>{writeFileSync(p,b);console.log(p,b.length)};
async function sheet(name,list,cols,w,h,q,path,kind) {
    const layers=[], rows=list.length/cols;
    for(let i=0;i<list.length;i++) {
        const left=i%cols*w, top=Math.floor(i/cols)*h;
        const s=list[i];
        if(name==='ranged' && i===14){
            const input=await sharp(venomCell(960),{raw:{width:960,height:960,channels:4}}).resize(w,h).png().toBuffer();
            layers.push({input,left,top});
            continue;
        }
        if(!s) {
            // Slot 5 in both poses belongs to JV06.
            const src=base+'/'+(kind==='hd'?cdn+before[name].path:path);
            const input=await sharp(src).extract({left,top,width:w,height:h}).png().toBuffer();
            layers.push({input,left,top});continue;
        }
        const sprite=await isolate(s);
        const isBody=name.startsWith('creature');
        const scale=Math.min(w/sprite.width,h/sprite.height)*(isBody?.93:name==='jelly_faces'?.865:.94);
        const width=Math.round(sprite.width*scale),height=Math.round(sprite.height*scale);
        const input=await sharp(sprite.input).resize(width,height,{fit:'fill'}).png().toBuffer();
        layers.push({input,left:left+Math.floor((w-width)/2),top:top+Math.round(isBody?Math.min((h-height)*.5,h*.90-height*.84):name==='jelly_faces'?h*.85-height: (h-height)/2)});
    }
    const image=sharp({create:{width:w*cols,height:h*rows,channels:4,background:'#00000000'}}).composite(layers);
    const {data,info}=await image.raw().toBuffer({resolveWithObject:true});
    if(w<=192)for(let i=3;i<data.length;i+=4)data[i]=17*Math.round(data[i]/17);
    const buffer=await sharp(data,{raw:info}).webp({quality:q,effort:5,smartSubsample:true}).toBuffer();
    if(kind==='hd'){
        const file=name+'_'+createHash('sha256').update(buffer).digest('hex').slice(0,16)+'.webp';
        manifest[name]={path:file,bytes:buffer.length,crc:crc32(buffer),w:w*cols,h:h*rows};
        put(cdn+file,buffer);
        if(name==='creature_states')put('client/assets/creature_states.webp',buffer);
    }else put(path,buffer);
}
const poolOnly=process.argv.includes('--pool');
if(!poolOnly)for(const [name,list,hd] of [
    ['creatures',[...common.slice(1),null],384],
    ['creature_states',[...attack.slice(0,5),null,...hurt.slice(0,4),attack[5],null],288],
]){
    if(name==='creatures')await sheet(name,list,3,512,512,90,'client/assets/creatures.webp');
    await sheet(name,list,3,192,192,78,'client/mini/assets/'+name+'.webp');
    await sheet(name,list,3,hd,hd,84,'','hd');
}
for(const [dir,w,q] of [['client/assets/',240,88],['client/mini/assets/',112,69]]){
    // 0..2 relaxed, 3..5 wind-up, 6 follow-through, 7..8 hurt,
    // 9 rabbit rear, 10 ram profile, 11..14 seed, crescent, bottle and pool.
    await sheet('ranged',[...ranged.slice(0,5),raise,ranged[5],hurt[4],hurt[5],back,ram,...fx],5,w,w,q,dir+'ranged.webp');
    const size=w===112?192:384;
    if(poolOnly)continue;
    await sheet('jelly_faces',[common[0],hit,lean,away],4,size,size*174/192,q,dir+'jelly_faces.webp');
}
if(!poolOnly)put(cdn+'manifest.json',JSON.stringify(manifest,null,4)+'\n');
