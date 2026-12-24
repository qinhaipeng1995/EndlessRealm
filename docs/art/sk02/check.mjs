// 从项目根目录运行。导出审稿页自身截图，不进入游戏或读写存档。
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const root = 'docs/art/sk02/';
try {
    const page = await browser.newPage({
        viewport: { width: 1280, height: 923 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push(r.url()));
    await page.goto(pathToFileURL('docs/sk02.html').href);
    await page.waitForSelector('body[data-ready]', { timeout: 9000 });
    const capture = (id, name) =>
        page.locator(id).screenshot({ path: root + name + '_r1.png' });
    for (const [i, name] of [
        'fire',
        'moon',
        'frost',
        'bolt',
        'wind',
        'star',
    ].entries()) {
        await page.locator('#skills button').nth(i).click();
        assert.equal(await page.locator('#progression canvas').count(), 5);
        await capture('#growth', 'growth_' + name);
        await page.locator('#recipes button').nth(i).click();
        if (!i) await capture('#motion', 'motion');
    }
    await capture('#quality', 'quality');
    await capture('#pairing', 'pairing');
    await capture('#moon', 'moon_cards');
    await capture('#elements', 'elements_cards');
    await page.evaluate(() => {
        const overview = document.createElement('div');
        overview.className = 'grid';
        overview.id = 'overview';
        overview.style.cssText = 'width:1110px;gap:17px;padding:22px;background:#f5f6ee';
        for (const f of document.querySelectorAll('#fusion figure')) {
            const card = f.cloneNode(true);
            const shot = card.querySelector('.phone');
            shot.style.aspectRatio = '1.26';
            shot.style.borderRadius = '16px';
            shot.style.backgroundPositionY = shot.classList.contains('moon')?'51%':'50%';
            const formula = card.querySelector('.badge');
            const caption = card.querySelector('figcaption');
            caption.querySelector('button').remove();
            caption.querySelector('p').remove();
            const text = document.createElement('b');
            text.textContent = formula.textContent;
            text.style.cssText = 'font-size:15px;color:#456765';
            caption.append(text);
            formula.remove();
            overview.append(card);
        }
        document.querySelector('main').append(overview);
    });
    await capture('#overview', 'overview');
    await page.locator('#overview').evaluate(el => el.remove());
    await page.locator('#recipes button').first().click();
    await page.evaluate(() => {
        const s = document.createElement('div');
        s.id = 'strip';
        s.className = 'scroll';
        for (const [ms, mark] of [
            [0, '双招入场'],
            [176, '汇聚'],
            [440, '合并成功'],
            [728, '向侧边收起'],
            [800, '提示停留'],
        ]) {
            const range = document.getElementById('time');
            range.value = ms;
            range.dispatchEvent(new Event('input'));
            const f = document.createElement('figure'),
                copy = document.getElementById('movie').cloneNode(true);
            copy.removeAttribute('id');
            copy.querySelector('canvas')
                .getContext('2d')
                .drawImage(document.querySelector('#movie canvas'), 0, 0);
            const label = document.createElement('figcaption');
            label.textContent = ms + ' ms　' + mark;
            f.append(copy, label);
            s.append(f);
        }
        document.querySelector('main').append(s);
    });
    await capture('#strip', 'frames');
    await page.locator('#strip').evaluate((el) => el.remove());
    await page.locator('#moon button').nth(1).click();
    await page.waitForFunction(
        () => document.querySelector('#clock').textContent === '800 ms',
    );
    assert.equal(
        await page.locator('#recipes [aria-pressed=true]').innerText(),
        '寒霜剑域',
    );
    await page.locator('#slow').click();
    await page.locator('#play').click();
    await page.waitForTimeout(290);
    await page.locator('#play').click();
    assert.equal(await page.locator('#play').innerText(), '继续');
    await page.locator('#marks button').nth(2).click();
    assert.equal(await page.locator('#clock').innerText(), '440 ms');
    for (const width of [320, 390, 730, 768, 960, 1280]) {
        await page.setViewportSize({ width, height: 830 });
        const bad = await page.evaluate(() =>
            [...document.querySelectorAll('.book, .bar,.duo,.foot,button,body')]
                .filter((e) => e.scrollWidth > e.clientWidth + 1)
                .map((e) => e.className),
        );
        console.log(width, bad);
        assert.deepEqual(bad, []);
        if (width <= 390) {
            for (let i = 0; i < 5; i++)
                await page.locator('#stepper button').nth(i).click();
            assert.ok(
                await page
                    .locator('#progression')
                    .evaluate((x) => x.scrollLeft > 0),
            );
        }
    }
    assert.deepEqual(errors, []);
    console.log('五级成长、配方、动画、暂停、慢放、关键帧和六档页宽通过');
} finally {
    await browser.close();
}
