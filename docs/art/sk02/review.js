// 仅供 SK02 审图。无战斗入口、网络请求或存档写入。
const $ = (s) => document.getElementById(s);
const skill = [
    [
        'fire',
        '焰刃环',
        0,
        '三簇火舌',
        '火尾分叉',
        '内外双弧',
        '赤金飞火',
        '凤凰双翼',
    ],
    [
        'moon',
        '飞剑轮',
        0,
        '单枚青刃',
        '金边双尾',
        '玉石镶心',
        '三道刃光',
        '双向穿行',
    ],
    [
        'frost',
        '霜锁阵',
        1,
        '薄霜结晶',
        '六棱冰尖',
        '晶瓣分层',
        '棱角折光',
        '冰莲绽放',
    ],
    [
        'bolt',
        '缚雷链',
        1,
        '蓝色电弧',
        '命中闪点',
        '紫电分叉',
        '多段传导',
        '金紫天雷',
    ],
    [
        'wind',
        '流风斩',
        0,
        '青色剑弧',
        '风切碎片',
        '双重锋面',
        '外弧拉长',
        '三层金边',
    ],
    [
        'star',
        '星弹',
        1,
        '金色星核',
        '星尘拖尾',
        '三束流光',
        '星芒扩张',
        '彗星爆裂',
    ],
];
const recipes = [
    ['焚月剑轮', 0, 1, '火环命中后，下一轮月刃带出凤凰火羽。', 'ember'],
    ['寒霜剑域', 2, 1, '冰阵凝出四柄冰剑环身，下一轮月刃命中时减速。', 0],
    ['御雷飞剑', 3, 1, '飞剑沿月刃方向追击，命中后向邻近目标传导雷光。', 1],
    [
        '霜雷莲华',
        2,
        3,
        '冰莲末段绽开，紫雷落入阵心，连接至多三个目标。',
        'lotus',
    ],
    ['天火雷暴', 0, 3, '火环留下火种，雷链击中带火目标时引爆。', 2],
    ['冰火双生', 2, 0, '冰阵与火环在同一目标相遇，冰火双弧交替爆裂。', 3],
];
const icon = (key) =>
    typeof key === 'number'
        ? '<i aria-hidden="true" class="icon stamp" style="background-position:' +
          (key % 2) * 100 +
          '% ' +
          (key > 1 ? 100 : 0) +
          '%"></i>'
        : '<i aria-hidden="true" class="icon" style="background-image:url(art/sk02/' +
          key +
          '.webp)"></i>';
const pos = (v) => [0.12, 50, 99.88][v] + '% center';
const make = (tag, parent, className = '', content = '') => {
    const el = document.createElement(tag);
    el.className = className;
    el.innerHTML = content;
    parent.append(el);
    return el;
};
function button(parent, html, click) {
    const b = make('button', parent, '', html);
    b.onclick = click;
    return b;
}
function choose(parent, i) {
    Array.from(parent.children).forEach((b, j) =>
        b.setAttribute('aria-pressed', String(i === j)),
    );
}
function panel(parent, kind, v, label) {
    const f = make('figure', parent);
    const p = make('div', f, 'phone ' + kind);
    p.style.backgroundPosition = pos(v);
    if (label) make('div', p, 'badge', label);
    return [f, p];
}
function showGrowth(i) {
    choose($('skills'), i);
    const [name, , v, ...labels] = skill[i];
    const pane = $('progression');
    pane.replaceChildren();
    labels.forEach((s, j) => {
        const [f, p] = panel(pane, 'stage', v, j + 1 + ' 级');
        paint.growth(p, name, j + 1);
        make('figcaption', f, '', s);
    });
    pane.scrollLeft = 0;
    choose($('stepper'), 0);
}
skill.forEach(([key, name], i) =>
    button($('skills'), icon(key) + name, () => showGrowth(i)),
);
for (let i = 0; i < 5; i++)
    button($('stepper'), i + 1 + ' 级', () => {
        const box = $('progression');
        box.scrollLeft =
            box.children[i].offsetLeft - box.children[0].offsetLeft;
        choose($('stepper'), i);
    });
