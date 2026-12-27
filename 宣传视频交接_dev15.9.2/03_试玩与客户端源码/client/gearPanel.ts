import { wardrobe } from './outfit.ts';
import { JADE_ORDER, wardrobeCell } from './wardrobeItems.ts';
import { isUpgrade } from './gearUpgrade.ts';
import {
    gearPreview,
    batchPreview,
    type GearCommand,
} from '../shared/partyActions.ts';
import { GEAR as C } from '../configs/equipment.ts';
import {
    bagSize,
    gearStats,
    pieceName,
    jobIcon,
    jobName,
    isMage,
    pieceStats,
    quote,
    transact,
    salvagePreview,
    salvageBatch,
    type GearState,
    type Piece,
    type Action,
    type Stat,
} from '../shared/equipment.ts';

const icon = (name: string) =>
    '<img alt="" src="client/assets/icons/' + name + '.svg">';
const SET_PREFIX = ['', 'star_', 'jade_'];
export function gearIcon(p: Piece, job: string) {
    return (SET_PREFIX[p.set] ?? '') + jobIcon(p.slot, job);
}
const quality = [
    '#a8baba',
    '#68c38e',
    '#52b4fc',
    '#bf89f9',
    '#ff9e51',
    '#f9d13d',
];
const labels = {
    lock: '锁定',
    enhance: '强化',
    enchant: '附魔',
    inherit: '继承',
    salvage: '分解',
    reroll: '重铸',
    toggle: '穿戴',
};

function detail(p: Piece) {
    const stats = pieceStats(p);
    return C.affixes
        .filter((k) => stats[k])
        .map((k) => C.labels[k] + ' +' + stats[k])
        .join('　');
}
function enchantPicker(p: Piece, s: GearState, choice?: Stat) {
    const line = (key: Stat) =>
        C.labels[key] + ' +' + C.units[key] * C.cardPower;
    const options = C.affixes
        .map((key) => {
            const card = C.cards[key];
            const active = key === p.enchant;
            return (
                '<button data-card="' +
                key +
                '" aria-pressed="' +
                (choice === key) +
                '" ' +
                (active || !s.cards[key] ? 'disabled' : '') +
                '>' +
                icon(card.icon) +
                '<span>' +
                card.name +
                '<small>' +
                line(key) +
                '</small></span><span>' +
                (active ? '当前' : '× ' + s.cards[key]) +
                '</span></button>'
            );
        })
        .join('');
    const preview = choice
        ? (p.enchant ? line(p.enchant) : '未附魔') +
          ' → ' +
          line(choice) +
          '<br>' +
          (p.enchant ? '旧附魔会被覆盖，卡片不返还<br>' : '') +
          C.cards[choice].name +
          ' × 1 · '
        : '首领必掉附魔卡，普通怪也有机会掉落<br>';
    return '<div class="gear-cards">' + options + '</div>' + preview;
}
function describe(p: Piece, action: Action, s: GearState, card?: Stat) {
    const { cost, stones, odds } = quote(p, action);
    const price = [cost ? cost + ' 金币' : '', stones ? stones + ' 强化石' : '']
        .filter(Boolean)
        .join(' · ');
    switch (action) {
        case 'enhance': {
            const key = C.main[p.slot];
            return (
                C.labels[key] +
                ' ' +
                pieceStats(p)[key] +
                ' → ' +
                pieceStats({ ...p, plus: p.plus + 1 })[key] +
                '<br>成功率 ' +
                odds / 100 +
                '%　保底 ' +
                p.fail +
                '/' +
                C.pity +
                '<br>失败不毁装，保底满后下次必成<br>' +
                price
            );
        }
        case 'salvage':
            return (
                '将永久失去这件装备及强化、附魔<br>获得强化石 × ' +
                (p.quality + 1)
            );
        case 'enchant':
            return enchantPicker(p, s, card) + price;
        case 'reroll':
            return '随机替换普通词条，保留基础属性和附魔<br>' + price;
        case 'inherit': {
            const from = s.items.find((i) => i.id === s.worn[p.slot]);
            return from
                ? '将穿戴中的「' +
                      pieceName(from) +
                      '」的强化、保底及附魔转移至所选装备，原装备失去对应效果'
                : '无可继承装备';
        }
        default:
            return '';
    }
}

