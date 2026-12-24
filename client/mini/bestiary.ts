import { fungus } from '../poisonArt.ts';
import { hasPoses, poseTile } from '../monsterArt.ts';
import { WAVES as W } from '../../configs/waves.ts';
import { RANGED } from '../../configs/ranged.ts';
import { ELITES } from '../../configs/elites.ts';
import { BIOMES } from '../../shared/world.ts';
import { label, pill } from './hud.ts';
import { RegionTrial } from './regionTrial.ts';
import { regionPortrait } from './regionPortrait.ts';
import { GuideDrill } from './guideDrill.ts';
import { drawBossWarning } from '../boss.ts';
import type { Enemy } from '../../shared/waves.ts';
import { eliteWarning } from '../eliteStrike.ts';
import { drawField } from './field.ts';
type Pen = CanvasRenderingContext2D;
type Atlas = Record<string, HTMLImageElement>;
type Stats = {
    name: string;
    physical: number;
    elemental: number;
    attack: number;
};
type Entry = { stats: Stats; area: string; hint: string };
const INK = '#134942',
    PAPER = '#fff6df',
    TEAL = '#027365';
function diagram(g: Pen, images: Atlas, i: number, x: number, y: number, w: number, h: number, boss = false) {
    const key = ELITES.guide[i], m = ELITES.moves[key];
    const a = images.bosses, u = a.width / 3, tile = boss ? i : [3,4,5,4,3][i];
    g.save();
    pill(g, x, y, w, h, 18, '#c8db7c');
    g.clip();
    const field = images.meadow;
    g.drawImage(field, 0, .34*field.height, field.width, .32*field.height, x, y, w, h);
    g.translate(x+w*(boss || i === 4 ? .5 : .28), y+h*(boss ? .56 : .5));
    if (!boss) {
        // 前三招展示锁定落点。后两招保留扇区缺口与内圈留白。
        const z = h / (i === 4 ? 310 : 224);
        g.scale(z, z);
        const point = {x:i>=3 ? 0 : 138, y:i===1 ? -47 : 0};
        const warning = {...point, type:m.type, heading:0, radius:m.radius,
            left:305, total:m.warning, extras:i===1 ? [{x:138,y:47}] : undefined};
        if (!eliteWarning(g, warning)) drawBossWarning(g,{x:0,y:0,affix:key,warning} as Enemy);
        g.scale(1/z,1/z);
    }
    const side = h*(boss ? 1 : i===4 ? .44 : .68);
    g.fillStyle = '#57330760';
    g.beginPath();
    g.ellipse(0,side*.28,side*.38,side*.09,0,0,Math.PI*2);
    g.fill();
    if (tile >= 4) g.scale(-1,1);
    g.drawImage(a,tile%3*u,Math.floor(tile/3)*u,u,u,-side*.5,-side*.59,side,side);
    g.restore();
}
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
const SHOOTERS = ['bean', 'bat'] as const;
const COMMON = ['jelly', 'sprinter', 'shell', 'spark', 'ram', 'guard'] as const;
const PAGES: Entry[][] = [
    [
        ...COMMON.map((kind) => ({
            stats: W.monsters[kind],
            area: '普通怪潮',
            hint: TIPS[kind],
        })),
        ...SHOOTERS.map((k) => ({
            stats: RANGED[k],
            area: '第 ' + RANGED.firstWave[k] + ' 波起',
            hint:
                k === 'bean'
                    ? '种子直射，向侧面躲开'
                    : '扇形三连，留意两侧月牙',
        })),
    ],
    W.leaders.map((kind, i) => ({
        stats: W.monsters[kind],
        area: '第 ' + (i + 1) * W.bossEvery + ' 波首现',
        hint: TIPS[kind],
    })),
    W.regions.flatMap((t, i) =>
        t
            ? [
                  {
                      stats: { ...W.monsters[t.kind], ...t },
                      area: BIOMES[i].name,
                      hint: t.hint,
                  },
              ]
            : [],
    ),
];

