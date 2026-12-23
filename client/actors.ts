import {compression,contactGround,danger,gild} from './contact.ts';
import { drawShooter } from './ranged.ts';
import { contact, gesture, shoulders, reaction } from './actionPolish.ts';
import { drawProfession, slowMark } from './attackArt.ts';
import { gait, runFrame } from './motion.ts';
import { alignStep, drawStride, stride, upperFrame } from './stride.ts';
import { drawRest, drawRunner, legFrame, runPart } from './runner.ts';
import { restAtlas, runAtlas } from './runAtlas.ts';
import { anchors, hurtAge, IDLE, HURT } from './mini/heroPose.ts';
import { careerOrbit } from './careerArt.ts';
import { ELITES } from '../configs/elites.ts';
import { drawEliteBadge } from './eliteArt.ts';
import { drawAwakening } from './awakening.ts';
import { EffectBudget } from './feedback.ts';
import { FEEDBACK } from '../configs/feedback.ts';
import { RULES } from '../configs/battle.ts';
import { drawWear } from './outfit.ts';
import { appearance, type Appearance } from '../shared/appearance.ts';
import { drawImpact } from './mini/impact.ts';
import { slash } from './slash.ts';
import { drawBossAura, drawBossWarning } from './boss.ts';
import { drawMagic, drawPets } from './magic.ts';
import { jobName } from '../shared/equipment.ts';
import { type Battle, type Point, distance } from '../shared/battle.ts';
import { enemySpec } from '../shared/waves.ts';
import { regionForm, regionPose, regionHint } from './regionForm.ts';
import { drawVariant } from './variants.ts';
import type { Enemy } from '../shared/waves.ts';
type Pen = CanvasRenderingContext2D;
const images = [
    'hero',
    'jelly_faces',
    'creatures',
    'hero_moves',
    'mage',
    'bosses',
    'ranged',
].map((n) => {
    const image = new Image();
    image.src = 'client/assets/' + n + '.webp';
    return image;
});
export const actorsReady = Promise.all(images.map((i) => i.decode()));
const [hero, jelly, creatures, moves, mage, bosses, shooters] = images;
const forms = new Image();
let atlasReady = false;
forms.onload = () => {
    atlasReady = forms.naturalWidth === 640 && forms.naturalHeight === 1120;
};
const indices = {
    jelly: -1,
    sprinter: 0,
    shell: 1,
    spark: 2,
    ram: 3,
    guard: 4,
    king: 5,
    elder: 0,
    queen: 1,
};

