import { MINI as C } from '../../configs/mini.ts';

type Finger = { identifier: number; clientX: number; clientY: number };
type TouchHandler = (e: { changedTouches: Finger[] }) => void;
type Bounds = { top: number; left: number; right: number; bottom: number };
type Metrics = {
    windowWidth: number;
    windowHeight: number;
    pixelRatio: number;
    safeArea?: Bounds;
};
export interface Host {
    createCanvas(): HTMLCanvasElement;
    createOffscreenCanvas?(options: {
        type: 'webgl';
        width: number;
        height: number;
    }): HTMLCanvasElement;
    createImage(): HTMLImageElement;
    getWindowInfo?(): Metrics;
    getSystemInfoSync(): Metrics;
    getMenuButtonBoundingClientRect?(): Bounds;
    getStorageSync(key: string): unknown;
    setStorageSync(key: string, value: string): void;
    onTouchStart(callback: TouchHandler): void;
    onTouchMove(callback: TouchHandler): void;
    onTouchEnd(callback: TouchHandler): void;
    onTouchCancel(callback: TouchHandler): void;
    onHide(callback: () => void): void;
    onShow(callback: () => void): void;
    onWindowResize?(callback: () => void): void;
}
export function viewport(host: Host) {
    const info = host.getWindowInfo?.() ?? host.getSystemInfoSync();
    const { windowWidth: w, windowHeight: h, safeArea: s } = info;
    const left = Math.max(0, s?.left ?? 0),
        right = Math.min(w, s?.right ?? w);
    let top = Math.max(0, s?.top ?? 0);
    try {
        const rect = host.getMenuButtonBoundingClientRect?.();
        if (rect && rect.bottom > 0 && rect.bottom < h / 3)
            top = Math.max(top, rect.bottom + 4);
    } catch {
        top += 40;
    }
    const bottom = Math.min(h, s?.bottom ?? h);
    const scale = Math.min((right - left) / C.width, (bottom - top) / C.height);
    return {
        w,
        h,
        dpr: Math.min(info.pixelRatio || 1, C.dprLimit),
        safeExtra: Math.max(0, ((bottom - top) / scale - C.height) / 2),
        scale,
        x: (left + right - C.width * scale) / 2,
        y: (top + bottom - C.height * scale) / 2,
    };
}
export async function loadImages(host: Host) {
    const images: Record<string, HTMLImageElement> = {};
    await Promise.all(
        C.assets.map(
            (name) =>
                new Promise<void>((resolve, reject) => {
                    const image = host.createImage();
                    image.onload = () => {
                        images[name] = image;
                        resolve();
                    };
                    image.onerror = () =>
                        name === 'cloth_fit' || name === 'map_sprites' || name === 'map_frame' || name === 'map_button'
                            ? resolve()
                            : reject(new Error(name));
                    image.src = 'assets/' + name + '.webp';
                }),
        ),
    );
    return images;
}
