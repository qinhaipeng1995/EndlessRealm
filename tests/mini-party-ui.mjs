import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startPartyServer } from '../server/party.mjs';

const split = process.argv.includes('--split');
import { existsSync } from 'node:fs';
const publicSplit = !split && !process.argv.includes('--hd') && !process.argv.includes('--audio-preview') && existsSync('build/mini/wx/packs');
const hd = !publicSplit && (split || process.argv.includes('--hd'));
const shots = split ? 'build/subpackages/' : hd ? 'build/hd/' : '';
const server = await startPartyServer();
const room = '314159';
const errors = [];
let browser;

const frame = (page) =>
    page.evaluate(
        () =>
            new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve()),
                ),
            ),
    );

const solo = (page) =>
    page.evaluate(() =>
        Object.keys(localStorage)
            .map((key) => [
                key,
                key.replace(/^(?:hd|split)-preview\./, 'browser-only.').replace(/^browser-only\.p[2-4]\./, 'browser-only.'),
            ])
            .filter(([, key]) =>
                /^browser-only\.endless-realm\.mini\.(wx|tt)\.v\d+(\.sword|\.mage)?$/.test(
                    key,
                ),
            )
            .sort()
            .map(([key]) => localStorage.getItem(key))
            .join('\n'),
    );

async function watch(page, op, matches = () => true) {
    const response = await page.waitForResponse(async (r) => {
        if (
            r.url() !== server.url + '/party' ||
            r.request().postDataJSON().op !== op
        )
            return false;
        if (!r.ok()) return true;
        return matches(await r.json());
    });
    assert.ok(response.ok(), op + ' HTTP ' + response.status());
    const { peers, tick, battle } = await response.json();
    return { peers, tick, x: battle?.player.x };
}

async function enterDigits(page, y, value) {
    await page.mouse.click(195, y);
    await page.mouse.click(87, 509);
    for (const digit of value) {
        const key = digit === '0' ? 10 : Number(digit) - 1;
        await page.mouse.click(
            87 + 108 * (key % 3),
            350 + 53 * Math.floor(key / 3),
        );
    }
}

async function openLobby(page, seat) {
    await page.mouse.click(195, 550);
    await frame(page);
    await enterDigits(page, 134, '77111' + seat);
    await enterDigits(page, 198, room);
    await page.mouse.click(69 + 84 * (seat - 1), 282);
}

async function walk(page) {
    await page.mouse.move(58, 520);
    await page.mouse.down();
    await page.mouse.move(120, 520);
}

let context;
async function prepare(seat, platform = 'wx') {
    const page = await context.newPage();
    if (hd) await page.route('**/build/mini/mini-*.html*', route =>
        route.fulfill({ path: (split ? 'build/subpackages/mini-' : 'build/hd/mini/mini-') + platform + '.html', contentType: 'text/html; charset=utf-8' }));
    page.setDefaultTimeout(12000);
    page.on('pageerror', (error) => errors.push(error.name));
    await page.goto(
        server.url + '/build/mini/mini-' + platform + '.html?player=' + seat,
    );
    await page.waitForFunction(
        () =>
            document
                .querySelector('canvas')
                .getContext('2d')
                .getImageData(90, 583, 1, 1).data[0] > 185,
    );
    if (seat % 2 === 0) await page.mouse.click(285, 255);
    await page.mouse.click(195, 583);
    await frame(page);
    await walk(page);
    await frame(page);
    await page.mouse.up();
    await page.mouse.click(357, 33);
    await frame(page);
    await openLobby(page, seat);
    const save = await solo(page);
    assert.ok(save, '单机移动后应有独立存档');
    return { page, save, seat, platform };
}

async function join({ page, seat, platform }) {
    const [snapshot, request] = await Promise.all([
        watch(page, 'join'),
        page.waitForRequest(
            (r) =>
                r.url() === server.url + '/party' &&
                r.postDataJSON().op === 'join',
        ),
        page.mouse.click(195, 591),
    ]);
    const data = request.postDataJSON();
    assert.ok(
        data.room === room && data.seat === seat && data.platform === platform,
        '平台、房号和席位应与输入一致',
    );
    await frame(page);
    return snapshot;
}

try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    context = await browser.newContext({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    const players = await Promise.all(
        [1, 2, 3, 4].map((seat) => prepare(seat)),
    );
    const [host, friend] = players;
    await host.page.screenshot({ path: shots + '.test-mini_party_lobby.png' });
    for (const player of players) player.save = await solo(player.page);
    assert.equal((await join(host)).peers.length, 0);
    await Promise.all(players.slice(1).map(join));
    const full = await Promise.all(
        players.map(({ page }) =>
            watch(page, 'move', (s) => s.peers.length === 3),
        ),
    );
    for (const [index, state] of full.entries()) {
        assert.deepEqual(
            state.peers.map((p) => p.seat).sort(),
            [1, 2, 3, 4].filter((s) => s !== index + 1),
        );
    }
    assert.equal(full[0].peers.filter((p) => p.job === '法师').length, 2);
    await walk(host.page);
    const moved = await watch(friend.page, 'move', (s) =>
        s.peers.some((p) => p.seat === 1 && p.player.x > full[0].x + 8),
    );
    await host.page.mouse.up();
    await friend.page.screenshot({ path: shots + '.test-mini_party.png' });
    await host.page.mouse.click(357, 33);
    await frame(host.page);
    await Promise.all([
        watch(host.page, 'leave'),
        host.page.mouse.click(195, 550),
    ]);
    const remaining = await watch(
        friend.page,
        'move',
        (s) => s.peers.length === 2 && s.peers.every((p) => p.seat !== 1),
    );
    assert.ok(remaining.tick > moved.tick);
    await walk(friend.page);
    await watch(
        friend.page,
        'move',
        (s) => s.battle.player.x > remaining.x + 8,
    );
    await friend.page.mouse.up();
    assert.ok((await solo(host.page)) === host.save, '离队应保留单机存档');
    await frame(host.page);
    await openLobby(host.page, 1);
    const rejoined = await join(host);
    assert.ok(rejoined.tick >= remaining.tick);
    assert.deepEqual(rejoined.peers.map((p) => p.seat).sort(), [2, 3, 4]);
    await Promise.all([
        watch(host.page, 'leave'),
        host.page.evaluate(() => dispatchEvent(new Event('pagehide'))),
    ]);
    await host.page.evaluate(() => dispatchEvent(new Event('pageshow')));
    await frame(host.page);
    assert.equal((await join(host)).peers.length, 3);
    for (const p of players) assert.equal(await solo(p.page), p.save);
    const tt = await prepare(1, 'tt');
    assert.equal((await join(tt)).peers.length, 0);
    assert.equal((await watch(tt.page, 'move')).peers.length, 0);
    assert.equal((await watch(friend.page, 'move')).peers.length, 3);
    for (const { page, save } of [tt]) {
        assert.ok((await solo(page)) === save, '联机不能覆盖单机存档');
    }
    assert.deepEqual(errors, []);
    console.log(
        '双端小游戏预览通过四人组队、移动同步、离队重入与平台存档隔离测试',
    );
} finally {
    await browser?.close();
    await server.close();
}
