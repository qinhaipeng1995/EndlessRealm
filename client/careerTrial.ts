import { Battle } from '../shared/battle.ts';
import { SKILLS, type Career } from '../configs/skills.ts';
import { drawField } from './mini/field.ts';

// 独立试炼不接登录、存档和资产接口。
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const images: Record<string, HTMLImageElement> = {};
const summary = document.querySelector('p')!;
const status = document.querySelector('output')!;
const awake = document.querySelector<HTMLButtonElement>('#awake')!;
const speed = document.querySelector<HTMLButtonElement>('#speed')!;
const sources: Record<string, string> = JSON.parse(
    document.querySelector('#images')!.textContent!,
);
let b: Battle;
let slow = false;
let last = 0;
let debt = 0;
let damage = 0;

function choose(job: Career) {
    b = new Battle(
        job === '血怒战士' || job === '御剑使' ? '剑士' : '法师',
        2026,
    );
    b.level = 30;
    b.promote(job);
    b.started = true;
    b.energy = 100;
    b.hp = b.maxHealth - 25;
    b.ranks = [job === '血怒战士' ? 2 : 0, job === '元素术士' ? 2 : 0, 5];
    b.frost = job === '元素术士' ? 2 : 0;
    const target = b.enemies[0];
    b.enemies = Array.from({ length: 7 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 7;
        return {
            ...target,
            id: i + 1,
            hp: 999999,
            max: 999999,
            x: b.player.x + 98 * Math.cos(a),
            y: b.player.y + 98 * Math.sin(a),
        };
    });
    damage = debt = 0;
    summary.textContent = SKILLS.branches[job][0];
    for (const button of document.querySelectorAll('nav button'))
        button.setAttribute('aria-pressed', String(button.textContent === job));
    awake.disabled = false;
    awake.textContent = SKILLS.branches[job][1];
}

function frame(time: number) {
    debt += Math.min(80, time - last) * (slow ? 0.5 : 1);
    last = time;
    while (debt >= 20) {
        debt -= 20;
        b.advanceActor(20, { x: 0, y: 0 });
        for (const e of b.enemies) {
            const a = ((e.id - 1) * 2 * Math.PI) / 7;
            const r =
                e.id === 1 ? 65 : 100 + 26 * Math.sin(b.timer / 800 + e.id);
            e.x = b.player.x + r * Math.cos(a);
            e.y = b.player.y + r * Math.sin(a);
            e.flash = Math.max(0, e.flash - 20);
            e.slowMs = Math.max(0, (e.slowMs ?? 0) - 20);
            e.freezeMs = Math.max(0, (e.freezeMs ?? 0) - 20);
        }
        b.act();
        for (const f of b.effects)
            if (f.kind === 'hit' && !f.time) damage += f.amount;
        if (b.timer >= 60000) choose(b.job as Career);
    }
    g.setTransform(2, 0, 0, 2, 0, -300);
    drawField(g, b, images, b.timer);
    status.textContent =
        '累计伤害 ' +
        damage +
        '　·　' +
        (b.isMage
            ? '星兽 ' +
              b.pets +
              '　受控 ' +
              b.enemies.filter((e) => e.slowMs).length
            : '剑势 ' + b.swordChain + ' / 2　生命 ' + b.hp);
    if (awake.disabled && b.awakened <= 0) {
        b.energy = 100;
        awake.disabled = false;
    }
    requestAnimationFrame(frame);
}

Promise.all(
    Object.entries(sources).map(async ([key, src]) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        images[key] = image;
    }),
).then(() => {
    for (const job of Object.keys(SKILLS.branches) as Career[]) {
        const button = document.createElement('button');
        button.textContent = job;
        button.onclick = () => choose(job);
        document.querySelector('nav')!.append(button);
    }
    choose('血怒战士');
    awake.onclick = () => {
        b.awaken();
        awake.disabled = b.awakened > 0;
    };
    speed.onclick = () => {
        slow = !slow;
        speed.textContent = slow ? '恢复原速' : '半速观察';
    };
    requestAnimationFrame(frame);
});
