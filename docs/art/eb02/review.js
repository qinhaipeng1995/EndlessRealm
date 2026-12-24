const types = ['近身', '重击', '远程', '精英首领', '冰火', '新招'];
const phases = ['蓄力', '出手', '落点', '收势'];
const galleryTime = [58, 58, 80, -63, -147, -86, 68, 80, 76, 67, 65, 75];
const slider = $('input');
const baseline = $('#old canvas'),
    proposal = $('#draft canvas');
let move = moves[2],
    time = 80,
    mode = 0,
    speed = 1,
    zoom = 1,
    playing = false,
    paused = false,
    frame = 0;
function buttons(where) {
    return [...$(where).querySelectorAll('button')];
}
function pressed(where, index) {
    buttons(where).forEach((btn, n) => btn.setAttribute('aria-pressed', index === n));
}
function populate(where, labels, choose) {
    $(where).replaceChildren(
        ...labels.map((text, i) => {
            const btn = document.createElement('button');
            btn.textContent = text;
            btn.onclick = () => choose(i);
            return btn;
        }),
    );
}
function phaseTimes() {
    return [-move.duration * 0.45 - move.travel * 0.55, move.travel ? -move.travel * 0.42 : -30, 60, 228];
}
function refresh() {
    render(baseline, move, time, mode, false, zoom);
    render(proposal, move, time, mode, true, zoom);
    slider.value = Math.round(time);
    const stage = time < -(move.travel || 75) ? 0 : time < 0 ? 1 : time < 155 ? 2 : 3;
    pressed('#phase', stage);
    $('output').textContent =
        phases[stage] + '　' + (time < 0 ? '结算前 ' : '结算后 ') + Math.abs(Math.round(time)) + ' 毫秒';
}
function stop(resume = false) {
    cancelAnimationFrame(frame);
    playing = false;
    paused = resume && time < 350;
    $('#play').textContent = paused ? '继续' : '重播';
}
function play(from) {
    stop();
    playing = true;
    $('#play').textContent = '暂停';
    const start = performance.now();
    function tick(clock) {
        time = Math.min(350, from + Math.max(0, clock - start) * speed);
        refresh();
        if (time >= 350) stop();
        else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
}
function pick(index) {
    stop();
    move = moves[index];
    const group = Math.floor(index / 2),
        newMove = index >= 10;
    pressed('nav', group);
    populate(
        '#moves',
        moves.slice(group * 2, group * 2 + 2).map((v) => v.title),
        (i) => pick(group * 2 + i),
    );
    pressed('#moves', index % 2);
    $('#num').textContent = 'EB02-0' + (group + 1) + '　/　R1　' + move.actor;
    $('h1').textContent = move.title;
    $('#description').textContent = move.desc;
    $('#old figcaption').textContent = newMove ? 'EB01 预警' : '原特效参照';
    $('#note').textContent = newMove
        ? '两边均为概念稿。左边只看 EB01 预警，右边加上本轮出招效果。两招的范围和时间仍待确认。'
        : '两边共用简化场景。左侧用现版小游戏的出招图层采样，右侧为美术提案。战斗数字仅示意，未改判定。';
    slider.min = -move.duration;
    slider.max = 350;
    time = galleryTime[index];
    refresh();
}
function showGallery() {
    moves.forEach((m, index) => {
        const button = document.createElement('button');
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 390;
        const label = document.createElement('span');
        label.textContent = String(index + 1).padStart(2, '0') + '　' + m.title;
        const framing = [1.9, 1.85, 1.65, 1.42, 1.36, 1.36, 0.87, 0.7, 1.1, 1.53, 1.16, 0.83];
        render(canvas, m, galleryTime[index], 0, true, framing[index], true);
        button.append(canvas, label);
        button.onclick = () => {
            mode = 0;
            pressed('#outcomes', mode);
            pick(index);
            $('.review').scrollIntoView({ block: 'start' });
        };
        $('#gallery').append(button);
    });
}
async function openReview() {
    const assets = [
        'meadow',
        'jelly_faces',
        'creatures',
        'bosses',
        'ranged',
        'region_forms',
        'hero_moves',
        'hero_states',
        'attack',
        'reference',
    ];
    await Promise.all(
        assets.map(async (key) => {
            const image = (images[key] = new Image());
            image.src =
                key === 'attack'
                    ? 'art/eb02/attack_r1.png'
                    : key === 'reference'
                      ? 'art/eb02/reference.png'
                      : '../client/assets/' + key + '.webp';
            await image.decode();
        }),
    );
    populate('nav', types, (i) => pick(i * 2));
    populate('#phase', phases, (i) => {
        stop();
        time = phaseTimes()[i];
        refresh();
    });
    buttons('#outcomes').forEach(
        (btn, n) =>
            (btn.onclick = () => {
                stop();
                mode = n;
                pressed('#outcomes', mode);
                time = move.id === 5 || move.id === 4 ? -40 : 65;
                refresh();
            }),
    );
    $('#zoom').onclick = () => {
        zoom = zoom === 1 ? 1.68 : 1;
        $('#zoom').setAttribute('aria-pressed', zoom !== 1);
        $('#zoom').textContent = zoom === 1 ? '放大看' : '完整画面';
        refresh();
    };
    $('#speed').onclick = () => {
        speed = speed === 1 ? 0.25 : 1;
        $('#speed').textContent = speed + '×';
        if (playing) play(time);
    };
    $('#play').onclick = () => (playing ? stop(true) : play(paused ? time : -move.duration));
    slider.oninput = () => {
        time = Number(slider.value);
        stop(true);
        refresh();
    };
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && playing) stop(true);
    });
    pressed('#outcomes', mode);
    pick(2);
    showGallery();
    document.body.dataset.ready = 'true';
}
openReview().catch((e) => {
    $('#note').textContent = '无法载入审稿素材，请从项目 docs 目录打开本页。';
    console.error(e);
});
