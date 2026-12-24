// EQ05 手机交互稿。仅切换示意状态，不连接角色存档。
(() => {
    const el = id => document.getElementById(id);
    const image = (name, cls = '') => `<img class="${cls}" src="../client/assets/icons/${name}.svg" alt="">`;
    const tile = q => `<span class="tile q${q}"><i></i></span>`;
    const grade = ['普通','精良','稀有','神器'];
    const choices = ['关闭','仅普通','至精良','至稀有'];
    const title = ['关闭自动分解','只分解普通装备','分解普通、精良装备','分解普通、精良、稀有装备'];
    const explain = {
        base:'从仅普通扩大到稀有，需要再次确认。以下掉落都发生在设置生效后。',
        trade:'即使攻击下降，只要防御有提升就留包。能提速、激活套装或提升精通也保留。',
        manual:'神器、传说、史诗不进入自动或快捷分解。要拆请到装备详情逐件确认。',
        full:'满包时能直接分解的照常结算，需保留的装备留在地面。不会腾空旧装格。',
        error:'未收到回执先刷新。此例已核实服务端仍为仅普通，不按新选择执行。',
        off:'关闭后新拾取的装备不再自动分解。自动穿戴仍按自己的开关执行。',
    };
    let wear = true, mode = 'base', saved = 1, choice = 3, received = false;
    const button = (act, text, cls='') => `<button data-act="${act}" class="${cls}">${text}</button>`;
    const sheet = (name,content) => `<section class="sheet"><h2>${name}</h2>
        <button data-act="cancel" class="close" aria-label="取消修改">×</button>${content}</section>`;
    function settings() {
        return sheet('自动处理装备',`
            <div class="box row">
                ${image('armor','icon')}
                <div class="copy">自动穿戴<span class="sub">${wear?'先补空位，明确提升才换':'关闭后仍保留能补空位的新装备'}</span></div>
                <button data-act="wear" class="toggle ${wear?'':'off'}" role="switch" aria-checked="${wear}" aria-label="自动穿戴"><span>${wear?'开':'关'}</span></button>
            </div>
            <div class="box">
                <div class="row">${image('stone','icon blue')}<div class="copy">按身上装备自动分解
                    <span class="sub">同部位明确更差才拆，当前${choices[saved]}</span></div></div>
                <div class="choices">${choices.map((c,i)=>`<button data-q="${i}" aria-pressed="${i===choice}">${c}</button>`).join('')}</div>
                <div class="hint">${image('shield')}神器、传说、史诗只能手动分解</div>
            </div>
            <div class="rule"><div><b>只看</b>设置生效后新掉落的装备</div>
            <div><b>保留</b>旧装、锁定、养成和有用的搭配</div></div>
            ${button('next',choice>saved?'查看分解示例':choice===saved?'完成':choice===0?'关闭自动分解':'缩小分解范围','primary')}`);
    }
    function confirm() {
        const q = choice-1;
        if (mode==='error') return sheet('设置未生效',`<div class="info">${image('shield')}
            已刷新，仍然只拆普通装备<p>本次没有扩大分解范围</p></div>${button('retry','重新查看设置','primary')}`);
        if (choice <= saved || received) {
            return sheet(received?'设置已保存':'自动分解',`<div class="info">${image(choice?'stone':'shield')}
                ${title[choice]}<p>${choice?'只处理新掉落，换下的旧装入包':'保留新装备，背包满时留在地上'}</p></div>
                ${button('edit','返回设置','primary')}`);
        }
        const item = (n,tag) => `<div class="item"><small>${tag}</small>${tile(n)}<span class="grade">${grade[n]} · 星砂戒指</span></div>`;
        return sheet('确认自动分解',`
            <div class="caption">${q ? '最高分解到<strong>'+grade[q]+'</strong>，含更低品质' : '只分解<strong>普通</strong>装备'}</div>
            <div class="box" style="margin-top:12px">
                <div class="sides"><span>同部位示例</span><span class="sub">均为 Lv.23</span></div>
                <div class="compare">${item(3,'身上穿戴')}
                    <div class="delta"><span>试换后</span><b>攻击 −${[8,6,3][q]}</b><span>其余不变</span></div>
                    ${item(q,'新掉落')}</div>
                <div class="reward">${image('stone')}分解新戒指　晶石 +${choice}</div>
            </div>
            <div class="rule"><div><b>有提升就留</b>攻防、生命、移速任一提高</div>
            <div><b>也会保留</b>能补位、凑套装或提升精通的装备</div></div>
            <div class="warning">${choice===3?'含首领掉落的稀有装备，':''}分解后无法找回</div>
            <div class="cta">${button('cancel','取消','cancel')}${button('save',saved?'确认扩大范围':'确认开启')}</div>`);
    }
    function field() {
        const receipt = content => `<div class="receipt">${content}</div>`;
        const card = (q,tag,desc,go='')=>receipt(`${tile(q)}<div class="copy"><span class="badge">${tag}</span>${grade[q]} · 星砂戒指<span class="sub">${desc}</span></div>${go?button('compare',go+' ›'):''}`);
        if (mode==='manual') return card(3,'已留包','神器及以上须手动分解','详情');
        if (mode==='trade') return card(2,'已留包','<em>攻击 −4</em><strong>防御 +2</strong>','对比');
        if (mode==='full') return '<span class="full-count">40/40</span>'+card(3,'留在地面','背包已满，请先腾出空间');
        if (mode==='error') return card(2,'已留包','当前只拆普通装备','详情');
        if (!choice) return card(2,'已留包','自动分解已关闭','详情');
        const sum = choice*(choice+1)/2;
        return receipt(`${image('stone','icon blue')}<div class="copy">
            <div class="earn">已分解 ${choice} 件 <b>晶石 +${sum}</b></div>
            <span class="sub">${grade.slice(0,choice).map(g=>g+' 1').join('　')}</span></div>${button('edit','设置 ›')}`);
    }
    function render(note) {
        el('settings').innerHTML=settings();
        el('confirm').innerHTML=confirm();
        el('field').innerHTML=field();
        document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
        el('note').textContent=note || explain[mode];
        scale();
    }
    function scale(){
        document.querySelectorAll('.phone').forEach(p=>p.style.transform='scale('+p.parentElement.getBoundingClientRect().width/390+')');
    }
    const go = id => {
        if (innerWidth <= 970) el(id).parentElement.scrollIntoView({block:'center',behavior:'smooth'});
    };
    document.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if (!b) return;
        const {act,q,mode:scenario}=b.dataset;
        let note, dest;
        if (scenario) {
            mode=scenario; wear=true; saved=1; choice=mode==='off'?0:3;
            received=mode==='off';
            if(received) saved=0;
            dest=mode==='error'?'confirm':'field';
        } else if(q!==undefined) {
            choice=Number(q); received=false; mode=choice?'base':'off';
            note=title[choice]+'。右侧或下方是生效后的结果预览。';
        } else if (act==='wear') {
            wear=!wear;
            note='两个开关相互独立。仅演示穿戴设置，分解范围保持不变。';
        } else if (act==='next' && choice>saved) {
            mode='base'; received=false; dest='confirm';
            note='本次将分解范围扩大到'+grade[choice-1]+'。点确认后才会生效。';
        } else if(act==='save'||act==='next') {
            saved=choice; received=true; mode=choice?'base':'off'; dest='field';
            note='已演示保存。'+title[saved]+'，原背包里的装备不受影响。';
        } else if(act==='cancel'){
            choice=saved; received=false; mode=choice?'base':'off'; dest='settings';
            note='已取消修改，分解范围保持为「'+choices[saved]+'」。';
        } else if(act==='retry'||act==='edit'){
            mode=choice?'base':'off';received=false;dest='settings';note='在第一屏重新选择分解范围。';
        } else if(act==='compare'){
            note='实际游戏将沿用装备详情入口。本稿仅预览拾取结果，不会执行分解。';
        }
        render(note);
        if(dest)go(dest);
    });
    window.addEventListener('resize',scale);
    render();
})();
