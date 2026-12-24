import { MINI } from '../configs/mini.ts';
import type { Battle } from '../shared/battle.ts';

export type Rate = 1 | 2 | 3;
const STEP = MINI.frameMs;
const bossArea = (b: Battle) => b.waves.phase === 'boss' ? b.front : undefined;

// 倍速仅保存在单机战场，联机快照和存档不带时钟状态。
export class BattleSpeed {
    rate: Rate = 1;
    open = false;
    private boss?: string;
    private fraction = 0;
    private real = 0;
    private simulated = 0;
    private slow = false;
    private message = '';
    private until = 0;

    get tip() { return Date.now() < this.until ? this.message : ''; }

    // 只让短提示让位，倍率本身始终可见可点。
    obscured(b: Battle) {
        return !this.tip || b.toxin?.stacks || b.world.waypoint ||
            b.world.spirit || (b.wave % 5 === 4 && b.waves.left <= 10000) ||
            b.enemies.some(e => e.warning || e.bottle);
    }

    notify(text: string) {
        this.message = text;
        this.until = Date.now() + 1500;
    }

    suspend() {
        this.fraction = this.real = this.simulated = 0;
        this.slow = false;
    }

    reset() {
        this.suspend();
        this.rate = 1;
        this.open = false;
        this.boss = undefined;
        this.until = 0;
    }

    select(b: Battle, rate: Rate) {
        this.reset();
        this.rate = rate;
        this.boss = bossArea(b);
        this.notify(rate === 1 ? '已回到 1×' : '已开启 ' + rate + '×　点倍率回常速');
    }

    private interrupted(b: Battle) {
        if (!b.hp) {
            this.reset();
            return true;
        }
        const area = bossArea(b);
        if (this.rate > 1 && area !== undefined && area !== this.boss) {
            this.reset();
            this.notify('首领登场　已回到 1×');
            return true;
        }
        this.boss = area;
        return false;
    }

    // 每帧按原步长完成结算。长帧超出上限的整步舍弃，只保留不足一步的余量。
    run(b: Battle, elapsed: number, advance: (ms: number, lootMs: number) => void) {
        if (this.interrupted(b) || this.open || elapsed <= 0 || !Number.isFinite(elapsed)) return;
        const budget = this.fraction + elapsed * this.rate / STEP;
        const whole = Math.floor(budget + 1e-8);
        const steps = Math.min(whole, this.rate === 1 ? MINI.catchup : 6);
        this.fraction = Math.max(0, budget - whole);
        // 地面装备按前台实际游玩时间回收。限步时把整步对应的时间均摊，余量留给下一帧。
        const lootMs = steps ? STEP / this.rate * (whole / steps) : 0;
        for (let i = 0; i < steps; i++) {
            advance(STEP, lootMs);
            if (this.interrupted(b)) return;
        }
        if (this.rate === 1 || !b.started) return;
        this.real += elapsed;
        this.simulated += steps * STEP;
        if (this.real < 1000 - 1e-6) return;
        const low = this.simulated + 1e-6 < this.real * this.rate * 0.9;
        this.real = this.simulated = 0;
        if (low && this.slow) {
            const old = this.rate;
            this.select(b, old === 3 ? 2 : 1);
            this.notify('帧率偏低　' + old + '× → ' + this.rate + '×');
        } else this.slow = low;
    }
}
