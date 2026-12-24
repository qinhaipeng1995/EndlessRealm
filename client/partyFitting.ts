import type { Appearance } from '../shared/appearance.ts';

export type FittingPose = {
    job?: string;
    jade?: boolean;
    mage: boolean;
    look: Appearance;
    angle: number;
    time: number;
};
type Paint = (bitmap: ImageBitmap | null) => void;
let worker: Worker | undefined;
let painting: Paint | undefined;
let next: { pose: FittingPose; paint: Paint } | undefined;
let failed = false;

// 只保存当前用户一张可交付首帧。试穿、转身、换职业或换账号时绝不借用不匹配的姿态。
let priming: FittingPose | undefined;
let first: { pose: FittingPose; bitmap: ImageBitmap } | undefined;
function matches(a: FittingPose, b: FittingPose) {
    return a.job === b.job && a.jade === b.jade && a.mage === b.mage &&
        a.angle === b.angle && a.look.glow === b.look.glow &&
        a.look.sets.length === b.look.sets.length &&
        a.look.sets.every((set, i) => set === b.look.sets[i] &&
            a.look.armor?.[i] === b.look.armor?.[i] &&
            (a.look.qualities?.[i] ?? 0) === (b.look.qualities?.[i] ?? 0));
}
function discard() {
    first?.bitmap.close();
    first = undefined;
}
export function primeFitting(job: string, mage: boolean, look: Appearance) {
    if (painting || failed || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
    discard();
    const pose = { job, jade: job === '御剑使'||job==='血怒战士', mage, look, angle: mage ? -.29 : .32, time: 0 };
    priming = pose;
    requestFitting(pose, () => {});
}

function fallback() {
    failed = true;
    discard();
    priming = undefined;
    worker?.terminate();
    worker = undefined;
    const paint = next?.paint ?? painting;
    next = painting = undefined;
    paint?.(null);
}

// 联机轮询与穿戴回执共用主线程。这里只传外观，首帧编译和模型构建留在线程内。
// 拖动或切换装备时只保留最新请求，避免过期帧盖住新预览。
export function requestFitting(pose: FittingPose, paint: Paint) {
    if (failed || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined')
        return paint(null);
    if (first) {
        const cached = first;
        first = undefined;
        if (matches(cached.pose, pose)) {
            try { paint(cached.bitmap); } finally { cached.bitmap.close(); }
            return;
        }
        cached.bitmap.close();
    }
    if (painting) {
        if (priming && matches(priming, pose)) {
            // 玩家在预热途中已经点开，直接接管这次回包。
            priming = undefined;
            painting = paint;
            return;
        }
        priming = undefined;
        next = { pose, paint };
        return;
    }
    painting = paint;
    try {
        if (!worker) {
            worker = new Worker('client/play.js', { name: 'party-fitting' });
            worker.onerror = (event) => {
                event.preventDefault();
                fallback();
            };
            worker.onmessageerror = fallback;
            worker.onmessage = ({ data }: MessageEvent<ImageBitmap | null>) => {
                if (!data) return fallback();
                const present = painting;
                painting = undefined;
                if (priming) {
                    const pose = priming;
                    priming = undefined;
                    first = { pose, bitmap: data };
                    setTimeout(() => { if (first?.pose === pose) discard(); }, 20000);
                    return;
                }
                if (next) {
                    data.close();
                    const job = next;
                    next = undefined;
                    requestFitting(job.pose, job.paint);
                    return;
                }
                try {
                    present?.(data);
                } finally {
                    data.close();
                }
            };
        }
        worker.postMessage(pose);
    } catch {
        fallback();
    }
}
