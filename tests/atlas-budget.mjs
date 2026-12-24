import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { setImmediate as tick } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { Hd } from '../client/mini/hd.ts';
import { MINI } from '../configs/mini.ts';
import { Battle } from '../shared/battle.ts';

const files = JSON.parse(
    readFileSync('build/subpackages/qiniu/manifest.json', 'utf8'),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const reports = {};
try {
    for (const platform of ['wx', 'tt']) {
        const dir = 'build/mini/' + platform + '/';
        const paths = MINI.assets.map((name) => 'assets/' + name + '.webp');
        for (const f of Object.values(files))
            paths.push('packs/' + f.group + '/assets/' + f.path);
        const page = await browser.newPage();
        await page.goto(
            pathToFileURL('build/mini/mini-' + platform + '.html').href,
        );
        const sizes = await page.evaluate(
            async ([platform, paths]) => {
                const sizes = {};
                for (const path of paths) {
                    const img = new Image();
                    img.src = platform + '/' + path;
                    await img.decode();
                    sizes[path] = [img.naturalWidth, img.naturalHeight];
                }
                return sizes;
            },
            [platform, paths],
        );
        await page.close();
        const images = {},
            base = {},
            groups = [];
        for (const name of MINI.assets) {
            const [width, height] = sizes['assets/' + name + '.webp'];
            base[name] = images[name] = { width, height };
        }
        let warn;
        const host = {
            getSystemInfoSync: () => ({ pixelRatio: 2 }),
            getStorageSync: () => '',
            getNetworkType: ({ success }) => success({ networkType: 'wifi' }),
            loadSubpackage: ({ name, success }) => {
                groups.push(name);
                success();
            },
            onMemoryWarning(fn) {
                warn = fn;
            },
            createImage: () => ({
                set src(path) {
                    [this.width, this.height] = sizes[path];
                    this.onload();
                },
            }),
        };
        const hd = new Hd(
            host,
            { base: '', files },
            platform,
            () => {},
            () => {},
        );
        hd.attach(images);
        function rgba(img) {
            return img.width * img.height * 4;
        }
        const report = (reports[platform] = {});
        const sum = Object.values(base).reduce((n, img) => n + rgba(img), 0);
        async function snapshot(name, ...params) {
            if (params.length) hd.update(...params);
            await tick();
            const names = Object.keys(images).filter(
                (n) => images[n] !== base[n],
            );
            const bytes = names.reduce((acc, n) => acc + rgba(images[n]), sum);
            report[name] = { bytes, mib: +(bytes / 1048576).toFixed(2), names };
            return bytes;
        }
        await snapshot('基础');
        const first = new Battle('剑士').enemies;
        assert.ok(first.length && first.every((e) => e.kind === 'jelly'));
        const intro = await snapshot(
            '开局',
            'field',
            false,
            undefined,
            [],
            first,
        );
        assert.deepEqual(groups, ['heroes', 'terrain']);
        const common = await snapshot(
            '普通战斗',
            'field',
            false,
            undefined,
            [],
            [{ kind: 'guard' }],
        );
        const boss = await snapshot(
            '普通怪与长老',
            'field',
            false,
            undefined,
            [],
            [{ kind: 'elder', boss: true }],
        );
        assert.equal(
            await snapshot('首领离场', 'field', false, undefined, [], []),
            common,
        );
        // JV06 缩小了首领图。按实际解码尺寸逐项核对，不能用旧图的最低占用代替加载与释放检查。
        function added(from, to, expected) {
            const a = report[from], b = report[to];
            assert.deepEqual(b.names.filter(n => !a.names.includes(n)).sort(), [...expected].sort(), to);
            assert.deepEqual(a.names.filter(n => !b.names.includes(n)), [], to);
            const expectedBytes = expected.reduce((sum, k) => {
                const f = files[k];
                assert.deepEqual(sizes['packs/' + f.group + '/assets/' + f.path], [f.w, f.h], k);
                return sum + f.w * f.h * 4;
            }, 0);
            assert.equal(b.bytes - a.bytes, expectedBytes, to);
        }
        added('开局', '普通战斗', ['creatures', 'creature_states', 'enemy_fx']);
        added('普通战斗', '普通怪与长老', ['bosses', 'boss_states']);
        assert.equal(common - intro, (1152 * 768 + 864 * 1152 + files.enemy_fx.w * files.enemy_fx.h) * 4);
        assert.equal(boss - common, (960 * 640 + 960 * 960) * 4);
        assert.deepEqual(report['首领离场'].names, report['普通战斗'].names);
        const role = await snapshot('御剑使本人', 'field', false, undefined, [], [{kind:'guard'}], '御剑使');
        // JV08 的觉醒图只随本人转职加载，队友仅需御剑使战斗图。
        added('普通战斗', '御剑使本人', ['jade','astral']);
        const peer = await snapshot('御剑使队友', 'field', false, undefined, [{job:'御剑使'}], [{kind:'guard'}]);
        added('普通战斗', '御剑使队友', ['jade']);
        assert.equal(peer - common, 2304 * 1368 * 4);
        assert.equal(role - peer, files.astral.w * files.astral.h * 4);
        assert.equal(await snapshot('御剑使离队', 'field', false, undefined, [], [{kind:'guard'}]), common);
        await snapshot(
            '混合队伍与地域怪及长老',
            'field',
            false,
            undefined,
            [{ job: '法师' }],
            [
                { kind: 'elder', boss: true },
                { kind: 'guard', variant: 6 },
            ],
        );
        await snapshot('图鉴', 'guide', false);
        await snapshot('地域试炼', 'guide', false, 'region');
        await snapshot('背包', 'bag', false);
        await snapshot('角色', 'roster', false);
        warn();
        assert.equal(await snapshot('内存告警', 'field', false), sum);
        assert.equal(await snapshot('内存告警后御剑使', 'field', false, undefined, [], [], '御剑使'), sum);
        assert.equal(new Set(groups).size, groups.length);
    }
    assert.deepEqual(reports.wx, reports.tt);
    console.table(
        Object.fromEntries(
            Object.entries(reports.wx).map(([name, row]) => [name, row.mib]),
        ),
    );
    writeFileSync(
        'build/atlas-budget.json',
        JSON.stringify(reports, null, 4) + '\n',
    );
} finally {
    await browser.close();
}
