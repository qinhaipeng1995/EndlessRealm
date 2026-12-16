import type { Peer } from '../partyView.ts';
import { cloth } from '../cloth.ts';
import { alignStep, drawStride, stride, upperFrame } from '../stride.ts';
import { drawRunner, legFrame, runPart } from '../runner.ts';
import { lean, runFrame } from '../motion.ts';
import { anchors, drawActor, actorFrame } from './heroPose.ts';
import { distance, type Battle } from '../../shared/battle.ts';
import { isMage } from '../../shared/equipment.ts';
import { TEAM } from '../../shared/party.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
const SEATS = ['#59ebce', '#c7a8ff', '#ffbd6c', '#b4ef69'];
const SETS = ['#59edff', '#c18bff', '#65eea6'];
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
// 仅读取公开外观，兼容未携带品质的快照。
function trim(g: Pen, p: Peer, pose: number[], mage: boolean) {
    if (!p.look) return;
    const { sets, glow } = p.look;
    for(let slot=4;slot>=0;slot--) cloth(g,slot,sets[slot],p.look.qualities?.[slot]??0,pose,mage);
    g.save();

    if (sets[0] >= 0) {
        g.lineCap = 'round';
        g.lineWidth = 13 + Math.min(10, glow);
        g.beginPath();
        g.moveTo(pose[0], pose[1]);
        g.lineTo(pose[2], pose[3]);
        g.strokeStyle = glow >= 10 ? '#ffe066' : SETS[sets[0]];
        g.stroke();
        g.lineWidth = 5;
        g.strokeStyle = 'white';
        g.stroke();
    }
    for (let i = 2; i < 8; i++) {
        if (sets[i] < 0) continue;
        const j = i * 2 + (i > 4 ? 4 : 2);
        g.fillStyle = SETS[sets[i]];
        g.strokeStyle = '#fff0a6';
        g.lineWidth = 4;
        for (let k = j; k <= j + (i === 4 ? 2 : 0); k += 2) {
            g.beginPath();
            g.arc(pose[k], pose[k + 1], i < 4 ? 16 : 10, 0, TAU);
            g.fill();
            g.stroke();
        }
    }
    g.restore();
}

export function drawPeers(
    g: Pen,
    b: Battle,
    peers: Peer[],
    images: Record<string, HTMLImageElement>,
) {
    for (const p of peers) {
        const dx = p.player.x - b.player.x,
            dy = p.player.y - b.player.y;
        if (Math.abs(dx) > 260 || Math.abs(dy) > 600) continue;
        const color = tint(p),
            down = p.hp <= 0;
        const mage = isMage(p.job);
        const running = p.moving && !down;
        const frame = running ? runFrame(b.timer) : actorFrame(
            down,
            !!p.ready,
            p.swing?.time,
            p.moving,
            b.timer,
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
        if (running) g.rotate(lean(!!p.ready, p.swing?.time, p.swing?.stage));

        if (down || Math.hypot(dx, dy) < 36) g.globalAlpha *= 0.66;
        g.translate(-42, -56);
        g.scale(84 / 444, 84 / 444);
        const upper = running && upperFrame(!!p.ready, p.swing?.time, p.swing?.stage);
        const body = mage ? images.mage : images.hero_moves;
        if (running && images.run_legs) {
            const part = runPart(mage, frame, upper || 0, legFrame(b.timer));
            drawRunner(g, body, images.run_legs, part, b.timer);
            trim(g, p, part.anchors, mage);
        } else {
            const part = upper ? stride(mage, frame, upper) : undefined;
            if (running) alignStep(g, mage, frame, !!part, 444);
            if (part) drawStride(g, body, part);
            else drawActor(g, images, mage, frame);
            trim(g, p, part?.pose ?? anchors(mage, frame), mage);
        }
        g.restore();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        pill(g, -27, -63, 54, 24, 12, BASE);
        label(
            g,
            down
                ? p.downMs
                    ? '救 ' + seconds(p.downMs)
                    : '待复活'
                : p.seat + '号',
            0,
            -54,
            12,
            color,
            48,
        );
        meter(
            g,
            -18,
            -47,
            36,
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
        pill(g, 9, y, 118, 32, 12, BASE);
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
            73,
            y + 13,
            12,
            '#fff',
            60,
        );
        if (far) arrow(g, 114, y + 14, Math.atan2(dy, dx), color);
        meter(
            g,
            19,
            y + 22,
            96,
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
