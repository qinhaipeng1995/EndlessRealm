import { shownEscape } from './bossEscape.ts';
import { Expedition } from './expedition.ts';
import { JournalPaper, type Chapter } from './journal.ts';
import { casterIcon } from '../casters.ts';
import { drawDressed } from './wear.ts';
import { retreatTo } from '../../shared/retry.ts';
import { frontKey, playerFront } from '../../shared/fronts.ts';
import {dangerMessage} from '../hazardArt.ts';
import {disabled,maintenance} from '../../shared/upkeep.ts';
import {
    Paper,
    blue,
    teal,
    gold,
    red,
    ink,
    white,
    cream,
    violet,
    tone,
    mint,
    type Tap,
    type Images,
} from './adventureArt.ts';
import { miniMap, zoneEdge } from './adventureMap.ts';
import { protectedGear, wearContext } from '../../shared/equipment.ts';
import { load,limit, lighter } from '../../shared/weight.ts';
import { gearPreview, type Command } from '../../shared/partyActions.ts';
import type { Battle } from '../../shared/battle.ts';
import type { Peer } from '../partyView.ts';
import { nearbyCamp, discoveredCamps, reviveCamp, boundCamp, patrolInfo } from '../../shared/camps.ts';
import { station, spiritHere, foot } from '../../shared/boundaries.ts';
import { mapTier, rewardRate } from '../../configs/mapProgress.ts';
import { BIOMES, regionAt, centerOf } from '../../shared/world.ts';
import { WAVES } from '../../configs/waves.ts';
import { CONTACT } from '../../configs/contact.ts';
import { GEAR } from '../../configs/equipment.ts';
import { RECIPES as R } from '../../configs/recipes.ts';
import {
    bagSize,
    pieceStats,
    pieceName,
    jobName,
    type Piece,
    comparePiece,
} from '../../shared/equipment.ts';
import {
    readShop,
    strengthen,
    valueOf,
    recipe,
    orderReady,
    type Plan,
} from '../../shared/workshop.ts';
import {
    eligible,
    requestService,
    place,
    protectedReason,
    type Intent,
} from '../../shared/services.ts';
import { enemySpec } from '../../shared/waves.ts';
type Layer = 'locate' | 'promote' | 'map' | 'advanced' | 'camp' | 'auto' | 'pause';
type Screen = 'expedition'|'journal'|'care'|'mended'|'quote'
    | ''
    | 'gate'
    | 'town'
    | 'fairy'
    | 'features'
    | 'port'
    | 'sell'
    | 'dismantle'
    | 'buy'
    | 'confirm'
    | 'paid'
    | 'boost'
    | 'choose'
    | 'book'
    | 'scheme'
    | 'order'
    | 'sources'
    | 'forge'
    | 'made'
    | 'bag'
    | 'expired'
    | 'supply'
    | 'picker'
    | 'failure';
