import type { Room } from '../partyLink.ts';
import { label, pill } from './hud.ts';

const INK = '#174359';
const TEAL = '#07877d';
const PAPER = '#fffef7';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '清空', '0', '退格'];
const FIELDS = ['account', 'room'] as const;
const valid = (s: string) => /^\d{6}$/.test(s);
const seatX = (i: number) => 69 + 84 * i;
const keyX = (i: number) => 87 + 108 * (i % 3);
const keyY = (i: number) => 350 + 53 * Math.floor(i / 3);
const fieldY = (i: number) => 134 + 64 * i;

export class Lobby {
    private draft: Required<Room>;
    private field: 'room' | 'account' = 'room';
    private busy = false;
    private hint = '';
    constructor(opts: Room) {
        this.draft = {
            ...opts,
            account: opts.account ?? '',
            seat: [1, 2, 3, 4].includes(opts.seat) ? opts.seat : 1,
        };
        if (!valid(this.draft.account)) this.field = 'account';
    }

    touch(x: number, y: number): 'close' | Room | undefined {
        const hit = (cx: number, cy: number, w: number, h: number) =>
            Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2;
        if (hit(195, 652, 224, 46)) return 'close';
        if (this.busy) return;
        for (const [i, f] of FIELDS.entries()) {
            if (hit(195, fieldY(i), 334, 56)) {
                this.field = f;
                this.hint = '';
                return;
            }
        }
        for (let i = 0; i < 4; i++) {
            if (hit(seatX(i), 282, 78, 46)) {
                this.draft.seat = i + 1;
                return;
            }
        }
        for (const [i, key] of KEYS.entries()) {
            if (!hit(keyX(i), keyY(i), 101, 47)) continue;
            const value = this.draft[this.field];
            if (key === '清空') this.draft[this.field] = '';
            else if (key === '退格')
                this.draft[this.field] = value.slice(0, -1);
            else if (value.length < 6) this.draft[this.field] = value + key;
            else this.draft[this.field] = key;
            this.hint = '';
            return;
        }
        if (hit(195, 591, 324, 54)) {
            for (const f of FIELDS) {
                if (valid(this.draft[f])) continue;
                this.field = f;
                this.hint =
                    f === 'room' ? '请输入六位房号' : '请输入六位测试账号';
                return;
            }
            this.busy = true;
            return { ...this.draft };
        }
    }

    draw(
        g: CanvasRenderingContext2D,
        message: string,
        connecting: boolean,
    ): void {
        this.busy = connecting;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(8,42,58,.7)';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 10, 6, 370, 681, 27, '#def5ed');
        pill(g, 21, 16, 348, 80, 21, INK);
        label(g, '好友冒险', 94, 41, 22, PAPER);
        pill(g, 186, 25, 164, 32, 16, '#d4f9e6');
        label(
            g,
            (this.draft.platform === 'wx' ? '微信' : '抖音') +
                '  ·  ' +
                this.draft.job +
                '  ·  1～4 人',
            268,
            41,
            14,
            INK,
            150,
        );
        label(
            g,
            '仅供联机测试 · 请使用虚拟编号，勿输入密码',
            195,
            76,
            13,
            '#fff0ad',
            325,
        );
        for (const [i, f] of FIELDS.entries()) {
            const y = fieldY(i),
                selected = this.field === f;
            pill(g, 28, y - 28, 334, 56, 15, selected ? TEAL : PAPER);
            pill(g, 31, y - 25, 328, 50, 12, PAPER);
            label(
                g,
                i ? '好友房号' : '测试账号',
                84,
                y,
                15,
                selected ? TEAL : INK,
            );
            const value = this.draft[f];
            for (let n = 0; n < 6; n++) {
                const x = 150 + n * 36;
                pill(
                    g,
                    x - 15,
                    y - 19,
                    30,
                    38,
                    9,
                    selected ? '#d4f6eb' : '#e9f2f2',
                );
                label(g, value[n] ?? '–', x, y, 22, value[n] ? INK : '#83aca7');
            }
        }
        label(
            g,
            '好友使用同一房号，账号和席位各不相同',
            195,
            243,
            13,
            '#3f686e',
        );
        for (let i = 0; i < 4; i++) {
            const selected = this.draft.seat === i + 1;
            pill(g, seatX(i) - 39, 259, 78, 46, 15, selected ? TEAL : PAPER);
            label(
                g,
                i + 1 + ' 号位',
                seatX(i),
                282,
                16,
                selected ? PAPER : INK,
            );
        }
        for (const [i, key] of KEYS.entries()) {
            const x = keyX(i),
                y = keyY(i);
            pill(g, x - 50, y - 20, 100, 46, 14, '#b1d9d4');
            pill(
                g,
                x - 50,
                y - 23,
                100,
                46,
                14,
                key.length === 1 ? PAPER : '#c8e9e6',
            );
            label(g, key, x, y, key.length === 1 ? 22 : 15, INK);
        }
        const hint = connecting ? '正在连接好友世界…' : this.hint || message;
        label(
            g,
            hint || '点选账号或房号，输入新数字即可替换',
            195,
            551,
            13,
            hint && !connecting && !message.startsWith('单机进度')
                ? '#a43f27'
                : '#37656b',
            336,
        );
        pill(g, 33, 568, 324, 53, 24, connecting ? '#80a9ac' : '#cb8b30');
        pill(g, 33, 564, 324, 53, 24, connecting ? '#c1dfdd' : '#ffda74');
        label(
            g,
            connecting ? '连接中…' : '创建或加入世界',
            195,
            591,
            19,
            connecting ? INK : '#68400e',
        );
        label(g, '返回单机', 195, 652, 16, TEAL);
        g.restore();
    }
}
