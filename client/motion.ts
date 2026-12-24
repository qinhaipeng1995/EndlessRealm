import { RULES } from '../configs/battle.ts';
import { MOTION } from '../configs/motion.ts';
import type { Battle, Effect } from '../shared/battle.ts';
import { attackPose } from './attackArt.ts';

export class Gait {
    x = 0;
    y = 0;
    time = -Infinity;
    phase = 0;
    weight = 0;
    face = 0;
    turn = 0;
    lag = 0;
    brake = 0;
}

const gaits = new WeakMap<Battle, Gait>();
const partyTimes = new WeakMap<Battle, number>();

// 联机位置已在两个快照间插值。让脚步也按本帧实际位移推进，同帧杖头与人物共用一次采样。
export function samplePartyStride(b: Battle, now?: number) {
    if (now !== undefined && Number.isFinite(now)) partyTimes.set(b, now);
    else partyTimes.delete(b);
}

const network = new WeakMap<Battle, Gait>();

// 联机时玩家位置由客户端插值。只用这个时钟驱动步相，伤害和技能仍读房间时钟。
export function linkedStride(b: Battle, now: number) {
    if (b.job !== '剑士' && b.job !== '血怒战士') {
        network.delete(b);
        return;
    }
    let step = network.get(b);
    if (!step) {
        step = new Gait();
        network.set(b, step);
    }
    advanceGait(step, b, now, 64);
}

// 用实际走过的距离推进步幅，避免贴墙原地跑、暂停后补帧或传送时突然迈步。
export function gait(b: Battle) {
    const interpolated = network.get(b);
    if (interpolated) return interpolated;
    let state = gaits.get(b);
    if (!state) {
        state = new Gait();
        gaits.set(b, state);
    }
    return advanceGait(state, b, partyTimes.get(b) ?? b.timer);
}

export function advanceGait(
    state: Gait,
    b: Pick<Battle, 'player' | 'hp' | 'facing'>,
    now: number,
    jump = 80,
) {
    const dt = now - state.time;
    const { x, y } = b.player;
    const travel = Math.hypot(x - state.x, y - state.y);
    if (dt < 0 || dt > 250 || travel > jump || b.hp <= 0) {
        state.phase = state.weight = 0;
        state.turn = state.lag = 0;
        state.brake = 0;
    } else if (dt > 0) {
        const elapsed = Math.min(2 * dt, (1000 * travel) / RULES.speed);
        state.phase = (state.phase + elapsed) % (4 * MOTION.stepMs);
        const target = Math.min(1, elapsed / dt);
        if (!target && state.weight > 0) {
            // 松手后用剩余的起停时间落脚，避免停在腾空姿势。
            if (!state.brake) {
                const half = 2 * MOTION.stepMs;
                state.brake = (Math.round(state.phase / half) * half - state.phase) /
                    (state.weight * MOTION.blendMs);
            }
            state.phase = (state.phase + state.brake * Math.min(dt, state.weight * MOTION.blendMs) +
                4 * MOTION.stepMs) % (4 * MOTION.stepMs);
        } else state.brake = 0;
        const change = dt / MOTION.blendMs;
        state.weight += Math.max(-change, Math.min(change, target - state.weight));
        state.turn = state.face && state.face !== b.facing ? 1 : Math.max(0, state.turn - dt / 105);
        const goal = state.turn * 0.09 + (target - state.weight) * 0.08;
        state.lag += (goal - state.lag) * (1 - Math.exp(-dt / 65));
    } else return state;
    state.time = now;
    state.face = b.facing;
    state.x = x;
    state.y = y;
    return state;
}

export function runFrame(phase: number) {
    return Math.floor(phase / MOTION.stepMs) % 4;
}

export function movingPose(b: Battle, state: Gait, arc?: Effect) {
    const pose = attackPose(b, arc);
    const { phase, weight } = state;
    const stride = 1 - (1 - MOTION.movingStride) * weight;
    // 挥出第一帧继承蓄力末端位置，抵达踏步峰值前平滑卸掉后撤。
    if (arc && !b.isMage && b.hp > 0 && arc.time < 60) {
        const remaining = (1 - arc.time / 60) ** 2;
        pose.x -= 5 * remaining * Math.cos(arc.angle);
        pose.y -= 5 * remaining * Math.sin(arc.angle);
        pose.lift -= 3 * remaining;
    }
    pose.x *= stride;
    pose.y *= stride;
    // 每跨一步起落一次，落地前后速度连续，避免绝对值曲线的尖角。
    pose.lift = pose.lift * stride +
        weight * 1.5 * (1 - Math.cos((phase * Math.PI) / MOTION.stepMs));
    return pose;
}