const moves = {
    sweep: '弧光横扫',
    ring: '空心雷环',
    poison: '毒沼',
    slam: '震地',
    shot: '飞弹',
    dash: '冲锋',
    fault: '裂地',
    star: '星落',
    touch: '近战',
    bat: '蝠弹',
    bean: '豆弹',
};
const names = ['商人', '分解师', '强化师', '锻造师'];
const desks = ['sell', 'dismantle', 'boost', 'book'] as const;
const fmt = (v: number) => Math.round(v / 10) + '';
import { GiftPanel } from './gifts.ts';
export class Adventure extends JournalPaper {
    bonus?:GiftPanel;
    page: Screen = '';
    journey=new Expedition(this);
    message = '';
    id = 0;
    role = 3;
    private sorted = false;
    private selected: number[] = [];
    private initial: number[] = [];
    private risk = false;
    private polish = false;
    private blank = false;
    private useHome = false;
    private manualCamp = false;
    private switchCamp() {
        if (this.useHome) this.useHome=this.manualCamp=false;
        else if (!this.manualCamp && this.canBind()) this.manualCamp=true;
        else {this.manualCamp=false;this.useHome=true;}
    }
    private canBind() {
        const c=boundCamp(this.b);
        return c && c.key!=='0,0' && c.key!==reviveCamp(this.b).key;
    }
    private campSwitchText() {
        if(this.useHome) return '返回同级营地 ›';
        if(!this.manualCamp && this.canBind()) return '改去已绑定的营地 ›';
        return '改回出生营地 ›';
    }
    private retreatConfirm = false;
    online = false;
    private key = 3;
    private qty = 1;
    private index = 0;
    private tabIndex = 0;
    private via = '';
    private dest = '';
    private recycle = false;
    private result = '';
    private profit = 0;
    private num = 0;
    private choice = 0;
    peers: readonly Peer[] = [];
    private busy = false;
    private lastBoost = -Infinity;
    readonly layer: (name: Layer, id?: number) => void;
    readonly send: (cmd: Command, done: (err: string) => void) => void;
    constructor(layer: Adventure['layer'], send: Adventure['send']) {
        super();
        this.layer = layer;
        this.send = send;
    }
    get active() {
        return !!this.page || !!this.bonus?.view;
    }
    get m() {
        return readShop(this.b.inventory);
    }
    get plan() {
        return recipe(this.key)!;
    }
    get itemNow() {
        return this.b.inventory.items.find((t) => t.id === this.id);
    }
    get spirit() {
        return this.via.startsWith('spirit');
    }
    openChapter(which:Chapter){
        this.via='';
        this.chooseChapter(which);
        this.open('journal');
    }
    private guideRoute(i:number){
        const b=this.b;
        if(i===1)this.ext('map');
        else if(i===3||i>=5)this.journey.guide(i);
        else if(i===4)this.access('enhance',0);
        else this.leave();
    }
    reset() {
        this.bonus?.reset();
        this.resetBook();
        this.journey = new Expedition(this);
        this.page = '';
        this.taps = [];
        this.message = '';
        this.via = '';
        this.manualCamp = this.useHome = this.retreatConfirm = false;
        this.busy = false;
        this.lastBoost = -Infinity;
        this.id = 0;
        this.key = 3;
        this.blank = false;
        this.selected = [];
    }
    open(page: Screen) {
        this.page = page;
        this.journey.clearEnhance();
        this.message = '';
        this.index = 0;
        if (page === 'bag' && this.id)
            this.index = Math.max(
                0,
                Math.floor(
                    this.b.inventory.items
                        .filter((p) => !this.b.inventory.worn.includes(p.id))
                        .findIndex((p) => p.id === this.id) / 15,
                ),
            );
        this.taps = [];
        if (page === '') this.via = '';
        if (page === 'town' || page === 'gate' || page === 'fairy') this.via = place(this.b);
        if (page === 'sell' || page === 'dismantle') {
            this.recycle = page === 'dismantle';
            this.selected = eligible(this.b).map((p) => p.id);
            this.initial = [...this.selected];
        }
        if (page === 'boost') {
            this.risk = false;
            this.polish = false;
            this.id =
                this.itemNow?.id ??
                (this.b.inventory.worn[0] || this.b.inventory.items[0]?.id || 0);
        }
        if (page === 'book') {
            this.key = this.m.order?.key ?? this.key;
            this.blank = false;
        }
        if (page === 'buy')
            this.qty = Math.max(1, this.plan.count - this.m.supply[this.plan.index]);
        if (page === 'port') this.dest = boundCamp(this.b)?.key??'0,0';
    }
    private back = () => this.open(this.spirit ? 'fairy' : nearbyCamp(this.b) ? 'town' : 'bag');
    private leave = () => this.open('');
    ext = (name: Layer, id = this.id) => {
        this.leave();
        this.layer(name, id);
    };
    run(cmd: Command, next: Tap) {
        if (this.busy) return;
        this.busy = true;
        this.message = '';
        this.send(cmd, (error) => {
            this.busy = false;
            if (error) {
                if (this.page === 'forge' && error.includes('保存失败')) this.open('failure');
                this.message = error;
                return;
            }
            next();
        });
    }
    private service(a: Intent, next: Tap) {
        const cmd = requestService(this.b, a);
        return () => {
            if (a.verb === 'strengthen') {
                const now = Date.now();
                if (now >= this.lastBoost && now - this.lastBoost < 300) return;
                this.lastBoost = now;
                this.journey.clearEnhance();
            }
            this.run(cmd, next);
        };
    }
    private pair(t: string, fn: Tap, left = '返回', back: Tap = this.back, kind = '') {
        this.btn(16, 485, 100, 48, left, back, 'ghost');
        this.btn(125, 485, 215, 48, t, fn, kind);
    }
    private nav = (p: { x: number; y: number }) =>
        this.run({ type: 'navigate', target: { x: p.x, y: p.y } }, this.leave);
    private near = () =>
        this.nav(
            discoveredCamps(this.b.world).sort((a, c) => this.dist(a) - this.dist(c))[0] ??
                reviveCamp(this.b),
        );
    private dist(p: { x: number; y: number }) {
        return Math.hypot(p.x - this.b.player.x, p.y - this.b.player.y);
    }
    private pageNav(y: number, n: number, size: number) {
        const total = Math.max(1, Math.ceil(n / size));
        this.index = Math.min(total - 1, this.index);
        if (total > 1) {
            this.tag(17, y, 70, '‹ 上页', () => (this.index = (this.index + total - 1) % total));
            this.text(90, y, 175, this.index + 1 + ' / ' + total, 14);
            this.tag(270, y, 70, '下页 ›', () => (this.index = (this.index + 1) % total));
        }
    }
    private displayName(p: Piece) {
        return jobName(pieceName(p), this.b.job);
    }
    private planName(r: Plan) {
        return jobName(r.name, this.b.job);
    }
    private header(n: number, title: string, note: string) {
        const g = this.g,
            b = this.b;
        if (!this.spirit) this.backdrop('courtyard', 0.47);
        else {
            g.fillStyle = '#0a3439a6';
            g.fillRect(0, 0, 390, 693);
        }
        this.badge(14, 17, 72, 40, '▧ 地图', '', 14, () => this.ext('map'));
        const time = this.b.world.spirit;
        this.badge(
            91,
            17,
            157,
            40,
            this.spirit && time
                ? '精灵  ' + Math.ceil((time.until - b.timer) / 1000) + ' 秒'
                : (nearbyCamp(b)?.name ?? '野外 · 仅查看'),
            'green',
        );
        this.badge(253, 17, 123, 40, '   ' + b.inventory.gold, 'gold', 17);
        this.obj('coin', 265, 24, 26);
        this.panel(15, 100, 360, 562);
        this.offset(17, 102);
        this.friend(n, 8, -29, 104);
        this.text(114, 15, 185, title, 22, teal, 'left');
        this.sub(114, 49, 195, note, 13);
        this.badge(301, 15, 38, 38, '×', 'gold', 23, this.leave);
        this.box(14, 80, 329, 1, 0, '#e8d8b8');
    }
    private title(title: string, desc: string, warning = false) {
        const width = this.active ? 166 : 124;
        this.box(
            145,
            10,
            width,
            51,
            18,
            warning ? '#784731' : '#17464c',
            warning ? '#512930' : '#123743',
            warning ? '#ffcd89' : '#fffefa88',
        );
        this.text(150, 16, width - 10, title, this.active ? 15 : 14, white);
        this.text(150, 38, width - 10, desc, 12, warning ? '#ffe398' : '#b4ffdf');
    }
    private field(strip: boolean, full: boolean) {
        const b = this.b,
            c = nearbyCamp(b),
            s = b.world.spirit,
            area = regionAt(b.world, b.player),
            leader = b.enemies.find((e) => e.boss && e.hp > 0);
        const next = (b.wave + 1) % WAVES.bossEvery === 0;
        const boss =
            WAVES.leaders[
                (Math.floor((b.wave + 1) / WAVES.bossEvery) + WAVES.leaders.length - 1) %
                    WAVES.leaders.length
            ];
        const label = WAVES.monsters[boss].name;
        const left = Math.ceil(
            (b.waves.left +
                (b.waves.phase === 'rest'
                    ? 0
                    : b.waves.combatVersion
                      ? CONTACT.rest
                      : WAVES.restMs)) /
                1000,
        );
        zoneEdge(this.g, b);
        miniMap(this, this.peers, () => this.ext('map'));
        if (!b.hp) {
            this.taps = [];
            if (this.online || b.downMs>0) this.revive();
            else if(this.bonus?.view!==1)this.soloRevive();
            return;
        }
        const msg=dangerMessage(this.g,b);
        const rate=rewardRate(b.level,area.index);
        const shift=!this.online && !strip && !c && !leader && b.route?.left!==undefined;
        const warning=!!msg||b.enemies.some(e=>e.warning)||this.quiet;
        const u=this.spoils;
        if(warning)u.show(false);
        const prize=u.visible&&u.receipt;
        this.suggestion(()=>this.openChapter('guide'),()=>this.ext('auto',0),
            shift||!!prize||!!leader||!!c||!!(s&&!s.away)||next&&left<=10||!!msg||b.shield>0);
        if(!leader?.warning){
            if(msg)this.badge(79,464,232,36,msg,'gold',15);
            else if(b.noteMs>0&&!s&&!c)this.badge(57,464,276,36,b.wearNote,'gold',15);
        }
        if (b.level < 3 || full) {
            this.badge(322, 74, 57, 58, '');
            this.obj('bag', 333, 76, 34);
            this.text(322, 110, 57, bagSize(b.inventory) + ' / 40', 12, white);
        }
        if (b.level < 3 || b.points) this.hit(315, 69, 70, 68, () => {
            this.id = 0;
            this.open('bag');
        });
        else if (full) this.hit(315, 69, 70, 68, () => this.ext('advanced', 0));
        if (full) this.hit(329, 10, 50, 51, () => this.ext('pause'));
        const time = s ? Math.ceil((s.until - b.timer) / 1000) : 0;
        this.title(
            c?.name ??
                (leader
                    ? '第' + b.wave + '波 · ' + enemySpec(leader).name
                    : area.name + ' · 第' + b.wave + '波'),
            c
                ? '◇ 安全区'
                : leader
                  ? '生命 ' +
                    Math.ceil((leader.hp * 100) / leader.max) +
                    '%' +
                    (leader.warning ? ' · ' + (leader.warning.powered ? '强化' : '') + moves[leader.warning.type] : leader.strike ? ' · 收招' : '')
                  : next
                    ? '下一波　' + label
                    : s && time > 54
                      ? '首领已击败'
                      : rate<100?'低区掉落 '+rate+'% · 危险 '+area.danger:'狩猎区　·　危险 ' + area.danger,
            !c && (!!leader || next),
        );
        if (c) {
            if (b.shieldCamp) {
                this.badge(109,88,180,35,'','green');
                this.obj('shield',119,94,22);
                this.text(146,94,94,'出营后保护',15,white);
                this.text(239,92,43,'8 秒',17,'#9effec');
            } else if (!b.shield || full)
                this.badge(
                    111,
                    182,
                    168,
                    33,
                    b.shield > 0 ? '保护中 ' + Math.ceil(b.shield / 1000) + ' 秒' : '已进入安全区',
                    'green',
                );
            this.btn(
                144,
                strip ? 537 : 589,
                strip && b.level >= 30 ? 115 : 218,
                48,
                '进入营地　›',
                () => this.open('gate'),
                'sun',
            );
            if (!b.shieldCamp && (!b.shield || full)) this.hit(108, 176, 175, 41, () => this.open('gate'));
        } else if (s && time > 0 && !s.away && !leader) {
            if (!s.fallback) {
                const x = 195 + s.x - b.player.x,
                    y = 345 + s.y - b.player.y,
                    g = this.g;
                g.save();
                g.beginPath();
                g.arc(x, y, 105, 0, Math.PI * 2);
                g.fillStyle = '#20f5c21b';
                g.fill();
                g.strokeStyle = '#baffe2';
                g.shadowColor = '#0affba';
                g.shadowBlur = 13;
                g.lineWidth = 3;
                g.stroke();
                g.setLineDash([6, 6]);
                g.beginPath();
                g.arc(x, y, 98, 0, Math.PI * 2);
                g.lineWidth = 1;
                g.stroke();
                g.restore();
                this.friend(6, x - 124, y - 19, 38);
                this.friend(6, x + 86, y - 19, 38);
                this.friend(4, 195, 182 + Math.sin(b.timer / 400) * 4, 109);
                for (const [tx, ty] of [
                    [226, 214],
                    [314, 250],
                    [304, 187],
                ])
                    this.text(tx, ty, 18, '✦', 16, '#fff9ae');
                this.badge(
                    244,
                    prize ? 287 : 304,
                    132,
                    30,
                    time <= 10 ? '还剩 ' + time + ' 秒' : '◇ 临时安全区',
                    time <= 10 ? 'gold' : 'green',
                );
            }
            if (!prize && time >= 53) {
                this.box(113, 84, 198, 62, 18, '#1a4d50', '#183f3b', '#fff1c0', 2);
                this.text(
                    117,
                    92,
                    190,
                    WAVES.monsters[s.kind ?? 'king'].name + '已击败',
                    18,
                    '#ffeb9d',
                );
                this.text(117, 120, 190, '第 ' + s.wave + ' 波　·　个人奖励', 14, white);
            }
            if(!prize&&!warning){
            this.box(25, 433, 340, 87, 22, '#203c40f7', '#195040ed', '#fee8b8', 2);
            this.friend(6, 34, 448, 53);
            this.text(93, 444, 240, R.sets[s.set] + '碎片  +3', 17, cream, 'left');
            const n = this.m.shards[s.set],
                goal = this.plan.set === s.set ? this.plan.frags : 30;
            this.sub(93, 472, 180, '已入材料袋　' + n + ' / ' + goal, 13, mint);
            this.meter(93, 495, 159, n / goal);
            this.tag(
                269,
                461,
                77,
                '查配方 ›',
                () => {
                    this.via = place(b);
                    this.key = s.set * 120 + 3;
                    this.open('book');
                },
                gold,
                '#ffda89',
            );
            }
            this.btn(
                145,
                strip ? 542 : 591,
                strip && b.level >= 30 ? 115 : 216,
                50,
                s.fallback ? '无安全落点 · 回营' : '精灵服务　' + time + ' 秒',
                () => {
                    this.via = place(b);
                    this.open(s.fallback ? 'port' : 'fairy');
                },
                'sun',
            );
            if (!strip&&!prize)
                this.badge(
                    157,
                    551,
                    187,
                    30,
                    time <= 10 ? '即将离开 · 请尽快整备' : '队友可继续冒险',
                    time <= 10 ? 'gold' : '',
                    13,
                );
        } else if (leader?.warning) {
            const a = leader.warning,
                ray = shownEscape(b),
                dir = ray && (Math.abs(ray.x) > .4 ? ray.x < 0 ? '左' : '右' : '') +
                    (Math.abs(ray.y) > .4 ? ray.y < 0 ? '上' : '下' : '');
            this.badge(
                111,
                87,
                201,
                34,
                moves[a.type] + (a.extras?.length ? '×' + (a.extras.length + 1) : '') + ' ' + (Math.ceil(a.left / 100) / 10).toFixed(1) + ' 秒　' +
                    (a.type === 'ring' ? '贴近或退到圈外' : a.type === 'sweep' ? '侧移躲横扫' : dir ? '向' + dir + '躲' : '避开红圈'),
                'gold',
            );
        } else if (next && left > 0 && left <= 10) {
            this.box(110, 81, 204, 78, 21, '#663832f9', '#843f28f8', '#ffde87', 2);
            this.cut('bosses', WAVES.leaders.indexOf(boss), 3, 104, 86, 61);
            this.text(170, 91, 138, label + '将至', 18, cream);
            this.text(170, 121, 70, '第 ' + (b.wave + 1) + ' 波', 14, cream);
            this.text(240, 115, 68, left + ' 秒', 21, '#ffe97c');
            this.meter(128, 146, 166, left / 10, 4);
            if (!strip && !shift) this.badge(151, 585, 208, 34, '♛  本区每 5 波出现首领', 'gold', 14);
        } else if (b.world.waypoint && !leader) {
            const q = b.world.waypoint,
                way = discoveredCamps(b.world).find((c) => Math.hypot(c.x - q.x, c.y - q.y) < 32);
            this.badge(
                142,
                95,
                169,
                34,
                (way?.name ?? '目的地') + '　' + fmt(this.dist(q)) + '米',
                'green',
                14,
                () => this.ext('map'),
            );
        }
        this.journey.field(leader,warning||!!prize||!!b.waves.ground?.some(t=>t.phase==='warn'||t.phase==='active')||!!b.waves.pools?.length,
            !b.world.waypoint&&!strip&&!c&&!s&&!(next&&left<=10)&&!b.shield);
        if(shift && !prize){
            const r=b.route!, name=BIOMES[mapTier(b.level)].name;
            const y=r.delayed?532:490;
            this.box(143,y,230,r.delayed?68:119,18,'#114c4df7','#0e333efe','#ffdf92',2);
            this.cut('camp',0,2,150,y+5,54);
            this.text(206,y+9,159,name+'营地',17,'#ffe7a1');
            this.text(206,y+35,159,Math.ceil(r.left!/1000)+' 秒后自动前往',14,white);
            if(!r.delayed)this.btn(154,y+64,208,43,'再留一波',()=>this.run({type:'postpone'},()=>{b.noteMs=1800;b.wearNote='已延迟一波'}),'sun',15);
        }
        if(c)this.journey.camp();
        if(prize){
            const set=prize.set??s?.set??0;
            this.prize(strip,()=>{
                const id=u.pieceId,expected=u.destination;
                u.refresh(b);
                if(!u.visible||id!==u.pieceId||expected!==u.destination)return;
                const {action}=u.open();
                if(action==='map')this.ext('locate',id);
                else if(action==='bag'||action==='clear')this.ext('advanced',action==='bag'?id:0);
            },()=>{
                this.via=place(b);this.open('book');this.key=set*120+3;
            },this.m.shards[set],this.plan.set===set?this.plan.frags:30);
        }
    }
    private soloRevive() {
        const b = this.b, w = b.wave, c = reviveCamp(b, this.useHome, this.manualCamp);
        const back = retreatTo(b), confirm = back !== undefined && this.retreatConfirm;
        const dest = frontKey(c), away = dest !== (b.front || playerFront(b.player));
        const boss = b.waves.phase === 'boss' ? b.enemies.find(e=>e.boss && e.hp>0) : undefined;
        const done = !boss && (b.waves.phase !== 'fight' || w % WAVES.bossEvery === 0);
        const top = confirm ? 124 : boss ? 106 : 145;
        // 保持确认键与主操作对齐，连点下方的回退选项不会直接确认。
        const action = 459;
        const hasChoice = !!back && !confirm;
        const yLink = action + (hasChoice ? 124 : 62);
        const g = this.g;
        g.fillStyle = '#0d333b92';
        g.fillRect(-195,-347,780,1387);
        const card = (y:number) => {
            this.card(44,y,302,85,mint,'#8cbd94');
            this.cut('camp',0,2,52,y+6,72);
            this.text(133,y+15,140,c.name,17,teal,'left');
            this.tag(279,y+12,59,c.key===b.world.boundCamp&&!this.useHome?'已绑定':c.key==='0,0'?'出生地':'按等级');
            this.text(133,y+46,204,'满血复活　·　出营后保护 8 秒',13,blue,'left');
        };
        const submit = (target?:number) => this.run({type:'revive',home:this.useHome,bound:this.manualCamp,retreat:target},()=>{
            this.manualCamp=this.retreatConfirm = this.useHome = false;this.journey.afterRevive();
            this.leave();
        });
        const cause=b.defeat;
        const loss=()=>this.journey.loss(cause?cause.enemy+' · '+(cause.terrain?'地形伤害':moves[cause.move]):'生命耗尽',()=>submit());
        if(this.journey.dodge)return loss();
        this.panel(26,top,338,yLink+47-top);
        if(boss)this.seal(100,top-22,190,'继续挑战首领','fire');
        else this.medal(top-7);
        if (confirm) {
            this.text(41,top+40,308,'回到第 '+back+' 波练级？',22);
            this.card(44,top+88,302,61,'#ffedc6','#ffda88');
            this.text(55,top+106,118,'第 '+w+' 波',17,gold);
            this.text(173,top+104,44,'→',20,gold);
            this.badge(222,top+101,110,36,'第 '+back+' 波','green',17);
            this.text(45,top+164,300,away?'只回退原战区，营地区进度不变':'保留等级、技能和已穿装备',16);
            const secs=(w-back)*(WAVES.fightMs+CONTACT.rest)/1000;
            this.text(40,top+192,310,'再过 '+(w-back)+' 波，1 倍速最快 '+secs+' 秒回到第 '+w+' 波',13,ink);
            this.text(40,top+213,310,'已击败的首领不会再出现',13,ink);
            card(top+237);
            this.btn(44,action,302,50,'确认复活 · 第 '+back+' 波',()=>submit(back));
            this.text(44,yLink+10,302,'取消，返回选择',15,teal);
            this.hit(44,yLink,302,45,()=>{this.retreatConfirm=false});
            return;
        }
        const title = boss ? '继续挑战首领' : '第 '+w+' 波 · '+(done?'已完成':'再战');
        if(boss){
            this.box(43,top+32,304,44,14,'#115651','#0a383c');
            this.cut('hero_states',b.isMage?4:1,3,49,top+32,44);
            this.text(96,top+44,236,cause?.move==='ring'?'贴近中心或退出外环':cause?.move==='slam'||cause?.move==='star'?'红圈锁定后，走出边线':'先看预警范围，及时避开',15,cream);
        }else this.text(40,top+41,310,title,24);
        this.text(40,top+81,310,'倒地原因　'+(cause ? cause.enemy+' · '+(cause.terrain?'地形伤害':moves[cause.move]) : '生命耗尽'),14,gold);
        card(top+113);
        const box = b.lost.chests.at(-1);
        this.text(44,top+212,302,box?'遗失箱距营地 '+fmt(Math.hypot(box.x-c.x,box.y-c.y))+' 米　·　复活后可寻回':'本次没有遗失物品',14,gold);
        this.box(49,top+245,292,1,0,'#ead6b1');
        const elsewhere = '营地所在战区仍为第 '+(b.resting[dest]?.wave??1)+' 波';
        if (boss) {
            const ratio = boss.hp / boss.max;
            this.cut('bosses',boss.kind==='king'?0:boss.kind==='elder'?1:2,3,46,top+257,62);
            this.text(118,top+260,155,enemySpec(boss).name,17,blue,'left');
            this.text(274,top+260,62,Math.ceil(ratio*100)+'%',17,red,'right');
            this.box(118,top+291,218,13,7,'#663936');
            this.box(121,top+294,Math.max(1,212*ratio),7,4,'#ffb47d','#ff7362');
            this.text(44,top+321,302,away?'原区首领保留血量，'+elsewhere:'首领保留剩余生命，回到战场接着打',14,ink);
        } else {
            const start = (w-1)%WAVES.bossEvery===0;
            const count = (b.waves.retries??0)+1;
            const heading = away?elsewhere:done?'本波已通过':count>1?'这一波已倒地 '+count+' 次':'本波重新计时 30 秒';
            const note = done?'回到原战区继续休整，下一波为第 '+(w+1)+' 波':
                away?'返回原战区野外才会重开所选波次':
                back?'最远可回第 '+back+' 波，已击败的首领不重打':
                count>1&&start?'已到本段起点，可以先在营地整备':'回到野外开始，旧怪已撤离';
            this.text(44,top+255,302,heading,17);
            this.text(40,top+281,310,note,14,ink);
        }
        this.btn(44,action,302,50,away?'复活 · 前往'+c.name:done?'满血复活 · 返回营地':'复活 · '+(boss?'续战':'重打')+'第 '+w+' 波',()=>submit(),'',17);
        if (back) this.btn(44,action+62,302,50,'退回第 '+back+' 波练级　›',()=>{this.retreatConfirm=true},'sun');
        const canChange=this.canBind() || reviveCamp(b).key!=='0,0';
        this.text(44,yLink+10,302,!canChange?'出生营地 · 满血复活':this.campSwitchText(),14,teal);
        if (canChange) this.hit(44,yLink,302,45,()=>{this.switchCamp()});
        loss();
    }
    private revive() {
        const b = this.b,
            g = this.g,
            waiting = b.downMs > 0,
            c = reviveCamp(b, this.useHome, this.manualCamp),
            lost = b.lost.chests.at(-1);
        const bound = c.key === b.world.boundCamp && !this.useHome;
        g.fillStyle = '#0d333b92';
        g.fillRect(0, 0, 390, 693);
        this.panel(30, 160, 330, 411);
        this.medal(153);
        this.rescueInfo(waiting,c,lost,bound);
    }
    private medal(y:number) {
        const g = this.g;
        g.save();
        g.translate(195, y);
        const light = g.createLinearGradient(0, -38, 0, 39);
        light.addColorStop(0, '#21d7ad');
        light.addColorStop(1, '#007161');
        g.beginPath();
        g.arc(0, 0, 39, 0, Math.PI * 2);
        g.fillStyle = light;
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = '#fff6cb';
        g.stroke();
        g.beginPath();
        g.moveTo(0, -24);
        g.lineTo(21, -16);
        g.quadraticCurveTo(21, 12, 0, 24);
        g.quadraticCurveTo(-21, 12, -21, -16);
        g.closePath();
        g.fillStyle = '#0c8273';
        g.fill();
        g.stroke();
        g.fillStyle = white;
        g.fillRect(-11, -4, 22, 7);
        g.fillRect(-3.5, -11, 7, 21);
        g.restore();
    }
    private rescueInfo(waiting:boolean,c:ReturnType<typeof reviveCamp>,lost:Battle['lost']['chests'][number]|undefined,bound:boolean) {
        const b=this.b;
        this.text(42, 205, 306, waiting ? '等待队友救援' : '选择复活营地', 24);
        const cause = b.defeat ? b.defeat.enemy + ' · ' + (b.defeat.terrain?'地形伤害':moves[b.defeat.move]) : '生命耗尽';
        this.text(
            45,
            247,
            300,
            waiting ? '队友靠近并持续救援 3 秒' : '倒地原因　' + cause,
            14,
            gold,
        );
        this.card(47, 281, 294, 91, mint, '#8cbd94');
        this.cut('camp', 0, 2, 51, 286, 81);
        this.text(139, 294, 130, c.name, 17, teal, 'left');
        this.tag(264, 294, 67, bound ? '已绑定' : c.key==='0,0'?'出生地':'按等级');
        this.sub(139, 324, 187, '安全区　·　危险 ' + regionAt(b.world, c).danger, 14, teal);
        this.text(
            52,
            390,
            286,
            waiting
                ? '等待救援　' + Math.ceil(b.downMs / 1000) + ' 秒'
                : lost
                  ? '遗失箱　·　距营地 ' + fmt(Math.hypot(lost.x - c.x, lost.y - c.y)) + ' 米'
                  : '没有遗失的物品',
            16,
        );
        this.text(
            52,
            418,
            286,
            waiting
                ? '获救留在原地，保护 3 秒'
                : lost
                  ? '复活后可沿路线找回'
                  : '复活后可重新绑定营地',
            14,
            ink,
        );
        this.btn(
            49,
            459,
            290,
            49,
            waiting ? '救援结束后可复活' : '满血复活　·　保护 8 秒',
            () => {
                if (!waiting)
                    this.run({ type: 'revive', home: this.useHome, bound:this.manualCamp }, () => {
                        this.manualCamp=this.useHome = false;
                        this.leave();
                    });
            },
            waiting ? 'off' : '',
        );
        this.text(
            49,
            527,
            290,
            waiting ? '获救可避免本次遗失' : this.canBind()||reviveCamp(b).key!=='0,0'?this.campSwitchText():'出生营地 · 满血复活',
            15,
            teal,
        );
        if (!waiting && (this.canBind()||reviveCamp(b).key!=='0,0')) this.hit(48, 512, 290, 50, () => this.switchCamp());
    }

