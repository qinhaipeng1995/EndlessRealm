import { drawRage } from '../rage.ts';
import { basis, place, restoreBasis } from './bladeBatch.ts';
import { showDamage } from '../monsterArt.ts';
import type { CrowdSprites } from './crowdSprites.ts';
import type { CrowdFloor } from './crowdFloor.ts';
import {crownLift,leaderNameFits} from '../leaderMotion.ts';
import { leaderFrame } from '../leaderArt.ts';
import { DENSE, CrowdText, outsideBody, warningFront } from '../crowd.ts';
import { drawEliteBadge } from '../eliteArt.ts';
import { leaderEdge } from '../leaderCues.ts';
import {FEEDBACK as DENSITY} from '../../configs/feedback.ts';
import {hazardArt} from '../hazardArt.ts';
import { poisonGround } from '../poisonArt.ts';
import { drawBridges } from '../bridges.ts';
import {style,peerLightning} from '../skillQuality.ts';
import { drawGuard } from '../skillCombos.ts';
import { drawMoonGleam } from '../skillArt.ts';
import {contactCues, compression, contactGround, danger, gild} from '../contact.ts';
import { drawProtection, drawProtectionEdges } from '../protection.ts';
import { crowdedOrWarned } from '../hurtCamera.ts';
import {hasCape} from '../cape.ts';
import { drawVanguard, vanguardReady } from '../vanguard.ts';
import { drawJade, jadeReady } from '../jade.ts';
import { peerOrigin } from '../castOrigin.ts';
import { casterReady, drawCaster } from '../casters.ts';
import { drawShooter, drawVolley, flyingShots } from '../ranged.ts';
import { hasPoses, jellyFrame, poseTile, profile } from '../monsterArt.ts';
import { anchors as stateAnchors } from './heroPose.ts';
import { view, gesture, shoulders, contact, reaction, depart, observe, beat } from '../actionPolish.ts';
import { drawHeading } from '../heading.ts';
import { drawProfession, slowMark } from '../attackArt.ts';
import { gait, runFrame } from '../motion.ts';
import { alignStep, drawStride, stride, upperFrame } from '../stride.ts';
import { drawRunner, drawRest, legFrame, runPart } from '../runner.ts';
import { castLayer, openingArray, starBeasts } from '../astral.ts';
import { careerOrbit } from '../careerArt.ts';
import { bossPose } from './bossPhase.ts';
import { drawBossEscape } from './bossEscape.ts';
import {drawRegionSignal} from './regionSignal.ts';
import { attackFront, attackGround } from '../attackFx.ts';
import {
    actorFrame,
    drawActor,
    hurtAge,
    HURT,
    IDLE,
    DOWN,
} from './heroPose.ts';

import { drawGroundLoot } from './lootArt.ts';
import { pill, label as hudLabel } from './hud.ts';
import { drawSlash } from './slash.ts';
import { drawImpact } from './impact.ts';
import { drawPeerLabels, drawPeers, peerShots } from './peers.ts';
import type { Peer } from '../partyView.ts';
import { biomeSprite } from '../biomeArt.ts';
import { drawWearPose, wornLook } from './wear.ts';
import { drawStarPets, drawStarShot } from './starArt.ts';
import { drawSites } from './guide.ts';
import type { Battle, Point } from '../../shared/battle.ts';
import { CHUNK_SIZE, regionAt, centerOf } from '../../shared/world.ts';
import { surface, FOOT, GRID, propAt, riverIndex, riverX } from '../../shared/navigation.ts';
import { drawLandmarks } from './landmarkArt.ts';
import { drawBrook } from './brook.ts';
import { drawRoad } from './road.ts';
import { enemySpec, type Enemy } from '../../shared/waves.ts';
import { drawChainArt } from './chainArt.ts';
import { drawElementRing } from './elementRings.ts';
import { regionForm, regionPose } from '../regionForm.ts';
import { eliteWarning } from '../eliteStrike.ts';
import { drawBossAura, drawBossWarning } from '../boss.ts';
import { drawAwakening } from '../awakening.ts';
import { EffectBudget } from '../feedback.ts';
type Pen = CanvasRenderingContext2D;
type Atlas = Record<string, HTMLImageElement>;
const INDICES = {
    jelly: 0,
    sprinter: 0,
    shell: 1,
    spark: 2,
    ram: 3,
    guard: 4,
    king: 5,
    elder: 0,
    queen: 1,
};

