import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { example } from '../tests/sk02-scenes.mjs';
import { switching } from '../tests/sk03-scenes.mjs';

const out = 'build/sc01/';
await mkdir(out, { recursive: true });
for (const [id, platform, job] of [
    ['first', 'wx', '剑士'],
    ['tracked', 'wx', '剑士'],
    ['mage', 'tt', '法师'],
]) {
    const track = id === 'tracked';
    const battle = track ? switching(job) : example(job, 2);
    if (!track) battle.wave = 1;
    const state = [
        ['endless-realm.mini.' + platform + '.v1', JSON.stringify({ version: 1, platform, battle })],
    ];
    if (track) state.push(['endless-realm.goal.wx.solo.s', '[0,0]']);
    const local = 'const previewState=new Map(' + JSON.stringify(state) +
        '); function readLocal(key){return previewState.get(key) ?? null}\n';
    const page = await readFile('build/mini/mini-' + platform + '.html', 'utf8');
    const html = page
        .replace(/const slot=new URLSearchParams[\s\S]*?(?=const wx=)/, () => local)
        .replace('localStorage.setItem(prefix+k,v)', 'previewState.set(k,v)')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){", 'if(false){')
        .replace('晨曦谷 · 小游戏本地触控预览', '晨曦徽章 · ' + job + (track ? ' · 焚月剑轮' : ' · 初次选卡'));
    if (/localStorage\.|browser-only\./.test(html) || !html.includes('previewState.set(k,v)'))
        throw Error('独立预览必须使用页内存档');
    await writeFile(out + id + '.html', html);
}
