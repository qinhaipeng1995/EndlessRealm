import {validateGround} from '../../shared/hazards.ts';
import { validPool } from '../../shared/poison.ts';
import {landing} from '../../shared/contact.ts';
import { mergeBossRecords } from '../../shared/bossRecords.ts';
import { Battle } from '../../shared/battle.ts';
import { patrolInfo } from '../../shared/camps.ts';
import { restoreGear } from '../../shared/equipment.ts';
import { restoreDrops } from '../../shared/drops.ts';
import { restoreLost } from '../../shared/lost.ts';
import { safePoint } from '../../shared/navigation.ts';
import { WAVES } from '../../configs/waves.ts';
import type { Front } from '../../shared/fronts.ts';
import type { BaseJob } from '../../configs/skills.ts';

type Platform = 'wx' | 'tt';
type StorageApi = {
    getStorageSync(key: string): unknown;
    setStorageSync(key: string, value: string): void;
};
const VERSION = 1;
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const vector = (v: number[], size: number) =>
    Array.isArray(v) && v.length === size && v.every(count);
const pair = (key: string) =>
    /^-?\d+,-?\d+$/.test(key) &&
    key.split(',').every((v) => Number.isSafeInteger(Number(v)));
const point = (p: { x: number; y: number }) =>
    !!p &&
    [p.x, p.y].every(
        (n) => Number.isFinite(n) && Math.abs(n) < Number.MAX_SAFE_INTEGER / 8,
    );
function validFront(f: Front) {
    return (
        f &&
        count(f.wave) &&
        f.wave > 0 &&
        Number.isFinite(f.waves?.left) &&
        ['fight', 'rest', 'boss'].includes(f.waves.phase) &&
        (!f.waves.pools||(Array.isArray(f.waves.pools)&&f.waves.pools.length<=2&&f.waves.pools.every(validPool))) &&
        Array.isArray(f.enemies) &&
        f.enemies.every(
            (e) =>
                point(e) && (!e.bottle||validPool(e.bottle)) &&
                Object.prototype.hasOwnProperty.call(WAVES.monsters, e.kind) &&
                [e.hp, e.max].every(Number.isFinite) &&
                (!e.swing || [e.swing.target,e.swing.angle,e.swing.left,e.swing.total].every(Number.isFinite)) &&
                (!e.wounds || (Array.isArray(e.wounds)&&e.wounds.length<=8&&e.wounds.every(w=>
                    w && [w.owner,w.amount,w.ticks].every(Number.isSafeInteger)&&Number.isFinite(w.left)&&w.left>0&&w.left<=1000&&w.amount>0&&w.ticks>0&&w.ticks<=3))) &&
                (!e.strike ||
                    (point(e.strike) &&
                        Number.isFinite(e.strike.left) &&
                        (!e.strike.extras ||
                            (Array.isArray(e.strike.extras) &&
                                e.strike.extras.length <= 4 &&
                                e.strike.extras.every(point))))) &&
                (!e.warning ||
                    (point(e.warning) &&
                        [
                            e.warning.left,
                            e.warning.total,
                            e.warning.radius,
                        ].every(Number.isFinite) &&
                        (!e.warning.extras ||
                            (Array.isArray(e.warning.extras) &&
                                e.warning.extras.every(point))))),
        )
    );
}

function decode(raw: string, platform: Platform) {
    const data = JSON.parse(raw);
    if (data.version !== VERSION || data.platform !== platform)
        throw Error('本地试玩档平台或版本不符');
    return decodeBattle(data.battle);
}

// 跨端导入共用：只校验存档内容，不限定来源平台；职业由调用方核对。
export function decodeBattle(value: unknown) {
    const b = value as Battle;
    const fresh = new Battle();
    if (
        !b ||
        typeof b.started !== 'boolean' ||
        ![
            fresh.job,
            ...fresh.branches,
            '法师',
            '元素术士',
            '星界召唤师',
        ].includes(b.job) ||
        !point(b.player) ||
        ![b.hp, b.timer].every(Number.isFinite) ||
        ![
            b.level,
            b.wave,
            b.kills,
            b.points,
            b.xp,
            b.frost,
            b.world?.seed,
        ].every(count) ||
        !b.level ||
        !b.wave ||
        !b.world.explored ||
        typeof b.world.explored !== 'object' ||
        Array.isArray(b.world.explored) ||
        !Object.keys(b.world.explored).every(pair) ||
        (b.world.waypoint !== undefined && !point(b.world.waypoint)) ||
        (b.world.ruins !== undefined &&
            (!b.world.ruins ||
                typeof b.world.ruins !== 'object' ||
                Array.isArray(b.world.ruins) ||
                !Object.entries(b.world.ruins).every(
                    ([key, stage]) =>
                        pair(key) && [0, 1, 3, 5, 7, 8].includes(stage),
                ))) ||
        !b.resting ||
        typeof b.resting !== 'object' ||
        Array.isArray(b.resting) ||
        !Object.entries(b.resting).every(
            ([key, f]) => pair(key) && validFront(f),
        ) ||
        (b.front !== '' && !pair(b.front)) ||
        !validFront(b) ||
        !vector(b.ranks, 3) ||
        !vector(b.extras, 5) ||
        !b.inventory ||
        !b.drops ||
        !b.lost
    )
        throw Error('本地试玩档异常');
    // 仅恢复原有字段，保留原型方法和派生属性的计算逻辑。
    for (const key of Object.keys(fresh)) {
        if(key==='journal')continue;
        if(!Object.hasOwn(b,key)&&['groundHit','chillMs','lavaMs','noteMs','formation','pairVersion','combatSeat','stuckMs','pushMs','staggerMs','guardMs'].includes(key))continue;
        const value = Reflect.get(b, key);
        if (
            typeof Reflect.get(fresh, key) === 'number' &&
            !Number.isFinite(value)
        )
            throw Error('战斗数值异常');
        if (Object.prototype.hasOwnProperty.call(b, key))
            Reflect.set(fresh, key, value);
    }
    fresh.restorePairs();validateGround(fresh);
    fresh.effects = [];
    fresh.bossRecords = mergeBossRecords(b.bossRecords);
    fresh.inventory = restoreGear(b.inventory);
    fresh.drops = restoreDrops(b.drops, fresh.inventory, fresh.world);
    fresh.lost = restoreLost(b.lost, fresh.inventory, fresh.drops);
    for (const chest of fresh.lost.chests)
        Object.assign(chest, safePoint(fresh.world, chest));
    fresh.player = safePoint(fresh.world, fresh.player);
    if(fresh.hp>0)fresh.player=landing(fresh.world,fresh.player,fresh.enemies,fresh.player);
    patrolInfo(fresh.world);
    return fresh;
}