const budget = new EffectBudget(), numbers = new CrowdText();
function dot(g: Pen, x: number, y: number, r: number, c: string) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
}
function label(g: Pen, x: number, y: number, text: string, c = '#fff') {
    g.textAlign = 'center';
    g.font = 'bold 13px sans-serif';
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.strokeStyle = '#183344';
    g.strokeText(text, x, y);
    g.fillStyle = c;
    g.fillText(text, x, y);
}
function terrain(g: Pen, b: Battle, images: Atlas, half: number) {
    const rows = Math.ceil((half + 260) / CHUNK_SIZE);
    const p = b.player,
        w = b.world,
        { cx, cy } = regionAt(w, p);
    for (let i = cx - 2; i <= cx + 2; i++)
        for (let j = cy - rows; j <= cy + rows; j++) {
            const q = centerOf(i, j),
                x = q.x - CHUNK_SIZE / 2,
                y = q.y - CHUNK_SIZE / 2;
            if (Math.abs(q.x - p.x) > 405 || Math.abs(q.y - p.y) > half + 200)
                continue;
            g.drawImage(images.turf, x, y, CHUNK_SIZE + 1, CHUNK_SIZE + 1);
        }
    // 先铺连续草地，再按固定世界顺序叠放边缘渐隐的外圈纹理，避免跨区时闪烁。
    for (let i = cx - 2; i <= cx + 2; i++)
        for (let j = cy - rows; j <= cy + rows; j++) {
            const q = centerOf(i, j);
            if (Math.abs(q.x - p.x) > 550 || Math.abs(q.y - p.y) > half + 262)
                continue;
            const tile = regionAt(w, q).index - 1;
            if (tile < 0) continue;
            g.drawImage(
                images.land,
                (tile % 3) * 320,
                Math.floor(tile / 3) * 320,
                320,
                320,
                q.x - 260,
                q.y - 260,
                520,
                520,
            );
        }
}
function roads(g: Pen, b: Battle, images: Atlas, half: number) {
    const p = b.player, w = b.world;
    drawRoad(g, b, images, half + 90);
    drawBrook(g, b, images, half + 90);
    if (Math.abs(p.x - 195) < 422 && Math.abs(p.y - 345) < half + 370)
        g.drawImage(images.meadow, -17, -19, 424, 730);
    drawBridges(g, images.bridge, w.seed, p, half + 90);
}

function roadFloor(g: Pen,b: Battle,images: Atlas,half: number) {
    terrain(g,b,images,half);
    roads(g,b,images,half);
}

