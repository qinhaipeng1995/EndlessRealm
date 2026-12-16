import type { PartyLink } from './partyLink.ts';
import { showVault } from './vaultView.ts';

export function openVault(
    panel: HTMLElement,
    link: PartyLink,
    back: () => void,
) {
    function draw(msg = '') {
        if (!link.vault) return;
        showVault(
            panel,
            link.battle,
            link.vault,
            (cmd) => {
                if (link.busy) return draw('前一项操作处理中，请稍后再试');
                link.send(cmd, (error) => {
                    if (link.battle.hp && panel.querySelector('#vault-panel'))
                        draw(
                            error ||
                                (cmd.type === 'deposit'
                                    ? '已存入共享仓库'
                                    : '已取回背包'),
                        );
                });
            },
            back,
            msg,
        );
    }
    draw();
}

export function openWorlds(
    panel: HTMLElement,
    link: PartyLink,
    back: () => void,
    notify: (msg: string) => void,
) {
    const o = link.opts;
    const places = link.places.filter((p) => p.room !== o.room);
    panel.innerHTML = `<form id="worlds">
    <h1>切换世界</h1>
    <p>${o.platform === 'wx' ? '微信' : '抖音'} · 账号 ${o.account} · ${o.job}<br>当前房号 ${o.room}　${o.seat} 号位</p>
    <label>目标房号<input inputmode="numeric" autocomplete="off" id="destination" placeholder="六位数字" maxlength="6"></label>
    <div class="seats">${[1, 2, 3, 4].map((n) => '<button type="button" data-target="' + n + '">' + n + ' 号</button>').join('')}</div>
    ${places.length ? '<small>去过的世界 · 点选恢复原席位</small><div class="routes">' + places.map((p) => '<button type="button" data-room="' + p.room + '">' + p.room + '　' + p.seat + ' 号位 <b>' + (p.lost ? '遗失箱 × ' + p.lost : '选择 ›') + '</b></button>').join('') + '</div>' : ''}
    <small>等级、技能和装备随行。地面掉落与遗失箱留在原世界。联机战斗仍在继续。</small>
    <div role="alert" id="travel-error"></div>
    <button class="go" id="travel">确认切换</button>
    <button type="button" id="travel-back">返回</button></form>`;
    const form = panel.querySelector('form')!,
        field = form.querySelector('input')!,
        error = form.querySelector('#travel-error')!,
        go = form.querySelector<HTMLButtonElement>('#travel')!;
    const buttons = form.querySelectorAll<HTMLButtonElement>('[data-target]');
    let seat = 1;
    function select(n: number) {
        error.textContent = '';
        seat = n;
        for (const b of buttons)
            b.setAttribute(
                'aria-pressed',
                String(Number(b.dataset.target) === n),
            );
    }
    select(1);
    buttons.forEach(
        (b) => (b.onclick = () => select(Number(b.dataset.target))),
    );
    form.querySelectorAll<HTMLButtonElement>('[data-room]').forEach(
        (b, i) =>
            (b.onclick = () => {
                field.value = places[i].room;
                select(places[i].seat);
            }),
    );
    field.oninput = () => {
        field.value = field.value.normalize('NFKC').replace(/\D/g, '');
        select(places.find((p) => p.room === field.value)?.seat ?? seat);
    };
    field.onfocus = () => field.select();
    form.querySelector<HTMLButtonElement>('#travel-back')!.onclick = back;
    form.onsubmit = (e) => {
        e.preventDefault();
        if (go.disabled) return;
        if (link.busy) {
            error.textContent = '前一项操作处理中';
            return;
        }
        if (!/^\d{6}$/.test(field.value) || field.value === o.room) {
            error.textContent = '请输入不同于当前世界的六位房号';
            return;
        }
        go.disabled = true;
        go.textContent = '正在切换…';
        link.send({ type: 'switch', room: field.value, seat }, (msg) => {
            if (!msg) {
                notify('已抵达世界 ' + o.room);
                return;
            }
            go.disabled = false;
            go.textContent = '确认切换';
            error.textContent = msg;
        });
    };
}
