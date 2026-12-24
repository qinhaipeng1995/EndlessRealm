import { createFittingRenderer } from './wardrobeScene.ts';
import type { FittingPose } from './partyFitting.ts';
import { webJadeFit } from './webJadeFit.ts';

const studio = createFittingRenderer(new OffscreenCanvas(384, 384));
const frame = new OffscreenCanvas(444, 444);
const pen = frame.getContext('2d');

// 跨线程复制会改变对象引用，纯旋转时复用上帧的衣装，避免反复重配挂件和材质。
let previous: FittingPose['look'] | undefined, signature = '';
self.onmessage = async ({ data }: MessageEvent<FittingPose>) => {
    try {
        const key = JSON.stringify(data.look);
        if (previous && signature === key) data.look = previous;
        else { previous = data.look; signature = key; }
        const fit=data.jade?await webJadeFit(data.job==='血怒战士'):undefined;
        if(!pen||!studio?.(pen,data.mage,data.look,data.angle,data.time,0,fit,data.job))throw Error();
        const bitmap = frame.transferToImageBitmap();
        self.postMessage(bitmap, { transfer: [bitmap] });
    } catch {
        self.postMessage(null);
    }
};
