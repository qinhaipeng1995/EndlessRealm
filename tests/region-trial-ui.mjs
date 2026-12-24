import assert from 'node:assert/strict';
import { WAVES } from '../configs/waves.ts';

export async function checkRegions({
    p,
    chooseAt,
    fire,
    step,
    waitHd,
    hasLabel,
    screenshot,
}) {
    const before = await p.evaluate(() => JSON.stringify(window.storage));
    for (let i = 0; i < 6; i++) {
        const n = i + 1,
            name = WAVES.regions[n].name;
        await chooseAt(85 + (i % 3) * 110, 209 + Math.floor(i / 3) * 121);
        await chooseAt(195, 565);
        await hasLabel('地域试炼');
        await screenshot('region_card_' + n);
        await p.evaluate(() => {
            window.labels = [];
            window.hdDrawn = {};
        });
        await chooseAt(195, 284);
        await hasLabel(name + ' · 4.0 秒');
        await waitHd('region_forms');
        await hasLabel('按住画面开始');
        await fire('TouchStart', 160, 370, 1);
        await step(4);
        await fire('TouchCancel', 160, 370, 1);
        await step(2);
        await hasLabel('按住继续');
        await fire('TouchStart', 160, 370, 1);
        await fire('TouchEnd', 160, 370, 1);
        await step([4, 64, 78, 54, 75, 98][i]);
        await screenshot('region_trial_' + n);
        await step(245);
        await hasLabel('本轮结束');
        if (n === 6) await hasLabel('蓝盾加速');
        if (n === 2) await hasLabel('回复已用');
        await chooseAt(296, 555);
        await p.evaluate(() => (window.labels = []));
        await fire('TouchStart', 150, 365, 2);
        await fire('TouchMove', 150, 280, 2);
        await waitHd('mage');
        await step(40);
        await fire('TouchEnd', 150, 280, 2);
        await step(210);
        await hasLabel('本轮结束');
        await chooseAt(94, 555);
        await hasLabel('返回图鉴');
        await chooseAt(195, 565);
        assert.equal(
            await p.evaluate(() => JSON.stringify(window.storage)),
            before,
        );
    }
}
