import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Battle } from '../shared/battle.ts';
import * as nav from '../shared/navigation.ts';

export function fixture(bridge=false){
    const b=new Battle('剑士',2026);
    b.started=true;
    b.attack=30000;
    b.wave=b.waves.wave=bridge?11:21;
    b.waves.left=27000;
    b.waves.batch=100;
    const e={id:1,kind:'jelly',bornWave:b.wave,age:5000,depth:0,hp:120,max:120,cooldown:0,flash:0};
    // WR01 扩大了营地安全区。双方平移到可投毒草地，相对距离不变。
    b.player.y+=240;
    b.enemies=[{...e,x:b.player.x-113,y:b.player.y-92,ranged:'bean',toxic:true}];
    if(bridge){
        const y=nav.bridgeY(0,1),x=nav.riverX(b.world.seed,0,y);
        b.player=nav.safePlayer(b.world,{x,y:y-nav.FOOT});
        b.enemies=Array.from({length:24},(_,j)=>{
            const ey=y+200+((j%4)-1.5)*45;
            return {...e,...nav.safePoint(b.world,{x:nav.riverX(b.world.seed,0,ey)-(86+Math.floor(j/4)*45),y:ey}),
                id:j+1,kind:['shell','jelly','sprinter','jelly'][j%4],elite:j===4};
        });
    }
    b.waves.serial=b.enemies.length;
    return b;
}
await mkdir('build/eb03',{recursive:true});
for(const platform of ['wx','tt'])for(const bridge of [false,true]){
    const b=fixture(bridge);
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const save = JSON.stringify({version:1,platform,battle:b});
    const preview = (await readFile('build/mini/mini-'+platform+'.html','utf8'))
        .replace('<title>晨曦谷 · 小游戏本地触控预览</title>', '<title>毒菇投手与桥头追击 · 独立试玩</title>')
        .replaceAll('localStorage', 'trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){", 'if(false){')
        .replace('<script>', () => '<script>\nconst trialStorage = new Map('+JSON.stringify([[key,save]])+');\n'+
            'trialStorage.getItem = k=>trialStorage.get(k)??null;trialStorage.setItem=(k,v)=>trialStorage.set(k,v);\n');
    if (!preview.includes('if(false){') || !preview.includes('const trialStorage') || preview.includes('localStorage'))
        throw Error('试玩隔离失败');
    await writeFile('build/eb03/'+(bridge?'bridge-':'battle-')+platform+'.html',preview);
}
