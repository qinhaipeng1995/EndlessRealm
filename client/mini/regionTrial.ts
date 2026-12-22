import { Battle } from '../../shared/battle.ts';
import {
    enemySpec,
    regionTrait,
    stepWaves,
    type Enemy,
} from '../../shared/waves.ts';
import { MINI } from '../../configs/mini.ts';
import { regionalAdvice } from './combatCues.ts';
import { regionForm, regionHint, regionPose } from '../regionForm.ts';
import { drawField } from './field.ts';
import { pill, label } from './hud.ts';

const STEP = 20;
const LENGTH = 4000;
const INK = '#134942',
    TEAL = '#027365';

// 独立训练场使用固定耐久，保留真实双防、追击、预警、移动与普攻。
// 灵龟和近卫从临近半血开始，让两个基础职业都能在一轮内触发变化。
export class RegionTrial {
    readonly battle: Battle;
    readonly enemy: Enemy;
    readonly variant: number;
    playing = false;
    private pointer?: number;
    private origin = { x: 0, y: 0 };
    private input = { x: 0, y: 0 };
    private last?: number;
    private debt = 0;
    dealt = 0;
    taken = 0;
    constructor(variant: number, mage: boolean) {
        const spec = regionTrait(variant);
        if (!spec) throw Error('未知地域怪');
        this.variant = variant;
        const b = (this.battle = Battle.practice(mage ? '法师' : '剑士', 2));
        b.started = true;
        b.wave = b.waves.wave = 1;
        b.waves.phase = 'fight';
        b.waves.batch = 100;
        const distance =
            spec.kind === 'jelly' ? 46 : spec.kind === 'sprinter' ? 152 : 108;
        const enemy = (this.enemy = {
            kind: spec.kind,
            id: 1,
            boss: false,
            elite: spec.kind === 'guard',
            variant,
            hp: spec.kind === 'shell' || spec.kind === 'guard' ? 230 : 400,
            max: 400,
            depth: 0,
            flash: 0,
            cooldown: 0,
            x: b.player.x + distance,
            y: b.player.y,
        });
        b.enemies = [enemy];
        stepWaves(b, 1);
    }
    get held() {
        return this.pointer !== undefined;
    }
    get ended() {
        return (
            this.battle.timer >= LENGTH ||
            this.enemy.hp <= 0 ||
            this.battle.hp <= 0
        );
    }
    begin(id: number, x: number, y: number) {
        if (this.ended || this.held) return;
        this.origin.x = x;
        this.origin.y = y;
        this.pointer = id;
        this.playing = true;
    }
    move(id: number, x: number, y: number) {
        if (id !== this.pointer) return;
        const dx = x - this.origin.x,
            dy = y - this.origin.y;
        const scale = Math.max(MINI.stickRadius, Math.hypot(dx, dy));
        this.input.x = dx / scale;
        this.input.y = dy / scale;
    }
    release(id?: number) {
        if (id !== undefined && this.pointer !== id) return;
        this.pointer = undefined;
        this.input.x = this.input.y = 0;
    }
    suspend() {
        this.release();
        this.playing = false;
        this.last = undefined;
    }
    update(now: number) {
        if (!this.playing) return;
        this.debt += Math.max(0, Math.min(100, now - (this.last ?? now)));
        this.last = now;
        const b = this.battle;
        while (this.debt >= STEP && !this.ended) {
            this.debt -= STEP;
            b.advanceActor(STEP, this.input);
            const hp = b.hp;
            b.takeHit(stepWaves(b, STEP));
            this.taken += hp - b.hp;
            const before = this.enemy.hp;
            b.act();
            this.dealt += before - this.enemy.hp;
        }
        if (this.ended) this.suspend();
    }
    draw(
        g: CanvasRenderingContext2D,
        images: Record<string, HTMLImageElement>,
    ) {
        const b = this.battle,
            e = this.enemy,
            s = enemySpec(e);
        label(
            g,
            s.name +
                ' · ' +
                (this.ended
                    ? '本轮结束'
                    : ((LENGTH - b.timer) / 1000).toFixed(1) + ' 秒'),
            195,
            170,
            18,
            INK,
        );
        g.save();
        pill(g, 43, 190, 304, 226, 19, '#bddb8a');
        g.clip();
        const shift = Math.min(48, Math.max(-48, (e.x - b.player.x) * 0.36));
        g.translate(195 - shift, 312);
        g.scale(0.86, 0.86);
        g.translate(-195, -345);
        drawField(g, b, images, b.timer);
        g.restore();
        // 近身重叠时仍可辨认第二次蓄力和半血换盾，固定位置避免闪动。
        const sheet = images.region_forms;
        const row = regionForm(e);
        if (sheet && row) {
            const size = sheet.width / 4;
            const pose = regionPose(e, b.timer, true);
            pill(g, 51, 198, 60, 64, 16, '#143d39dc');
            g.drawImage(
                sheet,
                pose * size,
                (row - 1) * size,
                size,
                size,
                52,
                197,
                58,
                58,
            );
            pill(g, 58, 252, 46, 5, 2, '#092b29');
            const hpWidth = Math.ceil((46 * Math.max(0, e.hp)) / e.max);
            if (hpWidth)
                pill(
                    g,
                    58,
                    252,
                    hpWidth,
                    5,
                    Math.min(2, hpWidth / 2),
                    '#ffe396',
                );
        }
        const hint =
            e.kind === 'ram' && (e.warning || e.followUp)
                ? (regionalAdvice(e, !!e.warning, b.player) ?? regionHint(e))
                : regionHint(e);
        const prompt = this.playing
            ? hint
            : this.ended
              ? '造成 ' + this.dealt + ' 伤害 · 承受 ' + this.taken + ' 伤害'
              : b.timer
                ? '按住继续，拖动走位'
                : '按住画面开始，拖动走位';
        pill(g, 47, 424, 296, 34, 16, '#d4efe4');
        label(g, prompt, 195, 441, 15, TEAL, 282);
        label(
            g,
            '物防 ' +
                s.physical +
                '　元素防 ' +
                s.elemental +
                '　训练生命 ' +
                e.hp +
                '/' +
                e.max,
            195,
            478,
            14,
            INK,
            300,
        );
        label(
            g,
            this.playing
                ? '造成 ' + this.dealt + ' · 承受 ' + this.taken + '　拖动躲避'
                : this.ended
                  ? '点职业重试 · ' + regionHint(e)
                  : regionHint(e),
            195,
            505,
            14,
            INK,
            302,
        );
        for (let i = 0; i < 3; i++) {
            const x = 94 + 101 * i,
                active = i === (b.isMage ? 2 : 1);
            pill(g, x - 48, 531, 96, 47, 18, active ? TEAL : '#f7e4b9');
            label(
                g,
                i === 0 ? '返回详情' : i === 1 ? '剑士 · 物理' : '法师 · 元素',
                x,
                555,
                14,
                active ? '#fff' : INK,
                88,
            );
        }
    }
}
