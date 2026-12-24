import { bindRage } from '../rage.ts';
import { isMage } from '../../shared/equipment.ts';
import type { Host } from './host.ts';
import type { JadeData } from '../jadeFitting.ts';

type Entry = {
    group?: string;
    path: string;
    bytes: number;
    crc: number;
    w: number;
    h: number;
};
export type Pack = {
    music?: string[];
    base: string;
    files: Record<string, Entry>;
};
type Reply<T> = { success: (v: T) => void; fail: () => void };
type Disk = {
    readFile?(o:Reply<{data:string}>&{filePath:string;encoding:string}):void;
    readFileSync(path: string): ArrayBuffer;
    copyFileSync(from: string, to: string): void;
    readdirSync(path: string): string[];
    unlinkSync(path: string): void;
};
type Device = Host & {
    rageFit?:JadeData['parts'];
    rageMoves?:Parameters<typeof bindRage>[1];
    jadeFit?:JadeData['parts'];
    hdPreview?: string;
    splitPreview?: boolean;
    loadSubpackage?(options: {
        name: string;
        success: () => void;
        fail: () => void;
    }): unknown;
    env?: { USER_DATA_PATH: string };
    getFileSystemManager?(): Disk;
    getNetworkType?(options: Reply<{ networkType: string }>): void;
    downloadFile?(
        options: Reply<{ statusCode: number; tempFilePath: string }> & {
            url: string;
        },
    ): { abort?(): void } | void;
    onNetworkStatusChange?(fn: (v: { networkType: string }) => void): void;
    onMemoryWarning?(fn: () => void): void;
};
import { swordJob } from '../vanguard.ts';

const COMMON = 1,
    REGION = 2,
    BOSS_ACTION = 4,
    BOSS_BODY = 8;
type Images = Record<string, HTMLImageElement>;
function makeTable() {
    const CRC = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let n = i;
        for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
        CRC[i] = n;
    }
    return CRC;
}
const CRC = /* @__PURE__ */ makeTable();
function valid(disk: Disk, path: string, f: Entry) {
    try {
        const data = new Uint8Array(disk.readFileSync(path));
        if (data.length !== f.bytes) return false;
        let n = -1;
        for (let i = 0; i < data.length; i++)
            n = (n >>> 8) ^ CRC[(n ^ data[i]) & 255];
        return ~n >>> 0 === f.crc;
    } catch {
        return false;
    }
}
function attempt<T>(
    start: (ok: (value: T) => void, fail: () => void) => void,
    ms = 12000,
) {
    return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(reject, ms);
        try {
            start(
                (value) => {
                    clearTimeout(timer);
                    resolve(value);
                },
                () => {
                    clearTimeout(timer);
                    reject();
                },
            );
        } catch (e) {
            clearTimeout(timer);
            reject(e);
        }
    });
}

