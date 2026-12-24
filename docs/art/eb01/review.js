// EB01 R1 离线分镜。只读固定采样和已有美术，不运行战斗、不读写存档。
const $ = selector => document.querySelector(selector);
const screenCanvas = $('#screen');
const g = screenCanvas.getContext('2d');
g.scale(2, 2);
const images = {};
const tabs = [...document.querySelectorAll('nav button')];
const play = $('#play'), slider = $('input');
let section = 0, choice = 2, now = 6000, playing = false, last = 0;
const pages = [
    {
        title: '让怪群走出桥口',
        desc: '12 只果冻从左岸追向剑士。切换方案，看看同一时刻还有几只挤在桥头。',
        choices: ['现版', '只加宽', '加宽＋调整寻路'],
        notes: '种子 2026 的数值模拟，每 250 毫秒采样。进入虚线圈就能转向下一个目标。越过出口线并到达对岸的怪物，每只只记一次。桥面与水色为示意。',
    },
    {
        title: '隔一条河，留一片草地',
        desc: '保留晨曦石桥和出生溪流。向外每两条河保留一条，腾出的河床铺成能直走的草地，留住原来的小路。',
        choices: [],
        stats: [['河轴间距','3 → 6 格'],['沿河桥距','640'],['样区内河道','4 → 2']],
        notes: '同一片 12 格宽的区域。星号是晨曦石桥，河道和弯曲程度仅作示意。保留的河与桥都在原位，地图同步移除已填平河段的桥梁标记。',
    },
    {
        title: '弧光横扫，向侧面闪开',
        desc: '精英抬手后不再转向。看到红扇就往侧面走，黄金弧线到头时，扇形内只结算一次伤害。',
        choices: ['向右躲开','原地受击','击杀取消','桥上暂缓'],
        stats: [['提前预警','1.15 秒'],['范围','90° 扇形'],['半径','132']],
        notes: '示例由琥珀近卫出招。预警开始后 0.25 秒起步。桥上或没有安全退路时，暂缓这次新招，精英继续追击。预警中击杀精英会立即撤掉红区。',
    },
    {
        title: '空心雷环，进退都能躲',
        desc: '两条红线之间才会落雷。靠近精英躲进内圈，或撤到外圈以外。内圈仍保留怪物碰撞。',
        choices: ['退到圈外','贴近内圈','原地受击','击杀取消'],
        stats: [['提前预警','1.35 秒'],['内半径','70'],['外半径','140']],
        notes: '示例由石壳团子出招。金弧走满后只命中一次，不附带麻痹或持续伤害。双圈边界也算命中，精英在桥上时暂缓这次新招。',
    },
];

