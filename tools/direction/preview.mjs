import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const root = 'build/combat_impact/';
for (const version of ['trial', 'direction']) {
    const { Battle } = await import(
        '../../' + root + version + '/shared/battle.ts'
    );
    const { stepWaves } = await import(
        '../../' + root + version + '/shared/waves.ts'
    );
    const samples = {};
    for (const job of ['剑士', '法师'])
        for (const late of [false, true]) {
            const b = new Battle(job, 2026);
            b.started = true;
            b.enemies = [];
            b.wave = late ? 21 : 3;
            stepWaves(b, 0);
            if (late) {
                b.level = 32;
                b.ranks = [5, 5, 7];
                b.extras = [3, 3, 3, 1, 2];
                b.frost = 2;
                b.promote(job === '剑士' ? '御剑使' : '星界召唤师');
                b.hp = b.maxHealth;
                b.shield = 2000;
            } else {
                const dummy = b.enemies[0];
                b.enemies = [
                    [-84, 0],
                    [-105, -68],
                    [-105, 70],
                    [108, 0],
                    [100, -80],
                    [100, 80],
                ].map(([dx, dy], i) => ({
                    ...dummy,
                    kind: 'jelly',
                    elite: false,
                    id: 1 + i,
                    hp: 120,
                    max: 120,
                    x: b.player.x + dx,
                    y: b.player.y + dy,
                }));
            }
            samples[
                (late ? 'late-' : '') + (job === '剑士' ? 'sword' : 'mage')
            ] = JSON.stringify({ platform: 'wx', version: 1, battle: b });
        }
    const src = readFileSync(
        root + version + '/build/mini/mini-wx.html',
        'utf8',
    );
    const memory = `const memory=new Map([['endless-realm.mini.wx.v1',(${JSON.stringify(samples)})[location.hash.slice(1)] || ${JSON.stringify(samples.sword)}]]);
    const trialStore={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
    const surface=document.querySelector('canvas');`;
    const html = src
        .replace(
            "const surface=document.querySelector('canvas');",
            () => memory,
        )
        .replace(
            'getStorageSync:readLocal',
            'getStorageSync:key=>trialStore.getItem(key)',
        )
        .replace(
            'setStorageSync:(k,v)=>localStorage.setItem(prefix+k,v)',
            'setStorageSync:(k,v)=>trialStore.setItem(k,v)',
        )
        .replace(
            "if(location.protocol==='http:' && location.hostname==='127.0.0.1')",
            'if(false)',
        );
    writeFileSync(root + 'direction/' + version + '.html', html);
}
copyFileSync('tools/direction/index.html', root + 'direction/index.html');
