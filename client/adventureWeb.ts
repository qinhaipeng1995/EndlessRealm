import { Adventure } from './mini/adventure.ts';
import { WorldMap, type MapAction } from './mini/map.ts';
import { exploreCommand } from './mini/exploration.ts';
import { visitClock } from './mini/visit.ts';
import type { Battle } from '../shared/battle.ts';
import type { PartyLink } from './partyLink.ts';
import type { Images } from './mini/adventureArt.ts';
export function webAdventure(
    get: () => Battle,
    link: () => PartyLink | undefined,
    canvas: HTMLCanvasElement,
    free: () => boolean,
    stop: () => void,
    layer: ConstructorParameters<typeof Adventure>[0],
    send: ConstructorParameters<typeof Adventure>[1],
) {
    const over = document.createElement('canvas');
    over.width = 780;
    over.height = 1386;
    over.style.cssText = 'pointer-events:none;z-index:7';
    canvas.parentElement!.append(over);
    const ctx = over.getContext('2d')!;
    ctx.scale(2, 2);
    const images: Images = {};
    let map: WorldMap | undefined,
        px = -1,
        ready = false;
    const desk = new Adventure((which, id) => {
        if(which==='locate'){
            const target=new WorldMap(get(),link()?.report);
            if(id&&target.focusBoss(get(),id))map=target;else desk.message='装备已变化，请刷新地图';
            return;
        }
        if (which === 'map') {
            map = new WorldMap(get(), link()?.report);
            return;
        }
        layer(which, id);
    }, send);
    const paths: Record<string, string> = {
        gifts:'client/assets/gifts.webp',
        // 远征图册与练习沿用网页战场和试衣素材，不单独烘焙一份人物。
        vanguard: 'client/assets/vanguard.webp',
        jade_idle: 'client/assets/jade_idle.webp',
        cloth_fit: 'client/assets/cloth_fit.webp',
        jelly_faces: 'client/assets/jelly_faces.webp',
        gate: '../docs/art/fb01/camp_r1.png',
        friends: '../docs/art/fb01_b/friends.png',
        courtyard: '../docs/art/fb01_b/courtyard.png',
        itemsHD: '../docs/art/fb01_b/wardrobe_items_hd.webp',
    };
    const keys = [
        'hero',
        'mage',
        'hero_states',
        'wardrobe_garden',
        'wardrobe_items',
        'gear',
        'camp',
        'creatures',
        'bosses',
        'meadow',
        'map_frame',
        'map_sprites',
        ...Object.keys(paths),
    ];
    Promise.all(
        keys.map(
            (name) =>
                new Promise<void>((resolve) => {
                    const im = new Image();
                    im.onload = () => {
                        images[name] = im;
                        resolve();
                    };
                    im.onerror = () => resolve();
                    im.src =
                        paths[name]?.replace('../docs/', 'docs/') ??
                        'client/mini/assets/' + name + '.webp';
                }),
        ),
    ).then(() => {
        ready = !!images.gear && !!images.meadow;
    });
    function handle(action?: MapAction) {
        if (!action) return;
        map = undefined;
        if (action === 'close') return;
        if (action === 'camp') return layer('camp');
        send(exploreCommand(get(), action).command, (err) => {
            if (err) desk.message = err;
        });
    }
    const xy = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        return [
            ((e.clientX - r.left) * 390) / r.width,
            ((e.clientY - r.top) * 693) / r.height,
        ] as const;
    };
    // 触屏的合成 click 可能落在刚打开的面板上，仅消费同一指针的后续点击。
    let consumed = -1;
    document.addEventListener('click',e=>{
        if(consumed<0||!e.isTrusted||!e.detail)return;
        consumed=-1;
        e.preventDefault();e.stopImmediatePropagation();
    },true);
    const stopTap = (e: PointerEvent) => {
        consumed=e.pointerId;
        e.stopImmediatePropagation();
        e.preventDefault();
        stop();
    };
    document.addEventListener(
        'pointerdown',
        (e) => {
            consumed=-1;
            if (!ready || !free() || !desk.b || !canvas.parentElement!.contains(e.target as Node))
                return;
            const [x, y] = xy(e);
            if(desk.bonus?.touch(x,y)||map&&!link()&&desk.bonus?.mapTap(x,y)){
                if(map&&desk.bonus?.view){map=undefined;desk.b=get()}
                stopTap(e);return;
            }
            if (map) {
                px = e.pointerId;
                stopTap(e);
                canvas.setPointerCapture(px);
                handle(map.start(x, y, get()));
                return;
            }
            if (!desk.active && get().hp && (e.target as Element).closest('#later,#bag,#settings')) return;
            if (desk.touch(x, y)) stopTap(e);
        },
        true,
    );
    document.addEventListener(
        'pointermove',
        (e) => {
            if (px === e.pointerId && map) map.move(...xy(e));
        },
        true,
    );
    document.addEventListener(
        'pointerup',
        (e) => {
            if (px === e.pointerId && map) {
                const [x, y] = xy(e);
                handle(map.end(x, y, get()));
            }
            px = -1;
        },
        true,
    );
    document.addEventListener(
        'pointercancel',
        () => {
            px = -1;
        },
        true,
    );
    let last = Date.now();
    return {
        desk,
        blocked: () => !!map || desk.active || !get().hp,
        draw() {
            const b = get(),
                session = link(),
                time = Date.now();
            if (!session && !desk.bonus?.view && (map || desk.active || !free())) visitClock(b, time - last);
            last = time;
            over.hidden = !free() || !ready;
            const later = document.getElementById('later')!;
            later.hidden = over.hidden || !b.points || !b.hp || !!map || desk.active;
            const stick=document.getElementById('stick')!;
            stick.style.bottom=desk.spoils.receipt?'6%':'';
            desk.spoils.show(!over.hidden&&!map&&!desk.active&&!!b.hp&&!b.warning&&!desk.quiet);
            if (over.hidden) return;
            if(desk.bonus?.view)document.getElementById('slowRow')!.hidden=true;
            if (!b.hp) map = undefined;
            over.style.pointerEvents=desk.active||map?'auto':'none';
            over.style.touchAction='none';
            ctx.clearRect(0, 0, 390, 693);
            if(map){
                map.draw(ctx,b,images.map_sprites,images.map_frame,session?.peers,images.wardrobe_items);
                if(!session)desk.bonus?.map(ctx,images,b,map.lostAt(b));
            }
            else desk.draw(ctx, b, images, session?.peers, !!b.points && !document.getElementById('slowRow')!.hidden, true);
        },
    };
}
