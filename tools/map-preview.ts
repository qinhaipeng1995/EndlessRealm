import { Battle } from '../shared/battle.ts';
import { WorldMap } from '../client/mini/map.ts';
const b = new Battle('剑士', 712);
b.started = true;
b.level = 7;
b.player = { x: 72, y: 377 };
for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++) b.world.explored[i + ',' + j] = true;
b.lost.chests = [{ id: 1, x: 510, y: 455, stones: 9, items: [] }];
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
g.scale(3, 3);
const image = new Image();
const frame = new Image();
const map = new WorldMap(b);
map.start(125, 440, b);
map.start(210, 246, b);
map.move(202, 178);
map.end(202, 178, b);
function paint() {
    map.draw(
        g,
        b,
        image.naturalWidth ? image : undefined,
        frame.naturalWidth ? frame : undefined,
    );
}
image.onload = image.onerror = paint;
image.src = 'client/assets/map_sprites.webp';
frame.onload = frame.onerror = paint;
frame.src = 'client/assets/map_frame.webp';
function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return [
        ((e.clientX - rect.left) * 390) / rect.width,
        ((e.clientY - rect.top) * 693) / rect.height,
    ] as const;
}
canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    const action = map.start(x, y, b);
    if (action === 'close') location.href = 'build/mini/mini-wx.html';
    else if (action === 'camp') map.start(125, 440, b);
    else if (action === 'clear') delete b.world.waypoint;
    else if (action) b.world.waypoint = action.target;
    paint();
};
canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
        map.move(...point(e));
        paint();
    }
};
canvas.onpointerup = (e) => {
    map.end(...point(e), b);
    paint();
};