// 跑步图集保持连续，围绕脚底轻微蓄力、前倾和回正，穿戴跟随同一变换。
export function lean(ready: boolean, swing?: number, stage = 1, left = 0) {
    if (swing === undefined || swing >= 260) {
        if (!ready) return 0;
        const t = Math.max(0, Math.min(1, 1 - left / RULES.windup));
        return -0.055 * t * t * (3 - 2 * t);
    }
    const progress = Math.min(1, swing / 260);
    if (stage === 3) {
        const slam = Math.min(1, swing / 94);
        const release = Math.max(0, (swing - 130) / 130);
        return (-0.055 + 0.235 * Math.sin(slam * Math.PI / 2)) *
            (1 - release * release * (3 - 2 * release));
    }
    const amplitude = stage === 2 ? 0.09 : 0.13;
    return amplitude * Math.sin(Math.PI * progress) - 0.055 * (1 - progress) ** 3;
}

// 名牌依席位排布，每次绘制前清空。只移动名牌，保留救援时长和血条。
type Member = {player: {x: number; y: number}};
const postedX = new Float32Array(3), postedY = new Float32Array(3);
let posted = 0;
export function beginPlates() { posted = 0; }
export function plateShift(dx: number, dy: number, base: number, wide = false,
    viewer?: Member, others?: Member[]) {
    const reach = wide ? 86 : 61;
    const y = dy + base;
    // 近身前后交错时，靠下的角色有自己的脚下位置，避免所有编号挤到头顶。
    const close = Math.abs(dx) <= reach;
    let below = close && dy > 26 && y < 60;
    // 下方队友越过本人的脚底后，若与上方队友纵向重叠仍沿用脚下位置。
    if (!below && viewer && others && (close ? dy > 26 : dy > -18)) {
        for (const p of others) {
            const x = p.player.x - viewer.player.x, top = p.player.y - viewer.player.y;
            if (top < dy - 24 && Math.abs(dx - x) <= (wide ? 72 : 48) &&
                y > top - 68 && y < top + 16) {
                below = true;
                break;
            }
        }
    }
    let center = below ? dy + 43 : y;
    for (let i = 0; i < 9; i++) {
        let next = center;
        if (Math.abs(dx) <= reach && center > -84 && center < 20)
            next = below ? 22 : -86;
        if (viewer && others) {
            for (const p of others) {
                const x = p.player.x - viewer.player.x, top = p.player.y - viewer.player.y;
                if ((x === dx && top === dy) || Math.abs(x - dx) > (wide ? 72 : 48)) continue;
                if (center > top - 66 && center < top)
                    next = below ? Math.max(next, top + 3) : Math.min(next, top - 68);
            }
            for (let j = 0; j < posted; j++) {
                if (Math.abs(dx - postedX[j]) < (wide ? 108 : 56) && Math.abs(center - postedY[j]) < 26)
                    next = below ? Math.max(next, postedY[j] + 27) : Math.min(next, postedY[j] - 27);
            }
        }
        if (next === center) break;
        center = next;
    }
    if (viewer && posted < postedX.length) {
        postedX[posted] = dx;
        postedY[posted++] = center;
    }
    return center - y;
}
export function nearPlate(dx: number, dy: number) {
    for (let j = 0; j < posted; j++) {
        if (Math.abs(dx - postedX[j]) < 51 && Math.abs(dy - postedY[j]) < 24) return true;
    }
    return false;
}

export function applyPeerImpact(g: CanvasRenderingContext2D, peer: {hp:number;hurtMs?:number}, running: boolean) {
    if (peer.hp <= 0 || peer.hurtMs === undefined || peer.hurtMs >= 150) return;
    const recoil = Math.sin((peer.hurtMs * Math.PI) / 150);
    g.translate(-(running ? 2 : 4) * recoil, 0);
    g.rotate(-0.075 * recoil);
}