$('progression').onscroll = () => {
    const box = $('progression');
    if (box.scrollWidth <= box.clientWidth) return;
    const n =
        box.scrollLeft + box.clientWidth >= box.scrollWidth - 1
            ? 4
            : Math.round(
                  box.scrollLeft /
                      (box.children[1].offsetLeft - box.children[0].offsetLeft),
              );
    choose($('stepper'), n);
};
showGrowth(0);
const components = ['火环', '月轮', '冰阵', '雷链'];
recipes.forEach(([name, a, b, desc, asset], i) => {
    const set = i < 3 ? 'moon' : 'elements';
    const [f] = panel(
        $(set),
        set,
        i % 3,
        components[a] + ' ＋ ' + components[b],
    );
    const caption = make('figcaption', f);
    make('strong', caption, '', icon(asset) + name);
    button(caption, '看合并 ↓', () => {
        selectRecipe(i);
        $('motion').scrollIntoView({ block: 'start' });
        play();
    });
    make('p', caption, '', desc);
    button($('recipes'), icon(asset) + name, () => selectRecipe(i));
});
const quality = [
    ['华丽', '保留外圈火羽和镶石亮面，队友雷链降至 43%。'],
    ['标准 · 推荐', '缩短火尾，收起飞散粒子，队友雷链降至 26%。'],
    ['精简', '保留方向、命中和危险轮廓，队友雷链降至 9%。'],
];
quality.forEach(([title, body], i) => {
    const [f, p] = panel($('quality'), 'stage', 2, title);
    paint.crowd(p, i);
    make('figcaption', f, '', '<p>' + body + '</p>');
});
const pairing = [
    ['当前搭配', '使用中', '可替换', '还差雷链 1 级'],
    ['确认替换', '将停用', '将启用', '还差雷链 1 级'],
    ['替换完成', '可替换', '使用中', '还差雷链 1 级'],
];
// 示例中三招已达 2 级，雷链 1 级。已有一组合招时可先预览换组影响。
pairing.forEach(([title, ...tags], index) => {
    const [f, p] = panel($('pairing'), '', 0);
    p.style.backgroundPosition = '';
    const book = make(
        'div',
        p,
        'book',
        '<div class="row"><h3>合并升级</h3><span>剑士　Lv.10　 ×</span></div><div class="sub">' +
            [
                '三招已达标，选择新的搭配',
                '两组共用月轮，需要替换',
                '搭配已更新，原技能等级保留',
            ][index] +
            '</div>',
    );
    make('div', book, 'pair-tabs', '<b>月轮系</b><b>元素系</b>');
    const order = [0, 1, 2];
    for (const [j, k] of order.entries()) {
        const [name, a, b, , asset] = recipes[k];
        const slot = make(
            'div',
            book,
            'slot' + (j === Number(index > 0) ? ' active' : ''),
        );
        make(
            'div',
            slot,
            'row bar',
            '<div class="pair">' +
                icon(asset) +
                name +
                '</div><span>' +
                tags[j] +
                '</span>',
        );
        const part = (id) =>
            '<div class="pair">' +
            icon(skill[id][0]) +
            components[id] +
            ' ' +
            (id === 3 ? 1 : 2) +
            '</div>';
        make('div', slot, 'row duo', part(a) + '＋' + part(b));
    }
    make(
        'div',
        book,
        'foot',
        '<div class="sub">' +
            [
                '每招只参加一组，最多同时用两组',
                '焚月剑轮 → 寒霜剑域　·　不消耗技能点',
                '火环空闲，雷链再升 1 级可配天火雷暴',
            ][index] +
            '</div><div class="row">' +
            (index === 1 ? '<div class="cta cancel">取消</div>' : '') +
            '<div class="cta">' +
            ['预览寒霜剑域', '确认替换', '返回图鉴'][index] +
            '</div></div>',
    );
    make(
        'figcaption',
        f,
        '',
        '<strong>' +
            title +
            '</strong><p>' +
            [
                '只展示与月轮有关的三组。未解锁的组合标出差几级。',
                '共用月轮时，先列出将停用和启用的合招。允许取消。',
                '确认后显示新搭配。联机未确认时维持原组，不提前播成功。',
            ][index] +
            '</p>',
    );
});
const g = paint.surface($('movie'));
const images = new Map();
for (const key of [
    'fire',
    'moon',
    'bolt',
    'frost',
    'ember',
    'lotus',
    'seals',
]) {
    const img = new Image();
    images.set(key, img);
    img.src = 'art/sk02/' + (key === 'seals' ? 'seals_r1.png' : key + '.webp');
}
const ready = Promise.all([...images.values()].map((img) => img.decode()));
let active = 0,
    raf = 0,
    playing = false,
    slow = false,
    sound = false,
    audio,
    now = 440;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