// 仅用于单机预览。读取失败或发现其他实例写过同一槽位，本次会话停止写入。
export class MiniSave {
    private api: StorageApi;
    private platform: Platform;
    private key: string;
    private previous = '';
    private canWrite = false;
    private resumed = false;
    private family?: BaseJob;
    constructor(api: StorageApi, platform: Platform, family?: BaseJob) {
        this.api = api;
        this.platform = platform;
        this.family = family;
        this.key =
            'endless-realm.mini.' +
            platform +
            '.v' +
            VERSION +
            (family ? (family === '法师' ? '.mage' : '.sword') : '');
    }
    get writable() {
        return this.canWrite;
    }
    get restored() {
        return this.resumed;
    }
    daily() {
        const raw=this.read();
        return raw?JSON.parse(raw).battle.benefits:undefined;
    }
    private read() {
        const raw = this.api.getStorageSync(this.key) ?? '';
        if (typeof raw !== 'string') throw Error('试玩档格式异常');
        return raw;
    }
    load(): Battle {
        this.canWrite = this.resumed = false;
        try {
            this.previous = this.read();
            const b = this.previous
                ? decode(this.previous, this.platform)
                : new Battle(this.family);
            if (this.family && b.isMage !== (this.family === '法师'))
                throw Error('职业存档不匹配');
            this.canWrite = true;
            this.resumed = !!this.previous;
            return b;
        } catch {
            return new Battle(this.family);
        }
    }
    // 跨端导入：覆盖当前槽位并接管后续写入，失败时保留原档。
    importBattle(b: Battle): boolean {
        if (this.family && b.isMage !== (this.family === '法师')) return false;
        try {
            const raw = JSON.stringify({
                platform: this.platform,
                version: VERSION,
                battle: { ...b, effects: [] },
            });
            this.api.setStorageSync(this.key, raw);
            if (this.api.getStorageSync(this.key) !== raw)
                throw Error('导入写入失败');
            this.previous = raw;
            this.canWrite = true;
            this.resumed = true;
            return true;
        } catch {
            return false;
        }
    }
    save(b: Battle, checkWrite = false): boolean {
        if (
            !this.canWrite ||
            (this.family && b.isMage !== (this.family === '法师'))
        )
            return false;
        try {
            const raw = JSON.stringify({
                platform: this.platform,
                version: VERSION,
                battle: { ...b, effects: [] },
            });
            if (this.read() !== this.previous) throw Error('试玩档已变更');
            if (raw !== this.previous) {
                try {
                    this.api.setStorageSync(this.key, raw);
                } catch (e) {
                    // 仅换回在写入报错时回读核实。原档未变可重试，写入后才报错按实际结果提交。
                    if (!checkWrite) throw e;
                }
                const stored = this.read();
                if (checkWrite && stored === this.previous) return false;
                if (stored !== raw) throw Error('试玩档写入失败');
                this.previous = raw;
            }
            return true;
        } catch {
            this.canWrite = false;
            return false;
        }
    }
}

// 原试玩槽按实际职业归属保留。另一职业使用独立槽，不复制、删除或改写旧档。
export function loadCharacters(api: StorageApi, platform: Platform) {
    const primary = new MiniSave(api, platform);
    const main = primary.load();
    const other = new MiniSave(api, platform, main.isMage ? '剑士' : '法师');
    const second = other.load();
    const firstSlot = { battle: main, store: primary },
        secondSlot = { battle: second, store: other };
    const slots = main.isMage
        ? { 剑士: secondSlot, 法师: firstSlot }
        : { 剑士: firstSlot, 法师: secondSlot };
    // 正式对局才启用新规则（debuff/隐蔽陷阱）；训练、演练、试招保持旧手感。
    main.rulesMode = true;
    second.rulesMode = true;
    const initial: BaseJob | undefined =
        main.started === second.started
            ? undefined
            : slots.剑士.battle.started
              ? '剑士'
              : '法师';
    return { slots, initial };
}