// 总数复用结算逻辑。明细与 shared/equipment.ts 的各档数值由边界测试核对。
const SET_EFFECTS = [
    ['attack', 4],
    ['hp', 30],
    ['defense', 15],
] as const;
export function outfitPreview(state: GearState, p: Piece) {
    const worn = state.worn.slice();
    const removing = worn[p.slot] === p.id;
    worn[p.slot] = removing ? 0 : p.id;
    const count = (ids: number[], set: number) =>
        state.items.filter((i) => i.set === set && ids[i.slot] === i.id).length;
    const sets = C.sets.map((name, set) => {
        const before = count(state.worn, set),
            after = count(worn, set);
        const tiers = C.setBonus.map((needed, index) => {
            const [key, value] = SET_EFFECTS[index];
            const active = before >= needed,
                future = after >= needed;
            return { needed, key, value, active, future };
        });
        return { name, before, after, tiers };
    });
    return {
        sets,
        removing,
        blocked: removing && bagSize(state) >= C.capacity,
        before: gearStats(state),
        after: gearStats({ ...state, worn }),
    };
}
type Outfit = ReturnType<typeof outfitPreview>;
function outfitStrip(o: Outfit) {
    return (
        '<button class="gear-bonus" data-cmd="sets" aria-haspopup="dialog"><span>装备合计 · ' +
        (o.removing ? '卸下后' : '穿戴后') +
        '</span><span>套装详情 ›</span><div>' +
        C.affixes
            .map(
                (k) =>
                    '<span>' +
                    C.labels[k] +
                    ' ' +
                    o.before[k] +
                    ' → <strong class="' +
                    (o.after[k] > o.before[k]
                        ? 'gear-gain'
                        : o.after[k] < o.before[k]
                          ? 'gear-loss'
                          : '') +
                    '">' +
                    o.after[k] +
                    '</strong></span>',
            )
            .join('') +
        '</div></button>'
    );
}
function outfitDialog(o: Outfit, title: string) {
    const heading = (o.removing ? '卸下' : '穿戴') + '「' + title + '」';
    const rows = C.affixes
        .map((k) => {
            const delta = o.after[k] - o.before[k];
            return (
                '<div>' +
                C.labels[k] +
                '<br>' +
                o.before[k] +
                ' → ' +
                o.after[k] +
                '<br><span class="' +
                (delta > 0 ? 'gear-gain' : delta < 0 ? 'gear-loss' : '') +
                '">' +
                (delta > 0 ? '+' : '') +
                (delta || '不变') +
                '</span></div>'
            );
        })
        .join('');
    const sets = o.sets
        .map(
            (set) =>
                '<div class="gear-set"><strong>' +
                set.name +
                '　' +
                set.before +
                ' → ' +
                set.after +
                ' 件</strong><div>' +
                set.tiers
                    .map((t) => {
                        const status = t.active
                            ? t.future
                                ? '生效'
                                : '失效'
                            : t.future
                              ? '激活'
                              : '未激活';
                        const style = t.future
                            ? 'gear-gain'
                            : t.active
                              ? 'gear-loss'
                              : '';
                        return (
                            '<span class="' +
                            style +
                            '">' +
                            t.needed +
                            '件 · ' +
                            status +
                            '<br>' +
                            C.labels[t.key] +
                            ' +' +
                            t.value +
                            '</span>'
                        );
                    })
                    .join('') +
                '</div></div>',
        )
        .join('');
    return (
        '<div class="gear-confirm"><div role="dialog" aria-modal="true" aria-label="套装详情" class="gear-sets"><strong>' +
        heading +
        '</strong><div>装备总加成 · 已计入套装效果</div><div class="gear-totals">' +
        rows +
        '</div>' +
        sets +
        (o.blocked
            ? '<div class="gear-loss">背包已满，腾出一格后才能卸下</div>'
            : '') +
        '<div class="gear-actions"><button data-cmd="cancel">返回装备</button></div></div></div>'
    );
}

