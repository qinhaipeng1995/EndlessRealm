import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Battle } from '../shared/battle.ts';

// 只替换预览宿主的存储和联网入口。游戏包仍由 build-mini 构建。
const camera = process.argv.includes('--camera');
const out = camera ? 'build/hf02/' : 'build/hf01/';
mkdirSync(out, { recursive: true });
for (const platform of ['wx', 'tt']) {
    const job = platform === 'wx' ? '剑士' : '法师';
    const b = new Battle(job, 2026);
    b.started = true;
    b.attack = 1600;
    Object.assign(b.enemies[0], {
        x: 221, y: 345,
        swing: { angle: Math.PI, left: 250, total: 260, target: 0 },
    });
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const save = JSON.stringify({ version: 1, platform, battle: b });
    const effect = camera ? '受击短震与红闪' : '受击红闪 R3';
    const page = readFileSync('build/mini/mini-' + platform + '.html', 'utf8')
        .replace('<title>晨曦谷 · 小游戏本地触控预览</title>', '<title>无尽荒境 · ' + job + effect + '（刷新重试）</title>')
        .replaceAll('localStorage', 'trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){", 'if(false){')
        .replace('<script>', () => '<script>\n' +
            'const trialStorage=new Map(' + JSON.stringify([[key, save]]) + ');\n' +
            'trialStorage.getItem=k=>trialStorage.get(k)??null;\n' +
            'trialStorage.setItem=(k,v)=>trialStorage.set(k,v);\n');
    if (!page.includes('if(false){') || !page.includes('const trialStorage') || page.includes('localStorage'))
        throw Error('试玩隔离失败');
    writeFileSync(out + job + '受击试玩.html', page);
}
