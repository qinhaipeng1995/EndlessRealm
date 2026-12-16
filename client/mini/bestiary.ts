import { WAVES as W } from '../../configs/waves.ts';
import { ELITES } from '../../configs/elites.ts';
import { BIOMES } from '../../shared/world.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
type Atlas = Record<string, HTMLImageElement>;
type Stats = {
    name: string;
    physical: number;
    elemental: number;
    attack: number;
};
type Portrait = [string, number, number, number];
type Entry = { stats: Stats; art: Portrait; area: string; hint: string };
const INK = '#164359',
    TEAL = '#087d79',
    MUTED = '#456b79',
    PAPER = '#fcfffa',
    GOLD = '#ffdb75';
const TABS = ['常见', '首领', '地域', '精英'];
const TIPS = {
    jelly: '慢慢靠近，拉成一团再用范围技能清理',
    sprinter: '移动很快，绕圈时留意身后的空隙',
    shell: '硬壳抵挡物理攻击，拉开距离用火环',
    spark: '远程锁定脚下，走出落点再近身',
    ram: '蓄力后向落点冲锋，横移让开终点',
    guard: '近身攻击，双防较高，边退边打',
    king: '重砸锁定脚下，离开圆圈再回身输出',
    elder: '三处落点连成直线，垂直于裂隙移动',
    queen: '星落由三处增至五处，从空隙穿过',
};
const COMMON = ['jelly', 'sprinter', 'shell', 'spark', 'ram', 'guard'] as const;
const PAGES: Entry[][] = [
    COMMON.map(
        (kind, i): Entry => ({
            stats: W.monsters[kind],
            art:
                i === 0 ? ['jelly_faces', 0, 3, 1] : ['creatures', i - 1, 3, 2],
            area: '普通怪潮',
            hint: TIPS[kind],
        }),
    ),
    W.leaders.map(
        (kind, i): Entry => ({
            stats: W.monsters[kind],
            art:
                kind === 'king'
                    ? ['creatures', 5, 3, 2]
                    : ['bosses', kind === 'elder' ? 0 : 1, 2, 1],
            area: '第 ' + (i + 1) * W.bossEvery + ' 波首现',
            hint: TIPS[kind],
        }),
    ),
    W.regions.flatMap((trait, i): Entry[] =>
        trait
            ? [
                  {
                      stats: { ...W.monsters[trait.kind], ...trait },
                      art: ['region_forms', (i - 1) * 4, 4, 7],
                      area: BIOMES[i].name,
                      hint: trait.hint,
                  },
              ]
            : [],
    ),
];
const X = (i: number) => 83 + (i % 3) * 112;
const Y = (i: number) => 184 + Math.floor(i / 3) * 97;
function portrait(
    g: Pen,
    images: Atlas,
    [name, i, cols, rows]: Portrait,
    x: number,
    y: number,
    size: number,
) {
    const img = images[name],
        w = img.width / cols,
        h = img.height / rows;
    const height = name === 'jelly_faces' ? (size * h) / w : size;
    g.drawImage(
        img,
        (i % cols) * w,
        Math.floor(i / cols) * h,
        w,
        h,
        x - size / 2,
        y - height / 2,
        size,
        height,
    );
}
function defense(
    g: Pen,
    x: number,
    title: string,
    value: number,
    color: string,
) {
    pill(g, x - 74, 423, 148, 68, 15, '#e8f6f4');
    label(g, title + '  ' + value, x, 443, 16, color);
    label(
        g,
        '约减伤 ' + Math.round((value * 100) / (100 + value)) + '%',
        x,
        470,
        14,
        MUTED,
    );
}
function eliteGuide(g: Pen) {
    label(
        g,
        '第 ' + ELITES.firstWave + ' 波起，部分近战精英获得特殊招式',
        195,
        156,
        15,
        INK,
    );
    for (const [i, key] of ELITES.rotation.entries()) {
        const move = ELITES.moves[key],
            y = 232 + 129 * i;
        pill(g, 26, y - 57, 338, 115, 20, PAPER);
        pill(g, 38, y - 44, 88, 88, 18, INK);
        const zone = (x: number, r: number) => {
            g.fillStyle = '#c65c56';
            g.strokeStyle = '#ffdb94';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
        };
        if (key === 'quake') zone(82, 30);
        if (key === 'twin') {
            zone(62, 16);
            zone(102, 16);
        }
        if (key === 'rush') {
            pill(g, 47, y - 4, 52, 8, 4, '#ffdb94');
            zone(100, 16);
            label(g, '›', 69, y - 2, 26, INK);
        }
        label(g, move.name, 170, y - 28, 20, INK);
        label(g, '预警 ' + move.warning / 1000 + ' 秒', 278, y - 28, 14, TEAL);
        label(g, move.hint, 242, y + 3, 17, INK);
        label(
            g,
            '范围半径 ' +
                move.radius +
                '   ·   间隔 ' +
                move.interval / 1000 +
                ' 秒',
            242,
            y + 31,
            13,
            MUTED,
        );
    }
    label(
        g,
        '防御沿用原怪物，额外生命加成 ' +
            Math.round(ELITES.healthScale / 100 - 100) +
            '%',
        195,
        582,
        14,
        MUTED,
    );
}

