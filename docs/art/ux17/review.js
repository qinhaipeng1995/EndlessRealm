// 仅使用设计样本和项目原图。页面无需网络、游戏服务和存档。
const chapters = [
    [
        'boss',
        '首领登场',
        '皇冠、阶段血条与掉落光柱',
        ['enter', '首领入场', '果冻王从金色光圈现身。可跳过亮相，直接进入战斗。'],
        ['rage', '半血狂暴', '血量越过中线后显示狂暴。地面重砸预警出现时让出屏幕中央。'],
        ['defeat', '击败瞬间', '只短暂停留击破特效，保留移动。光柱表示装备仍在地面。'],
        ['loot', '奖励落地', '回到已有首领结算卡。查看位置不会重新计时或再发一次奖励。'],
    ],
    [
        'gear',
        '装备成长',
        '一眼看清穿戴的收益与代价',
        ['compare', '穿戴前', '用同一套装备试算。星砂剑让星砂套达到四件，攻击和生命同时提高。'],
        ['suit', '套装点亮', '四件效果只点亮一次，换回旧武器将失去 30 点套装生命。'],
        ['forge', '强化成功', '沿用强化概率。演示一次 +4 到 +5 的成功回执，重复点击不扣资源。'],
        ['risk', '负重提醒', '这件重甲会降低移速。保留手动选择，默认不替换，取消后仍穿旧装。'],
        ['heavy', '手动换装', '确认后才更换装备，当前示例只预览负重与移速变化。'],
        ['back', '换回确认', '沿用最近一件旧装保护，恢复前先核对套装和移速。'],
    ],
    [
        'hit',
        '战斗反馈',
        '剑阵、连斩和密集战斗的取舍',
        ['awaken', '御剑领域', '御剑使觉醒高光集中在刃口与两侧。连斩徽章避开首领血条，合招伤害单列。'],
        [
            'impact',
            '命中字样',
            '普通、重击与合招使用不同轮廓。暴击只作字样对照，当前战斗没有独立暴击判定。',
        ],
        [
            'burst',
            '精英击破',
            '精英护甲碎片沿外圈散开，向远离人物的方向飞出。击破演出不影响其他敌人的行动。',
        ],
        ['dense', '密集怪群', '同目标的连续小额命中合计展示，给预警和走位留空间，不改变伤害。'],
        ['danger', '危险让位', '危险优先。收起装饰边光、散点和连斩演出，只保留危险形状、方向及必要数字。'],
    ],
    [
        'retry',
        '倒地复盘',
        '看懂招式，保留原来的续战入口',
        ['loss', '倒地原因', '果冻王重砸命中。原波复活仍是一键操作，点「怎么躲」查看落点与移动方向。'],
        ['dodge', '躲避演示', '圆圈锁定落点后走出实线。箭头只说明本场景的安全方向，不跨过障碍。'],
        ['ready', '回营整备', '查看装备或练习招式，不自动换装。出营后才开始消耗 8 秒保护。'],
        ['ready14', '原波再战', '返回第 14 波，进入原战区野外后重新计时。'],
        ['ready12', '回退再战', '确认后回到第 12 波，第 10 波首领不会重置。'],
        ['report', '续战战报', '同一只首领续战前后都计入本人有效伤害。281 点样本来自独立回归。'],
        ['wave', '普通波回退', '沿用回营再战规则，倒地两次才显示可回退范围，不能越过已击败的首领。'],
        ['confirm', '回退确认', '确认后只改变死亡战区。取消仍可原波重试。'],
    ],
    [
        'atlas',
        '冒险足迹',
        '探索、成就与首领战区导航',
        ['valley', '晨曦谷地图', '初次远行完成后可查看本区探索。点皇冠选中首领战区，不会自动替换旧导航。'],
        ['target', '聚焦首领', '手册入口直接聚焦选中的战区。首领未出场时只显示区内波次。'],
        ['drop', '掉落定位', '定位装备时核对实际地面实例，不替换原有导航。'],
        ['path', '已标记', '确认后可取消，不会移动任何装备。'],
        ['track', '确认替换', '已有遗失箱导航时明确提示。更改路线不移除箱子。'],
        ['marks', '成就图册', '无伤挑战、连斩与套装按当前记录点亮。没有可靠历史数据的项目从新挑战开始。'],
        ['job', '转职提示', '未满足门槛时点开可查看两种方向，满足后仍进入原有选择页。'],
        ['charge', '觉醒提示', '显示等级、转职和能量三项条件，未满时不消耗能量。'],
        ['time', '首领挑战', '预览已击败首领的练习入口。独立计时，不再发正式奖励，不影响波次。'],
        ['team', '队友集合', '只展示共享信号的外观与接收选择，不会发送消息或改变队友路线。'],
    ],
    [
        'event',
        '林间奇遇',
        '自愿参与，可随时离开的旅途支线',
        ['shop', '林间商人', '商人只在安全的路旁出现。点摊位看货，先展示来源与价格，路过不会购买。'],
        ['trade', '确认购买', '核对余额和交易结果。沿用现有商店计价，展示数字为试排示例，没有真实扣款。'],
        ['bought', '交易回执', '只展示一次材料到账，打开其他分镜后可以重新预览。'],
        ['spring', '星光泉', '泉水提供短暂的寻路线索。靠近后主动查看，不直接赠送金币或装备。'],
        ['trial', '限时试炼', '进入独立练习场再开始计时，可中途离开。完成只留下本轮成绩，不改变主线进度。'],
        ['weather', '雨夜让位', '天气只影响装饰。危险区域上方不落雨，精简画质可全部关闭。'],
    ],
];
const names = Object.fromEntries(
    chapters.map((c, i) => [c[0], { i: i + 1, title: c[1], desc: c[2], steps: c.slice(3) }]),
);
const defaultShots = ['enter', 'suit', 'awaken', 'loss', 'valley', 'shop'];
const $ = (q) => document.querySelector(q);
const num = (i) => String(i).padStart(2, '0');
const file = {
    friend: 'art/fb01_b/friends.png',
    item: 'art/fb01_b/wardrobe_items_hd.webp',
    gear: '../client/mini/assets/gear.webp',
};
const art = (id, n, cols, rows, w, cl = '') =>
    '<i class="sprite ' +
    cl +
    '" style="width:' +
    w +
    'px;height:' +
    w +
    'px;background-image:url(' +
    (file[id] || '../client/assets/' + id + '.webp') +
    ');background-size:' +
    cols * 100 +
    '% ' +
    rows * 100 +
    '%;background-position:' +
    ((n % cols) * 100) / Math.max(1, cols - 1) +
    '% ' +
    (Math.floor(n / cols) * 100) / Math.max(1, rows - 1) +
    '%"></i>';
