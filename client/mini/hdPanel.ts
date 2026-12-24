import { style, modes } from '../skillQuality.ts';
import { pill, label } from './hud.ts';
import type { Hd } from './hd.ts';
const MODES = ['自动', '流畅', '高清', '极致'];
export function drawQuality(g: CanvasRenderingContext2D, hd: Hd) {
    const ink = '#174657';
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!hd.open) {
        pill(g, 105, 126, 180, 44, 20, '#cdf6ea');
        label(g, '画质 · ' + MODES[hd.mode], 195, 148, 17, ink);
    } else {
        g.fillStyle = 'rgba(8,38,49,.82)';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 23, 118, 344, 423, 30, '#f6fbf7');
        label(g, '画质设置', 195, 153, 22, ink);
        label(g, '特效', 70, 201, 15, ink);
        modes.forEach((m, i) => {
            pill(
                g,
                100 + i * 83,
                180,
                77,
                42,
                15,
                style.level === i ? '#75ddbf' : '#dcefeb',
            );
            label(g, m, 139 + i * 83, 201, 16, ink);
        });
        MODES.forEach((mode, i) => {
            pill(
                g,
                43 + i * 78,
                232,
                70,
                46,
                17,
                hd.mode === i ? '#ffda80' : '#dcefeb',
            );
            label(g, mode, 78 + i * 78, 255, 16, ink);
        });
        label(
            g,
            [
                '',
                '基础贴图 · 最高 1.5 倍',
                '高清贴图 · 最高 2 倍',
                '高清贴图 · 最高 3 倍',
            ][hd.quality],
            195,
            304,
            15,
            ink,
        );
        pill(g, 52, 333, 286, 48, 16, '#dbf2ed');
        label(
            g,
            '仅 Wi-Fi 下载高清图     ' + (hd.wifi ? '已开启' : '已关闭'),
            195,
            357,
            16,
            ink,
        );
        label(g, hd.status, 195, 414, 14, '#386774');
        pill(g, 93, 454, 204, 51, 21, '#ffdc83');
        label(g, '完成', 195, 480, 18, ink);
    }
    g.restore();
}
export function tapQuality(hd: Hd, x: number, y: number) {
    if (!hd.open) {
        if (Math.abs(x - 195) > 90 || Math.abs(y - 148) > 22) return false;
        hd.open = true;
    } else if (Math.abs(y - 201) <= 21 && x >= 100 && x < 349) {
        style.change(Math.floor((x - 100) / 83));
    } else if (Math.abs(y - 255) <= 23) {
        const i = Math.round((x - 78) / 78);
        if (i >= 0 && i < 4 && Math.abs(x - 78 - i * 78) <= 35)
            hd.change(i, hd.wifi);
    } else if (Math.abs(y - 357) <= 24 && Math.abs(x - 195) <= 143)
        hd.change(hd.mode, !hd.wifi);
    else if (Math.abs(y - 480) <= 26 && Math.abs(x - 195) <= 102)
        hd.open = false;
    return true;
}
