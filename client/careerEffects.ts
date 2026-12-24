import * as T from 'three';
import type { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { CAREERS } from '../configs/careers.ts';
import { flyingSword, starBeast } from './careerModels.ts';

const TAU = Math.PI * 2;
const LIMIT = 72;

// 还原正交相机的投影，保留目标的二维坐标。高度用于决定前后遮挡。
function project(obj: T.Object3D, x: number, y: number, height: number) {
    obj.position.set(x, height, (y - 1.5 + height * 0.8) / 0.6);
}

export function careerEffects(scene: T.Scene, trial: boolean) {
    const fragments = new T.InstancedMesh(
        new T.OctahedronGeometry(1),
        new T.MeshPhongMaterial({ shininess: 32 }),
        LIMIT,
    );
    fragments.frustumCulled = false;
    fragments.count = 0;
    scene.add(fragments);
    const pen = new T.Object3D();
    const color = new T.Color();
    const swords: T.Mesh[] = [];
    const pets: T.Mesh[] = [];
    function shard(
        x: number,
        y: number,
        height: number,
        w: number,
        h: number,
        angle: number,
        tint: number,
    ) {
        if (fragments.count >= LIMIT) return;
        project(pen, x, y, height);
        pen.scale.set(w, h, w);
        pen.rotation.set(-0.64, 0, angle, 'XYZ');
        pen.updateMatrix();
        fragments.setMatrixAt(fragments.count, pen.matrix);
        fragments.setColorAt(fragments.count++, color.setHex(tint));
    }
    return (b: Battle, reduced: boolean, projected = false) => {
        fragments.count = 0;
        for (const s of swords) s.visible = false;
        for (const pet of pets) pet.visible = false;
        if (!b.hp || b.novice) return;
        const quiet =
            reduced ||
            b.enemies.length > 24 ||
            b.enemies.some((e) => !!e.warning);
        const p = b.player;
        const time = b.timer;
        if (trial && !projected && b.job === '御剑使' && !quiet) {
            if (!swords.length) {
                const blade = flyingSword();
                for (let i = 0; i < CAREERS.blades; i++) {
                    swords.push(blade.clone());
                    scene.add(swords[i]);
                }
            }
            for (let i = 0; i < swords.length; i++) {
                const sword = swords[i];
                sword.visible = true;
                const a = time / 420 + (i * TAU) / swords.length;
                const depth = Math.sin(a);
                const x = 50 * Math.cos(a);
                project(
                    sword,
                    x,
                    30 * depth - 8 + Math.sin(2 * a) * 4,
                    120 + 42 * depth,
                );
                sword.rotation.set(-0.54, a, -x * 0.009, 'XZY');
                sword.scale.setScalar(0.93 + 0.13 * depth);
            }
        }
        if (trial && !projected && b.pets) {
            if (!pets.length) {
                const model = starBeast();
                model.visible = false;
                for (let i = 0; i < 3; i++) {
                    pets.push(model.clone());
                    scene.add(pets[i]);
                }
            }
            for (let i = 0; i < b.pets; i++) {
                const pet = pets[i],
                    at = b.petAt(i);
                const dy = at.y - p.y;
                pet.visible = true;
                project(pet, at.x - p.x, dy, 130 + dy);
                pet.rotation.set(-0.54, (p.x - at.x) * 0.006, 0);
                pet.scale.setScalar(quiet ? 0.72 : 1 + dy * 0.002);
                for (let j = 0; j < 2; j++) {
                    const wing = pet.children[j];
                    wing.visible = b.ranks[2] >= RULES.evolution;
                    wing.rotation.z = quiet
                        ? 0
                        : (2 * j - 1) * Math.sin(time / 83 + i) * 0.48;
                }
            }
        }
        if (quiet) return;
        const tint =
            b.job === '血怒战士'
                ? 0xff672a
                : b.job === '御剑使'
                  ? 0x19eae0
                  : b.job === '元素术士'
                    ? 0x58bcff
                    : 0xffc743;
        for (const f of b.effects) {
            if (fragments.count >= LIMIT) break;
            if (f.time < 0) continue;
            const x = f.x - p.x,
                y = f.y - p.y;
            if (f.kind === 'hit' && f.time < 210) {
                const t = f.time / 210;
                for (let i = 0; i < 4; i++) {
                    const a = f.angle + (i * TAU) / 4 + 0.42;
                    const r = 9 + 21 * t;
                    const lift = 50 * t * (1 - t);
                    shard(
                        x + r * Math.cos(a),
                        y + r * Math.sin(a) - lift,
                        49 + lift,
                        2.8 * (1 - t),
                        6 * (1 - t),
                        -a - Math.PI / 2,
                        i % 2 ? tint : 0xfff6bb,
                    );
                }
            }
            if (b.job === '元素术士' && f.kind === 'ice' && f.time < 360) {
                const t = f.time / 360;
                for (let i = 0; i < 7; i++) {
                    const a = (i * TAU) / 7 + 0.18;
                    const h =
                        (14 + (i % 3) * 3) * Math.sin(Math.PI * Math.sqrt(t));
                    shard(
                        x + Math.cos(a) * f.amount * 0.8,
                        y + Math.sin(a) * f.amount * 0.8 - h,
                        h,
                        h * 0.36,
                        h,
                        -0.24 * Math.cos(a),
                        i % 2 ? 0x48b7ff : 0x99faff,
                    );
                }
            }
            if (
                b.job === '血怒战士' &&
                f.kind === 'arc' &&
                f.stage === 3 &&
                f.time < 320
            ) {
                const t = f.time / 320;
                const r = CAREERS.slamRadius * Math.sqrt(t);
                for (let i = 0; i < 12; i++) {
                    const a = (TAU * i) / 12;
                    const lift = (72 + 16 * (i % 3)) * t * (1 - t);
                    shard(
                        x + r * Math.cos(a),
                        y + r * Math.sin(a) - lift,
                        lift + 8,
                        6 * (1 - t),
                        10 * (1 - t),
                        a + t * 4,
                        i % 2 ? tint : 0xffb330,
                    );
                }
            }
        }
        if (fragments.count) {
            fragments.instanceMatrix.needsUpdate = true;
            if (fragments.instanceColor)
                fragments.instanceColor.needsUpdate = true;
        }
    };
}