function ground(
    g: Pen,
    b: Battle,
    images: Atlas,
    half: number,
    quiet: boolean,
    floor?: CrowdFloor,
    lowMage = false,
) {
    const p = b.player, w = b.world, range = Math.ceil((half + 140) / GRID);
    // 只把固定世界坐标的路石、河道、营地草坪和桥面放进现有底图，保留当前屏幕采样密度。
    const linked = quiet && (lowMage || (!!images.blade_lite && (b.job === '剑士' || b.job === '血怒战士')));
    const cached = floor?.draw(g,b,images,linked ? roadFloor : terrain,linked);
    if (!cached) terrain(g,b,images,half);
    if (!cached || !linked) roads(g,b,images,half);
    else g.lineCap = g.lineJoin = 'round';
    const col = Math.floor(p.x / GRID),
        row = Math.floor(p.y / GRID);
    for (let j = row - range; j <= row + range; j++)
        for (let k = col - 3; k <= col + 3; k++) {
            const prop = propAt(w, k, j);
            if (!prop) continue;
            const { x, y, size, id, flip } = prop;
            if (
                !prop.radius &&
                Math.abs(x - riverX(w.seed, riverIndex(x), y)) < 58
            )
                continue;
            const art = biomeSprite(w, prop);
            const width = art?.width ?? size;
            if (floor && quiet && (Math.abs(x - p.x) > 211 + width * .65 ||
                y < p.y - half - width * .35 || y > p.y + half + (art?.height ?? size) + 22)) continue;
            g.save();
            g.translate(x, y + (prop.radius && !art ? size * 0.12 : 0));
            // 玩家在树后时平滑淡化树冠，实体障碍的树根与接触阴影仍可见。
            const overlap = Math.min(
                width * 0.5 + 12 - Math.abs(x - p.x),
                y - p.y + 5,
                (art?.height ?? size) + 40 - (y - p.y),
            );
            let cover = Math.max(0, Math.min(1, overlap / 22));
            if (prop.radius && !quiet)
                for (const e of b.enemies) {
                    const d = Math.min(
                        width * 0.55 + 15 - Math.abs(e.x - x),
                        y - e.y + 12,
                        (art?.height ?? size) + 32 - y + e.y,
                    );
                    cover = Math.max(cover, Math.min(1, d / 22));
                }
            const fade = 1 - 0.74 * cover * cover * (3 - 2 * cover);
            if (!quiet && (id === 0 || id === 1)) {
                const touch = Math.max(
                    0,
                    1 - Math.hypot(x - p.x, y - p.y - FOOT) / 50,
                );
                g.rotate(
                    0.035 * Math.sin(b.timer * 0.003 + x) +
                        0.22 * touch * Math.tanh((x - p.x) / 9),
                );
            }
            if (!prop.radius) g.globalAlpha *= fade;
            if (quiet && typeof g.ellipse === 'function') {
                g.fillStyle = 'rgba(35,63,37,.13)';
                g.beginPath();
                g.ellipse(-width * .08, art ? width * .025 : -width * .085,
                    width * .43, width * .115, 0, 0, Math.PI * 2);
                g.fill();
            } else {
                g.save();
                g.translate(-width * 0.08, art ? width * 0.025 : -width * 0.085);
                g.scale(width * 0.43, width * 0.115);
                dot(g, 0, 0, 1, 'rgba(35,63,37,.13)');
                g.restore();
            }
            if (flip) g.scale(-1, 1);
            if (prop.radius) g.globalAlpha *= fade;
            if (art) {
                const atlas = images.biomes,
                    sx = atlas.width / 1536,
                    sy = atlas.height / 1024;
                if (prop.radius && fade < 1) {
                    g.globalAlpha = 1;
                    g.drawImage(
                        atlas,
                        art.x * sx,
                        (art.y + art.h * 0.78) * sy,
                        art.w * sx,
                        art.h * 0.22 * sy,
                        -art.width / 2,
                        -art.height * 0.08,
                        art.width,
                        art.height * 0.22,
                    );
                    g.globalAlpha = fade;
                }
                g.drawImage(
                    atlas,
                    art.x * sx,
                    art.y * sy,
                    art.w * sx,
                    art.h * sy,
                    -art.width / 2,
                    -art.height * 0.86,
                    art.width,
                    art.height,
                );
            } else {
                if (prop.radius && fade < 1) {
                    g.globalAlpha = 1;
                    g.drawImage(
                        images.flora,
                        (id % 3) * (images.flora.width / 3),
                        Math.floor(id / 3) * (images.flora.width / 3) + (images.flora.width * 4) / 15,
                        (images.flora.width / 3),
                        images.flora.width / 15,
                        -size / 2,
                        -size * 0.2,
                        size,
                        size * 0.2,
                    );
                    g.globalAlpha = fade;
                }
                g.drawImage(
                    images.flora,
                    (id % 3) * (images.flora.width / 3),
                    Math.floor(id / 3) * (images.flora.width / 3),
                    (images.flora.width / 3),
                    (images.flora.width / 3),
                    -size / 2,
                    -size,
                    size,
                    size,
                );
            }
            g.restore();
        }
}
// 接触阴影跟随脚底，方向投影在起跳时向左下延展。
function shadow(
    g: Pen,
    x: number,
    y: number,
    w: number,
    lift: number,
    quiet: boolean,
) {
    g.save();
    g.translate(x - w * 0.12 - lift * 0.3, y + w * 0.025);
    g.scale(w * 0.55, w * 0.19);
    if (quiet) dot(g, 0, 0, 0.8, 'rgba(47,65,22,.27)');
    else {
        const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        fill.addColorStop(0, 'rgba(36,55,19,.45)');
        fill.addColorStop(0.65, 'rgba(43,60,16,.29)');
        fill.addColorStop(1, 'rgba(63,77,20,0)');
        g.fillStyle = fill;
        g.fillRect(-1, -1, 2, 2);
        g.globalAlpha *= Math.max(0, 1 - lift / 13);
        dot(g, 0.2, -0.08, 0.44, 'rgba(52,46,21,.24)');
    }
    g.restore();
}
function sprite(
    g: Pen,
    img: HTMLImageElement,
    index: number,
    cols: number,
    rows: number,
    x: number,
    y: number,
    w: number,
    face: number,
    lift: number,
    jelly = false,
    squash = 0,
    tilt = 0,
    offset = 0,
    quiet = false,
    enemy?:Enemy,
    sparse=false,
    side=-1,
    batch=false,
    world?: ReturnType<typeof basis>,
    cache?: CrowdSprites,
) {
    if (cache && batch && quiet && !lift && !squash && !tilt && !offset && rows===2 &&
        enemy && !enemy.elite && !enemy.boss && !enemy.variant && !enemy.warning &&
        !enemy.flash && !enemy.swing && !enemy.strike && (jelly ? index===0 || index===3 : index<5)) {
        const pose=side>=0 ? side-2 : jelly ? index===3 ? 6 : 5 : index;
        if (cache.draw(g,img,pose*2+(face===1?0:1),x,y,ctx=>
            sprite(ctx,img,index,cols,rows,0,0,w,face,0,jelly,0,0,0,true,enemy,true,side,true))) return;
    }
    const foot = y + w * (jelly ? 0.255 : rows === 4 ? 0.34 : 0.28);
    if (batch && quiet && typeof g.ellipse === 'function') {
        const ink = g.fillStyle;
        g.beginPath();
        g.ellipse(x - w*.12 - lift*.3, foot + w*.025, w*.44, w*.152, 0, 0, Math.PI*2);
        g.fillStyle = 'rgba(47,65,22,.27)';
        g.fill();
        g.fillStyle = ink;
    } else shadow(g, x, foot, w, lift, quiet);
    // 无旋转时，用同一图集帧直接算出目标矩形，保留压缩、跳跃、朝向及预警描边。
    if (batch && side < 0 && !tilt && (!enemy?.warning || enemy.variant)) {
        const sx = w * (1 + squash*.72), sy = w * (1 - squash);
        const cx = (x + offset)*face, cy = y - lift + w*.24*squash;
        if (face < 0) g.scale(-1,1);
        if (jelly) g.drawImage(img,192*index,0,192,174,cx-sx*.48,cy-sy*.49,sx*.96,sy*.86);
        else {
            const sw = img.width / cols, sh = img.height / rows;
            g.drawImage(img,(index%cols)*sw,Math.floor(index/cols)*sh,sw,sh,
                cx-sx*.5,cy-sy*(cols===1?.56:.6),sx,sy);
        }
        if (face < 0) g.scale(-1,1);
        return;
    }
    // 无倾角的快速路径已在上面返回。这里仅合并带压缩和旋转的普通贴图变换。
    const direct = world && side < 0 && !enemy?.warning && !enemy?.affix && !enemy?.elite;
    if (direct) place(g, world, x + offset, y - lift + w * .24 * squash, tilt, face * (1 + squash * .72), 1 - squash);
    else {
        g.save();
        g.translate(x + offset, y - lift + w * 0.24 * squash);
        if (tilt) g.rotate(tilt);
        g.scale(face * (1 + squash * 0.72), 1 - squash);
    }
    if (side >= 0) poseTile(g, img, side, 0, -w*.10, w);
    else if (jelly)
        g.drawImage(
            img,
            192 * index,
            0,
            192,
            174,
            -w * 0.48,
            -w * 0.49,
            w * 0.96,
            w * 0.86,
        );
    else {
        const sw = img.width / cols,
            sh = img.height / rows;
        g.drawImage(
            img,
            (index % cols) * sw,
            Math.floor(index / cols) * sh,
            sw,
            sh,
            -w * 0.5,
            -w * (cols === 1 ? 0.56 : 0.6),
            w,
            w,
        );
    }
    if (direct) restoreBasis(g, world);
    else {
        if (enemy) gild(g,enemy,w,sparse||view.reduced);
        g.restore();
    }
}
function monster(
    g: Pen,
    e: Enemy,
    p: Point,
    images: Atlas,
    time: number,
    quiet: boolean,
    sparse=false,
    batch=false,
    world?: ReturnType<typeof basis>,
    cache?: CrowdSprites,
) {
    if (e.slowMs && !quiet) slowMark(g, e.x, e.y);
    if (e.ranged) return drawShooter(g,e,images.ranged,time,quiet,p.x);
    const form = regionForm(e),
        bossAtlas = e.kind === 'elder' || e.kind === 'queen',
        jelly = e.kind === 'jelly' && !form;
    const w = e.boss
            ? 111
            : e.elite
              ? 75
              : e.kind === 'sprinter'
                ? 45
                : jelly
                  ? 62
                  : 57,
        towards = e.x > p.x ? -1 : 1,
        face =
            e.warning?.type === 'dash'
                ? Math.sign(e.warning.x - e.x) || towards
                : towards;
    let { lift, squash, tilt, offset } = reaction(e, time, face, quiet, p);
    if(!quiet && e.native && (e.age??5000)>=1150 && (e.age??5000)<1600)
        label(g,e.x,e.y-w,'!','#ffee88');
    if(e.elite && e.arrival)label(g,e.x,e.y-w-12,e.boss?'首领降临':'精英现身','#ffdf80');
    if(!quiet && jelly && !e.warning){
        if((e.age??5000)<2400){
            lift+=Math.abs(Math.sin((e.age??0)/170))*7;
            squash+=.08*Math.cos((e.age??0)/85);
        }
    }
    const press = compression(e, view.reduced || view.clean || sparse);
    if(press)lift=0;
    const pose = bossPose(e);
    const attack = e.swing || e.strike || (e.warning && e.warning.left <= 360);
    const useState = !form && !jelly && !bossAtlas && (e.flash > 0 || !!attack);
    const side = !form && hasPoses(images.ranged) ? profile(e,p) : -1;
    const idx =
        pose >= 0
            ? pose
            : form
              ? (form - 1) * 4 + regionPose(e, time, view.reduced || quiet, lift)
              : jelly
                  ? jellyFrame(e,p)
                : INDICES[e.kind] + (useState && e.flash > 0 ? 6 : 0);
    if (!leaderFrame(g, e, images.bosses, images.boss_states, face, w, lift, offset, view.reduced, time, sparse||view.clean||style.lite)) sprite(
        g,
        side >= 0 ? images.ranged : pose >= 0
            ? images.boss_states
            : form
              ? images.region_forms
              : jelly
                ? images.jelly_faces
                : bossAtlas
                  ? images.bosses
                  : useState
                    ? images.creature_states
                    : images.creatures,
        idx,
        pose >= 0 ? 3 : form ? 4 : bossAtlas ? 2 : 3,
        pose >= 0 ? 3 : form ? 7 : bossAtlas ? 1 : useState ? 4 : 2,
        e.x,
        e.y,
        w,
        form || jelly ? face : -face,
        lift,
        jelly,
        press || (pose >= 0 ? squash * 0.18 : useState ? squash * 0.42 : squash),
        tilt,
        offset,
        quiet,e,sparse,side,batch,world,cache,
    );
    if(form===1||form===2)drawRegionSignal(g,e,form,w,lift,face,p,time,quiet||view.reduced);
    if (e.affix) drawEliteBadge(g, e, quiet, p.x);
    if (e.boss) drawBossAura(g, e, time, lift);
    if (showDamage(e,p,batch) || e.elite || e.boss || e.warning) {
        const width = e.boss ? 86 : 36,
            y = e.y - (e.boss ? 78 + crownLift(e)*.77 : e.affix ? 50 : w * (e.elite || form ? .55 : .66)) - lift;
        g.fillStyle = '#452831';
        g.fillRect(e.x - width / 2, y, width, 4);
        g.fillStyle = e.elite ? '#ffc344' : '#ff6269';
        g.fillRect(e.x - width / 2, y, (width * e.hp) / e.max, 4);
        if (!(e.warning && (e.boss || e.affix)) && (e.boss ? leaderNameFits(e.x-p.x,y-p.y) : e.elite && (!quiet || e.affix)))
            label(g, e.x, y - 6, enemySpec(e).name, '#fff9a3');
    }
}

