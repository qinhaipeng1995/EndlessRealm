import * as T from 'three';
import { MOTION } from '../configs/motion.ts';
import { gait } from './motion.ts';
import { enemyScene } from './enemyScene.ts';
import { makeHero } from './models.ts';
import type { Battle, Point } from '../shared/battle.ts';
import { RULES as R } from '../configs/battle.ts';
import { appearance } from '../shared/appearance.ts';

// 逻辑坐标以屏幕为单位，逆投影到草地平面，技能判定和两种渲染共用同一套位置。
export function createScene(canvas: HTMLCanvasElement, mage = false) {
    const context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
    });
    if (!context) return null;
    const renderer = new T.WebGLRenderer({
        canvas,
        context,
        alpha: true,
        antialias: true,
    });
    renderer.setSize(585, 1040, false);
    const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-195, 195, 346.5, -346.5, 1, 2500);
    camera.position.set(0, 600, 800);
    camera.lookAt(0, 0, 0);
    const key = new T.DirectionalLight(0xfff4e3, 2.18);
    key.position.set(5, 9, 4);
    const rim = new T.DirectionalLight(0xffedad, 2.7);
    rim.position.set(-4, 5, -6);
    const hero = makeHero(mage);
    scene.add(
        new T.HemisphereLight(0xfffaff, 0xffdecb, 1.68),
        key,
        rim,
        hero.root,
    );
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 64;
    const ctx = shadowCanvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#253119ab');
    gradient.addColorStop(0.62, '#2531194c');
    gradient.addColorStop(1, '#25311900');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const shadows = new T.InstancedMesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshBasicMaterial({
            map: new T.CanvasTexture(shadowCanvas),
            transparent: true,
            depthWrite: false,
        }),
        R.maxCount + 1,
    );
    shadows.frustumCulled = false;
    scene.add(shadows);
    const temp = new T.Object3D();
    const drawEnemies = enemyScene(scene, shadow);
    function shadow(i: number, x: number, z: number, size: number) {
        temp.position.set(x - size * 0.075, -1, z);
        temp.rotation.set(-Math.PI / 2, 0, 0);
        temp.scale.set(size, size * 0.88, 1);
        temp.updateMatrix();
        shadows.setMatrixAt(i, temp.matrix);
    }
    const tip = new T.Vector3(),
        offset = { x: 0, y: 0 };
    let shot: Battle['effects'][number] | undefined;
    let inventory: Battle['inventory'] | undefined;
    let revision = -1;
    let yaw = mage ? 0.64 : 0.87,
        last = 0,
        targetYaw = yaw;
    return (b: Battle, input: Point, now: number) => {
        const dt = Math.min(60, now - last);
        last = now;
        const t = now * 0.001;
        const walk = gait(b);
        const moving = walk.weight;
        const phase = (walk.phase * Math.PI) / (2 * MOTION.stepMs);
        const stepWeight = 1 - moving * (1 - MOTION.movingStride);
        const arc = b.effects.find(
            (f) => f.kind === (mage ? 'star' : 'arc') && f.time < 335,
        );
        if (Math.hypot(input.x, input.y) >= MOTION.directionThreshold)
            targetYaw = Math.atan2(input.x, input.y / 0.6);
        const diff = targetYaw - yaw;
        yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) *
            (1 - Math.exp(-3 * dt / MOTION.blendMs));
        const run = Math.sin(phase) * moving;
        const h = hero;
        const u = arc ? arc.time / 335 : 1;
        const swing = arc ? Math.sin(Math.PI * u) : 0;
        const charge = b.pending ? 1 - b.pending.left / R.windup : 0;
        const twist =
            (arc?.stage === 2 ? -1 : 1) *
            (arc
                ? Math.sin((u - 0.28) * Math.PI) * Math.min(1, (1 - u) * 3)
                : mage
                  ? 0
                  : -0.77 * charge);
        const x = 0,
            z = (28 - 1.5) / 0.6;
        // 正交相机沿视线把角色前移，保持投影和杖头位置不变，避免近身怪遮住角色。
        h.root.position.set(x, 96, z + 128);
        h.root.rotation.y = yaw;
        h.root.scale.setScalar(mage ? 1.06 : 1.14);
        h.body.position.y = 26 + Math.abs(run) * 2 + Math.sin(t * 3) * 0.65;
        h.body.rotation.set(
            0.12 * moving + 0.07 * swing,
            0.14 * run + twist * 0.62,
            -0.04 * run,
        );
        h.head.rotation.set(
            -0.19 - 0.12 * moving + 0.035 * Math.sin(t * 3),
            -0.3 * twist,
            0,
        );
        h.legs[0].rotation.x = run * 0.75;
        h.legs[1].rotation.x = -run * 0.75;
        if (!mage) {
            const thrust = Math.sin(Math.PI * Math.min(1, u * 1.55));
            const stride = ((arc?.stage === 3 ? 14 : 9) * thrust - 4 * charge) * stepWeight;
            h.root.position.x += Math.sin(yaw) * stride;
            h.root.position.z += Math.cos(yaw) * stride;
            h.body.position.y -= (3 * charge + 2 * thrust) * stepWeight;
            h.body.rotation.x += 0.16 * thrust - 0.09 * charge;
            h.legs[0].rotation.x -= 0.42 * thrust * (1 - moving);
            h.legs[1].rotation.x += 0.35 * thrust * (1 - moving);
            h.tail.rotation.set(
                0.11 * Math.cos(phase * 2) + 0.08 * Math.sin(3 * t),
                0.22 * Math.sin(t * 4),
                0,
            );
            h.ribbon.scale.set(1.3, 1.2, 1.45);
            h.ribbon.rotation.set(
                -0.13 + 0.12 * Math.sin(t * 6) + moving * 0.19,
                0.36 + 0.15 * Math.cos(t * 4) - 0.32 * twist,
                0,
            );
            h.arms[1].rotation.set(run * 0.55 + swing * 0.7, 0, 0.36);
            h.arms[0].rotation.set(
                -0.6 -
                    run * 0.26 -
                    (arc
                        ? (0.92 - 0.28 * u) * Math.min(1, 4 * (1 - u))
                        : 0.92 * charge),
                twist * 1.2,
                arc ? -0.35 : -0.46,
            );
            h.pivot.rotation.set(
                1.48 +
                    (Math.PI - 1.48) *
                        (arc ? Math.min(1, 4 * (1 - u)) : charge),
                0,
                -0.25,
            );
            // 令剑身宽面朝向斜俯视镜头，出招时随手腕翻转。
            h.pivot.rotateY(-1.16 + swing * 0.86);
        } else {
            h.root.position.y += 9 * (charge + (1 - u) ** 2) * stepWeight;
            const release = arc ? Math.sin(Math.PI * Math.min(1, u * 1.5)) : 0;
            const lift = arc ? (1 - u) ** 2 : charge;
            h.head.rotation.x -= 0.17;
            h.body.rotation.y = run * 0.1 + lift * 0.27 - release * 0.3;
            h.body.rotation.x += release * 0.12 - lift * 0.13;
            h.tail.rotation.set(
                -0.15 + 0.045 * Math.sin(t * 3) + 0.055 * run,
                0.13,
                -0.09 + 0.035 * run,
            );
            h.ribbon.scale.setScalar(1.1);
            h.ribbon.rotation.set(
                0.1 + moving * 0.31 + 0.085 * Math.sin(t * 6),
                0.11 * Math.sin(t * 4),
                0,
            );
            h.arms[0].rotation.set(
                run * 0.54 + release * 0.6,
                0,
                -0.38 - 0.65 * lift,
            );
            const arm = -0.75 - 0.15 * run - lift * 1.06 - release * 0.7;
            h.arms[1].rotation.set(arm, 0, 0.65 - 0.25 * release);
            h.pivot.quaternion.copy(h.arms[1].quaternion).invert();
            h.pivot.rotateZ(-0.37 + 0.16 * release);
            h.pivot.rotateX(0.28 + 0.94 * release - 0.33 * lift);
            h.pivot.rotateY(-0.48);
        }
        if (inventory !== b.inventory || revision !== b.inventory.revision) {
            inventory = b.inventory;
            revision = inventory.revision;
            h.dress(appearance(inventory));
        }
        h.shine(t);
        shadow(0, x, z, 69);
        shadows.count = 1 + drawEnemies(b.enemies, b.player, t);
        shadows.instanceMatrix.needsUpdate = true;
        renderer.render(scene, camera);
        if (mage) {
            const star = arc ?? b.effects.find((f) => f.kind === 'star');
            if (!star) {
                shot = undefined;
                return;
            }
            if (shot !== star) {
                shot = star;
                h.staffTip(tip).project(camera);
                offset.x = tip.x * 195 + b.player.x - star.x;
                offset.y = 1.5 - tip.y * 346.5 + b.player.y - star.y;
            }
            return offset;
        }
    };
}
