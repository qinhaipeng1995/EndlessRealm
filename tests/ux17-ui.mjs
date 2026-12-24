import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from './ux17-scenes.mjs';
export async function checkExpedition({ p, platform, boot, tap, step, saved, browser }) {
    const folder = 'build/ux17/';
    fs.mkdirSync(folder, { recursive: true });
    const press = async (x, y) => {
        await p.evaluate(() => (window.labels = []));
        await tap(x, y);
        await step(2);
    };
    const take = async (name) => p.screenshot({ path: folder + platform + '_' + name + '.png' });
    const labels = () => p.evaluate(() => window.labels.join(' '));
    const has = async (txt) => {
        const all = await labels();
        assert(all.includes(txt), txt + ' ' + all.slice(-540));
    };
    const start = async (name) => {
        console.log(platform, name);
        await boot(JSON.stringify({ version: 1, platform, battle: sample(name) }));
        await press(195, 412);
        if (['boss', 'elder', 'queen'].includes(name)) {
            await take(name + '_entry');
            for (let i = 0; i < 4; i++) {
                if (await p.evaluate(() => !!window.hdDrawn.bosses)) break;
                await p.waitForTimeout(55);
                await step(1);
            }
        }
    };
    try {
        for (const [scene, name] of [['elder', '石壳长老'], ['queen', '星芒女王']]) {
            await start(scene);
            await has('首 领 降 临');
            await has(name);
            await take(scene);
        }
        await start('boss');
        await has('果冻王');
        await has('首 领 降 临');
        await take('boss');
        await press(202, 541);
        assert(!(await labels()).includes('跳过亮相'));
        await start('rage');
        await has('狂暴');
        await take('rage');
        await start('awake');
        await step(5);
        await take('awake');
        await start('loss');
        if ((await labels()).includes('原地复活')) {
            await take('revive_offer');
            await press(340, 190);
            assert(!(await labels()).includes('原地复活'));
        }
        await has('怎么躲');
        await take('loss');
        await press(310, 61);
        await has('危险范围');
        await take('dodge');
        await press(190, 511);
        await has('检查装备');
        await take('camp');
        await press(188, 246);
        await has('角色装备');
        for (const k of ['gear', 'risk']) {
            await start(k);
            await press(345, 103);
            await has('角色装备');
            await press(60, 489);
            await take(k + '_detail');
            await has('对比');
            await press(193, platform === 'wx' ? 690 : 655);
            await has('穿戴预览');
            await take(k);
            await press(264, 636);
            if (k === 'risk') {
                await has('负重提醒');
                await take('overload');
                await press(262, 635);
                await has('穿戴预览');
                assert.deepEqual((await saved()).inventory.worn, sample(k).inventory.worn);
                continue;
            }
            await has('套装共鸣');
            await take('suit');
            await press(99, 635);
            await has('穿戴预览');
            await take('back');
            await press(270, 638);
            await has('穿戴成功');
            assert.equal((await saved()).inventory.worn[0], 1);
        }
        if(process.argv.includes('--forge17')){
            await start('gear');
            await press(345,103);
            await press(60,489);
            await press(193,platform==='wx'?690:655);
            await p.evaluate(()=>{const t=Date.now();Date.now=()=>t});
            await press(264,636);
            await has('套装共鸣');
            await press(269,635);
            await has('确认强化');
            assert(!(await labels()).includes('强化成功'));
            await press(241,607);
            await has('强化成功');
            await take('forge');
            const inv=(await saved()).inventory;
            assert.equal(inv.items.find(q=>q.id===inv.worn[0]).plus,5);
        }
        for (const [name, title] of [
            ['shop', '林间商人'],
            ['spring', '星光泉'],
            ['trial', '限时试炼'],
        ]) {
            await start(name);
            await has(title);
            await take(name + '_field');
            await press(194, 169);
            await has('路过');
            await take(name);
            await press(278, 625);
            if (name === 'shop') {
                await has('确认购买');
                assert.equal((await saved()).inventory.gold, 260);
                await take('quote');
                await press(273, 626);
                await has('购买成功');
                await take('sold');
                const s = (await saved()).inventory;
                assert.equal(s.gold, 240);
                assert.equal(s.workshop.supply[0], 3);
            } else if (name === 'spring') {
                await has('路线确认');
                await press(268, 526);
                assert((await saved()).world.waypoint);
            } else {
                await has('退出练习');
                await press(118, 280);
                await step(6);
                await take('run');
                await press(279, 626);
                await has('继续');
                await press(100, 626);
                await has('路过');
            }
        }
        await start('atlas');
        await press(354, 33);
        await press(120, 90);
        await has('区域图册');
        await press(180, 512);
        await has('转职条件');
        await take('career');
        await press(41, 41);
        await press(297, 101);
        await has('探索足迹');
        await take('atlas');
        await press(314, 551);
        await has('保留原路线');
        await take('route');
        await press(100, 528);
        await has('探索足迹');
        await press(116, 623);
        await has('好友房');
        await take('team');
        await press(40, 39);
        await press(253, 626);
        await has('冒险成就');
        await take('marks');
        await press(177, 611);
        await has('个人最快纪录');
        await take('times');
        await press(305, 286);
        await has('退出练习');
        await take('practice');
        console.log(platform, 'UX17 OK');
    } catch (e) {
        console.error(e.message);
        await take('error');
        throw e;
    }
    if (platform === 'tt') {
        const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        try {
            await page.addInitScript(
                (json) => {
                    localStorage.setItem('endless-realm.preview.1', json);
                    const ctx = CanvasRenderingContext2D.prototype,
                        txt = ctx.fillText;
                    window.labels = [];
                    ctx.fillText = function (text, ...a) {
                        window.labels.push(String(text));
                        return txt.call(this, text, ...a);
                    };
                },
                JSON.stringify(sample('gear')),
            );
            const web = async (name) => page.screenshot({ path: folder + 'web_' + name + '.png' });
            const label = async (text) =>
                page.waitForFunction((t) => window.labels.some((v) => v.includes(t)), text, {
                    timeout: 10000,
                });
            const click = async (x, y) => {
                const r = await page.locator('canvas').first().boundingBox();
                await page.touchscreen.tap(r.x + (r.width * x) / 390, r.y + (r.height * y) / 693);
            };
            await page.goto(pathToFileURL('index.html').href);
            await page.getByText('冒险手册', { exact: true }).first().tap();
            await label('区域图册');
            await click(298, 99);
            await label('探索足迹');
            await web('atlas');
            await click(262, 625);
            await label('冒险成就');
            await web('marks');
            await click(40, 41);
            await click(40, 41);
            await click(40, 41);
            await page.locator('#bag').tap({ timeout: 5000 });
            await page.locator('.gear-grid .gear-item').first().tap({ timeout: 5000 });
            await web('detail');
            await page.locator('[data-cmd="compare"]').tap({ timeout: 5000 });
            await label('穿戴预览');
            await web('gear');
            assert.deepEqual(errors, []);
            console.log('web UX17 OK');
        } finally {
            await page.close();
        }
    }
}
