import { drawField } from './mini/field.ts';
import { Battle } from '../shared/battle.ts';
import { createWaves, stepWaves, type Enemy } from '../shared/waves.ts';
import { release, fly } from '../shared/enemyProjectiles.ts';

import { eliteStrike } from './eliteStrike.ts';
import { view } from './actionPolish.ts';
import { feedbackAge } from './hurtCamera.ts';
import { MINI } from '../configs/mini.ts';

declare const FX_PATH: string;
const titles = ['果冻顶撞', '近卫挥斩', '石壳震地', '角角冲锋', '豆荚弹', '三枚月牙',
    '双星坠落', '长老裂地', '冰晶迸发', '熔芯喷火', '弧光横扫', '空心雷环'];
const kinds: Enemy['kind'][] = ['jelly','guard','shell','ram','jelly','jelly','spark','elder','spark','jelly','guard','shell'];
const duration = [260,260,900,850,1300,1607,1300,1450,1300,900,1150,1350];
const radii = [32,40,56,41,0,0,44,47,66,63,132,140];
const xs = [164,155,151,65,56,56,99,195,92,149,195,195];
const ys = [345,345,345,345,345,345,233,180,234,345,245,245];
const samples = [60,60,60,-63,-147,-86,60,60,60,60,65,75];
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const el = (s: string) => document.getElementById(s)!;
const range = document.querySelector('input')!;
const select = (id: string) => el(id) as HTMLSelectElement;
let current = 2, mode = 0, time = 60, rate = 1, last = 0, frame = 0;
const b = new Battle();
b.started = true;
b.world.seed = 2026;
b.facing = -1;
const images: Record<string, HTMLImageElement> = {};
let standard: HTMLImageElement, hd: HTMLImageElement;
function basic(kind: Enemy['kind'], id: number, x: number, y: number): Enemy {
    return { id, kind, x, y, boss: kind === 'elder', elite: false, age: 6000, hp: 62, max: 62,
        flash: 0, cooldown: 3000, depth: 0 };
}
const crowd = Array.from({length: 25}, (_, i) => {
    const a = i * Math.PI * 2 / 25, d = 127 + i % 3 * 37;
    return basic(kinds[i % 4], i + 10, 195 + d * Math.cos(a), 345 + 1.18 * d * Math.sin(a));
});

// 固定站位和锁定帧。前十招由战斗层结算一次，再按时间轴采样可见状态。
function scene(i: number, ms: number) {
    b.advanceActor(800, {x:0, y:0});
    b.timer = 8000 + ms;
    b.hp = b.maxHealth;
    b.staggerMs = b.guardMs = 0;
    b.shield = mode === 2 ? 3000 : 0;
    b.effects.length = 0;
    b.waves = createWaves();
    b.waves.wave = 1;
    b.waves.batch = 2;
    const u = Math.max(0, Math.min(1, (ms + duration[i] * .77) / Math.min(510, duration[i] * .77)));
    const travel = mode === 1 ? u : 0;
    b.player.x = 195 + travel * [28,30,75,0,0,0,79,82,81,68,109,0][i];
    b.player.y = 345 + travel * [0,0,0,73,53,28,0,0,0,0,0,68][i];
    const e = basic(kinds[i], 7, xs[i], ys[i]);
    b.enemies = [e];
    if (i === 6) { e.affix = 'twin'; e.elite = true; }
    if (i === 8 || i === 9) e.variant = i - 5;
    const src: Enemy[] = [];
    if (i === 4 || i === 5) {
        e.ranged = i === 4 ? 'bean' : 'bat';
        const flight = i === 4 ? 620 : 727;
        if (ms < -flight) e.cast = {angle: 0, left: -flight - ms};
        else {
            const shots = b.waves.shots = [] as NonNullable<typeof b.waves.shots>;
            release(shots, e, 0, i === 4 ? 8 : 6);
            const damage = [0];
            fly(shots, [b.player], ms + flight, damage, src);
            b.takeHit(damage[0], src[0]);
        }
    } else if (i < 10) {
        const left = Math.max(1, -ms);
        const total = duration[i];
        if (i < 2) e.swing = {angle: 0, target: 0, total, left};
        else {
            const at = i === 2 || i === 9 ? e : {x: 195, y: 345};
            const extras = i === 6 ? [{ x: 195 - 94 * 112 / Math.hypot(96,112), y: 345 + 94 * 96 / Math.hypot(96,112) }]
                : i === 7 ? [{x:195, y:269.8}, {x:195, y:420.2}] : undefined;
            e.warning = { x: at.x, y: at.y, left, total, radius: radii[i], extras,
                type: i === 2 ? 'slam' : i === 3 ? 'dash' : i === 7 ? 'fault' : 'shot' };
        }
        const arena = {wave: 1, waves: b.waves, enemies: b.enemies, player: b.player};
        if (i === 3 && ms > -200) {
            e.warning!.left = 200;
            const value = stepWaves(arena, Math.min(200, 200 + ms), src);
            b.takeHit(value, src[0]);
        } else if (ms >= 0) b.takeHit(stepWaves(arena, 1, src), src[0]);
        if (e.strike) {
            if (ms >= 240) delete e.strike;
            else e.strike.left = 240 - ms;
        }
    } else e.elite = true;
    if (mode === 3) {
        b.enemies.push(...crowd);
        crowd[0].warning = {type: 'slam', x: 276, y: 247, left: 360, total: 900, radius: 42};
    }
    for (const f of b.effects) f.time = Math.max(0, ms);
    return e;
}