function box(x,y,w,h,r,fill) {
    g.beginPath();
    g.roundRect(x,y,w,h,r);
    g.fillStyle = fill;
    g.fill();
}
function dot(x,y,r,fill,outline,width = 1) {
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    g.fillStyle = fill;
    g.fill();
    if (outline) {
        g.lineWidth = width;
        g.strokeStyle = outline;
        g.stroke();
    }
}
function type(text,x,y,size=15,color='#fff',align='center') {
    g.fillStyle=color;
    g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
    g.textAlign=align;
    g.textBaseline='middle';
    g.fillText(text,x,y);
}
function sprite(name,cols,rows,index,x,y,size,flip=false) {
    const img=images[name];
    if (!img?.naturalWidth) return;
    const w=img.width/cols, h=img.height/rows;
    g.save();
    g.translate(x,y);
    if (flip) g.scale(-1,1);
    g.drawImage(img,index%cols*w,Math.floor(index/cols)*h,w,h,-size/2,-size/2,size,size);
    g.restore();
}
function actor(x,y,moving=false,left=false,size=88) {
    sprite(moving?'hero_moves':'hero_states',moving?4:3,2,moving?Math.floor(now/90)%4:0,x,y,size,left);
}
function line(pts,color,width=1,dash=[]) {
    g.save();
    g.lineWidth=width;
    g.strokeStyle=color;
    g.setLineDash(dash);
    g.beginPath();
    for (const [x,y] of pts) g.lineTo(x,y);
    g.stroke();
    g.restore();
}
function caption(title,subtitle) {
    box(19,19,352,65,18,'#123e39ec');
    type(title,195,42,17);
    type(subtitle,195,65,13,'#d9ebcb');
}
function label(str) {
    box(60,617,270,45,22,'#123e39ed');
    type(str,195,640,16,'#fff4be');
}
function grass() {
    g.fillStyle='#b5db79';
    g.fillRect(0,0,390,693);
    if (images.turf?.naturalWidth) g.drawImage(images.turf,0,0,693,693);
    for(let j=0;j<185;j++){
        const x=j*193.43%390, y=j*j*83.71%693;
        line([[x-2,y-3],[x,y],[x+3,y-4]],'#598e3d30',1.5);
        if (j%7===0 && (x<55||x>334||y<115||y>550)) {
            for (let a=0;a<6;a++) dot(x+4*Math.cos(a*1.047),y+4*Math.sin(a*1.047),2.6,'#fffddc');
            dot(x,y,2.3,'#ffbb32');
        }
    }
}
function stoneBridge(half) {
    const shape = [];
    for (const d of [-1,1])
        for (const v of [-59,-54,-16,16,54,59]) {
            const x = v*d;
            shape.push([x,-.67*x+d*half*(1+.23*Math.min(1,Math.max(0,(Math.abs(x)-16)/38)))]);
        }
    g.save();
    g.beginPath();
    for(const [x,y] of shape) g.lineTo(x,y);
    g.closePath();
    g.fillStyle='#aa9076';
    g.shadowColor='#274e4380';
    g.shadowBlur=6;
    g.shadowOffsetY=6;
    g.fill();
    g.shadowColor='transparent';
    g.clip();
    g.rotate(Math.atan(-.67));
    for(let row=-5;row<5;row++)
        for (let col=-5;col<=5;col++) {
            const x=col*30+(row%2)*15, y=row*18;
            box(x,y,29,17.5,3,'#ccaf8e');
            box(x,y,29,15,3,['#f2dfbc','#f1e2cf','#e7d1b7'][Math.abs(row*7+col)%3]);
            box(x+2,y,25,1,1,'#fff5d6');
        }
    g.restore();
}
function bridge() {
    grass();
    const lo = Math.floor(now/250), mix = now/250-lo;
    const a=samples[choice][lo], b=samples[choice][Math.min(lo+1,60)];
    g.save();
    g.translate(184,359);
    g.scale(.8,.8);
    // 以晨曦斜桥中心为原点。此处只画水色和桥面，数值取自独立采样。
    const river=[];
    for(let y=-137;y<450;y+=2)
        river.push([y<=60?1.37*y:y<110?82.2+.72*(y-60):118.2+9*Math.sin((y-110)/81),y]);
    g.lineCap='round';
    for (const [radius,color] of [[44,'#87af58'],[39,'#f1de9f'],[36,'#2eb7b2'],[30,'#54cecb'],[24,'#72d8d0']]) {
        g.beginPath();
        for (const [x,y] of river) g.lineTo(x-radius,y);
        for (let i=river.length-1;i>=0;i--) g.lineTo(river[i][0]+radius,river[i][1]);
        g.fillStyle=color;
        g.fill();
        dot(...river[0],radius,color);
    }
    for (let i=4;i<river.length;i+=7) {
        const [x,y]=river[i];
        line([[x+(i%27)-19,y],[x+(i%27)-12,y-1]],'#f3ffefb8',2);
    }
    stoneBridge(choice ? 66 : 38);
    for (const d of [-1,1]) {
        g.setLineDash([5,3]);
        dot(d*70,-d*46.9,choice===2?29:5,'#fffcd530','#674b33',2);
        g.setLineDash([]);
        dot(d*70,-d*46.9,2,'#604835');
    }
    line([[58,-182],[58,78]],'#174942bb',1.5,[5,5]);
    type('出口线',58,-198,15,'#18493d');
    actor(180,-74,false,true,78);
    for (let j=1;j<a.length;j+=2) {
        const x=a[j]+mix*(b[j]-a[j]), y=a[j+1]+mix*(b[j+1]-a[j+1]);
        dot(x,y+6,13,'#21493430');
        sprite('jelly_faces',3,1,0,x,y-3,37);
    }
    g.restore();
    caption(['现版石桥','只加宽桥面','宽桥与新寻路范围'][choice],'同一桥口  /  12 只果冻  /  由西向东');
    box(91,522,208,62,16,'#fff9e7e8');
    type('累计通过',148,553,16,'#355f50');
    type(a[0]+' / 12',235,553,23,'#006658');
    label('种子 2026   ·   '+(now/1000).toFixed(2)+' 秒');
}
function mapView() {
    g.fillStyle='#e6efda';
    g.fillRect(0,0,390,693);
    caption('同一片荒境 · 河道疏减','横向 12 个区块  /  示意图');
    for (let step=0;step<2;step++) {
        const y=105+step*265;
        type(step?'R1　保留 2 条河':'现版　4 条河',23,y+10,17,'#1c4d44','left');
        type(step?'相隔 6 格':'相隔 3 格',367,y+10,14,'#477461','right');
        g.save();
        g.beginPath();
        g.roundRect(21,y+34,348,207,14);
        g.clip();
        g.translate(21,y+34);
        g.fillStyle='#b6d97e';
        g.fillRect(0,0,348,210);
        for(let n=0;n<140;n++){
            const x=n*47.3%348, q=n*n*31.8%208;
            dot(x,q,n%8+2,'#9ccc6e');
            if(n%4===0&&Math.abs(q-105)>24) {
                dot(x,q+3,6,'#699a54');
                dot(x,q,6,'#8cba56');
            }
        }
        for(let j=1;j<=12;j++) line([[j*29,0],[j*29,207]],'#ffffff48');
        for(let j=1;j<=7;j++) line([[0,j*29],[348,j*29]],'#ffffff48');
        for (let i=0;i<4;i++) {
            const x=43.5+i*87;
            if (step && !(i%2)) continue;
            const r=Array.from({length:230},(_,m)=>[x+4*Math.sin((m-10)/13+i),m-10]);
            line(r,'#ebdc98',13);
            line(r,'#229eac',9);
            line(r,'#60d4d2',6);
            for(let j=0;j<4;j++) {
                const q=9+((i+1)*9)%47+j*47 - (i===1?18:0);
                if(q>202) continue;
                box(x-12,q-4,24,9,2,'#896342');
                box(x-12,q-3,24,6,1,'#f7d499');
            }
        }
        line([[4,103],[344,103]],'#fffae3',3,[5,4]);
        dot(130.5,103,12,'#174f48','#fff4bc',2);
        type('★',130.5,104,13,'#ffe073');
        g.restore();
    }
    label('★   晨曦石桥保留在原位');
}
function danger(ring,progress,hit) {
    const x=195,y=286;
    g.beginPath();
    if(ring) {
        g.arc(x,y,140,0,2*Math.PI);
        g.moveTo(x+70,y);
        g.arc(x,y,70,0,2*Math.PI);
    } else {
        g.moveTo(x,y);
        g.arc(x,y,132,Math.PI*.25,Math.PI*.75);
        g.closePath();
    }
    g.fillStyle=hit?'#ff623a8c':'#ff52454d';
    g.fill('evenodd');
    g.strokeStyle='#ba2626';
    g.lineWidth=2.8;
    g.stroke();
    g.strokeStyle='#ffddd0';
    g.lineWidth=.8;
    g.stroke();
    g.beginPath();
    const start=ring?-Math.PI/2:Math.PI/4;
    g.arc(x,y,ring?135:127,start,start+progress*Math.PI*(ring?2:.5));
    g.lineWidth=4;
    g.strokeStyle='#ffed7b';
    g.stroke();
    if (ring) {
        for (let j=0;j<8;j++) {
            g.save();
            g.translate(x,y);
            g.rotate(j*Math.PI/4);
            line([[-5,99],[2,104],[-2,108],[6,114]],'#ffed8e',2);
            g.restore();
        }
    }
}
function skill() {
    grass();
    if(images.meadow?.naturalWidth) g.drawImage(images.meadow,-17,-19,424,730);
    const ring = section===3, duration=ring?1350:1150;
    const cancel=choice===(ring?3:2) && now>=650;
    const hold=!ring&&choice===3;
    const resolved=now>=duration;
    const fail=choice===(ring?2:1);
    const speed=158, elapsed=Math.max(0,now-250);
    const dist=choice===0?(ring?68:109):ring&&choice===1?-54:0;
    const moved=Math.sign(dist)*Math.min(Math.abs(dist),speed*elapsed/1000);
    const px=195+(ring?0:moved), py=386+(ring?moved:0);
    if (hold) {
        grass();
        line([[66,-20],[142,210],[209,333],[388,730]],'#6ed4d2',60);
        g.save();
        g.translate(195,335);
        stoneBridge(66);
        g.restore();
    }
    if (!cancel && !hold && now<duration+180) danger(ring,Math.min(1,now/duration),resolved);
    if (!cancel) {
        sprite('creatures',3,2,ring?1:4,195,286,75);
        box(174,240,42,5,2,'#552f28');
        box(175,241,39,3,1,'#ffca49');
        const top=ring?100:208;
        box(144,top,102,26,13,'#24463fda');
        type(ring?'石壳团子':'琥珀近卫',195,top+13,14,'#fff1b2');
    }
    if (resolved && fail) sprite('hero_states',3,2,1,px,py,88);
    else actor(px,py,Math.abs(moved)<Math.abs(dist) && elapsed>0,dist<0);
    if (resolved && fail) {
        box(px-28,py-70,56,24,12,'#973524');
        type('命中',px,py-58,14);
    }
    const title=hold?'暂缓施放':cancel?'预警解除':ring?'空心雷环':'弧光横扫';
    const hint=hold?'桥面上继续追击':cancel?'精英被击败，不再结算伤害':
        resolved?(fail?'仍在红区，受到一次伤害':'已离开红区，本次没有受伤'):
        ring?'靠近内圈，或撤到外圈以外':'朝侧面走，离开红扇';
    caption(title,hint);
    dot(68,562,46,'#ffffff3b','#ffffffbc',1.7);
    const shift=dist&&elapsed>0&&Math.abs(moved)<Math.abs(dist)?Math.sign(dist)*24:0;
    dot(68+(ring?0:shift),562+(ring?shift:0),18,'#ffffffbd');
    label(hold?'桥面追击  ·  暂缓横扫':cancel?'击杀取消  ·  无伤害':resolved?
        (fail?'原地停留  ·  受击':'成功躲开  ·  无伤害'):
        '锁定位置  ·  '+((duration-now)/1000).toFixed(2)+' 秒后出手');
}
function render() {
    g.save();
    g.clearRect(0,0,390,693);
    if (!section) bridge();
    else if (section===1) mapView();
    else skill();
    g.restore();
    slider.value=now;
    $('output').textContent=(now/1000).toFixed(2)+' 秒';
}
function pause() {
    playing=false;
    play.textContent='回放';
    cancelAnimationFrame(last);
}
function animate() {
    if(playing) { pause(); return; }
    now=0;
    const start=performance.now();
    playing=true;
    play.textContent='暂停';
    function tick(t) {
        now=Math.max(0,Math.min(Number(slider.max),t-start));
        render();
        if(now>=Number(slider.max)) pause();
        else last=requestAnimationFrame(tick);
    }
    last=requestAnimationFrame(tick);
}
function selectOption(index,auto=false) {
    pause();
    choice=index;
    [...$('.options').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===index));
    const stats = section===0 ? [
        ['桥面宽度',choice===0?'76':'132'],
        ['到达半径',choice===2?'29':'5'],
        ['15 秒通过',[6,7,12][choice]+' / 12'],
    ] : pages[section].stats;
    $('#stats').innerHTML=stats.map(([title,value])=>'<div><span>'+title+'</span><b>'+value+'</b></div>').join('');
    if (section>1 && auto) {
        now=Number(slider.max);
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches) animate();
    }
    render();
}
function selectPage(index) {
    section=index;
    const p=pages[index];
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===index));
    screenCanvas.setAttribute('aria-label',p.title+'。'+p.desc);
    $('#serial').textContent='EB01-0'+(index+1)+'   /   R1　'+['通行模拟','布局示意','技能分镜','技能分镜'][index];
    $('h1').textContent=p.title;
    $('#description').textContent=p.desc;
    $('#notes').textContent=p.notes;
    $('.controls').hidden=$('.options').hidden=index===1;
    $('.options').replaceChildren(...p.choices.map((name,j)=>{
        const button=document.createElement('button');
        button.textContent=name;
        button.onclick=()=>selectOption(j,true);
        return button;
    }));
    slider.max=[15000,0,1650,1850][index];
    now=[6000,0,970,860][index];
    selectOption(index?0:2);
}
tabs.forEach((b,i)=>b.onclick=()=>selectPage(i));
play.onclick=animate;
slider.oninput=()=>{ pause(); now=Number(slider.value); render(); };
selectPage(0);
for (const name of ['creatures','hero_moves','hero_states','jelly_faces','meadow','turf']) {
    const img=images[name]=new Image();
    img.onload=render;
    img.onerror=()=>{ $('#notes').textContent='未能加载 '+name+'，请从项目内打开本页。'; };
    img.src='../client/assets/'+name+'.webp';
}
