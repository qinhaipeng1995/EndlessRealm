const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const shots=JSON.parse(fs.readFileSync('../full/timeline.json')).shots
const details=`晨曦谷山道|高位大远景·俯冲|从尘雾里找出跑在最前面的白袍小人，怪潮占满弯道。|碎石滚动，远处弹跳声越叠越密|我带着几个 AI，做了款割草游戏。|得意，尾音稍扬
野花小径|正面近景·倒退跟拍|御剑使眉毛一挑，余光瞥向追兵。|喘气声盖过脚步，小芽一声啵|玩了十秒，我发现一个问题。我好像是那棵草。|停半拍，压低声音
傍晚工作台|越过桌面小人的肩膀·慢推|暖灯下先看小人叉腰，再把焦点交给屏幕。|咖啡杯轻磕桌面，三次按键|游戏叫《无尽荒境》。我当制作人，美术、程序、测试，都交给 AI。|像老板点名
显示器前|手部特写·移焦|镜头对着角色，焦点落在画面右边唯一一根食指。|清脆鼠标声，停半拍只留风扇声|第一次开会，全票通过我的方案。因为只有我能投票。|一本正经，强调“只有我”
灯下的速写本|纸面俯拍·横移|对焦笔锋勾出的剑尖，沿动作弧线扫向双腿。|铅笔划纸，指腹摩擦纸边|我跟美术说，跑着也得能砍。上半身挥剑，下半身跑步。|认真拆解
晨曦谷草坡|侧面全景·平移|接纸上姿势，靴底落地、膝盖缓冲，肩膀保持平稳。|两声挥剑，脚步突然加密|光跑一个循环，就做了十二帧。上半身开无双，下半身逃荒。|前稳后急
雏菊丛中|贴地微距·浅景深|豆荚团子鼓起脸颊，两片叶子抖一下。|吸气，扑的一声，种子掠过耳边|到了晨曦谷，豆荚团子隔老远就朝我吐种子。|难以置信
草坡迎光处|反应特写·推近|金色种子卡在发间，御剑使瞳孔向上移。|嫩芽轻响，远处鸟叫一声|破案了。我是草，它是负责种我的。|像宣布调查结果
山谷花田|侧面中景·短跟拍|御剑使弓步前刺，果冻被压出浅坑。|金属轻鸣，软弹的噗声|我赶紧跟程序说，往前跑，先打前面的。|急促交代
石拱门间|斜俯全景·侧移|角色脚尖持续向右，身后的青光单独向左。|剑气从右扫到左，脚步不停|技能可以往后放，人别回头。逃跑这事儿，最忌讳的就是回头确认。|先叮嘱再故作深沉
石桥前的试衣台|中景·轻推|角色盯住金环里的披风，手掌略抬。|玉扣碰响，布料展开|我又让测试从队友那边看，跑起来，披风飘不飘？|认真发问
石桥花园|侧后全景·队友视角|用刺绣金边衔接上一镜，围巾与披风分层摆动。|风穿树叶，布料抖开，足音停下|打不打得过另说，撤退的时候，我得有风度。来，看看效果。|故作潇洒
溪流石桥|俯视远景·前移|清水绕过桥墩，白袍角色离开桥面。|流水、石面足音转为草地沙沙声
草地包围圈|高机位全景·跟随|怪物分两翼逼近，左上留出狭窄通道。|左右两边先后响起弹跳声
河岸草坡|斜俯中远景·平移|先留出前方攻击距离，角色蹬地抬腕。|两次破风，一轻一重的击中声
遗迹小径|正俯远景·锁定|种子离开豆荚团子，弹道之间留出可见空隙。|三声短促嗖响，鞋底擦地
花田中心|高位全景·升高|以英雄脚底为圆心，青光沿草尖扫出一圈。|低频蓄力、剑风扩散，落地声渐远
草坡宝箱|斜俯中景·推近|移焦至散在地上的晶石，第一颗飞向角色。|晶石叮响从疏到密，箱盖咔哒
山溪长桥|背后远景·追随|披风掠过桥柱，后方小怪落下一截。|石桥脚步，风声渐响
桃树旁|近景·突然停机|金边被细枝勾住，奔跑节奏戛然而止。|树枝吱呀，布料绷紧，短暂安静|刚才看清了吗？披风确实飘起来了。|忍住笑
夜晚改稿桌|手部近景·移焦|暖光下笔尖悬停，背景的屏幕轻微虚化。|笔尖刮纸，两下轻敲|做游戏之前，我以为当制作人，就是坐那儿说，这儿再改一下。|模仿轻松的老板
野花草地|垂直俯拍·慢推|英雄摊在草地，眼神放空，剑落在身旁。|一声闷响，小怪好奇地咕噜|现在我才知道，每改一下，我就得亲自进去，再挨一顿打。|无奈自嘲
工作台投票|静物近景·左右移焦|焦点先放在左侧金柄剑上，杯后冒出一双眼睛。|剑身轻鸣，吸管碰杯，最后一声咕嘟|下一期，给我做把好剑，还是把那颗豆子，做成豆浆？|像在认真征求意见`.split('\n')
const groups=['谁才是草','上半身开无双','撤退也要有风度','开局与引怪','清场与掉落','制作人的工伤']
const gid=i=>[4,8,12,15,19,23].findIndex(x=>i<x)
shots.forEach((s,i)=>{
    let [place,cam,beat,fx,voice='',tone='']=details[i].split('|')
    const motion=s.prompt.split(' 竖屏')[0].replace('随口播','从左到右').replace('给互动字幕留时间','让观众看清剑和豆浆').replace('人物向上穿过石桥','人物从桥头向上跑').replace('英雄向前迈步却被树枝轻轻拽停，披风绷紧，','英雄收住脚，').replace('先对焦左边的剑和小人，再拉焦','从左侧拉焦')
    Object.assign(s,{place,cam,beat,fx,voice,tone,g:gid(i),file:s.id+'.jpg',motion,cut:Math.floor(s.duration/2)})
})
function script(list,auto=true){
    const multi=list.length>1,first=list[0],last=list.at(-1),start=first.start
    const label=i=>multi?'@参考图'+(i+1):'首帧'
    const hasVoice=auto&&list.some(x=>x.voice)
    const desk=list.some(x=>[3,4,5,21,23].includes(+x.id))
    const refs=list.map((s,i)=>label(i)+' 用于镜头'+s.id+'的'+s.place+'、主体造型与起始构图。').join('\n')
    const flow=list.map((s,i)=>{
        const a=s.start-start,b=a+s.cut,c=s.end-start
        return '['+a+'–'+c+'秒] 镜头'+s.id+' · '+s.name+' ['+label(i)+']\n镜头：'+s.cam+'。场景：'+s.place+'。\n['+a+'–'+b+'秒] '+s.beat+'\n['+b+'–'+c+'秒] '+s.motion+'\n'+(s.voice&&auto?'制作人（中文画外音，'+s.tone+'，贯穿本镜）：“'+s.voice+'”\n':'')+'音效：'+s.fx+'。'
    }).join('\n\n')
    return '《无尽荒境》· '+(multi?groups[first.g]:first.name)+' · 视频脚本\n'+refs+'\n概述：'+(multi?['怪潮反追制作人的英雄，切到工作台揭晓一人团队。','跑步草稿变成走攻演示，豆荚团子给英雄种出一棵芽。','边跑边打，换上披风测试撤退的风度。','从过桥到突围，展示移动攻击。','躲过种子，挥剑清场，拾取披风撤离。','披风挂树，改稿挨打，回到桌上发起投票。'][first.g]:first.place+'，'+first.name)+'\n风格：9:16 竖屏，1080×1920，'+(last.end-start)+' 秒。'+(desk?'工作台采用暖色实拍质感、窗外冷蓝光，不拍真人脸。':'')+'游戏内为晨光下的圆润潮玩 3D，白袍金边、棕色高马尾和青巾按参考图保持一致。\n\n'+flow+'\n\n（'+(multi?'依序切镜，图与图之间不做变形过渡。':'单镜连续，不切镜。')+'保持手部结构、握剑方向和衣装连续。严格无字幕、无文字贴纸、无背景音乐。'+(hasVoice?'自动配音，同一位成年普通话女声，第一人称冷幽默，画内角色不对口型。':'无人声，不生成解说或对白。')+'只保留指定声音与自然环境音。允许微调景深和焦点，不改剧情。）'
}
const batches=groups.map((name,i)=>shots.filter(s=>s.g===i))
const write=fs.writeFileSync
for(let [i,list] of batches.entries()){
    let folder='G0'+(i+1)
    fs.mkdirSync(folder,{recursive:true})
    for(let s of list){
        fs.copyFileSync('assets/'+s.file,folder+'/'+s.file)
        write(folder+'/'+s.id+'.txt',script([s]))
    }
    write(folder+'/整组.txt',script(list))
}
write('全部脚本.txt',batches.map(x=>script(x)).join('\n\n──────────\n\n'))
write('导演台.html',fs.readFileSync('template.html','utf8').replace('/*DATA*/',()=> 'const shots='+JSON.stringify(shots)+',groups='+JSON.stringify(groups)+',images='+JSON.stringify(shots.map(s=>'data:image/jpeg;base64,'+fs.readFileSync('assets/'+s.file).toString('base64')))+',voiceURL="data:audio/mpeg;base64,'+fs.readFileSync('voice.mp3').toString('base64')+'";\n'+script.toString()))