function tile(key, x, y, size, rot = 0) {
    const multi = typeof key === 'number',
        img = images.get(multi ? 'seals' : key);
    if (!img.naturalWidth || size < 1) return;
    const s = img.naturalWidth / (multi ? 2 : 1);
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.beginPath();
    g.roundRect(-size / 2, -size / 2, size, size, size * 0.24);
    g.fillStyle = '#092e40';
    g.shadowBlur = 14;
    g.shadowColor = '#f7a31a';
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#ffdd85';
    g.lineWidth = 4;
    g.stroke();
    g.clip();
    g.drawImage(
        img,
        multi ? (key % 2) * s : 0,
        multi ? Math.floor(key / 2) * s : 0,
        s,
        s,
        -size / 2,
        -size / 2,
        size,
        size,
    );
    g.restore();
}
function draw(ms) {
    now = ms;
    $('clock').textContent = ms + ' ms';
    $('time').value = ms;
    const [name, a, b, , result] = recipes[active];
    g.clearRect(0, 0, 390, 693);
    const join = ease(clamp(ms / 220)),
        burst = clamp((ms - 180) / 340),
        arrive = ease(clamp((ms - 600) / 200));
    const y = 185;
    if (ms < 235) {
        for (const side of [-1, 1]) {
            const x = 195 + side * 112 * (1 - join);
            const z = y + 65 * (1 - join) - 32 * Math.sin(Math.PI * join);
            g.save();
            g.globalAlpha = clamp((235 - ms) / 40);
            paint.light(g, x, z, 66, '#ffbe45ad');
            for (let j = 1; j <= 4; j++)
                paint.spark(
                    g,
                    x + side * j * 13 * join,
                    z + j * 4,
                    8 - j,
                    '#fff6a3',
                );
            tile(
                skill[side < 0 ? a : b][0],
                x,
                z,
                59 - join * 18,
                side * (1 - join) * 0.2,
            );
            g.restore();
        }
    }
    if (ms >= 180 && ms < 580) {
        g.save();
        g.globalAlpha = Math.sin(Math.PI * Math.sqrt(burst));
        paint.light(g, 195, y, 134, '#ffc113fd');
        paint.light(g, 195, y, 85, '#fffce4fe');
        for (let j = 0; j < 24; j++) {
            const angle = (j * Math.PI) / 12;
            const r = (60 + ((j * 37) % 73)) * Math.sqrt(burst);
            const x = 195 + Math.cos(angle) * r * 1.23,
                z = y + Math.sin(angle) * r * 0.72;
            paint.spark(
                g,
                x,
                z,
                ((j % 3) + 1) * 4,
                j % 2 ? '#fffacc' : '#ffd11a',
            );
        }
        g.strokeStyle = '#fff1a9';
        g.lineWidth = 2.2;
        g.beginPath();
        g.ellipse(
            195,
            y,
            Math.sqrt(burst) * 143,
            Math.sqrt(burst) * 88,
            0,
            0,
            2 * Math.PI,
        );
        g.stroke();
        g.restore();
    }
    if (ms >= 220) {
        const p = clamp((ms - 220) / 135),
            scale = 1 - Math.pow(1 - p, 3) * Math.cos(p * 6.28);
        const fade = 1 - ease(clamp((ms - 568) / 90));
        g.save();
        g.globalAlpha = clamp((ms - 260) / 70) * fade;
        const fill = gradText();
        paint.text(g, 195, 265 + 8 * (1 - p), name, 34, fill, '#653312');
        paint.text(g, 195, 295, '合并成功  ·  一阶', 16, '#fff9d7', '#21403b');
        for (let i = 0; i < 5; i++) {
            const t = ms / 480 + i * 2.4;
            paint.spark(g, 195 + Math.cos(t) * 83, y + Math.sin(t) * 49, 6 + i);
        }
        g.restore();
        if (arrive > 0.56) {
            g.save();
            g.globalAlpha = (arrive - 0.56) / 0.44;
            g.fillStyle = '#0b3a41ed';
            g.beginPath();
            g.roundRect(134, 574, 229, 69, 20);
            g.fill();
            paint.text(g, 220, 600, name + ' · 一阶', 16, '#ffeb99', '#0d3b44');
            paint.text(g, 220, 624, '已合并', 13, '#ffffff', '#0d3b44');
            g.restore();
        }
        const px = 195 + 131 * arrive + 51 * Math.sin(arrive * Math.PI);
        const py = y + 423 * arrive;
        paint.light(g, px, py, 77 - 33 * arrive, '#ffd76ab5');
        tile(result, px, py, (84 - 38 * arrive) * scale);
    }
}
function gradText() {
    const c = g.createLinearGradient(0, 247, 0, 283);
    c.addColorStop(0, '#fffde0');
    c.addColorStop(0.45, '#fff59d');
    c.addColorStop(1, '#ffac19');
    return c;
}
function stop() {
    cancelAnimationFrame(raf);
    playing = false;
    $('play').textContent = now === 800 ? '重播' : '播放';
}
function selectRecipe(i) {
    stop();
    active = i;
    paused = false;
    $('play').textContent = '播放';
    choose($('recipes'), i);
    $('movie').style.backgroundPosition = pos(i < 3 ? 0 : 1);
    draw(440);
}
function chime() {
    if (!audio || !sound) return;
    for (const [delay, hz] of [
        [0, 659.25],
        [0.064, 987.77],
    ]) {
        const t = audio.currentTime + delay,
            o = audio.createOscillator(),
            v = audio.createGain();
        o.frequency.value = hz;
        v.gain.setValueAtTime(0.001, t);
        v.gain.exponentialRampToValueAtTime(0.056, t + 0.01);
        v.gain.exponentialRampToValueAtTime(0.001, t + 0.29);
        o.connect(v).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.3);
    }
}
function play(from = 0) {
    stop();
    playing = true;
    $('play').textContent = '暂停';
    const start = performance.now();
    let rung = from >= 220;
    function frame(t) {
        const time = Math.round(
            Math.min(800, from + Math.max(0, t - start) * (slow ? 0.25 : 1)),
        );
        draw(time);
        if (time >= 220 && !rung) {
            chime();
            rung = true;
        }
        if (time < 800) raf = requestAnimationFrame(frame);
        else stop();
    }
    raf = requestAnimationFrame(frame);
}
let paused = false;
$('play').onclick = () => {
    if (playing) {
        stop();
        paused = true;
        $('play').textContent = '继续';
    } else {
        play(paused && now < 800 ? now : 0);
        paused = false;
    }
};
$('slow').onclick = () => {
    slow = !slow;
    $('slow').setAttribute('aria-pressed', String(slow));
    if (playing) play(now);
};
$('sound').onclick = () => {
    if (!window.AudioContext) {
        $('sound').textContent = '浏览器未支持';
        return;
    }
    audio ??= new AudioContext();
    audio.resume();
    sound = !sound;
    $('sound').textContent = sound ? '音效开' : '音效关';
    $('sound').setAttribute('aria-pressed', String(sound));
};
function seek(t) {
    stop();
    paused = false;
    draw(t);
    $('play').textContent = t === 800 ? '重播' : '播放';
}
$('time').oninput = (e) => seek(+e.target.value);
for (const [t, word] of [
    [0, '起手'],
    [205, '相合'],
    [440, '成形'],
    [730, '收回'],
    [800, '完成'],
])
    button($('marks'), word, () => seek(t));
selectRecipe(0);
ready.then(() => {
    draw(now);
    document.body.dataset.ready = 'true';
});
