import { sample, ring, prepare } from './eq01-scenes.mjs';

// 与批准稿同一角色和物品。掉落后由拾取逻辑生成记录。
export function garden(mode = 'field') {
    const b = sample(), s = b.inventory;
    b.shield = 15000;
    const old = s.items[6];
    s.items.length = 8;
    s.items[2].set = 0;
    s.next = 7;
    s.items[7].id = s.worn[7] = s.next++;
    for (const [slot, quality, extra] of [
        [1,0], [4,1], [7,1,{locked:true}], [3,0,{fail:1}], [2,0,{locked:true}],
        [4,2,{set:1}], [0,3,{set:1}], [2,2,{set:1}], [5,4,{set:1}], [4,3], [2,4],
    ].reverse()) {
        prepare(b, {slot, quality, level:15, locked:false, ...extra}, false);
    }
    Object.assign(old, {id:s.next++, quality:0, level:23, set:1});
    s.worn[6] = old.id;
    ring(b, {quality:2});
    if (mode !== 'field') {
        b.settle(50,0);
        if (mode === 'full') while (s.items.length < 48) prepare(b,{quality:3},false);
    }
    return b;
}
