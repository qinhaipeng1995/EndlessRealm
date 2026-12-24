import type { Battle } from '../../shared/battle.ts';
import type { Piece } from '../../shared/equipment.ts';
import { icon } from './icon.ts';
export const teal = '#086f5e',
    blue = '#173e4a',
    ink = '#586c66',
    gold = '#77421a',
    red = '#ae4222',
    cream = '#fff9e9',
    white = '#fffef4',
    violet = '#783ea3',
    mint = '#e4f6e7';
export const tone = ['#456374', '#0d7559', '#155c9a', '#783ea3', '#9a5015', '#8e5713'];
export type Tap = () => void;
export type Images = Record<string, HTMLImageElement>;
export class Paper {
    g!: CanvasRenderingContext2D;
    images!: Images;
    b!: Battle;
    taps: { x: number; y: number; w: number; h: number; fn: Tap }[] = [];
    dx = 0;
    dy = 0;
    begin(g: CanvasRenderingContext2D, images: Images, b: Battle) {
        this.g = g;
        this.images = images;
        this.b = b;
        this.taps = [];
        this.dx = this.dy = 0;
        g.save();
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.lineCap = 'round';
    }
    end() {
        this.g.restore();
    }
    offset(x: number, y: number) {
        this.g.translate(x - this.dx, y - this.dy);
        this.dx = x;
        this.dy = y;
    }
    hit(x: number, y: number, w: number, h: number, fn: Tap) {
        this.taps.push({ x: x + this.dx, y: y + this.dy, w, h, fn });
    }
    press(x: number, y: number) {
        for (let i = this.taps.length - 1; i >= 0; i--) {
            const t = this.taps[i];
            if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
                this.taps = [];
                t.fn();
                return true;
            }
        }
        return false;
    }
    text(
        x: number,
        y: number,
        w: number,
        s: string | number,
        size = 15,
        col = blue,
        align: 'left' | 'right' | 'center' = 'center',
        bold = true,
    ) {
        const g = this.g;
        g.font =
            (bold ? 'bold ' : '') + size + 'px "Microsoft YaHei UI","Microsoft YaHei",sans-serif';
        g.fillStyle = col;
        g.textAlign = align;
        g.fillText(
            String(s),
            x + (align === 'center' ? w / 2 : align === 'left' ? 0 : w),
            y + size * 0.68,
            w,
        );
    }
    sub(x: number, y: number, w: number, s: string, size = 14, col = ink) {
        this.text(x, y, w, s, size, col, 'left', false);
    }
    box(
        x: number,
        y: number,
        w: number,
        h: number,
        r: number,
        top: string,
        bottom = top,
        line = '',
        lw = 1,
    ) {
        if (w <= 0 || h <= 0) return;
        r = Math.min(w * 0.5, h * 0.5, r);
        const g = this.g;
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
        if (top !== bottom) {
            const f = g.createLinearGradient(x, y, x, y + h);
            f.addColorStop(0, top);
            f.addColorStop(1, bottom);
            g.fillStyle = f;
        } else g.fillStyle = top;
        g.fill();
        if (line) {
            g.lineWidth = lw;
            g.strokeStyle = line;
            g.stroke();
        }
    }
    badge(x: number, y: number, w: number, h: number, s: string, kind = '', size = 14, fn?: Tap) {
        const c =
            kind === 'green'
                ? ['#16856c', '#095648', '#a1f8cd']
                : kind === 'gold'
                  ? ['#83522f', '#4c331f', '#ffde91']
                  : ['#1c4651f5', '#103644ed', '#ffffff88'];
        this.box(x, y, w, h, 18, c[0], c[1], c[2]);
        this.text(
            x + 4,
            y + h / 2 - size * 0.68,
            w - 8,
            s,
            size,
            kind === 'gold' ? '#ffecbe' : white,
        );
        if (fn) this.hit(x, y - 4, w, h + 8, fn);
    }
    tag(x: number, y: number, w: number, s: string, fn?: Tap, c = teal, bg = '#d7f1df') {
        this.box(x, y, w, 24, 12, bg);
        this.text(x + 3, y + 3, w - 6, s, 13, c);
        if (fn) this.hit(x, y - 8, w, 40, fn);
    }
    btn(x: number, y: number, w: number, h: number, t: string, fn: Tap, type = '', size = 16) {
        const c =
            type === 'sun'
                ? ['#ffea92', '#ffbc45', '#ce842c', '#653712']
                : type === 'ghost'
                  ? ['#ffffff', '#f6ebd4', '#d7c39d', blue]
                  : type === 'off'
                    ? ['#e2eae3', '#d4ded6', '#bccbc3', '#62766e']
                    : ['#1ac8a8', '#078779', '#086b61', white];
        this.box(x, y + 3, w, h, 16, c[2]);
        this.box(x, y, w, h, 16, c[0], c[1], c[2]);
        this.text(x + 6, y + h / 2 - size * 0.68, w - 12, t, size, c[3]);
        this.hit(x, y, w, h + 3, fn);
    }
    tab(x: number, y: number, w: number, t: string, on: boolean, fn: Tap) {
        this.btn(x, y, w, 38, t, fn, on ? '' : 'ghost', 15);
    }
    panel(x: number, y: number, w: number, h: number) {
        const g = this.g;
        g.save();
        g.shadowColor = '#042b3477';
        g.shadowBlur = 14;
        g.shadowOffsetY = 7;
        this.box(x, y, w, h, 27, '#fffef1', '#fcf2dc', '#fffef4', 3);
        g.restore();
        this.box(x + 2, y + 2, w - 4, h - 4, 25, '#fffcf1', '#fcf2df', '#d6ab5b', 1.6);
    }
    card(x: number, y: number, w: number, h: number, bg = '#fffdf5', line = '#e8d8b8') {
        this.box(x, y, w, h, 15, bg, bg, line);
    }
    cut(name: string, n: number, cols: number, x: number, y: number, w: number, h = w) {
        const img = this.images[name];
        if (!img) return;
        const d = img.width / cols;
        this.g.drawImage(img, (n % cols) * d, Math.floor(n / cols) * d, d, d, x, y, w, h);
    }
    friend(n: number, x: number, y: number, w: number) {
        if (this.images.friends) this.cut('friends', n, 3, x, y, w);
        else this.cut('camp', n % 4, 2, x, y, w);
    }
    obj(name: string, x: number, y: number, w: number) {
        icon(this.g, this.images.gear, name, x + w / 2, y + w / 2, w);
    }
    item(p: Pick<Piece, 'set' | 'slot' | 'quality'>, x: number, y: number, w: number, raw = false) {
        const tint = ['#afc0c8', '#63d397', '#6fb2fd', '#ae70ea', '#f1a456', '#ffcb4d'][p.quality];
        if (!raw) this.box(x, y, w, w, 13, tint, '#fff9e1', '#fffdf1', 2);
        const n = p.set * 10 + (p.slot ? p.slot + 1 : +this.b.isMage);
        this.cut(this.images.itemsHD ? 'itemsHD' : 'wardrobe_items', n, 5, x + 3, y + 3, w - 6);
    }
    backdrop(name: string, dim = 0) {
        const im = this.images[name] ?? this.images.meadow;
        const scale=(this as Paper & {gardenScale?:number}).gardenScale??1;
        this.g.drawImage(im, 195*(1-scale),346.5*(1-scale),390*scale,693*scale);
        if (dim) {
            this.g.fillStyle = 'rgba(10,48,47,' + dim + ')';
            this.g.fillRect(195*(1-scale),346.5*(1-scale),390*scale,693*scale);
        }
    }
    meter(x: number, y: number, w: number, v: number, h = 7) {
        this.box(x, y, w, h, h / 2, '#d2c7b5');
        this.box(x, y, w * Math.min(1, v), h, h / 2, '#37d7b0', '#078374');
    }
}
