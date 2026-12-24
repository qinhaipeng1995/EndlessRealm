// SK02 R1 审图图层。只绘制概念稿中的技能形状和计时示意。
const paint = (() => {
    const tau = Math.PI * 2;
    function surface(el) {
        const c = document.createElement('canvas');
        c.width = 780;
        c.height = 1386;
        el.append(c);
        const g = c.getContext('2d');
        g.scale(2, 2);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        return g;
    }
    function grad(g, x, y, a, b, ...colors) {
        const l = g.createLinearGradient(x, y, a, b);
        colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c));
        return l;
    }
    function shape(g, d, c, s, w = 1) {
        const p = new Path2D(d);
        if (c) {
            g.fillStyle = c;
            g.fill(p);
        }
        if (s) {
            g.strokeStyle = s;
            g.lineWidth = w;
            g.stroke(p);
        }
    }
    function orb(g, x, y, r, c) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, tau);
        g.fill();
    }
    function light(g, x, y, r, c) {
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        d.addColorStop(0, c);
        d.addColorStop(1, c.slice(0, 7) + '00');
        orb(g, x, y, r, d);
    }
    function spark(g, x, y, r, c = '#fffdcc') {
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
    function text(g, x, y, str, size, col, edge = '#112f4b') {
        g.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif';
        g.strokeStyle = edge;
        g.fillStyle = col;
        g.lineWidth = size * 0.15;
        g.strokeText(str, x, y);
        g.fillText(str, x, y);
    }
    function fire(g, n, dim = false) {
        const count = n < 2 ? 3 : 4;
        const r = 121 + 9 * n;
        g.save();
        g.translate(192, 380);
        g.scale(1, 0.637);
        for (let i = 0; i < count; i++) {
            g.save();
            g.rotate(-0.39 + (tau * i) / count);
            g.scale(r / 160, r / 160);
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
                g.shadowColor = '#ff8d00';
                g.shadowBlur = 13;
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
                shape(
                    g,
                    'M154 -95 Q189 -39 163 26 Q177 -45 154 -95',
                    '#ffeb65',
                );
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
                    shape(
                        g,
                        'M105 -56 Q133 -11 118 13 Q126 -10 105 -56',
                        '#fff',
                    );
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
        if (n === 5 && !dim) {
            for (const side of [-1, 1]) {
                g.save();
                g.scale(side, side);
                g.translate(-6, -103);
                g.shadowColor = '#f56b05';
                g.shadowBlur = 9;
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
                    shape(
                        g,
                        'M-9 -8 Q-86 -35 -144 14 Q-81 -24 -9 -8',
                        '#fff7a6',
                    );
                    g.restore();
                }
                spark(g, -7, -9, 15);
                g.restore();
            }
        }
        g.restore();
    }
    function crescent(g, n, angle) {
        g.save();
        g.translate(200, 374);
        g.rotate(angle);
        g.translate(133, 0);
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
                '#6effe8',
                '#0ab9ac',
                '#57ffe9',
                '#fffbd8',
            ),
            n < 2 ? '#a8ffff' : '#d88214',
            2,
        );
        shape(
            g,
            'M-58 -45 C20 -38 20 38 -58 45 C9 34 9 -34 -58 -45',
            '#fffde2',
        );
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
    function arc(g, n) {
        g.save();
        g.translate(198, 369);
        g.rotate(-0.15);
        g.shadowBlur = 18;
        g.shadowColor = '#0ce3b5';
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
                    'M142 0 l6 7 -3 14 -4 -13Z',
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
    function star(g, n) {
        g.save();
        g.translate(166, 405);
        g.rotate(-0.88);
        const x = 54 + n * 3;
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
                spark(
                    g,
                    i * 10,
                    Math.cos(i * 4) * (n * 4 + 4),
                    3 + (i % 3) * 3,
                );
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
    function chain(g, points, n) {
        for (let i = 1; i < points.length; i++) {
            const [x, y] = points[i - 1],
                [a, b] = points[i];
            const dx = a - x,
                dy = b - y,
                len = Math.hypot(dx, dy);
            g.save();
            g.translate(x, y);
            g.rotate(Math.atan2(dy, dx));
            let d = 'M0 0',
                fork;
            for (let j = 1; j <= 7; j++) {
                const h =
                    j === 7
                        ? 0
                        : Math.sin(j * 3.7 + i * 9) * Math.min(11, len * 0.11);
                d += 'L' + (len * j) / 7 + ' ' + h;
                if (j === 3)
                    fork = 'M' + (len * j) / 7 + ' ' + h + 'l8 -13 9 -1 9 -14';
            }
            const color = n <= 2 ? '#206dfa' : '#9033f4';
            g.shadowColor = color;
            g.shadowBlur = 14;
            shape(g, d, null, color, 3 + n);
            shape(
                g,
                d,
                null,
                n === 5 ? '#ffe15b' : n < 3 ? '#64c8ff' : '#da93ff',
                1 + 1.02 * n,
            );
            shape(g, d, null, '#ffffff', 0.8 + n * 0.5);
            if (n >= 3 && len > 45)
                shape(g, fork, null, n === 5 ? '#fff394' : '#f7e5ff', 1.85);
            g.restore();
            if (n >= 2) {
                light(g, a, b, 17, '#e69afdc9');
                spark(g, a, b, 8 + n * 1.5, '#fff');
            }
            if (n >= 4) spark(g, a + 11, b - 8, 7);
        }
    }
    function ice(g, n) {
        g.save();
        g.translate(260, 334);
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
                'M61 0H96 M78 0l8 -8 M79 0l9 8 M65 0l9 9 M65 0l9 -9',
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
            g.translate(x * (69 + n * 2) + (y < 0 ? Math.sign(x) * 9 : 0), y * (29 + n * 3));
            g.rotate(Math.atan2(x, y > 0 ? -0.48 : -0.88));
            g.scale((0.42 + n * 0.13) * (y < 0 ? 0.8 : 1), 0.23 + n * 0.105);
            const h = 28 + n * 6 + (i % 2) * 10;
            const tip = '0 -' + h;
            g.shadowBlur = 8;
            g.shadowColor = '#9af8ff';
            shape(
                g,
                'M0 0L-18 -25L' + tip + 'L18 -25Z',
                grad(
                    g,
                    -10,
                    -h,
                    4,
                    0,
                    '#e6ffff',
                    '#57edff',
                    '#2781ff',
                    '#574add',
                ),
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
    function growth(el, name, n) {
        const g = surface(el);
        if (name === 'fire') fire(g, n);
        if (name === 'moon') {
            crescent(g, n, -0.61);
            if (n === 5) crescent(g, n, Math.PI - 0.61);
        }
        if (name === 'wind') arc(g, n);
        if (name === 'star') star(g, n);
        if (name === 'frost') ice(g, n);
        if (name === 'bolt') {
            const nodes = [
                [165, 405],
                [220, 334],
                [263, 288],
                [306, 334],
                [303, 477],
                [66, 267],
            ];
            chain(g, nodes.slice(0, n < 2 ? 3 : n < 4 ? 4 : 5), n);
            if (n === 5)
                chain(
                    g,
                    [
                        [276, 162],
                        [263, 288],
                    ],
                    n,
                );
        }
    }
    function crowd(el, k) {
        const g = surface(el);
        g.save();
        g.globalAlpha = [0.43, 0.26, 0.09][k];
        chain(
            g,
            [
                [134, 225],
                [180, 195],
                [219, 160],
                [294, 195],
                [338, 246],
                [275, 278],
            ],
            k === 2 ? 1 : 4,
        );
        g.restore();
        g.save();
        g.globalAlpha = [0.81, 0.6, 0.45][k];
        fire(g, [4, 3, 1][k], k > 0);
        g.restore();
        if (k === 0) crescent(g, 4, -0.61);
        else if (k === 1) crescent(g, 2, -0.61);
        else
            shape(
                g,
                'M257 270 Q334 266 328 338 Q327 278 257 270',
                '#befff7',
                '#0eaea5',
                2,
            );
        if (k === 0) spark(g, 315, 298, 15);
        text(g, 311, 301, '268 ×3', 18, '#fff3a4');
        text(g, 344, 379, '124', 17, '#fff3a4');
        g.save();
        g.translate(228, 397);
        orb(g, 0, 0, 40, '#f1413555');
        for (const [r, c, w] of [
            [40, '#ffeb98', 7],
            [40, '#b0212f', 4],
            [36, '#ffea9f', 1.7],
        ]) {
            g.beginPath();
            g.arc(0, 0, r, 0, tau);
            g.lineWidth = w;
            g.strokeStyle = c;
            g.stroke();
        }
        g.restore();
        g.save();
        g.translate(99, 475);
        g.rotate(-0.536);
        g.setLineDash([7, 6]);
        shape(g, 'M0 0H105', null, '#ffe79c', 6);
        shape(g, 'M0 0H105', null, '#be202b', 3.5);
        g.setLineDash([]);
        for (const x of [25, 66, 100])
            shape(
                g,
                'M' + x + ' -7l10 7 -10 7 -5 -2 6 -5 -6 -5Z',
                '#cd2031',
                '#ffec95',
                1.5,
            );
        g.restore();
        text(g, 194, 99, '侧移避开冲锋', 18, '#fff6db', '#8f221b');
    }
    return { growth, crowd, surface, light, spark, orb, text };
})();