    private lobby() {
        const b = this.b,
            c = nearbyCamp(b);
        if (!c) {
            this.leave();
            return;
        }
        const gate = this.page === 'gate';
        this.backdrop(gate ? 'gate' : 'courtyard');
        this.badge(10, 12, 129, 49, '');
        const g = this.g;
        g.save();
        g.beginPath();
        g.arc(34, 36, 20, 0, Math.PI * 2);
        g.clip();
        g.fillStyle = '#a7f3de';
        g.fill();
        const pic = this.images[b.isMage ? 'mage' : 'hero'];
        if(!casterIcon(g,pic,b.job,12,14,43,true))g.drawImage(
            pic,
            b.isMage ? 55 : 87,
            b.isMage ? 14 : 61,
            b.isMage ? 149 : 120,
            b.isMage ? 149 : 120,
            12,
            14,
            43,
            43,
        );
        g.restore();
        this.text(58, 15, 68, 'Lv.' + b.level, 13, white, 'left');
        this.meter(58, 34, 72, b.hp / b.maxHealth, 8);
        this.box(58, 45, 72, 6, 3, '#57cfff');
        this.title(c.name, '◇ 安全区');
        this.badge(333, 14, 44, 44, '×', '', 22, this.leave);
        this.badge(322, 74, 57, 58, '');
        this.obj('bag', 333, 76, 34);
        this.text(322, 110, 57, bagSize(b.inventory) + ' / 40', 12, white);
        this.hit(315, 69, 70, 68, () => this.open('bag'));
        miniMap(this, this.peers, () => this.ext('map'), gate ? -1 : this.role);
        if (gate) {
            this.badge(130, 132, 77, 26, '商人', 'gold', 13, () => this.open('sell'));
            this.badge(264, 197, 90, 27, '传送门', '', 13, () => this.open('port'));
            this.hit(240, 73, 81, 119, () => this.open('port'));
            const bound = b.world.boundCamp === c.key;
            this.badge(
                114,
                235,
                162,
                34,
                b.shieldCamp ? '出营后保护 8 秒' : b.shield > 0
                    ? '复活保护　' + Math.ceil(b.shield / 1000) + ' 秒'
                    : bound
                      ? '已绑定复活点'
                      : '已进入安全区',
                'green',
            );
            this.badge(145, 382, 100, 25, '南门 · 区界', 'green', 12, this.leave);
            this.btn(151, 529, 209, 47, '前往四位帮手　›', () => this.open('town'), 'sun');
            this.btn(
                151,
                594,
                209,
                48,
                bound ? '已绑定 · 进入营地' : '绑定复活营地',
                bound
                    ? () => this.open('town')
                    : this.service({ verb: 'bind' }, () => (this.message = '已绑定 ' + c.name)),
                bound ? 'ghost' : '',
            );
        } else {
            for (let i = 0; i < 4; i++) {
                const x = [123, 275, 112, 276][i],
                    y = i < 2 ? 265 : 485;
                if (this.role === i) {
                    g.save();
                    g.translate(x, y - 8);
                    g.scale(1, 0.3);
                    g.beginPath();
                    g.arc(0, 0, 56, 0, Math.PI * 2);
                    g.lineWidth = 6;
                    g.shadowColor = '#30ffd1';
                    g.shadowBlur = 12;
                    g.strokeStyle = '#7dffe9';
                    g.stroke();
                    g.restore();
                }
                this.badge(x - 40, y, 80, 29, names[i], this.role === i ? 'green' : 'gold');
                this.hit(x - 65, y - 88, 130, 121, () => {
                    if (this.role === i) this.open(desks[i]);
                    else this.role = i;
                });
            }
            this.badge(
                138,
                555,
                226,
                31,
                [
                    '买入辅料 · 出售装备',
                    '拆解闲置装备 · 回收精粹',
                    '打磨属性 · 强化装备',
                    '查配方 · 做装备',
                ][this.role],
            );
            this.btn(
                144,
                599,
                215,
                48,
                '找' + names[this.role] + '  →',
                () => this.open(desks[this.role]),
                'sun',
            );
            this.btn(22, 599, 107, 48, '巡查委托', () => this.ext('camp'), 'ghost', 15);
            this.badge(25, 555, 103, 31, '‹  南门', '', 14, () => this.open('gate'));
        }
    }
    private fairy() {
        const b = this.b,
            p = this.page,
            ex = p === 'features',
            port = p === 'port',
            expired = p === 'expired',
            g = this.g;
        this.title(
            regionAt(b.world, b.player).name + ' · 第' + b.wave + '波',
            nearbyCamp(b) ? '安全区' : '首领已击败',
        );
        g.fillStyle = '#073a3f80';
        g.fillRect(0, 0, 390, 693);
        this.badge(14, 77, 80, 38, '▧ 地图', '', 14, () => this.ext('map'));
        this.panel(18, 217, 354, 430);
        this.friend(port && !this.spirit ? 3 : 4, 127, 84, 136);
        for (const [x, y] of [
            [139, 123],
            [254, 108],
            [248, 160],
            [117, 153],
        ])
            this.text(x, y, 19, '✦', 17, '#fff7b1');
        this.offset(20, 219);
        this.text(
            0,
            27,
            348,
            port ? '选择传送营地' : expired ? '本次服务已结束' : ex ? '常用功能' : '首领精灵',
            23,
            teal,
        );
        this.text(
            12,
            64,
            326,
            port
                ? '只传送自己，队友留在原地'
                : expired
                  ? '已提交的操作可在营地查结果'
                  : '临时安全区　·　剩余 ' +
                    Math.ceil(((b.world.spirit?.until ?? 0) - b.timer) / 1000) +
                    ' 秒',
            14,
            ink,
        );
        if (expired) {
            this.cut('camp', 0, 2, 110, 100, 128);
            this.text(12, 256, 326, '已停止新的交易', 18);
            this.text(12, 294, 326, '离开后可沿地图前往营地', 14, ink);
            this.btn(20, 352, 104, 45, '离开', this.leave, 'ghost');
            this.btn(134, 352, 194, 45, '导航回营', this.near);
            return;
        }
        if (port) {
            const camps = discoveredCamps(b.world).filter((c) => c.key !== nearbyCamp(b)?.key);
            if (!camps.some((c) => c.key === this.dest)) this.dest = camps[0]?.key ?? '';
            for (const [i, c] of camps.slice(this.index * 2, this.index * 2 + 2).entries()) {
                const y = 100 + i * 88;
                this.card(18, y, 312, 79, c.key === this.dest ? mint : white);
                this.cut('camp', 0, 2, 28, y + 4, 69);
                this.text(106, y + 12, 178, c.name, 17, teal, 'left');
                this.sub(106, y + 45, 201, '安全区　·　' + c.key);
                if (c.key === this.dest) this.text(282, y + 22, 36, '✓', 20, teal);
                this.hit(18, y, 312, 79, () => (this.dest = c.key));
            }
            if (!camps.length) this.text(15, 179, 317, '先探索另一座营地', 17);
            this.pageNav(278, camps.length, 2);
            this.text(13, 311, 324, '未拾取的装备仍会留在原地', 14, gold);
            this.btn(18, 353, 104, 47, '取消', this.spirit ? this.back : this.leave, 'ghost');
            this.btn(
                132,
                353,
                198,
                47,
                '确认传送',
                this.service({ verb: 'port', destination: this.dest }, this.leave),
                this.dest ? '' : 'off',
            );
            return;
        }
        const labels = ex
            ? ['配方册', '制作委托', '修理', '继承', '装备整理', '返回']
            : ['分解', '功能', '强化', '购买', '锻造', '传送'];
        const subs = ex
            ? ['查材料', '查看进度', '修理与重铸', '转移强化', '整理背包', '全部服务']
            : ['回收精粹', '修理与委托', '提升等级', '买入与出售', '制作装备', '返回营地'];
        const links: Tap[] = ex
            ? [
                  () => this.open('book'),
                  () => this.open('order'),
                  () => this.upkeepPage('features'),
                  () => this.ext('advanced'),
                  () => this.open('bag'),
                  this.back,
              ]
            : [
                  () => this.open('dismantle'),
                  () => this.open('features'),
                  () => this.open('boost'),
                  () => this.open('buy'),
                  () => this.open('book'),
                  () => this.open('port'),
              ];
        for (let i = 0; i < 6; i++) {
            const x = 14 + (i % 3) * 110,
                y = 100 + Math.floor(i / 3) * 123;
            this.card(x, y, 102, 114);
            if (i === 1 || (i === 5 && !ex))
                this.cut('camp', i === 1 ? 2 : 1, 2, x + 21, y + 4, 60);
            else if (ex && i === 4) this.obj('bag', x + 25, y + 9, 51);
            else this.friend((ex ? [7, 4, 3, 2, 0, 4] : [1, 4, 2, 0, 3, 4])[i], x + 21, y + 4, 60);
            this.text(x, y + 64, 100, labels[i], 16);
            this.text(x, y + 88, 100, subs[i], 12, ink, 'center', false);
            this.hit(x, y, 102, 114, links[i]);
        }
        this.btn(
            23,
            358,
            303,
            46,
            ex ? '返回精灵服务' : '继续冒险',
            ex ? this.back : this.leave,
            ex ? 'ghost' : '',
        );
    }
    private trade() {
        const b = this.b,
            s = b.inventory,
            rec = this.recycle,
            verb = rec ? 'dismantle' : 'sell',
            op = rec ? '分解' : '出售',
            unit = rec ? '精粹' : '金币',
            amount = rec ? this.m.essence : s.gold;
        this.header(
            +rec,
            rec ? '分解师 · 回收' : '商人 · 交易',
            rec ? '指定分解台　·　含备用武器' : '营地商店　·　金币结算',
        );
        const back = () => this.open(verb),
            n = bagSize(s);
        if (this.page === 'paid') {
            this.text(14, 106, 328, op + '成功', 23, teal);
            if (rec) this.friend(5, 118, 150, 121);
            else this.obj('coin', 126, 165, 103);
            this.text(12, 287, 332, unit + '  +' + this.profit, 22, rec ? violet : gold);
            this.card(18, 342, 320, 109, mint);
            this.text(18, 358, 320, '背包格数　' + (n + this.num) + ' / 40　→　' + n + ' / 40');
            this.text(
                18,
                403,
                320,
                unit + '　' + (amount - this.profit) + '  →  ' + amount,
                15,
                teal,
            );
            this.pair(rec ? '前往强化师' : '继续交易', rec ? () => this.open('boost') : back);
            return;
        }
        const picks = s.items.filter((p) => this.selected.includes(p.id));
        const total = picks.reduce((v, p) => v + valueOf(p, verb), 0);
        const submit = this.service({ verb, ids: [...this.selected], confirmedSingle: this.page === 'confirm' }, () => {
            this.profit = total;
            this.num = picks.length;
            this.open('paid');
        });
        if (this.page === 'confirm' && picks.length === 1) {
            const p = picks[0];
            this.text(12, 102, 332, '确认' + op + '这件装备？', 21, red);
            this.item(p, 128, 152, 100);
            this.text(12, 268, 332, this.displayName(p) + '　·　' + R.tiers[p.quality], 18);
            this.card(16, 318, 325, 94);
            if (rec) this.friend(5, 62, 326, 70);
            else this.obj('coin', 72, 336, 52);
            this.text(132, 337, 190, '返还 ' + total + ' ' + unit, 18, rec ? violet : gold, 'left');
            this.sub(132, 369, 192, '这件装备将消失');
            this.text(12, 433, 332, disabled(p)?'将永久失去原件、强化和附魔，无法换回':protectedGear(s,p.id)?'刚换下的旧装，'+op+'后无法换回':lighter(s,p,b.job)?'轻装可减负，'+op+'后无法找回':op + '后无法找回，请再次确认', 14, red);
            this.pair('确认' + op + '这一件', submit, '保留', back, 'sun');
            return;
        }
        if (rec) {
            this.tag(15, 95, 130, '已选 ' + picks.length + ' 件 · 重选', back);
            this.sub(163, 97, 180, '仅默认勾选闲置白绿装', 13);
        } else {
            this.tab(15, 90, 160, '出售', true, back);
            this.tab(183, 90, 158, '购买', false, () => this.open('buy'));
        }
        const list = s.items
            .filter((p) => !s.worn.includes(p.id) || p.id === 1)
            .sort(
                (a, b) =>
                    Number(this.initial.includes(b.id)) - Number(this.initial.includes(a.id)) ||
                    Number(b.id === 1) - Number(a.id === 1),
            );
        if (!list.length) this.text(18, 232, 320, '暂无闲置装备', 17, ink);
        this.pageNav(382, list.length, 3);
        for (const [i, p] of list.slice(this.index * 3, this.index * 3 + 3).entries()) {
            const y = 143 + i * 77,
                why = !rec&&disabled(p)?'停用件不可出售':protectedReason(b, p),
                on = this.selected.includes(p.id);
            this.card(
                15,
                y,
                326,
                69,
                why ? '#f3ecdd' : on ? '#ebfaeb' : white,
                on ? '#8dc8aa' : '#eddabc',
            );
            this.item(p, 22, y + 7, 53);
            this.text(
                83,
                y + 10,
                140,
                p.id === 1 ? '初始武器' : this.displayName(p),
                16,
                why ? ink : blue,
                'left',
            );
            this.sub(
                83,
                y + 36,
                150,
                why ||
                    R.tiers[p.quality] +
                        '　·　' +
                        (p.plus || p.fail || p.polished || p.enchant
                            ? '已培养'
                            : p.slot
                              ? '未穿戴'
                              : '备用武器'),
                13,
            );
            if (!why) {
                if (rec) this.friend(5, 220, y + 16, 36);
                else this.obj('coin', 226, y + 22, 22);
                this.text(249, y + 22, 45, '+' + valueOf(p, verb), 16, rec ? violet : gold);
            }
            this.badge(
                298,
                y + 18,
                30,
                30,
                why ? '锁' : on ? '✓' : '○',
                why ? 'gold' : on ? 'green' : '',
                15,
            );
            this.hit(15, y, 326, 69, () => {
                if (why) {
                    this.message = why;
                    return;
                }
                if (on) this.selected = this.selected.filter((x) => x !== p.id);
                else if (!eligible(b).some((t) => t.id === p.id)) {
                    this.selected = [p.id];
                    this.open('confirm');
                } else this.selected.push(p.id);
            });
        }
        this.text(17, 411, 170, op + ' ' + picks.length + ' 件可得', 17, blue, 'left');
        if (rec) this.friend(5, 213, 400, 45);
        else this.obj('coin', 222, 409, 28);
        this.text(259, 408, 77, total + ' ' + unit, 18, rec ? violet : gold, 'right');
        this.sub(
            18,
            444,
            317,
            '背包  ' +
                n +
                ' / 40   →   ' +
                (n - picks.length) +
                ' / 40　·　释放 ' +
                picks.length +
                ' 格',
            14,
            teal,
        );
        this.pair(
            '确认' + op + ' ' + picks.length + ' 件',
            picks.length ? submit : () => (this.message = '请先选择闲置装备'),
            '取消',
            this.back,
            picks.length ? (rec ? '' : 'sun') : 'off',
        );
    }
    private buy() {
        const r = this.plan,
            cost = this.qty * R.price,
            b = this.b,
            m = this.m;
        this.header(0, '商人 · 交易', '营地商店　·　金币结算');
        this.tab(15, 90, 160, '出售', false, () => this.open('sell'));
        this.tab(183, 90, 158, '购买', true, () => this.open('supply'));
        if (this.page === 'supply') {
            R.mats.forEach((name, i) =>
                this.btn(
                    19 + (i % 2) * 166,
                    163 + Math.floor(i / 2) * 85,
                    151,
                    63,
                    name + ' ×' + m.supply[i],
                    () => {
                        this.key = r.set * 120 + R.parts.findIndex((v) => v[1] === name) * 6 + r.q;
                        this.open('buy');
                    },
                    name === r.mat ? '' : 'ghost',
                ),
            );
            this.pair('查看合成图', () => this.open('scheme'));
            return;
        }
        this.card(15, 151, 326, 117);
        this.friend(r.slot === 0 ? 8 : 0, 21, 160, 97);
        this.text(122, 167, 130, r.mat, 20, gold, 'left');
        this.tag(243, 165, 82, '换辅料 ›', () => this.open('supply'));
        this.sub(122, 198, 203, this.planName(r) + ' · 制作辅料');
        this.obj('coin', 122, 228, 22);
        this.text(147, 228, 140, R.price + ' / 份', 17, gold, 'left');
        this.text(18, 289, 163, '购买数量', 16, blue, 'left');
        this.btn(187, 277, 43, 43, '−', () => (this.qty = Math.max(1, this.qty - 1)), 'ghost');
        this.text(231, 288, 64, this.qty, 18, teal);
        this.btn(296, 277, 43, 43, '+', () => (this.qty = Math.min(999, this.qty + 1)), 'ghost');
        this.card(15, 343, 326, 92);
        const stock = m.supply[r.index];
        this.sub(
            29,
            357,
            290,
            '持有 ' + stock + ' 份　→　' + (stock + this.qty) + ' 份　·　需要 ' + r.count + ' 份',
            15,
            teal,
        );
        this.sub(
            29,
            395,
            298,
            '金币  ' + b.inventory.gold + '　→　' + (b.inventory.gold - cost),
            15,
            b.inventory.gold < cost ? red : gold,
        );
        this.text(12, 446, 332, '辅料收入材料袋，不占装备格', 13, ink);
        this.pair(
            '购买 ' + this.qty + ' 份 · ' + cost + ' 金币',
            this.service({ verb: 'buy', key: this.key, amount: this.qty }, () => {
                this.open('scheme');
                this.message = '已买入 ' + r.mat + ' ×' + this.qty;
            }),
            '取消',
            this.back,
            'sun',
        );
    }

