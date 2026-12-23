import { heading } from './waves.ts';
import {CAP,cost} from '../configs/growth.ts';
import { mergeBossRecords, recordBoss } from './bossRecords.ts';
import * as V from './skillValues.ts';
import { enemiesAt, relocated, frontKey, soloFront, type Fronts } from './fronts.ts';
import { advancePatrol, reviveSpot } from './camps.ts';
import { CONTACT } from '../configs/contact.ts';
import { landing, directHit, walk, constrain } from './contact.ts';
import { enemyXp, hitMatchup, enterRage, enemySpec } from './waves.ts';
import { SKILLS as S, type Career, type BaseJob } from '../configs/skills.ts';
import { moveActor, safePoint } from './navigation.ts';
import { RULES as R } from '../configs/battle.ts';
import { MOTION } from '../configs/motion.ts';
import { createGear, gearStats, toggleWeapon } from './equipment.ts';
export type Point = { x: number; y: number };
import { type Enemy, createWaves, stepWaves, damageToEnemy } from './waves.ts';
import { createWorld, explore } from './world.ts';
import { syncLevelAt, syncStat, teamBudget } from './levelSync.ts';
import { WAVES } from '../configs/waves.ts';
import { CAREERS as C } from '../configs/careers.ts';
import { collectLandmark } from './landmarks.ts';
import { advanceRuin } from './ruins.ts';
import { createLost, onDeath, recover } from './lost.ts';
import {
    type BossReceipt,
    createDrops,
    tickDrops,
    spawnDrops,
    spawnFirstSword,
} from './drops.ts';
export type Effect = Point & {
    kind:
        | 'bounty'
        | 'arc'
        | 'star'
        | 'pet'
        | 'moon'
        | 'ice'
        | 'ring'
        | 'bolt'
        | 'hit'
        | 'loot'
        | 'hurt'
        | 'burst'
        | 'charge'
        | 'pickup';
    time: number;
    amount: number;
    angle: number;
    path?: Point[];
    label?: string;
    pieceId?: number;
    receipt?: BossReceipt;
    channel?: 'physical' | 'elemental';
    matchup?: 'weak' | 'resist';
    rank?: number;
    combo?: boolean;
    stage?: number;
    castFacing?: number;
    heal?: number;
};
export const distance = (a: Point, b: Point) =>
    Math.hypot(a.x - b.x, a.y - b.y);
const origin = () => ({ x: 195, y: 345 });

// tickParty 每个逻辑步提供同一组存活成员。按这一组分摊额度，不写入角色或怪物存档。
const budgets = new WeakMap<readonly Battle[], Map<Enemy, number>>();

export class Battle {
    combatSeat=0;
    stuckMs=0;
    pushMs=0;
    anchor?:Point;
    staggerMs=0;
    guardMs=0;
    player = origin();
    enemies: Enemy[] = [];
    effects: Effect[] = [];
    level = 1;
    kills = 0;
    xp = 0;
    points = 0;
    front = '';
    resting: Fronts = {};
    wave = 1;
    hp: number = R.introHP;
    downMs = 0;
    defeat: { enemy: string; move: NonNullable<Enemy['strike']>['type'] | NonNullable<Enemy['ranged']>; amount: number } | null = null;
    #sources: Enemy[] = [];
    rescueMs = 0;
    rescuerSeat = 0;
    #partners?: readonly Battle[];
    ranks = [0, 0, 0];
    extras = [0, 0, 0, 0, 0];
    frost = 0;
    private iceReady = 0;
    private field?: Point & { pulses: number; next: number };
    private moon = 0;
    private companion = 0;
    get skills() {
        return [...this.ranks, ...this.extras, this.frost];
    }
    evolved(index: number) {
        const combo = S.combos.find((c) => c.active === index);
        if (!combo) return false;
        const n =
            index === 8
                ? this.frost
                : index === 3
                  ? this.extras[0]
                  : this.ranks[index];
        return n >= R.evolution && this.extras[combo.passive - 3] > 0;
    }
    get offers() {
        const n = this.level - this.points + 1;
        if (n < S.unlock) return [0, 1, 2];
        const passive = S.passive.filter(
            (i) =>
                !(
                    (i === 6 && this.extras[3] >= 6) ||
                    (i === 7 && this.extras[4] >= 8)
                ),
        );
        const picks = [...S.automatic, 2];
        return [picks[n % 5], picks[(n + 3) % 5], passive[n % passive.length]];
    }
    get isMage() {
        return ['法师', '元素术士', '星界召唤师'].includes(this.job);
    }
    get novice() {
        return this.job === '剑士' || this.job === '法师';
    }
    get branches(): Career[] {
        return this.isMage
            ? ['元素术士', '星界召唤师']
            : ['血怒战士', '御剑使'];
    }
    get pets() {
        return this.job === '星界召唤师' ? (this.awakened > 0 ? 3 : 1) : 0;
    }
    petAt(i: number) {
        const a = this.timer / 520 + (Math.PI * 2 * i) / this.pets;
        return {
            x: this.player.x + 54 * Math.cos(a),
            y: this.player.y + 37 * Math.sin(a) - 12,
        };
    }
    started = false; activeMs=8000;
    facing = 1;