function sample() {
    const i = current;
    const e = scene(i, time);
    view.reduced = mode === 4;
    if (select('quality').value === 'fallback') delete images.enemy_fx;
    else images.enemy_fx = select('quality').value === 'hd' ? hd : standard;
    const contact = feedbackAge(b, false);
    g.setTransform(2,0,0,2,0,0);
    g.clearRect(0,0,390,693);
    drawField(g, b, images, b.timer, undefined, false, false, 520, false, contact, i < 10 ? undefined : g => {
        const {x, y} = e;
        const shape = i === 10 ? {kind:'sweep' as const,x,y,start:Math.PI/4,end:3*Math.PI/4,outer:132}
            : {kind:'ring' as const,x,y,inner:70,outer:140};
        if (time >= 0) eliteStrike(g, images.enemy_fx, shape, time, mode >= 3);
        else {
            g.save();
            g.beginPath();
            if (shape.kind === 'ring') {
                g.arc(x,y,140,0,Math.PI*2);
                g.moveTo(x+70,y);
                g.arc(x,y,70,0,Math.PI*2,true);
            } else {
                g.moveTo(x,y);
                g.arc(x,y,132,shape.start,shape.end);
                g.closePath();
            }
            g.fillStyle = '#fa492344';
            g.fill();
            g.lineWidth=2.5;
            g.strokeStyle='#fb472b';
            g.stroke();
            g.restore();
        }
    });
    range.min = String(-duration[i]);
    range.value = String(time);
    el('clock').textContent = (time > 0 ? '+' : '') + time + ' ms';
    el('status').textContent = i >= 10 ? '仅演出 · 无伤害判定' : time < 0 ?
        (e.cast || e.warning || e.swing ? '蓄力中' : '飞行中') :
        mode === 2 ? '保护中 · 未扣血' : b.hp < b.maxHealth ? '命中 · −' + (b.maxHealth - b.hp) + ' 生命' : '躲开 · 未扣血';
    el('move').textContent = titles[i];
    canvas.dataset.contact = String(contact < 130);
    canvas.dataset.hp = String(b.hp);
    document.querySelectorAll('#moves button').forEach((btn, j) => btn.setAttribute('aria-pressed', String(j === current)));
    document.querySelectorAll('#modes button').forEach((btn, j) => btn.setAttribute('aria-pressed', String(j === mode)));
}
function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    el('play').textContent = '播放';
}
function loop(now: number) {
    // 首个动画帧的时间戳可能早于点击事件，进度不能回退到蓄力起点之前。
    const dt = last < 0 ? 0 : Math.max(0, now - last);
    time = Math.min(360, Math.max(-duration[current], time + Math.round(dt * rate)));
    last = now;
    sample();
    if (time >= 360) stop();
    else frame = requestAnimationFrame(loop);
}
function play() {
    last = -1;
    el('play').textContent = '暂停';
    frame = requestAnimationFrame(loop);
}
function seek(ms: number) { stop(); time = ms; sample(); }
function populate(id: string, names: string[], choose: (i: number) => void) {
    names.forEach((name, i) => {
        const btn = document.createElement('button');
        btn.textContent = name;
        btn.onclick = () => choose(i);
        el(id).append(btn);
    });
}
async function load(path: string) {
    const img = new Image();
    img.src = path;
    await img.decode();
    return img;
}
async function init() {
    const platform = new URLSearchParams(location.search).get('platform') === 'tt' ? 'tt' : 'wx';
    const base = '../mini/' + platform + '/';
    await Promise.all(MINI.assets.map(async n => images[n] = await load(base + 'assets/' + n + '.webp')));
    standard = images.enemy_fx;
    hd = await load(base + 'packs/monsters/assets/' + FX_PATH).catch(() => standard);
    if (hd === standard) select('quality').value = 'base';
    populate('moves', titles, i => { current = i; seek(samples[i]); });
    populate('modes', ['命中','躲开','保护','混战','简化'], i => { mode = i; seek(time); });
    populate('steps', ['蓄力','出手','落点','收势'], i => seek([-150, -22, 60, 230][i]));
    range.oninput = () => seek(Number(range.value));
    el('replay').onclick = () => { seek(-duration[current]); play(); };
    el('play').onclick = () => { if (frame) stop(); else { if (time >= 360) time = -duration[current]; play(); } };
    el('speed').onclick = () => {
        rate = rate === 1 ? .25 : 1;
        el('speed').textContent = rate + '×';
    };
    select('quality').onchange = sample;
    sample();
    document.body.dataset.ready = platform;
}
init().catch(err => { el('status').textContent = '素材加载失败'; throw err; });
