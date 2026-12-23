import { GEAR as C } from '../../configs/equipment.ts';
import type { Battle } from '../../shared/battle.ts';
import {
    jobName,
    masteryCount,
    pieceName,
    pieceStats,
    quote,
    salvagePreview,
    type Piece,
    type Stat,
} from '../../shared/equipment.ts';
import { pill, label } from './hud.ts';

export type ForgeAction =
    | 'enhance'
    | 'inherit'
    | 'reroll'
    | 'enchant'
    | 'salvage'
    | 'batch';

const TITLES = {
    enhance: '强化',
    inherit: '继承',
    reroll: '重铸',
    enchant: '附魔',
    salvage: '分解',
    batch: '批量分解',
};
const INK = '#19455b';
const MUTED = '#50707b';
const MINT = '#067e74';
const RUST = '#b44529';
const CARD_X = [97, 195, 293];
const STATS = ['#ba5030', '#3573be', '#178251'];

function worn(b: Battle, p: Piece) {
    return b.inventory.items.find((i) => i.id === b.inventory.worn[p.slot]);
}

function reason(
    b: Battle,
    p: Piece | undefined,
    action: ForgeAction,
    card: Stat | undefined,
) {
    const level = C.unlock[action === 'batch' ? 'salvage' : action];
    if (b.level < level) return level + ' 级开启';
    const bag = b.inventory;
    if (action === 'batch')
        return salvagePreview(bag).length ? '' : '没有可批量分解的装备';
    if (!p || !bag.items.some((i) => i.id === p.id)) return '请重新选择装备';
    const source = worn(b, p);
    if (action === 'salvage') {
        if (p.id === 1) return '初始装备不可分解';
        if (p.locked) return '请先解除锁定';
        if (source?.id === p.id) return '请先卸下装备';
    }
    if (action === 'inherit') {
        if (!source || source.id === p.id) return '请先穿戴另一件同部位装备';
        if (!source.plus && !source.enchant && !source.fail)
            return '穿戴的装备没有可转移的效果';
        if (p.plus || p.enchant || p.fail) return '目标已有强化、保底或附魔';
    }
    if (action === 'enhance' && p.plus >= C.enhanceOdds.length)
        return '强化已满级';
    if (action === 'enchant') {
        if (!card) return '请选择一张附魔卡';
        if (card === p.enchant) return '已附魔相同效果';
        if (!bag.cards[card]) return '附魔卡不足，可挑战首领获取';
    }
    const { cost, stones } = quote(p, action);
    if (bag.gold < cost || bag.stones < stones) return '材料不足，请补足后再试';
    return '';
}

export function hitForge(
    x: number,
    y: number,
    b: Battle,
    p: Piece | undefined,
    action: ForgeAction,
    card: Stat | undefined,
): 'cancel' | 'confirm' | Stat | null {
    if (action === 'enchant' && Math.abs(y - 300) <= 46) {
        const i = CARD_X.findIndex((cx) => Math.abs(cx - x) <= 46);
        if (i >= 0) return C.affixes[i];
    }
    if (Math.abs(y - 514) > 25) return null;
    if (Math.abs(x - 110) <= 61) return 'cancel';
    if (Math.abs(x - 275) <= 70 && !reason(b, p, action, card))
        return 'confirm';
    return null;
}

const bonus = (key: Stat, amount: number) =>
    C.labels[key] + ' +' + C.units[key] * amount;