    aim?: number;
    get heading() {
        return Number.isFinite(this.aim) ? this.aim! : this.facing < 0 ? Math.PI : 0;
    }
    get cone() {
        return this.job === '血怒战士' ? 150 : this.job === '御剑使' ? 130 :
            this.isMage ? 120 : 140;
    }
    private forward(near: Enemy[], preferred?: number) {
        const x = Math.cos(this.heading), y = Math.sin(this.heading);
        const limit = Math.cos(this.cone * Math.PI / 360);
        const range = this.range;
        let first: Enemy | undefined;
        for (const e of near) {
            if (e.hp <= 0) continue;
            const dx = e.x - this.player.x, dy = e.y - this.player.y;
            const d = Math.hypot(dx, dy);
            if (d > range) break;
            if (dx * x + dy * y + 1e-8 < d * limit) continue;
            if (preferred === undefined || e.id === preferred) return e;
            first ??= e;
        }
        return first;
    }
    shield = 0;
    timer = 0;
    inventory = createGear();
    #stats = gearStats(this.inventory);
    #revision = -1;
    #statsJob = '';
    #statsBag = this.inventory;
    get stats() {
        if (this.#revision !== this.inventory.revision ||
            this.#statsJob !== this.job || this.#statsBag !== this.inventory) {
            this.#stats = gearStats(this.inventory, this.job);
            this.#statsJob = this.job;
            this.#statsBag = this.inventory;
            this.#revision = this.inventory.revision;
        }
        return this.#stats;
    }
    get gear() {
        return this.inventory.items.length > 0;
    }
    get equipped() {
        return !!this.inventory.worn[0];
    }
    get maxHealth() {
        return R.introHP + this.stats.hp + 18 * this.extras[1];
    }
    get syncLevel() {
        return syncLevelAt(this.player, this.wave, this.level);
    }
    private receive(base: number) {
        const defense = syncStat(
            this.stats.defense + 12 * this.extras[2],
            'defense',
            this.level,
            this.syncLevel,
        );
        const amount = Math.max(1, Math.round((base * 100) / (100 + defense)));
        this.hp = Math.max(0, this.hp - amount);
        this.fx('hurt', this.player, amount);
        this.hurt = R.hitDelay;
    }
    waves = createWaves();
    drops = createDrops();
    world: ReturnType<typeof createWorld>;
    lost = createLost();
    bossRecords = mergeBossRecords();
    checkpoint = 0;
    job: BaseJob | Career;
    energy = 0;
    awakened = 0;
    private pulse = 0;
    promote(job: Career) {
        if (
            this.level < R.promotionAt ||
            !this.novice ||
            !this.branches.includes(job)
        )
            return;
        this.job = job;
        this.checkpoint++;
    }
    awaken() {
        if (
            this.level < R.awakenAt ||
            this.novice ||
            this.hp <= 0 ||
            this.energy < R.chargeMax ||
            this.awakened > 0
        )
            return;
        this.energy = 0;
        this.awakened = R.rageTime;
        this.pulse = 0;
        this.checkpoint++;
    }
    pending?: { id: number; left: number; angle: number };
    get warning() {
        return this.enemies.find((e) => e.boss)?.warning;
    }
    private attack = 0;
    private fire = 0;
    private bolt = 0;
    private hurt = 0;
    static practice(job: BaseJob, skill: number) {
        const battle = new Battle(job, 2026);
        if (skill !== 2) battle.attack = Infinity;
        return battle;
    }
    constructor(job: BaseJob = '剑士', seed?: number) {
        this.world = createWorld(seed);
        this.job = job;
        stepWaves(this, 0);
    }
    get goal() {
        return cost(this.level);
    }
    get power() {
        const normal = V.basicPower(this.ranks[2]) + this.stats.attack;
        return this.job === '血怒战士'
            ? Math.round(normal * (this.awakened > 0 ? 1.8 : 1.12))
            : normal;
    }
    get range() {
        return this.isMage
            ? V.starRange(this.ranks[2])
            : V.swordRange(this.ranks[2], this.job);
    }
    get sweep() {
        return V.swordSweep(this.ranks[2]);
    }
    learn(index: number) {
        if (
            this.hp <= 0 ||
            this.points < 1 ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= S.cards.length ||
            (index >= 3 && this.level < S.unlock) ||
            (index === 6 && this.extras[3] >= 6) ||
            (index === 7 && this.extras[4] >= 8)
        )
            return;
        if (index < 3) this.ranks[index]++;
        else if (index === 8) this.frost++;
        else this.extras[index - 3]++;
        if (index === 4) this.hp += 18;
        this.points--;
    }
    wear() {
        toggleWeapon(this.inventory, this.level);
    }
    private chainCount = 0;
    private chainUntil = 0;
    private lastAssist = -1;
    get swordChain() {
        return !this.isMage && this.timer < this.chainUntil
            ? this.chainCount
            : 0;
    }
    #focus?: Enemy;
    private skillHit(e: Enemy, power: number, skill: number, direct=false) {
        if (e.hp <= 0) return;
        if (this.job === '元素术士' && !e.boss) {
            if (skill === 1 && (e.slowMs || e.freezeMs))
                power *= 1 + C.stormBonus / 10000;
            if (skill === 8) e.freezeMs = C.freezeMs;
        }
        if (this.job === '血怒战士' && skill === 0 && distance(this.player, e) <= this.range)
            power *= 1 + C.spinBonus / 10000;
        if (this.isMage) {
            if (!e.boss) e.slowMs = Math.max(e.slowMs ?? 0, S.slowMs[skill]);
        } else if (
            this.lastAssist !== this.timer &&
            distance(this.player, e) <= this.range
        ) {
            // 同一逻辑步，多目标和多道月轮合计至多蓄一层。
            this.lastAssist = this.timer;
            this.chainCount = Math.min(2, this.swordChain + 1);
            this.chainUntil = this.timer + S.chainWindow;
        }
        this.strike(e, power, skill !== 3,direct);
    }
    clearCast() {
        this.#focus = undefined;
        this.chainCount = this.chainUntil = 0;
        this.lastAssist = -1;
        this.field = undefined;
        this.pending = undefined;
    }
    revive() {
        if (this.hp > 0 || this.downMs > 0) return;
        const previous = this.player;
        this.player = reviveSpot(this);
        this.staggerMs=this.guardMs=0;
        this.player=landing(this.world,this.player,enemiesAt(this,this.player),previous);
        relocated(this, previous);
        this.clearCast();
        this.awakened = 0;
        this.lost.deathMessage = null;
        this.defeat = null;
        // 单机倒地时特效停表，复活后不能再播放上次的扣血、后仰和红字。
        this.effects = this.effects.filter((effect) => effect.kind !== 'hurt');
        this.hurt = 0;
        this.shield = R.shieldTime;
        this.hp = this.maxHealth;
    }
    private fx(
        kind: Effect['kind'],
        at: Point,
        amount = 0,
        angle = 0,
        path?: Point[],
    ) {
        const effect: Effect = {
            x: at.x,
            y: at.y,
            kind,
            time: 0,
            angle,
            amount,
            path,
        };
        this.effects.push(effect);
        return effect;
    }
    private strike(e: Enemy, base: number, elemental = false,direct=false) {
        if (e.hp <= 0) return;
        const limit = this.syncLevel;
        const raw = elemental && this.job === '元素术士' ? base * 1.18 : base;
        const channel = elemental ? 'elemental' : 'physical';
        let amount = damageToEnemy(
            e,
            syncStat(raw, 'attack', this.level, limit),
            channel,
        );
        const team = this.#partners;
        if (limit !== null && team && team.length > 1) {
            for (const ally of team) {
                if (
                    ally.hp <= 0 ||
                    ally.level > limit ||
                    distance(ally.player, e) > WAVES.party.radius
                )
                    continue;
                let targets = budgets.get(team);
                if (!targets) budgets.set(team, (targets = new Map()));
                const remaining = targets.get(e) ?? teamBudget(e.max, e.boss);
                if (!remaining) return;
                amount = Math.min(amount, remaining);
                targets.set(e, remaining - amount);
                break;
            }
        }
        const matchup = hitMatchup(e, channel);
        e.hp -= amount;
        if(direct)directHit(e,this.combatSeat,amount);
        if (e.boss) enterRage(e);
        e.flash = 165;
        const angle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
        const hit = this.fx('hit', e, amount, angle);
        hit.channel = channel;
        if (matchup) hit.matchup = matchup;
        if (e.hp > 0) {
            if (!e.elite && !e.warning) {
                const ox=e.x,oy=e.y;
                moveActor(
                    this.world,
                    e,
                    Math.cos(angle) * 4,
                    Math.sin(angle) * 4,
                );
                constrain(e,ox,oy,this.#partners?.map(b=>b.player)??[this.player],this.world);
            }
            return;
        }
        this.finish(e,angle,channel);
    }
    tickWounds(ms:number,team:Battle[]=[this],members=team){
        for(const e of this.enemies){
            if(!e.wounds||e.hp<=0)continue;
            for(const wound of e.wounds){
                wound.left-=ms;
                const owner=members.find(b=>b.combatSeat===wound.owner && b.front===this.front);
                if(!owner){wound.ticks=0;continue;}
                while(wound.left<=0&&wound.ticks>0&&e.hp>0){
                    wound.left+=CONTACT.period;
                    wound.ticks--;
                    e.hp-=wound.amount;
                    owner.fx('hit',e,wound.amount);
                    if(e.boss)enterRage(e);
                    if(e.hp<=0){
                        owner.#partners=team;
                        try{owner.finish(e,0,'physical',true);}
                        finally{owner.#partners=undefined;}
                    }
                }
            }
            e.wounds=e.wounds.filter(w=>w.ticks>0);
            if(!e.wounds.length)delete e.wounds;
        }
        for(let i=this.enemies.length-1;i>=0;i--)if(this.enemies[i].hp<=0)this.enemies.splice(i,1);
    }
    private finish(e:Enemy,angle:number,channel:'physical'|'elemental',dot=false){
        this.kills++;
        if (!dot &&
            this.job === '血怒战士' &&
            (this.kills % 5 === 0 || this.awakened > 0)
        )
            this.hp = Math.min(this.maxHealth, this.hp + 2);

        this.fx('burst', e, e.boss ? 3 : e.elite ? 2 : 1, angle).channel =
            channel;
        const drop = safePoint(this.world, e);
        this.rewardAt(e, drop);
        if (this.#partners)
            for (const other of this.#partners) {
                if (
                    other !== this &&
                    other.hp > 0 &&
                    distance(other.player, e) <= 390
                )
                    other.rewardAt(e, drop);
            }
    }
    private rewardAt(e: Enemy, drop: Point) {
        if (this.level >= R.awakenAt && this.awakened <= 0)
            this.energy = Math.min(R.chargeMax, this.energy + R.killCharge);
        const receipt = spawnDrops(
            this.drops,
            this.inventory,
            this.level,
            e.boss,
            drop.x,
            drop.y,
            enemyXp(e),
            Math.random,
            e.boss
                ? e.kind === 'elder' || e.kind === 'queen'
                    ? e.kind
                    : 'king'
                : undefined,
        );
        if (receipt) {
            recordBoss(this.bossRecords, receipt);
            this.fx('bounty', drop).receipt = receipt;
            this.checkpoint++;
        }
    }
    private collect(ms: number) {
        const recovered = recover(this.lost, this.inventory, this.player);
        const reward = collectLandmark(
            this.world,
            this.player,
            this.hp < this.maxHealth,
        );
        if (recovered || reward) {
            this.checkpoint++;
            if (recovered)
                this.effects.push({
                    ...this.player,
                    kind: 'loot',
                    time: 0,
                    angle: 0,
                    amount: 0,
                    label: recovered,
                });
            if (reward) {
                this.inventory.stones += reward.stones;
                this.inventory.gold += reward.gold;
                this.inventory.revision++;
                const heal = Math.min(reward.heal, this.maxHealth - this.hp);
                this.hp += heal;
                const label = heal
                    ? '治愈泉　生命 +' + heal
                    : '金币 +' + reward.gold + '　强化石 +' + reward.stones;
                this.effects.push({
                    ...this.player,
                    kind: 'loot',
                    time: 0,
                    angle: 0,
                    amount: heal,
                    label,
                });
            }
        }
        const { xp, labels, picked } = tickDrops(
            this.drops,
            this.inventory,
            this.player,
            ms,
        );
        for (const [index, label] of labels.entries())
            this.effects.push({
                pieceId: picked[index],
                ...this.player,
                kind: 'loot',
                time: 0,
                angle: 0,
                amount: 0,
                label,
            });
        if (!xp || !this.activeMs) return;
        
        const old=this.xp;
        this.xp += xp;
        if(Math.floor(old/16)<Math.floor(this.xp/16))
            this.hp=Math.min(this.maxHealth,this.hp+(this.level<10?36:this.level<30?48:24));
        this.fx('pickup', this.player, xp);
        while (this.level < CAP && this.xp >= this.goal) {
            this.xp -= this.goal;
            this.level++;
            this.points++;
            this.hp = Math.min(this.maxHealth, this.hp + R.heal);
            if (this.level === R.gearAt) {
                const spot = safePoint(this.world, {
                    x: this.player.x + 35,
                    y: this.player.y + 8,
                });
                spawnFirstSword(this.drops, this.inventory, spot.x, spot.y);
            }
        }
    }
    // 阵心锁定首次施放位置，按逻辑时钟结算，读取存档后延续剩余脉冲。
    private castIce(cooldown: number) {
        const spec = S.ice;
        if (!this.field && this.timer >= this.iceReady) {
            let target: Enemy | undefined,
                range: number = spec.range;
            for (const e of this.enemies) {
                const d = distance(e, this.player);
                if (e.hp > 0 && d <= range) {
                    target = e;
                    range = d;
                }
            }
            if (!target) return;
            this.field = {
                x: target.x,
                y: target.y,
                pulses: 0,
                next: this.timer,
            };
            this.iceReady = this.timer + spec.delay * cooldown;
        }
        const field = this.field;
        if (!field || this.timer < field.next) return;
        field.pulses++;
        const burst = field.pulses === spec.hits && this.evolved(8);
        const radius = V.iceRadius(this.frost, burst);
        const ice = this.fx('ice', field, radius, burst ? 1 : 0);
        ice.rank = this.frost;
        ice.combo = this.evolved(8);
        ice.stage = field.pulses;
        for (const e of this.enemies) {
            if (distance(e, field) <= radius)
                this.skillHit(e, V.icePower(this.frost, burst), 8);
        }
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        if (field.pulses >= spec.hits) this.field = undefined;
        else field.next += spec.interval;
    }
    private cast() {
        const p = this.player;
        const cooldown = 1 - this.extras[4] * 0.04;
        if (this.frost) this.castIce(cooldown);
        if (
            this.awakened > 0 &&
            (this.job === '御剑使' || this.job === '元素术士') &&
            this.pulse <= 0
        ) {
            this.fx('ring', p, 255, 1);
            for (const e of this.enemies)
                if (distance(e, p) <= 255) {
                    if (this.isMage)
                        this.fx('pet', { x: e.x - 30, y: e.y - 140 }, 28, 0, [
                            { x: e.x, y: e.y },
                        ]);
                    this.strike(e, this.power, this.isMage);
                }
            this.pulse = R.swordPulse;
            this.enemies = this.enemies.filter((e) => e.hp > 0);
        }
        if (
            !this.pending &&
            this.attack > 0 &&
            (!this.pets || this.companion > 0) &&
            (!this.extras[0] || this.moon > 0) &&
            (!this.ranks[0] || this.fire > 0) &&
            (!this.ranks[1] || this.bolt > 0)
        )
            return;
        const near = this.enemies
            .slice()
            .sort((a, b) => distance(p, a) - distance(p, b));
        if (
            !this.pending &&
            this.attack <= 0 &&
            near.length &&
            distance(p, near[0]) <= this.range
        ) {
            const e = this.forward(near);
            if (e) {
                const angle = this.isMage ? Math.atan2(e.y - p.y, e.x - p.x) : this.heading;
                this.pending = { id: e.id, left: R.windup, angle };
                this.fx('charge', p, 0, angle);
                this.attack = R.attackDelay * (this.ranks[2] >= R.evolution ? 0.86 : 1);
            }
        }
        if (this.pending && this.pending.left <= 0) {
            const target = this.forward(near, this.pending.id);
            const angle = this.heading;
            this.pending = undefined;
            if (!target) {
                this.attack = 0;
            } else if (this.isMage) {
                const t = target;
                if (this.job === '星界召唤师') this.#focus = t;
                const radius = V.starSplash(this.ranks[2]) +
                    (this.job === '元素术士' ? C.meteorBonus : 0);
                const center = { x: t.x, y: t.y };
                const shot = this.fx('star', p, radius, Math.atan2(t.y - p.y, t.x - p.x), [center]);
                shot.rank = this.ranks[2];
                shot.castFacing = this.facing;
                for (const enemy of near)
                    if (distance(enemy, center) <= radius)
                        this.skillHit(enemy, this.power, 2,enemy===t);
            } else {
                const arc = this.fx('arc', p, this.range, angle);
                arc.rank = this.ranks[2];
                const stage = this.swordChain + 1;
                const power =
                    stage === 3
                        ? this.power * (1 + S.finisherBonus / 10000)
                        : this.power;
                const slam = stage === 3 && this.job === '血怒战士';
                let drained = false;
                for (const e of near) {
                    const diff = Math.atan2(e.y - p.y, e.x - p.x) - angle;
                    if (
                        (distance(p, e) <= this.range &&
                            Math.cos(diff) >= Math.cos(this.sweep)) ||
                        (slam && Math.cos(diff) >= 0 && distance(p, e) <= C.slamRadius)
                    ) {
                        if (e.hp <= 0) continue;
                        arc.stage = stage;
                        this.chainCount = stage % 3;
                        this.chainUntil = this.timer + S.chainWindow;
                        const before = e.hp;
                        this.strike(e, power,false,true);
                        if (slam && !drained && e.hp < before) {
                            drained = true;
                            arc.heal = Math.min(C.drain, this.maxHealth - this.hp);
                            this.hp += arc.heal;
                        }
                    }
                }
                if (this.job === '御剑使' && arc.stage === 3) {
                    let count = 0;
                    for (const e of near) {
                        if (e.hp <= 0 || distance(p, e) > C.bladeRange) continue;
                        const dir = Math.atan2(e.y - p.y, e.x - p.x);
                        this.fx('moon', p, distance(p, e), dir).stage = 1;
                        this.strike(e, this.power * C.bladePower / 10000);
                        if (++count === C.blades) break;
                    }
                }
            }
        }
        if (this.pets && this.companion <= 0) {
            for (let i = 0; i < this.pets; i++) {
                const from = this.petAt(i);
                const focus = this.#focus;
                const enemy = focus && focus.hp > 0 && near.includes(focus) &&
                    distance(focus, from) < C.petRange
                    ? focus
                    : near.find((e) => e.hp > 0 && distance(e, from) < C.petRange);
                if (!enemy) continue;
                this.fx('pet', from, 20, 0, [{ x: enemy.x, y: enemy.y }]);
                const ratio = this.ranks[2] >= R.evolution ? C.evolvedPetPower : C.petPower;
                this.strike(enemy, this.power * ratio / 10000, true);
                this.companion = S.petDelay;
            }
        }
        const moon = this.extras[0];
        if (moon && this.moon <= 0) {
            const target = near.find((e) => e.hp > 0 && distance(e, p) < 245);
            if (target) {
                const a = Math.atan2(target.y - p.y, target.x - p.x);
                const combo = this.evolved(3);
                const angles = combo
                    ? [a, a + Math.PI, a + Math.PI / 2, a - Math.PI / 2]
                    : moon >= R.evolution
                      ? [a, a + Math.PI]
                      : [a];
                for (const angle of angles) {
                    const ray = this.fx('moon', p, 250, angle);
                    ray.rank = moon;
                    ray.combo = combo;
                    ray.stage = angles.length;
                    for (const e of near) {
                        const x = e.x - p.x,
                            y = e.y - p.y,
                            along = x * Math.cos(angle) + y * Math.sin(angle);
                        if (
                            along >= 0 &&
                            along <= 250 &&
                            Math.abs(
                                x * Math.sin(angle) - y * Math.cos(angle),
                            ) < 32
                        )
                            this.skillHit(e, V.moonPower(moon), 3);
                    }
                }
                this.moon = S.moonDelay * cooldown;
            }
        }
        const [flame, lightning] = this.ranks;
        if (flame && this.fire <= 0) {
            const radius = V.flameRadius(flame);
            const center = this.isMage
                ? near.find((e) => e.hp > 0 && distance(p, e) <= this.range)
                : p;
            if (center) {
                const ring = this.fx('ring', center, radius);
                ring.rank = flame;
                ring.combo = this.evolved(0);
                let hit = false;
                for (const e of near)
                    if (e.hp > 0 && distance(ring, e) <= radius) {
                        hit = true;
                        this.skillHit(e, V.flamePower(flame), 0);
                    }
                if (hit && ring.combo) {
                    const before = this.hp;
                    this.hp = Math.min(this.maxHealth, this.hp + 4);
                    ring.heal = this.hp - before;
                }
                this.fire =
                    R.fireDelay * cooldown * (flame >= R.evolution ? 0.8 : 1);
            }
        }
        if (lightning && this.bolt <= 0) {
            const chain = near
                .filter((e) => e.hp > 0 && distance(p, e) <= 210)
                .slice(0, V.boltTargets(lightning));
            if (chain.length) {
                const bolt = this.fx(
                    'bolt',
                    p,
                    0,
                    0,
                    [p, ...chain].map(({ x, y }) => ({ x, y })),
                );
                bolt.rank = lightning;
                bolt.combo = this.evolved(1);
                bolt.stage = 1;
                for (const e of chain)
                    this.skillHit(e, V.boltPower(lightning), 1);
                if (bolt.combo) {
                    const target = chain.find((e) => e.hp > 0);
                    if (target) {
                        const echo = this.fx(
                            'bolt',
                            { x: target.x - 18, y: target.y - 85 },
                            0,
                            0,
                            [
                                { x: target.x - 18, y: target.y - 85 },
                                { x: target.x, y: target.y },
                            ],
                        );
                        echo.rank = lightning;
                        echo.combo = true;
                        echo.stage = 2;
                        this.skillHit(target, V.boltPower(lightning), 1);
                    }
                }
                this.bolt =
                    R.boltDelay *
                    cooldown *
                    (lightning >= R.evolution ? 0.8 : 1);
            }
        }
        this.enemies = this.enemies.filter((e) => e.hp > 0);
    }
    advanceActor(ms: number, input: Point) {
        if (this.hp <= 0) return;
        const p = this.player,
            dt = ms / 1000;
        if (input.x || input.y){ this.started = true; this.activeMs=8000; }else this.activeMs=Math.max(0,this.activeMs-ms);
        if (!this.started) return;
        this.timer += ms;
        this.pulse -= ms;
        this.awakened = Math.max(0, this.awakened - ms);
        this.effects = this.effects.filter(
            (f) =>
                (f.time += ms) <
                (f.kind === 'bounty' ? 1800 : f.kind === 'loot' ? 950 : 480),
        );
        this.attack -= ms;
        this.moon -= ms;
        this.companion -= ms;
        this.fire -= ms;
        this.bolt -= ms;
        // 60 帧下 3000 ms 连减 180 次会剩下浮点尾数，不能多挡一帧。
        this.shield -= ms;
        if (this.shield < 1e-7) this.shield = 0;
        this.hurt -= ms;
        const speed =
            (dt * R.speed * (1 + this.extras[3] * 0.05)) /
            Math.max(1, Math.hypot(input.x, input.y));
        heading.set(p, input);
        const fraction=ms>0?Math.max(0,1-this.staggerMs/ms):0;
        this.staggerMs=Math.max(0,this.staggerMs-ms);
        this.guardMs=Math.max(0,this.guardMs-ms);
        walk(this,input.x*speed*fraction,input.y*speed*fraction,ms);
        if (explore(this.world, p)) this.checkpoint++;
        const magnitude = Math.hypot(input.x, input.y);
        if (magnitude >= MOTION.directionThreshold) {
            const horizontal = Math.abs(input.x) >= MOTION.mirrorThreshold * magnitude;
            this.aim = Math.atan2(input.y, horizontal ? input.x : 0);
            if (horizontal) this.facing = Math.sign(input.x);
        }
        if (this.pending) this.pending.left -= ms;
    }
    takeHit(damage: number, source?: Enemy) {
        if (!(damage > 0 && this.shield <= 0 && this.hurt <= 0 && this.hp > 0)) return;
        const before = this.hp;
        this.receive(damage);
        if(source?.kind==='ram' && source.strike?.type==='dash' && this.hp>0 && !this.guardMs){
            this.staggerMs=CONTACT.dash;this.guardMs=CONTACT.dash+CONTACT.guard;
        }
        if(!this.hp)this.guardMs=this.staggerMs=0;
        const move = source?.ranged ?? source?.strike?.type;
        if (!this.hp && source && move)
            this.defeat = {
                enemy: enemySpec(source).name,
                move,
                amount: before - this.hp,
            };
    }
    step(ms: number, input: Point) {
        if (!this.front) this.front = frontKey(this.player);
        this.advanceActor(ms, input);
        soloFront(this);
        if (!this.hp || !this.started) return;
        const before=this.kills;
        this.tickWounds(ms);
        const damage = stepWaves(this, ms, this.#sources);
        this.takeHit(damage, this.#sources[0]);
        if (!this.hp) {
            onDeath(this.lost, this.inventory, this.player);
            return;
        }
        this.act();
        this.settle(ms, this.kills - before);
    }
    act(partners?: readonly Battle[]) {
        if (!this.hp) return;
        this.#partners = partners;
        try {
            this.cast();
        } finally {
            this.#partners = undefined;
        }
    }
    settle(ms: number, credit: number) {
        const patrol = advancePatrol(this, credit);
        const label = advanceRuin(this) ?? patrol;
        if (label)
            this.effects.push({
                ...this.player,
                kind: 'loot',
                time: 0,
                angle: 0,
                amount: 0,
                label,
            });
        this.collect(ms);
    }
}
