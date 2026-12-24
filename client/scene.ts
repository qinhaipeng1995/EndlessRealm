import { contact, view as actionView } from './actionPolish.ts';
import * as T from 'three';
import { MOTION } from '../configs/motion.ts';
import { gait } from './motion.ts';
import { enemyScene } from './enemyScene.ts';
import { makeHero } from './models.ts';
import { careerPose, strikeClock } from './careerPose.ts';
import { careerDress } from './careerModels.ts';
import { careerEffects } from './careerEffects.ts';
import { awakeModels, awakePose } from './careerAwake.ts';
import type { Battle, Point } from '../shared/battle.ts';
import { WAVES } from '../configs/waves.ts';
import { RULES as R } from '../configs/battle.ts';
import { appearance } from '../shared/appearance.ts';

// 逻辑坐标以屏幕为单位，逆投影到草地平面，技能判定和两种渲染共用同一套位置。
export function createScene(canvas: HTMLCanvasElement, mage = false, trial = false) {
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
    renderer.setSize(trial ? 780 : 585, trial ? 1386 : 1040, false);
    const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-195, 195, 346.5, -346.5, 1, 2500);
    camera.position.set(0, 600, 800);
    camera.lookAt(0, 0, 0);
    const key = new T.DirectionalLight(0xfff4e3, trial ? 2.45 : 2.18);
    key.position.set(5, 9, 4);
    const rim = new T.DirectionalLight(0xffedad, trial ? 2.05 : 2.7);
    rim.position.set(-4, 5, -6);
    // 与试衣间共用眉眼、发束和发饰。动作继续由战斗关节控制。
    const hero = makeHero(mage, true);
    const pose = careerPose(scene, hero, mage);
    const dressJob = careerDress(hero);
    const effects = careerEffects(scene, true);
    const awaken = awakeModels(scene);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    scene.add(
        new T.HemisphereLight(0xfffaff, 0xffdecb, trial ? 1.42 : 1.68),
        key,
        rim,
        hero.root,
    );
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 64;
    const ctx = shadowCanvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, trial ? '#35401cdd' : '#253119ab');
    gradient.addColorStop(0.62, trial ? '#414a247d' : '#2531194c');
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
        WAVES.maxCount + 2,
    );
    shadows.frustumCulled = false;
    scene.add(shadows);
    const temp = new T.Object3D();
    const drawEnemies = enemyScene(scene, shadow, true);
    function shadow(i: number, x: number, z: number, size: number) {
        temp.position.set(x - size * (trial ? 0.14 : 0.075), -1, z);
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
    let dressedJob = '';
    let owner: Battle | undefined;
    let yaw = trial ? 1.16 : mage ? 0.64 : 0.87,
        last = 0,
        targetYaw = yaw;
    return (b: Battle, input: Point, now: number, projected = false) => {
        if (trial && b !== owner) {
            owner = b;
            targetYaw = yaw = 1.16;
            last = 0;
        }
        const dt = Math.max(0, Math.min(60, now - last));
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
        actionView.reduced = reduced.matches;
        const action = contact(b, walk, arc && arc.time < 260 ? arc : undefined);
        const run = Math.sin(phase) * moving;
        const h = hero;
        // 释放即到达接触姿势。仅重映射上身时钟，步幅、前摇与伤害仍用原时钟。
        const impactAge = arc?.stage === 3 ? 82 : 64;
        const age = arc && !mage && arc.stage && !reduced.matches
            ? strikeClock(impactAge + arc.time * (335 - impactAge) / 335, arc.stage === 3)
            : arc?.time ?? 0;
        const u = arc ? age / 335 : 1;
        const swing = arc ? Math.sin(Math.PI * u) : 0;
        const charge = b.pending ? 1 - b.pending.left / R.windup : 0;
        const pullback = arc ? 0 : Math.sin(charge * Math.PI);
        const reverse = arc ? arc.stage === 2 : b.swordChain === 1;
        const twist =
            (reverse ? -1 : 1) *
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
            const hold = reduced.matches ? 0 : arc?.stage === 3 ? 44 : arc?.stage === 2 ? 12 : 22;
            const thrust = arc ? Math.max(0, 1 - Math.max(0, arc.time - hold) / 215) ** 2 : 0;
            const stride = ((arc?.stage === 3 ? 14 : 9) * thrust - 4 * pullback) * stepWeight;
            h.root.position.x += Math.sin(yaw) * stride;
            h.root.position.z += Math.cos(yaw) * stride;
            h.body.position.y -= (3 * pullback + 2 * thrust) * stepWeight;
            h.body.rotation.x += 0.16 * thrust - 0.09 * pullback;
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
        if (inventory !== b.inventory || revision !== b.inventory.revision || dressedJob !== b.job) {
            inventory = b.inventory;
            revision = inventory.revision;
            dressedJob = b.job;
            h.dress(appearance(inventory, true), b.job);
        }
        h.shine(t);
        dressJob(b);
        effects(b, reduced.matches, projected);
        const quiet = reduced.matches || b.enemies.length > 24 ||
            b.enemies.some((e) => !!e.warning);
        awaken(b, quiet || projected);
        if (!quiet && b.awakened > 0) awakePose(h, b);
        pose(b, arc, charge, moving, age);
        if (!reduced.matches) {
            h.body.rotation.x += action.angle * 0.55;
            h.body.rotation.y += action.twist;
            h.body.position.y += (action.lift - 1.5 * moving) * 0.42;
            h.tail.rotation.z -= action.drift;
            h.ribbon.rotation.x += action.drift;
            if (arc && b.job === '星界召唤师')
                h.arms[0].rotation.z -= 0.55 * Math.sin(u * Math.PI * 2) * (1 - u);
        }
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
