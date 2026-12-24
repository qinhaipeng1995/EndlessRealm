import type { AutoCommand } from '../shared/autoGear.ts';
import { autoGear, type GearState } from '../shared/equipment.ts';

export const OPTIONS = [
    ['wear', '自动穿戴', '补空位，有明确提升就换', 'jade_armor'],
    ['salvage', '自动分解普通装备', '只拆无用白装，精良及以上保留', 'stone'],
] as const;
export const AUTO_RULES = [
    '品质、攻防和生命不降，保留套装奖励',
    '换下的旧装和有用的白装都留包',
    '只处理开启后新掉落的无用白装',
    '不清理背包，不拆换下的装备',
    '有提升、能激活套装或获推荐的都留',
    '分解后无法找回',
];

export class AutoOptions {
    confirm?: AutoCommand;
    busy = false;
    message = '';
    result(message: string) {
        this.busy = false;
        this.message = message;
    }
    select(key: 'wear' | 'salvage' | 'cancel' | 'confirm', s: GearState): AutoCommand | undefined {
        if (this.busy) return;
        this.message = '';
        const pref = autoGear(s);
        if (key === 'cancel') {
            this.confirm = undefined;
            return;
        }
        if (key === 'confirm') {
            const command = this.confirm;
            this.confirm = undefined;
            if (!command) return;
            this.busy = true;
            return { ...command, confirmed: true };
        }
        const command: AutoCommand = { type: 'autoGear', key, enabled: !pref[key], version: pref.version };
        if (key === 'salvage' && command.enabled) {
            this.confirm = command;
            return;
        }
        this.busy = true;
        return command;
    }
}

export const MATERIALS = [
    ['stone','晶石 · 打磨属性','自动分解无用白装，每件得 1 晶石'],
    ['star','精粹 · 提升强化等级','到营地或找首领精灵手动分解'],
    ['xp','碎片 · 制作装备','每 5 枚同套碎片可合 1 枚纹章'],
] as const;
