import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startPartyServer } from '../server/party.mjs';

const split = process.argv.includes('--split');
import { existsSync } from 'node:fs';
const publicSplit = !split && !process.argv.includes('--hd') && !process.argv.includes('--audio-preview') && existsSync('build/mini/wx/packs');
const hd = !publicSplit && (split || process.argv.includes('--hd'));
const shots = split ? 'build/subpackages/' : hd ? 'build/hd/' : '';
const awake=process.argv.includes('--awake');
const platformUnderTest=process.argv.includes('--awake-tt')?'tt':'wx';
const jobs=['血怒战士','元素术士','御剑使','星界召唤师'];
const outfits = process.argv.includes('--outfits');
const rageCheck=process.argv.includes('--rage');
const jadeCheck = process.argv.includes('--jade');
if (jadeCheck && (!awake || !outfits)) throw Error('御剑使复核需要四职业及穿戴样例');
if (outfits && !awake) throw Error('穿戴联机测试需要同时启用 --awake');
// 三种完整套装，第四席复用晨风并通过不同强化和品质区分。
function expectedLook(seat) {
    return {
        sets: Array(8).fill((seat - 1) % 3),
        glow: [0, 5, 10, 12][seat - 1],
        qualities: Array.from({ length: 8 }, (_, slot) => 2 + ((slot + seat - 1) % 4)),
    };
}
function verifyLooks(peers) {
    assert.equal(peers.length, 3);
    for (const peer of peers) {
        assert.deepEqual(peer.look, expectedLook(peer.seat));
        for (const key of ['inventory', 'worn', 'items', 'gold', 'cards', 'stones'])
            assert.ok(!(key in peer), '队友快照不应携带个人资产 ' + key);
    }
}
async function fixture(){
    const {DatabaseSync}=await import('node:sqlite');
    const {createParty,addMember}=await import('../shared/party.ts');
    const {RULES}=await import('../configs/battle.ts');
    const {splitTraveler}=await import('../server/traveler.mjs');
    const {mkdtempSync}=await import('node:fs');
    const db=mkdtempSync('build/awake-fixture-')+'/world.sqlite';
    const initial=await startPartyServer({db});
    await initial.close();
    const sql=new DatabaseSync(db);
    try{
        for(const [i,job] of jobs.entries()){
            const base=i%2?'法师':'剑士';
            const b=addMember(createParty(91),1,base);
            b.level=RULES.awakenAt;
            b.promote(job);
            assert.equal(b.job,job);
            b.energy=RULES.chargeMax;
            if (outfits) {
                const { createGear } = await import('../shared/equipment.ts');
                const gear = createGear(true, true);
                const look = expectedLook(i + 1);
                gear.items = look.sets.map((set, slot) => ({
                    ...gear.items[0],
                    id: slot + 1,
                    slot,
                    set,
                    quality: look.qualities[slot],
                    plus: slot === 0 ? look.glow : 0,
                }));
                gear.next = gear.items.length + 1;
                gear.worn = gear.items.map((item) => item.id);
                gear.revision++;
                b.inventory = gear;
                b.hp = b.maxHealth;
            }
            const {hero}=splitTraveler(b);
            sql.prepare('INSERT INTO travelers VALUES(?,?,?)').run(platformUnderTest+':77111'+(i+1)+':'+base,platformUnderTest+':314159',JSON.stringify(hero));
        }
    }finally{sql.close()}
    return startPartyServer({db});
}
const server=await (awake?fixture():startPartyServer());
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
    if (jadeCheck||rageCheck) await page.addInitScript(() => {
        const draw = CanvasRenderingContext2D.prototype.drawImage;
        window.rageLayers=0;
        window.jadeDraws = { body: 0, blade: 0 };
        CanvasRenderingContext2D.prototype.drawImage = function(img,...args) {
            if(img.width===2048&&img.height===1292&&args.length===8)window.rageLayers++;
            if (img.width===2304 && img.height===1368 && args.length===8) {
                if (args[1]<1080) window.jadeDraws.body++;
                else window.jadeDraws.blade++;
            }
            return draw.call(this,img,...args);
        };
    });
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
        [1, 2, 3, 4].map((seat) => prepare(seat,platformUnderTest)),
    );
    const [host, friend] = players;
    await host.page.screenshot({ path: shots + '.test-mini_party_lobby.png' });
    for (const player of players) player.save = await solo(player.page);
    assert.equal((await join(host)).peers.length, 0);
    await Promise.all(players.slice(1).map(join));
    if (process.argv.includes('--speed')) {
        await host.page.evaluate(() => {
            const pen = document.querySelector('canvas').getContext('2d');
            const original = pen.fillText;
            pen.fillText = function(text,...args) {
                if (text === '好友房统一使用 1×') window.locked = true;
                if (text === '战斗倍速') window.speedPicker = true;
                return original.call(this,text,...args);
            };
        });
        await host.page.mouse.click(296,34);
        await host.page.waitForFunction(()=>window.locked);
        assert.ok(!await host.page.evaluate(()=>window.speedPicker));
        await host.page.screenshot({path:'build/sp01/shots/wx_party.png'});
        console.log('SP01 微信四人房锁定 1×，点击仅提示');
    }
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
    if(awake){
        if (outfits) {
            for (const state of full) verifyLooks(state.peers);
            if(rageCheck){
                for(const {page,seat} of players){
                    await page.waitForFunction(()=>window.rageLayers>=18);
                    console.log(platformUnderTest,seat,'rage layers',await page.evaluate(()=>window.rageLayers));
                }
            }
            if (jadeCheck) {
                await Promise.all(players.map(async ({ page, seat }) => {
                    await page.waitForFunction(() => window.jadeDraws.body>=2);
                    const seen = await page.evaluate(() => window.jadeDraws);
                    assert.equal(seen.blade,0);
                    console.log(platformUnderTest,'R7',seat===3?'本人':'队友',seat,seen);
                }));
            }
            await Promise.all(players.map(async ({ page, seat }) => {
                await frame(page);
                await page.screenshot({ path: 'build/' + platformUnderTest + '_outfit_' + seat + '.png' });
            }));
        }
        for(const state of full) for(const peer of state.peers){
            assert.equal(peer.job,jobs[peer.seat-1]);
            assert.equal(peer.awakened,undefined);
        }
        await Promise.all(players.map(async({page})=>{
            const [result]=await Promise.all([
                watch(page,'act',s=>s.battle.awakened>0&&s.battle.energy===0),
                page.mouse.click(318,542)
            ]);
            assert.ok(result.tick>0);
        }));
        const active=await Promise.all(players.map(({page})=>watch(page,'move',s=>
            s.peers.length===3&&s.peers.every(p=>p.awakened>0))));
        if (outfits) for (const state of active) verifyLooks(state.peers);
        await Promise.all(players.map(async({page,seat})=>{
            await frame(page);
            await page.screenshot({path:'build/'+platformUnderTest+'_wake_'+seat+'.png'});
        }));
        await Promise.all(players.map(async({page},i)=>{
            await watch(page,'move',s=>s.peers.length===3&&s.peers.every(p=>
                p.awakened>0&&p.awakened<active[i].peers.find(a=>a.seat===p.seat).awakened));
            await watch(page,'move',s=>s.battle.awakened===0&&s.peers.length===3&&s.peers.every(p=>p.awakened===undefined));
        }));
        await frame(host.page);
        await host.page.screenshot({path:'build/'+platformUnderTest+'_wake_end.png'});
        console.log('四职业同步觉醒、队友倒计时与结束清理通过');
    }else assert.equal(full[0].peers.filter((p) => p.job === '法师').length, 2);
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
    if (outfits) {
        verifyLooks(rejoined.peers);
        verifyLooks((await watch(friend.page, 'move', s => s.peers.length === 3)).peers);
        await frame(friend.page);
        await friend.page.screenshot({ path: 'build/' + platformUnderTest + '_outfit_rejoin.png' });
    }
    // 上面已验证主动离房。短时挂起不释放席位，回来后仍应沿用原票据。
    const nextMove = () => host.page.waitForRequest(r =>
        r.url() === server.url + '/party' && r.postDataJSON().op === 'move');
    const original = (await nextMove()).postDataJSON();
    assert.ok(original.ticket);
    const unexpected = [];
    const track = (r) => {
        if (r.url() !== server.url + '/party') return;
        const { op } = r.postDataJSON();
        if (op === 'leave' || op === 'join') unexpected.push(op);
    };
    host.page.on('request', track);
    await host.page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await host.page.waitForTimeout(260);
    const [resumed, resumedRequest] = await Promise.all([
        watch(host.page, 'move', s => s.peers.length === 3),
        nextMove(),
        host.page.evaluate(() => dispatchEvent(new Event('pageshow'))),
    ]);
    host.page.off('request', track);
    assert.deepEqual(unexpected, []);
    assert.equal(resumedRequest.postDataJSON().ticket, original.ticket);
    await frame(host.page);
    assert.equal(resumed.peers.length, 3);
    if (outfits) {
        verifyLooks(resumed.peers);
        verifyLooks((await watch(friend.page, 'move', s => s.peers.length === 3)).peers);
        console.log(platformUnderTest + ' 四席八槽、强化品质、觉醒、离队重入与前后台外观同步通过');
    }
    for (const p of players) assert.equal(await solo(p.page), p.save);
    const tt = await prepare(1, platformUnderTest==='wx'?'tt':'wx');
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
