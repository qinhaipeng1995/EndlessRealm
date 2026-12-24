import assert from 'node:assert/strict';
import {createWorld} from '../shared/world.ts';
import {createWaves,stepWaves} from '../shared/waves.ts';
import * as nav from '../shared/navigation.ts';
const sample=process.argv.includes('--sample'), bank=process.argv.includes('--bank');
const half=nav.BRIDGE_HALF, tolerance=nav.BRIDGE_REACH, approach=160;
const results = [];
const follow = process.argv.includes('--follow');
let pending=0, resumed=0, regained=0;
function measure(seed, i, k, dir, mixed) {
    const world = createWorld(seed);
    const by = nav.bridgeY(i, k), bx = nav.riverX(seed, i, by), s = nav.bridgeSlope(i, k);
    const ry = by + 220, rx = nav.riverX(seed, i, ry);
    const player = nav.safePlayer(world, bank
        ? { x: rx + dir * 120, y: ry }
        : { x: bx + dir * 180, y: by + dir * s * 110 });
    const enemies = Array.from({ length: 12 }, (_, n) => ({
        id: n + 1,
        kind: mixed ? ['shell', 'jelly', 'sprinter', 'jelly'][n % 4] : 'jelly',
        elite: mixed && n === 4,
        hp: 10, max: 10, flash: 0, depth: 0, cooldown: 0,
        ...nav.safePoint(world, bank ? {
            x: rx - dir * (96 + Math.floor(n / 4) * 46),
            y: ry + ((n % 4) - 1.5) * 46,
        } : {
            x: bx - dir * (106 + Math.floor(n / 4) * 46),
            y: by - s * dir * 96 + ((n % 4) - 1.5) * 46,
        }),
    }));
    const a = { world, player, wave: 1, waves: { ...createWaves(), wave: 1, batch: 80 }, enemies };
    const passed = new Set(), shore = new Set(), frames = [];
    let end = 0, six = 0, count = 0, ashore = 0;
    for (let t = 0; t <= (sample ? 300 : 500); t++) {
        if (t) stepWaves(a, 50);
        assert.equal(enemies.length, 12);
        for (const e of enemies) {
            assert(nav.isWalkable(world, e));
            const channel = nav.riverX(seed, i, e.y);
            const across = (e.x - channel) * dir;
            if (across >= nav.CHANNEL) shore.add(e.id);
            if (bank ? across >= 58 : (e.x - bx) * dir >= 58 && (!Number.isFinite(channel) || across >= nav.CHANNEL))
                passed.add(e.id);
        }
        if (sample && t % 5 === 0)
            frames.push([passed.size, ...enemies.flatMap(e => [Math.round(e.x - bx), Math.round(e.y - by)])]);
        if (t === 120) six = passed.size;
        if (t === 0) assert.equal(passed.size, 0);
        if (t === 300) {
            count = passed.size;
            ashore = shore.size;
        }
        if (passed.size === 12 && !end) end = t * 50;
        if (t >= 300 && end) break;
    }
    if (process.argv.includes('--positions') && !end)
        console.log(seed, i, k, dir, mixed, enemies.filter(e => !passed.has(e.id)).map(e =>
            [e.id, Math.round(e.x - bx), Math.round(e.y - by), Math.round(e.via?.x - bx)]));
    if (follow && !end && bank) {
        const wait=enemies.filter(e=>!passed.has(e.id));
        pending+=wait.length;
        // 保留原地观察的 25 秒结果。玩家以基础速度再向内陆走 1 秒，在同一波结束前检验追击。
        const moved=new Set(), reached=new Set();
        const extend=process.argv.includes('--extend');
        // 加时诊断固定同一波，不让换波与增援影响前述样本。
        if (extend) a.waves.left=16000;
        for (let n=0;n<(extend?300:98);n++) {
            if(n<20) nav.movePlayer(world,player,dir*7.9,0);
            assert.ok(nav.playerOpen(world,player));
            stepWaves(a,50);
            for(const e of wait) {
                assert(nav.isWalkable(world,e));
                if ((e.x-nav.riverX(seed,i,e.y))*dir>=58) moved.add(e.id);
                if (Math.hypot(e.x-player.x,e.y-player.y)<120) reached.add(e.id);
            }
        }
        if (process.argv.includes('--detail'))
            for(const e of wait) if(!moved.has(e.id)) console.log('余留',seed,i,k,dir,e.kind,player,e.x,e.y,e.via,e.stalled);
        resumed+=moved.size;
        regained+=reached.size;
    }
    if (sample) console.log(JSON.stringify(frames));
    results.push({seed, i, k, dir, mixed, six, count, ashore, after25: passed.size, shore25: shore.size, end});
}
if (sample) {
    measure(2026, 0, 0, 1, false);
} else {
    for (const seed of [0, 17, 51, 206, 2026, 4294967295])
        for (const [i, k] of [[0, 0], [0, 1], [-2, -4], [2, 4]])
            for (const dir of [-1, 1])
                for (const mixed of [false, true]) measure(seed, i, k, dir, mixed);
    assert.equal(results.length,96);
    assert.equal(results.reduce((n,r)=>n+r.ashore,0),1152);
    assert.ok(results.reduce((n,r)=>n+r.count,0)>=(bank ? 1120 : 1152));
    console.log('半宽', half, '到达半径', tolerance, '寻桥距离', approach);
    for (const [key, rows] of [
        ['果冻', results.filter(r => !r.mixed)],
        ['混编', results.filter(r => r.mixed)],
        ['合计', results],
    ]) {
        const arrivals = rows.filter(r => r.end).map(r => r.end).sort((a,b) => a-b);
        console.log(key, {
            total: rows.length * 12,
            at6s: rows.reduce((n,r) => n + r.six, 0),
            at15s: rows.reduce((n,r) => n + r.count, 0),
            ashore15: rows.reduce((n,r) => n + r.ashore, 0),
            ashore25: rows.reduce((n,r) => n + r.shore25, 0),
            all15: arrivals.filter(t => t <= 15000).length, trials: rows.length,
            at25s: rows.reduce((n,r) => n + r.after25, 0),
            slowestFullMs: arrivals.at(-1),
        });
    }
    console.log(results.filter(r => !r.mixed && r.seed === 2026 && r.i === 0 && r.k === 0));
    if (follow) {
        console.log({pending,resumed,regained});
        assert.equal(resumed,pending);
        assert.equal(regained,pending);
    }
    if (process.argv.includes('--detail')) console.table(results.filter(r => !r.end));
}
