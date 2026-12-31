import { newBenefits, bossGift, checkBenefits, livingBoss } from './incentives.ts';
import { AD } from '../configs/incentives.ts';
import { LOST } from '../configs/lost.ts';
import {starCount} from './expedition.ts';
import { progress } from './progress.ts';
import { MAP_PROGRESS, rewardRate } from '../configs/mapProgress.ts';
import { regionAt } from './world.ts';
import { journal, deal, victory, defeatEnemy } from './journal.ts';
import {advanceGround} from './hazards.ts';
import {upkeep} from './upkeep.ts';
import {foot,reachable,safety,confine,registerVictory,updateShelter,blockedLine,spiritHere} from './boundaries.ts';
import { dose, validToxin, type Toxin } from './poison.ts';
import { heading } from './waves.ts';
import {CAP,cost} from '../configs/growth.ts';
import { mergeBossRecords, recordBoss } from './bossRecords.ts';
import * as V from './skillValues.ts';
import { enemiesAt, relocated, playerFront, soloFront, type Fronts } from './fronts.ts';
import { advancePatrol, reviveSpot, nearbyCamp } from './camps.ts';
import { linkedFront } from './fronts.ts';
import { retryFront } from './retry.ts';
import { CONTACT } from '../configs/contact.ts';
import { landing, directHit, walk, constrain } from './contact.ts';
import { enemyXp, hitMatchup, enterRage, enemySpec } from './waves.ts';
import { SKILLS as S, type Career, type BaseJob } from '../configs/skills.ts';
import { moveActor, safePoint } from './navigation.ts';
import { RULES as R } from '../configs/battle.ts';
import { MOTION } from '../configs/motion.ts';
import { RULES } from '../configs/rules.ts';
import {
    applyDebuff,
    debuffMods,
    tickDebuffs,
    type ActiveDebuff,
    type DebuffKind,
} from './debuffs.ts';
import { trapCell, trapHit, trapSpec } from './traps.ts';
import { load, moveSpeed } from './weight.ts';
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
    trackedDrop,
    spawnDrops,
    spawnFirstSword,
} from './drops.ts';
import { pieceName } from './equipment.ts';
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
    automatic?: import('./autoGear.ts').PickupAction;
    delta?: string;
    receipt?: BossReceipt;
    channel?: 'physical' | 'elemental';
    matchup?: 'weak' | 'resist';
    rank?: number;
    combo?: boolean;
    stage?: number;
    castFacing?: number;
    fusion?: number;
    spell?: V.Recipe['icon'];
    targetId?: number;
    hits?: number;
    sourceSkill?: number;
    lead?: boolean;
    heal?: number;
    contact?: 'touch' | 'bean' | 'bat';
};
export const distance = (a: Point, b: Point) =>
    Math.hypot(a.x - b.x, a.y - b.y);
const origin = () => ({ x: 195, y: 345 });

// tickParty 每个逻辑步提供同一组存活成员。按这一组分摊额度，不写入角色或怪物存档。
const budgets = new WeakMap<readonly Battle[], Map<Enemy, number>>();

