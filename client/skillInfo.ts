import * as V from '../shared/skillValues.ts';
import { SKILLS as S } from '../configs/skills.ts';
import { RULES as R } from '../configs/battle.ts';
import type { Battle } from '../shared/battle.ts';
import { CAREERS } from '../configs/careers.ts';

export function info(b: Battle, i: number) {
    if (b.job === '元素术士' && i === 2)
        return ['陨星', '天火陨星', '扩大陨石溅射', 'star'] as const;
    if (b.job === '血怒战士' && i === 0)
        return ['旋风斩', '狂怒旋风', '近身增伤20%', 'fire'] as const;
    if (i === 2 && b.isMage) return S.mage;
    const card = S.cards[i];
    const name = (b.isMage ? S.mageNames : S.swordNames)[i];
    return name ? ([name, card[1], card[2], card[3]] as const) : card;
}
export function jobHint(b: Battle, i: number) {
    if (!S.slowMs[i]) return '';
    if (b.job === '血怒战士' && i === 2) return '第三斩砸地 · 命中回复4点';
    if (b.job === '血怒战士' && i === 0) return '普攻距离内增伤20%';
    if (b.job === '御剑使' && i === 2) return '第三斩追加至多三把飞剑';
    if (b.job === '星界召唤师' && i === 2) return '星兽集火 · 普攻五级进化';
    if (b.job === '元素术士' && i === 8) return '每段冻结非首领追击320毫秒';
    if (b.job === '元素术士' && i === 1) return '对减速或冻结目标增伤30%';
    if (!b.isMage)
        return i === 2
            ? '近战三连斩 · 第三斩增伤50%'
            : '近身命中蓄剑势 · 满两层下次普攻重斩';
    return (
        (i === 0 ? '敌脚下引爆 · ' : '') +
        '非首领追击减速40% · ' +
        S.slowMs[i] +
        '毫秒'
    );
}
export function damageLabel(b: Battle, i: number) {
    if (i === 2) return b.isMage ? '元素' : '物理';
    if (i === 3) return '物理';
    if (i === 0 || i === 1 || i === 8) return '元素';
    return '';
}
function directions(b: Battle, n: number) {
    return n < R.evolution ? '单向' : b.extras[3] ? '四向' : '双向';
}
const degrees = (n: number) => Math.round((V.swordSweep(n) * 360) / Math.PI);
function cooldown(b: Battle, ms: number, fast = false) {
    const seconds = (ms * (1 - 0.04 * b.extras[4]) * (fast ? 0.8 : 1)) / 1000;
    return Number(seconds.toFixed(3)) + '秒';
}
// 当前等级与预览等级调用同一入口。只展示基础值，防止把最终扣血量与技能威力混为一谈。
export function skillLine(b: Battle, i: number, n: number) {
    if (!n && i !== 2) return '未学习';
    const quick = n >= R.evolution;
    switch (i) {
        case 0:
            return (
                '威力 ' +
                V.flamePower(n) +
                ' · 半径 ' +
                V.flameRadius(n) +
                ' · 冷却 ' +
                cooldown(b, R.fireDelay, quick)
            );
        case 1:
            return (
                '威力 ' +
                V.boltPower(n) +
                ' · 至多 ' +
                V.boltTargets(n) +
                ' 个 · 冷却 ' +
                cooldown(b, R.boltDelay, quick)
            );
        case 2:
            return (
                '基础 ' +
                V.basicPower(n) +
                (b.isMage
                    ? ' · 射程 ' + V.starRange(n) + ' · 溅射 ' +
                      (V.starSplash(n) + (b.job === '元素术士' ? CAREERS.meteorBonus : 0))
                    : ' · 距离 ' +
                      V.swordRange(n, b.job) +
                      ' · 横扫 ' +
                      degrees(n) +
                      '°')
            );
        case 3:
            return (
                directions(b, n) +
                ' · 威力 ' +
                V.moonPower(n) +
                ' · 冷却 ' +
                cooldown(b, S.moonDelay)
            );
        case 4:
            return '生命上限 +' + 18 * n + ' · 每次学习恢复 18';
        case 5:
            return '防御 +' + 12 * n + ' · 物理与元素均生效';
        case 6:
            return '移动速度 +' + 5 * n + '%';
        case 7:
            return '四种自动技冷却 −' + 4 * n + '%';
        case 8: {
            const burst = quick && b.extras[2] > 0;
            return (
                (burst ? '前两段 ' : '每段 ') +
                V.icePower(n) +
                ' · 半径 ' +
                V.iceRadius(n) +
                (burst
                    ? ' · 末段 ' +
                      V.icePower(n, true) +
                      ' 半径 ' +
                      V.iceRadius(n, true)
                    : ' · 共 ' + S.ice.hits + ' 段')
            );
        }
        default:
            return '';
    }
}
export function tip(b: Battle, i: number, n: number) {
    const faster = n === R.evolution ? ' · 冷却 −20%' : '';
    if (i === 0)
        return (
            '伤害 ' + V.flamePower(n) + ' · 半径 ' + V.flameRadius(n) + faster
        );
    if (i === 1)
        return (
            '伤害 ' +
            V.boltPower(n) +
            ' · 至多 ' +
            V.boltTargets(n) +
            ' 个' +
            faster
        );
    if (i === 2) {
        const bonus = '基础攻击 +' + (V.basicPower(n) - V.basicPower(n - 1));
        if (n === R.evolution) return bonus + ' · 普攻冷却 −14%';
        const benefit = b.isMage
            ? V.starSplash(n) > V.starSplash(n - 1)
                ? ' · 溅射半径 ' + (V.starSplash(n) + (b.job === '元素术士' ? CAREERS.meteorBonus : 0))
                : ''
            : V.swordRange(n, b.job) > V.swordRange(n - 1, b.job)
              ? ' · 距离 ' + V.swordRange(n, b.job)
              : V.swordSweep(n) > V.swordSweep(n - 1)
                ? ' · 横扫 ' + degrees(n) + '°'
                : '';
        return bonus + benefit;
    }
    if (i === 3) return directions(b, n) + '贯穿 · 每道伤害 ' + V.moonPower(n);
    if (i === 8)
        return (
            '冰霜三段 · 首段 ' +
            V.icePower(n) +
            (n >= R.evolution && b.extras[2]
                ? ' · 末段 ' + V.icePower(n, true)
                : '')
        );
    if (i === 5) return '物理与元素防御 +12';
    if (i === 6) return '移速 +5% · 合计 +' + n * 5 + '%';
    if (i === 7) return '自动技冷却 −4% · 合计 −' + n * 4 + '%';
    return info(b, i)[2];
}

export function comboTip(b: Battle, i: number) {
    const c = S.combos.find((x) => x.active === i || x.passive === i);
    if (!c) return null;
    const ranks = b.skills;
    const changed =
        ranks[c.active] + Number(i === c.active) >= R.evolution &&
        ranks[c.passive] + Number(i === c.passive) > 0 &&
        !b.evolved(c.active);
    return {
        changed,
        desc: changed
            ? '组合进化 · ' + c.description
            : b.evolved(c.active)
              ? '已组合 · ' + c.description
              : info(b, c.active)[0] +
                ' Lv.' +
                R.evolution +
                ' ＋ ' +
                info(b, c.passive)[0] +
                ' Lv.1',
    };
}
