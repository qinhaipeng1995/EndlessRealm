import { TERRAIN_DANGER as C } from '../configs/hazards.ts';
import type { Battle } from '../shared/battle.ts';
import { visibleHazard } from '../shared/hazards.ts';
const crops = [
    [33, 16, 353, 366],
    [440, 53, 380, 307],
    [908, 0, 284, 391],
    [0, 451, 410, 300],
    [419, 399, 414, 373],
    [839, 436, 421, 340],
    [1, 824, 417, 383],
    [493, 826, 272, 380],
    [840, 866, 419, 311],
];
const tau = 2 * Math.PI;
export function hazardArt(g: CanvasRenderingContext2D, b: Battle, atlas?: HTMLImageElement) {
    if (b.groundReady === false || b.world.ground?.version !== C.version) return;
    const sprite = (index: number, x: number, y: number, w: number, h: number) => {
        if (!atlas?.width) return;
        const [u, v, s, t] = crops[index],
            a = atlas.width / 1262,
            c = atlas.height / 1246;
        g.drawImage(atlas, u * a, v * c, s * a, t * c, x - w / 2, y - h / 2, w, h);
    };
    const circle = (x: number, y: number, r: number, fill: string, line = '', w = 2, end = tau) => {
        g.beginPath();
        g.arc(x, y, r, -tau / 4, end - tau / 4);
        if (fill) {
            g.fillStyle = fill;
            g.fill();
        }
        if (line) {
            g.lineWidth = w;
            g.strokeStyle = line;
            g.stroke();
        }
    };
    for (const t of b.waves.ground ?? []) {
        if (
            !visibleHazard(t) ||
            Math.abs(t.x - b.player.x) > 280 ||
            Math.abs(t.y - b.player.y) > 440
        )
            continue;
        const { radius: r, warn, active } = C.rules[t.kind];
        const on = t.phase === 'active',
            lit = t.phase === 'warn',
            p = on ? 1 - t.left / active : lit ? 1 - t.left / warn : 0;
        const clock = b.timer / 1000,
            wobble = Math.sin(clock * 7);
        const cool = t.kind === 'ice',
            flow = t.kind === 'mud' || t.kind === 'lava';
        const tint = cool ? '#a5faff' : t.kind === 'mud' ? '#cfff75' : '#ffe184';
        g.save();
        g.translate(t.x, t.y);
        if (t.appear || t.fade) {
            const f = t.fade ? t.fade / 480 : 1 - (t.appear ?? 0) / 800;
            g.globalAlpha = Math.max(0, Math.min(1, f));
            const scale = 0.82 + 0.18 * f;
            g.scale(scale, scale);
            if (!t.fade) circle(0, 0, r + (1 - f) * 18, '', '#fff8b2', 3);
        }
        circle(
            0,
            0,
            r,
            flow ? (t.kind === 'mud' ? '#485e31' : '#f95619') : cool ? '#437ba9aa' : '#5d32246b',
            lit || on ? '#aa3020' : tint,
            3,
        );
        if (flow) {
            sprite(t.kind === 'mud' ? 4 : 3, 0, 0, 116, 102);
            for (let i = 0; i < 7; i++) {
                const f = (clock * 0.8 + i * 0.37) % 1;
                circle(
                    Math.cos(4 * i) * 29,
                    Math.sin(i * 4) * 29 - 10 * f,
                    1 + (1 - f) * 3,
                    tint,
                    '#fff5bc',
                    1,
                );
            }
            circle(0, 0, r, '', tint, 2);
        } else if (t.kind === 'rock') {
            if (on) {
                for (let i = 0; i < 9; i++) {
                    const d = (0.4 + 0.75 * p) * r;
                    sprite(
                        0,
                        Math.cos(i * 2.4) * d,
                        Math.sin(i * 2.4) * d - 15 * Math.sin(p * Math.PI),
                        19 - 11 * p,
                        21 - 9 * p,
                    );
                }
                circle(0, 0, 25 + p * 25, '#d3a97844', '#fff0ad', 4 - 3 * p);
            } else {
                circle(0, 0, r * 0.7, '#45291da8');
                for (let i = 0; i < 5; i++)
                    sprite(0, Math.sin(i * 4) * 25, Math.cos(i * 4) * 25, 14, 14);
                if (lit) {
                    const y = -141 + 135 * Math.pow(p, 4);
                    for (let i = 0; i < 6; i++)
                        sprite(
                            0,
                            Math.sin(i * 7) * 32,
                            -100 + ((clock * 200 + i * 25) % 95),
                            9,
                            10,
                        );
                    if (t.zone === 3) circle(0, y, 39, '#54cef7', '#e4ffff', 3);
                    if (t.zone === 4) circle(0, y, 39, '#eb5612', '#ffcc60', 3);
                    sprite(0, 0, y, 78, 80);
                    if (t.zone === 3 || t.zone === 4) {
                        circle(0, y, 35, t.zone === 3 ? '#57caffb5' : '#ff59166e');
                        for (let i = 0; i < 7; i++)
                            circle(
                                Math.sin(i * 3) * 32,
                                y - 46 + ((i * 11 + 90 * clock) % 64),
                                3,
                                t.zone === 3 ? '#edffff' : '#ffce49',
                            );
                    }
                }
            }
        } else if (t.kind === 'ice') {
            sprite(5, 0, 0, 108, 102);
            if (on) circle(0, 0, r * 0.78, '#14508dbe', '#e1ffff', 4);
            if (lit || on)
                for (let i = 0; i < 7; i++) {
                    g.save();
                    g.rotate(i * 0.9);
                    g.strokeStyle = '#ecffff';
                    g.lineWidth = 3;
                    g.beginPath();
                    g.moveTo(0, 0);
                    g.lineTo(11, -4);
                    g.lineTo(21, 5);
                    g.lineTo(24 + 18 * p, 0);
                    g.stroke();
                    circle(30, 9 - 7 * wobble, 4, '#d4fffd9e');
                    g.restore();
                }
        } else if (t.kind === 'spike') {
            sprite(6, 0, 0, 93, 87);
            for (const y of [-15, 3, 20])
                for (const x of [-18, 0, 18]) {
                    circle(x, y, 5, lit ? '#ffe164' : '#673625', lit ? '#fc5935' : '#eddabc', 1.4);
                    if (on) {
                        const h = 34 * Math.min(1, (1 - p) * 6, 0.5 + 7 * p);
                        if (atlas?.width) sprite(7, x, y - h / 2, 21, h);
                        else {
                            g.fillStyle = '#fff';
                            g.beginPath();
                            g.moveTo(x - 7, y);
                            g.lineTo(x, y - h);
                            g.lineTo(x + 7, y);
                            g.fill();
                        }
                    }
                }
        } else {
            sprite(1, 0, 0, 102, 90);
            circle(0, 0, 17 + 3 * wobble, lit || on ? '#ff6d19d9' : '#922f1b9e', '#ffca66', 2);
            if (on) {
                for (let i = -1; i <= 1; i++) {
                    const h =
                        (119 - 36 * Math.abs(i) + wobble * 7) *
                        Math.min(1, (1 - p) * 6, 0.5 + 8 * p);
                    if (atlas?.width) sprite(2, i * 18, -h / 2 + 14, 59, h);
                    else circle(i * 12, -h * 0.3, 23, '#ff6f00ee', '#ffef8a', 5);
                }
            }
        }
        if (lit || on) {
            circle(0, 0, r + 1, '', cool ? '#3f83ca' : '#ce3419', 5);
            circle(0, 0, r + 1, '', '#fff5ba', 3);
            if (lit) {
                circle(0, 0, r + 12 * (1 - p) + 3, '', tint, 3);
                circle(0, 0, r + 6, '', cool ? '#71ecff' : '#ff8b22', 5, Math.max(0.001, tau * p));
            }
        }
        g.restore();
    }
}
export function dangerMessage(g: CanvasRenderingContext2D, b: Battle) {
    if (b.groundReady === false || b.world.ground?.version !== C.version) return '';
    const nearby = (b.waves.ground ?? []).filter(
        (t) =>
            !t.fade &&
            visibleHazard(t) &&
            Math.hypot(b.player.x - t.x, b.player.y + 28 - t.y) < 153,
    );
    const priority = (h: (typeof nearby)[number]) => {
        const d = Math.hypot(b.player.x - h.x, b.player.y + 28 - h.y);
        const close = d <= C.rules[h.kind].radius;
        return (close ? 0 : 1000) + (h.phase === 'warn' ? 0 : h.phase === 'active' ? 200 : 400) + d;
    };
    const t = nearby.sort((l, r) => priority(l) - priority(r))[0];
    if (b.exitAngle !== undefined && t?.phase === 'warn') {
        g.save();
        g.translate(195, 373);
        g.rotate(b.exitAngle);
        g.translate(57 + 3 * Math.sin(b.timer / 80), 0);
        g.lineJoin = 'round';
        g.lineCap = 'round';
        for (const [color, w] of [
            ['#085846', 11],
            ['#acfdd0', 6],
            ['#fff', 2],
        ] as const) {
            g.lineWidth = w;
            g.strokeStyle = color;
            g.beginPath();
            g.moveTo(-12, 0);
            g.lineTo(13, 0);
            g.moveTo(4, -10);
            g.lineTo(14, 0);
            g.lineTo(4, 10);
            g.stroke();
        }
        g.restore();
    }
    if (b.chillMs > 0) return '冰冷 · 移速降低 20%';
    if (!t) return '';
    const name = t.kind === 'rock' && t.zone === 3 ? '冰岩落石' : C.rules[t.kind].name;
    if (t.appear) return name + ' · 正在形成';
    if (t.phase === 'warn')
        return (
            name +
            '  ' +
            (Math.ceil(t.left / 100) / 10).toFixed(1) +
            ' 秒  ·  ' +
            (b.exitAngle !== undefined ? '沿箭头离开' : '绕开亮圈')
        );
    if (t.phase === 'active')
        return (
            name +
            (t.kind === 'ice' ? ' · 冰面塌陷' : t.kind === 'rock' ? ' · 已落地' : ' · 暂勿靠近')
        );
    if (t.kind === 'lava') return b.lavaMs ? '岩浆 · 立即离开' : '岩浆 · 沿岸绕行';
    if (t.kind === 'mud') return b.inMud ? '沼泽 · 移速降低 20%' : '沼泽 · 贴边绕行';
    return name + ' · 注意脚下';
}
