import { autoGear, type GearState } from '../shared/equipment.ts';
import type { AutoCommand } from '../shared/autoGear.ts';
import { MATERIALS, AutoOptions, AUTO_RULES as R, OPTIONS } from './autoOptions.ts';

const icon = (id: string) => '<img alt="" src="client/assets/icons/' + id + '.svg">';

export function autoDialog(
    root: HTMLElement, state: () => GearState,
    submit: (c: AutoCommand, done: (message: string) => void) => void,
    refresh: () => void,
) {
    const modal = document.createElement('dialog');
    const panel = new AutoOptions();
    modal.className = 'auto-dialog';
    modal.setAttribute('aria-labelledby', 'auto-title');
    root.append(modal);
    let materials=false;
    function render() {
        const prefs = autoGear(state());
        modal.innerHTML = materials?'<h3 id="auto-title">材料去向</h3>'+MATERIALS.map(([art,title,desc])=>
            '<div class="tips"><b>'+title+'</b><small>'+desc+'</small></div>').join('')+
            '<footer><button data-auto="materials">返回自动设置</button></footer>':panel.confirm
            ? '<h3 id="auto-title">开启自动分解？</h3><p>' + R[2] + '</p>' +
                '<div class="convert"><span>' + icon('ring') + '普通装备 ×1</span><b>→</b>' +
                '<span>' + icon('stone') + '晶石 +1</span></div>' +
                '<p class="protect">' + R[3] + '<br>' + R[4] + '</p><p class="danger">' + R[5] + '</p>' +
                '<footer><button data-auto="cancel">取消</button><button data-auto="confirm">确认开启</button></footer>'
            : '<h3 id="auto-title">自动处理装备</h3><button class="cross" aria-label="关闭" data-auto="close">×</button>' +
                '<p role="status"></p>' + OPTIONS.map(([key, name, tip, art]) =>
                    '<button class="option" data-auto="' + key + '" role="switch" aria-checked="' + !!prefs[key] + '">' +
                    icon(art) + '<span>' + name + '<small>' + tip + '</small></span><b>' +
                    (prefs[key] ? '开' : '关') + '</b></button>').join('') +
                '<div class="tips"><b>换装</b>' + R[0] + '<br><b>保留</b>' + R[1] + '</div>' +
                '<footer><button data-auto="materials">材料去向</button><button data-auto="close">完成</button></footer>';
        const status = modal.querySelector('p[role=status]');
        if (status) {
            status.textContent = panel.busy ? '正在同步…' : panel.message || '仅处理新拾取的装备';
            if (panel.message && panel.message !== '设置已同步') status.className = 'danger';
        }
        modal.querySelectorAll('button').forEach(btn => btn.disabled = panel.busy);
        if (modal.open) modal.querySelector('button')?.focus({ preventScroll: true });
    }
    modal.onclick = event => {
        event.stopPropagation();
        const key = (event.target as Element).closest('button')?.dataset.auto;
        if (panel.busy || !key) return;
        if(key==='materials'){materials=!materials;render();return}
        if (key === 'close') return modal.close();
        if (key !== 'wear' && key !== 'salvage' && key !== 'cancel' && key !== 'confirm') return;
        const command = panel.select(key, state());
        render();
        if (command) submit(command, message => {
            panel.result(message);
            if (modal.isConnected) render();
        });
    };
    modal.oncancel = event => {
        if (panel.busy || panel.confirm) {
            event.preventDefault();
            if (panel.confirm) {
                panel.select('cancel', state());
                render();
            }
        }
    };
    modal.onclose = () => {
        modal.remove();
        if (root.isConnected) refresh();
    };
    render();
    modal.showModal();
}
