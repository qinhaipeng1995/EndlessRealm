// EB03 桥头定点实验。只改变内存中的 EB01 两项参数，不写回游戏。
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const base=new URL('../../../build/integration_16_0_6/',import.meta.url);
const wide=process.argv.includes('--wide');
const anchor=process.argv.includes('--anchor');
const changes=new Map(wide?[
    [new URL('shared/navigation.ts',base).href,['BRIDGE_HALF = 38;', 'BRIDGE_HALF = 66;']],
    [new URL('shared/waves.ts',base).href,['e.y - e.via.y) < 5','e.y - e.via.y) < 29']],
]:[]);
const hook=registerHooks({load(url,context,next){
    if(!changes.has(url))return next(url,context);
    const [a,b]=changes.get(url);
    const source=readFileSync(new URL(url),'utf8');
    assert.equal(source.split(a).length,2);
    changes.delete(url);
    return {shortCircuit:true,format:'module-typescript',source:source.replace(a,b)};
}});
const {createWorld}=await import(new URL('shared/world.ts',base));
const {createWaves,stepWaves}=await import(new URL('shared/waves.ts',base));
const nav=await import(new URL('shared/navigation.ts',base));
hook.deregister();
assert(!changes.size);
function sample(seed,i,k,dir,n,target) {
    const world=createWorld(seed);
    const y=nav.bridgeY(i,k),x=nav.riverX(seed,i,y),s=nav.bridgeSlope(i,k);
    const off=target==='bank'?dir*118:0;
    const player=nav.safePlayer(world,{x:x+off,y:y+off*s-nav.FOOT});
    assert(nav.playerOpen(world,player));
    const via={x:x-dir*70,y:y-dir*70*s};
    const enemies=Array.from({length:n},(_,j)=>{
        const ey=y+200+((j%4)-1.5)*45;
        const e={
            ...nav.safePoint(world,{x:nav.riverX(seed,i,ey)-dir*(86+Math.floor(j/4)*45),y:ey}),
            id:j+1,kind:['shell','jelly','sprinter','jelly'][j%4],elite:j===4,
            hp:100,max:100,depth:0,bornWave:11,flash:0,cooldown:0,
        };
        if(anchor && target==='deck') e.via={...via};
        return e;
    });
    const a={world,player,enemies,wave:11,waves:{...createWaves(),wave:11,batch:100}};
    const near=new Set(),acting=new Set(),frames=[];
    let first=0, hits=0, admitted=0, last=-Infinity;
    for(let t=0;t<=300;t++){
        const damage=t?stepWaves(a,50):0;
        assert.equal(a.enemies.length,n);
        if(damage && t-last>=15){
            hits++;
            first ||= t*50;
            last=t;
        }
        for(const e of enemies){
            assert(nav.isWalkable(world,e));
            if(Math.hypot(e.x-player.x,e.y-player.y)<=60)near.add(e.id);
            if(e.swing||e.warning)acting.add(e.id);
        }
        if(t===120) admitted=near.size;
        if(process.argv.includes('--frames') && t%5===0) frames.push([near.size,acting.size,hits,
            ...enemies.flatMap(e=>[Math.round(e.x-x),Math.round(e.y-y)])]);
    }
    const river=frames.length?Array.from({length:111},(_,j)=>+(nav.riverX(seed,i,y-200+j*5)-x).toFixed(2)):[];
    return {seed,i,k,dir,n,target,near:near.size,acting:acting.size,admitted,first,hits,frames,river};
}
if(process.argv.includes('--frames')){
    console.log(JSON.stringify(sample(2026,0,1,1,24,'deck')));
}else{
    const stats=[];
    for(const target of ['deck','bank'])for(const n of [1,12,24]){
        const rows=[];
        for(const seed of [0,17,51,206,2026,4294967295])
            for(const [i,k] of [[0,0],[0,1],[-2,-4],[2,4]])
                for(const dir of [-1,1])rows.push(sample(seed,i,k,dir,n,target));
        for(const [type,set] of [['meadow',rows.filter(r=>!r.i&&!r.k)],['normal',rows.filter(r=>r.i||r.k)],['all',rows]]){
            const sum=key=>set.reduce((a,r)=>a+r[key],0);
            const early=set.filter(r=>r.first>0);
            stats.push({wide,anchor,type,target,n,total:set.length,none:set.length-early.length,
                near6:sum('admitted'),near15:sum('near'),acting:sum('acting'),
                first:early.length?Math.round(sum('first')/early.length):'-',hits:sum('hits')});
        }
    }
    console.table(stats);
}
