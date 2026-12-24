import type { Battle, Effect } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { movingPose, gait, lean } from './motion.ts';
import { monsterMotion } from './mini/monsterMotion.ts';
import type { Enemy } from '../shared/waves.ts';
import { openingFrame, openingLift } from './awakening.ts';
import { MOTION } from '../configs/motion.ts';

// 接地、承重、蹬离、腾空，后半周交换支撑腿。
const WEIGHT = [0, -1.15, 0.4, 1.5, 0, -1.15, 0.4, 1.5];
const TWIST = [0.032, 0.019, -0.008, -0.027, -0.032, -0.019, 0.008, 0.027];
function sample(keys: number[], phase: number) {
    const i = phase * 2 / MOTION.stepMs;
    const j = Math.floor(i);
    return keys[j % 8] + (keys[(j + 1) % 8] - keys[j % 8]) * smooth(i - j);
}

export const view = { round: 5, reduced: typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches, clean: false };
const smooth = (x: number) => x * x * (3 - 2 * x);
export function contact(b: Battle, walk: ReturnType<typeof gait>, arc?: Effect) {
    const pose = movingPose(b, walk, arc);
    const stage = arc?.stage ?? b.swordChain + 1;
    let angle = lean(!!b.pending, arc?.time, stage, b.pending?.left) * walk.weight;
    if (view.round && b.hp > 0 && (arc || b.pending)) {
        const heavy = stage === 3 && !b.isMage;
        const hold = view.reduced ? 0 : heavy ? 44 : stage === 2 ? 12 : 22;
        const age = arc?.time ?? 0;
        const release = smooth(Math.max(0, (age - hold) / (260 - hold)));
        const wind = 1 - (b.pending?.left ?? 0) / RULES.windup;
        const reach = arc ? 1 - release : smooth(Math.max(0, (wind - 0.55) / 0.45));
        const pull = arc ? 0 : Math.sin(wind * Math.PI) * (1 - reach);
        const force = view.reduced ? 0.35 : 1;
        const aim = arc?.angle ?? b.pending!.angle;
        const d = (b.isMage ? -4 * reach : (heavy ? 13 : 9) * reach - (heavy ? 7 : 4) * pull)
            * (1 - 0.82 * walk.weight) * force;
        pose.x = d * Math.cos(aim);
        pose.y = d * Math.sin(aim);
        angle = ((b.isMage ? 0.07 : heavy ? 0.18 : stage === 2 ? -0.105 : 0.115) * reach
            - (heavy ? 0.12 : 0.055) * pull) * force;
    }
    let twist = 0;
    if (view.round >= 2 && !view.reduced && walk.weight) {
        const load = walk.weight * (b.isMage ? 0.74 : 1);
        pose.lift += sample(WEIGHT, walk.phase) * load;
        twist = (sample(TWIST, walk.phase) * (arc ? 0.45 : 1) - walk.lag * 0.5) * load;
        angle += (walk.turn * 0.052 - walk.brake * 0.018) * load - twist * 0.45;
    }
    if (view.round >= 5 && !view.reduced && arc && b.hp > 0) {
        const t = Math.min(1,arc.time/260);
        const settle = 1-smooth(t);
        const wave = Math.sin(t*Math.PI*2)*settle;
        switch (b.job) {
            case '血怒战士':
                pose.lift -= 4.2*settle;
                angle += 0.086*settle;
                break;
            case '御剑使':
                pose.lift += 4*settle;
                twist -= 0.105*settle;
                angle -= 0.09*wave;
                break;
            case '元素术士':
                angle -= 0.16*settle;
                twist -= 0.06*settle;
                pose.lift += 3*settle;
                break;
            case '星界召唤师':
                twist += 0.115*wave;
                angle += 0.075*settle;
                pose.lift -= 4*settle;
                break;
        }
    }
    if (b.awakened && view.round >= 5 && !view.reduced && !arc && !b.pending &&
        !b.effects.some(f => f.kind === 'hurt' && f.time < 150)) {
        pose.lift += openingLift(b) * (1 - walk.weight * 0.65);
    }
    const drift = view.round >= 4 && !view.reduced ?
        Math.sin(walk.phase*Math.PI/(2*MOTION.stepMs)-1.6)*0.038*walk.weight
        + walk.lag*0.7 - angle*0.24 + Math.sin(b.timer/410)*0.018*(1-walk.weight) : 0;
    return { ...pose, angle, twist, drift };
}

