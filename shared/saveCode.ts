// 跨端存档码：网页版与小游戏共用。内容为 UTF-8 JSON 的 base64url，附加 FNV-1a 校验。
export const SAVE_CODE_PREFIX = 'ER1';
export const SAVE_CODE_APP = 'endless-realm';
export const SAVE_CODE_VERSION = 1;

export type SaveSource = 'web' | 'wx' | 'tt';
export type SaveSnapshot = {
    app: typeof SAVE_CODE_APP;
    v: typeof SAVE_CODE_VERSION;
    source: SaveSource;
    savedAt: number;
    battle: Record<string, unknown>;
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function utf8Bytes(text: string) {
    const out: number[] = [];
    for (let i = 0; i < text.length; ) {
        const cp = text.codePointAt(i)!;
        i += cp > 0xffff ? 2 : 1;
        if (cp < 0x80) out.push(cp);
        else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
        else if (cp < 0x10000)
            out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        else
            out.push(
                0xf0 | (cp >> 18),
                0x80 | ((cp >> 12) & 63),
                0x80 | ((cp >> 6) & 63),
                0x80 | (cp & 63),
            );
    }
    return out;
}

function utf8Text(bytes: number[]) {
    let text = '';
    for (let i = 0; i < bytes.length; ) {
        const b = bytes[i++];
        if (b < 0x80) text += String.fromCharCode(b);
        else if (b >= 0xf0)
            text += String.fromCodePoint(
                ((b & 7) << 18) |
                    ((bytes[i++] & 63) << 12) |
                    ((bytes[i++] & 63) << 6) |
                    (bytes[i++] & 63),
            );
        else if (b >= 0xe0)
            text += String.fromCharCode(
                ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63),
            );
        else
            text += String.fromCharCode(((b & 31) << 6) | (bytes[i++] & 63));
    }
    return text;
}

function base64Url(bytes: number[]) {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i],
            b = bytes[i + 1],
            c = bytes[i + 2];
        out += B64[a >> 2];
        out += B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
        if (b === undefined) break;
        out += B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
        if (c === undefined) break;
        out += B64[c & 63];
    }
    return out;
}

function fromBase64Url(text: string) {
    const bytes: number[] = [];
    let buffer = 0,
        bits = 0;
    for (const ch of text) {
        const value = B64.indexOf(ch);
        if (value < 0) throw Error('存档码包含无效字符');
        buffer = (buffer << 6) | value;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes.push((buffer >> bits) & 0xff);
        }
    }
    return bytes;
}

function checksum(bytes: number[]) {
    let hash = 0x811c9dc5;
    for (const b of bytes) {
        hash ^= b;
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0');
}

export function encodeSaveCode(snapshot: SaveSnapshot) {
    const bytes = utf8Bytes(JSON.stringify(snapshot));
    return [
        SAVE_CODE_PREFIX,
        base64Url(bytes),
        checksum(bytes),
    ].join('.');
}

export type SaveCodeResult =
    | { ok: true; snapshot: SaveSnapshot }
    | { ok: false; error: string };

export function decodeSaveCode(text: string): SaveCodeResult {
    const raw = (text ?? '').trim();
    if (!raw) return { ok: false, error: '存档码为空' };
    const parts = raw.split('.');
    if (parts.length !== 3 || parts[0] !== SAVE_CODE_PREFIX)
        return { ok: false, error: '不是有效的存档码' };
    let bytes: number[];
    try {
        bytes = fromBase64Url(parts[1]);
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
    if (checksum(bytes) !== parts[2].toLowerCase())
        return { ok: false, error: '存档码校验失败，可能复制不完整' };
    let data: unknown;
    try {
        data = JSON.parse(utf8Text(bytes));
    } catch {
        return { ok: false, error: '存档码内容损坏' };
    }
    const snapshot = data as Partial<SaveSnapshot>;
    if (
        !snapshot ||
        snapshot.app !== SAVE_CODE_APP ||
        snapshot.v !== SAVE_CODE_VERSION ||
        (snapshot.source !== 'web' && snapshot.source !== 'wx' && snapshot.source !== 'tt') ||
        !Number.isFinite(snapshot.savedAt) ||
        !snapshot.battle ||
        typeof snapshot.battle !== 'object' ||
        Array.isArray(snapshot.battle) ||
        typeof snapshot.battle.started !== 'boolean'
    )
        return { ok: false, error: '存档码版本或内容不匹配' };
    return { ok: true, snapshot: snapshot as SaveSnapshot };
}

export function saveSnapshot(
    battle: object,
    source: SaveSource,
    savedAt = Date.now(),
): SaveSnapshot {
    return {
        app: SAVE_CODE_APP,
        v: SAVE_CODE_VERSION,
        source,
        savedAt,
        battle: { ...battle, effects: [] } as Record<string, unknown>,
    };
}
