import type { Rate } from './battleSpeed.ts';
import { label, pill } from './mini/hud.ts';

// 与 390 × 693 战场使用同一坐标系。整格可点，间隙和右上角均取消。
export const speedRows = [39, 149, 253];
export function speedChoice(x: number, y: number): Rate | undefined {
    if (y < 125 || y > 249) return;
    const i = speedRows.findIndex((left, n) => x >= left && x < left + (n ? 100 : 106));
    if (i >= 0) return (i + 1) as Rate;
}

export function drawSpeedBook(g: CanvasRenderingContext2D, atlas?: HTMLImageElement) {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const unit = atlas ? atlas.width / 840 : 1;
    function slice(sx: number, sy: number, w: number, h: number, x: number, y: number, width: number, height: number) {
        if (atlas) g.drawImage(atlas, sx*unit, sy*unit, w*unit, h*unit, x, y, width, height);
    }
    const dark = '#07463f', cream = '#fff2d8';
    pill(g, 24, 83, 345, 214, 29, '#062d273d');
    if (atlas) {
        slice(0, 167, 840, 4, 22, 122, 348, 131);
        slice(0, 0, 840, 163, 22, 63, 348, 60);
        slice(0, 176, 840, 113, 22, 251, 348, 44);
    } else {
        // 主包图集损坏时，保留相同的标题、控件和热区。
        pill(g, 23, 69, 345, 225, 28, '#18675d');
        pill(g, 28, 72, 335, 216, 26, cream);
        pill(g, 322, 85, 30, 30, 15, '#efca85');
    }
    label(g,'战斗倍速',199,94,24,dark,103);
    g.lineJoin = g.lineCap = 'round';
    g.lineWidth = 3;
    g.strokeStyle = dark;
    g.beginPath();
    g.moveTo(333,96); g.lineTo(342,105);
    g.moveTo(342,96); g.lineTo(333,105);
    g.stroke();
    for (let i=0; i<3; i++) {
        const x=speedRows[i], w=i?100:106, center=x+w/2;
        const bg=i?'#fef0d5':'#ddf8de';
        pill(g,x,127,w,124,21,i?'#dec499':'#3ab78b');
        pill(g,x,125,w,124,21,i?'#edd2a4':'#4acb9d');
        pill(g,x+2,127,w-4,120,19,'#fffcf1');
        pill(g,x+3,128,w-6,118,18,bg);
        if (atlas) {
            slice(i*280,296,i===1?229:235,179,x+6,130,w-12,60);
        } else {
            label(g,['常速','加快节奏','快速清怪'][i],center,165,16,dark);
        }
        g.font='900 32px system-ui, sans-serif';
        g.fillStyle='#053b37';
        g.fillText((i+1)+'×',center,208);
        label(g,'约 '+30/(i+1)+' 秒',center,234,15,dark);
    }
    // 只有 1× 可以打开选档，已加速时点倍率直接回常速。
    pill(g,119,123,27,27,14,'#16785b55');
    pill(g,119,121,27,27,14,'#ffffff');
    const jade=g.createLinearGradient(127,122,139,147);
    jade.addColorStop(0,'#32c695');
    jade.addColorStop(1,'#007057');
    pill(g,120,122,25,25,13,jade);
    g.strokeStyle='#fff';
    g.beginPath();
    g.moveTo(126,134); g.lineTo(131,139); g.lineTo(139,130);
    g.stroke();
    pill(g,115,262,15,15,8,dark);
    for (const x of [120,124]) pill(g,x,266,1.7,7,1,'#fff9e9');
    label(g,'已暂停  ·  怪物也会加速',207,270,14,dark,146);
    g.restore();
}