export function gesture(b: Battle, arc: Effect | undefined, base: number) {
    if (b.awakened && view.round >= 5 && !view.reduced && !arc && !b.pending &&
        !b.effects.some(f => f.kind === 'hurt' && f.time < 150))
        return openingFrame(b) || base;
    if (view.round < 5 || view.reduced || !arc || arc.time >= 235 || b.hp<=0) return base;
    const t = arc.time;
    switch (b.job) {
        case '血怒战士': return t < 108 ? base : t < 204 ? 5 : 4;
        case '御剑使': return t < 56 ? base : t < 138 ? (arc.stage===2 ? 6 : 5) : 4;
        case '元素术士': return t < 155 ? 6 : 5;
        case '星界召唤师': return t < 67 ? 5 : t < 148 ? 4 : 6;
        default: return base;
    }
}

const points = new WeakMap<number[], number[]>();
export function shoulders(src: number[], tilt: number, drift = 0) {
    if (!tilt && !drift) return src;
    let dst = points.get(src);
    if (!dst) points.set(src, dst = src.slice());
    const c = Math.cos(tilt), s = Math.sin(tilt);
    for (let i = 0; i < src.length; i += 2) {
        if (i === 10 || i === 12) continue;
        const x = src[i] - src[8], y = src[i+1] - src[9];
        dst[i] = src[8] + c*x - s*y;
        dst[i+1] = src[9] + s*x + c*y;
    }
    dst[16] += 37*drift;
    dst[18] += 52*drift;
    dst[19] += 10*Math.abs(drift);
    return dst;
}

const tracks = new WeakMap<Enemy, { x:number, y:number, time:number, move:number }>();
export function reaction(e: Enemy, time: number, face: number, quiet: boolean, p = {x:0,y:0}) {
    const dx = e.x-p.x, dy = e.y-p.y;
    const far = quiet && dx*dx+dy*dy > 155**2 && !e.warning && !e.boss;
    if (view.round >= 3 && far) return STILL;
    const pose = monsterMotion(e, time, face, quiet);
    if (view.round >= 3 && !e.warning && !view.reduced) {
        let track = tracks.get(e);
        if (!track) tracks.set(e,track = {x:e.x,y:e.y,time,move:1});
        if (time !== track.time) {
            const dt = time-track.time;
            const speed = Math.hypot(track.x-e.x,track.y-e.y);
            track.move = dt<=0 || dt>250 ? 1 : speed>0.15 ? 1 : Math.max(0,track.move-dt/145);
            track.x=e.x;
            track.y=e.y;
            track.time=time;
        }
        const shell = e.kind==='shell' || e.kind==='guard' || e.kind==='elder';
        const air = e.kind==='spark' || e.kind==='queen';
        const idle = (1-track.move)*(e.flash ? 0 : 1);
        const wave = Math.sin(time/(shell ? 405 : air ? 305 : 230)+e.id);
        pose.lift += ((air ? 5+2*wave : 0)-pose.lift)*idle;
        pose.tilt *= 1-idle*0.8;
        pose.squash += (wave*(shell ? 0.012 : 0.034)-pose.squash)*idle;
        if (e.flash) {
            const t = 1-e.flash/165;
            const bounce = Math.sin(t*7)*(1-t)*(shell ? 2 : air ? 6 : 4)*(quiet || e.boss ? 0.35 : 1);
            const d = Math.max(1,Math.hypot(dx,dy));
            pose.offset = dx/d*bounce;
            pose.lift -= dy/d*bounce;
        }
    }
    if (view.round && e.flash > 0 && !e.warning && !view.reduced) {
        const pressure = Math.max(0, (e.flash - 103) / 62) * (e.boss ? 0.3 : 1);
        pose.squash += (0.15 - pose.squash) * pressure;
        pose.offset -= face * pressure * (quiet ? 1 : 3);
    }
    if (!view.reduced && !quiet && !e.stun && !e.warning) {
        const s = e.strike;
        if (e.swing) {
            const lean = Math.max(0, 1 - e.swing.left / 190);
            pose.offset -= 3 * Math.cos(e.swing.angle) * lean;
            pose.tilt -= .08 * lean;
        } else if (s?.type === 'touch' && s.left > 0 && s.left <= 240) {
            const snap = Math.sin(Math.PI * Math.min(1, (1 - s.left / 240) * 1.15));
            pose.offset += 4 * Math.cos(Math.atan2(s.y - e.y, s.x - e.x)) * snap;
            pose.tilt += .17 * snap;
        }
    }
    return pose;
}
const STILL = { lift:0, tilt:0, squash:0, offset:0 };