const BOSS_TIPS = ['走出重砸圈', '横移避开裂地', '穿过星落间隙'];
const X = (i: number) => 85 + (i % 3) * 110;
const Y = (i: number) => 209 + Math.floor(i / 3) * 121;
function button(
    g: Pen,
    x: number,
    y: number,
    w: number,
    h: number,
    on: boolean,
) {
    const c = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    c.addColorStop(0, on ? '#5fd6bd' : '#fffdf6');
    c.addColorStop(1, on ? '#00786c' : '#f5dfb5');
    pill(g, x - w / 2, y - h / 2 + 3, w, h, h / 2, on ? '#065f53' : '#c6a572');
    pill(g, x - w / 2, y - h / 2, w, h, h / 2, PAPER);
    g.fillStyle = c;
    g.fill();
    g.strokeStyle = on ? '#82e6d1' : 'white';
    g.lineWidth = 1;
    g.stroke();
}
function frame(g: Pen, x: number, y: number, w: number, h: number, on = false) {
    pill(g, x - 2, y - 1, w + 4, h + 5, 21, on ? '#e59e25' : '#cfb48c');
    pill(g, x - 2, y - 3, w + 4, h + 5, 21, on ? '#ffcf45' : '#fffefa');
    pill(g, x, y, w, h, 19, on ? '#fff0af' : PAPER);
}
function portrait(g:Pen, images:Atlas, index:number,x:number,y:number,w:number,h:number) {
    const field = images.meadow;
    const size = Math.min(w,h)*.94;
    const cx=x+w/2,cy=y+h/2-(w>140 && index>=6?14:0);
    if(field?.width)g.drawImage(field,field.width*.26,field.height*.42,field.width*.47,field.height*.27,x,y,w,h);
    g.fillStyle='#41332f45';
    g.beginPath();g.ellipse(cx,cy+size*.36,size*.31,size*.068,0,0,Math.PI*2);g.fill();
    if(index>=6)poseTile(g,images.ranged,index-6,cx,cy,size);
    else if(!index)g.drawImage(images.jelly_faces,0,0,192,174,cx-size*.5,cy-size*.46,size,size*.91);
    else{
        const u=images.creatures.width/3, v=images.creatures.height/2;
        g.drawImage(images.creatures,(index-1)%3*u,Math.floor((index-1)/3)*v,u,v,cx-size*.5,cy-size*.5,size,size);
    }
}
function picture(
    g: Pen,
    a: HTMLImageElement,
    source: number[],
    x: number,
    y: number,
    w: number,
    h: number,
    images?: Atlas,
    index = -1,
) {
    g.save();
    pill(g, x, y, w, h, 18, PAPER);
    g.clip();
    if(images && index>=0 && hasPoses(images.ranged)){
        portrait(g,images,index,x,y,w,h);
        g.restore();
        return;
    }
    const k = a.width / 960;
    g.drawImage(
        a,
        source[0] * k + 1,
        source[1] * k + 1,
        source[2] * k - 2,
        source[3] * k - 2,
        x,
        y,
        w,
        h,
    );
    g.restore();
}
const ORDER = [0, 1, 6, 2, 3, 4, 7, 5];
function slot(page: number, i: number) {
    return page === 0
        ? {
              x: 72 + 82 * (i % 4),
              y: 209 + 121 * Math.floor(i / 4),
              index: ORDER[i],
              width: 76,
          }
        : { x: X(i), y: Y(i), index: i, width: 100 };
}
function tile(page: number, i: number) {
    if (page === 0 && i >= 6) return [320 + (i - 6) * 132, 1200, 130, 130];
    return [
        (page === 2 ? 480 : 0) + (i % 3) * 160,
        504 + Math.floor(i / 3) * 160,
        160,
        160,
    ];
}
function stats(g: Pen, s: Stats, y: number) {
    for (const [x, name, v, bg, ink] of [
        [117, '物理防御', s.physical, '#d3ecff', '#185387'],
        [273, '元素防御', s.elemental, '#efdcff', '#693795'],
    ] as const) {
        pill(g, x - 74, y - 15, 148, 30, 15, bg);
        label(g, name + '  ' + v, x, y, 15, ink);
    }
}
function details(g: Pen, entry: Entry, y: number, dual: boolean) {
    const s = entry.stats;
    stats(g, s, y);
    for (const [x, v] of [
        [117, s.physical],
        [273, s.elemental],
    ]) {
        label(
            g,
            '约减伤 ' + Math.round((v * 100) / (100 + v)) + '%',
            x,
            y + 32,
            14,
            INK,
        );
    }
    label(
        g,
        '基础攻击 ' +
            s.attack +
            '   ·   ' +
            (dual
                ? '紫盾用元素，蓝盾用物理'
                : s.physical === s.elemental
                  ? '物理、元素均可'
                  : s.physical < s.elemental
                    ? '优先物理攻击'
                    : '优先元素攻击'),
        195,
        y + 65,
        16,
        TEAL,
    );
}

