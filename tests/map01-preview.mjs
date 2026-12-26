// 生成独立试玩。全部读写只在本页内存里，关闭或刷新即重置。
import { readFile, writeFile } from 'node:fs/promises';
import { scenario } from './map01-scenes.mjs';
const saves = {};
for (const mode of ['auto', 'revive', 'edge']) {
    saves[mode] = JSON.stringify({ version: 1, platform: 'wx', battle: scenario(mode) });
}
const setup = `
    const mode = new URLSearchParams(location.search).get('scene')||'auto';
    const scenes = ${JSON.stringify(saves)};
    const slots = new Map([['browser-only.endless-realm.mini.wx.v1',scenes[mode]||scenes.auto]]);
    const demoSave = {getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v)};
`;
const page = (await readFile('build/mini/mini-wx.html', 'utf8'))
    .replaceAll('localStorage.', 'demoSave.')
    .replace(
        'const surface=document.querySelector',
        () => setup + 'const surface=document.querySelector',
    )
    .replace(/<title>.*?<\/title>/, '<title>无尽荒境 · 地图与复活试玩</title>');
if (!page.includes('const demoSave =') || !page.includes('demoSave.getItem'))
    throw Error('预览宿主需要核对');
await writeFile('../map01-play.html', page);
