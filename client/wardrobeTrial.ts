import { createGear } from '../shared/equipment.ts';
import { showGear } from './gearPanel.ts';

// 独立展示页只用内存中的样例，既不载入冒险存档，也不连接服务器。
function sample(set: number) {
    const state = createGear(true);
    state.gold = 3600;
    state.stones = 128;
    state.cards = { attack: 3, defense: 3, hp: 3 };
    for (const style of [set, 0, 3 - set]) {
        for (let slot = 7; slot >= 0; slot--) {
            if (!style && !slot) continue;
            const id = state.next++;
            const worn = style === set;
            state.items.push({
                ...state.items[0],
                id,
                slot,
                set: style,
                level: 18,
                quality: worn ? 4 : style ? 5 : 2,
                plus: worn ? (slot ? 2 : 12) : 0,
            });
            if (worn) state.worn[slot] = id;
        }
    }
    return state;
}

// 与定稿同一套装和背包数量，仅供预览，使用正常属性计算。
function jadeSample() {
    const state = sample(1);
    const worn = state.items.filter((p) => state.worn.includes(p.id));
    for (const p of worn) {
        p.set = 0;
        p.quality = [5, 3, 3, 2, 3, 5, 3, 2][p.slot];
        p.plus = 0;
    }
    state.items = worn;
    const cells = [
        [0, 2, 5],
        [1, 2, 3],
        [2, 2, 2],
        [7, 2, 1],
        [4, 2, 2],
        [6, 2, 1],
        [5, 0, 2],
        [7, 1, 3],
        [2, 1, 5],
        [4, 1, 3],
        [0, 0, 2],
        [6, 0, 5],
        [3, 0, 2],
    ];
    for (const [slot, set, quality] of cells.reverse())
        state.items.push({ ...worn[0], id: state.next++, slot, set, quality });
    return state;
}
const jade = location.hash === '#jade';
const samples = [jade ? jadeSample() : sample(1), sample(2)];
const panel = document.querySelector<HTMLElement>('#veil section')!;
function openTrial(index: number) {
    showGear(
        panel,
        samples[index],
        jade ? 23 : 28,
        () => true,
        () => openTrial(1 - index),
        index ? '元素术士' : '御剑使',
        undefined,
        undefined,
        {
            label: '切换职业',
            button: jade ? '‹' : '换人',
            title: jade ? '角色装备' : '体验 · 不存档',
        },
    );
}
openTrial(0);