const item = (n, w) => art('item', n, 5, 6, w),
    friend = (n, w) => art('friend', n, 3, 3, w),
    monster = (n, w) => art('creatures', n, 3, 2, w),
    king = (w) => monster(5, w),
    hero = (w, n = 0) => art('hero_states', n, 3, 2, w),
    camp = (w) => art('camp', 0, 2, 2, w);
const jade = (n, w) =>
    '<i class="sprite jade" style="width:' +
    w +
    'px;height:' +
    (w * 180) / 192 +
    'px;background-position:' +
    -w * (n % 12) +
    'px ' +
    (-Math.floor(n / 12) * w * 180) / 192 +
    'px"></i>';
const at = (x, y, content, cls = '', more = '') =>
    '<div class="abs ' +
    cls +
    '" style="left:' +
    x +
    'px;top:' +
    y +
    'px;' +
    more +
    '">' +
    content +
    '</div>';
const ico = (name, w = 20) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="' +
    w +
    '" height="' +
    w +
    '" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"><path d="' +
    {
        arrow: 'M9 5l7 7-7 7',
        back: 'M15 5l-7 7 7 7',
        up: 'M12 20V4m-7 7 7-7 7 7',
        tick: 'M4 12l5 5L20 6',
        close: 'M6 6l12 12M18 6L6 18',
        map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
        clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2',
        shield: 'M12 2L3 5v6q0 7 9 11 9-4 9-11V5ZM8 11l3 3 5-6',
        pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
        star: 'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
        flag: 'M5 21V3q3-2 7 0t8 0v10q-4 2-8 0t-7 0',
        sword: 'M3 21l6-6m-4-2 7 7m-5-5L17 3l5-1-1 5-12 10',
        crown: 'M3 6l5 5 4-8 4 8 5-5-2 11H5ZM6 21h12',
        bag: 'M5 7h14l2 14H3L5 7Zm3 3V6a4 4 0 1 1 8 0v4',
        help: 'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0M10 9a2 2 0 1 1 3 2l-1 2M12 16v.2',
        pause: 'M8 5v14M16 5v14',
    }[name] +
    '"/></svg>';
const btn = (to, s, cl = '') => '<button class="btn ' + cl + '" data-go="' + to + '">' + s + '</button>';
const spark = (x, y, s, color = '#fff6b4') =>
    at(
        x,
        y,
        '',
        'spark',
        'width:' +
            s +
            'px;height:' +
            s +
            'px;background:' +
            color +
            ';animation-delay:-' +
            ((x * 7) % 19) / 10 +
            's',
    );
const glints = (x, y, rx, ry, n = 12, clr) =>
    Array.from({ length: n }, (_, i) =>
        spark(
            x + rx * Math.cos(i * 2.4) * (0.78 + 0.22 * Math.sin(i * 3)),
            y + ry * Math.sin(i * 2.4),
            i % 3 === 0 ? 19 : i % 2 ? 10 : 6,
            clr,
        ),
    ).join('');
const place = (x, y, w, thing, cls = '') =>
    at(x, y, thing, 'figure ' + cls, 'width:' + w + 'px;height:' + w + 'px');
const pill = (s, cl = '') => '<span class="pill ' + cl + '">' + s + '</span>';
const banner = (s, cl = '') =>
    '<div class="wing ' + cl + '"><i></i><strong>' + s + '</strong><i></i></div>';
const strip = (s, extra = '') =>
    '<div class="strip"><a href="#all" aria-label="返回分镜">' +
    ico('back', 24) +
    '</a>' +
    '<b>' +
    s +
    '</b><span>' +
    extra +
    '</span></div>';
const trail = (n, w = 42) => art('skill_badges', n, 3, 1, w);
const meter = (v, cl = '') => '<div class="meter ' + cl + '"><i style="width:' + v + '%"></i></div>';
const grass = () =>
    '<div class="fill grass"></div>' +
    [
        [0, -25, 67, 127],
        [2, 308, 46, 82],
        [1, 25, 197, 45],
        [0, 312, 202, 114],
        [1, 332, 428, 55],
        [0, -52, 478, 135],
        [1, 95, 561, 52],
        [0, 314, 602, 101],
        [0, 53, 706, 112],
        [2, 213, 716, 73],
        [1, 201, 120, 42],
        [1, 264, 525, 38],
    ]
        .map(([i, x, y, w]) => at(x, y, art('flora', i, 3, 3, w)))
        .join('');
const hud = (boss = false, isJade = false, lv = 18) =>
    '<div class="hud"><div class="player">' +
    (isJade ? jade(1, 68) : hero(56)) +
    '<span>Lv.' +
    lv +
    meter(83) +
    meter(64, 'xp') +
    '</span></div><div class="area">晨曦谷 · 第 ' +
    (boss ? 5 : isJade ? 17 : 4) +
    ' 波<sub>' +
    (boss ? '首领战' : isJade ? '狩猎区 · 危险 3' : '狩猎区 · 危险 1') +
    '</sub></div><b class="rate">1×</b><b class="pause">' +
    ico('pause', 22) +
    '</b></div>' +
    at(14, 92, '<i>' + camp(27) + '</i><b>' + ico('map', 14) + ' 地图</b>', 'radar') +
    at(323, 102, ico('bag', 25) + '<small>21/40</small>', 'bag') +
    '<div class="stick"><i></i></div>';