// 逐席检查名牌下的人物高度，飘字只让出脸和肩膀，保留命中点和预警位置。
function hitRise(x: number, y: number, p: Point, peers: Peer[]) {
    let lift = 0;
    for (let pass = 0; pass <= peers.length; pass++) {
        const prev = lift;
        for (let j = -1; j < peers.length; j++) {
            const actor = j < 0 ? p : peers[j].player;
            const offset = y - lift - actor.y;
            if (Math.abs(actor.x - x) < 46 && offset > -65 && offset < 8) lift += offset + 65;
        }
        if (lift === prev) break;
    }
    return lift;
}

// 终结与合招没有普通飘字数量限制。只为近战密集联机错开字行，不合并伤害或移动命中点。
const impactX = new Float32Array(96), impactY = new Float32Array(96);
let impactCount = 0;
export function impactRise(x: number,y: number,p: Point,peers: Peer[],first=false) {
    if (first) impactCount = 0;
    let top = y - hitRise(x,y,p,peers);
    for (let i = 0; i < 3; i++) {
        let next = top;
        for (let j = 0; j < impactCount; j++)
            if (Math.abs(impactX[j]-x)<66 && Math.abs(top-impactY[j])<16)
                next = Math.min(next,impactY[j]-17);
        if (next === top) break;
        const up = next - hitRise(x,next,p,peers);
        if (y-up > 60) break;
        top = up;
    }
    if (impactCount < impactX.length) {
        impactX[impactCount] = x;
        impactY[impactCount++] = top;
    }
    return y-top;
}

