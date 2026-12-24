import type { Enemy } from '../shared/waves.ts';
import { WAVES } from '../configs/waves.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const themes = {
    king: {
        glow: '#ffb13b',
        gem: '#ff4f4a',
        shape: 5,
        title: '震地',
        hint: '跑出大圈',
    },
    elder: {
        glow: '#67ecff',
        gem: '#237efc',
        shape: 6,
        title: '裂地',
        hint: '横穿石阵',
    },
    queen: {
        glow: '#ffacff',
        gem: '#b545fc',
        shape: 4,
        title: '星落',
        hint: '走出星圈',
    },
};
const style = (e: Enemy) =>
    e.kind === 'elder' ? themes.elder : e.kind === 'queen' ? themes.queen : themes.king;

function star(g: Pen, x: number, y: number, r: number, n: number) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
        const angle = (i * Math.PI) / n - Math.PI / 2;
        const d = i % 2 ? r * 0.41 : r;
        g.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
    }
    g.closePath();
    g.fill();
}
export function drawBossAura(g: Pen, e: Enemy, time: number, lift = 0) {
    const theme = style(e);
    const t = time * 0.001;
    g.save();
    g.translate(e.x, e.y - lift);
    const count = e.enraged ? 5 : 3;
    g.shadowColor = theme.glow;
    g.shadowBlur = e.warning ? 0 : 4;
    for (let i = 0; i < count; i++) {
        const a = (TAU * i) / count + t * (e.enraged ? 1.8 : 0.8);
        const x = 52 * Math.cos(a),
            y = 41 * Math.sin(a) - 13;
        if (e.warning && Math.abs(x)<32) continue;
        const r = (e.warning?3:4) + Math.cos(t * 4 + i);
        g.fillStyle = theme.gem;
        star(g, x, y, r + 2, theme.shape);
        g.fillStyle = '#fff8d5';
        star(g, x, y, r, theme.shape);
    }
    g.restore();
}

function dashLine(g:Pen,e:Enemy,mark:NonNullable<Enemy['warning']>,r:number){
    if (e.affix === 'rush' && mark.type === 'dash') {
        // 虚线仅指向当前终点，冲锋遇阻收短后不保留原路径。
        const distance = Math.hypot(mark.x - e.x, mark.y - e.y);
        g.save();
        g.translate(e.x, e.y);
        g.rotate(Math.atan2(mark.y - e.y, mark.x - e.x));
        g.beginPath();
        for (let x = 27; x < distance - r; x += 10) {
            g.moveTo(x, 0);
            g.lineTo(Math.min(distance - r, x + 5), 0);
        }
        g.strokeStyle='#fff4bf';
        g.lineWidth=4.8;
        g.stroke();
        g.strokeStyle = '#c63121';
        g.lineWidth = 2.6;
        g.stroke();
        for (let x = distance - r - 8; x > 23; x -= 30) {
            g.beginPath();
            g.moveTo(x - 5, -4);
            g.lineTo(x, 0);
            g.lineTo(x - 5, 4);
            g.lineWidth = 5;
            g.strokeStyle = '#fff1af';
            g.stroke();
            g.lineWidth = 2.6;
            g.strokeStyle = '#de331f';
            g.stroke();
        }
        g.restore();
    }
}
 
