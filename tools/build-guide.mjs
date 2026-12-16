import {
    cpSync,
    existsSync,
    readFileSync,
    writeFileSync,
    mkdirSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const current = process.argv.includes('--current');
const release = process.argv.includes('--dev156');
const stable = process.argv.includes('--dev1581');
const split = process.argv.includes('--guide-split');
const root = split
    ? 'build/guide_split'
    : stable
      ? 'build/guide_15_8_1'
      : release
        ? 'build/guide_15_6'
        : current
          ? 'build/guide_current'
          : 'build/guide';
const base = split
    ? 'build/integration_15_8_4'
    : stable
      ? 'build/integration_15_8_1'
      : release
        ? 'build/integration_15_6'
        : !current && existsSync('build/integration_14_1/tools/build-mini.mjs')
          ? 'build/integration_14_1'
          : '.';
mkdirSync(root, { recursive: true });
if (split) {
    for (const dir of ['build/hd/cdn', 'build/subpackages/base']) {
        cpSync(join(base, dir), join(root, dir), { recursive: true });
    }
    for (const platform of ['wx', 'tt']) {
        const previous = join(root, 'build/mini', platform);
        if (existsSync(previous)) {
            const { renameSync } = await import('node:fs');
            renameSync(
                previous,
                join(root, 'previous-' + platform + '-' + Date.now()),
            );
        }
    }
}
for (const entry of [
    'client',
    'shared',
    'configs',
    'tests',
    'tools',
    'tsconfig.json',
    'package.json',
]) {
    cpSync(join(base, entry), join(root, entry), { recursive: true });
}
for (const file of [
    'client/mini/bestiary.ts',
    'client/mini/guideDrill.ts',
    'tests/guide-drill.test.mjs',
    'client/mini/assets/guide_book.webp',
])
    cpSync(file, join(root, file));
if (split) cpSync('client/mini/hd.ts', join(root, 'client/mini/hd.ts'));
const config = join(root, 'configs/mini.ts');
const src = readFileSync(config, 'utf8');
if (!src.includes("'guide_book'"))
    writeFileSync(config, src.replace("'meadow',", "'meadow','guide_book',"));
const run = () =>
    execFileSync(
        process.execPath,
        [
            'tools/build-mini.mjs',
            ...(split ? ['--public-split', '--reuse'] : []),
        ],
        {
            cwd: root,
            env: split ? { ...process.env, MINI_QINIU_URL: '' } : process.env,
            stdio: 'inherit',
        },
    );
const path = join(root, 'client/mini/start.ts');
let original = readFileSync(path, 'utf8');
if (split) {
    original = original.replace(
        "roster ? 'roster' : 'field', b.isMage);",
        "roster ? 'roster' : 'field', b.isMage, bestiary?.drill?.battle.enemies[0]?.kind);",
    );
    if (!original.includes('bestiary?.drill?.battle.enemies'))
        throw Error('图鉴分包入口已变化');
}
if (!original.includes('bestiary?.drill')) {
    const hook = readFileSync('client/mini/start.ts', 'utf8').match(
        /        if \(bestiary\?\.drill\) \{[\s\S]*?\n        \}/,
    )?.[0];
    if (!hook) throw Error('未找到图鉴演示接线');
    original = original
        .replace(
            '        if (demo) {\n            link?.interpolate();',
            hook + '\n        if (demo) {\n            link?.interpolate();',
        )
        .replace('bestiary.touch(x, y)', 'bestiary.touch(x, y, b.isMage)')
        .replace(
            'hidden = true;',
            'hidden = true;\n        bestiary?.drill?.suspend();',
        );
    if (!original.includes('bestiary.drill.update'))
        throw Error('请检查基线主循环');
}
if (!original.includes('bestiary.drill.move(')) {
    original = original
        .replace(
            'bestiary.touch(x, y, b.isMage)',
            'bestiary.touch(x, y, b.isMage,t.identifier)',
        )
        .replace(
            'function resize() {',
            'function resize() { bestiary?.drill?.suspend();',
        )
        .replace(
            'host.onTouchMove(({ changedTouches }) => {',
            'host.onTouchMove(({ changedTouches }) => { if(bestiary?.drill){for(const t of changedTouches)bestiary.drill.move(t.identifier,(t.clientX-view.x)/view.scale,(t.clientY-view.y)/view.scale);return;}',
        )
        .replace(
            'host.onTouchEnd(({ changedTouches }) => {',
            'host.onTouchEnd(({ changedTouches }) => { if(bestiary?.drill){for(const t of changedTouches)bestiary.drill.release(t.identifier);return;}',
        )
        .replace(
            'host.onTouchCancel(() => {',
            'host.onTouchCancel(() => { if(bestiary?.drill){bestiary.drill.suspend();schedule();return;}',
        );
    if (
        !original.includes('bestiary.drill.move(') ||
        !original.includes('bestiary.drill.release(')
    )
        throw Error('请检查基线触控接线');
}
try {
    const demo = original
        .replace(
            'let bestiary: Bestiary | undefined;',
            `let bestiary: Bestiary | undefined = new Bestiary();
            if(globalThis.guideExample){
                bestiary.touch(154,108);
                bestiary.touch(195,476);
                bestiary.touch(195,284);
                bestiary.touch(291,168);
                if(globalThis.guideExercise)bestiary.touch(195,560);
            }`,
        )
        .replace('let roster = initial', 'let roster = true');
    if (demo === original) throw Error('请核对图鉴启动入口');
    writeFileSync(path, demo);
    run();
    for (const platform of ['wx', 'tt']) {
        const html = readFileSync(
            join(root, 'build/mini/mini-' + platform + '.html'),
            'utf8',
        )
            .replaceAll('localStorage', 'previewStorage')
            .replace(
                '<script>',
                '<script>const previewStorage={getItem:()=>null,setItem:()=>{}};',
            )
            .replace(
                "if(location.protocol==='http:' && location.hostname==='127.0.0.1'){",
                'if(false){',
            )
            .replace('小游戏本地触控预览', '怪物图鉴触控预览');
        writeFileSync(
            join(root, platform === 'wx' ? 'index.html' : 'tt.html'),
            html,
        );
        if (platform === 'wx')
            writeFileSync(
                join(root, 'drill.html'),
                html.replace(
                    '<script>',
                    '<script>globalThis.guideExample=true;',
                ),
            );
        writeFileSync(
            join(
                root,
                platform === 'wx' ? 'practice.html' : 'practice_tt.html',
            ),
            html.replace(
                '<script>',
                '<script>globalThis.guideExample=true;globalThis.guideExercise=true;',
            ),
        );
    }
} finally {
    writeFileSync(path, original);
}
run();
