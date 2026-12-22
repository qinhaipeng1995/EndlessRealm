import { cpSync, existsSync, renameSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

// 仅合入已审的怪群变更。另保留与完整披风专项链的兼容验证入口。
const expanded = process.argv.includes('--cape');
const root = 'build/dev16/ER16-A/' + (expanded ? 'candidate' : 'baseline');
const base = expanded ? 'build/cape_flow' : 'build/integration_15_9_2';
const inputs = [
    'client', 'configs', 'server', 'shared', 'tests', 'tools',
    'index.html', 'package.json', 'tsconfig.json',
    'build/hd/cdn', 'build/subpackages/base',
];
const overlay = [
    'shared/party.ts', 'shared/waves.ts', 'shared/swarm.ts', 'shared/tactics.ts',
    'configs/waves.ts', 'configs/tactics.ts', 'configs/ranged.ts',
    ...readdirSync('tests').filter(name => /^dev16-.*\.test\.mjs$/.test(name))
        .map(name => join('tests', name)),
];
for (const file of [...inputs.map(name => join(base, name)), ...overlay])
    if (!existsSync(file)) throw Error('缺少候选输入 ' + file);
if (existsSync(root)) renameSync(root, root + '-' + Date.now());
for (const file of inputs)
    cpSync(join(base, file), join(root, file), { recursive: true });
for (const file of overlay) cpSync(file, join(root, file));
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', root], {
    stdio: 'inherit',
});
await build({
    entryPoints: [join(root, 'client/main.ts')],
    bundle: true,
    minify: true,
    outfile: join(root, 'client/play.js'),
});
execFileSync(process.execPath, ['tools/build-mini.mjs', '--public-split', '--reuse'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, MINI_QINIU_URL: '' },
});
