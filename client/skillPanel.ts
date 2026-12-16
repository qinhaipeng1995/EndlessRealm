import { jobHint } from './skillInfo.ts';
import { SKILLS as S } from '../configs/skills.ts';
import { RULES as R } from '../configs/battle.ts';
import type { Battle } from '../shared/battle.ts';

const css = `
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
import { info, damageLabel, tip, comboTip } from './skillInfo.ts';
export function appendChoices(
    panel: HTMLElement,
    b: Battle,
    select: (index: number) => void,
) {
    install();
    for (const i of b.offers) {
        const [name, evo, , icon] = info(b, i),
            n = b.skills[i] + 1,
            c = comboTip(b, i);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card skill-pick' + (c?.changed ? ' combo' : '');
        const title =
            evo && (i === 2 ? n >= R.evolution : b.evolved(i) || c?.changed)
                ? evo
                : name;
        const rank = n === 1 ? '新技能' : 'Lv.' + (n - 1) + ' → ' + n;
        const channel = damageLabel(b, i);
        button.innerHTML =
            '<img alt="" src="client/assets/icons/' +
            icon +
            '.svg"><span>' +
            title +
            '<em>' +
            (channel ? channel + ' · ' : '') +
            rank +
            '</em><small>' +
            tip(b,i,n).split(' · ')[0] +
            '</small>' +
            (c
                ? '<small class="pair">' + c.desc.replaceAll(' Lv.','') + '</small>'
                : '') +
            '</span>';
        let down:PointerEvent|undefined;
        button.onpointerdown=e=>{down=e;button.setPointerCapture(e.pointerId)};
        button.onpointercancel=()=>down=undefined;
        button.onpointermove=e=>{if(down && Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>10)down=undefined};
        button.onpointerup=e=>{if(down?.pointerId===e.pointerId&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<=10)select(i);down=undefined};
        button.onclick=e=>{if(!e.detail)select(i)};
        panel.append(button);
    }
}
export function appendSkills(panel: HTMLElement, b: Battle) {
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
            '<img alt="" src="client/assets/icons/' +
            icon +
            '.svg"><span>' +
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
    panel.append(grid);
}
