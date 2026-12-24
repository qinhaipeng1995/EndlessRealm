import type { Battle } from '../shared/battle.ts';
import { AD } from '../configs/incentives.ts';
import { dayKey, deposit, type Box } from '../shared/incentives.ts';

type Mail = { day: number; boxes: Box[] };
// 联机角色和本机进度独立。仅保留本席已结算的开箱资格，不复制任何联机资产。
// 同一个人在房间之间移动、重连或反复离房，同一资格仍由 issued 去重。
export function campMail(
    platform: string,
    read: (k: string) => unknown,
    write: (k: string, value: string) => void,
) {
    const key = (b: Battle) => 'endless-realm.ad01.' + platform + (b.isMage ? '.mage' : '.sword');
    let seen = '';
    function inbox(b: Battle, day: number): Mail {
        const data = JSON.parse(String(read(key(b)) || 'null'));
        if (
            data?.day === day &&
            Array.isArray(data.boxes) &&
            data.boxes.length <= AD.limit.box &&
            data.boxes.every(
                (q: Box) =>
                    q &&
                    typeof q.key === 'string' &&
                    q.key.startsWith('party/') &&
                    Number.isSafeInteger(q.wave) &&
                    q.wave > 0 &&
                    typeof q.kind === 'string',
            )
        )
            return data;
        return { day, boxes: [] };
    }
    return {
        observe(b: Battle) {
            const p = b.benefits;
            if (!p?.boxes.length || p.day !== dayKey()) return;
            const id = key(b) + '/' + p.day + '/' + p.boxes.at(-1)!.key;
            if (id === seen) return;
            try {
                const cache = inbox(b, p.day),
                    before = cache.boxes.length;
                for (const { key, wave, kind } of p.boxes) {
                    if (cache.boxes.length >= AD.limit.box) break;
                    const stamp = 'party/' + key;
                    if (!cache.boxes.some((q) => q.key === stamp))
                        cache.boxes.push({ key: stamp, wave, kind });
                }
                if (before !== cache.boxes.length) write(key(b), JSON.stringify(cache));
                seen = id;
            } catch {} // 不因本机存储故障中断联机，下一次快照可重试
        },
        deliver(b: Battle) {
            let count = 0;
            try {
                const day = dayKey();
                for (const box of inbox(b, day).boxes) if (deposit(b, box, day)) count++;
                if (count) b.checkpoint++;
            } catch {}
            return count;
        },
    };
}
