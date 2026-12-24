// 只把当次 onClose 的确定完成事件交给领取事务。show 成功不是发奖凭据。
export type VideoResult = 'complete' | 'cancel' | 'error';
type Close = (r?: { isEnded?: boolean; count?: number }) => void;
type Video = {
    load(): Promise<unknown>;
    show(): Promise<unknown>;
    onClose(cb: Close): void;
    offClose?(cb: Close): void;
    onError(cb: () => void): void;
    offError?(cb: () => void): void;
    destroy?(): void;
};
export interface AdHost {
    createRewardedVideoAd?(o: { adUnitId: string }): Video;
}
export function configuredVideo(host: AdHost, id?: string) {
    const unit = id?.trim();
    if (!unit || typeof host.createRewardedVideoAd !== 'function') return undefined;
    return platformVideo(host, unit);
}
export function platformVideo(host: AdHost, id: string) {
    let busy = false;
    return (): Promise<VideoResult> =>
        new Promise((resolve) => {
            if (busy || !id || !host.createRewardedVideoAd) return resolve('error');
            busy = true;
            let ad: Video,
                done = false,
                showing = false;
            const finish = (result: VideoResult) => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                try {
                    ad?.offClose?.(close);
                } catch {}
                try {
                    ad?.offError?.(error);
                } catch {}
                try {
                    ad?.destroy?.();
                } catch {}
                busy = false;
                resolve(result);
            };
            const error = () => finish('error');
            const close: Close = (r) =>
                finish(showing && r?.isEnded === true ? 'complete' : 'cancel');
            let timer = setTimeout(error, 12000);
            try {
                ad = host.createRewardedVideoAd({ adUnitId: id });
                ad.onClose(close);
                ad.onError(error);
                Promise.resolve(ad.load())
                    .then(() => {
                        if (done) return;
                        clearTimeout(timer);
                        timer = setTimeout(error, 180000);
                        showing = true;
                        return ad.show();
                    })
                    .catch(error);
            } catch {
                error();
            }
        });
}
