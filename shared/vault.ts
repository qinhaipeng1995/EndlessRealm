import { GEAR } from '../configs/equipment.ts';
import type { Battle } from './battle.ts';
import { bagSize, createGear, pruneSwaps, restoreGear, type Piece } from './equipment.ts';

export const VAULT_CAPACITY = GEAR.capacity;
export type Vault = { revision: number; items: Piece[] };
export type VaultCommand = {
    type: 'deposit' | 'withdraw';
    id: number;
    revision: number;
    preview: string;
};

export function emptyVault(): Vault {
    return { revision: 0, items: [] };
}

export function restoreVault(raw: unknown): Vault {
    if (raw === undefined) return emptyVault();
    const v = raw as Vault;
    if (
        !v ||
        !Number.isSafeInteger(v.revision) ||
        v.revision < 0 ||
        !Array.isArray(v.items) ||
        v.items.length > VAULT_CAPACITY ||
        v.items.some((p) => p?.id === 1)
    )
        throw Error('仓库记录异常');
    const { items } = restoreGear({
        ...createGear(),
        next: VAULT_CAPACITY + 2,
        items: v.items,
    });
    return { revision: v.revision, items };
}

// 独立于 JSON 对象字段顺序。客户端只提交预览，不提交装备实体。
export function vaultPreview(p: Piece): string {
    return JSON.stringify([
        p.id,
        p.uid ?? null,
        p.slot,
        p.set,
        p.quality,
        p.level,
        p.plus,
        p.fail,
        p.affix,
        p.amount,
        p.enchant,
        !!p.locked,
        ...(p.armor ? [p.armor] : []),
    ]);
}

function unavailable(b: Battle) {
    return b.hp > 0 && !b.downMs ? '' : '请先等待救援或复活';
}
export function depositIssue(b: Battle, p: Piece): string {
    const status = unavailable(b);
    if (status) return status;
    if (p.id === 1) return '初始装备不可存入';
    if (b.inventory.worn.includes(p.id)) return '请先卸下已穿戴的装备';
    const actual = b.inventory.items.find((item) => item.id === p.id);
    if (!actual || vaultPreview(actual) !== vaultPreview(p))
        return '背包装备已更新';
    return '';
}

function overlaps(b: Battle, v: Vault) {
    const ids = new Set(
        v.items.map((p) => p.uid).filter((uid) => uid !== undefined),
    );
    const local = new Set<number>();
    const matches = (p: Piece) => {
        if (local.has(p.id) || p.id >= b.inventory.next) return true;
        local.add(p.id);
        if (p.uid === undefined) return false;
        if (ids.has(p.uid)) return true;
        ids.add(p.uid);
        return false;
    };
    if (
        b.inventory.items.some(matches) ||
        b.lost.chests.some((c) => c.items.some(matches))
    )
        return true;
    for (const cell of Object.values(b.drops.cells)) {
        for (const drop of Object.values(cell))
            if (drop.piece && matches(drop.piece)) return true;
    }
    return false;
}

// 调用方在同一事务内持久化角色与仓库。所有校验通过后才移动物品。
export function applyVault(b: Battle, v: Vault, cmd: unknown): string {
    const invalid = '仓库操作无效，请刷新后重试';
    if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd)) return invalid;
    const a = cmd as VaultCommand;
    if (
        (a.type !== 'deposit' && a.type !== 'withdraw') ||
        !Number.isSafeInteger(a.id) ||
        a.id < 1 ||
        !Number.isSafeInteger(a.revision) ||
        typeof a.preview !== 'string'
    )
        return invalid;
    const status = unavailable(b);
    if (status) return status;
    const s = b.inventory;
    if (v.revision !== a.revision) return '仓库已更新，请重新选择';
    try {
        restoreVault(v);
        restoreGear(s);
    } catch {
        return '装备或仓库记录异常';
    }
    if (
        v.revision === Number.MAX_SAFE_INTEGER ||
        s.revision === Number.MAX_SAFE_INTEGER ||
        overlaps(b, v)
    )
        return '资产记录冲突，请重新同步';
    const deposit = a.type === 'deposit';
    const source = deposit ? s.items : v.items;
    const index = source.findIndex((p) => p.id === a.id);
    const piece = source[index];
    if (!piece || vaultPreview(piece) !== a.preview)
        return '装备已更新，请重新选择';
    if (deposit) {
        const issue = depositIssue(b, piece);
        if (issue) return issue;
        if (v.items.length >= VAULT_CAPACITY) return '共享仓库已满';
        let id = 2;
        while (v.items.some((p) => p.id === id)) id++;
        v.items.push({ ...piece, id });
    } else {
        if (bagSize(s) >= GEAR.capacity) return '背包已满，请先整理';
        if (s.next === Number.MAX_SAFE_INTEGER) return '装备编号已达上限';
        // 低等级角色先取出共享装备，也要为第一次掉落保留 1 号。
        if (s.next === 1) s.starterPending = true;
        const id = Math.max(2, s.next);
        s.items.push({ ...piece, id });
        s.next = id + 1;
    }
    source.splice(index, 1);
    if (deposit) pruneSwaps(s);
    s.revision++;
    v.revision++;
    b.checkpoint++;
    return '';
}