    private boost() {
        const b = this.b,
            s = b.inventory,
            p = this.itemNow;
        this.header(2, '强化师 · 淬炼', '精粹提升等级　·　晶石微调');
        if (this.page === 'choose' || !p) {
            this.pageNav(422, s.items.length, 5);
            s.items.slice(this.index * 5, this.index * 5 + 5).forEach((t, i) => {
                const y = 94 + i * 65;
                this.card(15, y, 326, 60);
                this.item(t, 20, y + 4, 52);
                this.text(79, y + 9, 244, this.displayName(t), 16, tone[t.quality], 'left');
                this.sub(
                    79,
                    y + 34,
                    244,
                    R.tiers[t.quality] +
                        '　·　Lv.' +
                        t.level +
                        (s.worn.includes(t.id) ? '　已穿戴' : ''),
                );
                this.hit(15, y, 326, 60, () => {
                    this.id = t.id;
                    this.open('boost');
                });
            });
            if (!s.items.length) this.text(15, 226, 326, '暂无装备');
            this.pair('打开背包', () => this.open('bag'));
            return;
        }
        this.tab(15, 90, 160, '装备强化', !this.polish, () => (this.polish = false));
        this.tab(183, 90, 158, '晶石打磨', this.polish, () => (this.polish = true));
        const q = strengthen(p, this.risk),
            stat = GEAR.main[p.slot],
            diff = pieceStats({ ...p, plus: q.target })[stat],
            top = p.plus >= 15;
        this.card(15, 147, 326, 91);
        this.item(p, 23, 154, 73);
        this.text(105, 161, 166, this.displayName(p), 17, tone[p.quality], 'left');
        this.tag(268, 159, 64, '换装备', () => this.open('choose'));
        this.sub(
            105,
            197,
            224,
            this.polish
                ? '打磨后　' + GEAR.labels[stat] + ' +' + (stat === 'hp' ? 3 : 1)
                : p.recover
                  ? '冒险失败　+' + q.target + ' → +' + p.plus
                  : top
                    ? '已满级'
                    : '目标 +' +
                      q.target +
                      '　·　' +
                      GEAR.labels[stat] +
                      ' ' +
                      pieceStats(p)[stat] +
                      ' → ' +
                      diff,
            14,
            p.recover ? red : ink,
        );
        const act = this.service(
            { verb: 'strengthen', ids: [p.id], path: q.adventure ? 'risk' : undefined },
            () => {
                const after = this.itemNow;
                if(after?.id===p.id && after.plus===q.target)this.journey.success(p.id,q.target);
                this.risk = false;
                this.message = p.recover
                    ? '已恢复至 +' + q.target
                    : after?.plus === q.target
                      ? '强化成功！  +' + q.target
                      : after?.recover
                        ? '冒险失败，装备已保留'
                        : '未成功，下次仍为 ' + q.odds / 100 + '%';
            },
        );
        if (this.polish) {
            this.obj('stone', 135, 255, 80);
            this.text(12, 341, 332, '晶石  ' + s.stones + ' / 3', 18, teal);
            this.text(12, 386, 332, p.polished ? '此装备已打磨' : '每件限打磨 1 次', 16);
            this.text(12, 430, 332, '只增加主属性，强化等级保持 +' + p.plus, 14, ink);
            this.pair(
                '消耗 3 晶石打磨',
                this.service({ verb: 'polish', ids: [p.id] }, () => (this.message = '打磨成功')),
                '返回',
                this.back,
                p.polished || s.stones < 3 ? 'off' : '',
            );
            return;
        }
        if (p.recover) {
            this.text(12, 253, 332, '已降 1 级　·　可恢复', 19, red);
            this.card(15, 295, 326, 105);
            this.text(29, 310, 300, '恢复至 +' + q.target + '　成功率 100%', 17, teal, 'left');
            this.sub(29, 344, 298, '仅需 ' + q.gold + ' 金币，免精粹');
            this.sub(29, 369, 298, '只恢复原等级，冲 +' + (q.target + 1) + ' 仍为 ' + GEAR.enhanceOdds[q.target] / 100 + '%');
            this.text(12, 429, 332, '恢复后可继续尝试 +' + (q.target + 1), 14, ink);
            this.pair('恢复 +' + q.target + ' · ' + q.gold + ' 金币', act, '稍后');
            return;
        }
        this.text(17, 255, 152, top ? '已满级' : '成功率  ' + q.odds / 100 + '%', 18, teal, 'left');
        this.text(176, 258, 160, top ? '' : '每次独立判定', 14, blue, 'right');
        if (!top) this.meter(19, 288, 318, q.odds / 10000);
        if (q.split && !top) {
            this.tab(15, 311, 159, '稳妥 · 6 精粹', !q.adventure, () => (this.risk = false));
            this.tab(181, 311, 159, '冒险 · 3 精粹', q.adventure, () => (this.risk = true));
        } else
            this.tag(
                21,
                319,
                314,
                top ? '切换装备继续强化' : '常规强化　·　' + q.essence + ' 精粹',
                () => this.open('choose'),
            );
        const danger = q.adventure && q.odds < 10000;
        this.card(16, 366, 324, 63, danger ? '#fce6d5' : mint);
        this.text(
            26,
            373,
            302,
            top
                ? '已达到强化上限'
                : q.odds === 10000
                  ? '本次必成'
                  : danger
                    ? '失败降至 +' + (p.plus - 1) + '，装备保留'
                    : '失败保留 +' + p.plus,
            16,
            danger ? red : teal,
        );
        this.text(
            21,
            400,
            312,
            danger
                ? '可花 ' + p.plus * 50 + ' 金币恢复原等级'
                : '失败不增加下次成功率',
            13,
            danger ? red : ink,
        );
        this.obj('coin', 66, 443, 22);
        this.text(91, 442, 77, top ? '—' : q.gold, 17, gold, 'left');
        this.friend(5, 174, 432, 43);
        this.text(
            217,
            443,
            118,
            (top ? 0 : q.essence) + ' / ' + this.m.essence + ' 精粹',
            16,
            violet,
            'left',
        );
        this.hit(167, 430, 169, 49, () => this.open('dismantle'));
        this.pair(
            top
                ? '换装备'
                : q.adventure
                  ? '确认冒险强化'
                  : q.split
                    ? '稳妥强化'
                    : '确认强化',
            top ? () => this.open('choose') : act,
            danger ? '改稳妥' : '返回',
            danger ? () => (this.risk = false) : this.back,
            danger ? 'sun' : '',
        );
    }
    private selectRecipe(i: number) {
        this.tabIndex = i;
        this.open('picker');
    }
    private catalog() {
        const r = this.plan,
            b = this.b,
            m = this.m,
            slot = GEAR.slots[r.slot],
            label = this.planName(r),
            pass = Object.values(b.world.completed ?? {}).some(Boolean);
        const done = orderReady(m, r),
            has = m.order?.key === r.key;
        this.header(3, '锻造师 · 配方册', this.page==='book'?'':'3 个套系　·　360 张配方');
        if(this.page==='book')this.tag(115,46,170,'武器修理与重铸  ›',()=>this.upkeepPage('book'),gold,'#ffe2a3');
        this.tag(16, 93, 98, R.sets[r.set] + '套装 ▾', () => this.selectRecipe(0));
        this.tag(125, 93, 99, slot + ' ▾', () => this.selectRecipe(1));
        this.tag(
            234,
            93,
            103,
            R.tiers[r.q] + ' ▾',
            () => this.selectRecipe(2),
            tone[r.q],
            '#f4e8db',
        );
        if (this.page === 'picker') {
            const list =
                this.tabIndex === 0
                    ? R.sets
                    : this.tabIndex === 1
                      ? R.parts.map((v) => v[0].replace('·', ''))
                      : R.tiers;
            list.forEach((v, i) => {
                const compact = list.length > 6;
                this.btn(
                    16 + (i % (compact ? 4 : 2)) * (compact ? 83 : 166),
                    145 + Math.floor(i / (compact ? 4 : 2)) * (compact ? 60 : 86),
                    compact ? 75 : 157,
                    compact ? 46 : 66,
                    v === '剑' && b.isMage ? '星杖' : v,
                    () => {
                        this.key =
                            this.tabIndex === 0
                                ? i * 120 + (r.key % 120)
                                : this.tabIndex === 1
                                  ? r.set * 120 + i * 6 + r.q
                                  : r.key - r.q + i;
                        this.blank = false;
                        this.page = 'book';
                    },
                    i === [r.set, r.part, r.q][this.tabIndex] ? '' : 'ghost',
                    14,
                );
            });
            this.pair('返回配方册', () => this.open('book'));
            return;
        }
        if (this.page === 'order') {
            this.item({ ...r, quality: r.q }, 137, 143, 84);
            this.text(12, 240, 332, R.tiers[r.q] + ' · ' + label, 20, tone[r.q]);
            this.card(16, 282, 324, 167);
            const targets = WAVES.leaders
                .map((k) => WAVES.monsters[k].name)
                .filter((_, i) => (m.order?.mask ?? 0) & (1 << i));
            this.text(
                30,
                298,
                296,
                !r.high
                    ? '本件无需委托'
                    : done
                      ? '委托已完成'
                      : has
                        ? '制作委托进行中'
                        : '接取单件制作委托',
                17,
                teal,
                'left',
            );
            this.sub(
                30,
                338,
                300,
                r.high
                    ? '前置　营地巡查' + (pass ? '已完成　✓' : '尚未完成')
                    : '普通至稀有只需备齐材料与金币',
            );
            this.sub(30, 372, 300, r.high ? '接取后击败' + r.goal : '可随时追踪材料来源', 15, gold);
            this.sub(
                30,
                410,
                300,
                has ? '已击败　' + (targets.join('、') || '暂无') : '高阶装备每件核销一张委托',
                13,
            );
            if (r.high && !pass)
                this.pair('去做营地巡查', nearbyCamp(b) ? () => this.ext('camp') : this.near);
            else if (!done && !has && m.order) this.pair('查看已接委托', () => this.open('book'));
            else if (!done && !has)
                this.pair(
                    station(b) ? '接取并追踪' : '前往营地接取',
                    station(b)
                        ? this.service({ verb: 'order', key: r.key }, () => this.open('sources'))
                        : this.near,
                );
            else
                this.pair(done ? '查看合成图' : '追踪首领', () =>
                    this.open(done ? 'scheme' : 'sources'),
                );
            return;
        }
        for (let i = 0; i < 8; i++) {
            const x = 17 + (i % 4) * 82,
                y = 133 + Math.floor(i / 4) * 82;
            if (i === r.slot) this.box(x - 3, y - 3, 78, 78, 16, '#039a80');
            this.item({ slot: i, set: r.set, quality: r.q }, x, y, 72);
            if (i === r.slot) this.badge(x + 48, y - 4, 28, 28, '✓', 'green');
            this.hit(x, y, 72, 72, () => {
                if (i === r.slot && i > 0 && i < 5) return this.selectRecipe(1);
                this.key = r.set * 120 + (i === 0 ? 0 : i < 5 ? (i - 1) * 4 + 1 : i + 12) * 6 + r.q;
                this.blank = false;
            });
        }
        this.text(16, 304, 202, R.tiers[r.q] + ' · ' + label, 18, tone[r.q], 'left');
        this.tag(222, 303, 116, '材料袋 · 来源', () => this.open('sources'));
        this.card(15, 345, 326, 116, done ? mint : '#fff0cd');
        this.text(
            26,
            357,
            297,
            r.high
                ? '制作委托　·　' + (done ? '已完成' : has ? '进行中' : '待接取')
                : '常规配方　·　免委托',
            16,
            done ? teal : gold,
            'left',
        );
        this.sub(
            26,
            389,
            295,
            r.high
                ? '营地巡查' + (pass ? '已完成　✓' : '未完成，点击查看')
                : '备齐材料后可直接制作',
        );
        this.sub(
            26,
            420,
            298,
            r.high
                ? '击败' + r.goal + (done ? '　✓' : '　›')
                : '同系纹章 ×' + r.marks + '　' + r.mat + ' ×' + r.count,
            14,
            done ? teal : red,
        );
        this.hit(15, 345, 326, 116, () => this.open('order'));
        this.pair(
            '查看合成图  ›',
            () => this.open('scheme'),
            done ? '返回' : '制作委托',
            done ? this.back : () => this.open('order'),
        );
    }