function effects(
    g: Pen,
    b: Battle,
    front: boolean,
    quiet: boolean,
    showsFull = false,
    caster = false,
    nearby?: Peer[],
) {
    let n = 0, power: number | undefined;
    let first = true;
    const viewer = b.job === '剑士' || b.job === '血怒战士' ? b.player : undefined;
    for (const f of b.effects) {
        const k = f.kind;
        if (
            k === 'bounty' ||
            (showsFull && k === 'loot' && f.label?.startsWith('背包已满'))
        )
            continue;
        if (
            front !==
                (k === 'hit' ||
                    k === 'hurt' ||
                    k === 'pickup' ||
                    k === 'loot' ||
                    k === 'burst') ||
            !budget.allow(f)
        )
            continue;
        const visible = numbers.visible(f,b.player);
        if (!visible && quiet && f.time >= 100) continue; // 命中火花此时已自然结束
        if (viewer && nearby && k === 'hit' && (Math.abs(f.x-viewer.x) > 251 ||
            f.y < viewer.y - 390 || f.y > viewer.y + 520)) continue;
        const u = Math.min(1, f.time / (k === 'loot' ? 950 : 480));
        g.save();
        g.translate(f.x, f.y);
        g.globalAlpha = 1 - u;
        if (!quiet) drawProfession(g, b, f);
        if (k === 'hit' || k === 'burst') {
            let rise = 0;
            if (visible && nearby && k === 'hit') {
                const y = f.y - 45 - f.time / 16;
                if (viewer && nearby.length === 3 && b.enemies.length >= 36 &&
                    (f.stage === 3 || (f.sourceSkill ?? 0) >= 10)) {
                    rise = impactRise(f.x,y,b.player,nearby,first);
                    first = false;
                } else rise = hitRise(f.x,y,b.player,nearby);
            }
            drawImpact(g, budget.read(f), quiet, power ??= b.power, visible, rise, viewer);
        }
        else if (k === 'hurt' || k === 'pickup') {
            label(
                g,
                0,
                -(k === 'pickup' && !viewer ? 66 : 74) - u * 36,
                k === 'pickup' ? '+' + f.amount + ' 经验' : '−' + f.amount,
                k === 'pickup' ? '#8ffff0' : '#ff9786',
            );
        } else if (k === 'loot' && !f.pieceId) {
            g.globalAlpha = Math.min(1, (1 - u) * 4);
            const x = b.player.x - f.x, y = b.player.y - f.y + 87 + 26 * n++;
            const text = f.label?.replace('强化石','晶石') ?? '获得装备';
            if (text.startsWith('背包已满') || text.endsWith('未获得材料')) {
                pill(g, x - 104, y - 16, 208, 32, 16, '#ffdf92');
                pill(g, x - 103, y - 15, 206, 30, 15, '#123345');
                g.textBaseline = 'middle';
                g.textAlign = 'center';
                hudLabel(g, text, x, y, 14, '#ffefae', 190);
            } else label(g, x, y, text, '#ffef95');
        } else if (k === 'arc') drawSlash(g, b, f, quiet);
        else if (k === 'moon' || k === 'bolt') drawChainArt(g, b, f, quiet, undefined, caster);
        else if (k === 'ice' || (k === 'ring' && f.angle !== 1))
            drawElementRing(g, b, f, quiet);
        else if (k === 'ring') {
            g.beginPath();
            g.arc(0, 0, f.amount * Math.sqrt(u), 0, 7);
            g.lineWidth = 10;
            g.strokeStyle = '#61eaff';
            g.stroke();
            g.lineWidth = 3;
            g.strokeStyle = '#fffbd6';
            g.stroke();
        } else if (k === 'star' || k === 'pet') {
            drawStarShot(g, b, f, u, quiet, undefined, caster);
        }
        g.restore();
    }
}
export function drawField(
    g: Pen,
    b: Battle,
    images: Atlas,
    time: number,
    peers?: Peer[],
    showsFull = false,
    reconnecting = false,
    half = 520,
    hurtCamera = false,
    contactMs = Infinity,
    groundOverlay?: (g: Pen) => void,
    floor?: CrowdFloor,
    lowMage = false,
    cache?: CrowdSprites,
): void {
    const p = b.player;
    g.save();
    g.translate(195 - p.x, 345 - p.y);

    const quiet =
        style.lite || view.reduced || view.clean || typeof g.ellipse !== 'function' ||
        b.effects.length > 36 ||
        crowdedOrWarned(b);
    observe(b, quiet);
    g.translate(0, beat.camera(b.timer, quiet, hurtCamera));
    const world = quiet && peers?.length && (cache || b.job === '剑士' || b.job === '血怒战士') ? basis(g) : undefined;
    const dense = peers?.length === 3 && (b.enemies.length >= DENSE ||
        (!!floor && (b.isMage || b.job === '剑士' || b.job === '血怒战士') && b.enemies.length >= 36));
    ground(g, b, images, half, quiet, dense && half <= 360 ? floor : undefined, lowMage);
    if (!quiet) {
        const y = p.y + FOOT,
            i = riverIndex(p.x),
            rx = riverX(b.world.seed, i, y);
        if (Math.abs(rx - p.x) < 80 && surface(b.world, p.x, y) !== 3) {
            g.save();
            g.strokeStyle = '#d4ffff';
            for (let j = 0; j < 3; j++) {
                const phase = (time / 1200 + j / 3) % 1;
                g.globalAlpha = 0.65 * (1 - phase);
                g.beginPath();
                g.ellipse(
                    rx + Math.sign(p.x - rx) * 26,
                    y,
                    4 + phase * 10,
                    2 + phase * 4,
                    0,
                    0,
                    7,
                );
                g.stroke();
            }
            g.restore();
        }
    }
    drawSites(g, b, images);
    drawLandmarks(g, b, images, quiet);
    drawGroundLoot(g, b, images.gear, !!peers, quiet);
    if (!view.clean && peers) peerLightning(g,b,peers,quiet,
        p=>casterReady(images.mage,p.job)?peerOrigin(p,quiet):undefined);
    if(!view.clean)drawGuard(g,b,quiet);
    numbers.begin(b,peers);
    budget.begin(quiet,b.effects,b.enemies.length>=DENSITY.crowd,b.power,!!peers?.length);
    const caster = casterReady(images.mage,b.job);
    if (!view.clean) effects(g, b, false, quiet, false, caster);
    if (peers) peerShots(g,b,peers,images,quiet);
    const sheet = view.clean || style.lite ? undefined : images.astral;
    if (b.awakened > 0 && typeof g.ellipse === 'function')
        drawAwakening(g, b, time, quiet, sheet);
    const liteFx = quiet || view.reduced || view.clean;
    hazardArt(g,b,images.hazards);
    groundOverlay?.(g);
    poisonGround(g,b,liteFx,images.ranged);
    attackGround(g, b, images.enemy_fx, liteFx, view.reduced || view.clean);
    contactGround(g,b);
    for (const e of b.enemies) {
        if(e.hp <= 0 || !e.warning || eliteWarning(g, e.warning) || danger(g,e)) continue;
        drawBossWarning(g, e);
    }
    for (const e of b.enemies) {
        if (e.boss || (dense && outsideBody(e,p,half))) continue;
        monster(g,e,p,images,time,quiet,b.enemies.length>24,dense && !e.elite && !e.affix && !e.ranged,world,cache);
    }
    for (const e of b.enemies)
        if (e.boss) monster(g,e,p,images,time,quiet,b.enemies.length>24);
    if (!quiet && !view.clean) {
        drawMoonGleam(g, b.effects);
        for (const f of b.effects) if (f.kind === 'burst')
            depart(g, f, e => monster(g, e, p, images, time, true));
    }
    if (peers) drawPeers(g, b, peers, images, quiet || view.reduced, true);
    const protectedNow = b.shield > 0 && !reconnecting;
    if (protectedNow) drawProtectionEdges(g, b, style.lite || view.reduced || view.clean ||
        typeof g.ellipse !== 'function', peers);
    const escape = drawHeading(g, b, quiet);
    const walk = gait(b);
    const moving = walk.weight > 0.01;
    const arc = b.effects.find(
        (f) => (f.kind === 'arc' || f.kind === 'star') && f.time < 260,
    );
    const firing = caster && arc && arc.time < 105;
    const face = firing ? arc.castFacing ?? b.facing : b.facing;
    const hurt = hurtAge(b);
    const idx = moving
        ? runFrame(walk.phase)
        : gesture(b,arc,actorFrame(b.hp <= 0, !!b.pending, arc?.time, moving, time, hurt));
    const recoil = !firing && hurt < 150 && idx !== DOWN ? Math.sin((hurt * Math.PI) / 150) : 0;
    const pose = contact(b, walk, idx === DOWN ? undefined : arc);
    if (firing) pose.angle = pose.x = pose.y = pose.lift = 0;
    // R7 下身已烘焙起伏，保留受击与转身，不叠加通用走攻位移。
    const blade = images.vanguard ?? (peers ? images.blade_lite : undefined);
    const rage=b.hp>0&&b.job==='血怒战士'&&images.rage;
    const sword = b.hp > 0 && (!!rage || vanguardReady(blade, b.job));
    if ((moving && b.hp > 0 && jadeReady(images.jade, b.job)) || (sword && (moving || arc?.stage === 3))) {
        pose.lift = pose.angle = pose.x = pose.y = 0;
    }
    const size = idx >= IDLE && !sword && !(caster && b.hp>0) ? 98 : 106;
    const lift = idx === IDLE ? 1 - Math.cos(time * 0.003) : 0;
    shadow(g, p.x, p.y + 28, 95, lift + pose.lift, false);
    g.save();
    g.translate(
        p.x + pose.x - (moving ? 2 : 5) * recoil * face,
        p.y + pose.y + 28 - lift - pose.lift,
    );
    g.scale(firing ? face : face * (1 - 0.15 * walk.turn), 1);
    if (recoil) g.rotate(-0.075 * recoil);
    if (moving || view.round) g.rotate(pose.angle);
    g.translate(-size * 0.5, -size * (size===98 ? 0.935 : 0.91));
    g.scale(size / 444, size / 444);
    if(!rage||!drawRage(g,rage,b.job,wornLook(b),moving?walk.phase:-1,arc,!!b.pending)){
        const upper = moving && gesture(b, arc, upperFrame(!!b.pending, arc?.time, arc?.stage));
        const body = b.isMage ? images.mage : images.hero_moves;
        const coat=b.inventory.worn[2];
        const cape=!!coat && hasCape(images.cloth_fit,b.inventory.items.find(item=>item.id===coat&&item.slot===2)?.set);
        let anchors = sword && blade ? drawVanguard(g, blade, b.job, !!b.inventory.worn[0],
            moving ? walk.phase : -1, arc, !!b.pending, b.swordChain === 2, false, face, quiet || view.reduced) : b.hp > 0 ? drawJade(g, images.jade, b.job, !!b.inventory.worn[0],
            moving ? walk.phase : -1, arc, !!b.pending, hurt, b.timer) : undefined;
        if(caster && b.hp>0) anchors=drawCaster(g,body,b.job,!!b.inventory.worn[0],
            moving?walk.phase:-1,arc,!!b.pending,hurt,face,p.x);
        if (!anchors && moving && images.run_legs) {
            const part = runPart(b.isMage, idx, upper || 0, legFrame(walk.phase));
            drawRunner(g, body, images.run_legs, part, walk.phase, walk.lag + pose.drift, pose.twist,cape);
            anchors = shoulders(part.anchors, pose.twist, pose.drift);
        } else if (!anchors && idx === IDLE) {
            drawRest(g, images.hero_states, b.isMage, time, pose.drift,cape);
        } else if (!anchors) {
            const part = upper ? stride(b.isMage, idx, upper) : undefined;
            if (moving) alignStep(g, b.isMage, idx, !!part, 444);
            if (part) drawStride(g, body, part);
            else drawActor(g, images, b.isMage, idx,cape);
            anchors = part && shoulders(part.pose, 0, pose.drift);
        }
        if (!anchors && pose.drift) anchors = shoulders(stateAnchors(b.isMage, idx), 0, pose.drift);
        if (b.inventory.worn.some(Boolean)) drawWearPose(g, b, idx, undefined, anchors, images.cloth_fit,quiet||view.clean||view.reduced||b.hp<=0?undefined:b.timer,moving?walk.phase:undefined,
            -1,caster && peers?.length===3 && b.enemies.length>24 && b.hp>0);
    }
    g.restore();
    if (b.shield <= 0 && b.awakened > 0 && !b.enemies.some(e=>e.hp>0&&(e.boss||e.affix)&&e.warning)) {
        g.strokeStyle = '#ffd364';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(p.x, p.y, 48, 0, 7);
        g.stroke();
    }
    if (!view.clean && b.hp > 0) {
        if (sheet && !quiet && b.awakened > 0) castLayer(g, b, sheet, true);
        if (sheet && b.pets) starBeasts(g, b, sheet, quiet);
        else {
            drawStarPets(g, b, quiet);
            if (!sheet || !openingArray(b)) careerOrbit(g, b, quiet);
        }
    }
    if (!view.clean) effects(g, b, true, quiet, showsFull, false, quiet && peers?.length ? peers : undefined);
    attackFront(g, b, images.enemy_fx, liteFx, reconnecting ? Infinity : contactMs);
    if (protectedNow) drawProtection(g, b, peers);
    if(peers)drawPeerLabels(g,b,peers,quiet||view.reduced,!!images.blade_lite,lowMage);
    contactCues(g,b,peers);
    drawVolley(g, b, images.enemy_fx, liteFx, images.ranged, true);
    // 绘制在角色和我方技能之上，避免落点倒计时被装扮、雷电或同伴遮住。
    if (warningFront(g, b, time, quiet)) for (const e of b.enemies) {
        if (!e.boss && !e.affix) continue;
        const mark = e.warning;
        if (mark) leaderEdge(g,e,p,!!peers?.length||b.enemies.length>24);
    }
    drawBossEscape(g, b, escape);
    flyingShots(g, b, images.enemy_fx, liteFx, images.ranged);
    g.restore();
}