let shade: CanvasGradient;
function shadow(g: Pen) {
    if (!shade) {
        shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        shade.addColorStop(0, '#25321191');
        shade.addColorStop(0.55, '#25361765');
        shade.addColorStop(1, '#25361700');
    }
    return shade;
}
function sprite(
    g: Pen,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    face = 1,
    index = -1,
    up = 0,
    look?: Appearance,
    tilt = 0,
    upper = 0,
    running = false,
    phase = 0,
    lag = 0,
    turn = 0,
    twist = 0,
    drift = 0,
) {
    g.save();
    g.translate(x, y);
    g.save();
    g.translate(-w * 0.065, w * (img === jelly ? 0.25 : 0.244));
    g.scale(w * 0.43, w * 0.139);
    g.fillStyle = shadow(g);
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    g.translate(0, -up);
    g.scale(face * (1 - 0.15 * turn), 1);
    if (tilt) {
        g.translate(0, w * 0.3);
        g.rotate(tilt);
        g.translate(0, -w * 0.3);
    }
    const part = running && runAtlas.naturalWidth
        ? runPart(img === mage, index, upper, legFrame(phase)) : undefined;
    if (running && !part) alignStep(g, img === mage, index, !!upper, w);
    if (part) {
        g.save();
        g.translate(-w * 0.5, -w * 0.6);
        g.scale(w / 444, w / 444);
        drawRunner(g, img, runAtlas, part, phase, lag + drift, twist);
        g.restore();
    } else if (upper) {
        drawStride(g, img, stride(img === mage, index, upper), -w * 0.5, -w * 0.6, w);
    } else if (img === jelly) {
        const sx = [72, 780, 1500][index];
        g.drawImage(
            img,
            sx,
            70,
            644,
            580,
            -w * 0.48,
            -w * 0.49,
            w * 0.96,
            w * 0.86,
        );
    } else if (index === -1) g.drawImage(img, -w * 0.5, -w * 0.56, w, w);
    else {
        const columns =
            img === bosses
                ? 2
                : img === moves || img === mage || img === forms
                  ? 4
                  : 3;
        const sw = img.naturalWidth / columns,
            sh =
                img.naturalHeight /
                (img === bosses ? 1 : img === forms ? 7 : 2);
        g.drawImage(
            img,
            (index % columns) * sw,
            Math.floor(index / columns) * sh,
            sw,
            sh,
            -w * 0.5,
            -w * 0.6,
            w,
            w,
        );
    }
    if (look)
        drawWear(
            g,
            img === mage,
            index,
            look,
            -w * 0.5,
            -w * (index < 0 ? 0.56 : 0.6),
            w,
            upper,
            part && { step: part.step, anchors: shoulders(part.anchors, twist, drift) },
        );
    g.restore();
}
function text(g: Pen, v: string, x: number, y: number, c = 'white', size = 12) {
    g.font = 'bold ' + size + 'px system-ui';
    g.textAlign = 'center';
    g.fillStyle = c;
    g.lineWidth = 3;
    g.strokeStyle = '#18343088';
    g.lineJoin = 'round';
    g.strokeText(v, x, y);
    g.fillText(v, x, y);
}
function mark(g: Pen, e: Enemy, point: Point) {
    const w = e.warning!;
    g.save();
    g.strokeStyle = '#ee3229';
    g.lineWidth = 2;
    if (w.type !== 'slam' || e.affix) {
        g.setLineDash([5, 4]);
        g.beginPath();
        g.moveTo(e.x, e.y);
        g.lineTo(point.x, point.y);
        g.stroke();
        g.setLineDash([]);
    }
    g.beginPath();
    g.arc(point.x, point.y, w.radius, 0, 7);
    g.fillStyle = '#ff52372e';
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(point.x, point.y, w.radius * (1 - w.left / w.total), 0, 7);
    g.fillStyle = '#f427275c';
    g.fill();
    const progress = 1 - w.left / w.total;
    g.lineWidth = 3;
    g.strokeStyle = '#fff3ab';
    g.beginPath();
    g.arc(
        point.x,
        point.y,
        w.radius - 3,
        -Math.PI / 2,
        2 * Math.PI * progress - Math.PI / 2,
    );
    g.stroke();
    if (e.affix) {
        g.strokeStyle = '#991d3877';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(point.x, point.y, w.radius + 3, 0, Math.PI * 2);
        g.stroke();
    }
    if (w.type === 'dash') {
        const a = Math.atan2(point.y - e.y, point.x - e.x);
        g.translate(point.x, point.y);
        g.rotate(a);
        g.fillStyle = '#fff6d3';
        g.lineWidth = 2;
        g.strokeStyle = '#d93118';
        for (let i = 0; i < (e.followUp ? 2 : 1); i++) {
            const x = -w.radius - 2 - 10 * i;
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x - 7, -7);
            g.lineTo(x - 7, 7);
            g.closePath();
            g.fill();
            g.stroke();
        }
    }
    g.restore();
}
const budget = new EffectBudget();
const detail = { crowded: false, quiet: false, reduced: false };
export function spellLayer(
    g: Pen,
    b: Battle,
    time: number,
    reduced: boolean,
    staffOffset?: Point,
    models = false,
) {
    const p = b.player;
    let visible = 0;
    for (const e of b.enemies) {
        if (
            Math.abs(e.x - p.x) < 215 &&
            Math.abs(e.y - p.y) < 355 &&
            ++visible >= FEEDBACK.crowd
        )
            break;
    }
    const crowded = visible >= FEEDBACK.crowd;
    const quiet = reduced || crowded || b.effects.length > 36 || b.enemies.some((e) => !!e.warning);
    budget.begin(quiet);
    // 范围技铺在预警与角色下方，飘字和接触火花在上方。
    effects(g, b, true, quiet, staffOffset);
    if (b.awakened > 0) drawAwakening(g, b, time, quiet || models);
    contactGround(g,b);
    detail.crowded = crowded;
    detail.quiet = quiet;
    detail.reduced = reduced;
    return detail;
}
export function actors(
    g: Pen,
    b: Battle,
    input: Point,
    time: number,
    models: boolean,
    { crowded, quiet, reduced }: Readonly<typeof detail>,
) {
    const p = b.player;
    let target: Enemy | undefined;
    for (const e of b.enemies)
        if (e.warning) {
            if (danger(g,e))continue;
            if (e.boss) drawBossWarning(g, e);
            else {
                mark(g, e, e.warning);
                if (e.warning.extras)
                    for (const point of e.warning.extras) mark(g, e, point);
            }
        }
    // 首领最后绘制，避免被近卫和小怪挡住。保留逻辑数组顺序。
    const boss = b.enemies.find((e) => e.boss);
    for (let i = 0; i < b.enemies.length + (boss ? 1 : 0); i++) {
        const e = b.enemies[i] ?? boss!;
        if (e.boss && i < b.enemies.length) continue;
        if (e.ranged && shooters.naturalWidth) {
            drawShooter(g,e,shooters,time,quiet);
            continue;
        }
        if (e.slowMs && !quiet) slowMark(g, e.x, e.y);
        const form = regionForm(e);
        if (form && !models && !forms.src)
            forms.src = 'client/assets/region_forms.webp';
        const regional = form && atlasReady;
        const idx = indices[e.kind],
            spec = enemySpec(e);
        const size = e.boss
            ? 111
            : e.elite
              ? 75
              : e.kind === 'sprinter'
                ? 45
                : e.kind === 'jelly'
                  ? 58
                  : 57;
        const jump = Math.max(
            0,
            Math.sin(time * (e.kind === 'sprinter' ? 0.009 : 0.005) + e.id * 4),
        );
        if (!models) {
            g.save();
            if (e.flash > 110) g.globalAlpha = 0.92;
            if (!quiet && e.kind === 'jelly' && !form && e.flash > 0) {
                const t = 1 - Math.min(1, e.flash / 165);
                const spring = 0.2 * Math.sin(t * Math.PI * 2) * (1 - t);
                g.translate(e.x, e.y + 16);
                g.scale(1 + spring * 0.72, 1 - spring);
                g.translate(-e.x, -e.y - 16);
            }
            const motion = reaction(e, b.timer, e.x > p.x ? -1 : 1, quiet, p);
            const shift = reduced ? 0 : motion.offset;
            const press=compression(e);
            if(press){
                g.translate(e.x,e.y+size*.28);g.scale(1+press*.72,1-press);g.translate(-e.x,-e.y-size*.28);
            }
            sprite(
                g,
                regional
                    ? forms
                    : e.kind === 'elder' || e.kind === 'queen'
                      ? bosses
                      : idx < 0
                        ? jelly
                        : creatures,
                e.x + shift,
                e.y,
                size,
                regional || idx < 0 ? (e.x > p.x ? -1 : 1) : e.x > p.x ? 1 : -1,
                regional
                    ? (form - 1) * 4 + regionPose(e, time, reduced)
                    : idx < 0
                      ? e.flash > 0
                          ? 1
                          : distance(p, e) < 72
                            ? 2
                            : 0
                      : idx,
                press || reduced || e.warning
                    ? 0
                    : motion.lift,
            );
            if(e.warning){
                g.translate(e.x+shift,e.y);g.scale(e.x>p.x?1:-1,1);
                gild(g,e,size,reduced||crowded);
            }
            g.restore();
        }
        if (form) drawVariant(g, e, time, form, quiet);
        if (e.affix) drawEliteBadge(g, e, quiet);
        if (e.boss) drawBossAura(g, e, time, jump * jump * 5);
        else if ((!crowded && e.elite) || e.hp < e.max || e.warning) {
            const w = e.boss ? 80 : 37,
                y = e.y - size * 0.51 - 7;
            g.fillStyle = '#483446b0';
            g.fillRect(e.x - w / 2, y, w, 4);
            g.fillStyle = e.elite ? '#ffc352' : '#ff6269';
            g.fillRect(e.x - w / 2, y, (w * e.hp) / e.max, 4);
            if (!crowded && !boss && e.elite && y - p.y > -238)
                text(
                    g,
                    e.affix && ELITES.moves[e.affix]
                        ? ELITES.moves[e.affix].name + ' · ' + spec.name
                        : spec.name,
                    e.x,
                    y - 5,
                    '#fff1ac',
                );
        }
        if (e.kind !== 'jelly' || form || e.affix) {
            const d = distance(e, p);
            if (
                d < 215 &&
                (!target ||
                    (e.affix && e.warning) ||
                    (!(target.affix && target.warning) &&
                        d < distance(target, p)))
            )
                target = e;
        }
    }
    if (
        b.waves.phase !== 'boss' &&
        target &&
        distance(target, p) < 215 &&
        b.shield <= 0 &&
        b.awakened <= 0 &&
        !b.warning
    ) {
        const spec = enemySpec(target);
        const move = target.affix && ELITES.moves[target.affix];
        const hint = move
            ? move.name +
              ' · ' +
              move.hint +
              (target.warning
                  ? ' ' + (target.warning.left / 1000).toFixed(1) + 's'
                  : '')
            : regionHint(target);
        g.fillStyle = '#173739cc';
        g.beginPath();
        g.roundRect(p.x - 87, p.y - 279, 174, hint ? 38 : 21, 10);
        g.fill();
        if (hint) text(g, hint, p.x, p.y - 248, '#ffea9e', 11);
        text(
            g,
            spec.name +
                '   物防 ' +
                spec.physical +
                '   元素防 ' +
                spec.elemental,
            p.x,
            p.y - 264,
            '#fff',
            11,
        );
    }
    if (!models) {
        const arc = b.effects.find(
            (f) => (f.kind === 'arc' || f.kind === 'star') && f.time < 260,
        );
        const walk = gait(b);
        const pose = contact(b, walk, arc);
        const tilt = pose.angle;
        const upper = walk.weight > 0.01 ? gesture(b, arc, upperFrame(!!b.pending, arc?.time, arc?.stage)) : 0;
        const frame = walk.weight > 0.01 ? runFrame(walk.phase) : gesture(b, arc, b.pending
            ? 4
            : arc
              ? arc.time < 85
                  ? 6
                  : arc.time < 175
                    ? 5
                    : 7
              : -1);
        const face = b.facing;
        const w = frame < 0 ? 123 : 106;
        const outfit = appearance(b.inventory);
        const hurt = hurtAge(b);
        const recoil = hurt < 150 ? Math.sin(hurt * Math.PI / 150) : 0;
        pose.x -= (frame < 0 ? 5 : 2) * recoil * face;
        if (frame < 0 && b.hp > 0 && restAtlas.naturalWidth) {
            const state = recoil ? HURT : IDLE;
            g.save();
            g.translate(p.x + pose.x, p.y + 28);
            g.save();
            g.scale(40, 12);
            g.fillStyle = shadow(g);
            g.fillRect(-1, -1, 2, 2);
            g.restore();
            g.scale(face, 1);
            g.rotate(-0.075 * recoil);
            g.translate(-49, -91.63 - (1 - Math.cos(b.timer * 0.003)));
            g.scale(98 / 444, 98 / 444);
            if (state === IDLE) drawRest(g, restAtlas, b.isMage, b.timer, pose.drift);
            else {
                const w = restAtlas.naturalWidth / 3, h = restAtlas.naturalHeight / 2;
                g.drawImage(restAtlas, w, b.isMage ? h : 0, w, h, 0, 0, 444, 444);
            }
            drawWear(g, b.isMage, state, outfit, 0, 0, 444, 0,
                { step: -2, anchors: shoulders(anchors(b.isMage, state), 0, pose.drift) });
            g.restore();
        } else if (b.isMage) {
            sprite(
                g,
                mage,
                p.x + pose.x,
                p.y + pose.y,
                105,
                face,
                Math.max(0, frame),
                pose.lift,
                outfit,
                tilt - 0.075 * recoil,
                upper,
                walk.weight > 0.01,
                walk.phase, walk.lag, walk.turn, pose.twist, pose.drift,
            );
        } else {
            sprite(
                g,
                frame < 0 ? hero : moves,
                p.x + pose.x,
                p.y + pose.y,
                w,
                face,
                frame,
                pose.lift,
                outfit,
                tilt - 0.075 * recoil,
                upper,
                walk.weight > 0.01,
                walk.phase, walk.lag, walk.turn, pose.twist, pose.drift,
            );
        }
    }
    if (crowded && b.shield <= 0 && b.awakened <= 0) {
        g.save();
        g.translate(p.x, p.y - 59 + Math.sin(time * 0.005) * 2);
        g.beginPath();
        g.moveTo(-9, -7);
        g.lineTo(0, -4);
        g.lineTo(9, -7);
        g.lineTo(0, 4);
        g.closePath();
        g.lineJoin = 'round';
        g.lineWidth = 3;
        g.strokeStyle = '#135451';
        g.stroke();
        g.fillStyle = '#80fff2';
        g.fill();
        g.restore();
    }
    if (!models) {
        if (b.isMage) drawPets(g, b);
        careerOrbit(g, b, quiet);
    }
    if (b.shield > 0) {
        g.strokeStyle = '#abfff4';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(p.x, p.y, 48, 0, 7);
        g.stroke();
    }
    effects(g, b, false, quiet);
}

