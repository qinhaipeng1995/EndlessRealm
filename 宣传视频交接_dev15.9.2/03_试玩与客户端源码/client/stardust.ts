import { makeStudio } from './wardrobeScene.ts';

const studio = makeStudio();
const views = Array.from(document.querySelectorAll('canvas'), (canvas, i) => ({
    g: canvas.getContext('2d')!,
    look: {
        sets: Array(8).fill([-1, 1, 0, 2][i]),
        qualities: Array(8).fill(i ? 5 : 0),
        glow: 0,
    },
}));
const angle = document.querySelector('input')!;
const button = document.querySelector('button')!;
let mage = false;
let last = 0;
function draw(t: number) {
    for (const [i, { g, look }] of views.entries())
        studio?.(
            g,
            mage,
            look,
            (Number(angle.value) * Math.PI) / 180,
            t / 1000,
            i,
        );
}
button.onclick = () => {
    mage = !mage;
    button.textContent = mage ? '查看剑士' : '查看法师';
    draw(last);
};
angle.oninput = () => draw(last);
const mode = document.querySelector<HTMLButtonElement>('#mode')!;
let grades = false;
mode.onclick = () => {
    grades = !grades;
    mode.textContent = grades ? '查看套装' : '比较品质';
    const labels = grades
        ? ['初始', '普通 · 星砂', '史诗 · 星砂', '史诗 · 武器 +15']
        : ['初始', '星砂', '晨风', '青岚'];
    views.forEach(({ g, look }, i) => {
        look.sets.fill(grades ? (i ? 1 : -1) : [-1, 1, 0, 2][i]);
        look.qualities.fill(i && (!grades || i > 1) ? 5 : 0);
        look.glow = grades && i === 3 ? 15 : 0;
        g.canvas.nextElementSibling!.textContent = labels[i];
    });
    draw(last);
};
function tick(t: number) {
    if (t - last > 100) {
        last = t;
        draw(t);
    }
    requestAnimationFrame(tick);
}
if (studio) {
    draw(0);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        requestAnimationFrame(tick);
} else
    document.querySelector('main')!.textContent =
        '立体对比需要 WebGL 2，请开启浏览器硬件加速。';