export function drawForge(
    g: CanvasRenderingContext2D,
    b: Battle,
    p: Piece | undefined,
    action: ForgeAction,
    card: Stat | undefined,
): void {
    const bag = b.inventory;
    const error = reason(b, p, action, card);
    const danger = action === 'batch' || action === 'salvage';
    const name = (i: Piece) => jobName(pieceName(i), b.job);
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,36,54,.66)';
    g.fillRect(-1000, -1000, 2390, 2693);
    const line = (text: string, y: number, size = 15, color = INK) =>
        label(g, text, 195, y, size, color, 284);
    pill(g, 26, 144, 338, 418, 32, '#83beb8');
    pill(g, 26, 138, 338, 418, 32, '#fffef6');
    line(TITLES[action], 177, 24, danger ? RUST : INK);
    line(
        action === 'batch'
            ? '仅分解背包中的普通和精良装备'
            : p
              ? C.qualities[p.quality] + ' · ' + name(p)
              : '',
        214,
        16,
        MUTED,
    );
    if (action !== 'enchant')
        pill(g, 48, 244, 294, 112, 20, danger ? '#ffefda' : '#e2f7f0');
    let warning = '';
    if (danger) {
        const list = action === 'batch' ? salvagePreview(bag) : p ? [p] : [];
        const stones = list.reduce((sum, i) => sum + i.quality + 1, 0);
        line('将分解 ' + list.length + ' 件', 269);
        line('强化石 +' + stones, 302, 22, RUST);
        line(
            '持有 ' + bag.stones + '  →  ' + (bag.stones + stones),
            334,
            14,
            MUTED,
        );
        if (action === 'batch') {
            line('已穿戴、已锁定和初始装备会保留', 384, 14);
            line('有强化、保底或附魔的装备也会保留', 413, 14);
        } else if (p) {
            line(
                '强化 +' +
                    p.plus +
                    '  ·  保底 ' +
                    p.fail +
                    '  ·  ' +
                    (p.enchant ? C.cards[p.enchant].name : '无附魔'),
                384,
            );
            line('强化和附魔材料不会退回', 413, 14);
        }
        warning = '分解后无法找回';
    } else if (p) {
        const { cost, stones, odds } = quote(p, action);
        if (action === 'enhance') {
            const key = C.main[p.slot];
            const next = Math.min(C.enhanceOdds.length, p.plus + 1);
            const wornIds = bag.worn.slice();
            wornIds[p.slot] = p.id;
            const full = masteryCount({ ...bag, worn: wornIds }, b.job) === 4;
            const newStat = pieceStats({ ...p, plus: next }, b.job, full)[key];
            line('+' + p.plus + '  →  +' + next, 269, 21, MINT);
            line(
                C.labels[key] + '  ' + pieceStats(p, b.job, full)[key] + '  →  ' + newStat,
                302,
                18,
            );
            line(
                '成功率 ' +
                    odds / 100 +
                    '%   ·   保底 ' +
                    p.fail +
                    '/' +
                    C.pity,
                333,
                15,
            );
            warning =
                odds === 10000
                    ? '本次必定成功'
                    : '失败消耗材料，保留装备和强化等级';
        } else if (action === 'inherit') {
            const from = worn(b, p);
            if (from) {
                line('来源 · ' + name(from), 269);
                line(
                    '强化 +' +
                        from.plus +
                        '   保底 ' +
                        from.fail +
                        '/' +
                        C.pity,
                    302,
                    18,
                    MINT,
                );
                line(from.enchant ? C.cards[from.enchant].name : '无附魔', 334);
            } else line('未穿戴同部位装备', 300);
            line('免费转移到 ' + name(p), 384);
            line('原装备保留，强化、保底和附魔清空', 413, 14);
            warning = '转移后仍穿戴原装备';
        } else if (action === 'reroll') {
            line('当前词条 · ' + bonus(p.affix, p.amount), 269);
            line('随机获得下列一项', 301, 14, MUTED);
            line(
                C.affixes
                    .filter((k) => k !== p.affix)
                    .map(
                        (k) =>
                            bonus(k, 1) +
                            (p.quality
                                ? '～' + C.units[k] * (p.quality + 1)
                                : ''),
                    )
                    .join('  或  '),
                333,
                17,
                MINT,
            );
            warning = '会替换原词条，属性可能降低';
        } else {
            C.affixes.forEach((key, index) => {
                const x = CARD_X[index];
                const active = key === card;
                pill(g, x - 46, 251, 92, 98, 18, active ? MINT : '#dbe9e7');
                pill(
                    g,
                    x - 43,
                    254,
                    86,
                    92,
                    15,
                    active ? '#dcfff0' : '#f6fbfa',
                );
                label(g, C.cards[key].name, x, 276, 16, STATS[index]);
                label(g, bonus(key, C.cardPower), x, 301, 14, INK);
                label(g, '持有 ' + bag.cards[key], x, 327, 13, MUTED);
            });
            warning = p.enchant
                ? '消耗 1 张卡并覆盖' + C.cards[p.enchant].name
                : '消耗 1 张所选附魔卡';
        }
        if (action !== 'inherit') {
            line(
                '金币  ' + bag.gold + ' / ' + cost,
                384,
                15,
                bag.gold < cost ? RUST : INK,
            );
            line(
                stones
                    ? '强化石  ' + bag.stones + ' / ' + stones
                    : '无需强化石',
                413,
                15,
                bag.stones < stones ? RUST : MUTED,
            );
        }
    }
    line(error || warning, 456, 14, error || danger ? RUST : MUTED);
    pill(g, 49, 489, 122, 50, 23, '#e1eeef');
    label(g, '取消', 110, 514, 17, INK);
    pill(
        g,
        205,
        489,
        140,
        50,
        23,
        error ? '#dbe5e6' : danger ? '#bf5030' : MINT,
    );
    label(g, '确认' + TITLES[action], 275, 514, 17, error ? MUTED : '#ffffff');
    g.restore();
}
