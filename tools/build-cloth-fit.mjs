import {
    cpSync,
    existsSync,
    readFileSync,
    writeFileSync,
    renameSync,
} from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = 'build/cloth_fit';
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
]) {
    cpSync(join('build/party_wear', name), join(root, name), {
        recursive: true,
    });
}
for (const name of [
    'client/mini/clothFit.ts',
    'client/mini/assets/cloth_fit.webp',
    'client/mini/field.ts',
    'client/mini/wear.ts',
    'client/mini/peers.ts',
    'tests/cloth-fit.test.mjs',
    'tests/party-wear.test.mjs',
    'tests/mini-party-ui.mjs',
]) {
    cpSync(name, join(root, name));
}
function insert(file, token, value) {
    const path = join(root, file);
    const source = readFileSync(path, 'utf8');
    if (!source.includes(token)) throw Error(file);
    writeFileSync(path, source.replace(token, value));
}
insert('configs/mini.ts', "'run_legs',", "'run_legs',\n        'cloth_fit',");
insert(
    'client/mini/host.ts',
    'image.onerror = () => reject(new Error(name));',
    "image.onerror = () => name === 'cloth_fit' ? resolve() : reject(new Error(name));",
);
execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', root],
    { stdio: 'inherit' },
);
const mini = join(root, 'build/mini');
if (existsSync(mini)) renameSync(mini, join(root, 'previous-' + Date.now()));
execFileSync(
    process.execPath,
    ['tools/build-mini.mjs', '--public-split'],
    {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, MINI_QINIU_URL: '' },
    },
);
