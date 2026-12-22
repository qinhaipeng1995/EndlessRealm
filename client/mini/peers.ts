import { hasCape } from '../cape.ts';
import { openingLift, peerCrest, peerOpening } from '../awakening.ts';
import type { Peer } from '../partyView.ts';
import { drawPeerWear } from './wear.ts';
import { alignStep, drawStride, stride, upperFrame } from '../stride.ts';
import { drawRunner, legFrame, runPart } from '../runner.ts';
import { applyPeerImpact, lean, runFrame } from '../motion.ts';
import { anchors, drawActor, actorFrame } from './heroPose.ts';
import { distance, type Battle } from '../../shared/battle.ts';
import { isMage } from '../../shared/equipment.ts';
import { TEAM } from '../../shared/party.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
const SEATS = ['#59ebce', '#c7a8ff', '#ffbd6c', '#b4ef69'];
const BASE = 'rgba(12,51,68,.83)';
const RED = '#ff8990';
const TAU = Math.PI * 2;
const tint = (p: Peer) => (p.hp <= 0 ? RED : SEATS[p.seat - 1]);
const seconds = (ms: number) => Math.ceil(ms / 1000) + '秒';
const portion = (n: number) => Math.min(1, Math.max(0, n));

function target(b: Battle, peers: Peer[]) {
    if (!b.hp) return;
    // 服务器按席位顺序为每名倒地者匹配一名救援者。
    let best: Peer | undefined;
    for (const p of peers) {
        if (p.downMs <= 0 || distance(p.player, b.player) > TEAM.radius)
            continue;
        if (!best || p.seat < best.seat) best = p;
    }
    return best;
}
export function canRescue(b: Battle, peers: Peer[]) {
    return !!target(b, peers);
}

function meter(
    g: Pen,
    x: number,
    y: number,
    w: number,
    n: number,
    color: string,
) {
    pill(g, x, y, w, 5, 2.5, '#103546');
    if (n > 0) pill(g, x, y, w * portion(n), 5, 2.5, color);
}
function attack(g: Pen, p: Peer) {
    const swing = p.swing;
    if (!swing || p.hp <= 0) return;
    const u = portion(swing.time / 250);
    g.save();
    g.globalAlpha *= 0.82 * (1 - u);
    g.lineCap = 'round';
    g.strokeStyle = tint(p);
    const end = swing.path?.[0];
    if (swing.kind === 'star' && end) {
        const x = end.x - p.player.x,
            y = end.y - p.player.y;
        const t = Math.min(1, u * 2.4);
        g.beginPath();
        g.moveTo(x * Math.max(0, t - 0.4), y * Math.max(0, t - 0.4));
        g.lineTo(x * t, y * t);
        g.lineWidth = 5;
        g.stroke();
        g.beginPath();
        g.arc(x * t, y * t, 6, 0, TAU);
        g.fillStyle = '#fff8b5';
        g.fill();
        if (t === 1) {
            g.beginPath();
            g.arc(x, y, 20 + u * 26, 0, TAU);
            g.lineWidth = 3;
            g.stroke();
        }
    } else if (swing.kind === 'arc') {
        g.rotate(swing.angle);
        g.beginPath();
        g.arc(0, 0, 56 + u * 38, -1.45 + 0.7 * u, Math.min(1.28, -0.8 + u * 6));
        g.lineWidth = 8;
        g.stroke();
        g.strokeStyle = '#fffef0';
        g.lineWidth = 3;
        g.stroke();
    }
    g.restore();
}
export function drawPeers(
    g: Pen,
    b: Battle,
    peers: Peer[],
    images: Record<string, HTMLImageElement>,
    quiet = false,
) {
    for (const p of peers) {
        const dx = p.player.x - b.player.x,
            dy = p.player.y - b.player.y;
        if (Math.abs(dx) > 260 || Math.abs(dy) > 600) continue;
        const color = tint(p),
            down = p.hp <= 0;
        const mage = isMage(p.job);
        const running = (p.walk ? p.walk.weight > 0.01 : p.moving) && !down;
        const phase = p.walk?.phase ?? b.timer;
        const start = peerOpening(p, quiet);
        const frame = running
            ? runFrame(phase)
            : start ||
              actorFrame(
                  down,
                  !!p.ready,
                  p.swing?.time,
                  running,
                  phase,
                  p.hurtMs,
              );
        g.save();
        g.translate(p.player.x, p.player.y);
        attack(g, p);
        g.save();
        g.translate(0, 18);
        g.scale(1, 0.29);
        g.beginPath();
        g.arc(0, 0, 26, 0, TAU);
        g.fillStyle = 'rgba(13,49,53,.35)';
        g.fill();
        g.strokeStyle = color;
        g.lineWidth = 4;
        g.stroke();
        g.restore();
        g.save();
        g.scale(p.facing < 0 ? -1 : 1, 1);
        if (start) g.translate(0, -openingLift(p) * (running ? 0.35 : 1));
        applyPeerImpact(g, p, running);
        if (running) g.rotate(lean(!!p.ready, p.swing?.time, p.swing?.stage));

        if (down || Math.hypot(dx, dy) < 36) g.globalAlpha *= 0.66;
        g.translate(-42, -56);
        g.scale(84 / 444, 84 / 444);
        const upper =
            running &&
            (start || upperFrame(!!p.ready, p.swing?.time, p.swing?.stage));
        const cape = hasCape(images.cloth_fit, p.look?.sets?.[2]);
        const clock = quiet || down ? undefined : b.timer;
        const body = mage ? images.mage : images.hero_moves;
        if (running && images.run_legs) {
            const part = runPart(mage, frame, upper || 0, legFrame(phase));
            drawRunner(
                g,
                body,
                images.run_legs,
                part,
                phase,
                p.walk?.lag ?? 0,
                0,
                cape,
            );
            drawPeerWear(
                g,
                p.look,
                part.anchors,
                mage,
                images.cloth_fit,
                clock,
                phase,
            );
        } else {
            const part = upper ? stride(mage, frame, upper) : undefined;
            if (running) alignStep(g, mage, frame, !!part, 444);
            if (part) drawStride(g, body, part);
            else drawActor(g, images, mage, frame, cape);
            drawPeerWear(
                g,
                p.look,
                part?.pose ?? anchors(mage, frame),
                mage,
                images.cloth_fit,
                clock,
                running ? phase : undefined,
            );
        }
        g.restore();
        g.restore();
    }
}