const mob = (x, y, n = 0, w = 58) =>
    place(x, y, w, n === -1 ? art('jelly_faces', 0, 3, 1, w) : monster(n, w));
const danger = (x, y, r) =>
    at(x - r, y - r, '<div></div>', 'danger', 'width:' + r * 2 + 'px;height:' + r * 2 + 'px');
const arrow = (x, y, deg) =>
    at(
        x,
        y,
        '<svg width="108" height="48" viewBox="0 0 108 48"><path d="M10 24H85M65 6l26 18-26 18" fill="none" stroke="#034e44" stroke-width="15" stroke-linejoin="round"/><path d="M10 24H85M65 6l26 18-26 18" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/></svg>',
        'exit',
        'transform:rotate(' + deg + 'deg)',
    );
const halo = (x, y, w, cls = '') =>
    at(x - w / 2, y - w / 2, '', 'halo ' + cls, 'width:' + w + 'px;height:' + w + 'px');
function royal(state) {
    const rage = state === 'rage',
        enter = state === 'enter',
        done = !rage && !enter;
    let out = grass() + at(-17, 226, camp(121)) + at(312, 298, art('flora', 0, 3, 3, 119)) + hud(true);
    if (!done)
        out += at(
            86,
            103,
            '<div><span>' +
                ico('crown', 16) +
                ' 果冻王</span><b>' +
                (rage ? '狂暴 · 42%' : '540 / 540') +
                '</b></div>' +
                meter(rage ? 42 : 100, 'red') +
                '<i></i>',
            'bossHP',
        );
    if (enter)
        return (
            out +
            '<div class="fill warm"></div>' +
            halo(195, 343, 388) +
            at(59, 371, '', 'summon') +
            place(82, 207, 226, king(226), 'floating') +
            glints(185, 333, 160, 103, 20) +
            at(0, 165, banner('首 领 降 临', 'crimson'), 'wide') +
            at(
                27,
                441,
                '<b>果冻王</b><small>' + ico('shield', 17) + ' 物防 15　·　元素防御 15</small>',
                'kingName',
            ) +
            place(142, 530, 102, hero(102, 1)) +
            at(171, 676, btn('boss/rage', '跳过亮相 ' + ico('arrow', 17), 'dark'))
        );
    if (rage)
        return (
            out +
            at(59, 275, '', 'summon angry') +
            place(101, 162, 190, king(190), 'furious') +
            danger(188, 474, 86) +
            place(141, 374, 100, hero(100, 1)) +
            arrow(224, 450, -12) +
            at(83, 582, pill('重砸锁定　向右出圈！', 'alert')) +
            at(165, 686, btn('boss/defeat', '预览击破 ' + ico('arrow', 16), 'dark'))
        );
    out +=
        place(85, 321, 99, hero(99)) +
        at(197, 191, '', 'column') +
        at(220, 344, item(10, 85), 'drop') +
        glints(244, 349, 90, 88, 18) +
        at(0, 129, banner('果冻王 · 击败'), 'wide');
    if (state === 'defeat')
        return (
            out +
            halo(194, 278, 264) +
            Array.from({ length: 18 }, (_, i) =>
                at(
                    190 + Math.cos(i * 2.4) * (53 + i * 5),
                    274 + Math.sin(i * 2.4) * (50 + i * 5),
                    '',
                    'coin',
                    'animation-delay:-' + i / 16 + 's',
                ),
            ).join('') +
            at(79, 487, btn('boss/loot', '查看本次奖励 ' + ico('arrow'), 'sun large'))
        );
    return (
        out +
        at(
            18,
            415,
            '<div class="row">' +
                item(10, 72) +
                '<div class="grow"><h3>神器 · 星砂剑</h3><p>地面 · 12 米　余 90 秒</p></div>' +
                btn('atlas/drop', '定位', 'sun') +
                '</div><div class="soft">金币 +120　　晶石 +5　　赤焰卡 +1</div><div class="row">' +
                friend(6, 31) +
                ' 星砂碎片 +3　 3 / 30</div>',
            'paper loot',
        ) +
        at(170, 660, pill('精灵服务　60 秒', 'amber'))
    );
}
const paper = (y, content, cls = '') => at(16, y, content, 'paper ' + cls, 'width:358px');
const titleRow = (a, b = '') => '<div class="row heading"><h3>' + a + '</h3><small>' + b + '</small></div>';
const pair = (a, b) => '<div class="pair">' + a + b + '</div>';
const line = (icon, title, sub, end = '') =>
    '<div class="row line">' +
    icon +
    '<div class="grow"><h3>' +
    title +
    '</h3><p>' +
    sub +
    '</p></div>' +
    end +
    '</div>';
const qualities = (before, after) =>
    '<span>' + before + '</span>' + ico('arrow', 15) + '<b>' + after + '</b>';