export class Hd {
    mode = 0;
    wifi = true;
    open = false;
    saved = true;
    private low = false;
    private limited = false;
    private paused = false;
    private key: string;
    private original: Images = {};
    private images?: Images;
    private wanted: string[] = [];
    private failed = new Set<string>();
    private active?: { name: string };
    private waiting = false;
    private scene = '';
    private drill?: string;
    private flags = -1;
    private prefix = '';
    private disk?: Disk;
    private task: { abort?(): void } | void = undefined;
    private epoch = 0;
    private ready = new Set<string>();
    private pending = new Map<string, Promise<void>>();
    private unavailable = new Set<string>();
    private musicRequested = false;
    private async allowNetwork(epoch: number) {
        if (epoch !== this.epoch || this.waiting || this.paused) throw Error();
        if (this.wifi) {
            const net = await attempt<string>(
                (ok, fail) =>
                    this.device.getNetworkType!({
                        success: (r) => ok(r.networkType),
                        fail,
                    }),
                2500,
            );
            if (epoch !== this.epoch) throw Error();
            if (net !== 'wifi') {
                this.waiting = true;
                throw Error();
            }
        }
    }
    giftArt(){return this.requestGroup('guide',this.epoch)}
    get fittingLocal(){return !this.paused && this.quality!==1 && this.ready.has('wardrobe')}
    get generation(){return this.epoch}
    private async json(path:string){
        return JSON.parse((await attempt<{data:string}>((success,fail)=>{
            const disk=this.device.getFileSystemManager?.();
            if(!disk?.readFile)return fail();
            disk.readFile({filePath:path+'.json',encoding:'utf8',success,fail});
        })).data);
    }
    async jadeFitting(rage=false):Promise<JadeData>{
        const epoch=this.epoch;
        if(this.quality===1)throw Error();
        await this.requestGroup(rage?'music':'wardrobe',epoch);
        const path=rage?'packs/music/assets/rage-':'packs/wardrobe/assets/jade-';
        const parts=(rage?this.device.rageFit:this.device.jadeFit)??await this.json(path+'fit');
        if(epoch!==this.epoch||!Array.isArray(parts)||parts.length!==(rage?32:24))throw Error();
        const skin=this.device.createImage();
        await attempt<void>((ok,fail)=>{
            skin.onload=()=>ok();
            skin.onerror=fail;
            skin.src=path+'skin.webp';
        });
        if(epoch!==this.epoch)throw Error();
        return {parts,skin};
    }
    private async requestGroup(name: string, epoch: number) {
        if (this.ready.has(name)) return;
        if (this.unavailable.has(name) || !this.device.loadSubpackage)
            throw Error();
        const prior = this.pending.get(name);
        if (prior) return prior;
        const job = (async () => {
            await this.allowNetwork(epoch);
            if (epoch !== this.epoch) throw Error();
            try {
                await attempt<void>((success, fail) =>
                    this.device.loadSubpackage!({ name, success, fail }),
                );
                if (epoch === this.epoch) this.ready.add(name);
            } catch (e) {
                if (epoch === this.epoch) this.unavailable.add(name);
                throw e;
            }
        })();
        this.pending.set(name, job);
        try {
            await job;
        } finally {
            if (this.pending.get(name) === job) this.pending.delete(name);
        }
    }
    track(name: string) {
        if (!this.pack.music?.includes(name)) return name;
        if (this.ready.has('music')) return name;
        if (!this.musicRequested && !this.paused) {
            this.musicRequested = true;
            void this.requestGroup('music', this.epoch).then(
                () => this.redraw(),
                () => {},
            );
        }
        return 'bgfield';
    }
    soundPath(name: string) {
        const track = this.track(name);
        return (
            (this.pack.music?.includes(track) ? 'packs/music/' : '') +
            'assets/' +
            track +
            '.mp3'
        );
    }
    private device: Device;
    private pack: Pack;
    private redraw: () => void;
    private resize: () => void;
    constructor(
        device: Device,
        pack: Pack,
        platform: string,
        redraw: () => void,
        resize: () => void,
    ) {
        this.device = device;
        this.pack = pack;
        this.redraw = redraw;
        this.resize = resize;
        this.key = 'endless-realm.mini.' + platform + '.hd.v1';
        try {
            const settings = JSON.parse(
                String(device.getStorageSync(this.key)),
            );
            if ([0, 1, 2, 3].includes(settings.mode)) this.mode = settings.mode;
            this.wifi = settings.wifi !== false;
        } catch {}
        try {
            const info = device.getSystemInfoSync() as {
                benchmarkLevel?: number;
                pixelRatio: number;
            };
            this.low =
                !device.hdPreview &&
                !device.splitPreview &&
                (info.pixelRatio < 1.5 ||
                    (Number(info.benchmarkLevel) > 0 &&
                        Number(info.benchmarkLevel) < 10));
        } catch {}
        try {
            if (device.env?.USER_DATA_PATH && device.getFileSystemManager) {
                this.disk = device.getFileSystemManager();
                const root = device.env.USER_DATA_PATH + '/';
                this.prefix = root + 'erhd_';
                const keep = new Set(
                    Object.values(pack.files).map((f) => 'erhd_' + f.path),
                );
                for (const file of this.disk.readdirSync(root))
                    if (
                        /^erhd_[a-z_]+_[a-f0-9]{16}\.webp$/.test(file) &&
                        !keep.has(file)
                    )
                        this.disk.unlinkSync(root + file);
            }
        } catch {}
        device.onNetworkStatusChange?.(() => this.reset());
        device.onMemoryWarning?.(() => {
            this.limited = true;
            this.reset();
            this.resize();
        });
    }
    get memoryLimited() { return this.limited; }
    get quality() {
        return this.limited ? 1 : this.mode || (this.low ? 1 : 2);
    }
    private get noSource() {
        return (
            !this.device.loadSubpackage && !this.device.hdPreview && !this.disk
        );
    }
    get status() {
        if (!this.saved) return '设置仅本次有效';
        if (this.limited) return '内存不足，已切换流畅';
        if (this.quality === 1) return '使用本地基础画面';
        if (this.noSource) return '当前环境使用基础画面';
        if (!this.pack.base && !this.device.hdPreview && !this.pack.music)
            return '未配置资源地址，使用本地图';
        if (this.active) return '正在加载高清资源';
        if (this.waiting) return '等待 Wi-Fi · 继续使用已有图片';
        if (this.failed.size) return '部分使用基础图 · 可重新选择重试';
        return this.device.hdPreview || this.device.splitPreview
            ? '本地高清预览'
            : '高清资源就绪';
    }
    dpr(ratio: number) {
        return Math.min(ratio, [2, 1.5, 2, 3][this.quality]);
    }
    attach(images: Images) {
        this.original = { ...images };
        this.images = images;
    }
    change(mode: number, wifi: boolean) {
        this.mode = mode;
        this.wifi = wifi;
        try {
            this.device.setStorageSync(
                this.key,
                JSON.stringify({ mode, wifi }),
            );
            this.saved = true;
        } catch {
            this.saved = false;
        }
        this.reset();
        this.resize();
    }
    suspend(value: boolean) {
        this.paused = value;
        this.open = false;
        this.reset();
    }
    private reset() {
        this.epoch++;
        this.discardLoad();
        this.failed.clear();
        this.unavailable.clear();
        this.musicRequested = false;
        this.pending.clear();
        this.waiting = false;
        this.scene = '';
        this.wanted = [];
        this.resident = 0;
        if (this.images) {
            delete this.images.astral;
            delete this.images.jade;
            delete this.images.rage;
            delete this.images.vanguard;
            Object.assign(this.images, this.original);
        }
        if (!this.paused) this.redraw();
    }
    private resident = 0;
    private discardLoad() {
        this.active = undefined;
        const task = this.task;
        this.task = undefined;
        try {
            task?.abort?.();
        } catch {}
    }
    update(
        scene: string,
        mage: boolean,
        drillKind?: string,
        peers?: readonly { job: string; look?: { sets: number[] } }[],
        enemies?: readonly {
            variant?: number;
            kind?: string;
            boss?: boolean;
            affix?: string;
            ranged?: unknown;
        }[],
        job?: string,
        worn = false,
    ) {
        if (!this.images || this.paused || this.quality === 1 || this.noSource)
            return;
        // 同一队伍期间保留异职业高清动作，避免跨屏时反复解码。
        let mixed = false;
        if (scene === 'field' && peers) {
            for (const peer of peers) {
                if (isMage(peer.job) !== mage) {
                    mixed = true;
                    break;
                }
            }
        }
        // 普通怪与地域怪跨批次复用。首领离场后释放独占图集。
        let atlas = 0;
        if (scene === 'field') {
            if (!enemies) atlas = COMMON | BOSS_ACTION | BOSS_BODY;
            else
                for (const e of enemies) {
                    if (e.ranged) continue;
                    if (e.affix) atlas |= BOSS_BODY;
                    if (e.boss) {
                        atlas |= BOSS_ACTION | BOSS_BODY;
                    } else if (e.variant) atlas |= REGION;
                    else if (e.kind !== 'jelly') atlas |= COMMON;
                }
            this.resident |= atlas & (COMMON | REGION);
            atlas |= this.resident;
        } else this.resident = 0;
        const jade = scene === 'field' && (job === '御剑使' || peers?.some(p => p.job === '御剑使'));
        const sword = (scene === 'roster' && !!job) || ((scene === 'field' || scene === 'bag') && swordJob(job)) || (scene === 'field' && peers?.some(p => swordJob(p.job)));
        const astral = scene === 'field' && !!job && job !== '剑士' && job !== '法师';
        const cloth = scene === 'bag' || (scene === 'field' && (worn || peers?.some(p=>p.look?.sets?.some(s=>s>=0))));
        const rage = ((scene==='field'||scene==='bag')&&job==='血怒战士')||(scene==='field'&&peers?.some(p=>p.job==='血怒战士'));
        const flags = (Number(!!rage)<<16) | (Number(!!cloth) << 15) | (Number(!!sword) << 12) | (Number(astral) << 7) | (Number(!!jade) << 6) | (atlas << 2) | (Number(mixed) << 1) | Number(mage);
        if (
            this.scene === scene &&
            this.drill === drillKind &&
            this.flags === flags
        )
            return;
        this.scene = scene;
        this.drill = drillKind;
        this.flags = flags;
        const names =
            scene === 'bag'
                ? ['wardrobe_garden', 'wardrobe_items', 'hero_states']
                : scene === 'guide'
                  ? this.guideAssets(drillKind, mage)
                  : scene === 'roster'
                    ? ['hero_states']
                    : [
                          mage ? 'mage' : 'hero_moves',
                          'hero_states',
                          'flora',
                          'bridge',
                          'turf',
                      ];
        if (scene === 'field') {
            names.push('biomes','waymarks','hazards');
            let index = 2;
            if (mixed) names.splice(index++, 0, mage ? 'hero_moves' : 'mage');
            if (atlas & BOSS_ACTION) names.splice(index++, 0, 'boss_states');
            if (atlas & BOSS_BODY) names.splice(index++, 0, 'bosses');
            if (atlas & REGION) names.splice(index++, 0, 'region_forms');
            if (atlas & COMMON)
                names.splice(index, 0, 'creatures', 'creature_states');
            if (atlas) names.push('enemy_fx');
        }
        if (astral) names.unshift('astral');
        else delete this.images.astral;
        if ((scene==='bag' && mage || scene==='roster') && this.pack.files.mage?.w===2400) names.unshift('mage');
        if (jade) names.unshift('jade');
        else delete this.images.jade;
        if(scene==='service'){
            names.splice(0,names.length);
            if(drillKind==='gate'||drillKind==='town')names.push(drillKind==='town'?'courtyard':'gate');
            names.push('friends','wardrobe_items','wardrobe_garden','hero_states');
        }
        if (sword) names.unshift('vanguard');
        else delete this.images.vanguard;
        if(rage)names.unshift('rage');
        else delete this.images.rage;
        // 已穿戴时，御剑使动作图之后优先取现有的衣装组。仍使用同一下载队列与流量开关。
        if (cloth && worn && job === '御剑使' && scene === 'field') names.splice(1,0,'cloth_fit');
        else if (cloth) names.push('cloth_fit');
        this.wanted = names.filter(
            (n) => this.pack.files[n] && (this.original[n] || n === 'jade' || n === 'rage' || n === 'vanguard' || n === 'astral'),
        );
        for (const name in this.pack.files)
            if (!this.wanted.includes(name) && this.original[name])
                this.images[name] = this.original[name];
        if (this.active && !this.wanted.includes(this.active.name))
            this.discardLoad();
        void this.pump();
    }
    // 地域卡片复用战斗形态图。进入小场景才补本职业和当前招式。
    private guideAssets(kind: string | undefined, mage: boolean) {
        const names = ['guide_book'];
        if (!kind) return names;
        if (kind === 'regionPage') return [...names, 'region_forms'];
        if (kind === 'region') names.push('region_forms', 'hero_states');
        else if (kind === 'king' || kind === 'elder' || kind === 'queen')
            names.push('boss_states');
        else if (kind !== 'jelly') names.push('creature_states');
        names.push(mage ? 'mage' : 'hero_moves');
        return names;
    }
    private async pump() {
        if (this.active || !this.images) return;
        for (;;) {
            const name = this.wanted.find(
                (n) =>
                    !this.failed.has(n) && this.images![n] === this.original[n],
            );
            if (!name) break;
            const epoch = this.epoch;
            const job = (this.active = { name });
            const current = () => this.active === job && epoch === this.epoch;
            try {
                const image = await this.load(
                    this.pack.files[name],
                    epoch,
                    current,
                );
                if (!current()) return;
                if(name==='rage')bindRage(image,this.device.rageMoves??await this.json('packs/monsters/assets/rage-moves'));
                if(!current())return;
                if (epoch === this.epoch && this.wanted.includes(name)) {
                    this.images[name] = image;
                    this.redraw();
                }
            } catch {
                if (!current()) return;
                this.failed.add(name);
            }
            if (!current()) return;
            this.active = undefined;
            this.task = undefined;
        }
        this.redraw();
    }
    private async load(f: Entry, epoch: number, current: () => boolean) {
        const d = this.device;
        const decode = (path: string) =>
            attempt<HTMLImageElement>((ok, fail) => {
                const img = d.createImage();
                img.onload = () =>
                    img.width === f.w && img.height === f.h ? ok(img) : fail();
                img.onerror = fail;
                img.src = path;
            });
        if (d.hdPreview) return decode(d.hdPreview + f.path);
        if (f.group) {
            try {
                await this.requestGroup(f.group, epoch);
                if (!current()) throw Error();
                return await decode('packs/' + f.group + '/assets/' + f.path);
            } catch {
                // 已有七牛缓存仍可离线使用。平台分包成功时不发 CDN 请求。
                if (!current()) throw Error();
            }
        }
        const disk = this.disk,
            target = this.prefix + f.path;
        if (disk && valid(disk, target, f)) {
            try {
                return await decode(target);
            } catch {
                try {
                    if (current()) disk.unlinkSync(target);
                } catch {}
            }
        }
        if (!current() || !this.pack.base || !d.downloadFile || !disk)
            throw Error();
        await this.allowNetwork(epoch);
        if (!current()) throw Error();
        let path: string;
        try {
            path = await attempt<string>((ok, fail) => {
                this.task = d.downloadFile!({
                    url: this.pack.base + f.path,
                    success: (r) =>
                        r.statusCode === 200 && r.tempFilePath
                            ? ok(r.tempFilePath)
                            : fail(),
                    fail,
                });
            });
        } catch {
            if (current()) this.task?.abort?.();
            throw Error();
        }
        if (!current() || !valid(disk, path, f)) throw Error();
        const image = await decode(path);
        if (current()) {
            try {
                disk.unlinkSync(target);
            } catch {}
            try {
                disk.copyFileSync(path, target);
            } catch {}
        }
        return image;
    }
}
