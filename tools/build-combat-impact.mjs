import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const dir =
    'build/combat_impact/' +
    (process.argv.includes('--before') ? 'before' : 'trial');
if (dir.endsWith('before') && existsSync(dir)) throw Error('已保留对照版本');
mkdirSync(dir, { recursive: true });
for (const name of [
    'client',
    'shared',
    'configs',
    'tests',
    'tools',
    'tsconfig.json',
    'package.json',
    'server',
    'index.html',
])
    cpSync(name, dir + '/' + name, {
        recursive: true,
        filter: (p) => !p.includes('.sqlite') && !p.endsWith('play.js'),
    });
for (const script of [
    '../../../node_modules/typescript/bin/tsc',
    'tools/build-mini.mjs',
])
    execFileSync(process.execPath, [script], { cwd: dir, stdio: 'inherit' });
