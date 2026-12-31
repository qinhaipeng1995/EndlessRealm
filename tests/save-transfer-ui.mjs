// 双击端模拟：暂停菜单导出存档码 → 剪贴板 → 修改后导入覆盖 → 取消/确认分支。
import assert from 'node:assert/strict';
import { decodeSaveCode, encodeSaveCode } from '../shared/saveCode.ts';

export async function checkTransfer({ p, boot, tap, step, fire, key }) {
    await boot();
    await tap(195, 583);
    await step(2);
    await tap(357, 33);
    await step(2);
    const labels = () => p.evaluate(() => window.labels.slice(-40));
    let seen = await labels();
    assert.ok(seen.includes('冒险暂停'), '应进入暂停面板');
    assert.ok(seen.includes('导出存档') && seen.includes('导入存档'), '暂停面板应有存档按钮');

    await p.evaluate(() => (window.labels = []));
    await tap(91, 258);
    await step(2);
    const code = await p.evaluate(() => window.clipboard || '');
    const exported = decodeSaveCode(code);
    assert.equal(exported.ok, true, '导出的存档码应可校验');
    assert.ok(
        (await labels()).some((t) => String(t).includes('存档码已复制')),
        '应提示已复制',
    );
    const battle = JSON.parse(JSON.stringify(exported.snapshot.battle));
    const level = battle.level;

    battle.level = level + 5;
    const incoming = encodeSaveCode({ ...exported.snapshot, battle });
    await p.evaluate((c) => (window.clipboard = c), incoming);
    await p.evaluate(() => (window.labels = []));
    await tap(299, 258);
    await step(2);
    seen = await labels();
    assert.ok(seen.includes('导入存档'), '应弹出覆盖确认');
    assert.ok(
        seen.some((t) => String(t).includes('将覆盖当前进度')),
        '确认框要提示覆盖',
    );

    await tap(299, 258);
    await step(2);
    await tap(120, 383);
    await step(2);
    const beforeImport = await p.evaluate((k) => window.storage[k], key);
    if (beforeImport) assert.equal(JSON.parse(beforeImport).battle.level, level, '取消后原存档不变');

    await tap(299, 258);
    await step(2);
    await tap(270, 383);
    await step(10);
    const rawAfter = await p.evaluate((k) => window.storage[k], key);
    assert.ok(
        rawAfter && rawAfter.startsWith('{'),
        '导入应写入存档: ' + (await labels()).slice(-8).join('|'),
    );
    const stored = JSON.parse(rawAfter);
    assert.equal(stored.battle.level, level + 5, '确认后写入导入的等级');
    assert.equal(stored.battle.timer, battle.timer);
    // 导入后回到战斗：再点暂停应重新出现暂停面板，说明确认框已关闭。
    await p.evaluate(() => (window.labels = []));
    await tap(357, 33);
    await step(2);
    assert.ok((await labels()).includes('冒险暂停'), '导入后应回到可操作状态');
    console.log('双端模拟：暂停菜单导出/导入存档、取消与覆盖确认通过');
}
