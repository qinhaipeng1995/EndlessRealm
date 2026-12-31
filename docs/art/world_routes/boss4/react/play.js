'use strict';
(async()=>{
    const $=id=>document.getElementById(id),api=Reactions,ctx=$('movie').getContext('2d');
    let t=-210,run=true,small=false,spark=true,speed=.5,then=0;
    const rates=[...$('rate').children],btns=[];
    await api.ready;
    $('actors').innerHTML=api.list.map(m=>'<div>'+m.name+'<small>'+m.action+'</small></div>').join('');
    api.list.forEach((m,i)=>{
        const row=document.createElement('div');
        row.innerHTML='<a href="'+m.id+'.png" target="_blank">'+m.name+' ↗<small>'+m.timing[6]+' 毫秒</small></a>';
        btns.push([]);
        m.labels.forEach((str,k)=>{
            const bt=document.createElement('button'),c=document.createElement('canvas');
            c.width=160;c.height=160;
            const g=c.getContext('2d'),[x,y,w,h]=api.boxes[m.id][k],scale=.32;
            g.drawImage(m.img,x,y,w,h,80-w*scale/2,148-h*scale,w*scale,h*scale);
            bt.append(c,str);bt.title=m.name+' · '+str;bt.onclick=()=>seek(m.timing[k]);
            row.append(bt);btns[i].push(bt);
        });
        $('frames').append(row);
    });
    function draw(){
        const val=Math.max(-240,Math.min(479,Math.round(t)));
        if(small){
            const dpr=window.devicePixelRatio||1,W=Math.round($('stage').clientWidth*dpr);
            if(ctx.canvas.width!==W){ctx.canvas.width=W;ctx.canvas.height=Math.round(W*430/1200)}
            api.scene(ctx,t,1200*dpr/W,spark);
        }else{
            if(ctx.canvas.width!==1800){ctx.canvas.width=1800;ctx.canvas.height=645}
            api.scene(ctx,t,false,spark);
        }
        $('slider').value=val;$('ms').textContent=t>479?'已恢复':(val>0?'+':'')+val+' 毫秒';
        api.list.forEach((m,i)=>btns[i].forEach((bt,k)=>bt.classList.toggle('current',k===api.phase(m,t))));
        $('play').textContent=run?'暂停':'播放';
    }
    function seek(v){run=false;t=v;draw()}
    function again(){run=true;t=-55;then=performance.now();draw()}
    function frame(now){
        if(run){
            if(then)t+=Math.min(90,Math.max(0,now-then))*speed;
            if(t>850)t=-240;
            draw();
        }
        then=now;requestAnimationFrame(frame);
    }
    rates.forEach((item,i)=>item.onclick=()=>{
        speed=[1,.5,.25][i];rates.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
    });
    $('size').onclick=()=>{small=!small;$('size').setAttribute('aria-pressed',small);draw()};
    $('spark').onclick=()=>{spark=!spark;$('spark').setAttribute('aria-pressed',spark);draw()};
    $('slider').oninput=e=>seek(+e.target.value);
    $('play').onclick=()=>{run=!run;then=performance.now();draw()};
    $('stage').onclick=$('again').onclick=again;
    addEventListener('keydown',e=>{if(e.key===' '&&e.target===document.body){e.preventDefault();$('play').click()}});
    addEventListener('resize',draw);
    rates[1].click();draw();requestAnimationFrame(frame);
})();
