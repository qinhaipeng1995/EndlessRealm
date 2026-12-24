import type { Battle } from '../shared/battle.ts';
import { gearIcon } from './gearPanel.ts';
import { GEAR } from '../configs/equipment.ts';
import {
    bagSize,
    jobName,
    pieceName,
    pieceStats,
    type Piece,
} from '../shared/equipment.ts';
import {
    VAULT_CAPACITY,
    depositIssue,
    vaultPreview,
    type Vault,
    type VaultCommand,
} from '../shared/vault.ts';

const PAGE_SIZE = 15;
const COLORS = [
    '#a8baba',
    '#68c38e',
    '#52b4fc',
    '#bf89f9',
    '#ff9e51',
    '#f9d13d',
];

export function showVault(
    panel: HTMLElement,
    b: Battle,
    v: Vault,
    submit: (cmd: VaultCommand) => void,
    close: () => void,
    message = '',
) {
    const previous = panel.querySelector<HTMLElement>('#vault-panel');
    let type: VaultCommand['type'] =
        previous?.dataset.tab === 'withdraw' ? 'withdraw' : 'deposit';
    let page = Number(previous?.dataset.page) || 0;
    const bag = b.inventory;
    const size = bagSize(bag);
    const title = (p: Piece) => jobName(pieceName(p), b.job);
    const icon = (p: Piece) =>
        '<img alt="" src="client/assets/icons/' + gearIcon(p, b.job) + '.svg">';
    const issue = (p: Piece) =>
        type === 'deposit'
            ? depositIssue(b, p) ||
              (v.items.length >= VAULT_CAPACITY
                  ? '仓库已满，请先取出一件装备'
                  : '')
            : b.hp <= 0 || b.downMs > 0
              ? '请先等待救援或复活'
              : size >= GEAR.capacity
                ? '背包已满，请先腾出一格'
                : '';
    panel.innerHTML = `<div id="vault-panel">
        <header><img src="client/assets/icons/bag.svg" alt=""><strong>共享仓库</strong><button id="vault-close" aria-label="关闭仓库">×</button></header>
        <div class="vault-note">同平台账号的剑士和法师共用，仓内装备死亡不掉落。</div>
        <div class="vault-tabs">
            <button data-vault-tab="deposit">存入 · 背包 ${size}/${GEAR.capacity}</button>
            <button data-vault-tab="withdraw">取出 · 仓库 ${v.items.length}/${VAULT_CAPACITY}</button>
        </div>
        <div class="vault-items"></div>
        <div class="vault-pages"><button id="vault-prev" aria-label="上一页">‹</button><span></span><button id="vault-next" aria-label="下一页">›</button></div>
        <div class="vault-info"></div>
        <div class="vault-message" role="status"></div>
    </div>`;
    const root = panel.querySelector<HTMLElement>('#vault-panel')!;
    const buttons = Array.from(
        root.querySelectorAll<HTMLButtonElement>('[data-vault-tab]'),
    );
    const grid = root.querySelector<HTMLElement>('.vault-items')!;
    const pages = root.querySelector<HTMLElement>('.vault-pages')!;
    const details = root.querySelector<HTMLElement>('.vault-info')!;
    const feedback = root.querySelector<HTMLElement>('.vault-message')!;
    const prev = root.querySelector<HTMLButtonElement>('#vault-prev')!;
    const next = root.querySelector<HTMLButtonElement>('#vault-next')!;
    root.querySelector<HTMLButtonElement>('#vault-close')!.onclick = close;
    for (const tab of buttons)
        tab.onclick = () => {
            type = tab.dataset.vaultTab === 'deposit' ? 'deposit' : 'withdraw';
            page = 0;
            render();
        };
    prev.onclick = () => {
        page--;
        render();
    };
    next.onclick = () => {
        page++;
        render();
    };

    function render() {
        const deposit = type === 'deposit';
        const items = deposit
            ? bag.items.filter((p) => !bag.worn.includes(p.id))
            : v.items;
        const count = Math.ceil(items.length / PAGE_SIZE);
        page = Math.max(0, Math.min(count - 1, page));
        root.dataset.tab = type;
        root.dataset.page = String(page);
        for (const tab of buttons)
            tab.setAttribute(
                'aria-pressed',
                String(tab.dataset.vaultTab === type),
            );
        prev.disabled = page === 0;
        next.disabled = page >= count - 1;
        pages.hidden = count < 2;
        pages.querySelector('span')!.textContent = page + 1 + ' / ' + count;
        grid.replaceChildren();
        feedback.textContent = '';
        details.textContent = deposit
            ? '点选装备预览。穿戴中的装备需先卸下。'
            : '取出后放入当前角色背包，不会自动穿戴。';
        if (!items.length) {
            grid.innerHTML =
                '<div class="vault-empty"><img src="client/assets/icons/' +
                (deposit ? 'bag' : 'shield') +
                '.svg" alt="">' +
                (deposit
                    ? '背包里还没有闲置装备'
                    : '仓库还是空的，先从背包存入装备') +
                '</div>';
        }
        for (const p of items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)) {
            const cell = document.createElement('button');
            const protectedItem = deposit && !!depositIssue(b, p);
            cell.style.setProperty('--quality', COLORS[p.quality]);
            cell.dataset.vaultId = String(p.id);
            cell.dataset.vaultReady = String(!issue(p));
            cell.setAttribute('aria-pressed', 'false');
            cell.setAttribute(
                'aria-label',
                GEAR.qualities[p.quality] +
                    ' ' +
                    title(p) +
                    (protectedItem ? ' 已保护' : ''),
            );
            cell.innerHTML =
                icon(p) +
                '<span>' +
                GEAR.qualities[p.quality] +
                '</span>' +
                (p.plus ? '<strong>+' + p.plus + '</strong>' : '') +
                (protectedItem
                    ? '<img class="vault-protected" alt="" src="client/assets/icons/shield.svg">'
                    : '');
            cell.onclick = () => {
                feedback.textContent = '';
                grid.querySelector('[aria-pressed=true]')?.setAttribute(
                    'aria-pressed',
                    'false',
                );
                cell.setAttribute('aria-pressed', 'true');
                preview(p);
            };
            grid.append(cell);
        }
    }
    function preview(p: Piece) {
        const stats = pieceStats(p);
        const desc = GEAR.affixes
            .filter((key) => stats[key])
            .map((key) => GEAR.labels[key] + ' +' + stats[key])
            .join('　');
        const reason = issue(p);
        const deposit = type === 'deposit';
        const cmd: VaultCommand = {
            type,
            id: p.id,
            revision: v.revision,
            preview: vaultPreview(p),
        };
        details.innerHTML = `<strong>${GEAR.qualities[p.quality]} · ${title(p)}　Lv.${p.level}</strong>
            <div>${desc}</div>
            <div>${p.enchant ? '附魔 · ' + GEAR.cards[p.enchant].name : '未附魔'}　强化 +${p.plus}${p.recover?' · 可恢复原级':''}${p.locked ? '　已锁定' : ''}</div>
            <div class="vault-route"></div>
            <div class="vault-actions"><button id="vault-cancel">取消</button><button id="vault-confirm">${deposit ? '确认存入' : '确认取出'}</button></div>`;
        const route = details.querySelector<HTMLElement>('.vault-route')!;
        route.classList.toggle('vault-warning', !!reason);
        route.textContent =
            reason ||
            (deposit
                ? b.job + '背包 → 共享仓库'
                : '共享仓库 → ' + b.job + '背包');
        details.querySelector<HTMLButtonElement>('#vault-cancel')!.onclick =
            render;
        const confirm =
            details.querySelector<HTMLButtonElement>('#vault-confirm')!;
        confirm.disabled = !!reason;
        confirm.onclick = () => {
            if (confirm.disabled) return;
            for (const button of root.querySelectorAll('button'))
                button.disabled = true;
            confirm.textContent = '正在转移…';
            submit(cmd);
        };
    }
    render();
    feedback.textContent = message;
}
