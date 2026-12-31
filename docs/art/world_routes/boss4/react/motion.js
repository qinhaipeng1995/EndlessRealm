'use strict';
const Reactions=(()=>{
    const boxes={"jelly":[[73,87,409,355],[601,81,372,361],[1083,81,406,361],[52,685,457,252],[593,554,360,382],[1064,608,415,329]],"bunny":[[69,44,425,434],[556,107,414,359],[1098,33,325,427],[49,572,458,392],[554,664,426,288],[1081,584,419,374]],"turtle":[[53,40,439,418],[559,70,433,384],[1102,40,379,415],[63,636,412,320],[561,613,417,355],[1063,581,436,396]]};
    const list=[
        {id:'jelly',name:'蜜橙果冻',action:'压扁后弹起',size:62,labels:['站稳','合眼','后仰','压扁','上弹','落稳'],
         timing:[-240,0,48,112,181,259,335],origin:[203,184,179,230,182,207],dx:[0,3,40,57,18,1,0],air:[0,0,0,0,0,0],arc:[0,0,0,0,45,0],point:[-122,-171]},
        {id:'bunny',name:'青柠跳跳',action:'后坐，长耳甩回',size:45,labels:['伏身','抱爪','腾空','坐地','前扑','竖耳'],
         timing:[-240,0,58,136,224,302,382],origin:[160,223,174,163,162,160],dx:[0,6,37,63,28,2,0],air:[0,4,63,0,0,0],arc:[0,10,20,18,0,0],point:[-95,-143]},
        {id:'turtle',name:'石壳团子',action:'缩进壳里，再探头',size:57,labels:['站稳','低头','后倾','缩壳','偷看','探头'],
         timing:[-240,0,60,141,284,396,478],origin:[244,241,213,210,211,244],dx:[0,3,15,30,20,4,0],air:[0,0,5,0,0,0],arc:[0,1,4,0,0,0],point:[-185,-178]}
    ];
    const load=async src=>{const img=new Image();img.src=src;await img.decode();return img};
    let ground;
    const ready=Promise.all([load('../../../world_atlas/wide02.png').then(i=>ground=i),...list.map(m=>load(m.id+'.png').then(i=>m.img=i))]);
    function phase(m,t){
        return t<0||t>=m.timing[6]?0:m.timing.findIndex(a=>a>t)-1;
    }
    function contact(g,x,y,k){
        if(k<0||k>=1)return;
        g.save();g.translate(x,y);
        g.globalAlpha=Math.min(1,(1-k)*1.7);
        g.fillStyle='#fffbd4';g.strokeStyle='#e37927';g.lineWidth=4;
        for(const a of [-.82,-.1,.67]){
            const x=-Math.cos(a),y=Math.sin(a),r=28+k*84,len=54*(1-k*.78),w=10*(1-k*.7);
            g.beginPath();g.moveTo(x*(r+len),y*(r+len));
            g.lineTo(x*r-y*w,y*r+x*w);g.lineTo(x*(r-14),y*(r-14));
            g.lineTo(x*r+y*w,y*r-x*w);g.closePath();g.stroke();g.fill();
        }
        g.restore();
    }
    function actor(g,m,t,x,y,unit,spark=true,still=null){
        const f=still===null?phase(m,t):still;
        const [sx,sy,w,h]=boxes[m.id][f],u=f===0?0:Math.max(0,Math.min(1,(t-m.timing[f])/(m.timing[f+1]-m.timing[f])));
        const x0=m.dx[f]+(m.dx[f+1]-m.dx[f])*u*(2-u);
        const lift=m.air[f]*(1-u)+(m.air[f+1]||0)*u+4*m.arc[f]*u*(1-u);
        g.save();g.translate(x,y);g.scale(unit/512,unit/512);
        g.save();g.translate(x0,0);g.scale((m.id==='bunny'?178:225)-lift*.45,53-lift*.12);
        const a=g.createRadialGradient(0,0,0,0,0,1);
        a.addColorStop(0,'rgba(49,27,13,.55)');a.addColorStop(.52,'rgba(66,38,12,.32)');a.addColorStop(1,'rgba(44,29,14,0)');
        g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
        g.drawImage(m.img,sx,sy,w,h,x0-m.origin[f],-lift-h+10,w,h);
        if(spark)contact(g,m.point[0],m.point[1],t/94);
        g.restore();return f;
    }
    function scene(g,t,small=false,spark=true,still=null){
        const W=1200,H=430;
        g.save();g.scale(g.canvas.width/W,g.canvas.height/H);
        g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
        const cut=ground.width*.1,high=(ground.width-2*cut)*H/W;
        g.drawImage(ground,cut,(ground.height-high)/2,ground.width-2*cut,high,0,0,W,H);
        list.forEach((m,i)=>actor(g,m,t,207+388*i,small?265:323,small?m.size*small:[242,217,241][i],spark,still));
        g.restore();
    }
    return {list,phase,actor,scene,ready,boxes};
})();
