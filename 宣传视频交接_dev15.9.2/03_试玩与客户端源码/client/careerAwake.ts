import * as T from 'three';
import { RULES } from '../configs/battle.ts';
import type { Battle, Effect } from '../shared/battle.ts';
import { flyingSword } from './careerModels.ts';
import type { makeHero } from './models.ts';

const TAU = Math.PI * 2;
export function awakePose(hero: ReturnType<typeof makeHero>, b: Battle) {
    const t = awakeTime(b) / 860;
    if (t >= 1 || !b.hp) return;
    const prepare = Math.sin(Math.PI * Math.min(1, t / 0.38));
    const impact = Math.sin(Math.PI * clamp((t - 0.28) / 0.72));
    const free = hero.arms[b.isMage ? 0 : 1];
    if (b.job === '血怒战士') {
        hero.body.position.y -= 4 * prepare;
        hero.arms[0].rotation.x -= 0.86 * prepare;
        hero.body.rotation.y += 0.47 * impact - 0.38 * prepare;
        hero.ribbon.rotation.y -= 0.64 * impact;
    } else if (b.job === '御剑使') {
        free.rotation.x -= 1.26 * prepare;
        free.rotation.z += 1.16 * impact;
        hero.root.position.y += 7 * impact;
    } else if (b.job === '元素术士') {
        hero.arms[1].rotation.x -= 0.68 * prepare;
        hero.pivot.rotateX(0.48 * prepare);
        hero.body.rotation.x -= 0.16 * prepare;
        hero.root.position.y += 10 * impact;
    } else if (b.job === '星界召唤师') {
        free.rotation.z -= 0.92 * impact;
        hero.arms[1].rotation.z += 0.62 * impact;
        hero.root.position.y += 8 * impact;
    }
}
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const awakeTime = (b: Battle) =>
    b.awakened > 0 ? RULES.rageTime - b.awakened : Infinity;

// 装饰几何只在觉醒起手出现，持续伤害与命中仍由实际战斗事件呈现。
export function awakeModels(scene: T.Scene) {
    const blade = flyingSword();
    const blades = new T.InstancedMesh(blade.geometry, blade.material, 8);
    const sparks = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 1),
        new T.MeshPhongMaterial({ shininess: 48 }),
        36,
    );
    const o = new T.Object3D(),
        tint = new T.Color();
    for (const group of [blades, sparks]) {
        group.frustumCulled = false;
        group.count = 0;
        scene.add(group);
    }
    function bead(
        x: number,
        z: number,
        h: number,
        size: number,
        color: number,
        stretch = 1,
    ) {
        o.position.set(x, h, z + 42);
        o.scale.set(size, size * stretch, size);
        o.rotation.set(0, 0, -0.28);
        o.updateMatrix();
        sparks.setMatrixAt(sparks.count, o.matrix);
        sparks.setColorAt(sparks.count++, tint.setHex(color));
    }
    return (b: Battle, quiet: boolean) => {
        blades.count = sparks.count = 0;
        const ms = awakeTime(b);
        if (quiet || ms >= 1450 || !b.hp) return;
        if (b.job === '御剑使') {
            for (let i = 0; i < 8; i++) {
                const u = clamp((ms - i * 32) / 1040);
                if (!u || u === 1) continue;
                const shoot = clamp((u - 0.58) / 0.42) ** 2;
                const a = (i * TAU) / 8 + 1.3 * Math.min(1, u * 1.8);
                const r = 72 + shoot * 135;
                o.position.set(
                    r * Math.sin(a),
                    14 + 60 * Math.sin(Math.PI * u),
                    42 + r * Math.cos(a),
                );
                o.rotation.set(0.18 + 1.55 * shoot, a, 0, 'YXZ');
                o.scale.setScalar(1.4 * Math.min(1, u * 6, (1 - u) * 5));
                o.updateMatrix();
                blades.setMatrixAt(blades.count++, o.matrix);
            }
        } else if (b.job === '血怒战士') {
            for (let i = 0; i < 18; i++) {
                const u = clamp((ms - 160 - (i % 3) * 47) / 870);
                if (!u || u === 1) continue;
                const a = (i * TAU) / 18 + u * 0.38,
                    r = 32 + 103 * u;
                const h = (48 + (i % 4) * 11) * 4 * u * (1 - u);
                bead(
                    r * Math.sin(a),
                    r * Math.cos(a),
                    h,
                    5 * (1 - u),
                    i % 2 ? 0xff6330 : 0xffc85b,
                    1.55,
                );
            }
        } else if (b.job === '元素术士') {
            for (let i = 0; i < 6; i++) {
                const u = clamp((ms - i * 126) / 730);
                if (!u || u === 1) continue;
                const x = Math.cos(i * 2.4) * 103,
                    z = Math.sin(i * 2.4) * 120;
                const h = 216 * (1 - u * u);
                bead(
                    x + h * 0.32,
                    z,
                    h,
                    7 * Math.min(1, u * 6, (1 - u) * 9),
                    0xffde83,
                    1.16,
                );
            }
        } else if (b.job === '星界召唤师') {
            for (let i = 0; i < 3; i++) {
                const pet = b.petAt(i);
                const u = clamp((ms - i * 110) / 1050);
                if (!u || u === 1) continue;
                for (let j = 0; j < 8; j++) {
                    const a = (j * TAU) / 8 + u * 1.4,
                        r = 18 + u * 26;
                    const h = 38 + Math.sin(a) * r;
                    bead(
                        pet.x - b.player.x + Math.cos(a) * r,
                        (pet.y - b.player.y + 5) / 0.6,
                        h,
                        3.4 * Math.sin(Math.PI * u),
                        j % 2 ? 0xffcf50 : 0xba80ff,
                        1.3,
                    );
                }
            }
        }
        if (blades.count) blades.instanceMatrix.needsUpdate = true;
        if (sparks.count) {
            sparks.instanceMatrix.needsUpdate = true;
            sparks.instanceColor!.needsUpdate = true;
        }
    };
}

