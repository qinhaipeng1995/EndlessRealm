import {
    cpSync,
    existsSync,
    readFileSync,
    renameSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const base = 'build/region_party',
    root = 'build/field_stream';
for (const file of [
    'client',
    'shared',
    'configs',
    'server',
    'tests',
    'tools',
    'package.json',
    'tsconfig.json',
    'index.html',
    'build/hd/cdn',
    'build/subpackages/base',
]) {
    cpSync(join(base, file), join(root, file), { recursive: true });
}
for (const file of [
    'client/mini/hd.ts',
    'tests/field-stream.test.mjs',
    'tests/atlas-budget.mjs',
])
    cpSync(file, join(root, file));
const test = join(root, 'tests/mini-ui.mjs');
const source = readFileSync('tests/mini-ui.mjs', 'utf8');
let target = readFileSync(test, 'utf8');
for (const pattern of [
    /            const groups=await p.evaluate\(\(\)=>window.loadedPacks\);[\s\S]*?\n        }/,
    /        await waitHd\('boss_states'\);[\s\S]*?await step\(146\);/,
]) {
    if (!pattern.test(target) || !pattern.test(source))
        throw Error('请核对双端分包断言');
    target = target.replace(pattern, () => source.match(pattern)[0]);
}
writeFileSync(test, target);
execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', root],
    { stdio: 'inherit' },
);
const mini = join(root, 'build/mini');
if (existsSync(mini)) renameSync(mini, join(root, 'previous-' + Date.now()));
execFileSync(
    process.execPath,
    ['tools/build-mini.mjs', '--public-split', '--reuse'],
    {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, MINI_QINIU_URL: '' },
    },
);
