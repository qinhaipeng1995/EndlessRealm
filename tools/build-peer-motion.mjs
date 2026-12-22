import {
    writeFileSync,
    cpSync,
    existsSync,
    readFileSync,
    renameSync,
} from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const awake = process.argv.includes('--awake');
const root = awake ? 'build/party_awake' : 'build/peer_motion';
const base = 'build/guide_split';
const previous = join(root, 'build/mini');
if (existsSync(previous))
    renameSync(previous, join(root, 'previous-' + Date.now()));
for (const folder of [
    'client',
    'configs',
    'shared',
    'tools',
    'tests',
    'package.json',
    'tsconfig.json',
    'build/hd/cdn',
    'build/subpackages/base',
]) {
    cpSync(join(base, folder), join(root, folder), { recursive: true });
}
cpSync('build/integration_15_9_1/index.html', join(root, 'index.html'));
cpSync('build/integration_15_9_1/server', join(root, 'server'), {
    recursive: true,
});
for (const file of [
    'client/mini/skills.ts',
    'client/mini/demo.ts',
    'shared/skillTrial.ts',
    'client/awakening.ts',
    'client/actionPolish.ts',
    'client/mini/field.ts',
    'client/main.ts',
    'client/partyView.ts',
    'client/partyLink.ts',
    'client/motion.ts',
    'client/mini/peers.ts',
    'client/mini/hd.ts',
    'tests/guide-hd.test.mjs',
    'server/party.mjs',
    'tests/peer-motion.test.mjs',
    'tests/party-awake.test.mjs',
    'tests/mini-party-ui.mjs',
]) {
    cpSync(file, join(root, file));
}
const ui=join(root,'tests/mini-ui.mjs');
const extra=readFileSync('tests/mini-ui.mjs','utf8').match(/                await chooseAt\(357,33\);\n                const stored=[\s\S]*?(?=                await chooseAt\(318, 542\);)/)?.[0];
if(!extra)throw Error('缺少试招回归');
const marker="                await chooseAt(318, 542);\n                await step(10);";
writeFileSync(ui,readFileSync(ui,'utf8').replace(marker,extra+marker));
const hud = join(root, 'client/mini/hud.ts');
const skillLabel = readFileSync('client/mini/hud.ts', 'utf8').match(
    /            const active = b.awakened[^\n]+\n            label\(g, active [^\n]+/,
);
const oldLabel =
    "            label(g, b.awakened ? '觉醒中' : '觉醒', 318, 534, 17);";
const prevHud = readFileSync(hud, 'utf8');
if (!skillLabel || !prevHud.includes(oldLabel)) throw Error('请核对觉醒按钮');
writeFileSync(hud, prevHud.replace(oldLabel, skillLabel[0]));
const start = join(root, 'client/mini/start.ts');
const hook = 'bestiary?.drill?.battle.enemies[0]?.kind);';
const source = readFileSync(start, 'utf8');
if (!source.includes(hook)) throw Error('检查画质更新入口');
writeFileSync(
    start,
    source
        .replace(
            "                else if (typeof result === 'number')\n                    demo = new SkillDemo",
            "                else if (result === 'career' && b.job !== '法师' && b.job !== '剑士')\n                    demo = new SkillDemo(b.isMage ? '法师' : '剑士', 2, b.job);\n                else if (typeof result === 'number')\n                    demo = new SkillDemo",
        )
        .replace(
            hook,
            'bestiary?.drill?.battle.enemies[0]?.kind, link?.peers);',
        ),
);
if (
    !readFileSync('client/mini/assets/guide_book.webp').equals(
        readFileSync(join(root, 'client/mini/assets/guide_book.webp')),
    )
)
    throw Error('请先重建图鉴候选');
execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', root],
    { stdio: 'inherit' },
);
const { build } = await import('esbuild');
await build({
    entryPoints: [join(root, 'client/main.ts')],
    bundle: true,
    minify: true,
    outfile: join(root, 'client/play.js'),
});
execFileSync(
    process.execPath,
    ['tools/build-mini.mjs', '--public-split', '--reuse'],
    {
        cwd: root,
        env: { ...process.env, MINI_QINIU_URL: '' },
        stdio: 'inherit',
    },
);