    private sourceTarget(r: Plan) {
        const b = this.b,
            a = regionAt(b.world, b.player);
        let closest = Infinity,
            end = centerOf(0, 0);
        for (let i = a.cx - 12; i <= a.cx + 12; i++)
            for (let j = a.cy - 12; j <= a.cy + 12; j++) {
                const q = centerOf(i, j),
                    k = regionAt(b.world, q).index,
                    d = this.dist(q);
                if (Math.floor(k / 2) === r.set && d < closest) {
                    closest = d;
                    end = q;
                }
            }
        if (closest === Infinity)
            for (let i = -10; i <= 10; i++)
                for (let j = -10; j <= 10; j++) {
                    const q = centerOf(i, j),
                        k = regionAt(b.world, q).index,
                        d = this.dist(q);
                    if (Math.floor(k / 2) === r.set && d < closest) {
                        closest = d;
                        end = q;
                    }
                }
        this.nav(end);
    }
    private scheme() {
        const r = this.plan,
            b = this.b,
            m = this.m,
            n = m.shards[r.set],
            stock = m.supply[r.index],
            lack = Math.max(0, r.count - stock),
            short = Math.max(0, r.frags - n);
        const task = orderReady(m, r),
            alt = r.high && this.blank,
            ready = task && !lack && (alt ? m.blanks[r.q - 3] > 0 : !short);
        this.header(3, '碎片合成图', '成品 1 件　·　用料可追踪');
        this.text(17, 92, 210, R.tiers[r.q] + ' · ' + this.planName(r), 18, tone[r.q], 'left');
        this.tag(
            232,
            92,
            107,
            r.high
                ? task
                    ? '委托已完成'
                    : m.order?.key === r.key
                      ? '委托进行中'
                      : '未接取委托'
                : '无需委托',
            () => this.open('order'),
        );
        const buy = () => (station(b) ? this.open('buy') : this.near());
        if (this.page === 'sources') {
            this.card(16, 138, 324, 116);
            this.friend(6, 22, 159, 70);
            this.text(
                96,
                150,
                235,
                R.sets[r.set] + '碎片　' + n + ' / ' + r.frags,
                16,
                teal,
                'left',
            );
            this.sub(96, 182, 240, R.sources[r.set]);
            this.sub(96, 214, 238, '每次 3 枚　·　还需 ' + Math.ceil(short / 3) + ' 次', 13, gold);
            this.card(16, 265, 324, 101);
            this.friend(0, 21, 273, 80);
            this.text(103, 283, 221, r.mat + '　' + stock + ' / ' + r.count, 16, blue, 'left');
            this.sub(103, 318, 234, '补买 ' + lack + ' 份　·　共 ' + lack * 20 + ' 金币', 14, gold);
            this.text(15, 378, 324, '无尽深渊自选碎片　·　当前 ' + R.sets[m.abyss], 14, ink);
            R.sets.forEach((t, i) =>
                this.tab(
                    15 + i * 111,
                    413,
                    103,
                    t,
                    m.abyss === i,
                    this.service(
                        { verb: 'abyss', key: i },
                        () => (this.message = '已选 ' + t + '碎片'),
                    ),
                ),
            );
            this.btn(16, 485, 155, 48, '找商人', buy, 'ghost');
            this.btn(181, 485, 159, 48, '追踪首领区域', () => this.sourceTarget(r));
            return;
        }
        this.card(15, 134, 326, 150, '#f8f9e7');
        if (alt) this.item({ ...r, quality: r.q }, 31, 150, 62);
        else this.friend(6, 26, 140, 78);
        this.text(19, 220, 90, alt ? '同阶胚' : '碎片', 14, gold);
        this.text(
            15,
            244,
            99,
            alt ? m.blanks[r.q - 3] + ' / 1' : n + ' / ' + r.frags,
            15,
            alt ? (m.blanks[r.q - 3] ? teal : red) : short ? red : teal,
        );
        this.text(112, 157, 123, alt ? '替代全部' : '5 枚合成 1 枚', 13, ink);
        this.text(124, 168, 94, '⟶', 35, teal);
        this.tag(
            118,
            219,
            110,
            alt ? '不扣碎片' : short ? '还缺 ' + short + ' 枚' : '材料已齐',
            () => this.open('sources'),
            !alt && short ? red : teal,
            !alt && short ? '#fce5cf' : mint,
        );
        this.friend(7, 243, 139, 77);
        this.text(219, 220, 121, (alt ? '' : '可合') + R.sets[r.set] + '纹章', 14, gold);
        this.text(
            227,
            244,
            107,
            alt ? '免 ' + r.marks + ' 枚' : Math.floor(n / 5) + ' / ' + r.marks,
            15,
            alt || !short ? teal : red,
        );
        this.text(
            12,
            294,
            332,
            !r.high
                ? '每 5 枚合成 1 枚，余数保留'
                : alt
                  ? '已用同阶胚替代纹章　·　改用碎片 ›'
                  : '可用 1 个' +
                    R.tiers[r.q] +
                    '胚替代全部纹章　·　持有 ' +
                    m.blanks[r.q - 3] +
                    ' ›',
            13,
            teal,
        );
        if (r.high) this.hit(15, 283, 326, 41, () => (this.blank = !this.blank));
        this.card(15, 326, 326, 60);
        this.friend(r.slot ? 0 : 8, 20, 329, 52);
        this.text(76, 334, 153, r.mat + '　' + stock + ' / ' + r.count, 16, blue, 'left');
        this.sub(
            76,
            358,
            181,
            lack ? '补买 ' + lack + ' 份需 ' + lack * 20 + ' 金币' : '已备齐',
            13,
            lack ? gold : teal,
        );
        this.tag(255, 344, 73, lack ? '找商人 ›' : '已备齐', buy);
        this.obj('coin', 19, 400, 23);
        this.text(47, 401, 145, '锻造费  ' + r.fee, 16, gold, 'left');
        this.text(185, 404, 151, '全买共 ' + r.total + ' 金币', 13, ink, 'right');
        this.text(
            12,
            445,
            332,
            ready
                ? '配方已满足，制作必成'
                : !task
                  ? '委托未完成，暂不能制作'
                  : '材料未齐，暂不能制作',
            14,
            ready ? teal : red,
        );
        this.pair(
            ready
                ? station(b)
                    ? '确认用料  ›'
                    : '导航回营'
                : !task
                  ? '查看制作委托'
                  : '查看缺口与来源',
            ready
                ? station(b)
                    ? () => this.open('forge')
                    : this.near
                : () => this.open(task ? 'sources' : 'order'),
            '配方册',
            () => (this.page = 'book'),
            ready ? 'sun' : '',
        );
    }
    private forge() {
        const b = this.b,
            r = this.plan,
            done = this.page === 'made',
            s = b.inventory,
            full = bagSize(s) >= 40;
        const p: Piece = {
            id: s.next,
            slot: r.slot,
            armor: r.armor,
            set: r.set,
            quality: r.q,
            level: b.level,
            plus: 0,
            fail: 0,
            affix: 'attack',
            amount: 0,
            enchant: null,
        };
        const stat = GEAR.main[r.slot],
            line = 'Lv.' + b.level + '　·　基础' + GEAR.labels[stat] + ' +' + pieceStats(p)[stat],
            name = R.tiers[r.q] + ' · ' + this.planName(r);
        this.header(
            3,
            done ? '锻造成功' : full ? '需要空位' : '确认制作',
            done ? '已获得新装备' : '锻造师　·　单件制作',
        );
        if (done) {
            const g = this.g;
            this.box(16, 99, 324, 245, 24, tone[r.q], '#19284b', '#e6c37d', 2);
            const glow = g.createRadialGradient(178, 182, 1, 178, 182, 152);
            glow.addColorStop(0, '#fff8dba3');
            glow.addColorStop(1, '#f0b6ff00');
            g.fillStyle = glow;
            g.fillRect(20, 106, 316, 225);
            g.save();
            g.shadowColor = '#ffdc6c';
            g.shadowBlur = 9;
            for (const [x, y] of [
                [42, 148],
                [70, 207],
                [259, 146],
                [210, 237],
                [282, 196],
                [34, 192],
            ])
                this.text(x, y, 20, '✦', 17, '#fff397');
            g.restore();
            this.item(p, 90, 95, 176, true);
            this.text(16, 269, 324, name, 22, '#fff8cf');
            this.text(16, 306, 324, line, 15, cream);
            this.card(16, 361, 324, 97);
            this.obj('bag', 28, 378, 54);
            this.text(93, 374, 223, '已放入装备包　' + bagSize(s) + ' / 40', 16, teal, 'left');
            this.sub(
                93,
                405,
                243,
                r.high ? '本件委托已核销　·　获得 1 件' : '常规配方　·　获得 1 件',
                13,
            );
            this.sub(93, 428, 229, '当前穿戴的装备保留', 13);
            this.btn(16, 485, 155, 48, '查看属性', () => this.open('bag'), 'ghost');
            this.btn(181, 485, 159, 48, '立即穿戴', this.wear(this.id), 'sun');
            return;
        }
        if (full || this.page === 'failure') {
            this.obj('bag', 119, 124, 121);
            this.text(12, 264, 332, full ? '装备包已满　40 / 40' : '本次制作未保存', 20, red);
            this.card(16, 315, 324, 109);
            this.text(18, 331, 317, '材料和委托已保留', 17, teal);
            this.text(
                18,
                373,
                317,
                full ? '先空出一格，再回来制作' : '请检查存档状态后重试',
                14,
                ink,
            );
            this.pair('整理背包', () => this.open('bag'));
            return;
        }
        this.item(p, 128, 100, 98);
        this.text(12, 213, 332, name + ' ×1', 19, tone[r.q]);
        this.text(12, 246, 332, line + '　·　另有随机词条', 14, ink);
        this.card(16, 284, 324, 145);
        this.sub(
            29,
            300,
            299,
            this.blank ? '同阶胚 ×1　·　不扣碎片' : r.frags + ' 枚碎片合成 ' + r.marks + ' 枚纹章',
            15,
            blue,
        );
        this.sub(29, 333, 299, r.mat + ' ×' + r.count + '　·　锻造费 ' + r.fee + ' 金币', 15, blue);
        this.sub(
            29,
            366,
            298,
            (r.high ? '单件委托已完成' : '无需委托') + '　·　背包余 ' + (40 - bagSize(s)) + ' 格',
            14,
            teal,
        );
        this.sub(29, 396, 299, '金币  ' + s.gold + '  →  ' + (s.gold - r.fee), 14, gold);
        this.text(12, 442, 332, '只消耗所选配方材料，制作必成', 14, teal);
        this.pair(
            '确认制作 1 件',
            this.service(
                { verb: 'forge', key: r.key, path: this.blank ? 'blank' : undefined },
                () => {
                    this.id = this.b.inventory.items.at(-1)!.id;
                    this.open('made');
                },
            ),
            '取消',
            () => this.open('scheme'),
            'sun',
        );
    }

