// EB02 · 审稿用固定站位和分镜时间，t=0 表示结算。没有战斗、碰撞或存档逻辑。
const moves = [
    [
        '果冻顶撞',
        '蜜橙果冻',
        260,
        0,
        0,
        164,
        345,
        28,
        0,
        '收身后向前一弹，橘色软糖飞沫从迎敌面蹦出。挥空时只留怪物自己的动作。',
    ],
    [
        '近卫挥斩',
        '琥珀近卫',
        260,
        0,
        0,
        153,
        345,
        30,
        0,
        '让剑尖带出一条两头收尖的琥珀色弧光。贴身接触只闪一颗短星，不盖住剑士的脸。',
    ],
    [
        '石壳震地',
        '石壳团子',
        900,
        0,
        56,
        151,
        345,
        75,
        0,
        '金色甲缝收紧后，石板从壳下裂开。碎石向外翻落，尘浪贴地消散，蓝脸始终露在上面。',
    ],
    [
        '角角冲锋',
        '角角冲锋手',
        850,
        200,
        41,
        65,
        345,
        0,
        73,
        '两道角光随冲锋向前收拢，在实际停下的位置扬起短促尘浪。沿途风痕不表示伤害。',
    ],
    [
        '豆荚弹',
        '豆荚团子',
        680,
        620,
        0,
        56,
        345,
        0,
        53,
        '豆荚口鼓起一颗青豆，发射后拖出嫩绿色叶脉。打到人时弹出一点豆屑，飞空继续向前。',
    ],
    [
        '三枚月牙',
        '月光蝙蝠',
        880,
        727,
        0,
        56,
        345,
        0,
        28,
        '三枚紫月牙沿原来的方向散开，白色刃脊始终指向飞行前方。两道弹道之间保留清晰空隙。',
    ],
    [
        '双星坠落',
        '双星精英',
        1300,
        0,
        44,
        99,
        233,
        79,
        0,
        '两颗玫红星核一起落下，在主圈和副圈各碎一次。两个落点同时可见，星屑之间不连线。',
    ],
    [
        '长老裂地',
        '石壳长老',
        1450,
        0,
        47,
        195,
        180,
        82,
        0,
        '三处落点同步隆起，各自崩出岩片和金色裂缝。碎石留在地面，避免挡住角色与其他预警。',
    ],
    [
        '冰晶迸发',
        '冰晶水灵',
        1300,
        0,
        66,
        92,
        234,
        81,
        0,
        '冰蓝晶体从落点向外刺出，碎冰朝斜上方散开。保留冷蓝色切面和白色亮边。',
    ],
    [
        '熔芯喷火',
        '熔芯果冻',
        900,
        0,
        63,
        149,
        345,
        68,
        0,
        '焰心从果冻脚下向上翻起，橘红火舌卷回中心，余烬很快熄灭，避免误认成持续火场。',
    ],
    [
        '弧光横扫',
        '近卫演示',
        1150,
        0,
        132,
        195,
        245,
        109,
        0,
        '锁定方向的红扇收起后，金色刃光从一端掠到另一端。整扇同时结算，光弧扫过不再扣血。',
    ],
    [
        '空心雷环',
        '石壳演示',
        1350,
        0,
        140,
        195,
        245,
        0,
        68,
        '短电弧沿环带分段点亮，中心始终留空。放电后的余光迅速断开，内外安全区保持清楚。',
    ],
].map(([title, actor, wind, travel, r, x, y, dx, dy, desc], id) => ({
    id,
    title,
    actor,
    wind,
    travel,
    r,
    x,
    y,
    dx,
    dy,
    desc,
    duration: wind + ([4, 5].includes(id) ? travel : 0),
}));
const images = {};
const TAU = 2 * Math.PI;
const clip = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clip(v)) ** 3;
const $ = (selector) => document.querySelector(selector);
function path(g, points, color, width, dash = []) {
    g.save();
    g.lineWidth = width;
    g.strokeStyle = color;
    g.setLineDash(dash);
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.stroke();
    g.restore();
}
function oval(g, x, y, rx, ry, color) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = color;
    g.fill();
}
function arc(g, x, y, r, start, end, color, width) {
    g.beginPath();
    g.arc(x, y, r, start, end);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
}
function sprite(g, img, cols, rows, idx, x, y, w, h = w, angle = 0, opacity = 1) {
    if (opacity <= 0 || !w || !h) return;
    const a = images[img],
        sw = a.width / cols,
        sh = a.height / rows;
    g.save();
    g.translate(x, y);
    if (angle) g.rotate(angle);
    if (w < 0) g.scale(-1, 1);
    g.globalAlpha *= clip(opacity);
    g.drawImage(
        a,
        (idx % cols) * sw,
        Math.floor(idx / cols) * sh,
        sw,
        sh,
        -Math.abs(w) / 2,
        -h / 2,
        Math.abs(w),
        h,
    );
    g.restore();
}
function fx(g, n, x, y, w, h = w, angle = 0, alpha = 1) {
    sprite(g, 'attack', 3, 3, n, x, y, w, h, angle, alpha);
}
function glint(g, x, y, r, color) {
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, '#fff6cb00');
    oval(g, x, y, r, r, glow);
}
function print(g, str, x, y, size = 13, color = '#fff') {
    g.font = '700 ' + size + 'px "Microsoft YaHei",system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3;
    g.strokeStyle = '#1d312fc9';
    g.strokeText(str, x, y);
    g.fillStyle = color;
    g.fillText(str, x, y);
}
function targetPoints(m) {
    switch (m.id) {
        case 2:
        case 9:
        case 10:
        case 11:
            return [[m.x, m.y]];
        case 6:
            return [
                [195, 345],
                [195 - (94 * 112) / Math.hypot(96, 112), 345 + (94 * 96) / Math.hypot(96, 112)],
            ];
        case 7:
            return [
                [195, 345],
                [195, 269.8],
                [195, 420.2],
            ];
        default:
            return [[195, 345]];
    }
}
function warning(g, x, y, r, p, shape = 'disk') {
    const ring = shape === 'ring',
        cone = shape === 'cone',
        swipe = shape === 'touch';
    const start = cone ? Math.PI / 4 : swipe ? -Math.PI / 3 : -Math.PI / 2;
    const span = cone ? Math.PI / 2 : swipe ? (2 * Math.PI) / 3 : TAU;
    g.beginPath();
    if (cone || swipe) g.moveTo(x, y);
    g.arc(x, y, r, start, start + span);
    if (cone || swipe) g.closePath();
    if (ring) {
        g.moveTo(x + 70, y);
        g.arc(x, y, 70, 0, TAU);
    }
    g.fillStyle = swipe ? '#ffb31968' : '#ff482c50';
    g.fill('evenodd');
    g.lineWidth = 2.6;
    g.strokeStyle = swipe ? '#bc661a' : '#b72b22';
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = '#ffcb79';
    g.stroke();
    if (!swipe && !ring && !cone) {
        oval(g, x, y, r * p, r * p, '#ff431f35');
        arc(g, x, y, r * p, 0, TAU, '#ffe4ae', 1.4);
    }
    arc(
        g,
        x,
        y,
        r - 1.7,
        start,
        start + span * (swipe ? 1 : p),
        p > 0.82 ? '#fffdf1' : '#ffdf73',
        swipe ? 3.2 : 2.6,
    );
}
function actor(g, id, x, y, squash = 0, lean = 0, hit = false) {
    const [img, cols, rows, n, w, up] = [
        ['jelly_faces', 3, 1, 2, 60, 0],
        ['creatures', 3, 2, 4, -75, 6],
        ['creatures', 3, 2, 1, -57, 5],
        ['creatures', 3, 2, 3, -57, 6],
        ['ranged', 2, 1, 0, 51, 15],
        ['ranged', 2, 1, 1, 62, 25],
        ['creatures', 3, 2, 0, -75, 6],
        ['bosses', 2, 1, 0, 111, 10],
        ['region_forms', 4, 7, hit ? 8 : 10, -57, 6],
        ['region_forms', 4, 7, hit ? 12 : 14, -62, 6],
        ['creatures', 3, 2, 4, -75, 6],
        ['creatures', 3, 2, 1, -75, 6],
    ][id];
    oval(g, x, y + Math.abs(w) * 0.26, Math.abs(w) * 0.38, Math.abs(w) * 0.112, '#32441a44');
    sprite(
        g,
        img,
        cols,
        rows,
        n,
        x,
        y - up + Math.abs(w) * 0.3 * squash,
        w * (1 + 0.72 * squash),
        Math.abs(w) * (1 - squash),
        lean,
    );
}
function projectile(g, m, t, fresh, light, miss) {
    const bat = m.id === 5;
    const velocity = bat ? 172 : 202;
    const cast = t < -m.travel;
    const p = clip(1 + (t + m.travel) / m.wind);
    for (const a of bat ? [-0.38, 0, 0.38] : [0]) {
        if (cast) {
            const length = 70 + 65 * p;
            path(
                g,
                [
                    [56, 335],
                    [56 + length * Math.cos(a), 335 + length * Math.sin(a)],
                ],
                bat ? '#962dbe' : '#aa640a',
                2,
                [7, 5],
            );
        } else if (t < 0 || a !== 0 || miss) {
            const d = ((m.travel + t) * velocity) / 1000,
                x = 56 + Math.cos(a) * d,
                y = 335 + Math.sin(a) * d;
            if (!fresh) {
                sprite(g, 'reference', 12, 13, 144 + (bat ? 0 : 1), x, y, 112, 112, a);
                continue;
            }
            g.save();
            g.translate(x, y);
            g.rotate(a);
            if (bat) {
                fx(g, 5, -6, 0, light ? 30 : 39, light ? 26 : 32);
            } else {
                if (!light) {
                    path(
                        g,
                        [
                            [-32, 3],
                            [-17, 1],
                            [-6, 0],
                        ],
                        '#92c733ac',
                        5,
                    );
                    path(
                        g,
                        [
                            [-22, -4],
                            [-11, -2],
                            [0, 0],
                        ],
                        '#ffffbf',
                        1.6,
                    );
                }
                oval(g, 0, 0, 9, 6.8, '#755b12');
                oval(g, 0, -0.4, 7.4, 5.4, '#a7e02c');
                oval(g, 1, -2.2, 4, 1.9, '#feffc1');
            }
            g.restore();
        }
    }
    if (cast) {
        arc(g, 56, 335, 23, -Math.PI / 2, TAU * p - Math.PI / 2, bat ? '#a437c5' : '#bb7215', 2);
        if (fresh) {
            glint(g, 74, 334, 9 + 12 * p, bat ? '#f6c7ff' : '#fff9c1');
            if (bat) fx(g, 5, 76, 334, 12 + p * 15, 19 + p * 5, 0, p);
            else oval(g, 75, 334, 4 + p * 4, 3 + p * 3, '#9cc82e');
        }
    }
}
function debris(g, x, y, p, n, kind, scale) {
    const stone = kind === 2,
        jelly = kind === 3;
    for (let j = 0; j < n; j++) {
        const angle = ((j + 0.19) * TAU) / n;
        const d = (0.35 + 0.68 * ease(p)) * scale * (0.78 + (j % 3) * 0.11);
        const a = x + Math.cos(angle) * d,
            b =
                y +
                Math.sin(angle) * 0.58 * d -
                ((jelly ? 9 : 17) + (j % 3) * (jelly ? 4 : 10)) * 4 * p * (1 - p);
        const r = (stone ? 4.8 : jelly ? 3.8 : 2.7) * (1 - 0.6 * p);
        if (stone) {
            g.save();
            g.translate(a, b);
            g.rotate(angle + p * 3);
            g.fillStyle = '#8d4829';
            g.beginPath();
            g.moveTo(-r, -r * 0.45);
            g.lineTo(-r * 0.3, -r);
            g.lineTo(r, -r * 0.3);
            g.lineTo(r * 0.68, r * 0.55);
            g.lineTo(-r * 0.47, r * 0.78);
            g.fill();
            g.fillStyle = '#eeb079';
            g.beginPath();
            g.moveTo(-r, -r * 0.45);
            g.lineTo(-r * 0.3, -r);
            g.lineTo(r, -r * 0.3);
            g.lineTo(0, r * 0.1);
            g.fill();
            g.restore();
        } else if (jelly) {
            oval(g, a, b, r, r * 1.13, '#e7710b');
            oval(g, a, b - 1, r * 0.88, r * 0.82, '#ffbd26');
            oval(g, a - 1, b - 2, r * 0.42, r * 0.36, '#fffcc5');
        } else {
            path(
                g,
                [
                    [a, b],
                    [a + r * Math.cos(angle) * 2.2, b + r * Math.sin(angle) * 2.2],
                ],
                kind === 7 ? '#dafeff' : '#fffbbe',
                r,
            );
        }
    }
}
function stone(g, x, y, p, r, light) {
    const extent = ease(p * 2.4) * r;
    g.save();
    g.translate(x, y + 11);
    for (let j = 0; j < (light ? 4 : 7); j++) {
        const a = ((0.3 + j) * TAU) / (light ? 4 : 7);
        const d = extent * (j % 2 ? 0.89 : 1);
        g.save();
        g.scale(1, 0.69);
        g.rotate(a);
        const cracks = [
            [0, 0],
            [d * 0.38, -4],
            [d * 0.52, 1],
            [d * 0.71, -3],
            [d, 1],
        ];
        path(g, cracks, '#7e4824', 3);
        path(g, cracks, '#ffda70', 1.2);
        g.restore();
    }
    if (!light) {
        for (let i = 0; i < 3; i++) {
            g.save();
            g.scale(1, 0.51);
            arc(g, 0, 0, extent * 1.03, i * 2.1 + 0.28, i * 2.1 + 1.8, '#fff1c291', 6 * (1 - p) + 0.5);
            g.restore();
        }
    }
    fx(g, 2, 0, 0, extent * 2.08, extent * 1.55);
    g.restore();
}
function lightning(g, x, y, p, light) {
    const halo = g.createRadialGradient(x, y, 70, x, y, 140);
    halo.addColorStop(0, '#966af000');
    halo.addColorStop(0.48, '#7533dd6e');
    halo.addColorStop(1, '#926af000');
    oval(g, x, y, 140, 140, halo);
    for (const r of light ? [103] : [90, 121]) {
        for (let j = 0; j < 6; j++) {
            const pts = [];
            for (let k = 0; k < 14; k++) {
                const a = (TAU * j) / 6 + k * 0.068 + p * 0.13 + r * 0.014;
                const d =
                    r + Math.sin(k * 11.7 + j * 27 + Math.floor(p * 6)) * 6 + Math.cos(k * 3.3 + j) * 3;
                pts.push([x + d * Math.cos(a), y + d * Math.sin(a)]);
            }
            if (!light) path(g, pts, '#a868ff70', 8);
            path(g, pts, '#7733be', light ? 3 : 4.5);
            path(g, pts, '#fff5ff', light ? 1.5 : 2.2);
            if (!light) {
                const [sx, sy] = pts[4];
                glint(g, sx, sy, 12, '#ffe9ff');
                path(
                    g,
                    [
                        [sx - 4, sy],
                        [sx + 4, sy],
                    ],
                    '#fff',
                    1.5,
                );
                path(
                    g,
                    [
                        [sx, sy - 6],
                        [sx, sy + 6],
                    ],
                    '#fff',
                    1.5,
                );
            }
        }
    }
}
function crowd(g) {
    for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        const radius = 123 + (i % 5) * 16;
        const x = 195 + Math.cos(a) * radius,
            y = 341 + Math.sin(a) * radius * 1.24;
        if (i % 3 === 0) actor(g, 0, x, y);
        else sprite(g, 'creatures', 3, 2, i % 2 ? 0 : 1, x, y, 46);
    }
}
function paint(g, m, t, mode, fresh, crop) {
    const id = m.id;
    const miss = mode === 1,
        shield = mode === 2,
        busy = mode === 3,
        light = busy || mode === 4;
    const hit = t >= 0 && !miss && !shield,
        shot = id === 4 || id === 5;
    const wind = clip(1 + t / m.duration),
        p = clip(t / 240);
    const pulse = clip(1 - p * p * 1.15),
        power = 0.37 + 0.63 * ease(p * 4);
    const travel = clip(1 + t / 200);
    const running = miss
        ? clip(((t + m.duration - Math.min(200, m.duration * 0.25)) * 158) / (1000 * (m.dx || m.dy)))
        : 0;
    const px = 195 + m.dx * running,
        py = 345 + m.dy * running;
    const stop = miss ? 195 : 166;
    const x = id === 3 ? m.x + travel * (stop - m.x) : m.x,
        y = m.y;
    const points = targetPoints(m);
    const row = [0, 0, 1, 2, 0, 0, 3, 1, 4, 5][id];
    const touch = id < 2;
    const radius = id === 0 ? 32 : 43;
    const pre = t < 0,
        strike = t >= 0 && t < 240;
    const impactX = touch && miss ? m.x + radius : 195;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    if (crop && [6, 7, 8, 11].includes(id)) g.drawImage(images.meadow, -160, -260, 700, 1205);
    else g.drawImage(images.meadow, -17, -19, 424, 730);
    if (busy) {
        crowd(g);
        warning(g, 301, 245, 42, 0.63);
    }
    if (pre && !shot) {
        if (touch) warning(g, x, y, radius, wind, 'touch');
        else {
            if (id === 3 && x < 154)
                path(
                    g,
                    [
                        [x + 10, 345],
                        [154, 345],
                    ],
                    '#c22e1d',
                    2.5,
                    [5, 5],
                );
            for (const [u, v] of points)
                warning(g, u, v, m.r, wind, id === 10 ? 'cone' : id === 11 ? 'ring' : 'disk');
        }
    }
    if (fresh && pre) {
        const charge = clip(1 + t / 320);
        if (id === 3 && t > -200) {
            fx(g, 4, x - 32, y - 3, 94, 55, 0, 0.8);
            if (!light)
                path(
                    g,
                    [
                        [m.x - 6, y + 12],
                        [x - 8, y + 12],
                    ],
                    '#fff4b8',
                    2.5,
                );
        }
        if (id === 6 && t > -240) {
            for (const [u, v] of points) {
                const fall = 1 + t / 240;
                const dy = t * 0.36;
                if (!light)
                    path(
                        g,
                        [
                            [u + 10, v + dy - 25],
                            [u, v + dy],
                        ],
                        '#ffda8c',
                        3,
                    );
                fx(g, 6, u, v + dy, 26 + 21 * fall, 37 + 18 * fall, 0, fall);
            }
        }
        if ([0, 1, 2, 7, 8, 9, 10, 11].includes(id))
            glint(g, x, y + 9, 35 * charge + 0.1, id === 8 || id === 11 ? '#b1f8ff' : '#ffdf6c');
    }
    if (strike && fresh) {
        g.save();
        g.globalAlpha = pulse;
        if (id === 2 || id === 7) {
            for (const [u, v] of points) {
                stone(g, u, v, p, m.r, light);
                if (!light) debris(g, u, v + 5, p, id === 7 ? 5 : 9, 2, m.r * 1.1);
            }
        } else if (id === 3) {
            fx(g, 4, x - 39, y - 5, 100, 57, 0, (1 - p) ** 2);
            if (!light) debris(g, x, y + 15, p, 6, 2, 43);
            g.save();
            g.translate(x, y + 14);
            g.scale(1, 0.46);
            for (const a of [-1.3, 1.65]) arc(g, 0, 0, 16 + 29 * ease(p), a, a + 2.7, '#fff1cb', 4);
            g.restore();
        } else if (id === 6) {
            for (const [u, v] of points) {
                glint(g, u, v, 46 * power, '#fff1cf');
                fx(g, 6, u, v, 97 * power, 97 * power, p * 0.3);
                if (!light) debris(g, u, v, p, 6, 6, 43);
            }
        } else if (id === 8 || id === 9) {
            const ice = id === 8,
                u = ice ? 195 : x;
            glint(g, u, 353, 57 * power, ice ? '#e2fdff' : '#ffd253');
            if (ice) {
                for (const side of [-1, 1])
                    fx(g, 7, u + side * 33, 344, 68 * power, 85 * power, side * 0.49);
                fx(g, 7, u, 332, 88 * power, 116 * power);
            } else {
                fx(g, 8, u - 14, 329, 82 * power, (113 - 17 * p) * power, -0.28);
                fx(g, 8, u + 29, 353, 74 * power, 73 * power, 0.48);
            }
            if (!light) debris(g, u, 348, p, 9, ice ? 7 : 8, 62);
        } else if (id === 10) {
            const a = Math.PI / 4 + 0.5 * Math.PI * ease(p * 1.7);
            arc(g, x, y, 124, Math.PI / 4, a, '#dc5815', 9);
            arc(g, x, y, 124, Math.PI / 4, a, '#fff680', 4);
            fx(g, 0, x + 102 * Math.cos(a), y + 102 * Math.sin(a), 87, 98, a);
        } else if (id === 11) {
            lightning(g, x, y, p, light);
        }
        g.restore();
    }
    const lean = fresh && pre && !light ? clip(1 + t / 190) : 0;
    const punch = fresh && strike && !light ? Math.sin(Math.PI * clip(p * 1.15)) : 0;
    const squash = pre ? (touch ? 0.1 : id === 2 || id === 3 ? 0.09 : 0) : 0;
    actor(
        g,
        id,
        x + (touch ? 4 * punch - 3 * lean : 0),
        y,
        squash + lean * 0.045 - punch * 0.03,
        touch || id === 3 ? punch * 0.17 - lean * 0.08 : 0,
        !pre,
    );
    if (pre && (id === 2 || id === 3)) {
        if (id === 2) {
            path(
                g,
                [
                    [x - 17, y - 7],
                    [x - 8, y - 18],
                    [x + 3, y - 14],
                    [x + 7, y - 7],
                    [x, y - 4],
                    [x - 8, y - 9],
                    [x - 17, y - 7],
                ],
                '#ffac12',
                3,
            );
            path(
                g,
                [
                    [x - 17, y - 7],
                    [x - 8, y - 18],
                    [x + 3, y - 14],
                    [x + 7, y - 7],
                    [x, y - 4],
                    [x - 8, y - 9],
                    [x - 17, y - 7],
                ],
                '#fff7ae',
                1.3,
            );
        } else for (const sx of [-12, 12]) arc(g, x + sx, y - 11, 8, 3.6, 6.2, '#ffc23a', 2);
    }
    if (pre && touch) {
        for (let i = -1; i <= 1; i++) {
            const ends = [
                [x - 22, y - 16 - i * 5],
                [x - 32, y - 16 - i * 8],
            ];
            path(g, ends, '#b06420', 4);
            path(g, ends, t > -100 ? 'white' : '#ffe578', 2);
        }
    }
    if (fresh && pre && !shot) {
        const q = clip(1 + t / 230);
        if (id === 1 || id === 10) fx(g, 0, x + 23, y - 16, 28, 49, -0.22, q * 0.86);
        if (id === 8) fx(g, 7, x + 17, y - 17, 32, 36, 0.2, q);
        if (id === 9) fx(g, 8, x - 17, y - 18, 30, 38, -0.2, q);
        if (id === 0) glint(g, x + 14, y + 6, 12 * q + 0.1, '#ffef9e');
        if (id === 11) {
            for (let i = 0; i < 6; i++) {
                const a = (i * TAU) / 6;
                path(
                    g,
                    [
                        [x + 100 * Math.cos(a), y + 100 * Math.sin(a)],
                        [x + 110 * Math.cos(a + 0.08), y + 110 * Math.sin(a + 0.08)],
                    ],
                    '#fff9c7',
                    2.6,
                );
            }
        }
    }
    if ([1, 6, 7, 10, 11].includes(id)) {
        g.fillStyle = '#543426';
        g.fillRect(x - 20, y - (id === 7 ? 60 : 46), 40, 5);
        g.fillStyle = '#ffc148';
        g.fillRect(x - 19, y - (id === 7 ? 59 : 45), 38, 3);
    }
    const moving = running > 0 && running < 1;
    const kick = hit && t < 150 && mode !== 4 ? Math.sin((Math.PI * t) / 150) : 0;
    oval(g, px, py + 27, 26, 8, '#2434214d');
    sprite(
        g,
        moving ? 'hero_moves' : 'hero_states',
        moving ? 4 : 3,
        2,
        moving ? Math.floor((t + m.duration) / 86) % 4 : hit && t < 150 ? 1 : 0,
        px + kick * 3,
        py - 14,
        id <= 5 || id === 9 ? -98 : 98,
        98,
        0.06 * kick,
    );
    if (shot) projectile(g, m, t, fresh, light, miss);
    if (strike && !fresh && id < 10 && !shot) {
        const frame = Math.floor(t / 20);
        const targets = touch ? [[impactX, 345]] : id === 3 ? [[x, y]] : points;
        for (const [u, v] of targets)
            sprite(g, 'reference', 12, 13, (row + (light ? 6 : 0)) * 12 + frame, u, v, 112);
    }
    if (fresh && strike) {
        g.save();
        g.globalAlpha = pulse;
        if (id === 0) {
            fx(g, 3, x + 9, 362, 52 * power, 32 * power, 0.13, 0.94);
            if (!light) debris(g, x + 8, 360, p, 5, 3, 31);
        }
        if (id === 1) fx(g, 0, x + 26, 353, 47 * power, 73 * power, -0.53 + p * 1.1, 1 - p * 0.8);
        if (id === 2 || id === 7) {
            for (const [u, v] of points) {
                for (const side of [-1, 1]) {
                    const offset = side * m.r * (0.48 + 0.37 * ease(p));
                    path(
                        g,
                        [
                            [u + offset * 0.68, v + 21],
                            [u + offset * 0.92, v + 18],
                            [u + offset, v + 11],
                        ],
                        '#fff1bb',
                        3,
                    );
                }
            }
        }
        if (id === 3) fx(g, 0, x + 15, 345, 41 * power, 63 * power, 0, 0.9);
        if (id === 6) fx(g, 6, 178, 359, 43 * power, 43 * power, p * 0.64);
        if (id === 8 || id === 9) {
            const at = id === 8 ? 195 : 149;
            for (const side of [-1, 1])
                fx(
                    g,
                    id === 8 ? 7 : 8,
                    at + side * 31,
                    366,
                    45 * power,
                    41 * power,
                    side * 0.6,
                    1 - p * 0.5,
                );
        }
        if ((id === 4 || id === 5) && !miss && !light) {
            for (let j = 0; j < 5; j++) {
                const a = (TAU * j) / 5,
                    d = 12 + p * 18;
                oval(
                    g,
                    px - 13 + d * Math.cos(a),
                    py - 7 + d * Math.sin(a),
                    3,
                    1.9,
                    id === 4 ? '#93cd29' : '#c195f7',
                );
            }
        }
        if (hit && t < 130) {
            const size = (light ? 25 : touch ? 31 : 41) * (1 - 0.63 * (t / 130) ** 2);
            fx(g, 1, px - (touch ? 8 : 12), py + 5, size, size, -0.24, clip((130 - t) / 55));
        }
        g.restore();
    }
    if (pre && !shot && !touch) {
        for (const [u, v] of points) {
            if (id === 10 || id === 11) continue;
            if (Math.hypot(px - u, py - v) <= m.r)
                arc(
                    g,
                    u,
                    v,
                    m.r,
                    -Math.PI / 2,
                    TAU * wind - Math.PI / 2,
                    t > -220 ? '#fff' : '#ffd858',
                    2.6,
                );
        }
    }
    if (shield) {
        for (const a of [-0.65, Math.PI - 0.65]) {
            arc(g, px, py, 41, a, a + 1.3, '#338e9d', 4);
            arc(g, px, py, 41, a, a + 1.3, '#d3ffff', 2);
        }
    }
    if (hit && t < 310 && !crop) {
        g.save();
        g.globalAlpha = clip((310 - t) / 100);
        print(
            g,
            '−' + [6, 18, 13, 15, 8, 6, 7, 32, 12, 20, 18, 13][id],
            px + (id === 7 || id >= 10 ? 66 : 17),
            py - 77 - t * 0.052,
            17,
            '#ff9480',
        );
        g.restore();
    }
    g.restore();
}
function render(canvas, m, t, mode, fresh, zoom = 1, crop = false) {
    const g = canvas.getContext('2d');
    g.save();
    g.fillStyle = '#b0d669';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.translate(canvas.width / 2, canvas.height / 2);
    const s = (canvas.width / 390) * zoom;
    g.scale(s, s);
    const cx = [4, 5, 6].includes(m.id) ? 145 : 182;
    const cy =
        m.id === 11
            ? 245
            : m.id === 10
              ? 294
              : m.id === 7
                ? 291
                : m.id === 8
                  ? 306
                  : m.id === 6
                    ? 336
                    : 338;
    g.translate(crop ? -cx : -195, crop ? -cy : -346.5);
    paint(g, m, t, mode, fresh, crop);
    g.restore();
    if (crop) return;
    g.save();
    g.scale(2, 2);
    g.lineJoin = 'round';
    print(g, m.actor, 195, 90, 16);
    print(g, m.title, 195, 111, 13, '#ffefa2');
    oval(g, 66, 561, 45, 45, '#ffffff3c');
    arc(g, 66, 561, 45, 0, TAU, '#ffffffbf', 1.6);
    oval(g, 66, 561, 19, 19, '#ffffffba');
    g.fillStyle = '#113831d9';
    g.beginPath();
    g.roundRect(91, 620, 208, 41, 21);
    g.fill();
    const result = mode === 1 ? '走位避开' : mode === 2 ? '保护中 · 未扣血' : '命中';
    const tip = t < -(m.travel || 75) ? '蓄力' : t < 0 ? '出手' : t < 155 ? result : '收势';
    print(g, tip + '   ' + (t >= 0 ? '+' : '') + Math.round(t) + ' ms', 195, 641, 15, '#fff6cf');
    g.restore();
}
