export type Position = { x: number; y: number };
export type WorldState = {
    ground?: {version:number;skip:Record<string,true>};
    danger?: (Position & {r:number})[];
    seed: number;
    explored: Record<string, true>;
    waypoint?: Position & { dropId?: number; pieceId?: number };
    boundCamp?:string;
    spirit?: Position & {until:number;set:number;wave:number;kind?:'king'|'elder'|'queen';away?:boolean;fallback?:boolean};
    nextProtection?: number;
    patrol?: { home: string; stage: number; kills: number };
    completed?: Record<string, true>;
    claimed?: Record<string, true>;
    ruins?: Record<string, number>;
};

export const CHUNK_SIZE = 390;
export const BIOMES = [
    { name: '晨曦谷', color: '#a8db73' },
    { name: '幽暗森林', color: '#41b7a0' },
    { name: '遗忘墓地', color: '#a09bc7' },
    { name: '冰封峡谷', color: '#a0e3fc' },
    { name: '熔岩山脉', color: '#ed8970' },
    { name: '龙骨荒原', color: '#e4bd7c' },
    { name: '无尽深渊', color: '#8771cf' },
] as const;

export function createWorld(
    seed = Math.floor(Math.random() * 0x100000000),
): WorldState {
    return { seed: seed >>> 0, ground:{version:1,skip:{}}, explored: { '0,0': true } };
}
export function centerOf(cx: number, cy: number): Position {
    return { x: 195 + cx * CHUNK_SIZE, y: 345 + cy * CHUNK_SIZE };
}
// 首屏中心位于 (195,345)。向下取整，确保原点以西的区块不与东侧重叠。
function chunkAt(p: Position) {
    return {
        cx: Math.floor(p.x / CHUNK_SIZE),
        cy: Math.floor((p.y - 150) / CHUNK_SIZE),
    };
}
export function terrainHash(seed: number, cx: number, cy: number) {
    let hash =
        (seed ^ Math.imul(cx, 0x9e3779b1) ^ Math.imul(cy, 0x85ebca77)) >>> 0;
    hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
    hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
    return (hash ^ (hash >>> 16)) >>> 0;
}
function dangerForChunk(cx: number, cy: number) {
    return Math.max(1, Math.abs(cx), Math.abs(cy));
}
export function dangerAt(p: Position) {
    const { cx, cy } = chunkAt(p);
    return dangerForChunk(cx, cy);
}
export function regionAt(world: WorldState, p: Position) {
    const { cx, cy } = chunkAt(p);
    const radius = dangerForChunk(cx, cy);
    // 中心九宫格固定。过渡带由种子决定生态，危险级别仅随圈数上升。
    const offset = terrainHash(world.seed, cx, cy) & 1;
    const index =
        radius < 2
            ? 0
            : Math.min(BIOMES.length - 1, Math.floor((radius + offset) / 2));
    return { cx, cy, index, danger: radius, ...BIOMES[index] };
}
export function explore(world: WorldState, p: Position): boolean {
    const { cx, cy } = chunkAt(p);
    const key = cx + ',' + cy;
    if (world.explored[key]) return false;
    world.explored[key] = true;
    return true;
}
