import type { Command } from '../shared/partyActions.ts';
import {
    campAt,
    nearbyCamp,
    campVisible,
    discoveredCamps,
    acceptPatrol,
    itinerary,
    patrolInfo,
    travel,
    turnIn,
} from '../shared/camps.ts';
import type { Battle } from '../shared/battle.ts';
import { regionAt } from '../shared/world.ts';
import { GEAR } from '../configs/equipment.ts';
import { regionTrait } from '../shared/waves.ts';

const atlas = new Image();
atlas.src = 'client/assets/camp.webp';
export function drawCamps(g: CanvasRenderingContext2D, b: Battle) {
    if (!atlas.naturalWidth || !campVisible(b)) return;
    const { world: w, player: p } = b;
    const { cx, cy } = regionAt(w, p);
    const tile = atlas.naturalWidth / 2;
    function sprite(i: number, x: number, y: number, r: number) {
        g.fillStyle = '#174d453f';
        g.beginPath();
        g.ellipse(x, y, r * 0.42, r * 0.11, 0, 0, 7);
        g.fill();
        g.drawImage(
            atlas,
            (i % 2) * tile,
            Math.floor(i / 2) * tile,
            tile,
            tile,
            x - r / 2,
            y - r * 0.9,
            r,
            r,
        );
    }
    g.save();
    for (let i = cx - 1; i <= cx + 1; i++)
        for (let j = cy - 1; j <= cy + 1; j++) {
            const c = campAt(w, i, j);
            if (!c || Math.abs(c.x - p.x) > 270 || Math.abs(c.y - p.y) > 470)
                continue;
            const { x, y } = c;
            sprite(0, x, y, 98);
            sprite(1, x + 63, y + 12, 51);
            if (!w.completed?.[c.key]) sprite(2, x - 48, y + 11, 36);
            sprite(3, x - 23, y + 17, 40);
        }
    const q = patrolInfo(w);
    if (q && !q.done) {
        const { x, y } = q.target;
        g.translate(x, y);
        g.strokeStyle = '#fff4a3';
        g.lineWidth = 2;
        g.fillStyle = '#ffda393d';
        g.beginPath();
        g.arc(0, 0, q.stage === 2 ? 185 : 44, 0, 7);
        g.fill();
        g.stroke();
        const glow = g.createLinearGradient(0, -105, 0, 0);
        glow.addColorStop(0, '#ffe46600');
        glow.addColorStop(1, '#ffec68');
        g.fillStyle = glow;
        g.fillRect(-9, -105, 18, 105);
        for (let k = 0; k < 6; k++) {
            g.fillStyle = '#71482c';
            g.beginPath();
            g.ellipse(
                Math.cos(k * 1.047) * 12,
                Math.sin(k * 1.047) * 7,
                7,
                4,
                0,
                0,
                7,
            );
            g.fill();
        }
        if (q.stage === 2) {
            g.fillStyle = '#ff8124';
            g.beginPath();
            g.moveTo(-13, -2);
            g.lineTo(3, -33 + Math.sin(b.timer / 90) * 4);
            g.lineTo(12, 0);
            g.fill();
        }
    }
    g.restore();
}
export function campHint(b: Battle) {
    if (b.warning || b.shield > 0 || b.waves.phase === 'boss') return '';
    const q = patrolInfo(b.world);
    if (!q)
        return b.level === 5 && !b.world.completed?.['0,0'] && !b.world.ruins
            ? '地图 · 营地接委托，遗迹找秘匣'
            : '';
    if (q.done) return '回到' + q.camp.name + '领取奖励';
    if (q.stage < 2) return '点亮烽火　' + q.stage + ' / 2';
    return (
        (Math.hypot(b.player.x - q.target.x, b.player.y - q.target.y) > 185
            ? '回到金圈内'
            : '守住烽火') +
        '　' +
        q.kills +
        ' / ' +
        q.goal
    );
}
export function openCamp(
    panel: HTMLElement,
    b: Battle,
    save: () => void,
    close: () => void,
    gear: () => void,
    remote?: (command: Command) => void,
) {
    const c = nearbyCamp(b);
    if (!c) {
        close();
        return;
    }
    const w = b.world;
    const q = patrolInfo(w);
    const route = q ?? itinerary(w, c);
    const area = regionAt(w, c);
    const trait = regionTrait(area.index);
    const box = document.createElement('div');
    box.className = 'camp-panel';
    panel.replaceChildren(box);
    const intro = document.createElement('header');
    intro.innerHTML =
        '<div class="camp-icon merchant"></div><div>' +
        c.name +
        '<small>危险度 ' +
        area.danger +
        '　·　坐标 ' +
        c.cx +
        '，' +
        c.cy +
        '</small></div>';
    box.append(intro);
    function note(text: string) {
        const n = document.createElement('div');
        n.className = 'camp-note';
        n.textContent = text;
        box.append(n);
    }
    function action(label: string, fn: () => void, icon?: string) {
        const btn = document.createElement('button');
        if (icon)
            btn.innerHTML =
                '<span class="camp-icon ' +
                icon +
                '"></span><span>' +
                label +
                '</span>';
        else {
            btn.textContent = label;
            btn.className = 'go';
        }
        btn.onclick = fn;
        box.append(btn);
    }
    note(
        trait
            ? trait.name + ' · 额外经验 +' + trait.xp + '\n' + trait.hint
            : '向导阿栗　·　沿烽火寻找下一座营地。\n在地图上可以重新标记委托目标。',
    );
    const reward =
        '金币 ' +
        route.gold +
        ' · 强化石 ' +
        route.stones +
        ' · ' +
        GEAR.cards[route.card].name;
    if (q?.done && q.home === c.key) {
        action(
            '领取巡查奖励<small>' + reward + '</small>',
            () => {
                if (remote) {
                    remote({ type: 'turnIn', origin: c.key });
                    return;
                }
                if (turnIn(b)) {
                    save();
                    box.replaceChildren(intro);
                    note('巡查完成，已收到\n' + reward);
                    action('返回战斗', close);
                }
            },
            'quest',
        );
    } else if (q) {
        action(
            (q.done
                ? '返回' + q.camp.name
                : q.stage === 2
                  ? '守住烽火 ' + q.kills + ' / ' + q.goal
                  : '点亮烽火 ' + q.stage + ' / 2') +
                '<small>重新导航 · 原营地交付</small>',
            () => {
                if (remote) {
                    remote({ type: 'navigate', target: q.target });
                    return;
                }
                w.waypoint = q.target;
                close();
            },
            'quest',
        );
    } else if (!w.completed?.[c.key]) {
        action(
            '接取巡查委托<small>点亮两处烽火，在金圈内击败 ' +
                route.goal +
                ' 只怪物，返回这里领奖。</small><small>' +
                reward +
                '</small>',
            () => {
                if (remote) {
                    remote({ type: 'accept', origin: c.key });
                    return;
                }
                if (acceptPatrol(b)) close();
            },
            'quest',
        );
    } else note('本营地巡查已完成');
    const destinations = discoveredCamps(w).filter((t) => t.key !== c.key);
    if (destinations.length && b.waves.phase !== 'boss') {
        action(
            '营地传送<small>前往已探索营地 · ' +
                destinations.length +
                ' 处</small>',
            () => {
                box.replaceChildren(intro);
                note('选择落点，当前怪潮与委托继续。');
                const list = document.createElement('div');
                list.className = 'camp-scroll';
                box.append(list);
                destinations.sort(
                    (a, z) =>
                        Math.hypot(a.x - c.x, a.y - c.y) -
                        Math.hypot(z.x - c.x, z.y - c.y),
                );
                for (const d of destinations) {
                    action(
                        d.name +
                            '<small>坐标 ' +
                            d.cx +
                            '，' +
                            d.cy +
                            '　危险度 ' +
                            regionAt(w, d).danger +
                            '</small>',
                        () => {
                            if (remote) {
                                remote({
                                    type: 'travel',
                                    origin: c.key,
                                    target: d.key,
                                });
                                return;
                            }
                            if (travel(b, d.key)) close();
                        },
                        'portal',
                    );
                    list.append(box.lastChild!);
                }
                action('返回营地', () =>
                    openCamp(panel, b, save, close, gear, remote),
                );
            },
            'portal',
        );
    } else
        note(
            b.waves.phase === 'boss'
                ? '首领战期间暂停传送'
                : '探索新营地后开启传送',
        );
    if (b.gear)
        action(
            b.level >= 10 ? '营地铁匠 · 装备养成' : '查看行囊',
            gear,
            'tent',
        );
    action('返回战斗', close);
}
