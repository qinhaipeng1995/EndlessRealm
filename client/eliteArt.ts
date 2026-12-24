import type { Affix } from '../configs/elites.ts';
import type { Enemy } from '../shared/waves.ts';

const CRESTS = {
    sweep: { rim: '#ffe794', shade: '#d86114', glyph: 'M-6 5Q-6-5 6-6Q-1-3-1 6Z' },
    ring: { rim: '#d9c6ff', shade: '#6625b8', glyph: 'M2-8L-6 1H-1L-2 8L6-2H1Z' },
    quake: {
        rim: '#ffbd59',
        shade: '#96351e',
        // 落锤与两侧裂开的地面。
        glyph: 'M-2-6H2V-2H5L0 3L-5-2H-2Z M-7 1L-3 2L-1 6L-4 4L-7 4Z M7 1L3 2L1 6L4 4L7 4Z',
    },
    twin: {
        rim: '#dfabff',
        shade: '#552991',
        glyph: 'M-2-7Q-1-2 3-1Q-1 0-2 5Q-3 0-7-1Q-3-2-2-7Z M4-1L5 2L7 3L5 4L4 7L3 4L1 3L3 2Z',
    },
    rush: {
        rim: '#6cf6fe',
        shade: '#07577d',
        glyph: 'M-7-5H-3L1 0L-3 5H-7L-3 0Z M0-5H4L8 0L4 5H0L4 0Z',
    },
};

// 小游戏没有 DOM 和 Path2D。五个图案各解析一次，沿用原网页轮廓。
const paths = new Map<Affix, (string | number)[]>();
export function crest(g: CanvasRenderingContext2D, key: Affix, x: number, y: number) {
    const style = CRESTS[key];
    if (!style) return;
    let tokens = paths.get(key);
    if (!tokens) {
        tokens = style.glyph.match(/[MHVLQZ]|-?\d+/g)!.map((v) => (isNaN(+v) ? v : +v));
        paths.set(key, tokens);
    }
    g.save();
    g.translate(x, y);
    const enamel = g.createLinearGradient(0, -10, 0, 10);
    enamel.addColorStop(0, style.rim);
    enamel.addColorStop(0.45, style.shade);
    enamel.addColorStop(1, '#222340');
    g.beginPath();
    g.arc(0, 0, 9.5, 0, 2 * Math.PI);
    g.fillStyle = enamel;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#302641';
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = style.rim;
    g.stroke();
    g.beginPath();
    let a = 0,
        b = 0;
    for (let i = 0; i < tokens.length; ) {
        switch (tokens[i++]) {
            case 'M':
                g.moveTo((a = +tokens[i++]), (b = +tokens[i++]));
                break;
            case 'H':
                g.lineTo((a = +tokens[i++]), b);
                break;
            case 'V':
                g.lineTo(a, (b = +tokens[i++]));
                break;
            case 'L':
                g.lineTo((a = +tokens[i++]), (b = +tokens[i++]));
                break;
            case 'Q':
                g.quadraticCurveTo(
                    +tokens[i++],
                    +tokens[i++],
                    (a = +tokens[i++]),
                    (b = +tokens[i++]),
                );
                break;
            case 'Z':
                g.closePath();
        }
    }
    g.fillStyle = '#fffdf0';
    g.fill();
    g.restore();
}

export function drawEliteBadge(
    g: CanvasRenderingContext2D,
    e: Enemy,
    quiet: boolean,
    playerX = e.x,
): void {
    const key = e.affix;
    if (!key || !e.elite || e.boss || !Object.prototype.hasOwnProperty.call(CRESTS, key)) return;
    g.save();
    g.translate(e.x, e.y);
    // 仅在脚边留两片短弧，避免与敌方攻击范围混淆。
    if (!quiet && !e.warning) {
        g.beginPath();
        g.ellipse(0, 16, 32, 11, 0, 0.22, 0.98);
        g.moveTo(-32 * Math.cos(0.98), 16 + 11 * Math.sin(0.98));
        g.ellipse(0, 16, 32, 11, 0, Math.PI - 0.98, Math.PI - 0.22);
        g.lineCap = 'round';
        g.strokeStyle = CRESTS[key].shade;
        g.lineWidth = 3.5;
        g.stroke();
        g.strokeStyle = CRESTS[key].rim;
        g.lineWidth = 2;
        g.stroke();
    }
    // 靠近屏幕边沿时翻到内侧，贴身时让开玩家。
    const dx = e.x - playerX;
    const side=(dx>0?1:-1)*(Math.abs(dx)>136?-1:1);
    const active=!!e.warning;
    g.translate(side*38,active?-23:-18);
    if(active){
        // 侧翼金属托与宝石刻面，和圆形落点区分。
        g.beginPath();
        g.moveTo(-11,-5);g.lineTo(-16,-9);g.lineTo(-14,0);g.lineTo(0,15);
        g.lineTo(14,0);g.lineTo(16,-9);g.lineTo(11,-5);
        g.closePath();
        g.lineWidth=2;g.strokeStyle='#6d3927';g.stroke();
        g.fillStyle='#ffce53';g.fill();
        g.scale(1.22,1.22);
    }
    crest(g,key,0,0);
    g.restore();
}
