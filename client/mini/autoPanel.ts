import { autoGear, type GearState } from '../../shared/equipment.ts';
import { MATERIALS, AutoOptions, AUTO_RULES as R, OPTIONS } from '../autoOptions.ts';
import { label, pill } from './hud.ts';
import { icon } from './icon.ts';

type Pen = CanvasRenderingContext2D;
const INK = '#583b21', GREEN = '#236442', WHITE = '#fffef0';
function shade(g: Pen, y: number, h: number, top: string, bottom: string) {
    const fill = g.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    return fill;
}
export function autoButton(g: Pen, x: number, y: number) {
    pill(g, x - 46, y - 18, 92, 38, 15, '#86b27a');
    pill(g, x - 46, y - 19, 92, 37, 15, '#fffef2');
    pill(g, x - 44, y - 17, 88, 34, 14, shade(g, y - 17, 34, '#eafaeb', '#c1e5b2'));
    label(g, '⟳', x - 21, y, 22, GREEN);
    label(g, '自动', x + 11, y, 15, GREEN);
}

export class AutoPanel extends AutoOptions {
    private materials=false;
    touch(x: number, y: number, s: GearState) {
        if (this.busy || x < 18 || x > 372) return;
        if(this.materials){if(y>=609&&y<=662)this.materials=false;return}
        if (this.confirm) {
            if (y >= 609 && y <= 662)
                return this.select(x < 181 ? 'cancel' : 'confirm', s);
            return;
        }
        if(y>=523&&y<=600){this.materials=true;return}
        if ((x > 313 && y >= 287 && y < 340) || (y >= 609 && y <= 662))
            return 'close' as const;
        if (x < 30 || x > 360) return;
        if (y >= 360 && y <= 431) return this.select('wear', s);
        if (y >= 440 && y <= 511) return this.select('salvage', s);
    }
    draw(g: Pen, s: GearState, atlas: HTMLImageElement) {
        const ask = !!this.confirm, y = ask ? 325 : 288;
        const prefs = autoGear(s);
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        pill(g, -1500, -1500, 3390, 3693, 0, '#0e292b80');
        pill(g, 12, y + 4, 366, 679 - y, 27, '#724d2abc');
        pill(g, 12, y, 366, 679 - y, 26, '#e6a74a');
        pill(g, 15, y + 3, 360, 673 - y, 24, WHITE);
        pill(g, 17, y + 5, 356, 669 - y, 23, shade(g, y, 370, '#fff9e8', '#ffedca'));
        pill(g, 99, y - 20, 192, 49, 21, '#eb9f3f');
        pill(g, 101, y - 18, 188, 45, 19, shade(g, y - 18, 45, '#fffbe8', '#ffe3a4'));
        label(g, this.materials?'材料去向':ask ? '开启自动分解？' : '自动处理装备', 195, y + 5, 21, INK);
        const tile = (x: number, cy: number, size: number, art: string) => {
            const z = cy - size / 2, tone = art === 'stone' ? '#a2dcff' : art === 'ring' ? '#bdcbd0' : '#bbe59c';
            pill(g, x - size / 2, z, size, size, 15, '#fff');
            pill(g, x - size / 2 + 2, z + 2, size - 4, size - 4, 13, shade(g, z, size, tone, WHITE));
            icon(g, atlas, art, x, cy, size - 9);
        };
        const button = (x: number, w: number, text: string, positive: boolean) => {
            pill(g, x, 612, w, 49, 19, '#b8844f');
            pill(g, x, 609, w, 49, 18, WHITE);
            const a = positive ? '#1dc8a8' : '#fffef6', b = positive ? '#087969' : '#f3ddb9';
            pill(g, x + 1, 610, w - 2, 47, 17, shade(g, 609, 49, a, b));
            label(g, text, x + w / 2, 634, 18, positive ? '#fff' : INK);
        };
        if(this.materials){
            for(const [i,[art,title,note]] of MATERIALS.entries()){
                const cy=365+i*90;
                pill(g,30,cy-39,330,77,16,'#fffdf0');
                tile(65,cy,52,art);
                g.textAlign='left';
                label(g,title,104,cy-12,16,GREEN);
                label(g,note,104,cy+13,13,INK,244);
                g.textAlign='center';
            }
            button(30,330,'返回自动设置',true);
        }else if (ask) {
            label(g, R[2], 195, 382, 16, INK);
            pill(g, 31, 406, 328, 111, 18, '#f6e7c6');
            tile(119, 449, 60, 'ring');
            tile(271, 449, 60, 'stone');
            label(g, '→', 195, 449, 34, '#986b3f');
            label(g, '普通装备 ×1', 119, 496, 16, INK);
            label(g, '晶石 +1', 271, 496, 16, GREEN);
            for (let i = 0; i < 3; i++) label(g, R[i + 3], 195, 537 + 26 * i, 15, i === 2 ? '#a6401b' : GREEN, 320);
            button(30, 140, '取消', false);
            button(181, 179, '确认开启', true);
        } else {
            pill(g, 321, 296, 42, 41, 15, '#c99c5d');
            pill(g, 321, 294, 42, 41, 15, shade(g, 294, 41, WHITE, '#f4dfb9'));
            label(g, '×', 342, 314, 23, INK);
            const error = this.message && this.message !== '设置已同步';
            label(g, this.busy ? '正在同步…' : this.message || '仅处理新拾取的装备',
                195, 342, 14, error ? '#a53c1c' : GREEN, 316);
            OPTIONS.forEach(([key, title, detail, art], i) => {
                const cy = 395 + i * 80, on = !!prefs[key];
                pill(g, 29, cy - 36, 332, 73, 18, '#ebcd9b');
                pill(g, 30, cy - 35, 330, 71, 17, '#fffdf5');
                tile(65, cy, 50, art);
                g.textAlign = 'left';
                label(g, title, 96, cy - 11, 17, INK, 178);
                label(g, detail, 96, cy + 13, 13, '#72583c', 179);
                g.textAlign = 'center';
                pill(g, 283, cy - 17, 67, 34, 17, on ? shade(g, cy - 17, 34, '#6eb035', '#357625') : '#817563');
                pill(g, on ? 318 : 286, cy - 14, 28, 28, 14, WHITE);
                label(g, on ? '开' : '关', on ? 301 : 332, cy, 14, WHITE);
            });
            pill(g, 30, 522, 330, 75, 15, '#f7e8cb');
            for (let i = 0; i < 2; i++) {
                label(g, i ? '保留' : '换装', 58, 535 + i * 21, 14, GREEN);
                g.textAlign = 'left';
                label(g, R[i], 84, 535 + i * 21, 14, INK, 262);
                g.textAlign = 'center';
            }
            pill(g,32,566,326,33,12,'#efe1be');
            label(g,'晶石与精粹有什么区别？  ›',195,582,14,GREEN);
            button(30, 330, this.busy ? '正在同步' : '完成', true);
        }
        g.restore();
    }
}