export class Battle {
    stepFrom?: Point;
    exitAngle?: number;
    inMud=false;
    chillMs=0;
    lavaMs=0;
    groundReady=true;
    groundHit=0;
    groundName='';
    noteMs=0;
    wearNote='';
    wornTarget(){return this.inventory.worn[0]>1&&this.enemies.some(e=>e.hp>0&&reachable(e,this.player)&&Math.hypot(e.x-this.player.x,e.y-this.player.y)<=this.range&&!blockedLine(this.world,foot(this.player),e));}
    combatSeat=0;
    toxin:Toxin|null=null;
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
    journal = journal();
    milestones?: number;
    fastest?: Partial<Record<'king'|'elder'|'queen',number>>;
    rally?: Point & {until:number;camp?:string};
    route?: import('./progress.ts').Route;
    observeBoss(previous:boolean){
        if(previous||this.waves.phase!=='boss')return;
        const e=this.enemies.find(t=>t.boss&&t.hp===t.max);
        if(e)this.journal.clean=this.front+':'+e.id;
    }
    noticeSet(){
        if(!((this.milestones??0)&4)&&starCount(this.inventory)>=4)this.milestones=(this.milestones??0)|4;
    }
    xp = 0;
    points = 0;
    front = '';
    resting: Fronts = {};
    wave = 1;
    hp: number = R.introHP;
    downMs = 0;
    defeat: { terrain?:boolean; layers?:number; enemy: string; move: 'poison' | NonNullable<Enemy['strike']>['type'] | NonNullable<Enemy['ranged']>; amount: number } | null = null;
    #sources: Enemy[] = [];
    rescueMs = 0;
    rescuerSeat = 0;
    #partners?: readonly Battle[];
    ranks = [0, 0, 0];
    extras = [0, 0, 0, 0, 0];
    frost = 0;
    formation = -1;
    benefits = newBenefits();
    restorePairs() {
        checkBenefits(this);
        if(!validToxin(this.toxin))throw Error('中毒记录异常');
        if(!Number.isInteger(this.formation)||this.formation<0||this.formation>2)this.formation=-1;
        if(!Number.isSafeInteger(this.pairVersion)||this.pairVersion<0)this.pairVersion=0;
        this.clearEmber();
    }
    pairVersion = 0;
    get activeGroup() {
        return V.activeGroup(this.skills,this.formation);
    }
    switchPair(id:number, version:number, spent:number) {
        const group=V.groupOf(id);
        if (!this.hp || !Number.isSafeInteger(id) || group<0 || !V.eligible(this.skills,id) ||
            group===this.activeGroup || version!==this.pairVersion || spent!==this.level-this.points)
            return '搭配已更新，请重新选择';
        this.formation=group;
        this.pairVersion++;
        this.clearEmber();
        return '';
    }
    private iceReady = 0;
    private field?: Point & { pulses: number; next: number };
    private moon = 0;
    // 当局临时蓄火不序列化，不从客户端或角色存档读取。
    #ember = false;
    #kindled = new Set<Enemy>();
    #icy = new Set<Enemy>();
    #fiery = new Set<Enemy>();
    #twinned = false;
    frostArmed = false;
    clearEmber() {
        this.#ember = false;
        this.frostArmed = false;
        this.#kindled.clear();
        this.#icy.clear();
        this.#fiery.clear();
        this.#twinned = false;
    }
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
        const draft=this.benefits.draft;
        if(this.points && draft?.spent===this.level-this.points)return draft.cards;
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
    #weight = 0;
    #revision = -1;
    #statsJob = '';
    #statsBag = this.inventory;
    get stats() {
        if (this.#revision !== this.inventory.revision ||
            this.#statsJob !== this.job || this.#statsBag !== this.inventory) {
            this.#stats = gearStats(this.inventory, this.job);
            this.#weight = load(this.inventory);
            this.#statsJob = this.job;
            this.#statsBag = this.inventory;
            this.#revision = this.inventory.revision;
        }
        return this.#stats;
    }
    get moveSpeed() {
        // 复用装备属性的背包实例、版本和职业失效检查。
        void this.stats;
        return moveSpeed(this.#weight, this.job, this.extras[3]);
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
    private get armor() {
        const defense = syncStat(
            this.stats.defense + 12 * this.extras[2],
            'defense',
            this.level,
            this.syncLevel,
        );
        return defense;
    }
    private recovery(value:number){
        const t=this.toxin;
        if(t?.stacks){
            const adjusted=value*(10-t.stacks)+t.remainder;
            t.remainder=adjusted%10;
            value=Math.floor(adjusted/10);
        }
        const healed=Math.min(value,Math.max(0,this.maxHealth-this.hp));
        this.hp+=healed;
        return healed;
    }
    private receive(amount:number, source?:Enemy){
        this.hp = Math.max(0, this.hp - amount);
        const cue = this.fx('hurt', this.player, amount);
        if (source?.ranged) cue.contact = source.ranged;
        else if (source?.strike?.type === 'touch') cue.contact = 'touch';
        this.hurt = R.hitDelay;
    }
    waves = createWaves();
    drops = createDrops();
    // 十种 debuff 的当前状态；旧存档没有该字段时按空数组处理。
    debuffs: ActiveDebuff[] = [];
    // 教学演练只练走位，不施加控制类 debuff，避免把靶子课卡死。
    noDebuff = false;
    // 新规则（debuff/隐蔽陷阱）只在真实对局开启，训练/演练/测试保持旧手感。
    rulesMode = false;
    private trapSeen = '';
    private trapReady: Record<string, number> = {};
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
        this.milestones=(this.milestones??0)|2;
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
    // 试招木桩不在世界地图中，不能被同坐标的营地遮挡。私有字段不参与读写档。
    #training = false;
    static practice(job: BaseJob, skill: number, fusion?: V.Recipe) {
        const battle = new Battle(job, 2026);
        battle.#training = true;
        if (skill !== 2) battle.attack = Infinity;
        // 图鉴试招错开两招的首次出手，蓄火、耗火及冰阵末段均经正常结算。
        if (fusion) {
            if(skill===3) battle.moon=fusion.icon==='glacier'?1100:620;
            if(fusion.icon==='volta')battle.bolt=Infinity;
            if(fusion.icon==='lotus'||fusion.icon==='blaze')battle.bolt=320;
            if(fusion.icon==='twin')battle.fire=500;
        }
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
        const prior=this.activeGroup;
        if (index < 3) this.ranks[index]++;
        else if (index === 8) this.frost++;
        else this.extras[index - 3]++;
        if (index === 4) this.hp += 18;
        this.points--;
        delete this.benefits.draft;
        const next=V.activeGroup(this.skills,prior);
        if(next>=0)this.formation=next;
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
        if (e.hp <= 0||safety(this)||!reachable(e,this.player)) return;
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
        this.strike(e, power, skill !== 3,direct,false,skill);
    }
    clearCast() {
        this.clearEmber();
        this.#focus = undefined;
        this.chainCount = this.chainUntil = 0;
        this.lastAssist = -1;
        this.field = undefined;
        this.pending = undefined;
    }
    shieldCamp?: string;
    reviveHere() {
        const e=livingBoss(this);
        if(!e||e.adRevived||this.hp||this.downMs||linkedFront(this))return false;
        e.adRevived=true;
        this.journal.chain=0;
        this.staggerMs=this.guardMs=this.awakened=this.hurt=0;
        this.lost.deathMessage=null;
        this.effects=this.effects.filter(f=>f.kind!=='hurt');
        this.toxin=this.defeat=null;
        this.shieldCamp=undefined;
        this.hp=this.maxHealth;
        this.shield=AD.shieldMs;
        this.clearCast();
        // 原地续战不顺带领取遗失箱。先离开拾取范围，再走回来才拾取。
        for(const c of this.lost.chests)
            if(Math.hypot(c.x-this.player.x,c.y-this.player.y)<=LOST.recoverRadius)c.leaveFirst=true;
        return true;
    }
    revive(home=false, retreat?: number, bound=false) {
        if (this.hp > 0 || this.downMs > 0 || !retryFront(this, retreat)) return false;
        // 复活中断连斩，同一首领保留血量和已造成的有效伤害。
        this.journal.clean='';
        this.journal.chain = 0;
        const previous = this.player;
        delete this.world.spirit;
        this.player = reviveSpot(this,home,bound);
        explore(this.world,foot(this.player));
        this.route=undefined;
        this.staggerMs=this.guardMs=0;
        for(const enemy of enemiesAt(this,this.player))confine(this.world,enemy,foot(this.player));
        if(this.lost.chests.length)this.world.waypoint={x:this.lost.chests.at(-1)!.x,y:this.lost.chests.at(-1)!.y};
        relocated(this, previous);
        this.clearCast();
        this.awakened = 0;
        this.lost.deathMessage = null;
        this.defeat = null;
        // 单机倒地时特效停表，复活后不能再播放上次的扣血、后仰和红字。
        this.effects = this.effects.filter((effect) => effect.kind !== 'hurt');
        this.hurt = 0;
        this.toxin=null;
        this.shield = R.shieldTime;
        this.hp = this.maxHealth;
        this.shieldCamp = linkedFront(this) ? undefined : nearbyCamp(this)?.key;
        return true;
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
    private strike(e: Enemy, base: number, elemental = false,direct=false, bonus=false,sourceSkill=-1,stage=0) {
        if (e.hp <= 0 || (!this.#training && (safety(this) || blockedLine(this.world, foot(this.player), e)))) return;
        const limit = this.syncLevel;
        const raw = elemental && this.job === '元素术士' ? base * 1.18 : base;
        const channel = elemental ? 'elemental' : 'physical';
        let amount = damageToEnemy(
            e,
            syncStat(raw, 'attack', this.level, limit),
            channel,
        );
        amount = Math.max(1, Math.round(amount * debuffMods(this.debuffs).dealt));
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
        if(!this.#training)deal(this.journal,e.boss?this.front+':'+e.id:'',sourceSkill,e.hp,amount);
        e.hp -= amount;
        if(direct)directHit(e,this.combatSeat,amount);
        if (e.boss) enterRage(e);
        e.flash = 165;
        const angle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
        const hit = this.fx('hit', e, amount, angle);
        hit.targetId=e.id;
        hit.sourceSkill=sourceSkill;
        if(stage===3)hit.stage=stage;
        hit.channel = channel;
        if (matchup) hit.matchup = matchup;
        if (e.hp > 0) {
            if (!bonus && !e.elite && !e.warning) {
                const ox=e.x,oy=e.y;
                moveActor(
                    this.world,
                    e,
                    Math.cos(angle) * 4,
                    Math.sin(angle) * 4,
                );
                constrain(e,ox,oy,this.#partners?.map(b=>b.player)??[this.player],this.world);
                confine(this.world,e,foot(this.player),{x:ox,y:oy});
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
                if(!owner||safety(owner)||!reachable(e,owner.player)){wound.ticks=0;continue;}
                while(wound.left<=0&&wound.ticks>0&&e.hp>0){
                    wound.left+=CONTACT.period;
                    wound.ticks--;
                    deal(owner.journal,e.boss?owner.front+':'+e.id:'',6,e.hp,wound.amount);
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
        defeatEnemy(this.journal,this.front);
        if(this.journal.chain>=20)this.milestones=(this.milestones??0)|8;
        if (!dot &&
            this.job === '血怒战士' &&
            (this.kills % 5 === 0 || this.awakened > 0)
        )
            this.recovery(2);

        this.fx('burst', e, e.boss ? 3 : e.elite ? 2 : 1, angle).channel =
            channel;
        const drop = safePoint(this.world, e);
        this.rewardAt(e, drop);
        if (this.#partners)
            for (const other of this.#partners) {
                if (
                    other !== this &&
                    other.hp > 0 && !safety(other) && reachable(e,other.player) &&
                    distance(other.player, e) <= 390
                )
                    other.rewardAt(e, drop);
            }
    }
    private rewardAt(e: Enemy, drop: Point) {
        if (this.level >= R.awakenAt && this.awakened <= 0)
            this.energy = Math.min(R.chargeMax, this.energy + R.killCharge);
        const gold=this.inventory.gold, stones=this.inventory.stones;
        const previous=this.inventory.workshop?.blanks.slice();
        // 出生时锁定地图，旧档按原始出生点推断。每位合资格队友独立计算。
        const tier=e.lootTier ?? e.variant ?? regionAt(this.world,e.home??e).index;
        const cap=MAP_PROGRESS.levels[tier+1];
        const receipt = spawnDrops(
            this.drops,
            this.inventory,
            cap ? Math.min(this.level,cap-1) : this.level,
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
            e.boss ? 100 : rewardRate(this.level,tier),
        );
        const blank=this.inventory.workshop?.blanks.findIndex((n,i)=>n>(previous?.[i]??0))??-1;
        this.journal.gold+=this.inventory.gold-gold;
        this.journal.stones+=this.inventory.stones-stones;
        if(blank>=0)this.journal.blanks++;
        if(blank>=0)this.fx('loot',drop).label=['神器','传说','史诗'][blank]+'装备胚 +1';
        if (receipt) {
            registerVictory(this,drop,e.kind??'king');
            victory(this.journal,this.front+':'+e.id,receipt.source);
            const report=this.journal.last!;
            if(report.damage.some(n=>n>0)){
                if(this.journal.clean===this.front+':'+e.id)this.milestones=(this.milestones??0)|16;
                const times=this.fastest??={};
                times[receipt.source]=Math.min(times[receipt.source]??Infinity,report.elapsed);
            }
            this.journal.clean='';
            if(blank>=0)receipt.blank=blank+3;
            receipt.set=this.world.spirit?.set;
            recordBoss(this.bossRecords, receipt);
            if(!this.#training)bossGift(this,e);
            this.fx('bounty', drop).receipt = receipt;
            this.checkpoint++;
        }
    }
    private collect(ms: number, lootMs: number) {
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
                this.journal.stones+=reward.stones;
                this.journal.gold+=reward.gold;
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
        const { xp, labels, picked, decisions, salvage, expired, missed } = tickDrops(
            this.drops,
            this.inventory,
            this.player,
            ms,
            this.level,
            this.job,
            lootMs,
        );
        for(const id of picked){
            const a=decisions?.get(id)?.action;
            if(a==='fill'||a==='upgrade'){this.journal.worn++;this.noticeSet()}else this.journal.stored++;
        }
        if(salvage){this.journal.broken+=salvage.count;this.journal.stones+=salvage.count}
        const goal = this.world.waypoint;
        if (goal?.dropId !== undefined && !trackedDrop(this.drops, goal.dropId, goal.pieceId)) {
            delete this.world.waypoint;
            this.checkpoint++;
        }
        if (expired) {
            this.checkpoint++;
            if (missed) {
                const notice = this.effects.find(f => f.kind === 'loot' && f.label?.startsWith('背包已满'));
                if (notice) notice.label = pieceName(missed) + '已消失，未获得材料';
            }
        }
        if (salvage) this.effects.push({
            ...this.player, kind: 'loot', pieceId: salvage.id, automatic: 'salvage',
            amount: salvage.count, time: 0, angle: 0,
        });
        for (const [index, label] of labels.entries())
            this.effects.push({
                pieceId: picked[index],
                automatic: decisions?.get(picked[index])?.action,
                delta: decisions?.get(picked[index])?.detail,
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
            this.recovery(this.level<10?36:this.level<30?48:24);
        this.fx('pickup', this.player, xp);
        while (this.level < CAP && this.xp >= this.goal) {
            this.xp -= this.goal;
            this.level++;
            this.points++;
            this.recovery(R.heal);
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
            this.#icy.clear();
            this.#fiery.clear();
            this.#twinned = false;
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
        const group=this.activeGroup;
        const tier = group===0 ? V.fusionTier(this.ranks[1], this.frost) : 0;
        if (tier) { ice.fusion=tier;ice.spell='lotus'; }
        if(group===1 && field.pulses===spec.hits && V.fusionTier(this.frost,this.extras[0]))
            this.frostArmed=true;
        for (const e of this.enemies) {
            if (e.hp>0 && distance(e, field) <= radius) {
                const before=e.hp;
                this.skillHit(e, V.icePower(this.frost, burst), 8);
                if(group===2 && before>e.hp && e.hp>0)this.#icy.add(e);
            }
        }
        if(group===2)this.twin(field,radius);
        if (tier && field.pulses === spec.hits) {
            const power = V.fusionPower(S.fusion.recipes[1], this.ranks[1], tier,this.frost);
            // 冰爆结算后再取阵内幸存者，同距保持原顺序。只同步实际命中的落点。
            const targets = this.enemies
                .filter(e => e.hp > 0 && distance(e, field) <= radius)
                .sort((a, b) => distance(a, field) - distance(b, field))
                .slice(0, S.fusion.stormTargets);
            for (const e of targets) {
                const before = e.hp;
                this.strike(e, power, true, false, true,11);
                if (before > e.hp) (ice.path ??= []).push({ x: e.x, y: e.y });
            }
        }
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        if (field.pulses >= spec.hits) this.field = undefined;
        else field.next += spec.interval;
    }
    private twin(field:Point,radius:number) {
        const tier=V.fusionTier(this.ranks[0],this.frost);
        if(this.#twinned||!tier||!this.#fiery.size)return;
        const matched=this.enemies.filter(e=>e.hp>0 && this.#icy.has(e) && this.#fiery.has(e) &&
            distance(e,field)<=radius).sort((a,b)=>distance(a,field)-distance(b,field)).slice(0,S.fusion.stormTargets);
        if(!matched.length)return;
        this.#twinned=true;
        const fx=this.fx('ring',field,radius);
        fx.spell='twin';fx.fusion=tier;
        const power=V.fusionPower(S.fusion.recipes[5],this.ranks[0],tier,this.frost);
        for(const e of matched)this.strike(e,power,true,false,true,15);
    }
    private cast() {
        const p = this.player;
        const cooldown = 1 - this.extras[4] * 0.04;
        const previousField=this.field;
        if (this.frost) this.castIce(cooldown);
        // 末段和火环在同一步时，末段范围仍有效。
        const inStep = this.field ?? previousField;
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
                        this.strike(e, power,false,true,false,-1,stage);
                        if (slam && !drained && e.hp < before) {
                            drained = true;
                            arc.heal=this.recovery(C.drain);
                        }
                    }
                }
                if (this.job === '御剑使' && arc.stage === 3) {
                    let count = 0;
                    for (const e of near) {
                        if (e.hp <= 0 || distance(p, e) > C.bladeRange) continue;
                        const dir = Math.atan2(e.y - p.y, e.x - p.x);
                        this.fx('moon', p, distance(p, e), dir).stage = 1;
                        this.strike(e, this.power * C.bladePower / 10000,false,false,false,5);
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
                this.strike(enemy, this.power * ratio / 10000, true,false,false,4);
                this.companion = S.petDelay;
            }
        }
        const moon = this.extras[0];
        if (moon && this.moon <= 0) {
            const target = near.find((e) => e.hp > 0 && distance(e, p) < 245);
            if (target) {
                const a = Math.atan2(target.y - p.y, target.x - p.x);
                const combo = this.evolved(3);
                const group=this.activeGroup;
                const tier = group===0 && this.#ember ? V.fusionTier(this.ranks[0], moon) : 0;
                const chill = group===1 && this.frostArmed ? V.fusionTier(this.frost,moon) : 0;
                const surge = group===2 ? V.fusionTier(this.ranks[1],moon) : 0;
                const fireTargets = tier ? new Set<Enemy>() : undefined;
                let origin:Enemy|undefined;
                let primary:Effect|undefined;
                this.#ember=false;
                this.frostArmed=false;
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
                    if (tier||chill||surge) {
                        ray.fusion = tier||chill||surge;
                        ray.spell=tier?'ember':chill?'glacier':'volta';
                        ray.lead = angle === a;
                        if(ray.lead)primary=ray;
                    }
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
                        ) {
                            const before = e.hp;
                            this.skillHit(e, V.moonPower(moon), 3);
                            if(before>e.hp){
                                if(surge && !origin && e.hp>0)origin=e;
                                if(e.hp>0) {
                                    fireTargets?.add(e);
                                    if(chill && !e.boss)e.slowMs=Math.max(e.slowMs??0,S.fusion.chill[Math.min(5,this.frost,moon)-2]);
                                }
                            }
                        }
                    }
                }
                // 所有原月轮结算后追加，每目标每轮一次，不再次蓄势或触发控制。
                if (fireTargets) {
                    const extra = V.fusionPower(S.fusion.recipes[0], this.ranks[0], tier,moon);
                    for (const e of fireTargets) this.strike(e, extra, true, false, true,10);
                }
                if(surge && !origin) {
                    for(const ray of this.effects)if(ray.kind==='moon'&&ray.spell==='volta'&&!ray.time){
                        delete ray.spell;
                        delete ray.fusion;
                    }
                }
                if(surge && origin && primary) {
                    const from=origin;
                    const range=S.fusion.jumpRange;
                    const n=S.fusion.jumpCount[Math.min(moon,this.ranks[1],5)-2];
                    const power=V.fusionPower(S.fusion.recipes[3],this.ranks[1],surge,moon);
                    const targets=near.filter(e=>e!==from && e.hp>0 && distance(from,e)<=range)
                        .sort((a,b)=>distance(from,a)-distance(from,b)).slice(0,n);
                    primary.path=[{x:from.x,y:from.y}];
                    for(const e of targets){
                        const hp=e.hp;
                        this.strike(e,power,true,false,true,13);
                        if(e.hp<hp)primary.path.push({x:e.x,y:e.y});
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
                const group=this.activeGroup;
                const tier = group===0?V.fusionTier(flame, moon):0;
                const kindle=group===1 && V.fusionTier(flame,lightning);
                const overlap=group===2 && inStep && V.fusionTier(flame,this.frost);
                const radiusIce=overlap?V.iceRadius(this.frost,inStep!.pulses===S.ice.hits&&this.evolved(8)):0;
                let hit = false;
                for (const e of near)
                    if (e.hp > 0 && distance(ring, e) <= radius) {
                        hit = true;
                        const before = e.hp;
                        this.skillHit(e, V.flamePower(flame), 0);
                        if(before>e.hp && e.hp>0) {
                            if(kindle)this.#kindled.add(e);
                            if(overlap && inStep && distance(e,inStep)<=radiusIce)this.#fiery.add(e);
                        }
                        if (tier && before > e.hp) {
                            this.#ember = true;
                            ring.fusion = tier;
                        }
                    }
                if(overlap && inStep)this.twin(inStep,radiusIce);
                if (hit && ring.combo) {
                    ring.heal=this.recovery(4);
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
                    [{x:p.x,y:p.y}],
                );
                bolt.rank = lightning;
                bolt.castFacing = this.facing;
                bolt.combo = this.evolved(1);
                bolt.stage = 1;
                const flare=this.activeGroup===1?V.fusionTier(flame,lightning):0;
                let detonated=0;
                for (const e of chain) {
                    const before=e.hp;
                    const x=e.x,y=e.y;
                    this.skillHit(e, V.boltPower(lightning), 1);
                    if(e.hp<before)bolt.path!.push({x,y});
                    if(flare && e.hp>0 && e.hp<before && this.#kindled.has(e) && detonated<S.fusion.stormTargets){
                        detonated++;
                        const blast=this.fx('ring',e,58);
                        blast.spell='blaze';blast.fusion=flare;blast.lead=detonated===1;
                        this.strike(e,V.fusionPower(S.fusion.recipes[4],flame,flare,lightning),true,false,true,14);
                    }
                }
                this.#kindled.clear();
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
        this.journal.elapsed+=ms;
        if(!this.enemies.some(e=>e.warning)&&!this.waves.ground?.some(t=>t.phase==='warn'||t.phase==='active'))this.noteMs=Math.max(0,this.noteMs-ms);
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
        this.stepFrom=!this.shield&&this.staggerMs<=0&&(input.x||input.y)?foot(p):undefined;
        this.hurt -= ms;
        const mods = debuffMods(this.debuffs);
        const speed = mods.immobile
            ? 0
            : (dt * this.moveSpeed * mods.move * (this.inMud || this.chillMs > 0 ? 0.8 : 1)) /
              Math.max(1, Math.hypot(input.x, input.y));
        heading.set(p, input);
        const fraction=ms>0?Math.max(0,1-this.staggerMs/ms):0;
        this.staggerMs=Math.max(0,this.staggerMs-ms);
        this.guardMs=Math.max(0,this.guardMs-ms);
        walk(this,input.x*speed*fraction,input.y*speed*fraction,ms);
        if (!safety(this)) this.checkTraps();
        // 仅单人复活后的首次出营触发。返回营地不会再次冻结保护。
        if (this.shieldCamp && (this.shield <= 0 || nearbyCamp(this)?.key !== this.shieldCamp))
            this.shieldCamp = undefined;
        if (!this.shieldCamp) {
            this.shield -= ms;
            if (this.shield < 1e-7) this.shield = 0;
        }
        updateShelter(this);
        if(safety(this)){this.inMud=false;this.chillMs=this.lavaMs=this.groundHit=0;this.exitAngle=undefined;}
        if (safety(this)) this.toxin = null;
        if (explore(this.world, p)) {this.checkpoint++;this.journal.explored++}
        const magnitude = Math.hypot(input.x, input.y);
        if (magnitude >= MOTION.directionThreshold) {
            const horizontal = Math.abs(input.x) >= MOTION.mirrorThreshold * magnitude;
            this.aim = Math.atan2(input.y, horizontal ? input.x : 0);
            if (horizontal) this.facing = Math.sign(input.x);
        }
        if (this.pending) this.pending.left -= ms;
    }
    takeHit(damage:number,source?:Enemy,ms=0){
        const terrain=this.hurt<=0?this.groundHit:0;
        this.groundHit=0;
        if(safety(this)||this.shield>0||!this.hp){this.toxin=null;return}
        if(source && (!reachable(source,this.player) || (source.pursuit && source.pursuit.seat!==this.combatSeat))) damage=0;
        const t=this.toxin;
        const direct=damage>0&&this.hurt<=0;
        if(!terrain&&!direct && (!ms||!t||(!this.waves.pools?.length&&!t.stacks&&!t.inside&&!t.flash)))return;
        const def=this.armor;
        const hit=direct?Math.max(1,Math.round(damage*100/(100+def)*debuffMods(this.debuffs).taken)):0;
        const poison=t&&ms?dose(t,this.player,this.waves.pools,ms,this.maxHealth,def,this.combatSeat):0;
        const before=this.hp;
        if(terrain>hit&&terrain>=poison){
            this.receive(terrain);
            if(!this.hp)this.defeat={terrain:true,enemy:this.groundName,move:'touch',amount:before};
        }else if(t && poison>hit){
            this.hp=Math.max(0,this.hp-poison);
            t.flash=460;t.last=before-this.hp;
            if(hit)this.hurt=R.hitDelay;
            if(!this.hp)this.defeat={enemy:'毒菇投手',move:'poison',amount:before,layers:t.stacks};
        }else if(hit){
            this.receive(hit,source);
            const move=source?.ranged??source?.strike?.type;
            if(!this.hp&&source&&move)this.defeat={enemy:enemySpec(source).name,move,amount:before};
            if(source?.kind==='ram'&&source.strike?.type==='dash'&&this.hp&&!this.guardMs){
                this.staggerMs=CONTACT.dash;this.guardMs=CONTACT.dash+CONTACT.guard;
            }
        }
        if(before>this.hp)this.journal.clean='';
        if(hit&&source&&this.hp)this.applyHitDebuff(source);
        if(!this.hp){
            this.clearEmber();
            this.toxin=null;
            this.guardMs=this.staggerMs=0;
        }
    }
    // 状态池：持续伤害与狂暴/血崩的自我流失。
    private tickStatus(ms: number) {
        if (!this.debuffs.length) return;
        const result = tickDebuffs(this.debuffs, ms, this.maxHealth, this.hp);
        this.debuffs = result.list;
        const self = result.dot + result.decay;
        if (self > 0 && this.hp > 0) {
            const before = this.hp;
            this.hp = Math.max(0, this.hp - self);
            if (!this.hp) this.defeat = { enemy: '状态伤害', move: 'poison', amount: before };
        }
    }
    // 隐蔽陷阱：进入新格子才判定，同格在冷却内不重复触发。
    private checkTraps() {
        if (!this.rulesMode || this.noDebuff || this.#training) return;
        const cell = trapCell(this.player.x, this.player.y);
        if (cell === this.trapSeen) return;
        this.trapSeen = cell;
        const hit = trapHit(this.world.seed, this.player.x, this.player.y, this.maxHealth);
        if (!hit) return;
        if ((this.trapReady[hit.cell] ?? 0) > this.timer) return;
        this.trapReady[hit.cell] = this.timer + RULES.traps.cooldownMs;
        const before = this.hp;
        this.receive(hit.damage);
        if (!this.hp)
            this.defeat = { terrain: true, enemy: trapSpec(hit.kind).name, move: 'touch', amount: before };
    }
    // 敌人命中时按招式附带 debuff；用时间与坐标做确定性抽样，避免存档回放不一致。
    private applyHitDebuff(source: Enemy) {
        if (!this.rulesMode || this.noDebuff) return;
        const move = source.ranged ? 'ranged' : source.strike?.type;
        if (!move) return;
        const table = RULES.debuffs.byMove as Record<string, { kind: DebuffKind; chance: number }>;
        const entry = table[move];
        if (!entry) return;
        const roll =
            ((Math.floor(this.timer / 160) + Math.round(source.x) + Math.round(source.y) * 3) % 100 + 100) %
            100;
        if (roll >= entry.chance * 100) return;
        this.debuffs = applyDebuff(this.debuffs, entry.kind, undefined, RULES.debuffs.tenacity);
    }
    step(ms: number, input: Point, lootMs = ms, rate = 1, commit?:()=>void) {
        if (!this.front) this.front = playerFront(this.player);
        this.tickStatus(ms);
        this.advanceActor(ms, input);
        soloFront(this);
        if (!this.hp || !this.started) return;
        if(safety(this)){
            if(this.route)delete this.route.left;
            const s=spiritHere(this);
            for(const e of this.enemies)confine(this.world,e,foot(this.player),undefined,s?[s]:[]);
            this.settle(ms, 0, lootMs);
            return;
        }
        const before=this.kills;
        upkeep(this,ms);
        this.tickWounds(ms);
        const previous=this.waves.phase==='boss';
        const fighting=this.waves.phase==='fight';
        const damage = stepWaves(this, ms, this.#sources);
        this.observeBoss(previous);
        advanceGround([this],ms);
        this.takeHit(damage, this.#sources[0],ms);
        if (!this.hp) {
            onDeath(this.lost, this.inventory, this.player);
            return;
        }
        this.act();
        this.settle(ms, this.kills - before, lootMs);
        progress(this,ms,rate,fighting && this.waves.phase==='rest',commit);
    }
    act(partners?: readonly Battle[]) {
        if (!this.hp) return;
        if(safety(this))return;
        this.#partners = partners;
        try {
            this.cast();
        } finally {
            this.#partners = undefined;
        }
    }
    settle(ms: number, credit: number, lootMs = ms) {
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
        this.collect(ms, lootMs);
    }
}

