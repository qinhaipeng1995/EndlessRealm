import type { PartyTransport } from '../partyLink.ts';

type Response = { statusCode: number; data: unknown };
export interface RequestHost {
    request(options: {
        url: string;
        method: 'POST';
        header: Record<string, string>;
        data: object;
        timeout: number;
        success: (response: Response) => void;
        fail: (reason: unknown) => void;
    }): unknown;
}
const TIMEOUT_MS = 2500;

export function miniTransport(host: RequestHost, url: string): PartyTransport {
    // 仅用于同一业务操作重发时的去重，身份和连接凭据均由服务端验证。
    const prefix = [Date.now(), Math.random(), Math.random()]
        .map((n) => n.toString(36))
        .join('-');
    let seq = 0;
    return {
        now: () => Date.now(),
        requestId: () => prefix + '-' + (++seq).toString(36),
        request(data) {
            return new Promise<Response>((resolve, reject) => {
                let task: { abort?: () => void } | undefined;
                // 个别宿主切到后台后不回调，恢复时让原动作沿用同一请求编号重试。
                const timer = setTimeout(() => {
                    reject(Error('联机请求超时'));
                    try {
                        task?.abort?.();
                    } catch {
                        // 已结束的请求无需二次中止。
                    }
                }, TIMEOUT_MS);
                try {
                    task = host.request({
                        url,
                        method: 'POST',
                        header: { 'content-type': 'application/json' },
                        data,
                        timeout: TIMEOUT_MS,
                        success(response) {
                            clearTimeout(timer);
                            resolve(response);
                        },
                        fail(reason) {
                            clearTimeout(timer);
                            reject(reason);
                        },
                    }) as typeof task;
                } catch (error) {
                    clearTimeout(timer);
                    reject(error);
                }
            });
        },
    };
}
