import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Battle } from '../shared/battle.ts';
import { bridgeSlope, bridgeY, riverX, safePlayer, safePoint } from '../shared/navigation.ts';

function scene(name) {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.attack = 4200;
    b.wave = b.waves.wave = name === 'ring' ? 8 : 6;
    b.waves.left = 24000;
    b.waves.batch = 90;
    const foes = [];
    const add = (kind, x, y, affix) => foes.push({
        ...b.enemies[0], id: foes.length + 1, kind, hp: 220, max: 220, age: 6000,
        cooldown: 0, flash: 0, elite: !!affix, affix,
        ...safePoint(b.world, {x,y}),
    });
    if (name === 'sweep' || name === 'ring') {
        b.player = {x:195, y:445};
        add(name === 'sweep' ? 'guard' : 'shell', 195, 345, name);
    } else {
        const i = name === 'meadow' ? 1 : 0;
        const k = i ? 2 : name === 'wood' ? 1 : 0;
        const y = bridgeY(i, k), x = riverX(b.world.seed, i, y), s = bridgeSlope(i,k);
        const dx = name === 'hold' ? 46 : name === 'meadow' ? 35 : 89;
        b.player = safePlayer(b.world, {x:x+dx, y:y+s*dx});
        if (name === 'hold') add('guard', x-35, y-35*s, 'sweep');
        else for (let j = 0; j < 12; j++) {
            const u = -106 - Math.floor(j / 4) * 46;
            add('jelly', x+u, y-96*s + (j%4-1.5)*46);
        }
    }
    b.enemies = foes;
    b.waves.serial = foes.length;
    return b;
}

await mkdir('build/eb01', {recursive:true});
const scenes = Object.fromEntries(['stone','wood','meadow','hold','sweep','ring'].map(k => [k,scene(k)]));
for (const platform of ['wx','tt']) {
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const saves = Object.fromEntries(Object.entries(scenes).map(([k,battle]) =>
        [k, JSON.stringify({version:1,platform,battle})]));
    const preview = (await readFile('build/mini/mini-'+platform+'.html','utf8'))
        .replace('<title>晨曦谷 · 小游戏本地触控预览</title>', '<title>桥头与精英 · EB01 独立试玩</title>')
        .replaceAll('localStorage','trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){", 'if(false){')
        .replace('<script>', () => '<script>\nconst saves='+JSON.stringify(saves)+';\n'+
            'const nameKey=new URLSearchParams(location.search).get("scene");\n'+
            'const trialStorage=new Map([['+JSON.stringify(key)+',saves[nameKey]??saves.stone]]);\n'+
            'trialStorage.getItem=k=>trialStorage.get(k)??null;trialStorage.setItem=(k,v)=>trialStorage.set(k,v);\n');
    if (!preview.includes('if(false){') || !preview.includes('const trialStorage') || preview.includes('localStorage'))
        throw Error('试玩隔离失败');
    await writeFile('build/eb01/mini-'+platform+'.html', preview);
}
