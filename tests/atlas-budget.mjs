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
        assert.ok(boss - common >= 8 * 1048576 && boss - intro >= 15 * 1048576);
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
