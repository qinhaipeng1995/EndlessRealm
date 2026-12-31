import { jellyFrame } from '../monsterArt.ts';
import { drawDressed } from './wear.ts';
import type { Adventure } from './adventure.ts';
import { Battle, type Point } from '../../shared/battle.ts';
import { stepWaves } from '../../shared/waves.ts';
import { WAVES } from '../../configs/waves.ts';
import { cream, white, teal, type Tap } from './adventureArt.ts';
import { drawImpact } from './impact.ts';
import { style } from '../skillQuality.ts';

// 仅复制练习需要的角色状态。地图、计时、战利品、耐久和战报全部在临时世界内。
export class Trial {
    readonly b: Battle;
    private target?: Point;
    private clock = 0;
    private elapsed = 0;
    private paused = false;
    private won = false;
    readonly limit: number;
    readonly index: number;
    constructor(source: Battle, index: number) {
        this.index = index;
        const b = (this.b = new Battle(source.isMage ? '法师' : '剑士', 2026));
        // 演练保持旧手感：新规则（debuff/陷阱）不上场。
        b.noDebuff = true;
        b.started = true;
        b.level = source.level;
        b.job = source.job;
        b.inventory = structuredClone(source.inventory);
        b.ranks = source.ranks.slice();
        b.extras = source.extras.slice();
        b.frost = source.frost;
        b.formation = source.formation;
        b.hp = b.maxHealth;
        this.limit = index < 0 ? 30000 : 120000;
        if (index >= 0) {
            b.wave = (index + 1) * WAVES.bossEvery;
            b.enemies = [];
            stepWaves(b, 0);
            b.enemies = b.enemies.filter((e) => e.boss);
        }
    }
    get done() {
        return this.won || !this.b.hp || this.elapsed >= this.limit;
    }
    advance(ms: number) {
        const b = this.b;
        while (ms > 0 && !this.done && !this.paused) {
            const step = Math.min(ms, 50, this.limit - this.elapsed);
            const dx = (this.target?.x ?? b.player.x) - b.player.x,
                dy = (this.target?.y ?? b.player.y) - b.player.y;
            b.step(step, Math.hypot(dx, dy) < 6 ? { x: 0, y: 0 } : { x: dx, y: dy });
            ms -= step;
            this.elapsed += step;
            if (this.index >= 0 && b.journal.last) this.won = true;
        }
    }
    move(x: number, y: number) {
        if (this.paused || this.done || y < 103 || y > 550) return;
        this.target = { x: this.b.player.x + (x - 195) / 0.74, y: this.b.player.y + (y - 340) / 0.74 };
    }
    draw(a: Adventure, leave: Tap) {
        const now = Date.now(),
            b = this.b,
            g = a.g;
        if (this.clock) this.advance(Math.max(0, Math.min(250, now - this.clock)));
        this.clock = now;
        a.backdrop('meadow', 0.16);
        const x = (p: Point) => 195 + (p.x - b.player.x) * 0.74,
            y = (p: Point) => 340 + (p.y - b.player.y) * 0.74;
        const title =
            this.index < 0 ? '林间试炼' : WAVES.monsters[WAVES.leaders[this.index]].name + ' · 练习';
        const boss = b.enemies.find((e) => e.boss);
        for (const e of b.enemies) {
            if (e.hp <= 0) continue;
            const k = e.kind,
                w = e.boss ? 103 : 47;
            const cell = {
                jelly: 0,
                sprinter: 0,
                shell: 1,
                spark: 2,
                ram: 3,
                guard: 4,
                king: 0,
                elder: 1,
                queen: 2,
            }[k];
            const u = e.warning;
            if (u) {
                g.beginPath();
                g.arc(x(u), y(u), u.radius * 0.74, 0, Math.PI * 2);
                g.fillStyle = '#ea352f66';
                g.fill();
                g.strokeStyle = '#ffeed3';
                g.lineWidth = 4;
                g.stroke();
            }
            const jelly = k === 'jelly' && a.images.jelly_faces;
            if (jelly) {
                const sw = jelly.width / 4;
                g.drawImage(jelly, jellyFrame(e, b.player) * sw, 0, sw, jelly.height,
                    x(e) - w * .48, y(e) - w * .49, w * .96, w * .86);
            } else a.cut(e.boss ? 'bosses' : 'creatures', cell, 3, x(e) - w / 2, y(e) - w / 2, w);
            a.meter(x(e) - w / 2, y(e) - w / 2, w, e.hp / e.max, 6);
        }
        const stride =
            this.target && Math.hypot(b.player.x - this.target.x, b.player.y - this.target.y) > 6;
        drawDressed(g, b, a.images, 195, 337 - (stride ? 3 * Math.abs(Math.sin(this.elapsed / 96)) : 0), 76);
        if (stride) {
            g.strokeStyle = '#fffada';
            g.lineWidth = 3;
            g.beginPath();
            g.arc(x(this.target!), y(this.target!), 11, 0, Math.PI * 2);
            g.stroke();
        }
        for (const f of b.effects)
            if (f.kind === 'hit' || f.kind === 'burst') {
                g.save();
                g.translate(x(f), y(f));
                drawImpact(g, f, style.lite, b.power);
                g.restore();
            }
        a.badge(15, 20, 360, 63, '');
        a.text(33, 30, 201, title, 17, white, 'left');
        a.text(245, 31, 108, ((this.limit - this.elapsed) / 1000).toFixed(1) + ' 秒', 15, cream, 'right');
        a.meter(32, 61, 326, b.hp / b.maxHealth);
        if (boss)
            a.badge(107, 90, 176, 32, '首领生命  ' + Math.ceil((boss.hp / boss.max) * 100) + '%', 'gold');
        a.panel(15, 552, 360, 124);
        a.text(
            28,
            569,
            334,
            this.done
                ? (this.won
                      ? '练习击破  ' + (this.elapsed / 1000).toFixed(2) + ' 秒'
                      : b.hp
                        ? '时间到'
                        : '本次倒地') + ' · 未带回奖励'
                : '点地面移动  ·  自动攻击  ·  击败 ' + b.kills,
            15,
            teal,
        );
        a.btn(34, 608, 141, 43, '退出练习', leave, 'ghost');
        a.btn(
            188,
            608,
            169,
            43,
            this.done ? '完成' : this.paused ? '继续' : '暂停',
            this.done
                ? leave
                : () => {
                      this.paused = !this.paused;
                      this.clock = 0;
                  },
        );
    }
}