function effects(
    g: Pen,
    b: Battle,
    ground: boolean,
    quiet: boolean,
    staffOffset?: Battle['player'],
) {
    let notices = 0;
    for (const f of b.effects) {
        if (f.pieceId !== undefined || f.kind === 'charge') continue;
        const spell =
            f.kind === 'arc' ||
            f.kind === 'ice' ||
            f.kind === 'ring' ||
            f.kind === 'bolt' ||
            f.kind === 'moon' ||
            f.kind === 'pet' ||
            f.kind === 'star';
        if (ground !== spell || !budget.allow(f)) continue;
        g.save();
        g.translate(f.x, f.y);
        const u = f.time / (f.kind === 'loot' ? 950 : 480);
        g.globalAlpha = 1 - u;
        g.lineCap = 'round';
        if (!quiet) drawProfession(g, b, f);
        if (f.kind === 'arc') {
            g.globalAlpha = 1;
            if (f.time < 350) slash(g, b, f, quiet);
        } else if (
            f.kind === 'star' ||
            f.kind === 'pet' ||
            f.kind === 'moon' ||
            f.kind === 'ice'
        )
            drawMagic(g, f, u, b, staffOffset, quiet);
        else if (f.kind === 'burst' || f.kind === 'hit')
            drawImpact(g, f, quiet, b.power);
        else if (f.kind === 'ring') {
            const pulse = f.angle === 1;
            const rank = pulse ? 1 : b.ranks[0],
                s = Math.PI;
            g.rotate(f.angle);
            const radius = f.amount * Math.sqrt(u);
            const color = pulse
                ? b.isMage
                    ? '#b18aff'
                    : '#57eaff'
                : rank >= RULES.evolution
                  ? '#ff566f'
                  : '#ff8d0b';
            if (quiet) g.globalAlpha *= 0.62;
            g.shadowColor = color;
            g.shadowBlur = quiet ? 0 : 8;
            const gradient = g.createRadialGradient(
                0,
                0,
                radius * 0.58,
                0,
                0,
                radius + 1,
            );
            gradient.addColorStop(0, color + '00');
            gradient.addColorStop(0.8, color + 'b4');
            gradient.addColorStop(1, '#ffffff');
            g.fillStyle = gradient;
            g.beginPath();
            g.moveTo(0, 0);
            g.arc(0, 0, radius, -s, s);
            g.fill();
            for (let k = 0; k < Math.min(3, 1 + Math.floor(rank / 2)); k++) {
                g.strokeStyle = k ? color : '#ffffff';
                g.lineWidth = k ? 2 : 3;
                g.beginPath();
                g.arc(0, 0, radius * (1 - 0.12 * k), -s, s);
                g.stroke();
            }
            const linked = !pulse && b.evolved(0);
            for (let i = 0; i < (quiet ? 6 : 9 + Math.min(24, rank * 4)); i++) {
                const a = 2 * s * ((i * 0.618) % 1) - s;
                const r = radius * (0.84 + 0.32 * ((i * 1.73) % 1));
                g.save();
                g.translate(Math.cos(a) * r, Math.sin(a) * r);
                g.rotate(a);
                g.fillStyle =
                    linked && i % 3 === 0 ? '#78ffe6' : i % 2 ? color : '#fff';
                g.beginPath();
                g.ellipse(0, 0, 10, 2, 0, 0, 7);
                g.fill();
                g.restore();
            }
        } else if (f.path) {
            const rank = b.ranks[1];
            g.shadowColor = g.strokeStyle =
                rank >= RULES.evolution ? '#9554ff' : '#408aff';
            g.lineJoin = 'round';
            g.shadowBlur = quiet ? 0 : 5;
            g.globalAlpha *= quiet ? 0.65 : 0.85;
            for (let j = 0; j < (!quiet && rank >= 3 ? 2 : 1); j++) {
                g.beginPath();
                g.moveTo(0, 0);
                for (let i = 1; i < f.path.length; i++) {
                    const a = f.path[i - 1],
                        q = f.path[i];
                    for (let k = 1; k <= 6; k++) {
                        const zig =
                            k === 6
                                ? 0
                                : Math.sin(
                                      k * 8 +
                                          j * 5 +
                                          (quiet ? 0 : Math.floor(f.time / 70)),
                                  ) * 10;
                        g.lineTo(
                            a.x + ((q.x - a.x) * k) / 6 - f.x + zig,
                            a.y + ((q.y - a.y) * k) / 6 - f.y - zig,
                        );
                    }
                }
                g.lineWidth = quiet ? 4 : j ? 2 : 4 + Math.min(rank, 5) * 0.6;
                g.stroke();
                g.save();
                g.lineWidth = j ? 1 : 2;
                g.strokeStyle = '#edffff';
                g.stroke();
                g.restore();
            }
        } else if (f.kind === 'pickup') {
            text(g, '+' + f.amount + ' 经验', 0, -50 - 24 * u, '#aaffed', 13);
        } else if (f.kind === 'loot') {
            // 任务和非装备奖励固定在角色下方，避免被发光的石门或经验数字淹没。
            const label = jobName(f.label ?? '拾取', b.job);
            g.translate(
                b.player.x - f.x,
                b.player.y - f.y + 108 + notices++ * 31,
            );
            g.globalAlpha = Math.min(1, (1 - u) * 4);
            g.font = 'bold 14px system-ui';
            const width = Math.min(286, g.measureText(label).width + 28);
            g.fillStyle = '#18294aed';
            g.beginPath();
            g.roundRect(-width / 2, -15, width, 28, 14);
            g.fill();
            g.fillStyle = '#ffe893';
            g.textAlign = 'center';
            g.fillText(label, 0, 4, width - 16);
        } else {
            text(
                g,
                (f.kind === 'hurt' ? '−' : '') + f.amount,
                0,
                -44 - u * 30,
                f.kind === 'hurt' ? '#ff9292' : '#fff',
                17,
            );
        }
        g.restore();
    }
}