export function drawPeerLabels(
    g: Pen,
    b: Battle,
    peers: Peer[],
    quiet: boolean,
) {
    for (const p of peers) {
        const dx = p.player.x - b.player.x,
            dy = p.player.y - b.player.y;
        if (Math.abs(dx) > 230 || Math.abs(dy) > 450) continue;
        const down = p.hp <= 0,
            color = tint(p);
        const active = !down && !!p.awakened;
        // 起始站位里有一名队友在本人正下方，名牌改放脚下以避开本人。
        const below = Math.abs(dx) < 55 && dy > 36 && dy < 100;
        g.save();
        g.translate(p.player.x, p.player.y + (below ? 100 : -16));
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        pill(g, -27, -63, 54, 24, 12, BASE);
        if (active) peerCrest(g, p, 15, -51, quiet);
        label(
            g,
            down
                ? p.downMs
                    ? '救 ' + seconds(p.downMs)
                    : '待复活'
                : p.seat + '号',
            active ? -10 : 0,
            -54,
            12,
            color,
            48,
        );
        meter(
            g,
            active ? -21 : -18,
            -47,
            active ? 22 : 36,
            down ? p.rescueMs / TEAM.channel : p.hp / p.maxHealth,
            color,
        );
        g.restore();
    }
}

function arrow(g: Pen, x: number, y: number, angle: number, color: string) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(8, 0);
    g.lineTo(-6, -6);
    g.lineTo(-3, 0);
    g.lineTo(-6, 6);
    g.closePath();
    g.fill();
    g.restore();
}
export function drawTeam(
    g: Pen,
    b: Battle,
    peers: Peer[],
    seat: number,
    room: string,
    rescue: boolean,
) {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    pill(g, 9, 121, 124, 25, 13, BASE);
    label(g, '房 ' + room + ' · 我' + seat + '号', 71, 134, 12, '#fff8dc', 116);
    let y = 151;
    for (const p of peers) {
        const dx = p.player.x - b.player.x,
            dy = p.player.y - b.player.y;
        const far = Math.abs(dx) > 174 || Math.abs(dy) > 260;
        const color = tint(p);
        // 近处只需席位、职业与生命，留出左上方队友的头顶标记。
        const compact = !far && p.hp > 0;
        const width = compact ? (p.job.length >= 4 ? 98 : 82) : 118;
        pill(g, 9, y, width, 32, 12, BASE);
        label(g, p.seat + '号', 28, y + 13, 12, color);
        label(
            g,
            p.downMs
                ? '倒地 ' + seconds(p.downMs)
                : p.hp <= 0
                  ? '待复活'
                  : far
                    ? Math.round(Math.hypot(dx, dy) / 10) + ' 米'
                    : p.job,
            compact ? (width + 42) / 2 : 73,
            y + 13,
            12,
            '#fff',
            compact ? width - 38 : 60,
        );
        if (far) arrow(g, 114, y + 14, Math.atan2(dy, dx), color);
        meter(
            g,
            19,
            y + 22,
            width - 22,
            p.downMs ? p.rescueMs / TEAM.channel : p.hp / p.maxHealth,
            color,
        );
        y += 36;
    }
    if (b.downMs > 0) {
        pill(g, 134, 166, 184, 52, 16, BASE);
        label(
            g,
            (b.rescueMs ? '队友救援中' : '等待救援') +
                ' · ' +
                seconds(b.downMs),
            226,
            185,
            15,
            '#fff3ab',
        );
        meter(g, 149, 200, 154, b.rescueMs / TEAM.channel, '#79f5ce');
    }
    const p = target(b, peers);
    if (p) {
        pill(g, 259, 442, 112, 56, 19, rescue ? '#087f73' : BASE);
        label(
            g,
            (rescue ? '救援中 ' : '按住救援 ') + p.seat + '号',
            315,
            457,
            14,
        );
        label(
            g,
            '剩余 ' + ((TEAM.channel - p.rescueMs) / 1000).toFixed(1) + ' 秒',
            315,
            475,
            12,
            '#fff2a0',
        );
        meter(g, 272, 486, 86, p.rescueMs / TEAM.channel, '#74f6c0');
    }
    g.restore();
}
