import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base = 'build/combat_impact/trial';
const dir = 'build/combat_impact/direction';
mkdirSync(dir, { recursive: true });
for (const file of [
    'client',
    'configs',
    'shared',
    'server',
    'tests',
    'tools',
    'tsconfig.json',
    'package.json',
    'index.html',
]) {
    cpSync(base + '/' + file, dir + '/' + file, {
        recursive: true,
        filter: (p) => !p.includes('.sqlite') && !p.endsWith('play.js'),
    });
}
// 固定第一轮副本，所有替换点必须唯一。公共源码和旧对照都只读。
function edit(file, changes) {
    const path = dir + '/' + file;
    let s = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    for (const [from, to] of changes) {
        const parts = s.split(from);
        if (parts.length !== 2) throw Error(file + ' ' + from);
        s = parts.join(to);
    }
    writeFileSync(path, s);
}
edit('shared/skillValues.ts', [
    ['Math.min(210, R.range + 15 * n)', 'Math.min(165, R.range + 8 * n)'],
    ["'御剑使' ? 20", "'御剑使' ? 25"],
    [
        'Math.min(Math.PI, 1.05 + 0.18 * n)',
        'Math.min(Math.PI / 2, (75 + 3 * n) * Math.PI / 180)',
    ],
    ['Math.min(40, 5 * n)', 'Math.min(20, 4 * n)'],
    ['Math.min(50, 7 * n)', 'Math.min(21, 4 * n)'],
    ['Math.min(270, 132 + n * 18)', 'Math.min(190, 140 + n * 10)'],
    ['=> n + 2;', '=> Math.min(8, n + 2);'],
    ['Math.min(S.ice.maxRadius,', 'Math.min(burst ? 90 : S.ice.maxRadius,'],
]);
edit('shared/battle.ts', [
    [
        '    // 仅保留本次战斗的输入。旧档和跨世界恢复时沿用已有左右朝向。\n    #headingX = 0;\n    #headingY = 0;',
        `
    aim?: number;
    get heading() {
        return Number.isFinite(this.aim) ? this.aim! : this.facing < 0 ? Math.PI : 0;
    }
    get cone() {
        return this.job === '血怒战士' ? 150 : this.job === '御剑使' ? 130 :
            this.isMage ? 120 : 140;
    }
    private forward(near: Enemy[], preferred?: number) {
        const x = Math.cos(this.heading), y = Math.sin(this.heading);
        const limit = Math.cos(this.cone * Math.PI / 360);
        const range = this.range;
        let first: Enemy | undefined;
        for (const e of near) {
            if (e.hp <= 0) continue;
            const dx = e.x - this.player.x, dy = e.y - this.player.y;
            const d = Math.hypot(dx, dy);
            if (d > range) break;
            if (dx * x + dy * y + 1e-8 < d * limit) continue;
            if (preferred === undefined || e.id === preferred) return e;
            first ??= e;
        }
        return first;
    }`,
    ],
    [
        'this.#headingX = horizontal ? input.x : 0;\n            this.#headingY = input.y;',
        'this.aim = Math.atan2(input.y, horizontal ? input.x : 0);',
    ],
    [
        `            const dx = this.#headingX || (this.#headingY ? 0 : this.facing);
            const dy = this.#headingY;
            // near 已按距离排列，保留其他技能原有的最近目标顺序。
            const e = near.find(
                (enemy) =>
                    enemy.hp > 0 &&
                    (enemy.x - p.x) * dx + (enemy.y - p.y) * dy > 0 &&
                    distance(p, enemy) <= this.range,
            ) ?? near[0],
                angle = Math.atan2(e.y - p.y, e.x - p.x);
            this.pending = { id: e.id, left: R.windup, angle };
            this.fx('charge', p, 0, angle);
            this.attack =
                R.attackDelay * (this.ranks[2] >= R.evolution ? 0.86 : 1);`,
        `            const e = this.forward(near);
            if (e) {
                const angle = this.isMage ? Math.atan2(e.y - p.y, e.x - p.x) : this.heading;
                this.pending = { id: e.id, left: R.windup, angle };
                this.fx('charge', p, 0, angle);
                this.attack = R.attackDelay * (this.ranks[2] >= R.evolution ? 0.86 : 1);
            }`,
    ],
    [
        `            const target = near.find((e) => e.id === this.pending!.id);
            const angle = target
                ? Math.atan2(target.y - p.y, target.x - p.x)
                : this.pending.angle;
            this.pending = undefined;
            if (this.isMage) {
                const t = target ?? near[0];
                if (t && distance(p, t) <= this.range + 10) {`,
        `            const target = this.forward(near, this.pending.id);
            const angle = this.heading;
            this.pending = undefined;
            if (!target) {
                this.attack = 0;
            } else if (this.isMage) {
                const t = target;`,
    ],
    [
        '                }\n            } else {\n                const arc = this.fx',
        '            } else {\n                const arc = this.fx',
    ],
    [
        "this.fx('star', p, radius, angle,",
        "this.fx('star', p, radius, Math.atan2(t.y - p.y, t.x - p.x),",
    ],
    [
        '(slam && distance(p, e) <= C.slamRadius)',
        '(slam && Math.cos(diff) >= 0 && distance(p, e) <= C.slamRadius)',
    ],
    ['distance(p, e) < 265', 'distance(p, e) <= 210'],
]);
edit('shared/waves.ts', [
    [
        'const offset = s.batch * 2.39996',
        'const batch = s.batch;\n    const offset = batch * 2.39996',
    ],
    [
        'const point = ring(p, offset + (Math.PI * 2 * i) / count, a.world);',
        `// 普通战斗批次逐步收成两翼，首领波不动。保留数量、种类、分批和寻路。
        const flank = s.phase === 'fight' && w >= 6 && count >= 4 &&
            (w >= 21 || batch % (w >= 11 ? 2 : 3) === 0);
        const lane = (i >> 1) % 2;
        const spread = w >= 31 ? 1.8 : w >= 11 ? 2.1 : 2.45;
        const angle = flank
            ? offset + lane * Math.PI + spread * (i / count - 0.5)
            : offset + (Math.PI * 2 * i) / count;
        const point = ring(p, angle, a.world);`,
    ],
]);
edit('client/mini/field.ts', [
    [
        'if (e.boss || e.elite)\n            label',
        'if (e.boss || (e.elite && (!quiet || e.affix)))\n            label',
    ],
    [
        '    const walk = gait(b);',
        `    if (b.hp > 0 && b.started) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(b.heading);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(45, -6);
        g.lineTo(52, 0);
        g.lineTo(45, 6);
        g.strokeStyle = '#164e52';
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = b.pending ? '#ffdc60' : '#c2fff4';
        g.lineWidth = 2.8;
        g.stroke();
        if (!quiet) {
            const half = b.cone * Math.PI / 360;
            g.beginPath();
            g.arc(0, 0, 45, -half, -half + 0.22);
            g.moveTo(45 * Math.cos(half - 0.22), 45 * Math.sin(half - 0.22));
            g.arc(0, 0, 45, half - 0.22, half);
            g.stroke();
        }
        g.restore();
    }
    const walk = gait(b);`,
    ],
]);
edit('client/mini/preview.html', [
    [
        "const prefix=seat===1?'browser-only.':'browser-only.p'+seat+'.';",
        "const prefix=(seat===1?'browser-only.':'browser-only.p'+seat+'.')+'direction.';",
    ],
    ["'browser-only.room.'", "'browser-only.direction.room.'"],
    ['晨曦谷 · 小游戏本地触控预览', '晨曦谷 · 方向走攻试验'],
]);
edit('tests/mini-party-ui.mjs', [
    ['/^browser-only\\.endless', '/^browser-only\\.direction\\.endless'],
]);
// 只更新隔离副本里与旧规则冲突的期望，保留相同靶位和输入。
edit('tests/motion.test.mjs', [
    [
        'assert.ok(b.enemies[2].hp < 999);',
        '// 已越过原本在身后 12 像素的目标，左侧为空。\n        assert.ok(b.enemies.every(e => e.hp === 999));\n        assert.equal(b.attack, 0);',
    ],
    ['前方超距时回退，背后起手不转身', '前方超距时不背击'],
    ['assert.equal(b.pending.id, 1);', 'assert.equal(b.pending, undefined);'],
    ['法师背射从施法侧起飞', '旧版背射特效从施法侧起飞'],
    [
        `    targets(b, [[-60, 0]]);
    b.started = true;
    b.act();
    b.advanceActor(RULES.windup, { x: 0, y: 0 });
    b.act();
    const shot = b.effects.find(f => f.kind === 'star');`,
        `    const shot = { kind:'star', x:b.player.x, y:b.player.y, castFacing:1, angle:Math.PI,
        path:[{ x:b.player.x-60, y:b.player.y }], amount:51, rank:0, time:0 };`,
    ],
]);
// 反向演示原本只有右侧一个靶子。转向时左侧也要有可攻击的目标。
edit('client/careerTrial.ts', [['[[99, -8]]', '[[99, -8], [-99, -8]]']]);
edit('tests/careers.test.mjs', [
    ['血怒第三斩覆盖身后', '血怒第三斩不打身后'],
    ['assert.ok(rear.hp < rear.max);', 'assert.equal(rear.hp, rear.max);'],
]);
edit('tests/skill-demo.test.mjs', [
    ['[4, 7, 7] : [6, 9, 9]', '[4, 6, 6] : [6, 8, 8]'],
    ['[6, 6, 18]', '[6, 6, 15]'],
]);
edit('tests/skill-values.test.mjs', [
    ['tip(b, 2, 6), /距离 210/', 'tip(b, 2, 4), /距离 158/'],
    [
        'assert.match(tip(b, 2, 7), /横扫/);',
        "assert.equal(tip(b, 2, 6), '基础攻击 +6');",
    ],
    ['距离 230 · 横扫 360°', '距离 190 · 横扫 180°'],
    ['射程 230 · 溅射 101', '射程 210 · 溅射 72'],
    ['半径 168', '半径 135'],
]);
for (const script of [
    '../../../node_modules/typescript/bin/tsc',
    'tools/build-mini.mjs',
])
    execFileSync(process.execPath, [script], { cwd: dir, stdio: 'inherit' });
await import('./direction/preview.mjs');
