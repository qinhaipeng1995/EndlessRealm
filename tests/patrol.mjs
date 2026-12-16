import { Battle, distance } from '../shared/battle.ts';
import {
    campAt,
    nearbyCamp,
    acceptPatrol,
    turnIn,
    patrolInfo,
} from '../shared/camps.ts';
import { createWorld } from '../shared/world.ts';
import { navigator } from '../shared/route.ts';
import assert from 'node:assert/strict';
function play(job, seed) {
    const old = Math.random;
    let n = seed;
    Math.random = () =>
        (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
    try {
        const b = new Battle(job);
        b.world = createWorld(seed);
        const guide = navigator(),
            home = campAt(b.world, 0, 0);
        let deaths = 0,
            accepted = 0;
        for (let i = 0; i < 6000; i++) {
            if (!b.hp) {
                b.revive();
                deaths++;
            }
            while (b.points) b.learn(b.offers[b.level % 2]);
            if (b.gear && !b.equipped) b.wear();
            if (b.level === 15 && b.novice) b.promote(b.branches[1]);
            if (b.energy === 100) b.awaken();
            if (b.level >= 5 && nearbyCamp(b)?.key === home.key) {
                if (acceptPatrol(b)) accepted = b.timer;
                if (turnIn(b))
                    return {
                        job,
                        seed,
                        deaths,
                        accepted: accepted / 1000,
                        complete: b.timer / 1000,
                        level: b.level,
                    };
            }
            const q = patrolInfo(b.world);
            const angle = b.timer * 0.0018;
            const circle = { x: Math.cos(angle), y: Math.sin(angle) };
            let input = circle;
            if (b.level >= 5) {
                const target = q?.target ?? home;
                const t = guide(b.world, b.player, target);
                input = { x: t.x - b.player.x, y: t.y - b.player.y };
                if (
                    q?.stage === 2 &&
                    !q.done &&
                    distance(b.player, target) < 120
                )
                    input = circle;
            }
            b.step(50, input);
        }
        assert.fail(
            JSON.stringify({
                job,
                seed,
                level: b.level,
                p: b.player,
                q: patrolInfo(b.world),
                deaths,
            }),
        );
    } finally {
        Math.random = old;
    }
}
for (const job of ['剑士', '法师'])
    for (const seed of [0, 12, 93, 782, 927, 2026])
        console.log(JSON.stringify(play(job, seed)));
