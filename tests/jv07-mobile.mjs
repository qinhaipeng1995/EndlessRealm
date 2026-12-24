import assert from 'node:assert/strict';
import {existsSync,readFileSync,mkdirSync} from 'node:fs';
import {Battle} from '../shared/battle.ts';
import {atCamp} from './fbFixtures.mjs';
export async function checkOutfits({p,platform,boot,tap,step,fire,key}) {
    const folder='build/jv07';
    mkdirSync(folder,{recursive:true});
    p.setDefaultTimeout(90000);
    p.setDefaultNavigationTimeout(90000);
    const press=async (x,y)=>{await tap(x,y);await step(2)};
    const jobs=['剑士','血怒战士','御剑使','法师','元素术士','星界召唤师'];
    for (let r=0;r<6;r++) {
        const mage=r>=3;
        const b=new Battle(mage?'法师':'剑士',7207);
        b.level=23;b.started=true;b.job=jobs[r];b.shield=5000;
        atCamp(b);
        b.inventory.next=10;
        const sets=r===2?[1,2,0,0,2,0,1,2]:Array(8).fill([0,1,2,0,2,1][r]);
        for (let slot=0;slot<9;slot++){
            const piece={id:slot+1,slot:slot%8,set:sets[slot]??2,quality:3,level:10,plus:slot===0?5:0,
                fail:0,affix:'attack',amount:1,enchant:null};
            b.inventory.items.push(piece);
            if(slot<8)b.inventory.worn[slot]=piece.id;
        }
        const data=JSON.stringify({version:1,platform,battle:b});
        await boot(mage?'':data,mage?data:'');
        if(mage)await press(285,255);
        await press(195,412);
        const shot=async label=>p.screenshot({path:folder+'/'+platform+'_'+r+'_'+label+'.png',timeout:90000});
        await step(6);
        await p.waitForFunction(()=>{window.step(1);return window.hdDrawn.cloth_fit===864},null,{polling:60});
        await step(5);
        await shot('battle');
        const frames=await p.evaluate(()=>window.suitCells.slice(-60));
        const cells=frames.filter(([w])=>w===864);
        assert(cells.some(([,x,y])=>x===r && y===sets[2]),jobs[r]+JSON.stringify(cells));
        assert(cells.some(([,x,y])=>x===r && y===sets[0]+3));
        const path='build/mini/'+platform+'/packs/wardrobe/assets/jade-fit.json';
        const jade=r===2 && existsSync(path);
        if(jade) {
            const mesh=JSON.parse(readFileSync(path,'utf8'));
            // Edge gives file: images opaque origins. Supply the identical bytes through the host.
            const skin='data:image/webp;base64,'+readFileSync(path.replace('fit.json','skin.webp')).toString('base64');
            await p.evaluate(({platform,mesh,skin})=>{
                const host=window[platform];
                host.jadeFit=mesh;
                const make=host.createImage.bind(host);
                host.createImage=()=>{
                    const img=make();
                    const {get,set}=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
                    Object.defineProperty(img,'src',{
                        get(){return get.call(this)},
                        set(value){set.call(this,value==='packs/wardrobe/assets/jade-skin.webp'?skin:value)}
                    });
                    return img;
                };
                window.allowFitting=true;
                window.labels=[];
            },{platform,mesh,skin});
        }
        await press(345,103);
        await step(6);
        if(jade)await p.waitForFunction(()=>{
            window.step(1);
            return window.fittingSurface && window.labels.includes('图集');
        },null,{polling:60});
        if(mage && platform==='wx' && (await p.evaluate(()=>window.labels.includes('立体')))){
            await shot('front');
            await press(348,30);
            await step(4);
        }
        await shot('wardrobe');
        const stateKey=key+(mage?'.mage':'');
        const saved=()=>p.evaluate(k=>JSON.parse(window.storage[k]).battle,stateKey);
        const before=await saved();
        assert.equal(before.job,jobs[r]);
        assert.deepEqual(before.inventory.worn,b.inventory.worn);
        if(r===2){
            await tap(195,172);await fire('TouchMove',304,172);await fire('TouchEnd',304,172);
            await step(8);
            await shot('turn');
            assert.deepEqual((await saved()).inventory,before.inventory);
        }
        await fire('MemoryWarning');
        await step(5);
        await p.evaluate(()=>window.suitCells.length=0);
        await press(348,30);
        await step(6);
        if(await p.evaluate(()=>!window.suitCells.length)) {
            await press(348,30);await step(3);
        }
        await shot('base');
        const fallback=await p.evaluate(()=>window.suitCells.slice(-45));
        assert(fallback.some(([w])=>w===324),jobs[r]+' base '+JSON.stringify(fallback));
        assert.deepEqual((await saved()).inventory,before.inventory);
        console.log(platform,jobs[r],cells.length,'HD tiles,',fallback.length,'base tiles, inventory unchanged');
    }
}
