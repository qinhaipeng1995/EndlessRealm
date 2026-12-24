import {
    progressHint,
    pairRow,
    pairSummary,
    pairChoice,
    type PairChoice,
    STAGES,
} from './fusionInfo.ts';
import { skillChoice } from './skillChoice.ts';
import { type SkillGoal } from './skillGoal.ts';
import { fusionPractice } from './fusionPractice.ts';
import { jobHint } from './skillInfo.ts';
import { SKILLS as S } from '../configs/skills.ts';
import { RULES as R } from '../configs/battle.ts';
import type { Battle } from '../shared/battle.ts';

function art(icon: string) {
    const ext = [
        'wind',
        'star',
        'fire',
        'bolt',
        'frost',
        'moon',
        'ember',
        'lotus',
        'glacier',
        'volta',
        'blaze',
        'twin',
    ].includes(icon)
        ? 'webp'
        : 'svg';
    return '<img alt="" src="client/assets/icons/' + icon + '.' + ext + '">';
}
const css = `
#settings[data-goal]::after,.goal-dot::after{content:'';display:inline-block;width:2.6cqw;height:2.6cqw;border-radius:50%;background:#f47837;box-shadow:0 0 0 .45cqw #fff1bf;vertical-align:top}
#slowRow{position:absolute;bottom:max(0px,env(safe-area-inset-bottom));left:0;width:100%;height:22.56cqw;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.54cqw;padding:0 1.795cqw 1.795cqw;box-sizing:border-box;align-items:end;isolation:isolate;font-family:"Microsoft YaHei UI","Microsoft YaHei",sans-serif}
#slowRow:before,#slowRow:after{content:"";position:absolute;z-index:-1;pointer-events:none}
#slowRow:before{inset:-6.41cqw 0 0;background:linear-gradient(transparent,#224b406e 18%,#173f3c 22.2%,#09292b)}
#slowRow:after{inset:-.25cqw 0 auto;height:.51cqw;background:linear-gradient(#fee6a4,#aa7441)}
#slowRow .card{display:flex;flex-direction:column;align-items:center;gap:0;box-sizing:border-box;position:relative;isolation:isolate;min-width:0;height:21.795cqw;margin-top:-1.026cqw;border-radius:3.59cqw;border:.38cqw solid #ffedb2;
    background:radial-gradient(ellipse 76% 60% at 6% 0,var(--tint),transparent),linear-gradient(#fffef4,#fff8de);
    box-shadow:inset 0 0 0 .26cqw #dec18d,inset 0 0 0 .51cqw #fffef5,0 .51cqw #ae7737,0 1cqw .8cqw #041619aa;
    font-weight:700;color:#173d3c;white-space:nowrap;user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent;animation:skill-rise .13s}
@keyframes skill-rise{from{transform:translateY(1.54cqw)}}
#slowRow .card:before{content:"";position:absolute;inset:0;border-radius:inherit;z-index:-1;background:radial-gradient(ellipse at 110% 135%,var(--tint) 10%,transparent 70%)}
#slowRow .card>*{pointer-events:none}
#slowRow .card b,#later b{display:inline;height:auto;width:auto;background:none;box-shadow:none;border-radius:0}
#slowRow .card :is(strong,em,.stat,.pair){position:absolute;box-sizing:border-box;margin:0;padding:0}
#slowRow .card strong,#slowRow .card em{left:10.51cqw;right:0;text-align:center}
#slowRow .card strong{top:1.03cqw}
#slowRow .card em{top:5.95cqw}
#slowRow .card .stat{top:10.31cqw;left:1.28cqw}
#slowRow .card .pair{top:15.7cqw;left:0;right:0;text-align:center}
#slowRow .card .pair:empty{margin:auto}
#slowRow .badge{position:absolute;width:12.05cqw;height:12.05cqw;left:-.77cqw;top:-2.31cqw;filter:drop-shadow(0 .51cqw .25cqw #50290b49);overflow:hidden}
#slowRow .badge img{display:block;height:100%;width:auto;max-width:none}
#slowRow .badge.round{border:.51cqw solid #ffd278;box-sizing:border-box;border-radius:50%;background:#103e4a}
#slowRow .badge.round img{width:100%;object-fit:cover}
#slowRow .card strong{font-size:4.1cqw;letter-spacing:.05cqw;font-weight:850;line-height:4.92cqw}
#slowRow .card em{font:600 2.69cqw/3.59cqw "Microsoft YaHei UI",sans-serif;color:var(--ink)}
#slowRow .stat{display:flex;align-items:center;justify-content:center;gap:1.28cqw;color:#24434b;font-size:3.33cqw;line-height:5.38cqw;width:calc(100% - 2.56cqw);background:linear-gradient(90deg,transparent,var(--tint) 20% 80%,transparent)}
#slowRow .card .stat b{color:var(--ink);font:800 4.87cqw/1 Arial,sans-serif;letter-spacing:-.13cqw}
#slowRow .card .pair{font:500 2.82cqw/4.36cqw "Microsoft YaHei UI",sans-serif;color:#5a5542}
#slowRow .card .pair b{font:900 2.82cqw Arial;color:#9e6624}
#slowRow .card .pair:empty{width:15cqw;height:4cqw;background:linear-gradient(90deg,transparent,#d6a356,transparent) center/100% .26cqw no-repeat}
#slowRow .pair:empty:before{content:"";margin:1.3cqw auto;display:block;width:1.28cqw;height:1.28cqw;background:#d6a356;transform:rotate(45deg);outline:.6cqw solid #fff8de}
#slowRow .combo .pair{color:#803b10;font-weight:bold}
#slowRow .tracked{border-color:#ffc441;box-shadow:0 0 0 .38cqw #ffbb36,0 0 2.82cqw #ffe35d82,0 .77cqw #8d5319}
#slowRow .tracked .goal-flag{position:absolute;bottom:calc(100% + 4.1cqw);height:6.67cqw;box-sizing:border-box;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;background:linear-gradient(#245758,#143741);color:#ffdf81;border:1px solid #ffd46d;box-shadow:0 .51cqw .77cqw #112e29ad;border-radius:2.56cqw;font-size:3.33cqw;font-weight:bold;padding:0 3cqw}
#slowRow .goal-flag:after{content:"";position:absolute;width:1.8cqw;height:1.8cqw;background:#143741;transform:rotate(45deg);border:solid #ffce5c;border-width:0 1px 1px 0;bottom:-1.2cqw}
#slowRow.service .tracked .goal-flag{bottom:calc(100% + 18.4cqw)}
#slowRow .card.pressed{animation:none;transform:translateY(.51cqw);border-color:#fff3a4;background:linear-gradient(#fffde3,#ffdb7c);box-shadow:0 0 0 .51cqw #ffbc35,0 0 3cqw .51cqw #ffa313aa,inset 0 0 3.6cqw #ffd5698c}
#slowRow .card:focus-visible{outline:.65cqw solid #1388b3}
#later{display:flex;align-items:center;justify-content:center;gap:1.5cqw;right:2.56%;top:75.76%;height:9.23cqw;min-width:20.5cqw;padding:0 2cqw;border-radius:5.13cqw;background:linear-gradient(#285855,#113a3e);border:.38cqw solid #ffe29f;box-shadow:0 .51cqw #112b29b0,0 .77cqw 1.79cqw #29471861,inset 0 .26cqw .26cqw #c3fefb6e;color:#ffffe6;font:bold 3.33cqw "Microsoft YaHei UI",sans-serif;text-shadow:none;z-index:7}
#later:before{content:"";width:1.55cqw;height:1.55cqw;transform:rotate(45deg) translate(-.25cqw,-.25cqw);border:solid #ffe29f;border-width:0 .51cqw .51cqw 0}
#later b{color:#ffda76;font:800 3.59cqw Arial}
#later.folded{background:linear-gradient(#fff7c9,#ffce56);color:#173e43;border-color:#fff4be;box-shadow:0 .77cqw #a56721,0 1.28cqw 2cqw #6643115e}
#later.folded:before{transform:rotate(225deg);border-color:#745121}
#later.folded b{color:#704118}
#later.upper{top:30.88%}
#later:active{transform:translateY(.51cqw)}
#veil .recipe .fusion-tabs{margin:1cqw 2cqw 0}
#veil .recipe .fusion-tabs button{font-size:3.4cqw;padding:1.6cqw 0}
#veil .recipe .fusion-tabs button:first-child{background:#ffe198;color:#713f0c}
#veil .recipe .fusion-tabs button.hint{background:#107774;color:white;margin:0}
#veil .fusion-list{display:grid;gap:2cqw;color:#143f47}
#veil .fusion-list[hidden],#veil .skill-grid[hidden]{display:none}
#veil .recipe,#veil .recipe p,#veil .recipe p *{text-shadow:none}
#veil .fusion-list>small{color:#143f47;background:#e6fff2e8;padding:1.5cqw;border-radius:2cqw;font-size:3.1cqw}
#veil .recipe{background:#fffdf4;overflow:hidden;border-radius:4cqw;padding-bottom:2cqw}
#veil .recipe header{background:linear-gradient(110deg,#113440,#126462);color:#ffdf91;display:flex;gap:2cqw;align-items:center;padding:2cqw;font-size:4cqw;text-align:left}
#veil .recipe img{width:11cqw}
#veil .recipe small{font-size:3cqw;color:white;margin-top:.5cqw}
#veil .recipe p{display:flex;align-items:center;justify-content:space-evenly;gap:1cqw;color:#164359;font-size:3.4cqw;margin:2cqw 0}
#veil .recipe p img{width:8cqw}
#veil .recipe p small{color:#875319}
#veil .recipe .hint{font-size:3.4cqw;color:#05645b;background:#def5e9;margin:0 2cqw;padding:1.4cqw;border-radius:2cqw}
#veil .fusion-tabs{display:flex;gap:1cqw}
#veil .fusion-tabs button{width:50%;font-size:3.7cqw;background:#c9e4d9;color:#184b4e;padding:2.4cqw}
#veil .fusion-tabs [aria-pressed=true]{color:white;background:#087b70}
#veil .skill-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.6cqw}
#veil .skill-grid .skill-entry,#veil button.skill-pick{
    border-radius:4cqw;background:linear-gradient(110deg,#f7fffcf7,#e7fffaef);
    border:1px solid #fff;box-shadow:0 .8cqw 0 #5b9a9270;color:#1c5155;
    display:flex;align-items:center;gap:2cqw;text-align:left;line-height:1.33
}
#veil .skill-grid .skill-entry{padding:2.4cqw 2cqw;font-size:3.4cqw}
#veil .skill-grid .skill-entry:first-child{grid-column:1/-1}
#veil .skill-grid .skill-entry img{width:9cqw;height:9cqw}
#veil .skill-grid .known,#veil button.skill-pick.combo{
    background:linear-gradient(115deg,#fff2b9,#fffff5);border-color:#ffd572;color:#754818;
}
#veil .skill-grid small{margin-top:.5cqw;font-size:2.9cqw}
#veil .skill-grid .unlearned img{filter:grayscale(.72);opacity:.65}
#veil .skill-grid .unlearned{color:#496770}
#veil button.skill-pick{padding:3.8cqw 4cqw;gap:3cqw;min-height:25cqw;font-size:4.5cqw}
#veil button.skill-pick img{filter:drop-shadow(0 .6cqw .65cqw #28749955)}
#veil .skill-pick em{display:inline-block;margin-left:2cqw;vertical-align:middle;font-size:3cqw;font-style:normal;background:#d6f3eb;color:#126260;border-radius:2cqw;padding:.3cqw 1.6cqw}
#veil .skill-pick.combo em{background:#ffdd74;color:#744611}
#veil .skill-pick small{font-size:3.45cqw;font-weight:500;margin-top:1.2cqw;line-height:1.45}
#veil .skill-pick .pair{font-size:3.1cqw;color:#137977}
#veil .skill-pick.combo .pair{color:#915900;font-weight:bold}
`;
function install() {
    if (document.getElementById('skills-theme')) return;
    const el = document.createElement('style');
    el.id = 'skills-theme';
    el.textContent = css;
    document.head.append(el);
}
import { info, damageLabel } from './skillInfo.ts';
export function appendChoices(
    panel: HTMLElement,
    b: Battle,
    select: (index: number) => void,
    target = -1,
) {
    install();
    for (const i of b.offers) {
        const c = skillChoice(b, i, target);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card skill-pick' + (c.combo ? ' combo' : '') + (c.goal ? ' tracked' : '');
        button.style.setProperty('--ink', c.ink);
        button.style.setProperty('--tint', c.tint);
        const flag = c.goal ? '<span class="goal-flag">◎　' + c.goal + '</span>' : '';
        const size = c.title.length > 5 ? 12 : c.title.length > 3 ? 15 : 16;
        const compact = c.label.length + c.value.length > 6;
        const hint = c.hint.replace(/\d+/g, '<b>$&</b>');
        button.innerHTML = flag +
            '<span class="badge"></span><strong style="font-size:' + size / 3.9 + 'cqw">' + c.title + '</strong>' +
            '<em>' + c.kind + '</em><span class="stat">' + c.label + ' <b>' + c.value + '</b></span>' +
            '<small class="pair">' + hint + '</small>';
        const badge = button.querySelector<HTMLElement>('.badge')!;
        const fallback = () => {
            badge.classList.add('round');
            badge.innerHTML = art(c.icon);
        };
        if (c.badge < 0) fallback();
        else {
            const img = new Image();
            img.alt = '';
            img.style.transform = 'translateX(-' + c.badge * 100 / 3 + '%)';
            img.onerror = fallback;
            badge.append(img);
            img.src = 'client/assets/skill_badges.webp';
        }
        if (compact) {
            const stat = button.querySelector<HTMLElement>('.stat')!;
            stat.style.cssText = 'font-size:2.76cqw;gap:.55cqw';
            stat.querySelector('b')!.style.fontSize = '4.1cqw';
        }
        const hintWidth = c.hint.replace(/[ +0-9]/g, '').length + (c.hint.match(/[ +0-9]/g)?.length ?? 0) * .5;
        if (hintWidth > 10)
            button.querySelector<HTMLElement>('.pair')!.style.fontSize = 28 / hintWidth + 'cqw';
        let down: PointerEvent | undefined;
        const clear = () => {
            down = undefined;
            button.classList.remove('pressed');
        };
        const inside = (e: PointerEvent) => {
            const r = button.getBoundingClientRect();
            return down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) <= 10 &&
                e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - r.width / 60 && e.clientY <= r.bottom;
        };
        button.onpointerdown = (e) => {
            if (down || e.button !== 0 || panel.querySelector('.pressed')) return;
            down = e;
            button.setPointerCapture(e.pointerId);
            button.classList.add('pressed');
        };
        button.onpointercancel = button.onlostpointercapture = (e) => {
            if (down?.pointerId === e.pointerId) clear();
        };
        button.onpointermove = (e) => {
            if (down?.pointerId === e.pointerId && !inside(e)) clear();
        };
        button.onpointerup = (e) => {
            if (down?.pointerId !== e.pointerId) return;
            const valid = inside(e);
            clear();
            if (valid) select(i);
        };
        button.onclick = (e) => {
            if (!e.detail) select(i);
        };
        panel.append(button);
    }
}
export function appendSkills(
    panel: HTMLElement,
    b: Battle,
    submit: (cmd: PairChoice, done: (error?: string) => void) => void,
    goal:SkillGoal,
    cards:()=>void,
) {
    install();
    const grid = document.createElement('div');
    grid.className = 'skill-grid';
    const ranks = b.skills;
    for (const i of [2, ...S.combos.flatMap((c) => [c.active, c.passive])]) {
        const [name, evo, desc, icon] = info(b, i);
        const n = ranks[i];
        const paired = S.combos.find((c) => c.active === i || c.passive === i);
        const combo = paired && b.evolved(paired.active);
        const title =
            (combo || (i === 2 && n >= R.evolution)) && evo ? evo : name;
        const item = document.createElement('div');
        item.className =
            'skill-entry' + (combo ? ' known' : !n ? ' unlearned' : '');
        const mode =
            i === 2
                ? damageLabel(b, i) + '普攻强化'
                : i === paired?.active
                  ? damageLabel(b, i) + '自动技'
                  : '被动';
        const tag = n ? 'Lv.' + n : '未学习';
        const hint =
            i === 2
                ? desc
                : paired?.active === i
                  ? combo
                      ? paired.description
                      : 'Lv.' + R.evolution + ' 配右侧进化'
                  : '';
        item.innerHTML =
            art(icon) +
            '<span>' +
            title +
            '<small>' +
            mode +
            ' · ' +
            tag +
            '</small>' +
            (hint ? '<small>' + hint + '</small>' : '') +
            '</span>';
        grid.append(item);
    }
    const tabs = document.createElement('div'),
        list = document.createElement('div');
    tabs.className = 'fusion-tabs';
    list.className = 'fusion-list';
    const tabButtons = ['技能与进化', '合并升级'].map((text, index) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.type = 'button';
        button.onclick = () => select(index);
        tabs.append(button);
        return button;
    });
    function select(index: number) {
        if(pending)return;
        if(index){goal.seen(tab);draw()}
        grid.hidden = !!index;
        list.hidden = !index;
        tabButtons.forEach((btn, i) =>
            btn.setAttribute('aria-pressed', String(i === index)),
        );
    }
    const showNew=!!goal.unread;
    let tab = goal.has(1)&&(!goal.has(0)||S.fusion.tabs[1].some(id=>id===goal.focus()))||
        (!goal.unread&&S.fusion.tabs[1].some(id=>id===goal.target))?1:0,
        choice: PairChoice | undefined,
        pending = false;
    function draw(message = '') {
        list.replaceChildren();
        const buttons = (
            labels: string[],
            pick: (i: number) => void,
            active = -1,
        ) => {
            const bar = document.createElement('div');
            bar.className = 'fusion-tabs';
            labels.forEach((text, i) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = text;
                button.setAttribute('aria-pressed', String(i === active));
                button.disabled = pending;
                button.onclick = () => pick(i);
                bar.append(button);
            });
            list.append(bar);
        };
        buttons(
            ['月轮系', '元素系'].map((t,i)=>goal.has(i)?t+' •':t),
            (i) => {
                tab = i;
                goal.seen(tab);
                draw();
            },
            tab,
        );
        const caption = document.createElement('small');
        const [stop, on] = choice ? pairSummary(b, choice) : [];
        caption.textContent =
            message ||
            (choice
                ? '停用 ' + stop + '　启用 ' + on
                : '两招均到 2 / 4 / 5 级自动合并或升阶。每招限用一次，最多两组。');
        list.append(caption);
        if (choice)
            buttons(
                ['取消', pending ? '同步中…' : '确认替换'],
                (i) => {
                    const cmd = choice;
                    if (!i || !cmd) {
                        choice = undefined;
                        return draw();
                    }
                    pending = true;
                    draw();
                    submit(cmd, (error) => {
                        pending = false;
                        choice = undefined;
                        if(!error)goal.reconcile(b);
                        draw(error || '搭配已更新 · ' + on);
                    });
                },
                1,
            );
        for (const id of S.fusion.tabs[tab]) {
            const { recipe, parts, status, tier, equipped } = pairRow(
                b,
                id,
                choice,
            );
            const item = document.createElement('div');
            item.className = 'recipe';
            const part = (i: number) =>
                art(info(b, i)[3]) +
                '<span>' +
                info(b, i)[0] +
                ' ' +
                b.skills[i] +
                '级</span>';
            item.innerHTML =
                '<header>' +
                art(recipe.icon) +
                '<strong>' +
                recipe.name +
                ' · ' +
                STAGES[tier] +
                '<small>' +
                recipe.effect +
                '</small></strong></header><p>' +
                part(parts[0]) +
                ' ＋ ' +
                part(parts[1]) +
                '</p>';
            const replace = !!tier && !equipped && !choice;
            const action = document.createElement(replace ? 'button' : 'div');
            action.className = 'hint';
            action.textContent = status;
            if (replace)
                action.onclick = () => {
                    choice = pairChoice(b, id);
                    draw();
                    list.scrollIntoView({ block: 'start' });
                };
            if(!replace)item.append(action);
            if(!choice) {
                const bar=document.createElement('div');
                bar.className='fusion-tabs';
                const track=document.createElement('button');
                const pinned=goal.target===id;
                track.textContent=pinned?'◎ 取消追踪':goal.target>=0?'改追这招':'追踪目标';
                track.onclick=()=>{
                    const set=()=>draw(goal.track(id)||(goal.target===id?'追踪中 · '+progressHint(b,b.skills,recipe):'已取消追踪'));
                    if(goal.target>=0&&!pinned){
                        list.replaceChildren();
                        const line=document.createElement('small');
                        line.textContent=S.fusion.recipes[goal.target].name+' → '+recipe.name+'　当前战斗搭配不变';
                        list.append(line);
                        buttons(['取消','确认改追'],n=>n?set():draw());
                        list.scrollIntoView({block:'start'});
                    }else set();
                };
                const test=document.createElement('button');
                test.textContent='演示';
                test.onclick=()=>fusionPractice(list,b.isMage,id,()=>draw());
                bar.append(track,test);
                if(replace)bar.append(action);
                item.append(bar);
            }
            list.append(item);
        }
        if(b.points&&!choice){const back=document.createElement('button');back.textContent='返回选卡';back.onclick=cards;list.append(back)}
    }
    select(+showNew);
    panel.append(tabs, grid, list);
}
