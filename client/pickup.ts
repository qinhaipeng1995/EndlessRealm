import type { Battle } from '../shared/battle.ts';
import { comparePiece, jobName, pieceName } from '../shared/equipment.ts';
import { pickupQuality } from './dropGlow.ts';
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
            if (show && b.hp && !recent.remaining && recent.stones) {
                signature = '';
                button.hidden = false;
                button.dataset.quality = '0';
                button.dataset.summary = 'true';
                button.setAttribute('disabled', '');
                delete button.dataset.piece;
                icon.src = 'client/assets/icons/stone.svg';
                title.textContent = '已分解普通装备 ×' + recent.stones;
                detail.textContent = '';
                action.textContent = '晶石 +' + recent.stones;
                button.setAttribute('aria-label', title.textContent + '，' + action.textContent);
                recent.advance(delta);
                return true;
            }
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
                if (!p || (b.inventory.worn[p.slot] === p.id) !== recent.equipped) {
                    button.hidden = true;
                    return false;
                }
                signature = key;
                const name = jobName(pieceName(p), b.job);
                const swap = recent.action === 'upgrade' && b.inventory.swaps?.some(pair => pair.current === p.id);
                const stats = recent.equipped
                    ? recent.delta + (swap ? ' · 旧装已保护' : '')
                    : recent.delta || comparePiece(b.inventory, p, b.job);
                delete button.dataset.summary;
                button.removeAttribute('disabled');
                icon.src = 'client/assets/icons/' + gearIcon(p, b.job) + '.svg';
                const tag = recent.action === 'fill' ? '已穿上 ' :
                    recent.action === 'upgrade' ? '已换上 ' : recent.action === 'keep' ? '已留包 ' : '';
                title.textContent = tag + pickupQuality(p) + ' · ' + name;
                detail.textContent = stats;
                action.textContent =
                    recent.action === 'keep' || swap ? '对比 ›' : recent.equipped ? '查看 ›' :
                    recent.ids.size > 1 ? '查看 ' + count + ' 件 ›' : '查看 ›';
                button.classList.toggle('swap-pick',!!swap);
                button.style.setProperty('--shine', COLORS[p.quality]);
                button.dataset.quality = String(p.quality);
                button.dataset.piece = String(p.id);
                button.setAttribute(
                    'aria-label',
                    '已拾取' + title.textContent + '，' + stats + '，查看装备',
                );
            }
            button.hidden = false;
            recent.advance(delta);
            return true;
        },
    };
}