// 只在练习结算展示上一击的范围。坐标与战斗判定一致，避免把残影当作下一次预警。
function review(g: Pen, d: GuideDrill) {
    const mark = d.target;
    if (!mark && !d.shooter) return;
    const p = d.battle.player;
    g.save();
    g.translate(195 - p.x, 345 - p.y);
    if (d.shooter && d.fired) {
        const spec = RANGED[d.shooter],
            dist = (spec.velocity * d.flightMs) / 1000;
        g.strokeStyle = '#b74a31';
        g.lineWidth = 3;
        for (const offset of spec.spread) {
            const { x, y, angle } = d.launch;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(
                x + dist * Math.cos(angle + offset),
                y + dist * Math.sin(angle + offset),
            );
            g.stroke();
        }
    }
    if (mark && !eliteWarning(g, mark))
        for (let i = -1; i < (mark.extras?.length ?? 0); i++) {
            const q = i < 0 ? mark : mark.extras![i];
            const inside =
                d.hit && Math.hypot(p.x - q.x, p.y - q.y) <= mark.radius;
            g.beginPath();
            g.arc(q.x, q.y, mark.radius, 0, Math.PI * 2);
            g.fillStyle = inside
                ? 'rgba(227,60,32,.22)'
                : 'rgba(223,79,33,.09)';
            g.fill();
            g.lineWidth = inside ? 4 : 2;
            g.strokeStyle = inside ? '#ba342a' : 'rgba(170,63,37,.76)';
            g.stroke();
        }
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(d.initial.x, d.initial.y);
    for (let i = 1; i < d.samples; i++)
        g.lineTo(d.trail[i * 2], d.trail[i * 2 + 1]);
    g.lineWidth = 7;
    g.strokeStyle = '#18605e';
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#fff';
    g.stroke();
    g.beginPath();
    g.arc(p.x, p.y, 6, 0, 2 * Math.PI);
    g.fillStyle = d.hit ? '#c64429' : '#08816c';
    g.fill();
    g.stroke();
    g.restore();
}