export const remains = new WeakMap<Effect, Enemy>();
export function depart(g: CanvasRenderingContext2D, f: Effect, draw?: (e:Enemy)=>void) {
    const t = f.time / 220;
    if (view.round < 3 || view.reduced || f.kind !== 'burst' || t>=1) return;
    g.save();
    g.translate(f.x+Math.cos(f.angle)*12*t,f.y-32*t*(1-t));
    g.globalAlpha *= 0.72*(1-t);
    const e = remains.get(f);
    if (e && draw) {
        g.save();
        g.scale(1-t*t, (1-t)**(e.kind==='jelly' ? 2 : 1));
        g.translate(-e.x,-e.y);
        draw(e);
        g.restore();
    }
    g.fillStyle = f.amount>1 ? '#ffce72' : '#c2fff0';
    for (let i=-1;i<=1;i++) {
        g.beginPath();
        g.arc(i*(5+14*t),i*i*9*t, (i ? 5 : 11)*(1-t),0,7);
        g.fill();
    }
    g.restore();
}

export class Beat {
    last = -Infinity;
    shake = -Infinity;
    private suppressed = false;
    update(b: Battle) {
        if (b.timer < this.last) this.last = this.shake = -Infinity;
        const hit = b.effects.find(f => f.time < 80 && f.kind === 'hit' && b.timer-f.time-this.last >= 160);
        if (!hit) return '';
        this.last = b.timer - hit.time;
        if (this.last - this.shake >= 420 && b.effects.some(f => f.time === hit.time && f.kind === 'arc' && f.stage === 3)) {
            this.shake = this.last;
            this.suppressed = false;
            return 'heavy';
        }
        return 'hit';
    }
    camera(time: number, quiet: boolean, hurt = false) {
        // 受击优先。即使联机时战斗时钟暂时停住，也不在回正后补播这次重击。
        if (hurt) this.suppressed = true;
        if (this.suppressed) return 0;
        const t = (time - this.shake) / 105;
        return view.round && !quiet && !view.reduced && t >= 0 && t < 1 ?
            2.3 * Math.cos(t * 8) * (1 - t) ** 2 : 0;
    }
}
export const beat = new Beat();

// 只保留上一帧可见的敌人引用。死亡坐标无匹配时沿用碎光。
const previous = new WeakMap<Battle,{time:number, enemies:Enemy[]}>();
export function observe(b: Battle, quiet: boolean) {
    let state = previous.get(b);
    if (!state) previous.set(b,state = {time:-Infinity,enemies:[]});
    if (state.time === b.timer) return;
    beat.update(b);
    if (!quiet && b.timer > state.time && b.timer-state.time < 250) {
        for (const f of b.effects) {
            if (f.kind !== 'burst' || f.time >= 100 || remains.has(f)) continue;
            const e = state.enemies.find(candidate => candidate.hp<=0 &&
                Math.hypot(candidate.x-f.x,candidate.y-f.y)<2);
            if (e) remains.set(f,{...e,hp:e.max,flash:0,warning:undefined,strike:undefined});
        }
    }
    state.time=b.timer;
    state.enemies.length=0;
    if (!quiet) for (const e of b.enemies) state.enemies.push(e);
}
