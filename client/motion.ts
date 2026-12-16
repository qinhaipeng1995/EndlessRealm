import { RULES } from '../configs/battle.ts';
import { MOTION } from '../configs/motion.ts';
import type { Battle, Effect } from '../shared/battle.ts';
import { attackPose } from './attackArt.ts';

class Gait {
    x = 0;
    y = 0;
    time = -Infinity;
    phase = 0;
    weight = 0;
}

const gaits = new WeakMap<Battle, Gait>();

// 用实际走过的距离推进步幅，避免贴墙原地跑、暂停后补帧或传送时突然迈步。
export function gait(b: Battle) {
    let state = gaits.get(b);
    if (!state) {
        state = new Gait();
        gaits.set(b, state);
    }
    const dt = b.timer - state.time;
    const { x, y } = b.player;
    const travel = Math.hypot(x - state.x, y - state.y);
    if (dt < 0 || dt > 250 || travel > 80 || b.hp <= 0) {
        state.phase = state.weight = 0;
    } else if (dt > 0) {
        const elapsed = Math.min(2 * dt, (1000 * travel) / RULES.speed);
        state.phase = (state.phase + elapsed) % (4 * MOTION.stepMs);
        const target = Math.min(1, elapsed / dt);
        const change = dt / MOTION.blendMs;
        state.weight += Math.max(-change, Math.min(change, target - state.weight));
    } else return state;
    state.time = b.timer;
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
    pose.x *= stride;
    pose.y *= stride;
    pose.lift = pose.lift * stride +
        weight * 3 * Math.abs(Math.sin((phase * Math.PI) / (2 * MOTION.stepMs)));
    return pose;
}

// 跑步图集保持连续，围绕脚底轻微蓄力、前倾和回正，穿戴跟随同一变换。
export function lean(ready: boolean, swing?: number, stage = 1) {
    if (swing === undefined || swing >= 260) return ready ? -0.055 : 0;
    const progress = Math.min(1, swing / 260);
    const amplitude = stage === 3 ? 0.17 : stage === 2 ? 0.09 : 0.13;
    return amplitude * Math.sin(Math.PI * progress) - 0.055 * (1 - progress) ** 3;
}
