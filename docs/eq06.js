const one = selector => document.querySelector(selector);
const phones = document.querySelectorAll('.phone');
function resize() {
    for (const phone of phones)
        phone.style.transform = 'scale(' + phone.parentElement.getBoundingClientRect().width / 390 + ')';
}
resize();
window.addEventListener('resize', resize);

const notes = {
    story: '三幅独立分镜。可以在地图中点「设为目的地」，再选择「到期消失」查看定位如何结束。',
    90: '所有普通掉落各自计时。地图可以查看剩余时间，战场沿用原有装备信息。',
    15: '只在当前关注的装备旁加一枚琥珀色计时标记，留出角色、受击保护和预警的位置。',
    5: '文字与颜色一起提示，保持静止。站在旁边、背包已满或重复查看地图都不会续时。',
    picked: '假设刚好腾出一格，最后一刻成功拾取。装备只入包一次，原地不再保留副本。',
    expired: '假设仍然满包。地图回到区域信息，移除这件装备的指引。普通掉落在远处静默消失。'
};
const select = one('#select'), cancel = one('#cancel');
function locate(on) {
    select.disabled = on;
    select.textContent = on ? '正在导航' : '设为目的地';
    cancel.disabled = !on;
}
select.onclick = () => locate(true);
cancel.onclick = () => locate(false);
function show(mode) {
    const done = mode === 'expired' || mode === 'picked';
    const picked = mode === 'picked';
    const status = picked ? '已拾取' : '已消失';
    const map = mode === 'story' ? 12 : Number(mode);
    const full = mode === 'story' ? 5 : Number(mode);
    for (const [id, t] of [['map', map], ['full', full]]) {
        one('#' + id).className = 'phone ' + (done ? 'done ' + mode : t <= 5 ? 'urgent' : t <= 15 ? 'warn' : 'calm');
        one('#' + id + 'Time').textContent = done ? status : '剩余 ' + t + ' 秒';
    }
    one('#mapLeft').textContent = done ? '' : '剩 ' + map + ' 秒';
    one('#left').textContent = done ? '' : full + ' 秒';
    one('.note').textContent = done ? '晨风皮甲靴' + status + (picked ? '，已放入背包' : '，未获得材料') : '背包已满，腾出空位再拾取';
    one('.result').textContent = done ? '装备' + status + (select.disabled ? '，已结束导航' : '') : '';
    if (mode === 'story' || done) locate(false);
    one('#details').textContent = notes[mode];
    for (const btn of document.querySelectorAll('[data-mode]'))
        btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
}
for (const btn of document.querySelectorAll('[data-mode]')) btn.onclick = () => show(btn.dataset.mode);
show('story');
