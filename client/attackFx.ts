import { tile, stroke } from './fxSheet.ts';
import { lockedStrike } from './eliteStrike.ts';
import type { Battle } from '../shared/battle.ts';
import type { Enemy } from '../shared/waves.ts';
import { drawEnemyStrike } from './mini/enemyStrike.ts';
import { regionForm } from './regionForm.ts';

type Pen = CanvasRenderingContext2D;
type Sheet = HTMLImageElement;
const TAU = 2 * Math.PI;
const ease = (v: number) => 1 - Math.max(0, 1 - v) ** 2;

// 碎屑按出招时间解析求位置，暂停、变速和重复帧无需生成或回收粒子。
function flecks(g: Pen, t: number, n: number, r: number, color: string, stone = false) {
    for (let j = 0; j < n; j++) {
        const a = (j + .26) * TAU / n;
        const d = r * (.42 + .58 * ease(t)) * (1 - .15 * (j % 2));
        const size = (stone ? 5 : 3.5) * (1 - t * .6);
        g.save();
        g.translate(d * Math.cos(a), d * Math.sin(a) * .56 - (j % 3 + 1) * 32 * t * (1 - t));
        g.rotate(a + t * 4);
        g.beginPath();
        if (stone) {
            g.moveTo(-size, 0);
            g.lineTo(-size * .3, -size);
            g.lineTo(size, -size * .2);
            g.lineTo(size * .6, size);
            g.closePath();
        } else g.ellipse(0, 0, size, size * .67, 0, 0, TAU);
        g.fillStyle = color;
        g.fill();
        stroke(g, '#fff1bb', 1);
        g.restore();
    }
}

function quake(g: Pen, img: Sheet, t: number, radius: number, quiet: boolean) {
    const r = radius * (.21 + .79 * ease(t * 2.4));
    const count = quiet ? 4 : 7;
    g.translate(0, 11);
    g.save();
    g.scale(1, .69);
    for (let j = 0; j < count; j++) {
        const d = r * (j % 2 ? .89 : 1);
        g.rotate(TAU / count);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(d * .38, -4);
        g.lineTo(d * .52, 1);
        g.lineTo(d * .71, -3);
        g.lineTo(d, 1);
        stroke(g, '#7e4824', 3);
        stroke(g, '#ffda70', 1.2);
        if (!quiet && j % 2) {
            g.beginPath();
            g.arc(0, 0, r, .2, 1.65);
            stroke(g, '#fff1c291', 6 * (1 - t) + .5);
        }
    }
    g.restore();
    tile(g, img, 2, 0, 0, r * 2.08, r * 1.55);
    if (!quiet) flecks(g, t, 7, radius * 1.1, '#ab6230', true);
}

// 震地的黏液波和裂地的矿脉分别沿地面展开，均在角色之前绘制。
function royalImpact(g:Pen,img:Sheet,t:number,r:number,quiet:boolean,king:boolean){
    const p=ease(Math.min(1,t*2.4));
    g.translate(0,9);
    if(king){
        g.save();
        g.scale(1,.65);
        const radius=r*(.38+.52*p);
        g.beginPath();
        g.arc(0,0,radius,0,TAU);
        g.fillStyle='#ff922a40';g.fill();
        stroke(g,'#f59528',6*(1-t)+1);
        stroke(g,'#fff79c',3*(1-t)+1);
        if(!quiet){
            g.beginPath();g.arc(0,0,radius*.68,0,TAU);
            stroke(g,'#ffb6368c',8*(1-t)+1);
        }
        for(let i=0;i<5;i++){
            g.rotate(TAU/5);
            g.beginPath();
            g.arc(0,0,radius-6,.02,.93);
            stroke(g,'#ffface',3*(1-t)+1);
        }
        g.restore();
        flecks(g,t,quiet?5:10,r*.98,'#ff9822');
    }else{
        g.save();
        g.globalAlpha*=.8;
        tile(g,img,2,0,2,r*1.82*p,r*1.22*p);
        g.restore();
        for(let j=0;j<5;j++){
            const d=r*(.5+.38*p);
            const a=j*TAU/5-.42, x=Math.cos(a)*d,y=Math.sin(a)*d*.79;
            g.beginPath();
            g.moveTo(0,0);g.lineTo(x*.48+3,y*.41-4);g.lineTo(x*.68-2,y*.72+2);
            g.lineTo(x,y);stroke(g,'#493f3b',4*(1-t)+1);stroke(g,'#8af6ff',1.2);
            if(j===2||j===0){
                const z=(9+8*p)*(1-t);
                g.beginPath();
                g.moveTo(x-7,y+3);g.lineTo(x+3,y-z);g.lineTo(x+8,y-2);g.lineTo(x,y+5);g.closePath();
                g.fillStyle='#287590';g.fill();stroke(g,'#acfaff',1.4);
                g.beginPath();g.moveTo(x,y+4);g.lineTo(x+3,y-z);g.lineTo(x+8,y-2);
                g.fillStyle='#52ecff';g.fill();
            }
        }
        if(!quiet)flecks(g,t,6,r,'#52708c',true);
    }
}

