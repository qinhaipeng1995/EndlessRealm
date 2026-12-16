import type { Battle } from '../shared/battle.ts';
import { comparePiece, jobName, pieceName } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';
import { gearIcon } from './gearPanel.ts';

import { RecentGear } from './recentGear.ts';
export { RecentGear };
const COLORS = [
    '#e3f2f7',
    '#8affb6',
    '#80ecff',
    '#efbaff',
    '#ffbd83',
    '#ffe979',
];
export function pickupTray(button: HTMLElement, bag: HTMLElement) {
    const recent = new RecentGear();
    const icon = button.querySelector('img')!;
    const title = button.querySelector('strong')!;
    const detail = button.querySelector('small')!;
    const action = button.querySelector('em')!;
    let last = 0,
        signature = '';
    return {
        recent,
        update(b: Battle, now: number, show: boolean) {
            const delta = Math.max(0, Math.min(100, now - last));
            last = now;
            const count = String(recent.ids.size);
            if (bag.dataset.new !== count) bag.dataset.new = count;
            if (!show || !recent.remaining || !recent.focus || !b.hp) {
                button.hidden = true;
                return false;
            }
            const key = [recent.focus, b.inventory.revision, count, b.job].join(
                '/',
            );
            if (key !== signature) {
                const p = b.inventory.items.find(
                    (item) => item.id === recent.focus,
                );
                if (!p || b.inventory.worn[p.slot] === p.id) {
                    button.hidden = true;
                    return false;
                }
                signature = key;
                const name = jobName(pieceName(p), b.job);
                const stats = comparePiece(b.inventory, p);
                icon.src = 'client/assets/icons/' + gearIcon(p, b.job) + '.svg';
                title.textContent = GEAR.qualities[p.quality] + ' · ' + name;
                detail.textContent = stats;
                action.textContent =
                    recent.ids.size > 1 ? '查看 ' + count + ' 件 ›' : '查看 ›';
                button.style.setProperty('--shine', COLORS[p.quality]);
                button.dataset.quality = String(p.quality);
                button.dataset.piece = String(p.id);
                button.setAttribute(
                    'aria-label',
                    '已拾取' + title.textContent + '，' + stats + '，查看装备',
                );
            }
            button.hidden = false;
            recent.remaining = Math.max(0, recent.remaining - delta);
            return true;
        },
    };
}
