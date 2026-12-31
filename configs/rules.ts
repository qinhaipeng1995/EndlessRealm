// 玩法规则数值：debuff、隐蔽陷阱、区域与四角强度。只放数值，逻辑在 shared 下。
export const RULES = {
    debuffs: {
        // 被控时长减免（0.25 表示控制类 debuff 时长乘 0.75），后续可由装备/区域叠加。
        tenacity: 0,
        specs: {
            freeze: { name: '冰冻', control: true, ms: 1400, dps: 0, stack: 1 },
            stun: { name: '晕眩', control: true, ms: 1200, dps: 0, stack: 1 },
            knockback: { name: '击退', control: true, ms: 650, dps: 0, stack: 1, push: 80 },
            poison: { name: '中毒', control: false, ms: 6000, dps: 8, stack: 3 },
            burn: { name: '灼烧', control: false, ms: 3200, dps: 12, stack: 1 },
            break: { name: '破损', control: false, ms: 5000, dps: 6, taken: 0.08, stack: 1 },
            weak: { name: '虚弱', control: false, ms: 4000, move: 0.75, taken: 0.2, stack: 1 },
            blind: { name: '致盲', control: false, ms: 3000, vision: 0.55, stack: 1 },
            rage: { name: '狂暴', control: false, ms: 6000, dealt: 1.5, floor: 0.5, selfDps: 0.04, stack: 1 },
            collapse: { name: '血崩', control: false, ms: 5000, dealt: 2, floor: 1 / 3, selfDps: 0.12, stack: 1 },
        },
        // 敌人招式 → debuff；概率与时长在逻辑里按此表取，未列出的招式不附带。
        byMove: {
            touch: { kind: 'weak', chance: 0.25 },
            slam: { kind: 'stun', chance: 0.2 },
            shot: { kind: 'break', chance: 0.2 },
            dash: { kind: 'knockback', chance: 0.35 },
            fault: { kind: 'burn', chance: 0.2 },
            star: { kind: 'blind', chance: 0.2 },
            sweep: { kind: 'poison', chance: 0.25 },
            ring: { kind: 'freeze', chance: 0.2 },
            ranged: { kind: 'poison', chance: 0.2 },
        },
        // 玩家用技能命中时给怪上的 debuff（先只接两种，避免改动全部技能）。
        playerSkills: {
            ice: { kind: 'freeze', chance: 0.6 },
            fire: { kind: 'burn', chance: 0.5 },
        },
    },
    traps: {
        cell: 96,
        density: 0.08,
        specs: {
            rock: { name: '落石', damage: 0.12, ms: 0 },
            fire: { name: '火柱', damage: 0.1, ms: 0, burn: true },
            lava: { name: '岩浆', damage: 0.16, ms: 0 },
            swamp: { name: '沼泽', damage: 0.04, ms: 0, weak: 1 },
            ice: { name: '寒冰窟', damage: 0.05, ms: 0, freeze: 1 },
            spike: { name: '尖刺', damage: 0.1, ms: 0 },
        },
        cooldownMs: 4000,
    },
    materials: {
        baseCapacity: 40,
        capacityPer10: 15,
        oreWeight: 3,
        oreHeavyWeight: 4,
        materialMin: 1,
        materialMax: 2,
        fragmentWeight: 1,
        maxPlus: 24,
    },
    drops: {
        // 场上同时存在的装备上限；到顶后不再刷新装备，只保留碎片与经验。
        fieldGearCap: 5,
    },
    sell: {
        // 商人出售一律给金币，公式保持不变：round((base + 等级×perLevel) × (1 + 品质×perQuality))。
        base: 12,
        perLevel: 6,
        perQuality: 0.5,
    },
    essence: {
        // 分解产精粹（精粹的唯一来源）。以下按用户口径落表。
        weapon: 50,
        // 非武器装备（头盔/上衣/下装/鞋子/项链/戒指/手镯）用户未单列，先与武器同为 50（待确认）。
        armor: 50,
        // 碎片按村 1–6。
        fragmentByRegion: [6, 15, 50, 200, 300, 100],
        // 矿石按矿位计价，一槽 1–3 块同价。
        oreSlot: 50,
        // 武器碎裂后得到的碎片。
        brokenFragment: 5,
    },
    regions: {
        // 三段式走廊：安全区-衔接区-怪物区，跨区必须经过衔接区。
        lane: ['safe', 'buffer', 'monster', 'buffer', 'safe'] as const,
        strict: true,
        // 清完当前波次才允许从怪物区回安全区；避免开放地图被永久锁死。
        returnNeedsClear: true,
        // 四角强度（出生在右下安全乡）。
        corners: {
            safe: 'bottom-right',
            physical: 'bottom-left',
            magic: 'top-right',
            control: 'top-left',
        },
        physicalDamage: 1.25,
        magicResist: 0.25,
        controlMs: 0.7,
    },
} as const;

export type RuleConfig = typeof RULES;
