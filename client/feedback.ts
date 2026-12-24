import { FEEDBACK as C } from '../configs/feedback.ts';
import type { Battle, Effect } from '../shared/battle.ts';

type Snapshot = Pick<Battle, 'hp' | 'kills' | 'timer' | 'front'>;

export class KillChain {
    private last = -1;
    private at = 0;
    private front = '';
    private clock = 0;
    count = 0;
    observe(b: Snapshot, reset = false) {
        const delta = b.kills - this.last;
        const broken =
            reset ||
            this.last < 0 ||
            delta < 0 ||
            b.hp <= 0 ||
            b.timer < this.clock ||
            (this.front && b.front !== this.front);
        if (broken || b.timer - this.at >= C.chainMs) this.count = 0;
        if (!broken && delta > 0) {
            this.count += delta;
            this.at = b.timer;
        }
        this.clock = b.timer;
        this.last = b.kills;
        this.front = b.front;
    }
    draw(g: CanvasRenderingContext2D, reduced: boolean) {
        if (this.count < C.showAt) return;
        const age = this.clock - this.at;
        const color = this.count >= C.goldAt ? '#ffdc6b' : '#95ffeb';
        g.save();
        g.translate(327, 193);
        if (!reduced) {
            const scale = 1 + 0.11 * Math.max(0, 1 - age / 180);
            g.scale(scale, scale);
        }
        g.globalAlpha = Math.min(1, (C.chainMs - age) / 320);
        const gold=this.count>=C.goldAt;
        g.fillStyle = gold?'#452c5cef':'#102d42df';
        g.beginPath();
        if (typeof g.roundRect === 'function')
            g.roundRect(-45, -18, 90, 36, 14);
        else {
            g.arc(-27, 0, 18, Math.PI / 2, Math.PI * 1.5);
            g.arc(27, 0, 18, -Math.PI / 2, Math.PI / 2);
            g.closePath();
        }
        g.fill();
        if(gold&&!reduced&&typeof g.stroke==='function'){g.strokeStyle='#ffe390';g.lineWidth=1.8;g.stroke()}
        g.fillStyle = color;
        g.font = 'italic 900 23px system-ui';
        g.textBaseline = 'alphabetic';
        g.textAlign = 'right';
        g.fillText(String(this.count), 3, 6, 38);
        g.fillRect(-32, 11, 64 * (1 - age / C.chainMs), 2);
        g.fillStyle = '#fff';
        g.font = 'bold 13px system-ui';
        g.fillText('连斩', 35, 4);
        g.restore();
    }
}

// 仅筛选绘制，不删改战斗事件。受伤、掉落、经验和精英爆散不占普通粒子预算。
export class EffectBudget {
    private snapshot?: readonly Effect[];
    private previousPower = 0;
    private previousCrowd = false;
    private hits = 0;
    private bursts = 0;
    private pets = 0;
    private xs = new Float32Array(C.regular.hit);
    private ys = new Float32Array(C.regular.hit);
    private limits: typeof C.quiet | typeof C.regular = C.regular;
    private first=new Map<string,Effect>();
    private merged=new Map<Effect,Effect|null>();
    read(f:Effect){return this.merged.get(f)??f}
    begin(quiet: boolean,effects?:readonly Effect[],crowded=false,power=Infinity,frozen=false) {
        this.limits = quiet ? C.quiet : C.regular;
        this.hits = this.bursts = this.pets = 0;
        // 房间每次同步整体更换 effects，插值帧可复用合并结果，仍每帧重置显示上限。
        if (frozen && effects && this.snapshot === effects && this.previousCrowd === crowded && this.previousPower === power) return;
        this.snapshot = frozen ? effects : undefined;
        this.previousPower = power;
        this.previousCrowd = crowded;
        this.first.clear();this.merged.clear();
        if(effects)for(const f of effects){
            if(f.kind!=='hit'||f.targetId===undefined||f.sourceSkill===undefined||(!crowded&&f.sourceSkill<0)||f.sourceSkill>=10||f.stage===3||f.amount>=power*1.35)continue;
            const key=f.targetId+'/'+f.sourceSkill+'/'+f.channel+'/'+(f.matchup??'');
            const old=this.first.get(key);
            if(!old||Math.abs(old.time-f.time)>(crowded?120:80)){this.first.set(key,f);continue}
            const total=this.merged.get(old)??{...old,hits:1};
            total.amount+=f.amount;
            total.hits=(total.hits??1)+1;
            this.merged.set(old,total);
            this.merged.set(f,null);
        }
    }
    allow(f: Effect) {
        if (f.kind === 'pet') return this.pets++ < this.limits.pet;
        if (f.kind === 'burst' && f.amount === 1)
            return this.bursts++ < this.limits.burst;
        if (f.kind !== 'hit') return true;
        if(this.merged.get(f)===null)return false;
        if(f.stage===3||(f.sourceSkill??0)>=10)return true;
        if (this.hits >= this.limits.hit) return false;
        const y = f.y - f.time / 16;
        for (let i = 0; i < this.hits; i++)
            if (
                Math.abs(f.x - this.xs[i]) < 36 &&
                Math.abs(y - this.ys[i]) < 18
            )
                return false;
        this.xs[this.hits] = f.x;
        this.ys[this.hits++] = y;
        return true;
    }
}
