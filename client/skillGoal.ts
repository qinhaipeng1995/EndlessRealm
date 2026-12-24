import { VENOM } from '../configs/ranged.ts';
import { SKILLS as S } from '../configs/skills.ts';
import { eligible, groupOf } from '../shared/skillValues.ts';
import type { Battle } from '../shared/battle.ts';
import { signs, STAGES } from './fusionInfo.ts';

const recipes = S.fusion.recipes;
const contains = (mask: number, i: number) => i >= 0 && !!(mask & (1 << i));
function ready(ranks: number[], except = -1) {
    let mask = 0;
    for (let i = 0; i < recipes.length; ++i)
        if (groupOf(i) !== except && eligible(ranks, i)) mask |= 1 << i;
    return mask;
}
export const learnedMask = (b: Battle) => ready(b.skills);
export function goalHint(ranks: number[], id: number, index: number, group: number) {
    const r = recipes[id];
    if (!r || (index !== r.source && index !== r.carrier)) return;
    const t = eligible(ranks, id);
    if (t === 3 || ranks[index] >= S.fusion.thresholds[t]) return;
    const next = ranks.slice();
    next[index]++;
    const level = eligible(next, id);
    if (level > t)
        return t ? '升至' + STAGES[level] :
            group >= 0 && groupOf(id) !== group ? '解锁 · 可换组' : '合并 · ' + r.name;
    const key = next[r.source] < next[r.carrier] ? r.source : r.carrier;
    return '还差' + signs[key] + ' ' + (S.fusion.thresholds[t] - next[key]) + ' 级';
}

// 只保留设备上的选择与未读位。等级、是否可替换均按当前角色重算。
export class SkillGoal {
    target = -1;
    unread = 0;
    private key = '';
    private recent = 0;
    private until = -1;
    private read: (key: string) => unknown;
    private write: (key: string, value: string) => void;
    constructor(read: (key: string) => unknown, write: (key: string, value: string) => void) {
        this.read=read;
        this.write=write;
    }
    load(b: Battle, platform: string, account = '') {
        this.key = 'endless-realm.goal.' + platform + '.' + (account || 'solo') + (b.isMage ? '.m' : '.s');
        this.target = -1;
        this.unread = this.recent = 0;
        try {
            const [id, mask] = JSON.parse(String(this.read(this.key) || '[]'));
            if (Number.isInteger(id) && recipes[id]) this.target = id;
            if (Number.isInteger(mask) && mask >= 0 && mask < 64)
                this.unread = mask & ready(b.skills, b.activeGroup);
        } catch {}
    }
    private save() {
        try {
            this.write(this.key, JSON.stringify([this.target, this.unread]));
            return true;
        } catch { return false; }
    }
    track(id: number) {
        if (!recipes[id]) return '';
        this.target = this.target === id ? -1 : id;
        return this.save() ? '' : '存储不可用，设置仅本次有效';
    }
    // 仅在本机学习成功或服务器确认时调用。重连、换组和读档不触发。
    learned(b: Battle, before: number) {
        const add = ready(b.skills, b.activeGroup) & ~before;
        if (!add) return;
        this.unread |= add;
        this.recent = add;
        this.until = b.timer + 2400;
        this.save();
    }
    focus(mask = this.unread) {
        return contains(mask, this.target) ? this.target : recipes.findIndex((_, i) => contains(mask, i));
    }
    has(page: number) {
        return S.fusion.tabs[page].some(id => contains(this.unread, id));
    }
    seen(page: number) {
        if (!this.has(page)) return;
        for (const id of S.fusion.tabs[page]) this.unread &= ~(1 << id);
        this.recent = 0;
        this.save();
    }
    reconcile(b: Battle) {
        this.recent = 0;
        if (this.unread) {
            this.unread &= ready(b.skills, b.activeGroup);
            this.save();
        }
    }
    extendNotice(extra: number) {
        if (this.recent) this.until += extra;
    }
    notice(b: Battle, blocked: boolean) {
        if (!this.recent) return;
        if (blocked || !b.hp || b.shield > 0 || b.warning || b.timer >= this.until ||
            b.waves.shots?.length || b.toxin?.inside || b.toxin?.stacks ||
            b.waves.pools?.some(p => p.left > VENOM.duration) ||
            b.enemies.some(e => e.warning || e.strike || e.cast || e.bottle)) {
            this.recent = 0;
            return;
        }
        const recipe = recipes[this.focus(this.recent)];
        const current = S.fusion.groups[b.activeGroup]?.filter(id => eligible(b.skills, id));
        if (!recipe || !current?.length) return;
        const total = recipes.filter((_, i) => contains(this.recent, i)).length;
        return { recipe, title: recipe.name + (total > 1 ? '等 ' + total + ' 组' : '') + '可换',
            detail: '仍在用' + current.map(i => recipes[i].name).join('、') };
    }
}
