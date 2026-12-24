// 独立交互分镜。只使用归档截图、页面内状态和秒表。
'use strict';
const $ = selector => document.querySelector(selector);
const screens = [
    {name:'选一个速度', states:['常速','展开选档','关闭选档'], init:1},
    {name:'点倍率回常速', states:['2× 赶路','3× 清怪','点回 1×'], init:0},
    {name:'特殊情况', states:['首领登场','好友房','帧率偏低'], init:0}
];
const press = (group, n) => Array.from(group.children).forEach((el, i) => el.setAttribute('aria-pressed', String(i === n)));
const chevrons = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 5 7 7-7 7m10-14 7 7-7 7"/></svg>';
const lock = '<svg viewBox="0 0 16 20" aria-hidden="true"><rect x="2" y="8" width="12" height="10" rx="3" fill="currentColor" stroke="none"/><path d="M4 9V6a4 4 0 0 1 8 0v3"/></svg>';
const captions = ['常速','加快节奏','快速清怪'];
const hints = ['约 30 秒','约 15 秒','约 10 秒'];
const choose = [1,2,3].map(n =>
    '<button data-rate="'+n+'"><strong>'+n+'×</strong><b>'+captions[n-1]+'</b><span>'+hints[n-1]+'</span></button>'
).join('');
const defaultText = [
    ['点顶部 1×，展开速度选项。','选档时单机暂停，点空白处取消。','取消后原速继续，摇杆重新按下生效。'],
    ['选择 2× 后，普通波约 15 秒。','选择 3× 后，普通波约 10 秒。','直接恢复常速，不用轮流切换。'],
    ['首领登场回到常速，可再次手动加速。','房间统一 1×，点击可查看原因。','持续跟不上目标速度时，提示并降一档。']
];
const cards = screens.map(({name,states,init}, index) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = '<h2><span>0'+(index+1)+'</span>'+name+'</h2>'+
        '<div class="case"><div class="scene"><div class="banner"><div class="wave"></div>'+
        '<button class="badge"></button></div><div class="toast"></div>'+
        '<div class="mask" hidden><div class="picker" role="dialog" aria-label="战斗倍速">'+
        '<div class="pickerHead">'+chevrons+'战斗倍速<small>已暂停</small></div>'+
        '<div class="options">'+choose+'</div><p>普通波预计用时 · 怪物也会加速</p></div></div></div></div>'+
        '<div class="tabs" aria-label="分镜状态">'+states.map(title=>'<button>'+title+'</button>').join('')+
        '</div><p class="guide" aria-live="polite"></p>';
    $('#phones').append(card);
    const get = s => card.querySelector(s);
    const scene = get('.scene'), badge = get('.badge'), mask = get('.mask'), toast = get('.toast');
    const tabs = get('.tabs'), guide = get('.guide');
    let current, online, boss, rate, popup, tip;
    const resize = () => {
        scene.style.transform = 'scale(' + get('.case').clientWidth / 390 + ')';
    };
    new ResizeObserver(resize).observe(get('.case'));
    const draw = () => {
        badge.dataset.speed = online ? 'lock' : rate;
        badge.innerHTML = (online ? lock : rate > 1 ? chevrons : '') + rate + '×';
        badge.setAttribute('aria-label',online ? '好友房速度说明' : rate > 1 ? '当前 '+rate+' 倍，点回常速' : '当前常速，选择战斗倍速');
        mask.hidden = !popup;
        badge.disabled = popup;
        toast.innerHTML = tip;
        toast.hidden = !tip || popup;
        press(get('.options'), rate-1);
        press(tabs, current);
        if (popup && card.contains(document.activeElement)) get('[data-rate="1"]').focus({preventScroll:true});
    };
    const show = n => {
        current = n;
        online = index === 2 && n === 1;
        boss = index === 2 && n === 0;
        scene.dataset.scene = online ? 'party' : boss ? 'boss' : index === 1 ? 'hero' : 'game';
        get('.wave').innerHTML = boss ? '第5波 · 100%<small>震地 · 0.9 秒</small>' : '晨曦谷 · 第1波<i></i>';
        rate = index === 1 ? [2,3,1][n] : index === 2 && n === 2 ? 2 : 1;
        popup = index === 0 && n === 1;
        tip = index === 2 ? [
            '首领登场　<b>已回到 1×</b>','好友房统一使用 <b>1×</b>','帧率偏低　<b>3× → 2×</b>'
        ][n] : index === 1 ? n === 2 ? '已回到 <b>1×</b>' : '已开启 <b>'+rate+'×</b>　点倍率回常速' : '';
        guide.textContent = defaultText[index][n];
        draw();
    };
    const close = () => {
        popup = false;
        current = index === 0 ? 2 : -1;
        tip = '';
        guide.textContent = defaultText[0][2];
        draw();
        badge.focus({preventScroll:true});
    };
    const select = n => {
        rate = n;
        popup = false;
        current = index === 1 ? [2,0,1][n-1] : index === 0 && n === 1 ? 0 : -1;
        tip = n === 1 ? '已回到 <b>1×</b>' :
            '已开启 <b>'+rate+'×</b>　点倍率回常速';
        guide.textContent = boss && n > 1 ? '速率已手动覆盖，首领预警也会缩短。' :
            n === 1 ? defaultText[1][2] : defaultText[1][n-2];
        draw();
        badge.focus({preventScroll:true});
    };
    badge.onclick = () => {
        if (online) {
            tip = '联机由服务器计时　<b>仅支持 1×</b>';
            draw();
        } else if (rate > 1) select(1);
        else {
            popup = true;
            current = index === 0 ? 1 : -1;
            guide.textContent = defaultText[0][1];
            draw();
        }
    };
    mask.onclick = e => {
        if (e.target === mask) close();
        const b = e.target.closest('[data-rate]');
        if (b) select(Number(b.dataset.rate));
    };
    mask.onkeydown = e => {
        if (e.key === 'Escape') close();
    };
    Array.from(tabs.children).forEach((el, i) => el.onclick = () => show(i));
    show(init);
    return {card,reset:()=>show(init),resize};
});
function page(index) {
    press($('#pages'), index);
    cards.forEach(({card,resize},i) => {
        card.classList.toggle('visible', index === i);
        resize();
    });
}
page(0);
Array.from($('#pages').children).forEach((button,i)=>button.onclick=()=>page(i));
$('#reset').onclick = () => {
    cards.forEach(item=>item.reset());
    page(0);
};

