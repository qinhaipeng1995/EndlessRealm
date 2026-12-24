import { GEAR as C } from '../configs/equipment.ts';
import { armorName, gearStats, mastery, masteryCount, type GearState, type Piece } from '../shared/equipment.ts';
import { wearContext } from '../shared/equipment.ts';
import { load, loadText } from '../shared/weight.ts';
import { quickPreview, recommend, recycleList, type Quick } from '../shared/loadout.ts';

const modes = { balanced: '综合提升', attack: '攻击优先', survival: '生存优先' };
const option = (text: string, value: number, selected: number) =>
    '<option value="' + value + '"' + (value === selected ? ' selected' : '') + '>' + text + '</option>';

export function quickGear(
    root: HTMLElement, s: GearState, level: number, job: string, recycle: boolean,
    title: (p: Piece) => string, submit: (action: Quick, message: string) => void, steps=0,
) {
    const modal = document.createElement('dialog');
    modal.className = 'quick-gear';
    root.append(modal);
    let mode: Quick['mode'] = recycle ? 'recycle' : 'balanced';
    let filter = -1, slot = -1;
    const name = (id: number) => {
        const p = s.items.find(item => item.id === id);
        return p ? title(p) : '空';
    };
    function draw(confirming = false) {
        const rare = filter >= 2;
        const quality = filter === 3 ? -1 : filter;
        const action: Quick = {
            type: 'quick', context:wearContext(job,level,steps), mode, rare, slot, quality,
            preview: quickPreview(s, level, job, mode, rare, slot, quality),
        };
        let html = '', disabled = false, message = '已一键穿戴', ask = false;
        if (mode === 'recycle') {
            const list = recycleList(s, level, job, rare, slot, quality);
            const n = list.filter(p => p.quality === 2).length;
            const total = list.reduce((sum, p) => sum + p.quality + 1, 0);
            disabled = !list.length;
            ask = n > 0;
            message = '已分解 ' + list.length + ' 件装备 · 晶石 +' + total;
            const reason = (p: Piece) => {
                if (list.includes(p)) return '✓ +' + (p.quality + 1);
                if (p.id === 1) return '首件';
                if (s.worn.includes(p.id)) return '已穿戴';
                if (p.locked) return '已锁定';
                if (p.plus || p.fail || p.enchant) return '已培养';
                if (p.quality > 2) return '仅单件';
                if ((quality !== -1 && p.quality !== quality) || (!rare && p.quality === 2)) return '未选';
                return '推荐保留';
            };
            html = confirming ? '<p class="danger">含稀有装备 ' + n + ' 件，分解后无法恢复</p>' :
                '<div><select aria-label="品质" data-quality>' +
                ['普通和精良','普通','精良','稀有','普通至稀有'].map((v,i) => option(v,i-1,filter)).join('') +
                '</select><select aria-label="部位" data-slot>' +
                ['全部部位', ...C.slots].map((v,i) => option(v,i-1,slot)).join('') + '</select></div>';
            const items = confirming ? list : s.items.filter(p => slot === -1 || p.slot === slot)
                .sort((a,b) => Number(list.includes(b)) - Number(list.includes(a)));
            html += '<div class="quick-list">' + items.map(p =>
                '<div class="' + (list.includes(p) ? 'pick' : 'keep') + '"><span>' +
                C.qualities[p.quality] + ' · ' + title(p) + '</span><b>' + reason(p) + '</b></div>'
            ).join('') + '</div><p>' + (disabled ? '没有可快捷分解的装备' :
                '已选 ' + list.length + ' 件　晶石 ×' + total) + '</p>';
        } else {
            const worn = recommend(s, level, job, mode);
            const next = { ...s, worn };
            const oldStats = gearStats(s, job), stats = gearStats(next, job);
            const count = (ids: number[], set: number) => s.items.filter(p => ids[p.slot] === p.id && p.set === set).length;
            const changes = worn.map((id, i) => id === s.worn[i] ? '' :
                '<div><span>' + name(s.worn[i]) + '</span> → <b>' + name(id) + '</b></div>').join('');
            disabled = !changes;
            html = '<div>' + Object.entries(modes).map(([key,text]) =>
                '<button class="quick-mode" data-mode="' + key + '" aria-pressed="' + (mode === key) + '">' + text + '</button>'
            ).join('') + '</div><div class="quick-list">' + (changes || '暂无可提升装备') + '</div>' +
                C.affixes.map(k => '<div>' + C.labels[k] + '<b>' + oldStats[k] + ' → ' + stats[k] + '</b></div>').join('') +
                C.sets.map((label,i) => '<div>' + label + '<b>' + count(s.worn,i) + ' 件 → ' + count(worn,i) + ' 件</b></div>').join('') +
                '<div>' + armorName(mastery(job)) + '精通<b>' + masteryCount(s, job) + '/4 → ' + masteryCount(next, job) + '/4</b></div>' +
                '<div>'+loadText(load(s),load(next),job,steps)+'</div>' +
                '<small>已保留锁定的穿戴件</small>';
        }
        modal.innerHTML = '<strong>' + (recycle ? '快捷分解' : '一键穿戴') + '</strong>' + html +
            '<div><button data-cmd="cancel">取消</button><button data-cmd="confirmQuick"' +
            (disabled ? ' disabled' : '') + '>' + (confirming ? '仍要分解' : recycle ? '确认分解' : '确认穿戴') + '</button></div>';
        modal.onchange = e => {
            const select = e.target as HTMLSelectElement;
            if (select.hasAttribute('data-slot')) slot = Number(select.value);
            else filter = Number(select.value);
            draw();
        };
        modal.onclick = e => {
            e.stopPropagation();
            const button = (e.target as HTMLElement).closest('button');
            if (!button || button.disabled) return;
            if (button.dataset.mode) {
                mode = button.dataset.mode as Quick['mode'];
                draw();
            } else if (button.dataset.cmd === 'cancel') { modal.close(); modal.remove(); }
            else if (ask && !confirming) draw(true);
            else {
                modal.close();
                modal.remove();
                submit(action, message);
            }
        };
    }
    modal.onclose = () => modal.remove();
    draw();
    modal.showModal();
}
