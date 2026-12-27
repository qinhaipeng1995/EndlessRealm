import { pill, label } from './hud.ts';
import type { GameAudio } from './gameAudio.ts';
import type { Host } from './host.ts';

const NAMES = ['音乐', '普攻', '技能', '界面'];
const INK = '#164359';
export class AudioPanel {
    open = false;
    private finger?: number;
    private index = 0;
    private saved = true;
    private key: string;
    private mix: GameAudio;
    private storage: Pick<Host, 'getStorageSync' | 'setStorageSync'>;
    constructor(mix: GameAudio, storage: Pick<Host, 'getStorageSync' | 'setStorageSync'>, platform: string) {
        this.mix = mix;
        this.storage = storage;
        this.key = 'endless-realm.mini.' + platform + '.volume.v1';
        try {
            const data = JSON.parse(String(storage.getStorageSync(this.key)));
            if (Array.isArray(data) && data.length === 4 && data.every(v => Number.isInteger(v) && v >= 0 && v <= 100))
                data.forEach((v, i) => mix.setLevel(i, v));
        } catch { /* 无设置或旧数据时沿用默认混音 */ }
    }
    private save() {
        try {
            this.storage.setStorageSync(this.key, JSON.stringify(NAMES.map((_, i) => this.mix.level(i))));
            this.saved = true;
        } catch { this.saved = false; }
    }
    close() {
        this.mix.endPreview();
        this.finger = undefined;
        this.open = false;
    }
    start(id: number, x: number, y: number) {
        if (!this.open) {
            if (Math.abs(y - 201) > 22 || Math.abs(x - 195) > 90) return false;
            this.open = true;
            return true;
        }
        if (this.finger !== undefined) return true;
        if (Math.abs(y - 534) <= 25) {
            if (Math.abs(x - 120) < 66) {
                this.mix.endPreview();
                NAMES.forEach((_, i) => this.mix.setLevel(i, 100));
                this.save();
            } else if (Math.abs(x - 270) < 66) this.close();
            return true;
        }
        const index = Math.round((y - 234) / 74);
        if (index >= 0 && index < 4 && Math.abs(y - 234 - 74 * index) <= 32) {
            if (x >= 44 && x <= 107) this.mix.preview(index);
            else if (x >= 110 && x <= 309) {
                this.mix.endPreview();
                this.index = index;
                this.finger = id;
                this.move(id, x);
            }
        }
        return true;
    }
    move(id: number, x: number) {
        if (id !== this.finger) return;
        this.mix.setLevel(this.index, Math.round((x - 122) / 8.5) * 5);
    }
    end(id?: number) {
        if (this.finger === undefined || (id !== undefined && id !== this.finger)) return;
        this.finger = undefined;
        this.save();
        if (id !== undefined) this.mix.preview(this.index);
    }
    draw(g: CanvasRenderingContext2D, enabled: boolean) {
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (!this.open) {
            pill(g, 105, 179, 180, 44, 20, '#ffdf8e');
            label(g, '音量调节', 195, 201, 17, INK);
        } else {
            g.fillStyle = 'rgba(10,42,58,.79)';
            g.fillRect(-1000, -1000, 2390, 2693);
            pill(g, 24, 106, 342, 480, 32, '#f7fcfa');
            label(g, '音量调节', 195, 145, 24, INK);
            label(g, !this.saved ? '未能保存 · 仅本次有效' : enabled ? '拖动滑杆调节，点名称试听' : '总声音已关 · 返回暂停页可开启', 195, 181, 14, '#49717b');
            NAMES.forEach((name, i) => {
                const y = 234 + i * 74, value = this.mix.level(i), w = 1.7 * value;
                pill(g, 42, y - 20, 64, 40, 16, '#daf4eb');
                label(g, name, 74, y, 16, '#126450');
                pill(g, 122, y - 5, 170, 10, 5, '#cee4e4');
                if (w > 0) pill(g, 122, y - 5, w, 10, 5, '#14ac92');
                pill(g, 111 + w, y - 11, 22, 22, 11, '#126759');
                pill(g, 117 + w, y - 5, 10, 10, 5, '#fff4bb');
                label(g, value + '%', 327, y, 14, INK);
            });
            pill(g, 54, 510, 132, 48, 18, '#e0efee');
            label(g, '恢复默认', 120, 534, 16, INK);
            pill(g, 204, 510, 132, 48, 18, '#ffdc81');
            label(g, '完成', 270, 534, 17, INK);
        }
        g.restore();
    }
}
