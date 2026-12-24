import fs from 'node:fs';
import { sample } from '../tests/ux17-scenes.mjs';

const stages = ['boss', 'elder', 'queen', 'rage', 'gear', 'risk', 'awake', 'loss', 'atlas', 'shop', 'spring', 'trial'];
const scenes = Object.fromEntries(stages.map((k) => [k, sample(k)]));
fs.mkdirSync('build/ux17', { recursive: true });
for (const platform of ['wx', 'tt']) {
    const name = 'build/mini/mini-' + platform + '.html';
    const file = fs
        .readFileSync(name, 'utf8')
        .replace('晨曦谷 · 小游戏本地触控预览', '远征手记 · 独立练习场')
        .replace(
            /    const slot=[\s\S]*?    const wx=\{/,
            () => `
    const samples=${JSON.stringify(scenes)};
    const chosen=new URLSearchParams(location.search).get('scene');
    const memory=new Map([['endless-realm.mini.${platform}.v1',JSON.stringify({
        platform:'${platform}',version:1,battle:samples[chosen]||samples.boss
    })]]);
    const wx={`,
        )
        .replace('getStorageSync:readLocal', 'getStorageSync:k=>memory.get(k)')
        .replace(
            'setStorageSync:(k,v)=>localStorage.setItem(prefix+k,v)',
            'setStorageSync:(k,v)=>memory.set(k,v)',
        )
        .replace(
            /    if\(location.protocol===.*?\{[\s\S]+?\n    }\n    for\(const \[name,event\]/,
            '    for(const [name,event]',
        );
    if (
        file.includes('localStorage') ||
        !file.includes('const samples=') ||
        file.includes("fetch('/party'")
    )
        throw Error('检查试玩隔离');
    fs.writeFileSync('build/ux17/' + platform + '.html', file);
}
