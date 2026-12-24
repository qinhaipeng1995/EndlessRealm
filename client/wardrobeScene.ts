import * as T from 'three';
import { appearance, type Appearance } from '../shared/appearance.ts';
import { makeHero } from './models.ts';
import { prepareBlink } from './wardrobePortrait.ts';
import { requestFitting } from './partyFitting.ts';
import { makeJadeFit, type JadeData } from './jadeFitting.ts';
import { webJadeFit } from './webJadeFit.ts';

type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// 背包重绘会替换显示画布。复用一个离屏上下文和每职业一套关节。
export function makeStudio() {
    return createFittingRenderer(document.createElement('canvas'));
}
export function createFittingRenderer(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    size = 384,
    overlay = false,
) {
    const context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
    });
    if (!context) return;
    const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
    renderer.setSize(size, size, false);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-50, 50, 50, -50, 1, 400);
    camera.position.set(0, 68, 200);
    camera.lookAt(0, 42, 0);
    const key = new T.DirectionalLight(0xfff1df, 2.45);
    key.position.set(-5, 8, 6);
    if (!overlay) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        key.castShadow = true;
        key.position.set(-70, 146, 94);
        key.target.position.set(0, 42, 0);
        scene.add(key.target);
        Object.assign(key.shadow.camera, {
            left: -54,
            right: 54,
            top: 54,
            bottom: -54,
            near: 50,
            far: 245,
        });
        key.shadow.camera.updateProjectionMatrix();
        key.shadow.mapSize.set(512, 512);
        key.shadow.normalBias = 0.26;
        key.shadow.bias = -0.00025;
        key.shadow.intensity = 0.56;
    }
    const rim = new T.DirectionalLight(0xffdfac, 4.8);
    rim.position.set(-4, 3, -4);
    const fill = new T.DirectionalLight(0xfff3ec, 1.32);
    fill.position.set(2, 0.5, 6);
    scene.add(key, rim, fill, new T.HemisphereLight(0xfffaff, 0xebc7ba, 1.24));
    const rigs = new Map<
        number,
        ReturnType<typeof makeHero> & { blink: ReturnType<typeof prepareBlink> }
    >();
    const sole = new T.Vector3();
    const bladePose = new T.Quaternion().setFromEuler(
        new T.Euler(0.08, -0.18, 0.36),
    );
    function contact(
        g: Pen,
        x: number,
        y: number,
        w: number,
        h: number,
        opacity: number,
    ) {
        g.save();
        g.translate(x, y);
        g.scale(w, h);
        const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        shadow.addColorStop(0, 'rgba(60,34,39,' + opacity + ')');
        shadow.addColorStop(1, 'rgba(60,34,39,0)');
        g.fillStyle = shadow;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
    }
    let loaded:JadeData|undefined;
    let jade:ReturnType<typeof makeJadeFit>|undefined;
    const render = (
        g: Pen,
        mage: boolean,
        look: Appearance,
        angle: number,
        t: number,
        slot = 0,
        data?: JadeData,
        job?: string,
    ) => {
        if (context.isContextLost()) return false;
        if (data) {
            for(const other of rigs.values())other.root.visible=false;
            if(!jade||loaded!==data){
                jade?.dispose();
                loaded=data;
                jade=makeJadeFit(data);
                scene.add(jade.root);
            }
            jade.root.visible=true;
            jade.pose(look,angle,t);
            // 御剑使使用下面的三处接触阴影，模型本身不投射或接收阴影贴图。
            renderer.shadowMap.autoUpdate = false;
            renderer.render(scene,camera);
            if(!overlay)g.clearRect(0,0,444,444);
            contact(g,222,405,121,20,.21);
            for(const x of job==='血怒战士'?[-.26,.26]:[-.075,.277]){
                sole.set(x,-.95,.2).applyMatrix4(jade.center.matrixWorld).project(camera);
                contact(g,222*(1+sole.x),222*(1-sole.y),37,9,.47);
            }
            g.drawImage(canvas,0,0,444,444);
            return true;
        }
        if(jade)jade.root.visible=false;
        const id = slot * 2 + Number(mage);
        let h = rigs.get(id);
        if (!h) {
            const hero = makeHero(mage, true);
            h = { ...hero, blink: prepareBlink(hero.eyes!.geometry) };
            if (!overlay)
                h.root.traverse((obj) => {
                    if (obj instanceof T.Mesh && !obj.material.transparent) {
                        obj.castShadow = true;
                        obj.receiveShadow = true;
                    }
                });
            rigs.set(id, h);
            scene.add(h.root);
        }
        for (const other of rigs.values()) other.root.visible = other === h;
        h.dress(look,job);
        const breath = Math.sin(t * 2.3);
        h.root.rotation.y = angle;
        h.root.scale.setScalar(mage ? 0.92 : 0.965);
        if (!mage) h.root.scale.x *= -1;
        h.head.scale.setScalar(mage ? 0.93 : 0.86);
        const heavy=job==='血怒战士';
        h.body.scale.set(heavy?1.19:1,1.07,heavy?1.09:1);
        if(heavy) h.head.scale.x*=.92;
        h.legs[0].position.x = -7.5;
        h.legs[1].position.x = 7.5;
        h.legs[0].rotation.y = -0.38;
        h.legs[1].rotation.y = 0.24;
        h.ribbon.scale.x = mage ? 1 : 0.85;
        h.body.position.y = 27 + breath * 0.58;
        h.head.rotation.set(
            -0.09 + 0.018 * breath,
            0.055 * Math.sin(t * 1.6),
            0.03 * Math.cos(t * 1.3),
        );
        h.blink(
            1 -
                T.MathUtils.smoothstep(
                    Math.abs((t % 3.65) - 2.4),
                    0.028,
                    0.115,
                ),
        );
        h.tail.rotation.set(
            0.06 * Math.sin(t * 2.3 - 0.6),
            0.11 * Math.sin(t * 2),
            0.04 * breath,
        );
        h.ribbon.rotation.set(
            0.08 + 0.12 * Math.sin(t * 3),
            (mage ? 0.07 : -0.04) + 0.15 * Math.sin(t * 2.1),
            0.1 * breath,
        );
        h.legs[0].rotation.z = -0.17;
        h.legs[1].rotation.z = 0.17;
        h.arms[0].rotation.set(mage ? -0.3 : -1.06, 0, mage ? -0.46 : -1.04);
        h.arms[1].rotation.set(-0.29, 0, mage ? 0.85 : 0.59);
        if (mage) h.pivot.rotation.set(0.43, 0, -1.14);
        else {
            // 以掌心为锚点，抵消前臂俯仰，保持剑脊在展示视角可见。
            h.pivot.quaternion
                .copy(h.arms[0].quaternion)
                .invert()
                .multiply(bladePose);
            h.pivot.scale.setScalar(1.03);
        }
        h.shine(t);
        renderer.shadowMap.autoUpdate = true;
        renderer.render(scene, camera);
        if (!overlay) g.clearRect(0, 0, 444, 444);
        if (!overlay) contact(g, 228, 408, 127, 25, 0.21);
        for (const leg of h.legs) {
            sole.set(0, -18, 2).applyMatrix4(leg.matrixWorld).project(camera);
            contact(g, 222 * (1 + sole.x), 222 * (1 - sole.y), 39, 10, 0.48);
        }
        g.drawImage(canvas, 0, 0, 444, 444);
        return true;
    };
    return Object.assign(render, {
        prepareJade(data: JadeData) {
            if (!jade || loaded!==data) {
                jade?.dispose();
                loaded=data;
                jade = makeJadeFit(data);
                jade.root.visible = false;
                scene.add(jade.root);
            }
        },
        warmJade(look: Appearance, first: number) {
            if (!jade) return true;
            if (!first) jade.pose(look, 0, 0);
            const parts = jade.center.children;
            // 逐组提交可见材质，避免首次画角色时集中编译所有程序。
            const end = Math.min(first + 6, parts.length);
            for (let i = first; i < end; i++) {
                if (parts[i].visible) renderer.compile(parts[i], camera, scene);
            }
            return end === parts.length;
        },
        dropJade() { jade?.dispose(); jade = loaded = undefined; },
    });
}

