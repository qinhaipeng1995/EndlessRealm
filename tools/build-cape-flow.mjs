import {
    cpSync,
    existsSync,
    readFileSync,
    writeFileSync,
    renameSync,
} from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = 'build/cape_flow';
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
    cpSync(join('build/cloth_fit', name), join(root, name), {
        recursive: true,
    });
}
for (const name of [
    'client/cape.ts',
    'client/runner.ts',
    'client/mini/heroPose.ts',
    'client/mini/clothFit.ts',
    'client/mini/assets/cloth_fit.webp',
    'client/mini/field.ts',
    'client/mini/wear.ts',
    'client/mini/peers.ts',
    'tests/cape-flow.test.mjs',
    'tests/cloth-fit.test.mjs',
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
