import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { example, themes } from '../tests/cScenes.mjs';
const out = 'build/play';
await mkdir(out, { recursive: true });
for (const platform of ['wx', 'tt']) {
    const raw = await readFile('build/mini/mini-' + platform + '.html', 'utf8');
    const scenes = Object.fromEntries(
        Object.keys(themes).map((key) => [
            key,
            JSON.stringify({ version: 1, platform, battle: example(key) }),
        ]),
    );
    const prelude = `
        const scenes=${JSON.stringify(scenes)};
        const mode=new URLSearchParams(location.search).get('scene')||'spike';
        const temp=new Map([['endless-realm.mini.${platform}.v1',scenes[mode]||scenes.spike]]);
        wx.getStorageSync=k=>temp.get(k)||null;
        wx.setStorageSync=(k,v)=>temp.set(k,v);
        const tag=document.createElement('a');
        tag.href='index.html';tag.textContent='‹ 换场景';
        tag.style.cssText='position:fixed;bottom:0;right:2px;padding:3px 8px;background:#073531bd;color:#fff5da;text-decoration:none;border-radius:10px;font:12px sans-serif';
        document.body.appendChild(tag);
    `;
    await writeFile(
        out + '/' + platform + '.html',
        raw.replace('</script>', () => prelude + '</script>'),
    );
}
const rows = Object.entries(themes)
    .map(
        ([k, [name, n]], i) =>
            `<article><h2><span>${String(i + 1).padStart(2, '0')}</span>　${name}</h2><p>${n}</p><a href="wx.html?scene=${k}">微信试玩</a> <a href="tt.html?scene=${k}">抖音试玩</a></article>`,
    )
    .join('');
await writeFile(
    out + '/index.html',
    `<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>无尽荒境 · 旅途机关和武器保养</title>
<style>*{box-sizing:border-box}body{background:#e1f4e8;color:#143d38;font:16px/1.55 system-ui,sans-serif;max-width:1050px;margin:auto;padding:20px}header{background:linear-gradient(125deg,#103e44,#107663);border-radius:24px;padding:24px;color:#fff9e8}small,span{font-weight:bold;color:#ffdc96}span{color:#aa6836}h1{margin:6px 0;font-size:clamp(22px,4vw,30px)}p{margin:0 0 12px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,282px),1fr));gap:14px;margin-top:16px}article{background:#fffdf1;padding:16px 18px;border:2px solid white;border-radius:22px;box-shadow:0 5px 0 #c1dfcf}h2{font-size:18px;margin:0 0 6px}article p{min-height:46px;font-size:14px}a{display:inline-block;background:#107667;color:white;font-weight:bold;font-size:14px;border-radius:14px;padding:11px 16px;text-decoration:none}a+a{background:#ffe2a5;color:#754829}</style>
<header><small>无尽荒境　·　FB01-C　独立试玩</small><h1>路途陷阱与武器保养</h1><p>选场景后点「继续冒险」，用左下摇杆移动。每次刷新复原样例，只在内存中保存。两端均为离线模拟。</p>陷阱在人物右侧。踩中后可以撤开，也可停留看结果。陷阱用完后等待 3～6 秒，在当前位置附近补充。沼泽和岩浆需要走出。</header><main>${rows}</main></html>`,
);
