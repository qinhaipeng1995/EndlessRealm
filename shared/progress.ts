import type { Battle } from './battle.ts';
import { byKey, campLanding, reviveCamp, nearbyCamp, type Camp } from './camps.ts';
import { foot, baseAt, safety, confine } from './boundaries.ts';
import { enemiesAt, relocated, linkedFront } from './fronts.ts';
import { explore, regionAt } from './world.ts';
import { MAP_PROGRESS as C, mapTier } from '../configs/mapProgress.ts';
import { WAVES } from '../configs/waves.ts';

export type Route = {
    tier: number;
    // 已抵达后主动折返才要求打满一波。延迟资格随本轮走，不随战区重置。
    visited?: boolean;
    delayed?: boolean;
    skip?: string;
    wave?: string;
    left?: number;
};
function tracking(b: Battle) {
    const q = b.world.waypoint;
    return (
        q &&
        (q.dropId !== undefined ||
            b.lost.chests.some((c) => Math.hypot(c.x - q.x, c.y - q.y) < 35) ||
            (b.world.patrol && b.world.patrol.stage === 2 && b.world.patrol.kills > 0))
    );
}
function eligible(b: Battle) {
    return (
        b.hp > 0 &&
        !b.downMs &&
        !linkedFront(b) &&
        !safety(b) &&
        !tracking(b) &&
        regionAt(b.world, b.player).index < mapTier(b.level)
    );
}

export function postpone(b: Battle) {
    const r = b.route;
    if (!r || r.left === undefined || r.delayed || !eligible(b)) return false;
    r.delayed = true;
    r.skip = r.wave;
    delete r.left;
    b.checkpoint++;
    return true;
}

export function advanceMap(b: Battle) {
    const r = b.route;
    if (
        !r ||
        r.tier !== mapTier(b.level) ||
        r.left !== 0 ||
        r.wave !== b.front + '/' + b.wave ||
        b.waves.phase !== 'rest' ||
        !eligible(b)
    )
        return false;
    const c = reviveCamp(b);
    return regionAt(b.world, c).index === r.tier && enterCamp(b, c);
}

function enterCamp(b: Battle, c: Camp) {
    const p = campLanding(b, c);
    if (
        baseAt(b.world, foot(p))?.key !== c.key ||
        regionAt(b.world, p).index !== regionAt(b.world, c).index
    )
        return false;
    const prior = b.player;
    b.player = p;
    delete b.world.spirit;
    if (explore(b.world, foot(p))) b.journal.explored++;
    for (const e of enemiesAt(b, p)) confine(b.world, e, foot(p));
    relocated(b, prior);
    b.clearCast();
    b.toxin = null;
    b.shieldCamp = undefined;
    b.effects = [];
    b.route = { tier: mapTier(b.level), visited: true };
    b.checkpoint++;
    return true;
}

// 联机不自动拉人。队长先到自己的同级营地，其他人必须在营地接受有效邀请。
export function march(
    b: Battle,
    time: number | undefined,
    leader: Battle | undefined,
    invite?: number,
) {
    if (
        !linkedFront(b) ||
        time === undefined ||
        !leader ||
        !leader.hp ||
        !b.hp ||
        b.downMs ||
        !nearbyCamp(b) ||
        b.waves.phase === 'boss'
    )
        return '请在非首领波的营地集合';
    if (b === leader) {
        if (invite !== undefined || (b.rally?.until ?? 0) > time) return '邀请仍有效';
        const dest = reviveCamp(b);
        if (!enterCamp(b, dest)) return '目标营地不可用';
        b.rally = { x: dest.x, y: dest.y, until: time + 15000, camp: dest.key };
        return '';
    }
    const r = leader.rally;
    if (!r?.camp || r.until !== invite || r.until <= time || nearbyCamp(leader)?.key !== r.camp)
        return '集合邀请已结束';
    const dest = byKey(b.world, r.camp);
    if (!dest || nearbyCamp(b)?.key === r.camp || !enterCamp(b, dest)) return '无需重复传送';
    return '';
}

// 战斗结算后只在普通波进入休整的那一步提交。rate 为零表示本帧有操作占用。
export function progress(b: Battle, ms: number, rate: number, ended: boolean, commit?: () => void) {
    const tier = mapTier(b.level);
    if (!tier || !b.hp || ms <= 0) return;
    if (b.route?.tier !== tier) b.route = { tier };
    const r = b.route;
    const key = b.front + '/' + b.wave;
    if (!eligible(b)) {
        delete r.left;
        if (regionAt(b.world, b.player).index >= tier) r.visited = true;
        return;
    }
    if (!rate || b.waves.phase === 'boss' || r.skip === key) {
        delete r.left;
        return;
    }
    if (r.wave !== key) {
        r.wave = key;
        delete r.left;
        if (r.visited && b.waves.left < WAVES.fightMs - ms - 1) {
            r.skip = key;
            return;
        }
    }
    if (!ended && b.waves.phase !== 'fight') return;
    // 进入休整时 waves.left 已经改为休整时长。
    const until = ended ? 0 : Math.max(0, b.waves.left) / rate;
    if (until > C.notice) {
        delete r.left;
        return;
    }
    if (r.left === undefined) {
        if (until + ms / rate < C.notice - 0.01) {
            r.skip = key;
            return;
        }
        r.left = C.notice;
    }
    r.left = Math.max(until, r.left - ms / rate, 0);
    if (!ended) return;
    if (r.left < 0.01) {
        r.left = 0;
        if (commit) commit();
        else advanceMap(b);
    }
    // 存盘失败或临时提速不足五秒，留在原区，下一波重试。
    if (b.route === r) delete r.left;
}
