import { RULES as R } from '../configs/battle.ts';
import { SKILLS as S } from '../configs/skills.ts';
import type { Battle } from '../shared/battle.ts';
import { nearbyCamp } from '../shared/camps.ts';
import { icePower, moonPower } from '../shared/skillValues.ts';
import { nextFusion } from './fusionInfo.ts';
import { goalHint } from './skillGoal.ts';
import { comboTip, damageLabel, info, tip } from './skillInfo.ts';

const colors = [
    ['#a33b16', '#ffe6c5'], ['#6439a4', '#f0e4ff'], ['#026a61', '#ccf4e8'],
    ['#006857', '#c7f6e4'], ['#a13956', '#ffe1df'], ['#226e83', '#e2f3f5'],
    ['#336832', '#daf3ba'], ['#845310', '#ffe7bb'], ['#13598c', '#d9efff'],
];
const passive = ['', '', '', '', '生命', '防御', '移动', '辅助'];

export function serviceNearby(b: Battle) {
    return !!nearbyCamp(b) || !!(b.world.spirit && !b.world.spirit.away);
}

// 觉醒或场景服务占据右下时，升级入口回到独立的右侧空位。
export function choiceToggleY(b: Battle) {
    return (!b.novice && b.level >= R.awakenAt) || serviceNearby(b) ? 232 : 543;
}

function benefit(b: Battle, i: number, n: number) {
    if (i === 3) return ['贯穿伤害', String(moonPower(n))];
    if (i === 4) return ['生命上限', '+18'];
    if (i === 5) return ['物防、元素防', '+12'];
    if (i === 8) return ['首段伤害', String(icePower(n))];
    const line = tip(b, i, n).split(' · ')[0];
    const split = line.lastIndexOf(' ');
    return [line.slice(0, split), line.slice(split + 1)];
}

// 两种渲染共用预览。追踪仅标记现有候选，不改变生成顺序。
export function skillChoice(b: Battle, i: number, target = -1) {
    const ranks = b.skills;
    const n = ranks[i] + 1;
    const [name, evo, , icon] = info(b, i);
    const goal = goalHint(ranks, target, i, b.activeGroup);
    const fusion = nextFusion(ranks, i, b.formation);
    const combo = comboTip(b, i);
    const evolved = i === 2 ? n >= R.evolution : b.evolved(i) || combo?.changed;
    const upgrade = n > 1;
    const [label, value] = benefit(b, i, n);
    const [ink, tint] = goal ? ['#86521c', '#ffe9aa'] : colors[i];
    let hint = combo?.desc.replaceAll(' Lv.', '').replace(' ＋ ', ' + ') ?? '';
    const active = S.combos.find(pair => pair.passive === i)?.active;
    const evolvedName = active === undefined ? evo : info(b, active)[1];
    if (combo?.changed) hint = '组合进化 · ' + evolvedName;
    else if (i === 2) hint = n === R.evolution ? '可进化 · ' + evo :
        n > R.evolution ? '已进化' : upgrade ? R.evolution + '级进化' : '';
    else if (i === 4) hint = '立即恢复 18';
    else if (hint.startsWith('已组合')) hint = '已组合 · ' + evolvedName;
    return {
        title: (evolved && evo && !fusion ? evo : name) + (upgrade ? ' ' + n : ''),
        kind: (damageLabel(b, i) || passive[i]) + (upgrade ? ' · 升级' : ' · 新技能'),
        icon, badge: icon === 'fire' ? 0 : icon === 'bolt' ? 1 : icon === 'wind' ? 2 : -1,
        label, value, ink, tint,
        hint: fusion?.card ?? goal ?? hint,
        goal: goal ? S.fusion.recipes[target].name : '',
        combo: !!(goal || fusion || combo?.changed || (i === 2 && n === R.evolution)),
    };
}
