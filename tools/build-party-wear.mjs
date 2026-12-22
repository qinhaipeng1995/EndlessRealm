import { cpSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = 'build/party_wear';
for (const name of [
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
    cpSync(join('build/field_stream', name), join(root, name), {
        recursive: true,
    });
}
for (const name of [
    'client/cloth.ts',
    'client/mini/wear.ts',
    'client/mini/peers.ts',
    'tests/party-wear.test.mjs',
    'tests/mini-party-ui.mjs',
]) {
    cpSync(name, join(root, name));
}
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