export function showGear(
    panel: HTMLElement,
    state: GearState,
    level: number,
    onChange: () => boolean,
    close: () => void,
    job = '剑士',
    remote?: (
        cmd: GearCommand,
        done: (state: GearState, error?: string) => void,
    ) => void,
    recent?: {
        focus: number;
        ids: ReadonlySet<number>;
        read: (id: number) => void;
    },
    navigation = { label: '返回战斗', button: '‹', title: '角色装备' },
) {
    const root = document.createElement('div');
    root.className = 'gear-box';
    panel.replaceChildren(root);
    let pending = false,
        more = false,
        guardUntil = 0,
        flash = -1;
    let selected = recent?.focus || state.worn[0] || state.items[0]?.id;
    let expanded = !!recent?.focus || bagSize(state) <= 1;
    let filter = '全部';
    const categories = ['全部', '武器', '防具', '首饰', '可提升', '品质'];
    function visibleItems() {
        const list = state.items.filter((piece) => {
            if (state.worn.includes(piece.id)) return false;
            if (filter === '武器') return piece.slot === 0;
            if (filter === '防具') return piece.slot >= 1 && piece.slot <= 4;
            if (filter === '首饰') return piece.slot >= 5;
            if (filter === '可提升') return isUpgrade(state, piece);
            return true;
        });
        return list.sort(
            (a, b) =>
                (filter === '品质' ? b.quality - a.quality : 0) || b.id - a.id,
        );
    }
    let page = recent
        ? Math.max(
              0,
              Math.floor(
                  visibleItems().findIndex((p) => p.id === selected) / 15,
              ),
          )
        : 0;
    let confirmation: Action | null = null;
    let notice = '';
    let bulk = false;
    let showSets = false;
    let card: Stat | undefined;
    const mage = isMage(job);
    const title = (p: Piece) => jobName(pieceName(p), job);
    function render() {
        root.classList.toggle('overview', !expanded);
        const safe = salvagePreview(state);
        const revision = state.revision;
        const bag = visibleItems();
        const pages = Math.max(1, Math.ceil(bag.length / 15));
        page = Math.min(page, pages - 1);
        const current =
            state.items.find((p) => p.id === selected) ?? state.items[0];
        selected = current?.id;
        if (expanded && selected) recent?.read(selected);
        const outfit = current && outfitPreview(state, current);
        function slot(p?: Piece, i?: number) {
            if (!p)
                return (
                    '<div class="gear-empty">' +
                    (i === undefined ? '' : C.slots[i]) +
                    '</div>'
                );
            const cell = wardrobeCell(p, mage);
            return (
                '<button class="gear-item' +
                (i === flash ? ' equipped' : '') +
                (p.quality >= 3 ? ' gleam' : '') +
                '" data-id="' +
                p.id +
                '" aria-label="' +
                title(p) +
                ' ' +
                C.slots[p.slot] +
                '" style="--q:' +
                quality[p.quality] +
                '" aria-pressed="' +
                (expanded && p.id === selected) +
                '">' +
                '<i class="wardrobe-item" style="background-position:' +
                (cell % 5) * 25 +
                '% ' +
                Math.floor(cell / 5) * 20 +
                '%"></i>' +
                (i === undefined && isUpgrade(state, p)
                    ? '<b class="gear-up">↑</b>'
                    : '') +
                (recent?.ids.has(p.id)
                    ? '<em class="fresh-piece">新</em>'
                    : '') +
                (p.locked
                    ? '<span class="gear-padlock" aria-label="已锁定"></span>'
                    : '') +
                '<span>' +
                (p.plus ? '+' + p.plus : '') +
                '</span></button>'
            );
        }
        const wear = JADE_ORDER.map((i) =>
            slot(
                state.items.find((p) => p.id === state.worn[i]),
                i,
            ),
        );
        const shown = bag.slice(page * 15, page * 15 + 15);
        const resource =
            icon('coin') + state.gold + icon('stone') + state.stones;
        root.innerHTML =
            '<header><button data-cmd="back"></button><strong></strong><span>' +
            resource +
            '</span></header>' +
            '<div class="gear-stage"><div>' +
            wear.slice(0, 4).join('') +
            '</div><div class="gear-model">' +
            '<button type="button" class="wear-mode">立体</button>' +
            '<button class="wear-toggle" type="button"><canvas width="444" height="444"></canvas><span class="wear-label"></span></button>' +
            '<strong>' +
            job +
            '　Lv.' +
            level +
            '</strong></div><div>' +
            wear.slice(4).join('') +
            '</div></div>' +
            (expanded && outfit ? outfitStrip(outfit) : '') +
            '<button class="wardrobe-totals" data-cmd="totals">' +
            C.affixes
                .map(
                    (key, i) =>
                        '<span>' +
                        icon(['sword', 'shield', 'heart'][i]) +
                        C.labels[key] +
                        ' ' +
                        (outfit?.before[key] ?? 0) +
                        '</span>',
                )
                .join('') +
            '</button>' +
            '<div class="gear-nav"><strong>背包 ' +
            bagSize(state) +
            '/' +
            C.capacity +
            '</strong>' +
            '<label class="gear-picker"><select aria-label="筛选或排序装备">' +
            categories
                .map(
                    (name) =>
                        '<option value="' + name + '">' + name + '</option>',
                )
                .join('') +
            '</select>' +
            (!expanded && filter === '全部' ? '<span>整理</span>' : '') +
            '</label>' +
            (safe.length >= 2 && (filter === '全部' || filter === '品质')
                ? '<button data-cmd="bulk">批量分解</button>'
                : '') +
            (pages > 1
                ? '<button data-cmd="previous">‹</button>' +
                  (page + 1) +
                  '/' +
                  pages +
                  '<button data-cmd="next">›</button>'
                : '') +
            '</div>' +
            '<div class="gear-grid">' +
            Array.from({ length: 15 }, (_, i) => slot(shown[i])).join('') +
            '</div><div class="wardrobe-tip">点选装备查看详情 · 横拖角色转身</div>';
        if (!bag.length)
            root.querySelector<HTMLElement>('.gear-grid')!.dataset.empty =
                filter === '可提升'
                    ? '暂无全身属性只升不降的装备'
                    : '暂无可选装备';
        const back = root.querySelector<HTMLButtonElement>('header button')!;
        back.setAttribute('aria-label', navigation.label);
        back.textContent = navigation.button;
        back.classList.toggle('jade-back', navigation.button === '‹');
        root.querySelector('header strong')!.textContent = navigation.title;
        const picker = root.querySelector('select')!;
        picker.value = filter;
        picker.disabled = pending;
        picker.onchange = () => {
            if (pending) {
                picker.value = filter;
                return;
            }
            filter = picker.value;
            page = 0;
            more = false;
            notice = '';
            selected =
                visibleItems()[0]?.id ?? state.worn.find(Boolean) ?? selected;
            render();
        };
        wardrobe(
            root.querySelector<HTMLCanvasElement>('.gear-model canvas')!,
            state,
            mage,
            current,
        );
        if (!current || !outfit) {
            root.querySelector<HTMLButtonElement>(
                '[data-cmd="back"]',
            )!.onclick = close;
            return;
        }
        const p = current,
            worn = state.worn[p.slot] === p.id;
        const from = state.items.find((i) => i.id === state.worn[p.slot]);
        const changed = outfit.sets
            .flatMap((set) =>
                set.tiers
                    .filter((t) => t.active !== t.future)
                    .map(
                        (t) =>
                            set.name +
                            t.needed +
                            '件' +
                            (t.future ? '激活' : '失效'),
                    ),
            )
            .join(' · ');
        const selectedSet = outfit.sets[p.set];
        const actions: Action[] = [
            'toggle',
            'enhance',
            'enchant',
            'reroll',
            'inherit',
            'salvage',
        ];
        const options = actions.filter(
            (a) =>
                level >= C.unlock[a] &&
                (a !== 'inherit' ||
                    (!worn &&
                        from &&
                        (from.plus || from.enchant || from.fail) &&
                        !p.plus &&
                        !p.enchant &&
                        !p.fail)) &&
                (a !== 'salvage' || (!worn && p.id !== 1 && !p.locked)) &&
                (a !== 'enhance' || p.plus < C.enhanceOdds.length),
        );
        if (options.length < 2) more = false;
        const status =
            notice ||
            (from && !worn
                ? '当前 · ' + title(from) + '　' + detail(from)
                : '');
        root.insertAdjacentHTML(
            'beforeend',
            '<div class="gear-detail"><strong>' +
                title(p) +
                '</strong>' +
                (p.id !== 1
                    ? '<button data-action="lock" aria-pressed="' +
                      !!p.locked +
                      '">' +
                      (p.locked ? '解锁' : '锁定') +
                      '</button>'
                    : '') +
                '　' +
                C.qualities[p.quality] +
                ' · ' +
                C.slots[p.slot] +
                (worn ? ' · 已穿戴' : '') +
                '<div>' +
                detail(p) +
                (p.enchant ? '　附魔 · ' + C.labels[p.enchant] : '') +
                '</div><small role="status">' +
                status +
                '</small><small class="gear-change">' +
                (outfit.blocked
                    ? '背包已满，腾出一格后才能卸下'
                    : changed ||
                      selectedSet.name +
                          '套装 ' +
                          selectedSet.before +
                          ' → ' +
                          selectedSet.after +
                          ' 件') +
                '</small></div>' +
                '<div class="gear-actions' +
                (more ? ' gear-more' : '') +
                '">' +
                options
                    .filter((a) => (more ? a !== 'toggle' : a === 'toggle'))
                    .map(
                        (a) =>
                            '<button data-action="' +
                            a +
                            (a === 'toggle' && outfit.blocked
                                ? '" disabled>'
                                : '">') +
                            (a === 'toggle'
                                ? worn
                                    ? '卸下'
                                    : from
                                      ? '替换'
                                      : '穿戴'
                                : labels[a]) +
                            '</button>',
                    )
                    .join('') +
                (options.length > 1
                    ? '<button data-cmd="more">' +
                      (more ? '收起' : '更多') +
                      '</button>'
                    : '') +
                '</div>',
        );
        flash = -1;
        if (confirmation)
            root.insertAdjacentHTML(
                'beforeend',
                '<div class="gear-confirm"><div><strong>' +
                    labels[confirmation] +
                    ' · ' +
                    title(p) +
                    '</strong><div>' +
                    jobName(describe(p, confirmation, state, card), job) +
                    '</div><div class="gear-actions"><button data-cmd="apply" ' +
                    (confirmation === 'enchant' && !card ? 'disabled' : '') +
                    '>确认' +
                    labels[confirmation] +
                    '</button><button data-cmd="cancel">取消</button></div></div></div>',
            );
        if (bulk) {
            const stones = safe.reduce((n, p) => n + p.quality + 1, 0);
            root.insertAdjacentHTML(
                'beforeend',
                '<div class="gear-confirm"><div><strong>分解 ' +
                    safe.length +
                    ' 件 · 强化石 +' +
                    stones +
                    '</strong><div>仅未穿戴的普通和精良装备<br>保留锁定、有强化、保底或附魔的物品</div><div class="gear-list">' +
                    safe
                        .map(
                            (q) =>
                                C.qualities[q.quality] +
                                ' · ' +
                                title(q) +
                                '　' +
                                detail(q),
                        )
                        .join('<br>') +
                    '</div><div>分解后不能恢复</div><div class="gear-actions"><button data-cmd="recycle">确认分解</button><button data-cmd="cancel">取消</button></div></div></div>',
            );
        }
        if (showSets)
            root.insertAdjacentHTML(
                'beforeend',
                outfitDialog(outfit, title(p)),
            );
        if (confirmation || bulk || showSets) {
            root.scrollTop = 0;
            for (const child of root.children)
                if (
                    child instanceof HTMLElement &&
                    !child.classList.contains('gear-confirm')
                )
                    child.inert = true;
            root.querySelector<HTMLButtonElement>(
                '[data-cmd="cancel"]',
            )?.focus();
        }
        function sendGear(cmd: GearCommand) {
            pending = true;
            root.setAttribute('aria-busy', 'true');
            remote!(cmd, (snapshot, error) => {
                pending = false;
                root.removeAttribute('aria-busy');
                state = snapshot;
                confirmation = null;
                card = undefined;
                bulk = false;
                notice = error || '装备已更新';
                if (cmd.type === 'batch') expanded = true;
                if (!error && cmd.type === 'gear' && cmd.verb === 'toggle')
                    success();
                render();
            });
        }
        function success() {
            guardUntil = Date.now() + 450;
            more = false;
            flash = p.slot;
            const change = C.affixes
                .map((k) => {
                    const diff = outfit!.after[k] - outfit!.before[k];
                    return diff
                        ? C.labels[k] + (diff > 0 ? ' +' : ' ') + diff
                        : '';
                })
                .filter(Boolean)
                .join(' · ');
            notice =
                (state.worn[p.slot] === p.id ? '穿戴成功' : '已卸下') +
                (change ? ' · ' + change : '');
        }
        function commit(before: GearState) {
            if (onChange()) return true;
            Object.assign(state, before);
            notice = '保存失败，未应用本次操作';
            return false;
        }
        root.onclick = (e) => {
            const button = (e.target as HTMLElement).closest('button');
            if (!button) return;
            const { cmd, id, action } = button.dataset;
            if (button.dataset.card && confirmation === 'enchant') {
                card = button.dataset.card as Stat;
                render();
                return;
            }
            if (cmd === 'back') {
                close();
                return;
            }
            if (pending || (action === 'toggle' && Date.now() < guardUntil))
                return;
            notice = '';
            if (cmd === 'more') more = !more;
            if (id || cmd === 'next' || cmd === 'previous') more = false;
            if (cmd === 'sets' || cmd === 'totals') showSets = true;
            if (cmd === 'next') page = (page + 1) % pages;
            if (cmd === 'previous') page = (page + pages - 1) % pages;
            if (cmd === 'next' || cmd === 'previous')
                selected = bag[page * 15].id;
            if (id) {
                expanded = !expanded || selected !== Number(id);
                selected = Number(id);
            }
            if (cmd === 'cancel') {
                showSets = false;
                confirmation = null;
                card = undefined;
                bulk = false;
            }
            if (cmd === 'bulk') bulk = true;
            if (cmd === 'recycle' && bulk) {
                if (remote) {
                    sendGear({ type: 'batch', preview: batchPreview(state) });
                    return;
                }
                const before = structuredClone(state);
                const count = salvageBatch(state, level, revision);
                notice = '已分解 ' + count + ' 件装备';
                expanded = true;
                bulk = false;
                if (count) commit(before);
            }
            if (
                action === 'toggle' ||
                action === 'lock' ||
                (cmd === 'apply' && confirmation)
            ) {
                if (remote) {
                    sendGear({
                        type: 'gear',
                        verb:
                            action === 'lock' || action === 'toggle'
                                ? action
                                : confirmation!,
                        id: p.id,
                        preview: gearPreview(state, p.id),
                        card,
                    });
                    return;
                }
                const before = structuredClone(state);
                const result = transact(
                    state,
                    level,
                    revision,
                    p.id,
                    action === 'toggle' || action === 'lock'
                        ? action
                        : confirmation!,
                    Math.random,
                    card,
                );
                notice = result.message;
                confirmation = null;
                card = undefined;
                if (result.ok && commit(before) && action === 'toggle')
                    success();
            } else if (action) confirmation = action as Action;
            render();
        };
    }
    render();
}
