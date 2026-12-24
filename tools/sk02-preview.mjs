import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { example, full } from '../tests/sk02-scenes.mjs';
const out = 'build/sk02/';
await mkdir(out, { recursive: true });
for (const [job, id, platform] of [
    ['剑士', 'all', 'wx'],
    ['剑士', 'sword', 'wx'],
    ['法师', 'mage', 'tt'],
]) {
    const page = await readFile(
        'build/mini/mini-' + platform + '.html',
        'utf8',
    );
    const record = JSON.stringify({
        version: 1,
        platform,
        battle: id === 'all' ? full(job) : example(job),
    });
    // 独立试玩只在本页内存里读写，每次刷新可重新体验达成条件的一次升级。
    const local = `const previewState=new Map([['endless-realm.mini.${platform}.v1',${JSON.stringify(record)}]]);
    function readLocal(key){return previewState.get(key) ?? null}
    `;
    const html = page
        .replace(
            /const slot=new URLSearchParams[\s\S]*?(?=const wx=)/,
            () => local,
        )
        .replace('localStorage.setItem(prefix+k,v)', 'previewState.set(k,v)')
        .replace(
            "if(location.protocol==='http:' && location.hostname==='127.0.0.1'){",
            'if(false){',
        )
        .replace(
            '晨曦谷 · 小游戏本地触控预览',
            '无尽荒境 · SK02 独立试招 · ' + job,
        );
    if (html.includes('localStorage.') || html.includes('browser-only.'))
        throw Error('请检查预览存档');
    await writeFile(out + id + '.html', html);
}