function gearScene(s) {
    if (s === 'heavy')
        return (
            '<div class="fill garden"></div>' +
            strip('装备整理') +
            paper(
                180,
                line(item(23, 72), '青岚袍 · 已穿戴', '旧装已保护，仍可换回') +
                    '<div class="soft">负重 34 / 32　　移速 155</div>' +
                    btn('gear/risk', '查看穿戴对比', 'full'),
            )
        );
    const risk = s === 'risk',
        back = s === 'back',
        forge = s === 'forge',
        worn = s === 'suit';
    const top = forge ? '强化成功' : risk ? '负重提醒' : back ? '换回旧装' : worn ? '套装共鸣' : '穿戴对比';
    const pic = risk ? 23 : back ? 0 : 10;
    const old = risk
        ? [27, 26, 57, 158]
        : forge
          ? [27, 26, 57, 158]
          : back
            ? [27, 26, 57, 158]
            : [16, 26, 27, 158];
    const next = risk ? [27, 38, 57, 155] : back ? [16, 26, 27, 158] : [forge ? 29 : 27, 26, 57, 158];
    const rows = ['攻击', '防御', '生命', '移速']
        .map(
            (l, i) =>
                '<div class="attr"><span>' +
                l +
                '</span>' +
                qualities(old[i], next[i]) +
                '<em class="' +
                (old[i] > next[i] ? 'minus' : '') +
                '">' +
                (next[i] === old[i] ? '—' : (next[i] > old[i] ? '+' : '') + (next[i] - old[i])) +
                '</em></div>',
        )
        .join('');
    const suits = ['攻击 +4', '生命 +30', '防御 +15']
        .map(
            (t, i) =>
                '<div class="gem ' +
                (i === 0 || (i === 1 && !back) ? 'lit' : '') +
                '"><i>' +
                [2, 4, 6][i] +
                '</i>' +
                t +
                '</div>',
        )
        .join('');
    return (
        '<div class="fill garden"></div>' +
        strip('角色装备', 'Lv.18') +
        halo(195, 221, 376, 'purple') +
        at(88, 254, '', 'plinth') +
        at(108, 123, item(pic, 174), 'prize') +
        glints(190, 212, 133, 84, 14) +
        at(0, 80, banner(top, 'violet'), 'wide') +
        at(
            0,
            290,
            '<b>' +
                (risk ? '青岚袍 · 重甲' : back ? '晨风剑' : '星砂剑　+' + (forge ? 5 : 4)) +
                '</b><div>' +
                (forge
                    ? '✦ ✦ ✦ ✦ ✦'
                    : risk
                      ? '更换前请留意移速'
                      : back
                        ? '原装备 · 已保护'
                        : worn
                          ? '星砂四件套已激活'
                          : '稀有武器 · 试穿效果') +
                '</div>',
            'wide weaponTitle',
        ) +
        paper(
            362,
            titleRow(
                worn ? '穿戴收益' : forge ? '本次强化' : back ? '换回后' : '装备属性',
                risk ? '负重 30 → 34 / 32' : '负重 20 / 32',
            ) +
                '<div class="stats">' +
                rows +
                '</div>' +
                (risk
                    ? '<div class="soft warning">超过负重上限 2 点，移速降低 2%<br>自动穿戴会跳过，仍可手动更换。</div>'
                    : titleRow(
                          '星砂套装',
                          back ? '4 件 → 3 件' : worn ? '4 件已启用' : forge ? '套装不变' : '3 件 → 4 件',
                      ) +
                      '<div class="gems">' +
                      suits +
                      '</div>') +
                '<div class="footnote">' +
                (risk
                    ? '负重变化按实际穿戴结算'
                    : back
                      ? '换回后保留新武器，移除四件效果'
                      : forge
                        ? '攻击提升 2 点 · 强化等级已保存'
                        : worn
                          ? '晨风剑已保护，可在背包换回'
                          : '激活四件效果，生命增加 30 点') +
                '</div>' +
                pair(
                    btn(
                        risk ? 'gear/compare' : worn ? 'gear/back' : 'gear/risk',
                        risk ? '保留原件' : worn ? '换回旧装' : '负重示例',
                        'pale',
                    ),
                    btn(
                        risk
                            ? 'gear/heavy'
                            : worn
                              ? 'gear/forge'
                              : forge
                                ? 'gear/suit'
                                : back
                                  ? 'gear/compare'
                                  : 'gear/suit',
                        risk
                            ? '仍要穿戴'
                            : worn
                              ? '预览强化'
                              : forge
                                ? '返回装备'
                                : back
                                  ? '确认换回'
                                  : '确认穿戴',
                        risk ? 'sun' : '',
                    ),
                ),
            'gearpage',
        )
    );
}
function arc() {
    return '<svg class="abs slash" style="left:0;top:215px" width="390" height="345" viewBox="0 0 390 345"><g transform="translate(196 170) rotate(-24)"><ellipse rx="173" ry="71" stroke="#4cffe3" fill="none" stroke-width="2" opacity=".7"/><path d="M-177 -4 C-191 128 210 111 169 -38 C182 68 -170 90 -177 -4" fill="#39fbea"/><path d="M-169 4 C-176 100 210 98 165 -40 C174 67 -156 74 -169 4" fill="#fffde4"/><path d="M-151 50 C-31 131 131 72 170 2 C131 91 -70 122 -151 50" fill="#a3ffff"/></g></svg>';
}
function hitScene(s) {
    if (s === 'burst')
        return (
            grass() +
            '<div class="fill cool"></div>' +
            hud(false, true, 32) +
            mob(38, 465, -1) +
            mob(287, 252, 2) +
            halo(215, 354, 306, 'purple') +
            at(0, 185, banner('精英击破', 'violet'), 'wide') +
            place(159, 285, 121, monster(4, 121), 'elite') +
            Array.from({ length: 14 }, (_, i) =>
                at(
                    206 + Math.cos(i * 2.4) * 84,
                    348 + Math.sin(i * 2.4) * 63,
                    '',
                    'shard',
                    '--dx:' +
                        Math.cos(i * 2.4) * 56 +
                        'px;--dy:' +
                        (Math.sin(i * 2.4) * 46 + 8) +
                        'px;--a:' +
                        i * 53 +
                        'deg',
                ),
            ).join('') +
            glints(202, 350, 116, 91, 12) +
            place(62, 421, 119, jade(7, 119)) +
            at(252, 442, '208', 'number goldHit') +
            at(171, 679, btn('hit/dense', '密集怪群', 'dark'))
        );
    const dangerOn = s === 'danger',
        awake = s === 'awaken',
        crowd = s === 'dense';
    let out =
        grass() + '<div class="fill ' + (dangerOn ? 'clear' : 'cool') + '"></div>' + hud(false, true, 32);
    const foes = [
        [25, 258, 0, 66],
        [271, 228, 2, 68],
        [197, 205, 4, 60],
        [276, 430, 1, 72],
        [100, 481, 0, 59],
        [30, 365, -1, 72],
        [207, 527, 4, 66],
        [317, 302, 3, 68],
        [96, 258, 1, 52],
        [35, 525, 4, 57],
        [43, 431, 2, 58],
        [173, 466, 2, 61],
        [226, 274, 0, 68],
        [81, 340, -1, 54],
        [285, 527, 3, 71],
        [160, 243, 2, 50],
    ];
    out += foes
        .slice(0, crowd ? 16 : dangerOn ? 5 : 9)
        .map((a) => mob(...a))
        .join('');
    if (dangerOn) out += danger(175, 402, 82);
    if (awake)
        out +=
            '<div class="fill glowEdge"></div>' +
            halo(191, 400, 275, 'mint') +
            at(0, 112, banner('御 剑 领 域'), 'wide') +
            glints(184, 396, 145, 141, 25, '#aafffd');
    if (!dangerOn)
        out +=
            at(43, 337, '', 'swordCircle') +
            [
                [62, 404, -7],
                [196, 467, 33],
                [246, 290, 0],
            ]
                .map(([x, y, a]) => at(x, y, item(0, 85), 'fly', 'transform:rotate(' + a + 'deg)'))
                .join('');
    out += place(120, 299, 155, jade(10, 155));
    if (!dangerOn) out += arc() + at(281, 165, '<b>' + (crowd ? 28 : 12) + '</b><em>连斩</em>', 'combo');
    if (awake)
        out +=
            at(58, 243, '126', 'number') +
            at(213, 212, '<small>御雷飞剑</small>368', 'number comboHit') +
            at(252, 454, '208', 'number goldHit') +
            at(123, 554, pill('觉醒中 · 御剑使'));
    if (crowd)
        out +=
            at(85, 240, '172', 'number') +
            at(206, 265, '<small>合计 3 次</small>396', 'number comboHit') +
            at(80, 461, '94', 'number') +
            at(236, 483, '186', 'number goldHit');
    if (s === 'impact')
        out +=
            at(58, 198, '<small>普通</small>86', 'number') +
            at(153, 189, '<small>重击</small>132', 'number goldHit') +
            at(261, 235, '<small>合招</small>215', 'number comboHit') +
            at(24, 520, '<b>暴击　256</b><sub>字样预览 · 未启用暴击规则</sub>', 'critSample');
    if (dangerOn) out += arrow(202, 371, -11) + at(89, 527, pill('落点已锁定　向右躲', 'alert'));
    return (
        out +
        at(274, 552, '<b>觉醒</b><small>' + (awake ? '4.2 秒' : '72%') + '</small>', 'orb') +
        at(
            167,
            681,
            btn(
                'hit/' + (dangerOn ? 'awaken' : awake ? 'impact' : crowd ? 'danger' : 'burst'),
                dangerOn ? '查看完整效果' : awake ? '命中字样' : crowd ? '危险让位' : '精英击破',
                'dark',
            ),
        )
    );
}
const defeatLesson = (animated = false) =>
    '<div class="lesson ' +
    (animated ? 'demo' : '') +
    '">' +
    at(41, 33, '', 'ringTarget') +
    at(46, 27, hero(76, 1), 'runner') +
    arrow(105, 54, 0) +
    at(211, 39, ico('tick', 22), 'safeSpot') +
    at(24, 130, '重砸范围') +
    at(203, 130, '安全区') +
    '</div>';