// 轮廓始终标记最终判定半径，内环显示蓄力进度。不可通过色差才能分辨。
export function drawBossWarning(g: Pen, e: Enemy) {
    const mark = e.warning;
    if (!mark) return;
    const progress = 1 - mark.left / mark.total,
        r = mark.radius;
    const disk = (x: number, y: number) => {
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fillStyle = '#ff41283e';
        g.fill();
        g.strokeStyle = '#a41614';
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = '#ffe699';
        g.lineWidth = 1;
        g.stroke();
        g.beginPath();
        g.arc(x, y, r * progress, 0, TAU);
        g.fillStyle = '#f8281455';
        g.fill();
        g.strokeStyle = '#fff3d9';
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = '#fff1a0';
        star(g, x, y, 9, style(e).shape);
        // 同步的双星脉冲、精英震地的三道向内重锤纹均收在红边之内。
        if(e.affix==='twin'||e.affix==='quake'){
            g.save();
            g.translate(x,y);
            g.lineJoin='round';
            const twin=e.affix==='twin';
            const pulse=twin?Math.sin(progress*TAU*3):0;
            const range=twin?r-9+pulse*2:r-10-progress*8;
            const count=twin?4:3;
            g.strokeStyle=twin?'#fff2fb':'#ffe4a1';
            g.lineWidth=twin?2.4+.85*pulse:2.4;
            for(let i=0;i<count;i++){
                g.rotate(TAU/count);
                if(twin){
                    g.beginPath();g.arc(0,0,range,-.46,.46);g.stroke();
                    g.fillStyle='#fffad5';star(g,range,0,4+pulse,4);
                }else{
                    g.beginPath();g.moveTo(-12,range);g.lineTo(-4,range-1);
                    g.lineTo(0,range-6);g.lineTo(4,range-1);g.lineTo(12,range);
                    g.moveTo(-6,range-10);g.lineTo(6,range-10);
                    g.moveTo(0,range-10);g.lineTo(0,range-17);
                    g.stroke();
                }
            }
            g.restore();
        }
    };
    g.save();
    dashLine(g,e,mark,r);
    disk(mark.x, mark.y);
    for (const p of mark.extras ?? []) disk(p.x, p.y);
    g.restore();
}
// 先绘制地面，再在队友、技能与巨大首领上方补边。进度与高亮只取锁定快照。
export function warningRim(g: Pen, e: Enemy, p: { x: number; y: number }, dense=false) {
    const mark = e.warning!;
    const r = mark.radius;
    g.save();
    if(dense)dashLine(g,e,mark,r);
    for (let i = -1; i < (mark.extras?.length ?? 0); i++) {
        const q = i < 0 ? mark : mark.extras![i];
        if (e.boss || e.affix) {
            g.beginPath();
            g.arc(q.x, q.y, r, 0, TAU);
            if(dense){g.strokeStyle='#fff3bb';g.lineWidth=5;g.stroke()}
            g.strokeStyle = '#aa1818';
            g.lineWidth = dense?3.4:1.7;
            g.stroke();
            g.strokeStyle = '#ffe699';
            g.lineWidth = 0.68;
            g.stroke();
        }
        if (Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
        g.beginPath();
        g.arc(
            q.x,
            q.y,
            r,
            -Math.PI / 2,
            -Math.PI / 2 + TAU * Math.min(1, Math.max(0, 1 - mark.left / mark.total)),
        );
        g.lineCap = 'round';
        g.lineWidth = 5;
        g.strokeStyle = '#ae3135';
        g.stroke();
        g.lineWidth = 2.5;
        g.strokeStyle = mark.left < 400 ? '#fff' : '#ffdc65';
        g.stroke();
    }
    g.restore();
}
export function drawBossHud(g: Pen, enemies: readonly Enemy[]) {
    const e = enemies.find((e) => e.boss && e.hp > 0);
    if (!e) return;
    const theme = style(e),
        spec = WAVES.monsters[e.kind];
    const pct = Math.max(0, Math.min(1, e.hp / e.max));
    // 网页和小游戏共用冒险标题与躲避提示，血条只占两者之间的一行。
    g.save();
    g.translate(211, 72);
    g.fillStyle = '#132e42eb';
    g.strokeStyle = theme.glow;
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(-101, -12, 202, 24, 10);
    g.fill();
    g.stroke();
    g.textAlign = 'left';
    g.font = 'bold 12px system-ui';
    g.fillStyle = theme.glow;
    g.fillText(e.enraged ? '狂暴' : '首领', -92, 2);
    g.fillStyle = 'white';
    g.fillText('物防 ' + spec.physical + '   元素防 ' + spec.elemental, -53, 2);
    g.textAlign = 'right';
    g.fillText(Math.ceil(pct * 100) + '%', 92, 2);
    g.fillStyle = '#112131';
    g.fillRect(-92, 5, 184, 4);
    const bar = g.createLinearGradient(-92, 0, 92, 0);
    bar.addColorStop(0, theme.gem);
    bar.addColorStop(1, theme.glow);
    g.fillStyle = bar;
    g.fillRect(-92, 5, 184 * pct, 4);
    g.fillStyle = 'white';
    g.fillRect(-1, 4, 2, 6);
    g.restore();
}
