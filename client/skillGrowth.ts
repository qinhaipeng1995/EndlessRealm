// SK02-01 R1 轮廓。小游戏宿主不保证支持 Path2D，缓存有限的 M/L/Q/C/Z 路径。
type Pen = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = Math.PI * 2;
const paths = new Map<string, number[]>();
export function grad(
    g: Pen,
    x: number,
    y: number,
    a: number,
    b: number,
    ...colors: string[]
) {
    const l = g.createLinearGradient(x, y, a, b);
    colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c));
    return l;
}
export function shape(g: Pen, d: string, c: Paint | null, s?: Paint, w = 1) {
    let p = paths.get(d);
    if (!p) {
        p = (d.match(/[MLQCZ]|-?(?:\d*\.)?\d+(?:e[+-]?\d+)?/gi) ?? []).map(
            (s) =>
                s === 'M'
                    ? 0
                    : s === 'L'
                      ? 1
                      : s === 'Q'
                        ? 2
                        : s === 'C'
                          ? 3
                          : s === 'Z'
                            ? 4
                            : Number(s),
        );
        paths.set(d, p);
    }
    g.beginPath();
    for (let i = 0; i < p.length; ) {
        switch (p[i++]) {
            case 0:
                g.moveTo(p[i++], p[i++]);
                break;
            case 1:
                g.lineTo(p[i++], p[i++]);
                break;
            case 2:
                g.quadraticCurveTo(p[i++], p[i++], p[i++], p[i++]);
                break;
            case 3:
                g.bezierCurveTo(p[i++], p[i++], p[i++], p[i++], p[i++], p[i++]);
                break;
            case 4:
                g.closePath();
        }
    }
    if (c) {
        g.fillStyle = c;
        g.fill();
    }
    if (s) {
        g.strokeStyle = s;
        g.lineWidth = w;
        g.stroke();
    }
}
export function orb(g: Pen, x: number, y: number, r: number, c: Paint) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
}
export function light(g: Pen, x: number, y: number, r: number, c: string) {
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, c);
    d.addColorStop(1, c.slice(0, 7) + '00');
    orb(g, x, y, r, d);
}
export function spark(g: Pen, x: number, y: number, r: number, c = '#fffdcc') {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    shape(
        g,
        'M0 -1 Q.03 -.08 .72 0 Q.03 .08 0 1 Q-.03 .08 -.72 0 Q-.03 -.08 0 -1',
        c,
    );
    g.restore();
}
export function text(
    g: Pen,
    x: number,
    y: number,
    str: string,
    size: number,
    col: Paint,
    edge = '#112f4b',
) {
    g.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif';
    g.strokeStyle = edge;
    g.fillStyle = col;
    g.lineWidth = size * 0.15;
    g.strokeText(str, x, y);
    g.fillText(str, x, y);
}
export function fire(g: Pen, n: number, r: number, spin: number, dim = false) {
    const count = n < 2 ? 3 : 4;
    g.save();
    g.scale(r / 166, (r / 166) * 0.637);
    g.rotate(spin);
    for (let i = 0; i < count; i++) {
        g.save();
        g.rotate(-0.39 + (tau * i) / count);
        g.scale(1.0375, 1.0375);
        const mass = n === 1 ? 0.52 : n === 2 ? 0.75 : 1;
        const head = grad(
            g,
            149,
            -82,
            125,
            110,
            '#fffade',
            '#ffed61',
            '#ff9310',
            n >= 4 ? '#da381b' : '#ff7510',
        );
        if (!dim) {
            light(g, 151, 0, 62, n < 4 ? '#ffb400b3' : '#ff7c00c0');
            light(g, 124, -53, 42, '#ff9c0088');
        }
        g.save();
        g.translate(154, 0);
        g.scale(mass, 1);
        g.translate(-154, 0);
        shape(
            g,
            'M111 -102 Q181 -61 160 33 Q158 1 149 -3 Q157 38 111 111 Q146 34 129 -11 Q141 -4 144 5 Q148 -41 111 -102',
            head,
            '#ffed85',
            1.4,
        );
        shape(
            g,
            'M111 -102 Q170 -46 148 49 Q149 -18 135 -42 L148 -27 Q139 -76 111 -102',
            '#fffcc2',
        );
        shape(g, 'M110 -102 Q170 -46 153 25 Q160 -49 110 -102', 'white');
        g.restore();
        if (n >= 2 && !dim) {
            shape(g, 'M154 -95 Q189 -39 163 26 Q177 -45 154 -95', '#ffeb65');
            spark(g, 158, -29, 11);
            shape(
                g,
                'M162 41 Q161 67 137 89 Q155 64 162 41',
                '#ff8e19',
                '#ffed67',
            );
        }
        if (n >= 3) {
            shape(
                g,
                'M94 -91 Q141 -33 108 46 Q125 -39 94 -91',
                head,
                '#fff69b',
            );
            if (!dim)
                shape(g, 'M105 -56 Q133 -11 118 13 Q126 -10 105 -56', '#fff');
        }
        if (n >= 4 && !dim) {
            for (let j = 0; j < 4; j++) {
                g.save();
                g.rotate(0.19 * j + 0.14);
                shape(
                    g,
                    'M172 0 Q176 12 164 20 Q170 6 172 0',
                    '#ff920d',
                    '#ffdd68',
                );
                g.restore();
            }
        }
        g.restore();
    }
    if (n === 5 && !dim) wings(g);
    g.restore();
}
export function wings(g: Pen) {
    g.save();
    for (const side of [-1, 1]) {
        g.save();
        g.scale(side, side);
        g.translate(-6, -103);
        light(g, -75, -22, 76, '#ff780099');
        light(g, -27, -12, 32, '#fff15ad5');
        for (let i = 0; i < 6; i++) {
            g.save();
            g.rotate(-0.14 + i * 0.17);
            g.scale(1 - i * 0.095, 1);
            shape(
                g,
                'M-4 -9 C-45 -10 -90 -56 -153 22 C-90 -19 -75 33 -4 -9',
                grad(
                    g,
                    -112,
                    16,
                    -70,
                    -25,
                    '#ed3510',
                    '#ff7f00',
                    '#ffe747',
                    '#fffac3',
                ),
                '#ffe664',
                1.2,
            );
            shape(g, 'M-9 -8 Q-86 -35 -144 14 Q-81 -24 -9 -8', '#fff7a6');
            g.restore();
        }
        spark(g, -7, -9, 15);
        g.restore();
    }
    g.restore();
}
export function crescent(g: Pen, n: number, frozen = false) {
    g.save();

    const scale = 0.77 + n * 0.075;
    g.scale(scale, scale);
    light(g, -22, 0, 65, '#15ffddb0');
    for (const side of [-1, 1]) {
        g.save();
        g.scale(1, side);
        shape(g, 'M-95 5 Q-63 8 -26 25 Q-68 15 -95 5', '#6cffec');
        if (n >= 2)
            shape(g, 'M-87 14 Q-46 24 -16 27 Q-40 30 -87 14', '#ffffda');
        if (n >= 4)
            shape(
                g,
                'M-93 15 Q-48 46 -20 36 Q-40 45 -93 15',
                '#30f9d9',
                '#fcffed',
                1,
            );
        g.restore();
    }
    shape(
        g,
        'M-58 -45 C20 -38 20 38 -58 45 C-7 24 -7 -24 -58 -45',
        grad(
            g,
            -26,
            -38,
            -6,
            34,
            '#fcffca',
            frozen ? '#92faff' : '#6effe8',
            frozen ? '#367df5' : '#0ab9ac',
            frozen ? '#74eeff' : '#57ffe9',
            '#fffbd8',
        ),
        frozen ? '#deffff' : n < 2 ? '#a8ffff' : '#d88214',
        2,
    );
    shape(g, 'M-58 -45 C20 -38 20 38 -58 45 C9 34 9 -34 -58 -45', '#fffde2');
    if (n >= 2)
        shape(
            g,
            'M-58 -45 C-7 -24 -7 24 -58 45 C4 23 4 -23 -58 -45',
            '#ffcf48',
            '#ffffcb',
            1.1,
        );
    if (n >= 3) {
        shape(
            g,
            'M-19 -24 Q-16 -13 -4 0 Q-16 13 -19 24 L-24 11 L-39 0 L-24 -11Z',
            '#ffe78b',
            '#a96c1d',
            1.5,
        );
        orb(g, -18, 0, 11, '#ffca45');
        orb(g, -18, -1, 8, '#008278');
        orb(g, -18, -3, 6, '#08e2c9');
        orb(g, -21, -5, 2.5, 'white');
        spark(g, -8, -8, 11);
    }
    if (n === 5) spark(g, 0, 0, 12);
    g.restore();
}
export function arc(g: Pen, n: number) {
    g.save();

    g.rotate(-0.15);
    light(g, 106, -10, 77, '#0ce3b570');
    for (let i = 0; i < Math.ceil(n / 2); i++) {
        g.save();
        g.scale(1 - i * 0.118, 1 - i * 0.07);
        g.rotate(-0.16 * i);
        const body = grad(
            g,
            108,
            -66,
            111,
            95,
            '#defff7',
            '#18d5b4',
            '#95ffff',
            '#03bda3',
        );
        shape(
            g,
            'M20 -122 C171 -79 163 76 23 130 C146 56 125 -74 20 -122',
            body,
            n === 5 ? '#ffe270' : '#9effe5',
            1.2,
        );
        shape(
            g,
            'M20 -122 C171 -79 163 76 23 130 C156 64 158 -75 20 -122',
            '#fffdeb',
        );
        g.restore();
    }
    if (n >= 2)
        for (let i = 0; i < n * 2; i++) {
            g.save();
            g.rotate(-0.93 + (i * 1.9) / (n * 2));
            shape(
                g,
                'M142 0 L148 7 L145 21 L141 8Z',
                i % 2 ? '#fff' : '#78ffde',
            );
            if (i % 2) spark(g, 125, 4, 10);
            g.restore();
        }
    if (n >= 4)
        shape(
            g,
            'M41 -132 Q170 -90 138 30 Q165 -84 41 -132',
            n === 5 ? '#ffdf76' : '#dbfff4',
        );
    g.restore();
}
export function star(g: Pen, n: number) {
    g.save();

    const x = 54 + n * 3;
    g.translate(-x, 0);
    light(g, x, 0, 28 + 7 * n, '#ffde58bc');
    for (let k = 0; k < (n >= 3 ? 3 : 1); k++) {
        g.save();
        g.translate(x, 0);
        g.rotate((k === 0 ? 0 : k === 1 ? 1 : -1) * 0.18);
        g.scale(x / 100, 1);
        shape(
            g,
            'M-101 0 Q-55 -17 -4 -9 L-1 8 Q-48 -5 -101 0',
            grad(g, 0, 0, -101, 0, '#ffebb4', '#bd73ff', '#7d2bfa11'),
        );
        shape(g, 'M-98 0 Q-57 -10 1 -4 L0 1 Q-49 -9 -98 0', '#fffbea');
        g.restore();
    }
    if (n >= 2)
        for (let i = 1; i < n * 2; i++)
            spark(g, i * 10, Math.cos(i * 4) * (n * 4 + 4), 3 + (i % 3) * 3);
    if (n === 5)
        for (let i = 0; i < 13; i++) {
            g.save();
            g.translate(x, 0);
            g.rotate((tau * i) / 13);
            shape(
                g,
                'M26 0 L37 -3 L' + (i % 2 ? 68 : 52) + ' 0 L35 2 Z',
                i % 2 ? '#ffcd30' : '#fff',
                '#ffdc6d',
            );
            g.restore();
        }
    g.translate(x, 0);
    g.rotate(0.92);
    const r = 13 + n * 3.6;
    for (let i = 0; i < 10; i++) {
        const p = (i * Math.PI) / 5 - Math.PI / 2,
            q = p + Math.PI / 5;
        const a = r * (i % 2 ? 0.51 : 1),
            b = r * (i % 2 ? 1 : 0.51);
        shape(
            g,
            'M0 0L' +
                a * Math.cos(p) +
                ' ' +
                a * Math.sin(p) +
                'L' +
                b * Math.cos(q) +
                ' ' +
                b * Math.sin(q) +
                'Z',
            i % 2 ? '#ffbc22' : '#fff29a',
            '#ffe092',
            1.3,
        );
    }
    spark(g, -2, -5, r * 0.57, '#fffffc');
    g.restore();
}
export function ice(g: Pen, n: number) {
    g.save();

    g.save();
    g.scale(1, 0.52);
    light(g, 0, 0, 109, '#62faff55');
    if (n >= 3) {
        g.beginPath();
        g.arc(0, 0, 70 + n * 2, 0, tau);
        g.strokeStyle = '#6aeaff95';
        g.lineWidth = 4 + n;
        g.stroke();
        g.strokeStyle = '#f2ffffd9';
        g.lineWidth = 1.7;
        g.stroke();
    }
    for (let i = 0; i < 10; i++) {
        g.rotate(tau / 10);
        shape(
            g,
            'M61 0L96 0 M78 0L86 -8 M79 0L88 8 M65 0L74 9 M65 0L74 -9',
            null,
            '#deffff',
            2,
        );
    }
    g.restore();
    const count = 4 + n * 2;
    for (let i = 0; i < count; i++) {
        const a = (tau * (i + 0.5)) / count;
        const x = Math.cos(a),
            y = Math.sin(a);
        if (y < -0.94) continue;
        g.save();
        g.translate(
            x * (69 + n * 2) + (y < 0 ? Math.sign(x) * 9 : 0),
            y * (29 + n * 3),
        );
        g.rotate(Math.atan2(x, y > 0 ? -0.48 : -0.88));
        g.scale((0.42 + n * 0.13) * (y < 0 ? 0.8 : 1), 0.23 + n * 0.105);
        const h = 28 + n * 6 + (i % 2) * 10;
        const tip = '0 -' + h;
        light(g, 0, -27, 36, '#9af8ff77');
        shape(
            g,
            'M0 0L-18 -25L' + tip + 'L18 -25Z',
            grad(g, -10, -h, 4, 0, '#e6ffff', '#57edff', '#2781ff', '#574add'),
            '#fff',
            1.75,
        );
        shape(g, 'M0 0L-18 -25L' + tip + 'L-4 -24Z', '#c9fdffbe');
        shape(g, 'M0 0L-4 -24L18 -25Z', '#1444c5a9', '#b3ffff');
        shape(g, 'M-4 -24L' + tip + 'L18 -25Z', '#acdeff70', '#fff');
        if (n >= 4) spark(g, 0, -h, 9);
        g.restore();
    }
    g.restore();
}
