import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { build } from 'esbuild';

// 公共主包暂时无法容纳新增界面。使用已通过 A 组验收的完整披风专项链。
const source = 'build/dev16/ER16-A/candidate';
const trialOnly = process.argv.includes('--trial-only');
const base = 'build/dev16/ER16-B';
const root = !trialOnly && existsSync(base) ? base + '-' + Date.now() : base;
if (!trialOnly) {
    for (const path of ['client', 'shared', 'configs', 'tests', 'tools', 'server',
        'package.json', 'tsconfig.json', 'index.html', 'build/hd/cdn',
        'build/subpackages/base', 'build/action_polish']) {
        cpSync(join(source, path), join(root, path), { recursive: true });
    }
    const args = ['--directory=' + root, 'tools/dev16-b.patch'];
    execFileSync('git', ['apply', '--check', ...args], { stdio: 'inherit' });
    execFileSync('git', ['apply', ...args], { stdio: 'inherit' });
    for (const name of ['gallery.html', ...['first-wave','inventory','upgrade','town','map','forge']
        .map(n => 'art/' + n + '.png')]) {
        cpSync('docs/' + name, join(root, 'docs', name));
    }
    execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', root], { stdio: 'inherit' });
    await build({ entryPoints: [join(root, 'client/main.ts')], bundle: true,
        minify: true, outfile: join(root, 'client/play.js') });
    execFileSync(process.execPath, ['tools/build-mini.mjs', '--public-split', '--reuse'], {
        cwd: root, stdio: 'inherit', env: { ...process.env, MINI_QINIU_URL: '' },
    });
}
const page = readFileSync(join(root, 'index.html'), 'utf8');
const start = page.indexOf('<main>');
if (start < 0) throw Error('未找到试玩页面布局');
const trial = await build({
    stdin: { contents: readFileSync('tools/dev16-trial.ts', 'utf8'), loader: 'ts', resolveDir: root },
    bundle: true, minify: true, write: false,
});
writeFileSync(join(root, 'trial.js'), trial.outputFiles[0].contents);
writeFileSync(join(root, 'trial.html'),
    page.slice(0, start).replace('无尽荒境 · 晨曦谷', '无尽荒境 · 装备试衣间') +
    '<main><div id="veil"><section></section></div></main><script src="trial.js"></script></html>\n');
console.log(root);