function retry(s) {
    const boss = !['wave', 'confirm'].includes(s);
    let bg =
        grass() +
        place(126, 108, 138, hero(138, 2)) +
        '<div class="fill dim"></div>' +
        strip('晨曦谷 · 第 ' + (boss ? (s === 'report' ? 15 : 5) : 14) + ' 波', boss ? '续战' : '再战');
    if (s.startsWith('ready'))
        return (
            grass() +
            hud(true, false, 18)
                .replace('首领战', '营地安全区')
                .replace('第 5 波', '第 ' + (s.slice(5) || 5) + ' 波') +
            at(86, 177, camp(228)) +
            place(120, 310, 143, hero(143)) +
            at(0, 128, banner('整备完成'), 'wide') +
            paper(
                469,
                line(friend(4, 54), '出营后保护 8 秒', '营地内不消耗保护时间') +
                    pair(
                        btn('gear/compare', '检查装备', 'pale'),
                        s === 'ready'
                            ? btn('retry/report', '续战战报示例')
                            : btn('retry/wave', '返回回退示例'),
                    ),
            )
        );
    if (s === 'report')
        return (
            bg +
            paper(
                175,
                line(art('bosses', 1, 2, 1, 70), '星芒女王 · 最近击败', '回归样本　·　开战时 281 点生命') +
                    '<div class="big">281 <small>有效伤害</small></div><div class="soft">复活前　93' +
                    meter(33) +
                    '复活后　188' +
                    meter(67, 'xp') +
                    '</div><p class="footnote">同一战区、同一首领，累计两次伤害</p>' +
                    btn('retry/loss', '返回复盘', 'full'),
            )
        );
    if (s === 'dodge')
        return (
            bg +
            paper(
                124,
                titleRow('重砸怎么躲', '果冻王') +
                    defeatLesson(true) +
                    '<div class="soft tips">①　红圈锁定时，立刻向圈外移动。<br>②　脚底越过边线再停下。<br>③　狂暴后范围增大，不要贴边站。</div><p class="footnote">当前示例右侧可通行，实际以地形为准</p>' +
                    pair(btn('retry/loss', '返回', 'pale'), btn('retry/ready', '回营整备')),
            )
        );
    if (s === 'confirm')
        return (
            bg +
            paper(
                220,
                titleRow('回到第 12 波？') +
                    line(camp(67), '晨曦谷 · 第 14 → 12 波', '只回退当前战区，不影响其他区域') +
                    '<div class="soft">已击败的首领不会重置。保留装备、技能和角色等级。</div>' +
                    pair(btn('retry/wave', '取消', 'pale'), btn('retry/ready12', '确认复活', 'sun')),
            )
        );
    return (
        bg +
        at(0, 106, banner(boss ? '继续挑战首领' : '第 14 波 · 再战', 'crimson'), 'wide') +
        paper(
            175,
            line(
                boss ? king(76) : monster(3, 76),
                boss ? '果冻王 · 重砸' : '角角冲锋手 · 冲锋',
                boss ? '首领剩余生命　42%' : '本波已倒地 2 次',
                boss ? meter(42, 'red') : '',
            ) +
                (boss
                    ? defeatLesson() +
                      '<div class="row advice"><b>红圈锁定后，走出边线</b>' +
                      btn('retry/dodge', '怎么躲 ' + ico('arrow', 14), 'text') +
                      '</div>'
                    : '<div class="soft tips">原波重打，从野外重新计时。<br>也可以回退两波，在营地先整备。</div>') +
                line(camp(59), '返回绑定营地', '满血复活 · 出营保护 8 秒') +
                '<p class="footnote">遗失箱距营地 26 米　·　复活后可寻回</p>' +
                btn(
                    boss ? 'retry/ready' : 'retry/ready14',
                    boss ? '复活 · 续战第 5 波' : '复活 · 重打第 14 波',
                    'full',
                ) +
                btn(
                    boss ? 'retry/wave' : 'retry/confirm',
                    boss ? '查看普通波示例' : '选择回退至第 12 波',
                    'text full',
                ),
            'retry',
        )
    );
}
function mapArt() {
    return (
        '<div class="fill grass"></div><svg class="abs chart" width="390" height="780" viewBox="0 0 390 780"><path d="M-25 125Q40 264 186 301T425 495" stroke="#eddb96" stroke-width="48"/><path d="M-25 125Q40 264 186 301T425 495" stroke="#309f98" stroke-width="38"/><path d="M-25 125Q40 264 186 301T425 495" stroke="#72dcd1" stroke-width="32"/><path d="M-25 125Q40 264 186 301T425 495" stroke="#c2fff7" stroke-width="2" stroke-dasharray="27 18"/><path d="M80 436 Q60 374 140 372 T221 251 T310 172" stroke="#77623e" stroke-width="9"/><path d="M80 436 Q60 374 140 372 T221 251 T310 172" stroke="#ffedaa" stroke-width="6" stroke-linecap="round" stroke-dasharray="4 11"/><g transform="translate(205 309) rotate(20)"><rect x="-22" y="-36" width="44" height="72" rx="7" fill="#8a502e"/><path d="M-16 -32V32 M16 -32V32" stroke-width="9" stroke="#562d1f"/><path d="M0 -33V34" stroke-width="34" stroke="#efb871" stroke-dasharray="7 2"/><path d="M-21 -32V32 M21 -32V32" stroke-width="5" stroke="#f6d08a"/></g></svg>' +
        [
            [0, 94, 130],
            [2, 20, 262],
            [0, 305, 259],
            [1, 265, 371],
            [0, 221, 422],
            [1, 136, 280],
            [0, 112, 446],
            [1, 0, 387],
            [2, 309, 454],
        ]
            .map(([k, x, y]) => at(x, y, art('flora', k, 3, 3, 68)))
            .join('') +
        at(29, 359, camp(105)) +
        at(128, 305, hero(72, 1)) +
        at(47, 450, pill('营地')) +
        at(251, 147, '<button data-go="atlas/target">' + king(97) + '</button>', 'pinKing') +
        at(229, 238, pill('果冻王 · 第 5 波')) +
        at(114, 206, friend(4, 59)) +
        at(27, 114, friend(6, 43)) +
        strip('晨曦谷', '已探索 6 / 9')
    );
}
function atlas(s) {
    if (['valley', 'target', 'track', 'drop', 'team', 'path'].includes(s)) {
        const front = mapArt()
            .replace(
                '果冻王 · 第 5 波',
                s === 'drop' ? '星砂剑 · 90 秒' : s === 'path' ? '已标记 · 目的地' : '果冻王 · 第 5 波',
            )
            .replace(king(97), s === 'drop' ? item(10, 97) : s === 'path' ? ico('pin', 70) : king(97));
        if (s === 'valley')
            return (
                front +
                paper(
                    499,
                    titleRow('晨曦谷 · 探索足迹', '6 / 9 区块') +
                        meter(67) +
                        line(
                            friend(4, 60),
                            '与首领再会',
                            '果冻王所在战区已开启',
                            btn('atlas/target', '查看', 'pale'),
                        ) +
                        pair(btn('atlas/team', '队友集合', 'pale'), btn('atlas/marks', '查看成就')),
                )
            );
        if (s === 'target')
            return (
                front +
                paper(
                    495,
                    line(king(68), '果冻王 · 第 5 波', '当前战区　·　剩余生命 42%') +
                        meter(42, 'red') +
                        '<p class="footnote">各区独立计波 · 当前导航指向遗失箱</p>' +
                        pair(btn('atlas/valley', '返回', 'pale'), btn('atlas/track', '导航到战区')),
                )
            );
        if (s === 'drop')
            return (
                front +
                paper(
                    508,
                    line(item(10, 70), '神器 · 星砂剑', '首领掉落　·　余 90 秒') +
                        '<p class="footnote">走近拾取，打开地图不会延时</p>' +
                        pair(btn('boss/loot', '返回', 'pale'), btn('atlas/path', '定位装备')),
                )
            );
        if (s === 'path')
            return (
                front +
                paper(
                    525,
                    line(ico('pin', 44), '已标记目的地', '可随时在地图中取消导航') +
                        btn('atlas/valley', '取消导航', 'full'),
                )
            );
        if (s === 'track')
            return (
                front +
                paper(
                    512,
                    titleRow('替换当前路线？') +
                        '<div class="soft">遗失箱　→　果冻王所在战区<br>遗失箱仍可在地图中寻回。</div>' +
                        pair(btn('atlas/target', '保留原路线', 'pale'), btn('atlas/path', '确认替换')),
                )
            );
        return (
            front +
            paper(
                505,
                line(hero(61, 3), '2 号队友请求集合', '目标位置　·　首领战区') +
                    '<p class="footnote">示例信号 · 忽略不改变已有导航</p>' +
                    pair(btn('atlas/valley', '忽略', 'pale'), btn('atlas/track', '查看路线')),
            )
        );
    }
    const back = '<div class="fill garden"></div>' + strip('冒险手册', '成长');
    if (s === 'marks')
        return (
            back +
            at(126, 88, friend(4, 138), 'floating') +
            at(0, 202, banner('远 行 徽 章'), 'wide') +
            paper(
                267,
                line(item(10, 55), '星砂收藏家', '同时穿戴星砂四件', pill('已达成')) +
                    line(trail(0, 52), '势如破竹', '最高连斩　12 / 20', pill('进行中', 'amber')) +
                    line(king(53), '毫发无伤', '无伤击败果冻王', btn('atlas/time', '去练习', 'pale')) +
                    line(hero(55, 1), '选择转职方向', '剑士　·　Lv.14', btn('atlas/job', '查看', 'pale')) +
                    '<p class="footnote">徽章仅供收集，点亮不会重复发奖</p>' +
                    btn('atlas/valley', '查看区域地图', 'full'),
            )
        );
    if (s === 'time')
        return (
            back +
            paper(
                183,
                line(king(85), '果冻王 · 独立练习', '最快记录　01:18') +
                    '<div class="soft tips">练习结束后回到原地。<br>不消耗耐久，不计正式击杀和掉落。</div>' +
                    pair(btn('atlas/marks', '返回', 'pale'), btn('retry/dodge', '练习重砸')),
            )
        );
    const job = s === 'job';
    return (
        back +
        at(115, 112, job ? hero(160, 1) : jade(9, 160)) +
        at(0, 273, banner(job ? '选择转职方向' : '御剑领域'), 'wide') +
        paper(
            337,
            titleRow(job ? '达到 15 级解锁' : '御剑使 · Lv.32', job ? 'Lv.14 / 15' : '能量 72 / 100') +
                meter(job ? 93 : 72) +
                (job
                    ? line(trail(0, 49), '血怒战士', '重斩吸血 · 旋风近战') +
                      line(item(0, 52), '御剑使', '飞剑追敌 · 剑阵齐射')
                    : line(ico('tick', 37), '转职与等级已满足', '御剑使 · 已达 30 级') +
                      line(ico('star', 36), '还差 28 点能量', '击败敌人继续积攒')) +
                '<p class="footnote">' +
                (job ? '达标后从原转职入口确认职业' : '能量就绪后点右侧觉醒键释放') +
                '</p>' +
                pair(
                    btn('atlas/marks', '返回手册', 'pale'),
                    btn(job ? 'atlas/charge' : 'hit/awaken', job ? '查看觉醒条件' : '预览觉醒'),
                ),
        )
    );
}
function event(s) {
    const spring = s === 'spring',
        rain = s === 'weather';
    let base =
        grass() +
        '<div class="fill dusk"></div>' +
        hud(rain) +
        at(-42, 145, art('flora', 0, 3, 3, 176), 'nighttree') +
        at(276, 292, art('flora', 0, 3, 3, 159), 'nighttree') +
        at(10, 451, art('flora', 1, 3, 3, 79)) +
        halo(188, 322, 370, spring ? 'mint' : '') +
        glints(188, 348, 162, 143, 25) +
        at(
            0,
            163,
            banner(
                spring ? '星 光 泉' : rain ? '暮 雨 林 间' : s === 'trial' ? '林 间 试 炼' : '林 间 商 人',
                'violet',
            ),
            'wide',
        );
    base +=
        at(59, 345, '', 'summon' + (spring ? ' aqua' : '')) +
        at(
            119,
            228,
            spring ? friend(4, 151) : s === 'trial' ? monster(3, 148) : rain ? king(148) : friend(0, 149),
            'floating',
        );
    if (!spring && !rain && s !== 'trial')
        base += at(75, 336, friend(8, 56) + friend(6, 60) + friend(5, 51), 'counter');
    if (rain) base += danger(202, 434, 76) + '<div class="fill rain"></div>';
    base += place(69, 383, 93, hero(93, 1));
    if (rain)
        return (
            base +
            arrow(123, 400, 180) +
            at(140, 573, pill('危险区优先显示', 'alert')) +
            at(178, 680, btn('event/shop', '返回摊位', 'dark'))
        );
    if (s === 'trade')
        return (
            base +
            paper(
                490,
                line(friend(8, 56), '握芯 × 1', '持有 2 份　→　3 份') +
                    '<div class="soft">金币 260 → 240　·　收入材料袋</div>' +
                    pair(btn('event/shop', '取消', 'pale'), btn('event/bought', '确认购买', 'sun')),
            )
        );
    if (s === 'bought')
        return (
            base +
            paper(
                513,
                line(friend(8, 66), '已收入材料袋', '握芯 3 份　·　金币剩余 240') +
                    btn('event/spring', '继续前行', 'full'),
            )
        );
    if (s === 'trial')
        return (
            base +
            paper(
                493,
                titleRow('不落一击', '限时 30 秒') +
                    '<div class="soft">避开连续重砸，尝试全程无伤。<br>练习中可离开，原战区不结算奖励。</div>' +
                    pair(btn('event/shop', '路过', 'pale'), btn('retry/dodge', '查看招式')),
            )
        );
    if (spring)
        return (
            base +
            paper(
                490,
                line(friend(6, 53), '泉水映出了星光', '前方发现一处未探索区块') +
                    '<p class="footnote">只查看线索，不会覆盖现有导航</p>' +
                    pair(btn('event/trial', '路过', 'pale'), btn('atlas/valley', '查看地图')),
            )
        );
    return (
        base +
        paper(
            480,
            '<div class="talk">“正好赶上了，今天有做剑的握芯！”</div>' +
                line(friend(8, 62), '握芯 × 1', '制作辅料 · 收入材料袋', pill('20 金币', 'amber')) +
                pair(btn('event/spring', '路过', 'pale'), btn('event/trade', '看看货物', 'sun')),
            'shop',
        )
    );
}
const sounds = {
    enter: 'appear',
    rage: 'phase',
    defeat: 'burst_0',
    loot: 'epic',
    compare: 'openbag',
    suit: 'equip',
    forge: 'enhance',
    risk: 'warn',
    heavy: 'equip',
    back: 'back',
    awaken: 'rageup',
    impact: 'blade_1',
    burst: 'elite',
    dense: 'chain_1',
    danger: 'danger',
    loss: 'defeat',
    dodge: 'slam',
    ready: 'revive',
    ready14: 'revive',
    ready12: 'revive',
    report: 'menu',
    wave: 'down',
    confirm: 'accept',
    valley: 'menu',
    target: 'mark',
    track: 'pin',
    drop: 'pin',
    path: 'accept',
    marks: 'unlock',
    job: 'level',
    charge: 'bladeup',
    time: 'elite',
    team: 'call',
    shop: 'openbag',
    trade: 'coin',
    bought: 'accept',
    spring: 'spring',
    trial: 'appear',
    weather: 'breeze',
};
let audio;
const paint = { boss: royal, gear: gearScene, hit: hitScene, retry, atlas, event };
const phone = (id, key) =>
    '<div class="screen"><section class="phone ' +
    id +
    ' state-' +
    key +
    '">' +
    paint[id](key) +
    '</section></div>';