export class Bestiary {
    private venom=false;
    private page = 0;
    private selected = 0;
    private expanded = false;
    drill?: GuideDrill | RegionTrial;
    get regionPage() {
        return this.page === 2;
    }
    get regionTrial() {
        return this.drill instanceof RegionTrial ? this.drill : undefined;
    }
    touch(x: number, y: number, mage = false, id = 0): 'close' | undefined {
        if (this.drill?.held) return;
        if (Math.abs(x - 342) <= 24 && Math.abs(y - 47) <= 25) return 'close';
        let page = this.page;
        if (Math.abs(y - 108) <= 23)
            for (let i = 0; i < 4; i++) {
                if (Math.abs(x - 72 - i * 82) <= 42) page = i;
            }
        if (Math.abs(y - 628) <= 25) {
            if (Math.abs(x - 112) <= 54) page = (page + 3) % 4;
            if (Math.abs(x - 278) <= 54) page = (page + 1) % 4;
        }
        if (page !== this.page) {
            this.drill = undefined;
            this.venom=false;
            this.page = page;
            this.selected = 0;
            this.expanded = false;
            return;
        }
        if (this.drill instanceof RegionTrial) {
            if (x >= 43 && x <= 347 && y >= 190 && y <= 517)
                this.drill.begin(id, x, y);
            else if (Math.abs(y - 555) <= 24) {
                if (Math.abs(x - 94) <= 48) this.drill = undefined;
                else if (Math.abs(x - 195) <= 48 || Math.abs(x - 296) <= 48)
                    this.drill = new RegionTrial(this.selected + 1, x > 245);
            }
            return;
        }
        if (this.drill) {
            if (
                this.drill.manual &&
                x >= 43 &&
                x <= 347 &&
                y >= 193 &&
                y <= 532
            ) {
                this.drill.begin(id, x, y);
                return;
            }
            if (
                !this.drill.elite &&
                !this.drill.shooter &&
                Math.abs(y - 169) <= 22 &&
                Math.abs(x - 291) <= 57
            ) {
                const manual = this.drill.manual;
                this.drill = new GuideDrill(
                    this.drill.job,
                    false,
                    this.selected,
                    !this.drill.rage,
                );
                if (manual) this.drill.replay(true);
                return;
            }
            if (Math.abs(y - 560) <= 24) {
                if (Math.abs(x - 94) < 50) this.drill = undefined;
                else if (Math.abs(x - 195) < 50) this.drill.replay(true);
                else if (Math.abs(x - 296) < 50) this.drill.replay();
            }
            return;
        }
        if(this.venom){this.venom=false;return}
        if(!this.expanded&&this.page===0&&x>=39&&x<=162&&y>=562&&y<=599){
            this.venom=true;return;
        }
        if (this.expanded) {
            if (
                this.page === 2 &&
                x >= 117 &&
                x <= 273 &&
                y >= 153 &&
                y <= 309
            ) {
                this.drill = new RegionTrial(this.selected + 1, mage);
                return;
            }
            const shooter =
                this.page === 0 ? SHOOTERS[this.selected - 6] : undefined;
            if (
                (this.page % 2 || shooter) &&
                x >= 46 &&
                x <= 344 &&
                y >= 153 &&
                y <= 309
            ) {
                this.drill = new GuideDrill(
                    mage ? '法师' : '剑士',
                    this.page === 3,
                    shooter ? this.selected - 6 : this.selected,
                    false,
                    shooter,
                );
                return;
            }
            this.expanded = false;
            return;
        }
        if (this.page % 2) {
            const elite = this.page === 3;
            for (let i = 0; i < (elite ? ELITES.guide.length : 3); i++)
                if (
                    Math.abs(y - (elite ? 201 + i * 76 : 222 + i * 127)) < (elite ? 36 : 60) &&
                    Math.abs(x - 195) < 163
                ) {
                    this.selected = i;
                    this.expanded = true;
                }
        } else {
            for (let i = 0; i < PAGES[this.page].length; i++) {
                const cell = slot(this.page, i);
                if (
                    Math.abs(x - cell.x) <= cell.width / 2 + 3 &&
                    Math.abs(y - cell.y) <= 58
                ) {
                    this.selected = cell.index;
                    return;
                }
            }
            if (Math.abs(x - 195) < 164 && y >= 404 && y <= 599)
                this.expanded = true;
        }
    }
    draw(g: Pen, images: Atlas) {
        const a = images.guide_book;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(9,43,58,.36)';
        g.fillRect(-1000, -1000, 2390, 2693);
        // 页眉和页脚只保留书本轮廓，安全区外继续显示玩家所在战区。
        g.save();
        g.beginPath();
        g.moveTo(20, 603);
        g.lineTo(20, 84);
        g.quadraticCurveTo(8, 74, 21, 67);
        g.quadraticCurveTo(22, 31, 56, 30);
        g.lineTo(55, 20);
        g.lineTo(101, 6);
        g.quadraticCurveTo(112, 5, 116, 19);
        g.lineTo(134, 17);
        g.lineTo(132, 28);
        g.quadraticCurveTo(195, 6, 263, 29);
        g.quadraticCurveTo(295, 24, 314, 31);
        g.quadraticCurveTo(368, 17, 370, 63);
        g.lineTo(370, 623);
        g.quadraticCurveTo(370, 658, 336, 658);
        g.lineTo(305, 658);
        g.lineTo(284, 665);
        g.lineTo(102, 665);
        g.lineTo(81, 658);
        g.lineTo(55, 658);
        g.quadraticCurveTo(20, 658, 20, 624);
        g.closePath();
        g.clip();
        g.fillStyle = '#faedd7';
        g.fillRect(18, 0, 354, 665);
        const k = a.width / 960;
        g.drawImage(a, 0, 0, 940 * k, 274 * k, 0, -30, 390, 116);
        g.drawImage(a, 0, 280 * k, 940 * k, 222 * k, 0, 601, 390, 92);
        for (const x of [20, 359]) {
            const edge = g.createLinearGradient(x, 0, x + 11, 0);
            edge.addColorStop(0, x === 20 ? '#04716f' : '#f8e8cf');
            edge.addColorStop(0.36, '#31ab96');
            edge.addColorStop(0.72, '#05827a');
            edge.addColorStop(1, x === 20 ? '#f8e8cf' : '#03655f');
            g.fillStyle = edge;
            g.fillRect(x, 86, 11, 515);
        }
        g.restore();
        pill(g, 166, 611, 58, 32, 16, '#f9ead3');
        label(g, this.page + 1 + ' / 4', 195, 627, 18, INK);
        for (const [i, name] of TABS.entries()) {
            const x = 72 + i * 82,
                on = i === this.page;
            button(g, x, 108, 77, 37, on);
            if (on) label(g, '★', x - 23, 108, 17, '#ffcf3a');
            label(g, name, x + (on ? 9 : 0), 108, 17, on ? '#ffffff' : INK);
        }
        if (this.drill instanceof RegionTrial) this.drill.draw(g, images);
        else if (this.drill) this.showDrill(g, images, this.drill);
        else if(this.venom){
            frame(g,35,144,320,444);
            if(hasPoses(images.ranged))poseTile(g,images.ranged,2,195,233,159);
            else fungus(g,195,238,1.95);
            label(g,'毒菇投手',195,337,23,INK);
            label(g,'第 16 波起  ·  毒池持续 6 秒',195,372,16,TEAL);
            for(const [i,line] of [
                '看见红圈就移开，毒瓶不会追人',
                '抬瓶 0.8 秒，打断起手可取消投掷',
                '每秒叠 1 层，最多 5 层，伤害逐层加深',
                '每层少回 10%，移出毒池立即停止掉血',
                '离开后每秒消退 1 层',
            ].entries())label(g,line,195,411+i*27,15,INK,298);
            label(g,'轻触返回',195,562,15,TEAL);
        }
        else if (this.expanded) this.detail(g, images);
        else if (this.page % 2) this.rows(g, images);
        else this.grid(g, a, images);
        g.restore();
    }
    private grid(g: Pen, a: HTMLImageElement, images: Atlas) {
        const cards = PAGES[this.page];
        for (let n = 0; n < cards.length; n++) {
            const { x, y, index: i, width: w } = slot(this.page, n),
                on = i === this.selected;
            frame(g, x - w / 2, y - 55, w, 110, on);
            if (this.page !== 2 || !regionPortrait(g, images, i, x - w / 2 + 2, y - 53, w - 4, 81)) picture(
                g,
                a,
                tile(this.page, i),
                x - w / 2 + 2,
                y - 53,
                w - 4,
                this.page === 0 ? 76 : 85,
                images, this.page===0?i:-1,
            );
            label(g, cards[i].stats.name, x, y + 40, 14, INK, w - 4);
            if (on) label(g, '✦', x + w / 2 - 12, y - 42, 22, '#ffdb46');
        }
        const e = cards[this.selected];
        frame(g, 33, 403, 324, 193);
        if (this.page !== 2 || !regionPortrait(g, images, this.selected, 49, 406, 117, 117))
            picture(g, a, tile(this.page, this.selected), 49, 406, 117, 117, images, this.page === 0 ? this.selected : -1);
        label(g, e.stats.name, 269, 429, 20, INK);
        pill(g, 204, 446, 130, 27, 14, '#ffe2a2');
        label(g, e.area, 269, 460, 14, '#78521d');
        const [first, second] = e.hint.split('，');
        label(g, first, 269, 490, 14, INK, 158);
        label(g, second || '', 269, 511, 14, INK, 158);
        stats(g, e.stats, 546);
        if(this.page===0){
            pill(g,41,562,119,32,15,'#60407d');
            if(hasPoses(images.ranged))poseTile(g,images.ranged,2,61,578,31);
            else fungus(g,61,580,.36);
            label(g,'毒菇投手 ›',113,579,14,'#fbffd8');
            label(g,this.selected>=6?'弹道与走位练习 ›':'减伤与攻击建议 ›',253,580,14,TEAL);
            return;
        }
        const blue = W.regions[6].alternate;
        label(
            g,
            this.page === 2 && this.selected === 5
                ? '蓝盾物防 ' +
                      blue.physical +
                      ' · 元素防御 ' +
                      blue.elemental +
                      '   详情 ›'
                : this.page === 0 && this.selected >= 6
                  ? '查看弹道与走位练习  ›'
                  : '查看减伤与攻击建议  ›',
            195,
            580,
            14,
            TEAL,
        );
    }
    private rows(g: Pen, images: Atlas) {
        const a = images.guide_book;
        const elite = this.page === 3;
        label(
            g,
            elite
                ? '出生区第 ' + ELITES.firstWave + ' 波起，外圈首波就可能出现'
                : '每 ' + W.bossEvery + ' 波迎战首领  ·  点卡片看详情',
            195,
            148,
            14,
            INK,
            320,
        );
        for (let i = 0; i < (elite ? ELITES.guide.length : 3); i++) {
            if (elite) {
                const y = 201 + i * 76;
                const m = ELITES.moves[ELITES.guide[i]];
                frame(g, 34, y - 35, 322, 70);
                diagram(g, images, i, 39, y - 31, 106, 62);
                label(g, m.name, 207, y - 13, 17, INK);
                label(g, m.warning / 1000 + ' 秒', 301, y - 13, 14, TEAL);
                label(g, m.hint, 246, y + 13, 15, INK, 188);
                continue;
            }
            const y = 222 + i * 127,
                e = PAGES[1][i],
                m = ELITES.moves[ELITES.guide[i]];
            frame(g, 34, y - 58, 322, 116);
            diagram(g, images, i, 36, y - 56, 184, 112, true);
            const fade = g.createLinearGradient(193, 0, 220, 0);
            fade.addColorStop(0, 'rgba(255,246,223,0)');
            fade.addColorStop(1, PAPER);
            g.fillStyle = fade;
            g.fillRect(193, y - 56, 28, 112);
            label(g, elite ? m.name : e.stats.name, 282, y - 30, 21, INK);
            pill(g, 219, y - 11, 126, 26, 13, '#ffe5ac');
            label(
                g,
                elite ? '预警 ' + m.warning / 1000 + ' 秒' : e.area,
                282,
                y + 2,
                14,
                '#79501a',
            );
            label(g, elite ? m.hint : BOSS_TIPS[i], 282, y + 33, 15, INK, 131);
        }
        pill(g, 35, 545, 320, 51, 22, '#e2efd3');
        picture(g, a, [0, 1200, 306, 130], 35, 541, 125, 54);
        label(
            g,
            elite
                ? '精英生命 +' +
                      Math.round(ELITES.healthScale / 100 - 100) +
                      '%  ·  点卡看详情'
                : '生命降至 ' + W.rage.hpThreshold / 100 + '% 后狂暴',
            255,
            571,
            16,
            INK,
            188,
        );
    }
    private showDrill(g: Pen, images: Atlas, d: GuideDrill) {
        frame(g, 35, 148, 320, 440);
        if (d.elite || d.shooter)
            label(
                g,
                d.name + (d.manual ? '  ·  走位练习' : '  ·  走位演示'),
                195,
                171,
                19,
                INK,
            );
        else {
            label(
                g,
                d.name + ' · ' + (d.rage ? '狂暴' : '常态'),
                141,
                170,
                18,
                d.rage ? '#a04625' : INK,
            );
            button(g, 291, 168, 104, 33, true);
            label(g, d.rage ? '切换常态' : '切换狂暴', 291, 168, 15, '#fff');
        }
        g.save();
        pill(g, 43, 193, 304, 245, 19, '#bddb8a');
        g.clip();
        const b = d.battle;
        // 固定镜头。横向躲避时，战斗视锥会剔除左侧草地，先铺同一张草纹。
        g.drawImage(images.turf, 43, 193, 304, 245);
        const wide = d.rage && d.index === 2;
        const scale = wide ? 0.69 : 0.76;
        const dx = (b.player.x - d.initial.x) * scale,
            dy = (b.player.y - d.initial.y) * scale;
        const follow = (v: number, limit: number) =>
            Math.sign(v) * Math.max(0, Math.abs(v) - limit);
        g.translate(
            (d.elite && d.index === 4 ? 224 : 198) - follow(dx, 99),
            (wide ? 315 : d.elite ? 324 : 309) - follow(dy, 68),
        );
        g.scale(scale, scale);
        g.translate(
            b.player.x - d.initial.x - 195,
            b.player.y - d.initial.y - 345,
        );
        drawField(g, b, images, b.timer);
        if (d.manual && d.resolved) review(g, d);
        g.restore();
        const status = d.resolved
            ? d.hit
                ? '受到伤害'
                : '成功避开'
            : d.shooter
              ? d.fired
                  ? '飞行中'
                  : '蓄力 ' +
                    ((RANGED[d.shooter].cast - d.elapsed) / 1000).toFixed(1) +
                    ' 秒'
              : '预警 ' + ((d.duration - d.elapsed) / 1000).toFixed(1) + ' 秒';
        if (d.manual) {
            const failed = d.resolved && d.hit;
            pill(g, 43, 446, 304, 82, 22, failed ? '#ffe1c8' : '#daf1e7');
            if (!d.resolved) {
                pill(g, 54, 453, 68, 68, 34, '#89c9bf');
                pill(g, 58, 457, 60, 60, 30, '#b9e5d8');
                button(
                    g,
                    88 + d.input.x * 18,
                    487 + d.input.y * 18,
                    34,
                    34,
                    true,
                );
            }
            const x = d.resolved ? 195 : 228;
            label(
                g,
                d.ready ? (d.elapsed ? '按住继续' : '按住拖动练习') : status,
                x,
                473,
                18,
                failed ? '#973d24' : TEAL,
            );
            label(
                g,
                d.resolved
                    ? d.feedback
                    : d.ready
                      ? '按下就开始倒计时'
                      : '松手停步，可再次拖动',
                x,
                504,
                14,
                INK,
                d.resolved ? 282 : 205,
            );
        } else {
            pill(g, 52, 451, 286, 35, 17, d.dodging ? '#ccf1df' : '#ffe1c8');
            label(
                g,
                (d.dodging ? '第二遍 · 走位' : '第一遍 · 原地') +
                    '   ' +
                    status,
                195,
                469,
                16,
                d.dodging ? TEAL : '#973d24',
            );
            label(
                g,
                d.dodging
                    ? d.direction
                    : d.shooter
                      ? '观察虚线，下一遍演示躲避'
                      : d.elite && d.index === 3 ? '观察红扇，下一遍演示侧移'
                      : '观察红圈，下一遍演示躲避',
                195,
                509,
                16,
                INK,
            );
        }
        button(g, 94, 560, 94, 40, false);
        label(g, '返回详情', 94, 560, 15, INK);
        button(g, 195, 560, 94, 40, true);
        label(g, d.manual ? '重新练习' : '我来练', 195, 560, 16, '#fff');
        button(g, 296, 560, 94, 40, false);
        label(g, d.manual ? '看演示' : '重新播放', 296, 560, 15, INK);
    }
    private detail(g: Pen, images: Atlas) {
        const a = images.guide_book;
        const i = this.selected,
            elite = this.page === 3,
            boss = this.page === 1,
            shooter = this.page === 0 ? SHOOTERS[i - 6] : undefined;
        const e = PAGES[this.page]?.[i],
            m = ELITES.moves[ELITES.guide[i]];
        pill(g, 25, 133, 340, 465, 22, '#f7e7cc');
        frame(g, 35, 144, 320, 444);
        if (elite || boss) diagram(g, images, i, 46, 153, 298, 156, boss);
        else if (this.page !== 2 || !regionPortrait(g, images, i, 117, 153, 156, 156, true))
            picture(g, a, tile(this.page, i), 117, 153, 156, 156, images, this.page === 0 ? i : -1);
        if (elite || boss || shooter || this.page === 2) {
            pill(g, 122, 265, 146, 38, 19, 'rgba(0,75,71,.91)');
            label(
                g,
                this.page === 2 ? '▶  地域试炼' : '▶  看走位演示',
                195,
                284,
                16,
                '#fff',
            );
        }
        label(g, elite ? m.name : e.stats.name, 195, 335, 22, INK);
        label(g, elite ? m.hint : e.hint, 195, 366, 15, TEAL, 305);
        if (elite) {
            label(g, '预警 ' + m.warning / 1000 + ' 秒', 195, 411, 19, INK);
            label(
                g,
                (m.type === 'ring' ? '内外半径 ' + m.inner + ' / ' :
                    m.type === 'sweep' ? '90° 扇形 · 半径 ' : '范围半径 ') +
                    m.radius +
                    '   ·   间隔 ' +
                    m.interval / 1000 +
                    ' 秒',
                195,
                451,
                17,
                INK,
            );
            label(
                g,
                '沿用原怪物双防，生命增加 ' +
                    Math.round(ELITES.healthScale / 100 - 100) +
                    '%',
                195,
                495,
                15,
                TEAL,
            );
        } else {
            if (boss) {
                const attack = W.attacks[W.leaders[i]];
                label(
                    g,
                    '预警 ' +
                        attack.warning / 1000 +
                        ' 秒   ·   半径 ' +
                        attack.radius,
                    195,
                    395,
                    15,
                    INK,
                );
                label(
                    g,
                    '狂暴后攻击加快，半径增加 ' + W.rage.radiusBonus,
                    195,
                    421,
                    14,
                    INK,
                );
            } else if (shooter) {
                const spec = RANGED[shooter];
                label(
                    g,
                    e.area +
                        ' · 蓄力 ' +
                        spec.cast / 1000 +
                        ' 秒 · ' +
                        spec.spread.length +
                        ' 枚',
                    195,
                    408,
                    15,
                    INK,
                );
            } else if (this.page === 2) {
                const t = W.regions[i + 1]!;
                label(
                    g,
                    e.area + ' · 地域额外经验 +' + t.xp,
                    195,
                    396,
                    15,
                    INK,
                );
                if (t.kind === 'guard') {
                    const blue = t.alternate;
                    label(
                        g,
                        '半血后加速 · 蓝盾物防 ' +
                            blue.physical +
                            ' · 元素防御 ' +
                            blue.elemental,
                        195,
                        420,
                        14,
                        INK,
                    );
                } else {
                    const spec =
                        'pattern' in t
                            ? '预警 ' +
                              t.pattern.warning / 1000 +
                              ' 秒 · 半径 ' +
                              t.pattern.radius +
                              ('followUp' in t ? ' · 连冲两次' : '')
                            : 'heal' in t
                              ? '半血回复 ' +
                                t.heal / 100 +
                                '% 最大生命 · 限一次'
                              : '远处移速提高 ' +
                                (t.burstSpeed - 10000) / 100 +
                                '%';
                    label(g, spec, 195, 420, 14, TEAL);
                }
            } else label(g, e.area, 195, 408, 16, INK);
            details(g, e, 457, this.page === 2 && i === 5);
        }
        button(g, 195, 562, 151, 36, true);
        label(g, '返回图鉴', 195, 562, 16, '#fff');
    }
}
