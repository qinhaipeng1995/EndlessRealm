import { Battle } from '../shared/battle.ts';
import { SKILLS, type Career } from '../configs/skills.ts';
import { drawField } from './mini/field.ts';
import { drawStage } from './careerStage.ts';
import { CareerSound } from './careerSound.ts';
const sound = new CareerSound();
const audioButton = document.querySelector<HTMLButtonElement>('#sound')!;
const tools = document.querySelector<HTMLButtonElement>('#tools')!;
const panel = document.querySelector('aside')!;
const drill = document.querySelector<HTMLButtonElement>('#drill')!;
const input = { x: 0, y: 0 };
let scenario = 0;
const TARGETS = [
    [86, -24],
    [-82, -132],
    [-130, -45],
    [-62, 104],
    [112, 76],
    [12, -110],
];
const TONES = {
    血怒战士: '#bb5437',
    御剑使: '#087e77',
    元素术士: '#3468a2',
    星界召唤师: '#7651af',
};
const scenarios = [
    TARGETS,
    [[99, -8], [-99, -8]],
    Array.from({ length: 32 }, (_, i) => {
        const a = (i * Math.PI) / 8,
            r = i < 16 ? 98 : 150;
        return [Math.cos(a) * r, Math.sin(a) * r];
    }),
];

// 独立试炼不接登录、存档和资产接口。
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const images: Record<string, HTMLImageElement> = {};
const summary = document.querySelector('p')!;
const status = document.querySelector('output')!;
const awake = document.querySelector<HTMLButtonElement>('#awake')!;
const speed = document.querySelector<HTMLButtonElement>('#speed')!;
const mode = document.querySelector<HTMLButtonElement>('#mode')!;
const pause = document.querySelector<HTMLButtonElement>('#pause')!;
const step = document.querySelector<HTMLButtonElement>('#step')!;
const zoom = document.querySelector<HTMLButtonElement>('#zoom')!;
let spatial = true;
let paused = false;
let close = false;
let failed = false;
let dirty = true;
const sources: Record<string, string> = JSON.parse(
    document.querySelector('#images')!.textContent!,
);
let b: Battle;
let slow = false;
let last = 0;
let debt = 0;
let damage = 0;

function choose(job: Career) {
    sound.reset();
    input.x = 0;
    document.querySelector('main')!.style.setProperty('--tone', TONES[job]);
    document.querySelector('strong')!.textContent = job + '  Lv.30';
    paused = false;
    pause.textContent = '暂停';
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
    b.enemies = scenarios[scenario].map(([dx, dy], i) => {
        return {
            ...target,
            id: i + 1,
            hp: 999999,
            max: 999999,
            x: b.player.x + dx,
            y: b.player.y + dy,
        };
    });
    if (scenario === 2)
        b.enemies[0].warning = {
            ...b.player,
            type: 'slam',
            radius: 67,
            total: 1800,
            left: 1800,
        };
    damage = debt = 0;
    summary.textContent = SKILLS.branches[job][0];
    for (const button of document.querySelectorAll('nav button'))
        button.setAttribute('aria-pressed', String(button.textContent === job));
    awake.disabled = false;
    awake.textContent = SKILLS.branches[job][1];
}

