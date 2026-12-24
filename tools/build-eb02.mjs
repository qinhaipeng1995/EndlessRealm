import { build } from 'esbuild';
import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { Battle } from '../shared/battle.ts';
const files = JSON.parse(await readFile('build/subpackages/qiniu/manifest.json','utf8'));
await mkdir('build/eb02', {recursive:true});
await copyFile('client/eb02Trial.html','build/eb02/index.html');
await build({
    entryPoints:['client/eb02Trial.ts'], outfile:'build/eb02/trial.js', bundle:true,
    define:{ FX_PATH: JSON.stringify(files.enemy_fx.path) },
});

// 仅离线预览宿主使用内存档，两个原生目标均无试玩注入。
for (const platform of ['wx','tt']) {
    const b = new Battle(platform === 'wx' ? '剑士' : '法师', 2026);
    b.started = true;
    b.attack = 1800;
    b.wave = b.waves.wave = 6;
    b.waves.left = 22500;
    b.waves.batch = 12;
    b.waves.serial = 4;
    b.enemies = [
        {kind:'spark',elite:true,affix:'twin',x:99,y:233,cooldown:0},
        {kind:'shell',x:283,y:413,cooldown:1800},
        {kind:'ram',x:115,y:451,cooldown:3300},
        {kind:'jelly',ranged:'bat',x:322,y:238,cooldown:4600},
    ].map((data,i)=>({...b.enemies[0],id:i+1,hp:120,max:120,age:5000,...data}));
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const save = JSON.stringify({version:1,platform,battle:b});
    const preview = (await readFile('build/mini/mini-'+platform+'.html','utf8'))
        .replace('<title>晨曦谷 · 小游戏本地触控预览</title>', '<title>双星实战 · EB02 独立试玩</title>')
        .replaceAll('localStorage', 'trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){", 'if(false){')
        .replace('<script>', () => '<script>\nconst trialStorage = new Map('+JSON.stringify([[key,save]])+');\n'+
            'trialStorage.getItem = k=>trialStorage.get(k)??null;trialStorage.setItem=(k,v)=>trialStorage.set(k,v);\n');
    if (!preview.includes('if(false){') || !preview.includes('const trialStorage') || preview.includes('localStorage'))
        throw Error('试玩隔离失败');
    await writeFile('build/eb02/battle-'+platform+'.html',preview);
}
