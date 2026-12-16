import { regionForm } from './regionForm.ts';
import { wildParts } from './wildModels.ts';
import { deepParts } from './deepModels.ts';
import * as T from 'three';
import { RULES } from '../configs/battle.ts';
import type { Enemy, EnemyKind } from '../shared/waves.ts';
import type { Point } from '../shared/battle.ts';
import { Parts } from './modelParts.ts';
import { jellyParts } from './models.ts';
import { beastParts } from './beastModels.ts';
import { bossParts } from './bossModels.ts';
import { turtle, spirit } from './spiritModels.ts';

const GLAZE = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 36,
    specular: 0x49404d,
});
function batch(parts: Parts) {
    const mesh = new T.InstancedMesh(parts.finish(), GLAZE, RULES.maxCount);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return mesh;
}
export function makeEnemy(kind: EnemyKind, form = 0) {
    const compact = kind !== 'elder' && kind !== 'king' && kind !== 'queen';
    const body = new Parts(compact),
        left = new Parts(compact),
        right = new Parts(compact);
    if (form > 0 && form <= 3) wildParts(form, body, left, right);
    else if (form > 3) deepParts(form, body, left, right);
    else
        switch (kind) {
            case 'jelly':
            case 'king':
                jellyParts(body, kind === 'king');
                break;
            case 'spark':
                spirit(body, left, right);
                break;
            case 'shell':
                turtle(body, left, right);
                break;
            case 'sprinter':
            case 'ram':
            case 'guard':
                beastParts(kind, body, left, right);
                break;
            case 'elder':
            case 'queen':
                bossParts(kind, body, left, right);
                break;
        }
    return (left.pieces.length ? [body, left, right] : [body]).map(batch);
}

type Shadow = (index: number, x: number, z: number, size: number) => void;
export function enemyScene(scene: T.Scene, shadow: Shadow) {
    const batches = new Map<EnemyKind | number, T.InstancedMesh[]>();
    const transform = new T.Object3D(),
        joint = new T.Object3D(),
        color = new T.Color();
    const back = new T.Matrix4(),
        world = new T.Matrix4();
    // 每类共用一组刚性部件，局部动作相对肩部支点旋转，不改逻辑坐标。
    return (enemies: Enemy[], player: Point, t: number) => {
        for (const meshes of batches.values())
            for (const mesh of meshes) mesh.count = 0;
        let count = 0;
        for (const e of enemies) {
            const x = e.x - player.x,
                y = e.y - player.y;
            if (e.hp <= 0 || Math.abs(x) > 275 || Math.abs(y) > 440) continue;
            const kind = e.kind;
            const form = regionForm(e),
                key = form || kind;
            let meshes = batches.get(key);
            if (!meshes) {
                meshes = makeEnemy(kind, form);
                batches.set(key, meshes);
                scene.add(...meshes);
            }
            const flying = kind === 'queen' || kind === 'spark';
            const heavy =
                kind === 'shell' || kind === 'elder' || kind === 'guard';
            const size = e.boss
                ? 2.02
                : e.elite
                  ? 1.28
                  : kind === 'sprinter'
                    ? 0.83
                    : 1;
            const phase =
                t * (flying ? 7 : heavy ? 5 : kind === 'sprinter' ? 10 : 6) +
                e.id * 4;
            const stride = Math.sin(phase),
                hit = Math.min(1, e.flash / 130);
            const charge = e.warning ? 1 - e.warning.left / e.warning.total : 0;
            const melee =
                !e.warning &&
                e.cooldown > 750 &&
                e.cooldown <= 950 &&
                !e.boss &&
                !flying &&
                kind !== 'ram' &&
                x * x + y * y < 42 ** 2
                    ? Math.sin(((950 - e.cooldown) * Math.PI) / 200)
                    : 0;
            const hop = flying
                ? 7 + stride * 2.5 + charge * 5
                : heavy
                  ? Math.abs(stride) * 1.2
                  : Math.max(0, stride) *
                    (kind === 'sprinter' ? 9 : 4) *
                    (1 - charge);
            const squash =
                1 -
                0.23 * hit -
                0.16 * charge +
                0.07 * melee +
                (heavy ? 0 : stride * 0.045);
            const z = (y - 1.5 + size * (flying ? 22 : e.boss ? 17 : 14)) / 0.6;
            shadow(++count, x, z, size * (flying ? 41 : 52));
            const aimX = e.warning ? e.warning.x - e.x : -x;
            const aimY = e.warning ? e.warning.y - e.y : -y;
            const yaw =
                Math.atan2(aimX, Math.abs(aimY) + 38) *
                (kind === 'shell' ? 0.72 : 0.55);
            transform.position.set(
                x + hit * Math.sin(e.flash * 0.12) * size * 2,
                hop * size,
                z,
            );
            transform.rotation.set(
                (e.boss ? -0.46 : kind === 'shell' ? -0.22 : -0.35) +
                    (kind === 'ram' ? 0.58 : 0.14) * charge -
                    0.16 * hit +
                    0.28 * melee,
                yaw,
                stride * 0.05,
            );
            transform.scale.set(
                size / Math.sqrt(squash),
                size * squash,
                size / Math.sqrt(squash),
            );
            transform.updateMatrix();
            color.setRGB(
                1 + hit * 1.65 + charge * 0.55,
                1 + hit * 1.3 - charge * 0.16,
                1 + hit * 1.48 - charge * 0.21,
            );
            for (let i = 0; i < meshes.length; i++) {
                const mesh = meshes[i];
                if (i) {
                    const s = i === 1 ? -1 : 1;
                    joint.position.set(s * 8, 16, 0);
                    joint.rotation.set(
                        flying
                            ? 0
                            : stride * s * 0.27 - 0.78 * melee - 0.55 * charge,
                        flying
                            ? s *
                                  (0.18 +
                                      0.64 * Math.sin(phase * 1.8 + charge * 2))
                            : 0,
                        s *
                            (flying
                                ? 0.11 * stride + charge * 0.24
                                : 0.13 * charge),
                    );
                    joint.updateMatrix();
                    back.makeTranslation(-s * 8, -16, 0);
                    world
                        .multiplyMatrices(transform.matrix, joint.matrix)
                        .multiply(back);
                }
                mesh.setMatrixAt(mesh.count, i ? world : transform.matrix);
                mesh.setColorAt(mesh.count++, color);
            }
        }
        for (const meshes of batches.values())
            for (const mesh of meshes) {
                mesh.visible = mesh.count > 0;
                if (!mesh.visible) continue;
                mesh.instanceMatrix.needsUpdate = true;
                if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            }
        return count;
    };
}
