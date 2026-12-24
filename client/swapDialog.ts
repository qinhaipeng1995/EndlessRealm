import { GEAR } from '../configs/equipment.ts';
import { bagSize } from '../shared/equipment.ts';
import type { Quick } from '../shared/loadout.ts';
import { swapName, viewIssue, type SwapView, type SwapCommand, type WearCommand } from '../shared/swap.ts';
import { QuickBag, type BagState } from './mini/quickBag.ts';
import { ICON_CELL, ICON_COLUMNS, ICON_NAMES } from './mini/icon.ts';
import { weightPanel } from './mini/weightPanel.ts';
import { badge, drawSwap, swapToast } from './mini/swapPanel.ts';

function painter(canvas: HTMLCanvasElement, w: number, h: number) {
    canvas.width = w * 2;
    canvas.height = h * 2;
    const g = canvas.getContext('2d')!;
    g.scale(2,2);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    return g;
}

export function markSwaps(root: HTMLElement, toast?: SwapView | true) {
    root.querySelectorAll<HTMLCanvasElement>('canvas.swap-tag').forEach(c => {
        badge(painter(c,64,26),33,16);
    });
    if (!toast) return;
    const c = document.createElement('canvas');
    c.className = 'swap-toast';
    c.setAttribute('role','status');
    c.setAttribute('aria-label', toast === true ? '刚换下的装备已保护' : toast.message+'，'+toast.returned);
    const g = painter(c,198,58);
    g.translate(-96,-278);
    swapToast(g,toast === true ? undefined : toast);
    root.querySelector('.gear-model')!.append(c);
    setTimeout(() => c.remove(), 2600);
}

async function assets() {
    const icons = document.createElement('canvas');
    const d = ICON_CELL;
    icons.width = ICON_COLUMNS*d;
    icons.height = Math.ceil(ICON_NAMES.length/ICON_COLUMNS)*d;
    const atlas = new Image();
    atlas.src = 'client/assets/wardrobe_items.webp';
    await Promise.all([atlas.decode(), ...['stone','heart','sword','shield'].map(async name => {
        const img = new Image();
        img.src = 'client/assets/icons/'+name+'.svg';
        const i = ICON_NAMES.indexOf(name);
        try {
            await img.decode();
            icons.getContext('2d')!.drawImage(img,i%ICON_COLUMNS*d,Math.floor(i/ICON_COLUMNS)*d,d,d);
        } catch { /* 保留属性文字。 */ }
    })]);
    return {icons,atlas};
}
let pictures: ReturnType<typeof assets> | undefined;

// 与小游戏共用画稿和分解选择逻辑，网页提供可聚焦的原生按钮。
export function swapDialog(
    root: HTMLElement, read: () => BagState, view: SwapView | undefined,
    send: (cmd: SwapCommand | WearCommand | Quick, done: (error?: string) => void) => void,
    finish: (message: string, result?: SwapView) => void, weights = false,
) {
    const dialog = document.createElement('dialog');
    const canvas = document.createElement('canvas');
    const g = painter(canvas,390,693);
    const quick = weights || view ? undefined : new QuickBag(read(),'recycle');
    let busy = false, error = '', stamp = '', stale = '';
    let art: Awaited<ReturnType<typeof assets>>;
    dialog.className = 'swap-dialog';
    dialog.setAttribute('aria-label',weights?'穿戴负重':view?.manual?'穿戴对比':view ? '换回对比' : '快捷分解');
    dialog.onclick = event => event.stopPropagation();
    dialog.oncancel = event => { event.preventDefault(); if (!busy) close(); };
    root.append(dialog);
    dialog.showModal();
    const timer = setInterval(() => {
        if (!dialog.isConnected) { clearInterval(timer); return; }
        const b = read();
        if (art && !busy && stamp !== [b.inventory.revision,b.level,b.job,b.extras?.[3]].join('/')) draw();
    },250);
    function close(message = '', result?:SwapView) {
        clearInterval(timer);
        dialog.close();
        dialog.remove();
        finish(message,result);
    }
    function target(name:string,x:number,y:number,w:number,h:number,run:()=>void) {
        const button = document.createElement('button');
        button.setAttribute('aria-label',name);
        Object.assign(button.style,{
            left:(x-w/2)/3.9+'%',top:(y-h/2)/6.93+'%',width:w/3.9+'%',height:h/6.93+'%',
        });
        button.onclick = event => {
            event.stopPropagation();
            if (!busy && dialog.open) run();
        };
        dialog.append(button);
    }
    function submit(cmd: SwapCommand | WearCommand | Quick) {
        busy = true;
        error = '';
        draw();
        send(cmd, issue => {
            busy = false;
            if (!dialog.isConnected) return;
            if (view && issue) { error = issue; draw(); return; }
            close(issue || view?.message || quick!.success,view);
        });
    }
    function draw() {
        const b = read();
        stamp = [b.inventory.revision,b.level,b.job,b.extras?.[3]].join('/');
        dialog.replaceChildren(canvas);
        g.clearRect(0,0,390,693);
        if(weights) {
            weightPanel(g,b.inventory,b.job,b.extras?.[3]??0,b.level,b.isMage,art.atlas);
            target('返回背包',195,601,330,46,()=>close());
        } else if (view) {
            const issue = stale ||= viewIssue(b.inventory,b.level,b.job,b.extras?.[3]??0,view);
            canvas.setAttribute('aria-label',['当前穿戴',swapName(view.now,view.job),view.manual?'准备穿上':'换回旧装',swapName(view.old,view.job),view.weight,view.bonus,view.trained,
                ...GEAR.affixes.map(k=>GEAR.labels[k]+view.before[k]+' → '+view.after[k]),issue || error].join('，'));
            drawSwap(g,view,b.isMage,art.atlas,art.icons,issue,busy,error,bagSize(b.inventory)>=GEAR.capacity);
            if (busy) return;
            target('关闭',346,195,44,44,()=>close());
            target(issue||error?'返回背包':'保留当前',100,634,140,48,()=>close());
            if (!issue) target(error?'重试':view.manual?'确认穿戴':'一键换回',270,634,180,48,()=>{
                const live = read();
                if (viewIssue(live.inventory,live.level,live.job,live.extras?.[3]??0,view)) draw();
                else submit(view.command);
            });
        } else if (quick) {
            quick.draw(g,b,art.atlas,art.icons);
            if (busy) return;
            for (const {name,x,y,w,h} of quick.targets) target(name || '关闭',x,y,w,h,()=>{
                const result = quick.touch(x,y,read());
                if (result === 'cancel') close();
                else if (result) submit(result);
                else draw();
            });
        }
    }
    (pictures ??= assets()).then(images => {
        art = images;
        if (dialog.isConnected) draw();
    }, () => {
        pictures = undefined;
        if (dialog.isConnected) close('装备图集读取失败，请重试');
    });
}
