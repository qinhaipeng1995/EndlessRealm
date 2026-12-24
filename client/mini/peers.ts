import { drawRage } from '../rage.ts';
import {style} from '../skillQuality.ts';
import { hasCape } from '../cape.ts';
import { drawVanguard, vanguardReady } from '../vanguard.ts';
import { drawJade } from '../jade.ts';
import { drawCaster, casterTip, casterReady } from '../casters.ts';
import { openingLift, peerCrest, peerOpening } from '../awakening.ts';
import type { Peer } from '../partyView.ts';
import { drawPeerWear } from './wear.ts';
import { alignStep, drawStride, stride, upperFrame } from '../stride.ts';
import { drawRunner, legFrame, runPart } from '../runner.ts';
import { beginPlates, plateShift, applyPeerImpact, lean, runFrame } from '../motion.ts';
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
function attack(g: Pen, p: Peer,quiet:boolean,caster:boolean) {
    const swing = p.swing;
    if (!swing || p.hp <= 0) return;
    const u = portion(swing.time / 250);
    g.save();
    g.globalAlpha *= style.peer(quiet) * (1 - u);
    g.lineCap = 'round';
    g.strokeStyle = tint(p);
    const end = swing.path?.[0];
    if (swing.kind === 'star' && end) {
        const x = end.x - p.player.x,
            y = end.y - p.player.y;
        const t = Math.min(1, u * 2.4);
        g.beginPath();
        const tip=caster?casterTip(p.job,swing,p.facing,p.player.x,84,404*84/444-56):undefined;
        const ox=tip?.x??0,oy=tip?.y??0,h=ox*x<0?42:0;
        const start=Math.max(0,t-.53);
        const px=ox+(x-ox)*t,py=oy+(y-oy)*t-4*h*t*(1-t);
        g.moveTo(ox+(x-ox)*start,oy+(y-oy)*start-4*h*start*(1-start));
        const mid=(start+t)/2;
        if(h)g.quadraticCurveTo(ox+(x-ox)*mid,oy+(y-oy)*mid-2*h*(t+start-2*t*start),px,py);
        else g.lineTo(px,py);
        g.lineWidth = 5;
        g.stroke();
        g.beginPath();
        g.arc(px,py, 6, 0, TAU);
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
// 先画整队星弹，再画所有人。后一个席位的弹道不再穿过前一位的脸。
export function peerShots(g:Pen,b:Battle,peers:Peer[],images:Record<string,HTMLImageElement>,quiet:boolean) {
    for(const p of peers) {
        if(p.swing?.kind!=='star' || p.hp<=0 || Math.abs(p.player.x-b.player.x)>260 || Math.abs(p.player.y-b.player.y)>600)continue;
        g.save();
        g.translate(p.player.x,p.player.y);
        attack(g,p,quiet,casterReady(images.mage,p.job));
        g.restore();
    }
}
export function drawPeers(
    g: Pen,
    b: Battle,
    peers: Peer[],
    images: Record<string, HTMLImageElement>,
    quiet = false,
    shotsDrawn = false,
) {
    if(!shotsDrawn)peerShots(g,b,peers,images,quiet);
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
        if(p.swing?.kind==='arc')attack(g,p,quiet,false);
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
        const blade = images.vanguard ?? images.blade_lite;
        const casting=casterReady(images.mage,p.job) && p.swing && p.swing.time<105;
        g.scale(casting ? p.swing!.castFacing ?? p.facing : p.facing < 0 ? -1 : 1, 1);
        if (start) g.translate(0, -openingLift(p) * (running ? 0.35 : 1));
        if (!casting) applyPeerImpact(g, p, running);
        if (!casting && running && !vanguardReady(blade,p.job)) g.rotate(lean(!!p.ready, p.swing?.time, p.swing?.stage));

        if (down || Math.hypot(dx, dy) < 36) g.globalAlpha *= 0.66;
        g.translate(-42, -56);
        g.scale(84 / 444, 84 / 444);
        if(down||!drawRage(g,images.rage,p.job,p.look,running?phase:-1,p.swing,!!p.ready)){
            const upper =
                running &&
                (start || upperFrame(!!p.ready, p.swing?.time, p.swing?.stage));
            const cape = hasCape(images.cloth_fit, p.look?.sets?.[2]);
            const clock = quiet || down ? undefined : b.timer;
            const body = mage ? images.mage : images.hero_moves;
            const jade = !down && (drawVanguard(g, blade, p.job, (p.look?.sets[0] ?? -1) >= 0,
                running ? phase : -1, p.swing, !!p.ready, !!p.heavyReady, false, p.facing, quiet) ?? drawJade(g, images.jade, p.job, (p.look?.sets[0] ?? -1) >= 0,
                running ? phase : -1, p.swing, !!p.ready, p.hurtMs, b.timer));
            const spell=!down && mage && drawCaster(g,body,p.job,(p.look?.sets[0]??-1)>=0,
                running?phase:-1,p.swing,!!p.ready,p.hurtMs,p.facing,p.player.x);
            if(spell)drawPeerWear(g,p.look,spell,true,images.cloth_fit,clock,running?phase:undefined,p.job,
                peers.length===3 && b.enemies.length>24);
            else if (jade) {
                drawPeerWear(g, p.look, jade, false, images.cloth_fit, clock, running ? phase : undefined, p.job);
            } else if (running && images.run_legs) {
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
                    phase, p.job);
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
                    running ? phase : undefined, p.job);
            }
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
    bladeParty = false,
    lowMage = false,
) {
    // 近身四人战场的左侧已有实时队伍栏，重复血条会挡住横斩、流血标记和重击数字。
    const closeFight = bladeParty && quiet && peers.length === 3 && b.enemies.length >= 36 &&
        (b.job === '剑士' || b.job === '血怒战士');
    beginPlates();
    const dense=quiet && peers.length===3 && b.isMage && b.enemies.length>24;
    const placed:number[]=[];
    for (const p of peers) {
        const dx = p.player.x - b.player.x,
            dy = p.player.y - b.player.y;
        if (Math.abs(dx) > 230 || Math.abs(dy) > 450) continue;
        const down = p.hp <= 0,
            color = tint(p);
        const active = !down && !!p.awakened;
        if ((closeFight || lowMage) && !down && !active && p.hp > p.maxHealth / 4 &&
            Math.abs(dx) < 115 && Math.abs(dy) < 144) continue;
        // 起始站位里有一名队友在本人正下方，名牌改放脚下以避开本人。
        const shift = plateShift(dx, dy, -67, false, b, peers);
        let x=dx, y=dy-67+shift;
        if(dense && !down){
            // 头顶和脚下都拥挤时试相邻位置，避开波次横幅、队伍栏及转职入口。
            const blocked=(u:number,v:number)=>{
                if(Math.abs(u)>166 || (v>-202 && v< -144) || (u< -56 && v< -75) ||
                    (u< -30 && v< -180) ||
                    (u>49 && b.job==='法师' && v> -104 && v< -22))return true;
                if(Math.abs(u)<59 && v>-68 && v<33)return true;
                for(const other of peers)if(Math.abs(u+b.player.x-other.player.x)<53 &&
                    Math.abs(v+b.player.y-other.player.y+14)<42)return true;
                for(let j=0;j<placed.length;j+=2)if(Math.abs(placed[j]-u)<55 && Math.abs(placed[j+1]-v)<26)return true;
                return false;
            };
            if(blocked(x,y)){
                search: for(let row=0;row<6;row++){
                    const v=dy+(row%2?49:-67)+(row%2?1:-1)*Math.floor(row/2)*27;
                    for(let col=0;col<5;col++){
                        const u=Math.min(166,Math.max(-166,dx+(col%2?-1:1)*Math.ceil(col/2)*28));
                        if(!blocked(u,v)){x=u;y=v;break search}
                    }
                }
            }
        }
        if(dense)placed.push(x,y);
        g.save();
        g.translate(b.player.x+x, b.player.y+y+51);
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
