(() => {
    const { armor, slots, weights, total, measure } = globalThis.EQ03;
    const el = id => document.getElementById(id);
    const symbol = '<svg aria-hidden="true"><use href="#weight"/></svg>';
    const item = n => `<i class="art" style="background-position:${n%5*25}% ${Math.floor(n/5)*20}%"></i>`;
    const slot = (n, tag = '', cls = '') => `<span class="tile ${cls}">${item(n)}${tag?`<b>${tag}</b>`:''}</span>`;
    const press = (to, text, cls = '') => `<button class="${cls}" data-go="${to}">${text}</button>`;
    const stats = [
        { armor:'轻', type:'星砂', n:13, def:55, wt:8, load:30, speed:'158', count:3 },
        { armor:'重', type:'青岚', n:23, def:61, wt:12, load:34, speed:'154.8', count:2 },
    ];
    function overview(heavy=false,mode='base') {
        const a = stats[+heavy], alt = stats[+!heavy];
        const reserve=mode==='reserve', full=mode==='full';
        const worn = [[0,'锁'],[a.n,a.armor],[4,'轻'],[7,''],[2,'重'],[8,''],[5,'轻'],[6,'']];
        const cell=(n,k)=>reserve&&[6,7,8].includes(n)?'<span class="tile empty"></span>':slot(n,k);
        return `<div class="hero-tag">轻甲精通 ${a.count}/4 · 横拖角色转身</div>
            ${worn.map(([n,k],i)=>`<div class="worn" style="left:${i<4?22:306}px;top:${175+i%4*66.5}px">${cell(n,k)}</div>`).join('')}
            <div class="stats"><span>${item(0)}攻击 ${reserve?34:70}</span><span><img src="../client/assets/icons/shield.svg" alt="">防御 ${reserve?40:a.def}</span><span><img src="../client/assets/icons/heart.svg" alt="">生命 ${reserve?105:134}</span></div>
            ${press(heavy?'heavyInfo':'detail',`${symbol}负重 ${reserve?27:a.load} / 32 <i class="track"><i style="width:${(reserve?27:a.load)/40*100}%"></i></i><b>移速 ${a.speed}${heavy?'　−2%':''}</b> <span>›</span>`,'load '+(heavy?'warn':''))}
            <div class="inventory">
                <div class="inv-head"><strong>背包　${full?40:12}/40</strong><span>⟳ 自动</span><span>整理</span></div>
                <div class="tiles">
                    ${full?slot(16,'','legend'):press(heavy?'reverse':'compare',slot(alt.n,alt.armor)+(heavy?'<small>减重</small>':'<small>对比</small>'),'chosen')}
                    ${[[16,'','legend'],[0,'','gold'],[8,'','fine'],[4,'','plain'],[23,'布','plain'],[15,'轻','blue'],[20,'','fine'],[23,'皮','plain'],[22,'轻','plain'],[25,'轻','gold'],[27,'','gold']].map(x=>slot(...x)).join('')}
                    ${full?slot(6)+slot(4,'轻')+slot(2,'布'):'<span class="tile empty"></span>'.repeat(3)}
                </div>
            </div>`;
    }
    function modal(title, body, cls='') {
        return `<div class="shade"><div class="modal ${cls}"><div class="tab">${title}</div>${body}</div></div>`;
    }
    function detail(heavy) {
        const a = stats[+heavy];
        const parts = [['武器',0,5],['重甲冠',2,6],[a.armor+'甲袍',a.n,a.wt],['轻甲裤',4,5],['轻甲靴',5,3],['项链',6,1],['戒指',7,1],['手镯',8,1]];
        return modal('穿戴负重',`<div class="summary ${heavy?'hot':''}">${symbol}<div>负重 ${a.load} / 32<small>${heavy?'超出 2 点':'还可增加 2 点'}</small></div><div>移速 ${a.speed}<small>${heavy?'负重 −2%':'未减速'}</small></div></div>
            <div class="parts">${parts.map(([name,n,w])=>`<span>${item(n)}${name}<b>${w}</b></span>`).join('')}</div>
            <p>只算身上装备，背包和仓库不计重。<br>超过 32 点后，每点减 1% 基础移速。<br>负重最多减速 8%。</p>
            <div class="tip">${heavy?'换回包里的星砂轻甲袍可减 4 点':'再加 2 点，移速仍是 158'}<small>${heavy?'移速可恢复至 158，防御会少 6 点':'强化、附魔和提升品质不加重量'}</small></div>
            ${press(heavy?'done':'base','返回背包','primary')}`,'info');
    }
    function pickup(scene) {
        const full = scene==='full', reserved = scene==='reserve';
        const label = full?'包已满':'已留包';
        const msg = full?'仍在地面，腾出空位再拾取':reserved?'穿后余 1 点，空槽预留 3 点':'防御 +6　穿上后移速 −2%';
        return `<span class="capacity">${full?40:12}/40</span>
            <div class="pickup">${slot(23,'重')}<div><b>${label}</b> 青岚·重甲袍<small>${msg}</small></div>
            ${full?'':press(reserved?'reservedCompare':'compare','对比 ›','go')}</div>`;
    }
    function compare(heavy=false,reserved=false) {
        const a=stats[+heavy], b=stats[+!heavy];
        const card=(x,label)=>`<div class="piece"><strong>${label}</strong>${slot(x.n,x.armor)}${x.type}·${x.armor}甲袍<small>神器 · Lv.23 · 重 ${x.wt}</small></div>`;
        const title = reserved?'空槽预留':'上衣对比';
        const desc = reserved?'预留只用于自动穿戴':(heavy?'减重 4 点，恢复原速':'超出 2 点，移速 −2%');
        if(reserved) return modal(title,`<div class="summary">${symbol}<div>负重 27 / 32<small>当前余量 5 点</small></div><div>移速 158<small>未减速</small></div></div>
            <div class="pieces">${card(a,'当前穿戴')}${card(b,'准备穿上')}</div>
            <div class="line"><span>穿后负重</span><b>31 / 32</b><strong>余 1 点</strong></div>
            <div class="line"><span>三个空槽</span><b>项链、戒指、手镯</b><strong>共 3 点</strong></div>
            <div class="tip">${desc}<small>现在手动穿上不会减速。再补齐三件首饰会达到 34 点，移速 −2%。</small></div>
            ${press('base','知道了','primary')}`,'info');
        return modal(title,`<div class="subtitle">御剑使　·　装备属性预览</div>
            <div class="pieces">${card(a,'当前穿戴')}${card(b,'准备穿上')}</div>
            <div class="line"><span>防御</span><b>${a.def} → ${b.def}</b><strong class="${heavy?'minus':''}">${heavy?'−6':'+6'}</strong></div>
            <div class="line"><span>负重</span><b>${a.load} → ${b.load}</b><strong>舒适线 32</strong></div>
            <div class="line ${heavy?'cool':'warm'}"><span>移速</span><b>${a.speed} → ${b.speed}</b><strong>${heavy?'恢复':'−2%'}</strong></div>
            <p class="retain">攻击、生命、套装奖励不变<br>轻甲精通 ${a.count}/4 → ${b.count}/4</p>
            <div class="tip ${heavy?'':'amber'}">${desc}<small>原上衣放回背包，不额外占格</small></div>
            <div class="actions">${press(heavy?'done':'keep','保留当前','secondary')}${press(heavy?'restored':'done',heavy?'穿回轻甲':'穿上重甲','primary')}</div>`);
    }
    function outcome(heavy) {
        const a=stats[+heavy];
        return `<div class="toast ${heavy?'slow':''}">${symbol}<div>已穿上${a.type}·${a.armor}甲袍<small>负重 ${a.load}　移速 ${a.speed} ${heavy?'(−2%)':'已恢复'}</small></div></div>`;
    }
    const notes={
        base:'三幅画面依次展示穿戴、拾取、对比。可点负重条、拾取卡或右侧按钮查看后续状态。',
        detail:'只有穿在身上的装备计重。负重线以内保持原速，超过时显示需要减掉多少点。',
        reserve:'空槽预留单独举例。还缺三件首饰，穿上后只余 1 点。自动穿戴暂缓，手动穿戴仍可继续。',
        full:'满包时没能自动穿上的重甲留在地面。卡片不显示已入包，也不提供虚假的对比入口。',
        done:'示例已手动换装，移速降低 2%。点第一格可重新比较包里的轻甲。手动操作不会新增自动换回记录。',
        keep:'已保留当前装备。青岚重甲袍仍在背包，移速保持 158。',
        reverse:'背包中的星砂轻甲袍能减 4 点。手动穿回会少 6 点防御，移速恢复至 158。',
        restored:'已手动穿回轻甲，移速恢复至 158。自动穿戴不会立即把背包里的重甲穿上。',
        heavyInfo:'超重时明细提供减重示例。只有玩家确认换装后才会改变属性。',
    };

    function scene(mode) {
        const key = mode==='reservedCompare'?'reserve':mode==='compare'?'base':mode;
        const heavy=['done','reverse','heavyInfo'].includes(key);
        const before=overview(false,key), after=overview(heavy,key);
        el('bag').innerHTML=after+(['detail','heavyInfo'].includes(key)?detail(heavy):'');
        el('field').innerHTML=pickup(key);
        const third=el('compare');
        if(key==='full'){
            third.classList.add('field');
            third.innerHTML=pickup('full')+modal('背包已满',`<div class="subtitle">尚未拾取</div>${slot(23,'重')}<h3>青岚·重甲袍</h3><p>穿上会降低移速，未自动替换。<br>请先整理背包，再回来拾取。</p>${press('base','返回示例','primary')}`,'info full');
        } else {
            third.classList.remove('field');
            third.innerHTML=['done','restored','heavyInfo'].includes(key)?after+outcome(heavy):key==='keep'?before:`${after}${compare(heavy,key==='reserve')}`;
        }
        if(key==='reserve'){
            el('bag').innerHTML=before+modal('空槽预留',`<div class="summary">${symbol}<div>已穿 5 件<small>负重 27 / 32</small></div><div>移速 158<small>未减速</small></div></div>
                <div class="jewels">${[6,7,8].map((n,i)=>`<div>${slot(n,'','plain')}${['项链','戒指','手镯'][i]}<small>预留 1 点</small></div>`).join('')}</div>
                <p>三个空槽共预留 3 点。<br>自动穿戴时还可以增加 2 点。</p><div class="tip">背包物品不计重<small>预留只影响自动选择，不会减速</small></div>${press('base','返回示例','primary')}`,'info');
        }
        if(key==='full') el('bag').innerHTML=before+modal('收纳空间',`<div class="summary">${symbol}<div>负重 30 / 32<small>未减速</small></div><div>背包 40/40<small>已满</small></div></div><p>背包已装满，但身上仍只有 30 点重量。<br>可以使用快捷分解整理空间。</p>${press('base','返回示例','primary')}`,'info');
        el('note').textContent=notes[key];
        document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===key)));
        if (innerWidth<880 && ['compare','reservedCompare','reverse','done','restored','keep'].includes(mode))
            third.scrollIntoView({block:'center'});
    }
    document.addEventListener('click',e=>{
        const b=e.target.closest('[data-scene],[data-go]');
        if(b) scene(b.dataset.go || b.dataset.scene);
    });
    const resize=()=>document.querySelectorAll('.view').forEach(v=>v.firstElementChild.style.transform=`scale(${v.getBoundingClientRect().width/390})`);
    window.addEventListener('resize',resize);
    scene('base');
    resize();

    const job=el('job'), steps=el('steps');
    steps.innerHTML=Array.from({length:7},(_,i)=>`<option value="${i}">${i} 级　+${i*5}%</option>`).join('');
    let parts=[3,3,2,2];
    el('matrix').innerHTML='<strong>部位</strong>'+armor.map((name,i)=>`<button data-all="${i}" aria-label="全套${name}">${name}</button>`).join('')+
        slots.map((name,i)=>`<span>${item([2,3,4,5][i])}${name}</span>`+
            weights[i].map((w,t)=>`<button data-slot="${i}" data-kind="${t}" aria-label="${name} ${armor[t]} ${w} 点">${w}</button>`).join('')).join('');
    function calculate(){
        const {weight,limit,drag,speed}=measure(total(parts),job.value,+steps.value);
        const diff=limit-weight;
        const unburdened=measure(0,job.value,+steps.value).speed;
        const net=5*steps.value-drag;
        const distance=speed*0.9;
        const changes=parts.flatMap((kind,i)=>weights[i].map((w,k)=>({i,k,save:weights[i][kind]-w})))
            .filter(x=>x.save>0).sort((a,b)=>a.save-b.save);
        const alternative=changes.find(x=>x.save>=-diff)??changes.at(-1);
        const tip=diff>=0?`还可增加 ${diff} 点重量。`:
            `例如将${slots[alternative.i]}改为${armor[alternative.k]}可减 ${alternative.save} 点${alternative.save>=-diff?'，恢复原速。':`，还需减 ${-diff-alternative.save} 点。`}`;
        document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(parts[b.dataset.slot]===+b.dataset.kind)));
        document.querySelectorAll('[data-all]').forEach(b=>b.setAttribute('aria-pressed',String(parts.every(x=>x===+b.dataset.all))));
        el('result').innerHTML=`<div class="metrics"><div>穿戴负重<strong>${weight} / ${limit}</strong></div>
        <div>负重影响<strong class="${drag?'cost':''}">${drag?'−'+drag+'%':'无'}</strong></div><div>实际移速<strong>${speed.toFixed(1)}</strong></div></div>
        <p>轻步 +${5*steps.value}%，负重 −${drag}%，合计${net===0?'与基础移速相同':(net>0?' +':' −')+Math.abs(net)+'%'}。<br>${tip} ${job.value==='血怒战士'?'血怒战士的舒适线为 35 点。':''}</p>
        <h3>0.9 秒内可以移动多远？</h3>
        <div class="bar"><span>不计负重</span><div><i style="width:${unburdened/206*100}%"></i></div><b>${(unburdened*.9).toFixed(1)}</b></div>
        <div class="bar active"><span>当前搭配</span><div><i style="width:${speed/206*100}%"></i></div><b>${distance.toFixed(1)}</b></div>
        <p>按弧光横扫预警 1.15 秒、反应 0.25 秒、空地全速估算。${speed<155?'最快的远距追兵会逐渐靠近。':'当前移速高于远距追赶上限 155。'}</p>`;
    }
    el('matrix').addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(!b) return;
        if('all' in b.dataset) parts.fill(+b.dataset.all);
        else parts[b.dataset.slot]=+b.dataset.kind;
        calculate();
    });
    [job,steps].forEach(s=>s.addEventListener('change',calculate));
    el('reset').onclick=()=>{parts=[3,3,2,2];job.value='御剑使';steps.value='0';calculate();};
    calculate();
})();
