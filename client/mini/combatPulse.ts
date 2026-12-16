import { RULES } from '../../configs/battle.ts';
import { SKILLS } from '../../configs/skills.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import type { Battle, Effect } from '../../shared/battle.ts';
import { KillChain } from '../feedback.ts';

export function heavyHit(f: Effect, power: number) {
    return (
        f.matchup !== 'resist' &&
        (f.matchup === 'weak' || f.amount >= power * 1.35)
    );
}

// 一次观察只选择一个主音。快照重发、首次入场和切图只校准基线。
export class CombatPulse {
    private chain = new KillChain();
    private mask = 0;
    private front = '';
    private stamp = -1;
    private until = 0;
    private evolution = false;
    private lastPickup = -Infinity;

    observe(b: Battle, reset: boolean) {
        reset ||= this.front !== b.front || this.stamp < 0;
        this.front = b.front;
        let mask = b.ranks[2] >= RULES.evolution ? 4 : 0;
        for (const i of SKILLS.automatic) if (b.evolved(i)) mask |= 1 << i;
        const evolved = mask & ~this.mask;
        this.mask = mask;
        const before =
            b.timer - this.chainTime >= FEEDBACK.chainMs ? 0 : this.chain.count;
        this.chain.observe(b, reset);
        const count = this.chain.count;
        if (count > before) this.chainTime = b.timer;
        const streak =
            (before < FEEDBACK.showAt && count >= FEEDBACK.showAt) ||
            Math.floor(count / FEEDBACK.goldAt) >
                Math.floor(before / FEEDBACK.goldAt);
        if (reset) {
            this.stamp = Math.round(b.timer);
            this.until = 0;
            this.lastPickup = -Infinity;
            return;
        }
        let hit = false,
            heavy = false,
            pickup = false;
        let latest = this.stamp;
        for (const f of b.effects) {
            if (f.kind !== 'hit' && f.kind !== 'pickup') continue;
            const at = Math.round(b.timer - f.time);
            if (at <= this.stamp) continue;
            latest = Math.max(at, latest);
            if (f.kind === 'pickup') pickup = true;
            else {
                hit = true;
                heavy ||= heavyHit(f, b.power);
            }
        }
        this.stamp = latest;
        if (evolved || streak) {
            if (evolved || !this.evolution || b.timer >= this.until) {
                this.evolution = !!evolved;
                this.until = b.timer + (evolved ? 720 : 360);
            }
            return evolved ? 'level' : 'burst';
        }
        if (hit) return heavy ? 'burst' : 'hit';
        if (pickup && b.timer - this.lastPickup >= 900) {
            this.lastPickup = b.timer;
            return 'pickup';
        }
    }
    private chainTime = 0;

    draw(g: CanvasRenderingContext2D, b: Battle) {
        if (
            b.timer >= this.until ||
            b.effects.length > 36 ||
            b.enemies.length > FEEDBACK.crowd ||
            b.enemies.some((e) => e.warning) ||
            typeof g.ellipse !== 'function'
        )
            return;
        const u = 1 - (this.until - b.timer) / (this.evolution ? 720 : 360);
        g.save();
        g.translate(195, 363);
        g.globalAlpha = (1 - u) * 0.95;
        g.strokeStyle = this.evolution ? '#fff5a6' : '#9bffed';
        g.lineWidth = 3 - 2 * u;
        const radius = 26 + 42 * Math.sqrt(u);
        g.beginPath();
        g.ellipse(0, 0, radius, radius * 0.36, 0, 0, 2 * Math.PI);
        g.stroke();
        if (this.evolution) {
            for (let i = 0; i < 10; i++) {
                g.fillStyle = i % 2 ? '#ffcf58' : '#ffffed';
                g.save();
                g.translate(
                    (i % 2 ? 1 : -1) * (32 + 13 * Math.sin(i + u * 4)),
                    -((i * 17) % 48) - 66 * u,
                );
                g.rotate(Math.PI / 4);
                g.fillRect(-3, -3, 6, 6);
                g.restore();
            }
        }
        g.restore();
    }
}
