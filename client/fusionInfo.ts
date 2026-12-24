import { SKILLS as S } from '../configs/skills.ts';
import { RULES } from '../configs/battle.ts';
import type { Battle } from '../shared/battle.ts';
import {
    activeGroup,
    groupOf,
    activeIds,
    eligible,
    fusionTier,
    type Recipe,
} from '../shared/skillValues.ts';
import { info, comboTip } from './skillInfo.ts';

export const STAGES = ['未合并', '一阶', '二阶', '三阶'];
export type PairChoice = Extract<
    import('../shared/partyActions.ts').Command,
    { type: 'pair' }
>;
export const signs = ['火环', '雷链', '', '月轮', '', '', '', '', '冰阵'];
export function pairChoice(b: Battle, id: number): PairChoice {
    return {
        type: 'pair',
        recipe: id,
        version: b.pairVersion,
        spent: b.level - b.points,
    };
}
export function pairRow(b: Battle, id: number, preview?: PairChoice) {
    const recipe = S.fusion.recipes[id],
        ranks = b.skills,
        group = groupOf(id);
    const { tier, a, b: other } = progress(ranks, recipe);
    const equipped = tier > 0 && group === b.activeGroup,
        enable = !!tier && !!preview && group === groupOf(preview.recipe);
    const status = !tier
        ? a < 2 && other < 2
            ? '两招需 2 级'
            : '还差' +
              signs[a < 2 ? recipe.source : recipe.carrier] +
              ' ' +
              (2 - Math.min(a, other)) +
              ' 级'
        : enable
          ? '将启用'
          : equipped
            ? preview
                ? '将停用'
                : '使用中'
            : '可替换';
    return {
        recipe,
        tier,
        equipped,
        enable,
        status,
        parts:
            id === 1 || id === 5
                ? [recipe.carrier, recipe.source]
                : [recipe.source, recipe.carrier],
    };
}
export function pairSummary(b: Battle, choice: PairChoice) {
    const names = (group: number) =>
        activeIds(b.skills, group)
            .map((id) => S.fusion.recipes[id].name)
            .join('、');
    return [names(b.activeGroup), names(groupOf(choice.recipe))];
}
export function progress(ranks: number[], recipe: Recipe) {
    const a = ranks[recipe.source],
        b = ranks[recipe.carrier];
    const tier = fusionTier(a, b);
    const goal = S.fusion.thresholds[Math.min(2, tier)];
    return { tier, goal, a, b };
}
export function progressHint(b: Battle, ranks: number[], recipe: Recipe) {
    const { tier, goal, a, b: other } = progress(ranks, recipe);
    if (tier === 3) return '已满阶 · ' + recipe.effect;
    const result = tier ? '升至' + STAGES[tier + 1] : b.activeGroup>=0 ? '解锁' : '合并';
    if (a < goal && other < goal)
        return '两招都到 ' + goal + ' 级，可' + result;
    const name = info(b, a < goal ? recipe.source : recipe.carrier)[0];
    return name + '再升 ' + (goal - Math.min(a, other)) + ' 级即可' + result;
}
export function nextFusion(ranks: number[], index: number, preferred?: number) {
    if (![0, 1, 3, 8].includes(index)) return;
    const after = ranks.slice();
    after[index]++;
    const group = activeGroup(after, activeGroup(ranks, preferred));
    const id = activeIds(after, group).find(
        (i) => eligible(after, i) > eligible(ranks, i),
    );
    if (id === undefined) return;
    const recipe = S.fusion.recipes[id],
        next = eligible(after, id);
    const title = recipe.name + ' · ' + STAGES[next];
    return {
        recipe,
        title,
        card: next === 1 ? '合并 · ' + recipe.name : title,
    };
}
export function upgradeMessage(b: Battle, index: number) {
    const change = nextFusion(b.skills, index, b.formation);
    const pair = S.combos.find(
        (c) => c.active === index || c.passive === index,
    );
    const old =
        pair && comboTip(b, index)?.changed ? info(b, pair.active)[1] : '';
    if (change)
        return (
            change.title +
            '｜' +
            (old ? '同时进化 · ' + old : change.recipe.effect)
        );
    if (old) return '组合进化 · ' + old;
    if (index === 2 && b.ranks[2] + 1 === RULES.evolution)
        return '普攻进化 · ' + info(b, index)[1];
    return '';
}
