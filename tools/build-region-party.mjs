import {
    cpSync,
    existsSync,
    readFileSync,
    renameSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

const root = 'build/region_party';
const base = 'build/party_awake';
const reuse = process.argv.includes('--reuse');
for (const part of [
    'client',
    'server',
    'configs',
    'tests',
    'tools',
    'shared',
    'package.json',
    'tsconfig.json',
    'index.html',
]) {
    cpSync(join(base, part), join(root, part), { recursive: true });
}
for (const file of [
    'tools/bake-regions.mjs',
    'tools/subpackages.mjs',
    'tools/build-hd.mjs',
    'tests/guide-hd.test.mjs',
    'tests/region-trial-ui.mjs',
    'tests/region-trial.test.mjs',
    'client/mini/regionSignal.ts',
    'client/mini/regionTrial.ts',
    'client/mini/bestiary.ts',
    'client/mini/hd.ts',
    'tests/hd.test.mjs',
    'tests/subpackages.test.mjs',
    'client/mini/combatCues.ts',
    'client/mini/enemyStrike.ts',
    'client/mini/field.ts',
    'shared/survival.ts',
]) {
    cpSync(file, join(root, file));
}
const ui = join(root, 'tests/mini-ui.mjs');
const hookUI =
    '        await chooseAt(238, 103);\n        await chooseAt(307, 281);';
const checkUI = readFileSync('tests/mini-ui.mjs', 'utf8').match(
    /        await chooseAt\(238, 103\);\n        if\(process.argv.includes\('--regions'\)\)[\s\S]*?await chooseAt\(307, 281\);/,
)?.[0];
const oldUI = readFileSync(ui, 'utf8');
if (!oldUI.includes(hookUI) || !checkUI) throw Error('检查地域试炼入口');
writeFileSync(ui, oldUI.replace(hookUI, checkUI));
const entry = join(root, 'client/mini/start.ts');
const source = readFileSync(entry, 'utf8'),
    hook = 'b.isMage, bestiary?.drill?.battle.enemies[0]?.kind, link?.peers);';
if (!source.includes(hook)) throw Error('核对地域怪传参入口');
writeFileSync(
    entry,
    source.replace(
        hook,
        "bestiary?.regionTrial?.battle.isMage ?? b.isMage, bestiary?.regionTrial ? 'region' : bestiary?.drill?.battle.enemies[0]?.kind, link?.peers, b.enemies);",
    ),
);
function run(...args) {
    execFileSync(process.execPath, args, {
        stdio: 'inherit',
        cwd: root,
        env: { ...process.env, MINI_QINIU_URL: '' },
    });
}
execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', root],
    { stdio: 'inherit' },
);
await build({
    entryPoints: [join(root, 'client/main.ts')],
    bundle: true,
    minify: true,
    outfile: join(root, 'client/play.js'),
});
const cdn = join(base, 'build/hd/cdn');
for (const [key, asset] of Object.entries(
    JSON.parse(readFileSync(join(cdn, 'manifest.json'), 'utf8')),
)) {
    cpSync(join(cdn, asset.path), join(root, 'build/hd/raw', key + '.webp'));
}
if (!reuse) run('tools/bake-regions.mjs', '--hd');
if (!existsSync(join(root, 'build/hd/raw/region_forms.webp')))
    throw Error('先烘焙地域图');
run('tools/build-hd.mjs', '--reuse', '--manifest-only');
const previous = join(root, 'build/mini');
if (existsSync(previous))
    renameSync(previous, join(root, 'previous-' + Date.now()));
run('tools/build-mini.mjs', '--public-split', ...(reuse ? ['--reuse'] : []));
