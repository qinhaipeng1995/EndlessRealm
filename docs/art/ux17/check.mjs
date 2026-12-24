import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const cd = fileURLToPath(new URL('.', import.meta.url));
const url = new URL('../../ux17.html', import.meta.url).href;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-gpu'] });
const t = Date.now();
try {
    const page = await browser.newPage({
        viewport: { width: 1440, height: 958 },
        reducedMotion: 'reduce',
        hasTouch: true,
    });
    page.setDefaultTimeout(13000);
    const errors = [],
        issues = [];
    page.on('pageerror', (e) => {
        errors.push(String(e));
        console.log(e.message);
    });
    page.on('requestfailed', (r) => {
        if (!r.failure().errorText.includes('ABORTED')) errors.push(r.url());
    });
    await page.goto(url);
    await page.waitForSelector('.deck');
    const cases = await page.evaluate(() =>
        chapters.flatMap((c) => c.slice(3).map((step) => c[0] + '/' + step[0])),
    );
    const show = async (code) => {
        await page.evaluate((k) => {
            location.hash = k;
        }, code);
        await page.waitForFunction(
            (k) => document.querySelector('.detail .phone.' + k.replace('/', '.state-')),
            code,
        );
    };
    await page.addStyleTag({
        content: `
        #sheet{padding:23px 30px 30px;background:linear-gradient(140deg,#ecf2df,#faf3de)}
        main{width:100%}.deck article:nth-child(n+5){display:none}
        .herohead p,.enter{display:none}.deck{gap:22px}
    `,
    });
    await page.evaluate(() => {
        adapt();
        for (const v of document.querySelectorAll('.screen')) {
            if (v.clientWidth && Math.abs(v.firstChild.getBoundingClientRect().width - v.clientWidth) > 1)
                throw Error('board scale');
        }
    });
    await page.locator('#sheet').screenshot({ path: cd + 'overview_r1.png' });
    await page.addStyleTag({
        content:
            '.deck{grid-template-columns:1fr 1fr}.deck article:nth-child(-n+4){display:none}.deck article:nth-child(n+5){display:block}#sheet{width:860px}',
    });
    await page.evaluate(() => {
        adapt();
        for (const v of document.querySelectorAll('.screen')) {
            if (v.clientWidth && Math.abs(v.firstChild.getBoundingClientRect().width - v.clientWidth) > 1)
                throw Error('board scale');
        }
    });
    await page.locator('#sheet').screenshot({ path: cd + 'expansion_r1.png' });
    if (process.argv.includes('--quick')) {
        console.log(cases.length, errors);
    } else {
        await page.goto(url + '?all');
        const clips = await page.evaluate(async () => {
            const names = [...new Set(Object.values(sounds))];
            for (const name of names)
                await new Promise((ok, bad) => {
                    const a = new Audio();
                    a.onloadedmetadata = () =>
                        Number.isFinite(a.duration) && a.duration > 0 ? ok() : bad(Error(name));
                    a.onerror = () => bad(Error('音频不可用 ' + name));
                    a.src = '../build/mini/wx/assets/' + name + '.mp3';
                });
            return names.length;
        });
        let buttons = 0;
        for (const code of cases) {
            await show(code);
            await page.locator('#listen').waitFor({ state: 'attached' });
            const p = page.locator('.detail .phone');
            const checks = await p.evaluate((el) => {
                const r = el.getBoundingClientRect();
                const bad = [];
                if (
                    Math.abs(el.offsetWidth - 390) > 1 ||
                    Math.abs(el.offsetHeight - 780) > 1 ||
                    getComputedStyle(el).borderRadius === '50%'
                )
                    bad.push(['device frame']);
                for (const fixed of [
                    ['.wing', '.radar'],
                    ['.wing', '.combo'],
                    ['.paper', '.stick'],
                    ['.critSample', '.orb'],
                    ['.wing', '.bag'],
                ]) {
                    const parts = fixed.map((q) => el.querySelector(q)?.getBoundingClientRect());
                    const [a, b] = parts;
                    if (
                        a?.width &&
                        b?.width &&
                        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3 &&
                        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3
                    )
                        bad.push(fixed);
                }
                for (const b of el.querySelectorAll(
                    'button,.paper,.wing,.pill,.attr,.heading,.footnote,.line',
                )) {
                    const v = b.getBoundingClientRect();
                    if (
                        v.height &&
                        (v.x < r.x - 1 ||
                            v.y < r.y - 1 ||
                            v.right > r.right + 1 ||
                            v.bottom > r.bottom + 1 ||
                            b.scrollWidth > b.clientWidth + 2)
                    )
                        bad.push([
                            b.className,
                            b.textContent.slice(0, 24),
                            Math.round(v.bottom - r.y),
                            b.scrollWidth - b.clientWidth,
                        ]);
                }
                const taps = Array.from(el.querySelectorAll('button[data-go]'));
                for (const b of taps) {
                    const v = b.getBoundingClientRect();
                    const hit = document.elementFromPoint(v.x + v.width / 2, v.y + v.height / 2);
                    if (!b.contains(hit)) bad.push(['covered', b.dataset.go, hit?.className]);
                }
                return { bad, taps: taps.map((b) => b.dataset.go) };
            });
            if (checks.bad.length) issues.push([code, checks.bad]);
            await p.screenshot({ path: cd + code.replace('/', '_') + '.png' });
            buttons += checks.taps.length;
            for (const tap of checks.taps) assert(cases.includes(tap), 'missing ' + tap);
        }
        console.log(cases.length, buttons, JSON.stringify(issues), errors);
        const paths = [
            [
                'boss/enter',
                'boss/rage',
                'boss/defeat',
                'boss/loot',
                'atlas/drop',
                'atlas/path',
                'atlas/valley',
                'atlas/target',
                'atlas/track',
                'atlas/path',
            ],
            [
                'gear/compare',
                'gear/suit',
                'gear/forge',
                'gear/suit',
                'gear/back',
                'gear/compare',
                'gear/risk',
                'gear/heavy',
            ],
            ['hit/awaken', 'hit/impact', 'hit/burst', 'hit/dense', 'hit/danger', 'hit/awaken'],
            [
                'retry/loss',
                'retry/dodge',
                'retry/ready',
                'retry/report',
                'retry/loss',
                'retry/wave',
                'retry/confirm',
                'retry/wave',
            ],
            ['retry/wave', 'retry/ready14', 'retry/wave', 'retry/confirm', 'retry/ready12', 'retry/wave'],
            ['atlas/marks', 'atlas/job', 'atlas/charge', 'hit/awaken'],
            ['atlas/marks', 'atlas/time', 'retry/dodge'],
            ['atlas/valley', 'atlas/team', 'atlas/track', 'atlas/target'],
            [
                'event/shop',
                'event/trade',
                'event/shop',
                'event/trade',
                'event/bought',
                'event/spring',
                'atlas/valley',
            ],
            ['event/weather', 'event/shop', 'event/spring', 'event/trial', 'retry/dodge'],
        ];
        let taps = 0;
        for (const [from, ...steps] of paths) {
            await show(from);
            for (const k of steps) {
                await page
                    .locator('.detail [data-go="' + k + '"]')
                    .first()
                    .tap();
                await page.waitForFunction(
                    (id) => !!document.querySelector('.detail .phone.' + id.replace('/', '.state-')),
                    k,
                );
                taps++;
            }
        }
        const widths = [320, 360, 390, 430, 720, 1024, 1440];
        for (const width of widths) {
            await page.setViewportSize({ width, height: width > 750 ? 924 : 750 });
            await page.evaluate(() => {
                location.hash = 'all';
            });
            await page.waitForSelector('.deck');
            if (!(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)))
                issues.push([width, 'overview overflow']);
            for (const code of cases) {
                await show(code);
                const bad = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
                if (bad) issues.push([width, code, 'overflow']);
            }
        }
        const result = {
            screens: cases.length,
            clips,
            buttons,
            paths: paths.length,
            taps,
            widths,
            errors,
            issues,
        };
        console.log(JSON.stringify(result));
        fs.writeFileSync(cd + 'check.json', JSON.stringify(result, null, 4) + '\n');
        assert.deepEqual(errors, []);
        assert.deepEqual(issues, []);
    }
} finally {
    await browser.close();
}