function windup(g: Pen, img: Sheet, e: Enemy, quiet: boolean) {
    const w = e.warning!;
    if (w.type === 'dash' && w.left <= 200 && (w.x !== e.x || w.y !== e.y)) {
        const a = Math.atan2(w.y - e.y, w.x - e.x);
        g.save();
        g.translate(e.x, e.y - 3);
        g.rotate(a);
        g.globalAlpha *= .86;
        tile(g, img, 4, quiet ? -22 : -32, 0, quiet ? 63 : 94, 55);
        g.restore();
    }
    if ((e.affix === 'twin' || w.type === 'star') && w.left <= 240) {
        const fall = 1 - w.left / 240;
        g.save();
        g.globalAlpha *= fall;
        for (let j = -1; j < (w.extras?.length ?? 0); j++) {
            const at = j < 0 ? w : w.extras![j];
            const y = at.y - w.left * (quiet ? .17 : .36);
            if (!quiet) {
                if(e.boss&&w.type==='star'){
                    g.beginPath();g.moveTo(at.x,y-38);g.lineTo(at.x-7,y);g.lineTo(at.x+7,y);
                    g.fillStyle='#ed68ff9f';g.fill();
                }
                g.beginPath();
                g.moveTo(at.x + 10, y - 25);
                g.lineTo(at.x, y);
                stroke(g, '#ffda8c', 3);
            }
            tile(g, img, 6, at.x, y, 26 + 21 * fall, 37 + 18 * fall);
        }
        g.restore();
    }
}