export class Bestiary {
    private page = 0;
    private selected = 0;
    touch(x: number, y: number): 'close' | undefined {
        if (Math.abs(x - 348) <= 24 && Math.abs(y - 43) <= 24) return 'close';
        let page = this.page;
        if (Math.abs(y - 103) <= 23)
            for (let i = 0; i < TABS.length; i++)
                if (Math.abs(x - 66 - i * 86) <= 41) page = i;
        if (Math.abs(y - 643) <= 25) {
            if (Math.abs(x - 86) <= 60)
                page = (page + TABS.length - 1) % TABS.length;
            if (Math.abs(x - 304) <= 60) page = (page + 1) % TABS.length;
        }
        if (page !== this.page) {
            this.page = page;
            this.selected = 0;
            return;
        }
        const cards = PAGES[page];
        if (!cards) return;
        for (let i = 0; i < cards.length; i++)
            if (Math.abs(x - X(i)) <= 52 && Math.abs(y - Y(i)) <= 45)
                this.selected = i;
    }
    draw(g: Pen, images: Atlas) {
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(9,43,58,.72)';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 10, 6, 370, 681, 26, '#e0f5ee');
        label(g, '怪物图鉴', 84, 43, 22, INK);
        label(g, '晨曦谷冒险手册', 232, 43, 14, TEAL);
        pill(g, 326, 21, 44, 44, 15, PAPER);
        label(g, '×', 348, 43, 24, INK);
        for (const [i, name] of TABS.entries()) {
            const x = 66 + i * 86,
                on = i === this.page;
            pill(g, x - 40, 81, 80, 44, 16, on ? TEAL : PAPER);
            label(g, name, x, 103, 16, on ? PAPER : INK);
        }
        if (this.page === 3) eliteGuide(g);
        else this.drawEntries(g, images);
        for (const [x, text] of [
            [86, '上一页'],
            [304, '下一页'],
        ] as const) {
            pill(g, x - 60, 619, 120, 48, 18, TEAL);
            label(g, text, x, 643, 16, PAPER);
        }
        label(g, this.page + 1 + ' / ' + TABS.length, 195, 643, 16, INK);
        g.restore();
    }
    private drawEntries(g: Pen, images: Atlas) {
        const cards = PAGES[this.page];
        for (const [i, entry] of cards.entries()) {
            const x = X(i),
                y = Y(i),
                on = i === this.selected;
            pill(g, x - 52, y - 45, 104, 90, 16, on ? GOLD : PAPER);
            if (on) pill(g, x - 48, y - 41, 96, 82, 13, '#fff5cf');
            portrait(g, images, entry.art, x, y - 11, 63);
            label(g, entry.stats.name, x, y + 27, 14, INK, 94);
        }
        if (this.page === 1) {
            const attack = W.attacks[W.leaders[this.selected]];
            pill(g, 27, 241, 336, 80, 17, INK);
            label(
                g,
                '预警 ' +
                    attack.warning / 1000 +
                    ' 秒   ·   半径 ' +
                    attack.radius,
                195,
                265,
                17,
                GOLD,
            );
            label(
                g,
                '生命降至 ' +
                    W.rage.hpThreshold / 100 +
                    '% 后攻击加快，半径增加 ' +
                    W.rage.radiusBonus,
                195,
                296,
                14,
                PAPER,
            );
        }
        const { stats: s, area, hint } = cards[this.selected];
        pill(g, 25, 337, 340, 266, 20, PAPER);
        label(g, s.name, 114, 365, 21, INK);
        pill(g, 204, 348, 141, 34, 14, '#d8f6ee');
        label(g, area, 275, 365, 15, TEAL);
        label(g, hint, 195, 402, 15, INK, 312);
        defense(g, 116, '物理防御', s.physical, '#a34f26');
        defense(g, 274, '元素防御', s.elemental, '#6053aa');
        const dual = this.page === 2 && this.selected === 5;
        if (dual) {
            const blue = W.regions[6].alternate;
            portrait(g, images, ['region_forms', 24, 4, 7], 68, 548, 68);
            label(g, '半血后加速 · 改用物理攻击', 223, 529, 16, TEAL);
            label(
                g,
                '蓝盾物防 ' +
                    blue.physical +
                    '   ·   元素防御 ' +
                    blue.elemental,
                223,
                565,
                14,
                INK,
            );
        } else {
            pill(g, 43, 506, 304, 42, 15, INK);
            const type =
                s.physical === s.elemental
                    ? '物理、元素均可'
                    : s.physical < s.elemental
                      ? '优先物理攻击'
                      : '优先元素攻击';
            label(g, type, 195, 527, 17, GOLD);
            label(
                g,
                '基础攻击 ' + s.attack + '   ·   防御越高，对应伤害越低',
                195,
                574,
                14,
                MUTED,
            );
        }
    }
}