function overview() {
    return (
        '<section id="sheet"><div class="herohead"><div><h1>晨曦谷 · 远征手记</h1><p>战斗与成长　/　场景交互预览</p></div><b>UX17　·　R1</b></div><div class="deck">' +
        chapters
            .map(
                ([id, t, d], i) =>
                    '<article><a href="#' +
                    id +
                    '/' +
                    defaultShots[i] +
                    '"><div class="cap"><b>' +
                    num(i + 1) +
                    '</b>' +
                    t +
                    ico('arrow', 16) +
                    '</div></a>' +
                    phone(id, defaultShots[i]) +
                    '<a class="enter" href="#' +
                    id +
                    '/' +
                    defaultShots[i] +
                    '">' +
                    d +
                    ico('arrow', 16) +
                    '</a></article>',
            )
            .join('') +
        '</div></section>'
    );
}
function adapt() {
    document
        .querySelectorAll('.screen')
        .forEach(
            (el) =>
                (el.firstChild.style.transform = 'scale(' + el.getBoundingClientRect().width / 390 + ')'),
        );
}
function render() {
    if (audio) audio.pause();
    const [id, key] = location.hash.slice(1).split('/');
    const c = names[id],
        selected = c?.steps.find((e) => e[0] === key);
    $('#main').innerHTML = !selected
        ? overview()
        : '<section class="detail">' +
          phone(id, key) +
          '<aside><small>UX17–' +
          num(c.i) +
          '　/　R1</small><h1>' +
          c.title +
          '</h1><div class="tabs">' +
          c.steps
              .map(
                  ([k, l]) =>
                      '<a class="' +
                      (k === key ? 'on' : '') +
                      '" href="#' +
                      id +
                      '/' +
                      k +
                      '">' +
                      l +
                      '</a>',
              )
              .join('') +
          '</div><h2>' +
          selected[1] +
          '</h2><p>' +
          selected[2] +
          '</p><button class="listen" id="listen">▷　试听本幕音效</button><div class="pager"><a href="#all">全部画面</a><a href="#' +
          id +
          '/' +
          c.steps[(c.steps.indexOf(selected) + 1) % c.steps.length][0] +
          '">下一状态 ' +
          ico('arrow', 17) +
          '</a></div><div class="shortcuts">' +
          chapters
              .map(
                  ([k, l], i) =>
                      '<a href="#' + k + '/' + defaultShots[i] + '">' + num(i + 1) + '　' + l + '</a>',
              )
              .join('') +
          '</div></aside></section>';
    document.body.classList.toggle('details', !!selected);
    adapt();
    window.scrollTo(0, 0);
}
function motion(off) {
    document.body.classList.toggle('still', off);
    $('#motion').textContent = off ? '播放动效' : '暂停动效';
}
document.addEventListener('click', (e) => {
    if (e.target.id === 'listen') {
        if (audio) audio.pause();
        audio = new Audio('../build/mini/wx/assets/' + sounds[location.hash.split('/')[1]] + '.mp3');
        audio.volume = 0.45;
        audio.play().catch(() => (e.target.textContent = '当前无法试听'));
        return;
    }
    const button = e.target.closest('[data-go]');
    if (button) location.hash = button.dataset.go;
    else if (e.target.closest('.deck .screen')) e.target.closest('article').querySelector('a').click();
});
$('#motion').onclick = () => motion(!document.body.classList.contains('still'));
motion(matchMedia('(prefers-reduced-motion: reduce)').matches);
addEventListener('hashchange', render);
addEventListener('resize', adapt);
render();
