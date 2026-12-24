import assert from 'node:assert/strict';

// 仅供 EQ06 审稿对比的算术模型，不加载游戏或读写存档。
const age = [0, 74999, 75000, 84999, 85000, 89999, 90000, 90001];
const seconds = age.map(n => Math.ceil(Math.max(0, 90000 - n) / 1000));
assert.deepEqual(seconds, [90,16,15,6,5,1,0,0]);
const colours = seconds.map(s => !s ? 'end' : s <= 5 ? 'red' : s <= 15 ? 'amber' : 'hidden');
assert.deepEqual(colours, ['hidden','hidden','amber','amber','red','red','end','end']);
const cases = [89999,90000,90001];
assert.deepEqual(cases.map(n=>n<=90000), [true,true,false]); // 边界前或压线已完成拾取
assert.deepEqual(cases.map(n=>n<90000), [true,false,false]); // 始终满包且无其他操作
const elapsed = [50000,0,0,0,39000]; // 同世界、单机暂停、离线、其他世界、原世界继续
assert.equal(90000 - elapsed.reduce((n,t)=>n+t,0), 1000);

// 假设每秒开始时落一件，不发生拾取。在每段末件刚出现后统计。
const rows = [60,90,180,600,1800].map(duration => {
    const ages = Array.from({length:duration}, (_,i)=>duration-1-i);
    const kept = ages.filter(a=>a<90).length;
    assert.equal(kept,Math.min(duration,90));
    return { duration, original:duration, kept, expired:duration-kept };
});
console.table(rows);
console.log('EQ06 arithmetic preview only. Boundary, active time and retention checks passed.');
