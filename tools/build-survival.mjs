import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    writeFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';

// 仅组装专项副本。当前机器保留了已验收的 dev.14.1，其余检出直接使用工作区。
const original = 'build/integration_14_1';
const pinned = existsSync(join(original, 'tools/build-mini.mjs'));
const source = pinned ? original : '.';
const dir = 'build/survival';
mkdirSync(dir, { recursive: true });
for (const file of [
    'index.html',
    'package.json',
    'tsconfig.json',
    'client',
    'configs',
    'shared',
    'tests',
    'tools',
    'server',
]) {
    cpSync(join(source, file), join(dir, file), {
        recursive: true,
        filter: (path) =>
            !path.endsWith('.sqlite') && !path.includes('.sqlite-'),
    });
}
for (const file of [
    'configs/survival.ts',
    'shared/survival.ts',
    'shared/waves.ts',
    'shared/battle.ts',
    'shared/party.ts',
    'server/traveler.mjs',
    'client/mini/hud.ts',
    'tests/pace.mjs',
    'tests/survival-pace.mjs',
    'tests/survival.test.mjs',
]) {
    cpSync(file, join(dir, file));
}
if (pinned) {
    const path = join(dir, 'client/mini/start.ts');
    const live = readFileSync('client/mini/start.ts', 'utf8');
    const opening = live.match(
        /        } else if \(action === 'protect'\) \{[\s\S]*?(?=        } else if \(action === 'bag'\))/,
    )?.[0];
    const marker = "        } else if (action === 'bag') {";
    const base = readFileSync(path, 'utf8');
    if (!opening || !base.includes(marker)) throw Error('背包入口已变化');
    writeFileSync(
        path,
        "import { protectionHint } from '../../shared/survival.ts';\n" +
            base.replace(marker, opening + marker),
    );
}
execFileSync(process.execPath, ['tools/build-mini.mjs'], {
    cwd: dir,
    stdio: 'inherit',
});
const b = new Battle('法师', 2026);
b.started = true;
b.level = 12;
b.inventory = createGear(true, true);
b.inventory.items.push({
    ...b.inventory.items[0],
    id: 2,
    slot: 2,
    set: 1,
    affix: 'hp',
    amount: 3,
});
b.inventory.items.push({ ...b.inventory.items[0], id: 3, slot: 5 });
b.inventory.next = 4;
b.hp = 3;
b.enemies.length = 1;
Object.assign(b.enemies[0], {
    kind: 'guard',
    elite: true,
    x: b.player.x + 17,
    y: b.player.y,
    hp: 300,
    max: 300,
    cooldown: 0,
});
mkdirSync(join(dir, 'trial'), { recursive: true });
for (const platform of ['wx', 'tt']) {
    const save = JSON.stringify({ version: 1, platform, battle: b });
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const html = readFileSync(
        join(dir, 'build/mini/mini-' + platform + '.html'),
        'utf8',
    );
    const preview = html
        .replace(
            '<title>晨曦谷 · 小游戏本地触控预览</title>',
            '<title>晨曦谷 · 生存反馈体验（刷新重试）</title>',
        )
        .replaceAll('localStorage', 'trialStorage')
        .replace(
            '<script>',
            () =>
                '<script>\nconst trialStorage=new Map(' +
                JSON.stringify([[key, save]]) +
                ');trialStorage.getItem=k=>trialStorage.get(k)??null;trialStorage.setItem=(k,v)=>trialStorage.set(k,v);\n',
        )
        .replace(
            "if(location.protocol==='http:' && location.hostname==='127.0.0.1'){",
            'if(false){',
        );
    if (
        !preview.includes('const trialStorage=new Map') ||
        !preview.includes('if(false){\n        wx.request')
    )
        throw Error('未能隔离示例存档');
    writeFileSync(
        join(dir, 'trial', platform === 'wx' ? 'index.html' : 'tt.html'),
        preview,
    );
}
console.log('已生成独立演示', dir, '基线', source);