type Pen = CanvasRenderingContext2D;
export function awakeLight(g: Pen, b: Battle, quiet: boolean) {
    if (b.job === '元素术士' && !quiet && b.awakened > 0) {
        for (let i = 0; i < 6; i++) {
            const u = clamp((awakeTime(b) - i * 126) / 730);
            if (!u || u === 1) continue;
            const h = 216 * (1 - u * u);
            g.save();
            g.translate(
                b.player.x + Math.cos(i * 2.4) * 103 + h * 0.32,
                b.player.y + 26.7 + Math.sin(i * 2.4) * 72 - h * 0.8,
            );
            g.rotate(0.38);
            g.globalAlpha = Math.min(1, u * 6, (1 - u) * 9);
            const tail = g.createLinearGradient(0, -93, 0, 7);
            tail.addColorStop(0, '#ff824000');
            tail.addColorStop(0.6, '#ffad51bc');
            tail.addColorStop(1, '#fff5ae');
            g.fillStyle = tail;
            g.shadowBlur = 14;
            g.shadowColor = '#ff8630';
            g.beginPath();
            g.moveTo(0, -93);
            g.quadraticCurveTo(23, 0, 0, 10);
            g.quadraticCurveTo(-23, 0, 0, -93);
            g.fill();
            g.restore();
        }
    }
    const t = awakeTime(b) / 1250;
    if (t >= 1 || quiet) return;
    const color =
        b.job === '血怒战士'
            ? '255,131,53'
            : b.job === '御剑使'
              ? '78,255,226'
              : b.job === '元素术士'
                ? '95,191,255'
                : '213,148,255';
    g.save();
    g.translate(b.player.x, b.player.y + 15);
    g.scale(1, 0.65);
    const r = 32 + 113 * (1 - (1 - t) ** 3);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, 'rgba(255,255,228,0.82)');
    glow.addColorStop(0.72, 'rgba(' + color + ',0.38)');
    glow.addColorStop(0.89, 'rgba(' + color + ',0.84)');
    glow.addColorStop(1, 'rgba(' + color + ',0)');
    g.globalAlpha = Math.min(1, t * 7) * (1 - t);
    g.fillStyle = glow;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
}

// 单侧弧光沿目标方向掠过，收束在剑身和主目标之间。
export function bladeLight(g: Pen, f: Effect) {
    const t = f.time / 290;
    if (t >= 1) return;
    const r = Math.min(f.amount, 82 + 30 * t);
    const hot = f.stage === 3;
    g.rotate(f.angle);
    g.scale(1, f.stage === 2 ? -1 : 1);
    g.rotate(0.44 * t - 0.23);
    const grad = g.createLinearGradient(r - 50, 0, r + 6, 0);
    const c = hot ? '255,172,52' : '21,243,216';
    grad.addColorStop(0, 'rgba(' + c + ',0)');
    grad.addColorStop(0.68, 'rgba(' + c + ',0.65)');
    grad.addColorStop(0.91, '#fafff1');
    grad.addColorStop(1, 'rgba(' + c + ',0)');
    g.globalAlpha = 1 - t * t;
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(14, -68);
    g.bezierCurveTo(r + 32, -46, r + 39, 39, 8, 79);
    g.bezierCurveTo(r - 15, 32, r - 29, -39, 14, -68);
    g.fill();
    g.strokeStyle = '#fffef2';
    g.lineWidth = 2.3 * (1 - t);
    g.beginPath();
    g.moveTo(42, -56);
    g.bezierCurveTo(r + 7, -30, r + 17, 26, 42, 60);
    g.stroke();
}