// 地面先于角色。前景只补近身弧、贴地碎光和命中星，两层均让出下一次预警。
function paint(g: Pen, b: Battle, img: Sheet | undefined, quiet: boolean, front: boolean, reduced = false) {
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        if (e.warning || e.swing || e.cast) {
            // 本招预警本身不缩短角光。混战、其他预警或减弱动态时才收短。
            if (!front && e.warning && img?.width)
                windup(g, img, e, reduced || b.enemies.length > 24 || b.effects.length > 36 ||
                    b.enemies.some(other => other !== e && other.warning));
            continue;
        }
        const s = e.strike;
        if (!s || !(s.left > 0 && s.left <= 240)) continue;
        if (s.type === 'sweep' || s.type === 'ring') {
            if (!front) lockedStrike(g, img, s, quiet);
            continue;
        }
        if (!img?.width) {
            if (front) drawEnemyStrike(g, e, quiet);
            continue;
        }
        if(front&&(s.type==='star'||e.affix==='twin'&&s.type==='shot'))continue;
        const touch = s.type === 'touch';
        if (touch && !front) continue;
        const t = 1 - s.left / 240;
        const k = .45 + .55 * ease(t * 4);
        const form = regionForm(e);
        const ice = form === 3;
        const r = s.radius ?? (s.type === 'fault' ? 47 : 56);
        for (let i = -1; i < (s.extras?.length ?? 0); i++) {
            const at = i < 0 ? s : s.extras![i];
            if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) continue;
            g.save();
            g.globalAlpha *= Math.min(1, s.left / 85);
            g.lineCap = 'round';
            g.translate(touch ? e.x : at.x, touch ? e.y : at.y);
            if (touch) {
                const a = Math.atan2(at.y - e.y, at.x - e.x);
                if (e.kind === 'jelly') {
                    g.translate(9 * Math.cos(a), 16 + 7 * Math.sin(a));
                    tile(g, img, 3, 0, 0, 52 * k, 32 * k, .13);
                    if (!quiet) flecks(g, t, 5, 31, '#ff972e');
                } else {
                    g.rotate(a);
                    g.globalAlpha *= 1 - t * .65;
                    tile(g, img, 0, 26, 6 * Math.cos(a), 47 * k, 73 * k, -.53 + t * 1.1);
                }
            } else if (s.type === 'slam' || s.type === 'fault') {
                if (!front && e.boss) royalImpact(g,img,t,r,quiet,e.kind==='king');
                else if (!front) quake(g, img, t, r, quiet);
                else if (!quiet) {
                    const d = r * (.48 + .37 * ease(t));
                    g.beginPath();
                    for (let side = -1; side <= 1; side += 2) {
                        g.moveTo(side * d * .68, 21);
                        g.quadraticCurveTo(side * d * .92, 18, side * d, 11);
                    }
                    stroke(g, '#fff1bb', 3);
                }
            } else if (s.type === 'dash') {
                if (!front) {
                    g.translate(0, 14);
                    if (!quiet) flecks(g, t, 6, r, '#c78144', true);
                    g.scale(1, .46);
                    for (let j = 0; j < 2; j++) {
                        g.beginPath();
                        g.arc(0, 0, 16 + 29 * ease(t), j * Math.PI - 1.3, j * Math.PI + 1.4);
                        stroke(g, '#fff1cb', 4);
                    }
                } else if (s.heading !== undefined) {
                    g.rotate(s.heading);
                    tile(g, img, 0, 15, 0, 41 * k, 63 * k);
                }
            } else if (s.type === 'shot' && (ice || form === 4)) {
                if (!front) {
                    if (ice) {
                        if (!quiet) for (let side = -1; side <= 1; side += 2)
                            tile(g, img, 7, side * 33, -1, 68 * k, 85 * k, side * .49);
                        tile(g, img, 7, 0, -13, 88 * k, 116 * k);
                    } else {
                        tile(g, img, 8, -14, -16, 82 * k, (113 - 17 * t) * k, -.28);
                        if (!quiet) tile(g, img, 8, 29, 8, 74 * k, 73 * k, .48);
                    }
                    if (!quiet) flecks(g, t, 9, r, ice ? '#6ae7ff' : '#ff7824');
                } else {
                    g.globalAlpha *= 1 - t * .5;
                    for (let side = -1; side <= 1; side += 2)
                        tile(g, img, ice ? 7 : 8, side * 31, 21, 45 * k, 41 * k, side * .6);
                }
            } else if (s.type==='star'||(s.type==='shot'&&e.affix==='twin')){
                if(!front){
                    // 星核和尾光置于人物下层。双星仍有两枚相向的卫星。
                    const d=(s.type==='star'?1.85:1.47)*r*k;
                    tile(g,img,6,0,0,d,d,t*.35);
                    if(e.affix==='twin')tile(g,img,6,-r*.46,9,d*.45,d*.45,-t);
                    else {
                        g.beginPath();
                        g.ellipse(0,9,r*(.4+.47*k),r*.45,0,0,TAU);
                        stroke(g,'#fff3b8',2);
                    }
                    if(!quiet)flecks(g,t,4,r,'#ff99f4');
                }
            } else if (!front) {
                tile(g, img, 6, 0, 0, 2.2 * r * k, 2.2 * r * k, t * .3);
                if (!quiet) flecks(g, t, 6, r, '#f579bd');
            } else tile(g, img, 6, -17, 14, 43 * k, 43 * k, t * .64);
            g.restore();
        }
    }
}

export function attackGround(g: Pen, b: Battle, img: Sheet | undefined, quiet: boolean, reduced = false) {
    paint(g, b, img, quiet, false, reduced);
}

export function attackFront(g: Pen, b: Battle, img: Sheet | undefined, quiet: boolean, ms: number) {
    paint(g, b, img, quiet, true);
    if (!(ms >= 0 && ms < 130) || b.shield > 0 || b.hp <= 0) return;
    for (let i = b.effects.length - 1; i >= 0; i--) {
        const f = b.effects[i];
        if (f.kind !== 'hurt' || !(f.amount > 0 && f.time >= 0 && f.time < 150)) continue;
        const touch = f.contact === 'touch';
        const marked = b.enemies.some(e=>(e.boss||e.affix)&&e.strike&&e.strike.type!=='touch');
        const size = (marked?21:quiet ? 25 : touch ? 31 : 41) * (1 - .63 * (ms / 130) ** 2);
        g.save();
        g.translate(b.player.x - (marked?21:touch ? 8 : 12), b.player.y + 5);
        g.globalAlpha *= Math.min(1, (130 - ms) / 55);
        if (!quiet && (f.contact === 'bean' || f.contact === 'bat'))
            flecks(g, ms / 130, 5, 29, f.contact === 'bean' ? '#93cd29' : '#c195f7');
        if (img?.width) tile(g, img, 1, 0, 0, size, size, -.24);
        else {
            g.beginPath();
            for (let j = 0; j < 8; j++) {
                const r = size * (j % 2 ? .12 : .4);
                g.lineTo(r * Math.cos(j * TAU / 8), r * Math.sin(j * TAU / 8));
            }
            g.closePath();
            g.fillStyle = '#fffbbb';
            g.fill();
            stroke(g, '#f99627', 2);
        }
        g.restore();
        return;
    }
}
