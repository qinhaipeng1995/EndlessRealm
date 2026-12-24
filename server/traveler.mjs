import { addMember, restoreParty } from '../shared/party.ts';
import { restoreGear } from '../shared/equipment.ts';

// 只允许明确属于角色的值跨世界。技能前摇、冰场、救援者与特效依赖原场景。
const HERO_KEYS = [
    'level',
    'kills',
    'bossRecords',
    'benefits',
    'milestones',
    'xp',
    'points',
    'hp',
    'downMs',
    'defeat',
    'ranks',
    'extras',
    'frost',
    'formation',
    'pairVersion',
    'iceReady',
    'moon',
    'companion',
    'started',
    'shield','toxin',
    'timer',
    'inventory',
    'checkpoint',
    'job',
    'energy',
    'awakened',
    'pulse',
    'attack',
    'fire',
    'bolt',
    'hurt',
];
const VISIT_KEYS = ['player', 'facing', 'drops', 'lost'];
const WORLD_KEYS = [
    'seed',
    'boundCamp',
    'spirit',
    'waypoint',
    'patrol',
    'completed',
    'claimed',
    'ruins',
];
function pick(state, keys) {
    const result = {};
    for (const key of keys) {
        if (Object.hasOwn(state, key) && state[key] !== undefined)
            result[key] = state[key];
    }
    return result;
}

export function splitTraveler(b) {
    const hero = { version: 1, ...pick(b, HERO_KEYS) };
    // 营地保护按角色计时，同一时间轴上的冷却不能通过连续换房刷新。
    if (b.world.nextProtection !== undefined)
        hero.nextProtection = b.world.nextProtection;
    const visit = {
        version: 1,
        ...pick(b, VISIT_KEYS),
        world: pick(b.world, WORLD_KEYS),
    };
    return structuredClone({ hero, visit });
}

// 地面的装备以及遗失箱内装备仍占用角色编号。旧档可能缺少背包或编号下限。
function inventoryFor(hero, visit) {
    const gear =
        hero?.inventory === undefined
            ? restoreGear(undefined, hero?.gear, hero?.equipped)
            : structuredClone(hero.inventory);
    if (
        !gear ||
        !Array.isArray(gear.items) ||
        !Number.isSafeInteger(gear.next) ||
        gear.next < 1
    )
        throw Error('角色装备存档异常');
    const uids = new Set();
    let starter = false;
    function reserve(piece) {
        if (!Number.isSafeInteger(piece.id) || piece.id < 1)
            throw Error('装备编号异常');
        if (piece.uid !== undefined) {
            if (uids.has(piece.uid)) throw Error('装备实例重复');
            uids.add(piece.uid);
        }
        if (piece.id === 1) starter = true;
        gear.next = Math.max(gear.next, piece.id + 1);
    }
    for (const piece of gear.items) reserve(piece);
    for (const cell of Object.values(visit?.drops?.cells ?? {}))
        for (const drop of Object.values(cell))
            if (drop.piece) reserve(drop.piece);
    for (const chest of visit?.lost?.chests ?? [])
        for (const piece of chest.items) reserve(piece);
    if (hero?.inventory === undefined && !starter && gear.next > 1)
        gear.starterPending = true;
    return gear;
}

export function enterTraveler(p, seat, job, hero, visit) {
    for (const part of [hero, visit]) {
        if (
            part !== undefined &&
            (!part ||
                typeof part !== 'object' ||
                Array.isArray(part) ||
                (part.version !== undefined && part.version !== 1))
        )
            throw Error('旅途存档版本异常');
    }
    if (Object.hasOwn(p.members, seat)) throw Error('席位已使用');
    const arena = Object.values(p.members)[0];
    if (
        (arena && arena.world.seed !== p.seed) ||
        (visit?.world?.seed !== undefined && visit.world.seed !== p.seed)
    )
        throw Error('世界种子不符');
    // 通过现有队伍恢复逻辑校验存档，失败时不对目标房间进行写入。
    const temp = { ...p, members: { ...p.members } };
    const member = addMember(temp, seat, job);
    if (p.members[0]) member.player = { ...p.members[0].player };
    const state = {
        ...member,
        ...pick(hero ?? {}, HERO_KEYS),
        ...pick(visit ?? {}, VISIT_KEYS),
        world: { ...member.world, ...pick(visit?.world ?? {}, WORLD_KEYS) },
        inventory: inventoryFor(hero, visit),
    };
    const protection = hero?.nextProtection ?? visit?.world?.nextProtection;
    if (protection !== undefined) state.world.nextProtection = protection;
    const b = restoreParty({ ...p, members: { [seat]: state } }).members[seat];
    if (arena) {
        b.world.explored = arena.world.explored;
        b.enemies = arena.enemies;
        b.waves = arena.waves;
        b.wave = arena.wave;
    }
    p.members[seat] = b;
    return b;
}
