import { showGear } from './client/gearPanel.ts';
import { createGear, type Armor, type Piece } from './shared/equipment.ts';

// 独立试玩仅保留本次页面内存。无战斗、存档和房间连接。
const panel = document.querySelector<HTMLElement>('#veil section')!;
const jobs = ['御剑使', '血怒战士', '元素术士', '星界召唤师'];
const kinds: Armor[] = ['light', 'heavy', 'cloth', 'leather'];
function sample(index: number) {
    const s = createGear(true, true);
    s.gold = 12000;
    s.stones = 120;
    const add = (slot: number, quality: number, extra: Partial<Piece> = {}) => {
        const p: Piece = {
            slot, id: s.next++, set: 0, level: 15, quality, plus: 0, fail: 0,
            affix: slot === 3 ? 'hp' : 'attack', amount: 2, enchant: null, ...extra,
        };
        s.items.push(p);
        return p.id;
    };
    for (let slot = 1; slot <= 7; slot++) {
        s.worn[slot] = add(slot, 2, slot <= 4 ? { armor: kinds[index] } : {});
    }
    add(7, 1, { locked: true });
    add(5, 2);
    add(6, 0);
    add(2, 1, { armor: 'cloth' });
    add(4, 0, { armor: 'heavy' });
    add(0, 5, { level: 30 });
    add(1, 4, { armor: kinds[index], plus: 2 });
    add(4, 5, { armor: kinds[index], plus: 3 });
    for (const armor of kinds) add(2, 3, { armor });
    return s;
}
function launch(index: number) {
    showGear(panel, sample(index), 23, () => true, () => launch((index + 1) % jobs.length),
        jobs[index], undefined, undefined,
        { label: '切换职业并重置样例', button: '换', title: '试衣间 · 点换切职业' });
}
launch(0);
