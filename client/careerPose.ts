import * as T from 'three';
import type { Battle, Effect } from '../shared/battle.ts';
import type { makeHero } from './models.ts';

type Hero = ReturnType<typeof makeHero>;

// 仅压缩命中瞬间的上身动作。步频、输入、冷却和命中时刻继续按原时间推进。
export function strikeClock(age: number, heavy: boolean) {
    const contact = heavy ? 82 : 64;
    const hold = heavy ? 52 : 26;
    if (age < contact) return age;
    if (age <= contact + hold) return contact;
    return (
        contact +
        ((age - contact - hold) * (335 - contact)) / (335 - contact - hold)
    );
}
const SEGMENTS = 8;
const smooth = (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};

// 轨迹直接取腕部的世界矩阵。保留最近 120 毫秒，暂停时不推进。
function swordRibbon(scene: T.Scene, hero: Hero) {
    const points = new Float32Array(SEGMENTS * 6);
    const times = new Float64Array(SEGMENTS);
    const position = new T.BufferAttribute(points, 3).setUsage(
        T.DynamicDrawUsage,
    );
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', position);
    const indices = [];
    for (let i = 0; i < SEGMENTS - 1; i++) {
        const n = i * 2;
        indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    geometry.setIndex(indices);
    const material = new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    const vertex = new T.Vector3();
    let count = 0;
    let owner: Battle | undefined;
    return (b: Battle, active: boolean, impact: boolean) => {
        if (owner !== b || b.timer < times[0] || !active) count = 0;
        owner = b;
        if (active && (!count || b.timer > times[0])) {
            times.copyWithin(1, 0);
            points.copyWithin(6, 0);
            times[0] = b.timer;
            hero.pivot.updateWorldMatrix(true, false);
            const matrix = hero.pivot.matrixWorld;
            vertex.set(0, 20, 0).applyMatrix4(matrix).toArray(points, 0);
            const id = b.inventory.worn[0];
            const set = id
                ? b.inventory.items.find((item) => item.id === id)?.set
                : undefined;
            const length =
                set === undefined
                    ? b.job === '血怒战士'
                        ? 42
                        : 36
                    : set === 1
                      ? 41
                      : 39;
            vertex
                .set(set === 2 ? 6 : 0, length, 0)
                .applyMatrix4(matrix)
                .toArray(points, 3);
            count = Math.min(SEGMENTS, count + 1);
            while (count > 1 && b.timer - times[count - 1] > 120) count--;
            position.needsUpdate = true;
        }
        mesh.visible = count >= 2;
        if (!mesh.visible) return;
        material.color.setHex(b.job === '血怒战士' ? 0xff932c : 0x54fff1);
        material.opacity = impact ? 0.72 : 0.42;
        geometry.setDrawRange(0, (count - 1) * 6);
    };
}

export function careerPose(scene: T.Scene, h: Hero, mage: boolean) {
    const ribbon = mage ? undefined : swordRibbon(scene, h);
    const target = new T.Quaternion();
    const wrist = new T.Quaternion();
    const angles = new T.Euler();
    const orb = mage
        ? new T.Mesh(
              new T.IcosahedronGeometry(1, 1),
              new T.MeshBasicMaterial({
                  transparent: true,
                  opacity: 0.78,
                  depthWrite: false,
              }),
          )
        : undefined;
    if (orb) scene.add(orb);
    return (
        b: Battle,
        arc: Effect | undefined,
        charge: number,
        moving: number,
        age = arc?.time ?? 0,
    ) => {
        if (orb) orb.visible = false;
        if (b.novice || !b.hp || (!arc && !b.pending)) {
            ribbon?.(b, false, false);
            return;
        }
        const ready = arc ? 1 : smooth(charge);
        const weight = ready * (1 - smooth((age - 140) / 190));
        const cut = smooth(age / (mage ? 115 : 92));
        const lift = weight * (1 - cut);
        const drive = weight * cut;
        const heavy = arc ? arc.stage === 3 : b.swordChain === 2;
        if (!mage) {
            const slam = b.job === '血怒战士' && heavy;
            const reverse = arc ? arc.stage === 2 : b.swordChain === 1;
            const side = reverse ? -1 : 1;
            const sweep = side * (cut * 2 - 1);
            const guide = b.job === '御剑使';
            h.body.rotation.x += (slam ? 0.34 : 0.1) * drive - 0.17 * lift;
            h.body.position.y -= (slam ? 5 : 1.5) * drive * (1 - moving);
            h.head.rotation.x -= 0.17 * drive;
            h.ribbon.rotation.y -= sweep * weight * 0.42;
            h.arms[1].rotation.x -= guide ? 1.75 * drive : 0.55 * lift;
            h.arms[1].rotation.z += guide ? 0.72 * weight : 0.2 * drive;
            const arm = h.arms[0];
            arm.rotation.x -= (slam ? 1.13 : 0.24) * lift;
            arm.rotation.z -= 0.36 * weight;
            // 在角色局部空间确定剑尖朝向，再反解肩与上臂的旋转。
            angles.set(
                slam ? 0.12 + 1.96 * cut : 1.28 + 0.38 * cut,
                slam ? -0.32 : sweep * (guide ? 1.32 : 1.06),
                0,
                'YXZ',
            );
            target.setFromEuler(angles);
            wrist
                .copy(h.body.quaternion)
                .multiply(arm.quaternion)
                .invert()
                .multiply(target);
            h.pivot.quaternion.slerp(wrist, weight);
            ribbon?.(b, !!arc && age < 235, heavy);
        } else if (orb) {
            const summon = b.job === '星界召唤师';
            h.body.rotation.z += (summon ? -0.15 : 0.13) * lift;
            h.body.rotation.x += (summon ? -0.07 : 0.18) * drive;
            h.arms[0].rotation.x -= (summon ? 1.95 : 0.48) * drive;
            h.arms[0].rotation.z -= (summon ? 0.88 : 0.32) * weight;
            h.arms[1].rotation.z += (summon ? 0.74 : 0.15) * lift;
            h.pivot.rotateX((summon ? -0.3 : -0.68) * lift + 0.23 * drive);
            h.ribbon.rotation.x += 0.29 * drive;
            orb.visible = lift > 0.04;
            if (orb.visible) {
                h.pivot.updateWorldMatrix(true, false);
                h.staffTip(orb.position);
                orb.material.color.setHex(summon ? 0xffdd68 : 0xff7935);
                orb.scale.setScalar(8.5 * lift);
            }
        }
    };
}