const tracks = [1,2,3].map(rate => {
    const row = document.createElement('div');
    row.className = 'track';
    row.innerHTML = '<strong>'+rate+'×</strong><div class="bar"><div></div></div><b></b><span>用时 '+(30/rate)+' 秒</span>';
    $('#tracks').append(row);
    return row;
});
let elapsed = 0, id = 0, start;
function paint() {
    $('#elapsed').textContent = (Math.floor(elapsed/100)/10).toFixed(1);
    tracks.forEach((row,i) => {
        const t = Math.min(30,elapsed*(i+1)/1000);
        row.querySelector('.bar div').style.width = (t/30*100)+'%';
        row.querySelector('b').textContent = t >= 30 ? '完成' : (Math.floor(t*10)/10).toFixed(1)+' 秒';
    });
}
function halt() {
    cancelAnimationFrame(id);
    id = 0;
    $('#start').textContent = elapsed === 30000 ? '再比一次' : elapsed ? '继续对比' : '开始对比';
    paint();
}
function frame(now) {
    elapsed = Math.min(30000,Math.max(0,now-start));
    if (elapsed === 30000) return halt();
    paint();
    id = requestAnimationFrame(frame);
}
$('#start').onclick = () => {
    if (id) return halt();
    if (elapsed === 30000) elapsed = 0;
    start = performance.now()-elapsed;
    $('#start').textContent = '暂停对比';
    id = requestAnimationFrame(frame);
};
$('#clear').onclick = () => { elapsed=0; halt(); };
document.addEventListener('visibilitychange',()=>{if(document.hidden) halt();});
paint();
