import {upkeep} from './upkeep.ts';
import {advanceGround,migrateGround,validateGround} from './hazards.ts';
import {safety,spiritHere,confine,baseAt,foot} from './boundaries.ts';
import { mergeBossRecords } from './bossRecords.ts';
import {
    linkFronts,
    playerFront,
    frontGroups,
    handoff,
    attach,
    capture,
    freshFront,
    type Fronts,
} from './fronts.ts';
import { Battle, distance, type Point } from './battle.ts';
import {landing} from './contact.ts';
import { type Enemy, stepTeamWaves, createWaves, stepWaves } from './waves.ts';
import { safePlayer } from './navigation.ts';
import { restoreGear } from './equipment.ts';
import { restoreDrops } from './drops.ts';
import { restoreLost, onDeath } from './lost.ts';
import { createWorld } from './world.ts';
import type { BaseJob } from '../configs/skills.ts';

export type Party = {
    version: 1;
    seed: number;
    tick: number;
    fronts: Fronts;
    members: Record<number, Battle>;
};
export type PartyInput = Point & { rescue?: boolean };
export const TEAM = {
    size: 4,
    down: 15000,
    channel: 3000,
    radius: 68,
    shield: 3000,
} as const;
export function createParty(seed: number): Party {
    if (!Number.isSafeInteger(seed)) throw Error('世界种子无效');
    return { version: 1, seed: seed >>> 0, tick: 0, fronts: {}, members: {} };
}
function checkSeat(seat: number) {
    if (!Number.isInteger(seat) || seat < 1 || seat > TEAM.size)
        throw Error('席位超出范围');
}
// 仅共享地形探索、波次和敌人，个人目标点及领过的宝箱不能跟随队友。
function share(member: Battle, arena: Battle) {
    member.world.explored = arena.world.explored;
    member.front = arena.front;
    member.waves = arena.waves;
    member.wave = arena.wave;
    member.enemies = arena.enemies;
}
export function addMember(p: Party, seat: number, job: BaseJob) {
    checkSeat(seat);
    if (p.members[seat]) return p.members[seat];
    if (job !== '法师' && job !== '剑士') throw Error('职业无效');
    const b = new Battle(job);
    b.combatSeat=seat;
    b.world = createWorld(p.seed);
    const host = Object.values(p.members)[0];
    if (host) {
        // 优先分开出生，避免多位玩家在同一个位置互相遮挡。
        const players = Object.values(p.members);
        const points = [
            [-64, 0],
            [72, 0],
            [0, -89],
            [0, 92],
            [-84, 82],
            [84, 82],
        ].map(([x, y]) =>
            safePlayer(b.world, { x: host.player.x + x, y: host.player.y + y }),
        );
        // 队长在野外时，避开扩大后的营地，防止第四个席位被意外算作休整。
        const separate = (t: Point) => players.every(p => distance(t, p.player) > 60);
        const sheltered = !!baseAt(b.world,foot(host.player));
        b.player = points.find(t => separate(t) && !!baseAt(b.world,foot(t)) === sheltered)
            ?? points.find(separate) ?? points[0];
        share(b, host);
        b.world.ground=migrateGround(host.world);
        b.started = host.started;
    } else {
        b.enemies = [];
        b.waves = createWaves();
        stepWaves(b, 0);
    }
    linkFronts(b, p.fronts);
    p.members[seat] = b;
    return b;
}
export function restoreParty(raw: unknown): Party {
    const saved = raw as Party;
    if (
        saved?.version !== 1 ||
        !saved.members ||
        !Number.isSafeInteger(saved.tick) ||
        saved.tick < 0
    )
        throw Error('队伍存档损坏');
    const result = createParty(saved.seed);
    result.tick = saved.tick;
    result.fronts = structuredClone(saved.fronts ?? {});
    let arena: Battle | undefined;
    for (const [key, state] of Object.entries(saved.members)) {
        const seat = Number(key);
        checkSeat(seat);
        if (
            String(seat) !== key ||
            state.world?.seed !== result.seed ||
            !Array.isArray(state.enemies) ||
            !state.waves ||
            !Number.isFinite(state.player?.x) ||
            !Number.isFinite(state.player?.y) ||
            !Number.isFinite(state.hp) ||
            state.hp < 0 ||
            !Array.isArray(state.ranks) ||
            state.ranks.length !== 3 ||
            ![
                '剑士',
                '法师',
                '御剑使',
                '血怒战士',
                '元素术士',
                '星界召唤师',
            ].includes(state.job)
        )
            throw Error('角色存档异常');
        const b = new Battle();
        for (const k of Object.keys(b)) {
            if (Object.hasOwn(state, k))
                Reflect.set(b, k, structuredClone(Reflect.get(state, k)));
        }
        b.restorePairs();
        b.world.ground=migrateGround(arena?.world??b.world);
        if (
            !Number.isFinite(b.downMs) ||
            b.downMs < 0 ||
            b.downMs > TEAM.down ||
            !Number.isFinite(b.rescueMs) ||
            b.rescueMs < 0 ||
            b.rescueMs >= TEAM.channel ||
            (b.hp > 0 && b.downMs > 0)
        )
            throw Error('救援记录异常');
        b.bossRecords = mergeBossRecords(state.bossRecords);
        b.inventory = restoreGear(state.inventory);
        b.drops = restoreDrops(state.drops, b.inventory, b.world);
        b.lost = restoreLost(state.lost, b.inventory, b.drops);
        if (!arena) arena = b;
        else b.world.explored = arena.world.explored;
        if (b.front && result.fronts[b.front])
            attach(b, b.front, result.fronts[b.front]);
        else if (arena !== b) share(b, arena);
        validateGround(b);
        linkFronts(b, result.fronts);
        b.combatSeat=seat;
        if(b.hp>0)b.player=landing(b.world,b.player,b.enemies,b.player);
        result.members[seat] = b;
    }
    return result;
}
function clearHelp(b: Battle) {
    b.rescueMs = 0;
    b.rescuerSeat = 0;
}
function fail(b: Battle) {
    clearHelp(b);
    b.downMs = 0;
    onDeath(b.lost, b.inventory, b.player);
    b.checkpoint++;
}
type Online = { seat: number; b: Battle; input: PartyInput };
function assist(members: Battle[], online: Online[], ms: number) {
    const used = new Set<number>();
    for (const b of members) {
        if (!b.downMs) continue;
        const remaining = Math.min(ms, b.downMs);
        b.downMs -= remaining;
        const helper =
            online.some((o) => o.b === b) &&
            online.find(
                (o) =>
                    o.b.hp > 0 &&
                    o.input.rescue === true &&
                    !used.has(o.seat) &&
                    distance(o.b.player, b.player) <= TEAM.radius,
            );
        if (!helper) clearHelp(b);
        else {
            used.add(helper.seat);
            if (helper.seat !== b.rescuerSeat) clearHelp(b);
            b.rescuerSeat = helper.seat;
            b.rescueMs += remaining;
        }
        if (b.rescueMs >= TEAM.channel) {
            clearHelp(b);
            b.hp = Math.ceil(b.maxHealth / 2);
            b.defeat = null;
            b.downMs = 0;
            b.shield = TEAM.shield;
            b.toxin=null;
            b.checkpoint++;
        } else if (!b.downMs) fail(b);
    }
}
function simulate(p: Party, members: Battle[], online: Online[], ms: number, allowToxin:boolean) {
    const first = members[0];
    if (!first.front) {
        first.front = playerFront(first.player);
        p.fronts[first.front] ??= capture(first);
    }
    const live: Battle[] = [];
    for (const { b, input, seat } of online) {
        if (b.hp <= 0) continue;
        b.started = true;
        b.combatSeat=seat;
        b.advanceActor(ms, input);
        live.push(b);
    }
    if (!live.length) {
        assist(members, online, ms);
        return;
    }
    const credits=new Map(live.map(b=>[b,b.inventory.kills]));
    const groups = frontGroups(live);
    handoff(p.fronts, groups, live);
    for (const [key, group] of groups) {
        const state = (p.fronts[key] ??= freshFront(group[0], key, group));
        for (const b of group) attach(b, key, state);
        const fighters=group.filter(b=>!safety(b));
        const rings=group.flatMap(b=>{const p=spiritHere(b);return p?[p]:[];});
        if(!fighters.length){
            for(const e of state.enemies)confine(group[0].world,e,foot(group[0].player),undefined,rings);
            continue;
        }
        const arena = fighters[state.waves.batch % fighters.length];
        const sources: Enemy[] = [];
        for(const b of fighters)upkeep(b,ms);
        arena.tickWounds(ms,group,members);
        const previous=arena.waves.phase==='boss';
        const hits = stepTeamWaves(
            arena,
            ms,
            fighters.map((b) => b.player),
            sources,
            online.map((o) => o.b.player),
            fighters,allowToxin,members.filter(m=>m.downMs>0).map(m=>m.player),rings,
        );
        advanceGround(group,ms,members);
        p.fronts[key] = capture(arena);
        for (const [i, b] of group.entries()) {
            attach(b, key, p.fronts[key]);
            const j=fighters.indexOf(b);if(j>=0){b.observeBoss(previous);b.takeHit(hits[j],sources[j],ms)}
        }
    }
    // 在本步已存在的倒地记录上推进救援；新倒地的成员从下一步起倒计时。
    assist(members, online, ms);
    for (const b of live) {
        if (b.hp) continue;
        b.clearCast();
        b.journal.chain=0;
        b.awakened = 0;
        b.effects = [];
        if (live.some((peer) => peer.hp > 0)) {
            b.downMs = TEAM.down;
            b.checkpoint++;
        } else fail(b);
    }
    for (const [key, group] of groups) {

        for (const b of group) {
            if (!b.hp) continue;
            attach(b, key, p.fronts[key]);
            b.act(group);
            p.fronts[key] = capture(b);
        }
        for (const [i, b] of group.entries()) {
            if (!b.hp) continue;
            b.settle(ms, b.inventory.kills - credits.get(b)!);
            if (b.world.waypoint && distance(b.player, b.world.waypoint) < 25)
                delete b.world.waypoint;
        }
    }
    for (const b of members) {
        const key = b.front || playerFront(b.player);
        if (p.fronts[key]) attach(b, key, p.fronts[key]);
    }
}
export function tickParty(
    p: Party,
    ms: number,
    inputs: Record<number, PartyInput>,
    allowToxin=true,
) {
    if (!Number.isFinite(ms) || ms <= 0) return;
    const members = Object.values(p.members);
    const online: Online[] = [];
    for (const [key, b] of Object.entries(p.members)) {
        const seat = Number(key),
            input = inputs[seat];
        if (!input || !Number.isFinite(input.x) || !Number.isFinite(input.y))
            continue;
        online.push({ seat, b, input });
    }
    if (!online.length) return;
    p.tick++;
    while (ms > 0) {
        const dt = Math.min(ms, 50);
        simulate(p, members, online, dt,allowToxin);
        ms -= dt;
    }
}
