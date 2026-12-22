import fs from 'node:fs'
const root='build/jade_volume/'
const json=file=>JSON.parse(fs.readFileSync(root+file+'.json','utf8'))
const full=json('metrics'),mobile=json('mobile/metrics'),sizes=json('mini/wx-sizes')
const format=n=>n.toLocaleString('zh-CN')
const bytes=fs.statSync(root+'mobile/jade.bin').size+fs.statSync(root+'mobile/jade.webp').size
const srcs=['../../docs/art/wardrobe_jade_concept.png','wardrobe/693.png','mini/wx-normal.png','mini/tt-normal.png']
const names=['青玉白袍定稿','网页试穿','微信模拟','抖音模拟']
const html=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>无尽荒境 · 御剑使造型验收</title>
<style>
*{box-sizing:border-box}
body{margin:auto;padding:36px 5vw;max-width:1290px;background:#102927;color:#f6f1dd;font:16px/1.55 system-ui}
h1{margin:.2em 0;font-size:clamp(30px,5vw,48px)}h2{font-weight:500;margin:36px 0 10px}
small{color:#99d8c0;letter-spacing:.16em}
p,figcaption{color:#bdcdc5}nav,.options{display:flex;gap:10px;flex-wrap:wrap}
a,button{font:inherit;border:1px solid #4b7469;padding:7px 15px;border-radius:8px;background:transparent;color:#cce7de;cursor:pointer;text-decoration:none}
button[aria-pressed=true],a:first-child{background:#a4e0bf;color:#112e28}
figure{margin:0;min-width:0}figcaption{text-align:center;padding:8px}
.pair,.poses{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:18px 0}
.poses{grid-template-columns:repeat(4,minmax(0,1fr))}
.crop{position:relative;aspect-ratio:230/265;overflow:hidden;border-radius:12px;background:#0c1b1c}
.crop img{position:absolute;top:-23.396%;left:-34.783%;width:169.565%;height:261.509%}
.all .crop{aspect-ratio:390/693}.all .crop img{top:0;left:0;width:100%;height:100%}
.poses img{width:100%;border-radius:12px;display:block}
label{display:flex;align-items:center;gap:8px}input{accent-color:#98e0b4}
input[type=range]{width:clamp(90px,27vw,360px)}
.options{align-items:center;justify-content:space-between}
article{border-top:1px solid #3e6055;margin-top:32px;padding-top:12px}
.metrics{display:flex;gap:24px;flex-wrap:wrap}strong{display:block;color:#f9f0cc;font-size:27px}
@media(max-width:650px){body{padding:24px 12px;font-size:14px}.poses{grid-template-columns:1fr 1fr}.pair,.poses{gap:6px}a,button{padding:6px 9px}.metrics{gap:12px}}
</style>
<small>无尽荒境　/　角色美术验收</small>
<h1>御剑使 · 青玉白袍</h1>
<p>独立候选　·　默认站姿、侧面和待机动作　·　公共版本未切换</p>
<nav><a href="profile.html">侧面白模复查</a><a href="wardrobe/index.html">进入背包试穿</a><a href="index.html">旋转完整模型</a><a href="mobile.html">旋转轻量模型</a></nav>
<h2>同尺寸对照</h2>
<div class="options"><div id="modes">${names.slice(1).map((n,i)=>'<button data-index="'+(i+1)+'">'+n+'</button>').join(' ')}</div><label><input type="checkbox" id="full">完整界面</label></div>
<div class="pair"><figure><div class="crop"><img src="${srcs[0]}" alt="定稿概念图"></div><figcaption>概念图</figcaption></figure>
<figure><div class="crop"><img id="render" alt="独立候选截图"><img id="layer" alt="" style="opacity:0" src="${srcs[0]}"></div><figcaption id="caption"></figcaption></figure></div>
<label>右侧叠加原稿<input type="range" value="0" id="fade"><output>0%</output></label>
<p>左图为设计稿，右图为运行截图。两端模拟由 Edge 执行小游戏代码，尚未实机验收。装备、属性与背包内容来自各自的内存样例。</p>
<h2>转身与眨眼</h2>
<div class="poses">${[['10','斜侧'],['2','侧面'],['3','背面'],['blink','闭眼']].map(([file,name])=>'<figure><img src="'+file+'.png" alt="'+name+'"><figcaption>'+name+'</figcaption></figure>').join('')}</div>
<article><small>默认方向　/　完整模型与定稿</small>
<div class="metrics"><p><strong>${(100*full.iou).toFixed(2)}%</strong>原手描轮廓交并比</p><p><strong>${(100*full.correctedScarfIoU).toFixed(2)}%</strong>补齐围巾后交并比</p><p><strong>${full.meanRgbError.toFixed(2)} / 255</strong>重合区通道平均误差</p></div>
<p>两项轮廓值来自不同的手描边界，均只测默认视角。侧面头发和护腕有局部拉伸，衣带接缝、背面和其他套装仍需复核。单张原稿无法提供遮挡区与背面的真实形状。</p>
<small>轻量模型　/　压缩验证</small>
<p>模型与纹理共 ${format(bytes)} 字节。五个姿势相对完整模型的最低轮廓交并比为 ${(100*Math.min(...Object.keys(mobile).filter(s=>s.startsWith('pose')).map(k=>mobile[k].iou))).toFixed(3)}%。此值仅描述压缩损失。微信模拟主包 ${format(sizes.main)} 字节，含分包 ${format(sizes.total)} 字节。</p></article>
<script>
const images=${JSON.stringify(srcs)},names=${JSON.stringify(names)}
const q=s=>document.querySelector(s)
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
    for(const m of document.querySelectorAll('button'))m.setAttribute('aria-pressed',m===b)
    q('#render').src=images[b.dataset.index]
    q('#caption').textContent=names[b.dataset.index]
    q('#fade').value=0
    q('#fade').oninput()
}
q('#full').oninput=e=>q('.pair').classList.toggle('all',e.target.checked)
q('#fade').oninput=()=>{q('#layer').style.opacity=q('#fade').value/100;q('output').textContent=q('#fade').value+'%'}
q('button').click()
</script></html>`
fs.writeFileSync(root+'compare.html',html)
const angles=[
    [2,'侧面 · 脸朝右','额头延伸到刘海下方，下颌收圆。观察鼻尖、腕部和鞋底。马尾末端仍有块状凸起。'],
    [9,'侧面 · 脸朝左','检查袖口、握拳和腰带连接。手指有了起伏，拇指和掌心仍缺少独立体积。'],
    [3,'背面','旧版左侧云纹处被裤腿顶穿。新版收窄了裤腿，并为后摆留出空间。'],
    [10,'斜侧','观察腰扣、流苏和衣摆厚度。发束与头顶的衔接仍显生硬。'],
    [0,'展示角度','检查两脚落点及眉眼。平视图取消展示俯角，不能与原稿逐像素比较。']
]
const modes=[['clay_before/','修改前'],['clay/','本轮修改后'],['level/','新模型 · 平视'],['','新模型 · 上色']]
fs.writeFileSync(root+'profile.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>御剑使 · 侧面白模复查</title>
<style>body{margin:auto;max-width:1400px;background:#f8f6ef;color:#163e34;font:16px/1.65 system-ui;padding:4vw}
a{color:#116755}h1{font-size:clamp(25px,4vw,42px);margin-bottom:.25em}h2{font-size:21px;margin:0}
section{border-top:1px solid #bdd1c9;padding:22px 0}div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
figure{margin:0}img{width:100%;display:block;border-radius:12px}figcaption{text-align:center;font-size:14px;margin:6px}
@media(max-width:860px){div{grid-template-columns:1fr 1fr;gap:6px}}</style>
<a href="index.html">旋转检查模型</a>　<a href="compare.html">原稿与背包对照</a>
<h1>御剑使 · 侧面白模复查</h1><p>白模隐藏佩剑。前两张使用各自的展示镜头，第三张平视检查落地，第四张查看上色后的接缝。点击图片查看大图。</p>
${angles.map(([i,title,desc])=>`<section><h2>${title}</h2><p>${desc}</p><div>${modes.map(([path,label])=>{
    const file=path+i+'.png'
    if(!fs.existsSync(root+file))throw Error(file)
    return `<figure><a href="${file}"><img alt="${title} ${label}" src="${file}"></a><figcaption>${label}</figcaption></figure>`
}).join('')}</div></section>`).join('')}</html>`)