function frame(time: number) {
    if (paused && !dirty && debt < 20) {
        last = time;
        requestAnimationFrame(frame);
        return;
    }
    dirty = false;
    if (!paused) debt += Math.min(80, time - last) * (slow ? 0.5 : 1);
    last = time;
    while (debt >= 20) {
        debt -= 20;
        input.x =
            scenario === 1
                ? b.timer % 1000 < 80 || b.timer % 1000 >= 580
                    ? 1
                    : -1
                : 0;
        b.advanceActor(20, input);
        for (const e of b.enemies) {
            const [dx, dy] = scenarios[scenario][e.id - 1];
            if (e.warning) e.warning.left = 1800 - (b.timer % 1800);
            const drift = Math.sin(b.timer / 960 + e.id) * 8;
            e.x = b.player.x + dx + drift;
            e.y = b.player.y + dy + drift * 0.55;
            e.flash = Math.max(0, e.flash - 20);
            e.slowMs = Math.max(0, (e.slowMs ?? 0) - 20);
            e.freezeMs = Math.max(0, (e.freezeMs ?? 0) - 20);
        }
        b.act();
        if (!paused && !document.hidden) sound.tick(b);
        for (const f of b.effects)
            if (f.kind === 'hit' && !f.time) damage += f.amount;
        if (b.timer >= 60000) choose(b.job as Career);
    }
    const scale = close ? 3.25 : 2;
    g.setTransform(scale, 0, 0, scale, 390 - 195 * scale, 693 - 345 * scale);
    if (spatial) {
        g.save();
        try {
            failed = !drawStage(g, b, images.meadow, input);
        } catch (error) {
            console.warn('试炼 3D 不可用，切换原画', error);
            failed = true;
        } finally {
            g.restore();
        }
        if (failed) spatial = false;
    }
    if (!spatial) drawField(g, b, images, b.timer);
    const name = failed ? '原画 · 重试3D' : spatial ? '实时 3D' : '原画';
    if (mode.textContent !== name || !mode.hasAttribute('aria-pressed')) {
        mode.textContent = name;
        mode.setAttribute('aria-pressed', String(spatial));
    }
    status.textContent =
        '累计伤害 ' +
        damage +
        '　·　' +
        (b.isMage
            ? (b.pets
                  ? '星兽 ' + b.pets
                  : '冻结 ' + b.enemies.filter((e) => e.freezeMs).length) +
              '　受控 ' +
              b.enemies.filter((e) => e.slowMs).length
            : '剑势 ' + b.swordChain + ' / 2　生命 ' + b.hp);
    if (b.awakened > 0)
        awake.textContent =
            SKILLS.branches[b.job as Career][1] +
            ' · ' +
            Math.ceil(b.awakened / 1000) +
            '秒';
    if (awake.disabled && b.awakened <= 0) {
        awake.textContent = SKILLS.branches[b.job as Career][1];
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
    drill.onclick = () => {
        scenario = (scenario + 1) % 3;
        drill.textContent = ['常规靶场', '反向走攻', '密集预警'][scenario];
        choose(b.job as Career);
    };
    tools.onclick = () => {
        panel.hidden = !panel.hidden;
        tools.setAttribute('aria-expanded', String(!panel.hidden));
    };
    canvas.onclick = () => {
        if (!panel.hidden) tools.click();
    };
    audioButton.onclick = async () => {
        audioButton.disabled = true;
        try {
            await sound.toggle();
            audioButton.setAttribute('aria-pressed', String(sound.enabled));
            audioButton.setAttribute(
                'aria-label',
                sound.enabled ? '关闭音效' : '开启音效',
            );
            document
                .querySelector('#waves')!
                .setAttribute(
                    'd',
                    sound.enabled
                        ? 'M16 8q4 4 0 8M19 5q7 7 0 14'
                        : 'M16 10l5 5m0-5-5 5',
                );
            audioButton.disabled = false;
        } catch {
            audioButton.textContent = '静音';
            audioButton.setAttribute('aria-label', '设备不支持音效');
        }
    };
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) sound.reset();
    });
    mode.onclick = () => {
        spatial = !spatial;
        dirty = true;
    };
    zoom.onclick = () => {
        close = !close;
        dirty = true;
        zoom.textContent = close ? '看全场' : '看近景';
    };
    pause.onclick = () => {
        paused = !paused;
        if (paused) sound.reset();
        pause.textContent = paused ? '继续' : '暂停';
    };
    step.onclick = () => {
        sound.reset();
        paused = true;
        pause.textContent = '继续';
        debt += 20;
    };
    awake.onclick = () => {
        paused = false;
        pause.textContent = '暂停';
        b.awaken();
        if (b.awakened > 0) sound.awaken(b.job as Career);
        awake.disabled = b.awakened > 0;
    };
    speed.onclick = () => {
        slow = !slow;
        speed.textContent = slow ? '恢复原速' : '半速观察';
    };
    requestAnimationFrame(frame);
});