let studio: ReturnType<typeof makeStudio>;
let useModel = true;
let unavailable = false;

// 单人页和 file 试玩走原有主线程渲染器，只在休息或菜单空闲期逐步准备。
let pending = false, localStage = 0;
export function primeLocalJade(inventory: Parameters<typeof appearance>[0], idle: () => boolean) {
    if (pending || localStage < 0 || unavailable || !useModel || typeof requestIdleCallback === 'undefined') return;
    pending = true;
    requestIdleCallback(async deadline => {
        try {
            if (deadline.timeRemaining() < 5 || !idle() || localStage < 0) return;
            const data = await webJadeFit();
            if (!idle() || localStage < 0) return;
            if (!studio) {
                studio = makeStudio();
                if (!studio) localStage = -1;
            } else if (!localStage) {
                studio.prepareJade(data);
                localStage = 1;
            } else {
                const done = studio.warmJade(appearance(inventory, true), localStage - 1);
                localStage = done ? -1 : localStage + 6;
            }
        } catch {
            // 预热失败仍允许主动打开时走原有加载及图集回退。
            localStage = -1;
        } finally { pending = false; }
    });
}
const facing = new WeakMap<Element, number>();

export function dressingView(
    canvas: HTMLCanvasElement,
    mage: boolean,
    flat: () => void,
    online = false,
    jade = false,
    job?: string,
) {
    const rage=job==='血怒战士';
    jade ||= rage;
    let data:JadeData|undefined, loading=false;
    const mode =
        canvas.parentElement!.parentElement!.querySelector<HTMLButtonElement>(
            '.wear-mode',
        )!;
    const button = canvas.parentElement!;
    button.setAttribute('aria-label', '轻点试穿或还原，立体模式横拖转身');
    const g = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let pose: Appearance;
    const panel = canvas.closest('.gear-box')!;
    const veil = panel.closest<HTMLElement>('#veil');
    let angle = facing.get(panel) ?? (mage ? -0.29 : 0.32);
    let last = -Infinity,
        frame = 0;
    const visible = () => canvas.isConnected && !veil?.hidden;
    let inFlight: Appearance | undefined;
    function modelReady(now: number) {
        last = now;
        if (canvas.dataset.view !== 'model') {
            canvas.dataset.view = 'model';
            mode.textContent = '图集';
        }
        if (!reduced.matches) frame = requestAnimationFrame(tick);
    }
    function draw(now: number) {
        cancelAnimationFrame(frame);
        if (!visible()) return;
        if (useModel && !unavailable) {
            const time = reduced.matches ? 0 : now / 1000;
            if (online) {
                // 同一套装备转动时先呈现完成帧，再追赶最新角度。
                // 新衣装或新画布仍经试衣线程淘汰旧请求。
                if (inFlight === pose) return;
                const sent = inFlight = pose;
                const sentAngle = angle;
                requestFitting({ mage, look: pose, angle, time, jade, job }, (bitmap) => {
                    if (sent !== inFlight) return;
                    inFlight = undefined;
                    if (!visible() || !useModel) return;
                    if (!bitmap) {
                        unavailable = true;
                        useModel = false;
                        draw(performance.now());
                        return;
                    }
                    g.clearRect(0, 0, 444, 444);
                    g.drawImage(bitmap, 0, 0);
                    modelReady(now);
                    if (sentAngle !== angle) draw(performance.now());
                });
                // 预热命中时已同步呈现完整模型，跳过图集贴装和清屏。
                if (inFlight === sent && canvas.dataset.view !== 'model') {
                    canvas.dataset.view = 'flat';
                    mode.textContent = '图集';
                    flat();
                }
                return;
            }
            if (jade) localStage = -1;
            if(jade&&!data){
                canvas.dataset.view='flat';
                mode.textContent='图集';
                flat();
                if(!loading){
                    loading=true;
                    webJadeFit(rage).then(value=>{
                        data=value;
                        if(visible())draw(performance.now());
                    },()=>{
                        loading=false;
                        if(visible()){useModel=false;draw(performance.now())}
                    });
                }
                return;
            }
            try {
                studio ??= makeStudio();
                if (studio?.(g, mage, pose, angle, time, 0, data, job)) {
                    modelReady(now);
                    return;
                }
                unavailable = !studio;
            } catch {
                unavailable = true;
            }
            useModel = false;
        }
        mode.textContent = unavailable ? '图集模式' : '立体';
        mode.disabled = unavailable;
        canvas.dataset.view = 'flat';
        flat();
    }
    function tick(now: number) {
        if (!canvas.isConnected || veil?.hidden) return;
        const idleInterval = online && navigator.hardwareConcurrency <= 4 ? 100 : 40;
        if (now - last >= idleInterval) draw(now);
        else frame = requestAnimationFrame(tick);
    }
    mode.onclick = (e) => {
        e.stopPropagation();
        useModel = !useModel;
        draw(performance.now());
    };
    let dragWidth = 0, origin = 0,
        base = 0,
        moved = false;
    button.onpointerdown = (e) => {
        if (!e.isPrimary) return;
        moved = false;
        if (!useModel) return;
        dragWidth = button.clientWidth;
        origin = e.clientX;
        base = angle;
        button.setPointerCapture(e.pointerId);
    };
    button.onpointermove = (e) => {
        if (!useModel || !e.isPrimary || !button.hasPointerCapture(e.pointerId))
            return;
        const dx = e.clientX - origin;
        if (Math.abs(dx) < 5 && !moved) return;
        moved = true;
        angle = base + (dx * 5) / (dragWidth || button.clientWidth || 1);
        facing.set(panel, angle);
        draw(performance.now());
    };
    button.addEventListener(
        'click',
        (e) => {
            if (moved && e.detail) {
                e.stopImmediatePropagation();
                moved = false;
            }
        },
        true,
    );
    return (look: Appearance) => {
        pose = look;
        draw(performance.now());
    };
}
