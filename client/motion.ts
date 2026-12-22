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

// 用实际走过的距离推进步幅，避免贴墙原地跑、暂停后补帧或传送时突然迈步。
export function gait(b: Battle) {
    let state = gaits.get(b);
    if (!state) {
        state = new Gait();
        gaits.set(b, state);
    }
    return advanceGait(state, b, b.timer);
}

export function advanceGait(
    state: Gait,
    b: Pick<Battle, 'player' | 'hp' | 'facing'>,
    now: number,
) {
    const dt = now - state.time;
    const { x, y } = b.player;
    const travel = Math.hypot(x - state.x, y - state.y);
    if (dt < 0 || dt > 250 || travel > 80 || b.hp <= 0) {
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

export function applyPeerImpact(g: CanvasRenderingContext2D, peer: {hp:number;hurtMs?:number}, running: boolean) {
    if (peer.hp <= 0 || peer.hurtMs === undefined || peer.hurtMs >= 150) return;
    const recoil = Math.sin((peer.hurtMs * Math.PI) / 150);
    g.translate(-(running ? 2 : 4) * recoil, 0);
    g.rotate(-0.075 * recoil);
}