    private wear(id: number) {
        const b = this.b,
            preview = gearPreview(b.inventory, id),
            context = wearContext(b.job, b.level, b.extras[3]);
        return () =>
            this.run({ type: 'gear', verb: 'toggle', id, preview, context }, () => {
                this.open('bag');
                this.message = this.b.inventory.worn.includes(id) ? '已穿戴，原装备留包' : '已卸下';
            });
    }
    access(action: 'enhance' | 'salvage' | 'batch' | 'compare', id: number) {
        if(action==='compare'){this.journey.compare(id);return}
        const b = this.b;
        this.id = id;
        if (!station(b)) {
            this.open('bag');
            this.message = '野外需前往营地或精灵，请点下方导航';
            return;
        }
        this.via = place(b);
        if (action === 'enhance') {
            this.open('boost');
            return;
        }
        this.open('dismantle');
        if (action === 'salvage' && this.itemNow) {
            const reason = protectedReason(b, this.itemNow);
            if (reason) {
                this.open('bag');
                this.message = reason;
                return;
            }
            this.selected = [id];
            this.open('confirm');
        }
    }
    private priorPage:Screen='bag';
    private was=0;
    private upkeepPage(back:Screen,id=0){
        const b=this.b,s=b.inventory;
        this.priorPage=back;
        this.via=station(b)?place(b):'';
        this.id=id||s.items.filter(t=>!t.slot).sort((a,c)=>(c.used??0)-(a.used??0))[0]?.id||0;
        this.open('care');
    }
    private care(){
        const b=this.b,s=b.inventory,p=this.itemNow;
        const list=s.items.filter(q=>!q.slot);
        const back=()=>this.open(this.priorPage);
        const done=this.page==='mended',quote=this.page==='quote';
        const broken=!!p&&disabled(p);
        const verb=broken?'重铸':'修理';
        this.header(this.spirit?4:3,done?'原件已修复':quote?'确认'+verb:'武器保养',
            (this.spirit?'首领精灵':station(b)?'营地锻造师':'野外查看')+'　·　'+(list.findIndex(t=>t.id===p?.id)+1)+' / '+list.length);
        if(!p||p.slot){
            this.text(22,235,312,'暂无可保养武器',17);
            this.pair('打开背包',()=>this.open('bag'),'返回',back);return;
        }
        const q=maintenance(p),full=pieceStats({...p,used:0}).attack,now=pieceStats(p).attack;
        const state=p.id===1?'初始 · 永不磨损':broken?'停用 · 待重铸':!q.dur?'耗尽 · 本件减攻':q.dur<=20?'耐久偏低':'可正常使用';
        this.item(p,22,98,80);
        this.text(113,99,217,R.tiers[p.quality]+' · '+this.displayName(p),18,tone[p.quality],'left');
        this.tag(111,131,128,state,undefined,q.dur>20?teal:red,q.dur>20?mint:'#ffe1c6');
        this.text(245,134,80,s.worn[0]===p.id?'穿戴中':'在背包',13,ink);
        this.card(16,191,324,106);
        this.text(30,204,148,'耐久　'+q.dur+' / 100',17,q.dur>20?teal:red,'left');
        this.text(187,205,134,'额外磨损  '+q.extra,15,q.extra?red:ink,'right');
        this.meter(31,236,291,q.dur/100,10);
        this.text(30,260,171,'本件攻击  '+(done?this.was+' → '+now:quote?now+' → '+full:now+' / '+full),16,blue,'left');
        this.text(200,261,122,'角色攻击  '+b.power,14,blue,'right');
        const costs='金币 '+q.fee+(q.cores?'　·　握芯 × '+q.cores:'');
        if(quote){
            const short=Math.max(0,q.fee-s.gold),need=Math.max(0,q.cores-this.m.supply[0]);
            this.card(16,309,324,112,short||need?'#ffe8d2':mint);
            this.text(29,324,298,verb+'费用　'+costs,17,gold,'left');
            this.sub(29,358,296,'持有金币 '+s.gold+(q.cores?'　·　握芯 '+this.m.supply[0]:'')+'　·　修复至 100',14);
            this.text(29,388,298,short||need?[short?'还差 '+short+' 金币':'',need?'还差 '+need+' 握芯':''].filter(Boolean).join('　'):'原件、强化和附魔全部保留',15,short||need?red:teal,'left');
            this.sub(24,438,307,broken?'重铸后留在包里，比较攻击再决定换回':'只修理当前原件，不改变穿戴和锁定',14);
            const submit=this.service({verb:broken?'recast':'repair',ids:[p.id]},()=>{this.was=now;this.open('mended')});
            this.pair(short?'金币不足':need?'去购买握芯':'确认'+verb,short?()=>this.message='可向商人出售闲置装备':need?()=>{
                this.key=3;this.open('buy');this.qty=need;
            }:submit,'取消',()=>this.open('care'),short?'off':'sun');return;
        }
        if(done){
            const worn=s.worn[0]===p.id;
            this.card(16,314,324,111,mint);
            this.text(25,329,303,'✓  耐久已满　·　额外磨损清零',17,teal);
            this.text(25,359,303,'保留强化 +'+p.plus+'　·　'+(p.enchant?'附魔已保留':'未附魔'),15,blue);
            this.text(25,389,303,worn?'仍在穿戴中':'换回对比　'+comparePiece(s,p,b.job),15,blue);
            this.pair(worn?'完成':'换回原件',worn?this.leave:this.wear(p.id),'查看背包',()=>this.open('bag'));return;
        }
        this.card(16,311,324,108,broken?'#ffead6':mint);
        this.text(28,325,295,p.id===1?'初始武器受保护，不可拆卖':broken?'原件受保护 · 仅可单件确认分解':q.fee?verb+'　'+costs:'耐久已满，无需修理',16,broken?red:teal,'left');
        this.sub(28,356,298,broken?'重铸需 '+costs+'，强化和附魔保留':'每战斗 30 秒扣 1 点，归零后本件减攻 20%',14);
        this.sub(28,386,298,broken?'已停用，不参与穿戴、批量分解或出售':'额外磨损第 51 点停用，自动换初始武器',14);
        if(list.length>1){
            const i=list.indexOf(p);
            this.tag(19,438,105,'‹ 上一件',()=>this.id=list[(i+list.length-1)%list.length].id);
            this.tag(232,438,105,'下一件 ›',()=>this.id=list[(i+1)%list.length].id);
        }
        this.pair(!q.fee?'查看背包':station(b)?'查看'+verb+'报价':'导航到锻造师',!q.fee?()=>this.open('bag'):station(b)?()=>this.open('quote'):this.near,'返回',back)
    }
    private bag() {
        const b = this.b,
            s = b.inventory,
            list = s.items.filter((p) => !s.worn.includes(p.id));
        if (this.sorted)
            list.sort(
                (a, b) =>
                    b.quality - a.quality || b.plus - a.plus || a.slot - b.slot || a.id - b.id,
            );
        const p =
                this.itemNow ??
                list.find((i) => i.id !== 1 && !i.locked && !i.slot) ??
                list[0] ??
                s.items[0],
            total = Math.max(1, Math.ceil(list.length / 15));
        if (p) this.id = p.id;
        this.index = Math.min(this.index, total - 1);
        this.backdrop('wardrobe_garden', 0.15);
        this.btn(15, 19, 41, 43, '‹', this.leave, 'ghost', 23);
        this.text(65, 25, 107, '角色装备', 21, white, 'left');
        this.badge(186, 22, 121, 36, '↑  升级 × ' + b.points, 'gold', 14, this.leave);
        this.btn(328, 19, 45, 43, '▧', () => this.ext('map'), 'ghost', 24);
        this.badge(127, 67, 134, 26, b.job + '   Lv.' + b.level, 'green', 14);
        if(b.isMage)drawDressed(this.g,b,this.images,193,180,164);
        else this.cut('hero_states',0,3,111,98,164);
        this.hit(88, 94, 212, 178, () => this.ext('advanced'));
        for (let i = 0; i < 8; i++) {
            const x = i < 4 ? 19 : 318,
                y = 67 + (i % 4) * 55,
                t = s.items.find((p) => p.id === s.worn[i]);
            if (t) {
                this.item(t, x, y, 50);
                this.hit(x, y, 50, 50, () => (this.id = t.id));
            } else {
                this.box(x, y, 50, 50, 10, '#17463dc9', '#123b34b0', '#ffffff88');
                this.text(x, y + 16, 50, GEAR.slots[i], 12, white);
            }
        }
        this.box(16, 284, 358, 34, 17, '#fffdee', '#fff3c7');
        this.text(
            21,
            291,
            348,
            '攻击 ' + b.power + '　防御 ' + b.stats.defense + '　生命 ' + b.maxHealth +
                '　负重 ' + load(s) + '/' + limit(b.job),
            14,
        );
        this.panel(9, 324, 372, 364);
        this.text(26, 337, 156, '背包　' + list.length + ' / 40', 16, blue, 'left');
        this.tag(174, 337, 58, '配方', () => this.open('book'));
        this.tag(240, 337, 62, '自动', () => this.ext('auto'));
        this.tag(310, 337, 55, this.sorted ? '原序' : '整理', () => {
            this.sorted = !this.sorted;
            this.index = 0;
            this.id =
                list.sort((a, b) =>
                    this.sorted
                        ? b.quality - a.quality || b.plus - a.plus || a.slot - b.slot || a.id - b.id
                        : a.id - b.id,
                )[0]?.id ?? 0;
        });
        for (let i = 0; i < 15; i++) {
            const x = 25 + (i % 5) * 70,
                y = 376 + Math.floor(i / 5) * 61,
                t = list[this.index * 15 + i];
            this.box(x, y, 56, 53, 12, '#e8d4b0', '#fffaec', '#fffef9', 2);
            if (!t) continue;
            if (t.id === p?.id) this.box(x - 4, y - 4, 64, 61, 15, '#ffac2c');
            this.item(t, x, y, 54);
            if (protectedGear(s, t.id)) this.badge(x, y, 23, 19, '旧', 'gold', 12);
            if (t.locked || t.plus)
                this.badge(x + 22, y + 32, 34, 19, t.locked ? '锁' : '+' + t.plus, '', 12);
            this.hit(x - 4, y - 3, 64, 60, () => (this.id = t.id));
        }
        if (total > 1)
            this.tag(
                271,
                562,
                94,
                '翻页  ' + (this.index + 1) + '/' + total,
                () => (this.index = (this.index + 1) % total),
            );
        if (!p) {
            this.text(30, 573, 330, '3 级后靠近装备拾取', 16);
            this.btn(35, 627, 320, 43, '查看制作配方', () => this.open('book'));
            return;
        }
        this.text(
            26,
            565,
            240,
            this.displayName(p) + '  ·  ' + comparePiece(s, p, b.job)+'  ›',
            15,
            teal,
            'left',
        );
        this.hit(24,551,237,39,()=>this.journey.compare(p.id));
        const why = protectedReason(b, p),
            site = station(b);
        if(!p.slot){
            const q=maintenance(p);
            this.tag(24,594,340,p.id===1?'初始武器免磨损　·　查看保养 ›':(q.broken?'停用待修':'耐久 '+q.dur+'/100　·　磨损 '+q.extra)+'　｜　保养详情 ›',()=>this.upkeepPage('bag',p.id),q.dur>20?teal:red,q.dur>20?mint:'#ffe4c2');
        }else this.sub(
            26,
            592,
            342,
            why ||
                (!site
                    ? '野外可穿戴，分解请前往营地或首领精灵'
                    : '可直接穿戴或分解，升级点不会消耗'),
            14,
            gold,
        );
        this.btn(23, 631, 73, 43, '更多', () => this.ext('advanced'), 'ghost');
        this.btn(
            106,
            631,
            111,
            43,
            site ? '分解' : '导航回营',
            site ? () => this.access('salvage', p.id) : this.near,
            why && site ? 'off' : 'ghost',
        );
        this.btn(230, 631, 133, 43, disabled(p)?'去重铸':s.worn.includes(p.id)?'卸下':'穿戴预览',disabled(p)?()=>this.upkeepPage('bag',p.id):s.worn.includes(p.id)?this.wear(p.id):()=>this.journey.compare(p.id));
    }
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        images: Images,
        peers?: readonly Peer[],
        strip = false,
        full = false,
    ) {
        this.begin(g, images, b);
        this.online = peers !== undefined;
        this.peers = peers ?? [];
        if (!b.hp && this.page) this.reset();
        if (this.spirit && this.active && !spiritHere(b) && this.page !== 'expired' && !this.busy)
            this.open('expired');
        switch (this.page) {
            case '':
                this.field(strip, full);
                break;
            case 'expedition':this.journey.draw();break;
            case 'journal':this.journalView(this.online,this.leave,i=>this.guideRoute(i),s=>this.message=s);break;
            case 'gate':
            case 'town':
                this.lobby();
                break;
            case 'care':case 'quote':case 'mended':this.care();break;
            case 'bag':
                this.bag();
                break;
            case 'fairy':
            case 'features':
            case 'port':
            case 'expired':
                this.fairy();
                break;
            case 'sell':
            case 'dismantle':
            case 'confirm':
            case 'paid':
                this.trade();
                break;
            case 'buy':
            case 'supply':
                this.buy();
                break;
            case 'boost':
            case 'choose':
                this.boost();
                break;
            case 'book':
            case 'picker':
            case 'order':
                this.catalog();
                break;
            case 'sources':
            case 'scheme':
                this.scheme();
                break;
            case 'forge':
            case 'made':
            case 'failure':
                this.forge();
                break;
        }
        this.offset(0, 0);
        if(this.page==='boost')this.journey.spark();
        if (this.busy || this.message)
            this.badge(
                40,
                62,
                310,
                36,
                this.busy ? '正在核对交易…' : this.message,
                'gold',
                14,
                () => (this.message = ''),
            );
        if(!this.online)this.bonus?.decorate(this,strip,this.risk);
        this.end();
        if(!this.online)this.bonus?.draw(g,b,images,this);
    }
    touch(x: number, y: number) {
        if(this.bonus?.touch(x,y))return true;
        if (this.busy) return true;
        this.journey.move(x,y);
        const modal = this.active || !this.b?.hp;
        this.message = '';
        return this.press(x, y) || modal;
    }
}
