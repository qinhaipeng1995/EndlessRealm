from pathlib import Path
import json,re,shutil
P=Path(__file__).parent
def txt(p):return p.read_text(encoding='utf8')
def put(p,s):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(s,encoding='utf8',newline='\n')
settings=[
('午后 外 晨曦谷树下','树根右后，白花和星杖原位在前景，左远处有桥，草叶只随风动','好奇、偷吃与突然惊醒'),
('午后 外 花坡与桥头','草坡向右上连接桥头，溪声来自桥下，碰撞后保持青禾左、星星右','着急追赶到无语停顿'),
('午后 外 溪流石桥','桥面从左向右隆起再下降，固定桥砖为脚步参照，桥后是树洞','短促而轻快的追赶'),
('午后 外 巨树洞口','树洞居中，阳光来自身后，根须横跨门槛，光线向内变暗','由好奇到迟疑'),
('午后 内 地下遗迹','入口在后，中央石阶通高台，蓝花沿路，左青禾右星星，啵啵在前','从惊奇、警觉到巨物压迫'),
('午后 外 遗迹天井','石环在中央，残柱在右，怪群自外围逼近，侧面日光穿过尘土','从被围到双人突围'),
('傍晚 外 倒木巢穴','遗迹出口右侧有苔藓倒木，下方是暗缝，暖光从左后方照入','从紧张到释然再到恶作剧'),
('傍晚 外 晨曦谷溪岸','夕阳在远山后，白石桥在左后，蓝绿溪水在右，左岸是花草地','从邀请观众到踏上新旅程')]
names=['','星星，紫发青挑染、月牙紫帽和紫金斗篷','青禾，黑高马尾、白袍和青围巾','啵啵，双紫角蜜橙果冻，无冠','果冻王，金冠红披风的大型果冻','三只小果冻幼崽，体型约为啵啵一半','成群的普通蜜橙怪，均无冠']
cast='3 1 31 31 31 13 213 213 213 213 213 213 213 2134 2134 21436 26 1 26 3 1 216 214 213 21 215 2153 213 16 -'.split()
stages=[(1,'午睡时的失窃','啵啵吞下星杖，一声嗝让它露了馅。'),(6,'桥头追逐','追到桥边撞上青禾，一句认真的建议让追逐停顿。'),(11,'墙后的王冠','啵啵的恐惧引导两人发现果冻王。'),(16,'第一次并肩','青禾掩护星星，啵啵归还星杖，两人合击突围。'),(24,'求救的秘密','倒木下的幼崽揭开偷杖原因，围巾再造笑点。'),(28,'换你带路','邀请观众，沿溪走攻，以星光落版。')]
def enrich(L,R,props):
    rows=[v.split('|') for v in txt(P/'motion.txt').splitlines()]
    spec=[v.split('|') for v in txt(P/'direction.txt').splitlines()]
    alltext=[];units=[];direct=[];globalnum=0
    for n in range(1,31):
        sh=f'SH{n:02}';g=[(d,r) for d,r in zip(L,rows) if d['sh']==sh]
        title,layout,angle,size,mood,link=spec[n-1]
        t=g[0][0]['time'].split('—')[0]+'—'+g[-1][0]['time'].split('—')[1];dur=sum(d['dur'] for d,r in g)
        scene=sum(n>=j for j in [1,6,9,10,11,16,24,28])
        when,space,arc=settings[scene-1]
        who='；'.join(names[int(c)] for c in cast[n-1] if c!='-')
        stage=max(k for k,v in enumerate(stages) if n>=v[0])
        if n==stages[stage][0]:
            end=stages[stage+1][0]-2 if stage<5 else 29
            alltext.append(f'第{stage+1}段　{stages[stage][1]}　｜　{t[:5]}—{next(d["time"][-5:] for d in L[::-1] if d["sh"]==f"SH{end+1:02}")}\n'+stages[stage][2])
        def head(id,dtime,length,imgs,joined):
            if n==30:return 'SH30｜02:56—03:00｜4秒　后期合成，无需上传。\n统一视觉与连续性提示\n沿用游戏标题和已排版尾板，接星弹命中高光，文字固定，勿让模型重写。'
            refs='@图片1 是'+when.split()[-1]+'的'+('开场关系图' if joined else '首帧')+'，'+layout+'。'
            if len(imgs)==2:refs+='@图片2 是'+(g[1][0]['title']+'时的动作与服装参考，后半段才使用。' if joined and len(g)>1 else '尾帧，沿同一动作接到这一姿态。')
            rule='段内按下列镜头顺序剪接，每镜内部连续运动，台词秒数从各自短镜起算。' if joined and len(g)>1 else '连续单镜，台词秒数从本镜起算。'
            return f"""{refs}
{id}｜{title}｜{dtime}｜{length}秒
统一视觉与连续性提示
视觉风格：16∶9，原创圆润潮玩3D电影，柔和搪胶、细致发束与布料，接触阴影清晰。{when}。{['左上树隙暖光，溪面有碎光','左后暖逆光勾出发丝','清溪蓝绿反光映亮石拱','入口明亮，洞内由暖转暗','蓝紫天光照亮石墙','天井日光穿过石柱','斜阳照亮木纹与苔藓','金粉逆光照亮溪岸'][scene-1]}。
角色识别：{who}。仅按下文调度入画，保留画外空间。
空间关系：{space}。顺目光轴线取景，近景不拉近角色实际间距。
情绪节奏：{arc}。本场{mood}。
动作与声音：{rule}正常语速，现实对白只说一次，听者闭口，画外声不对嘴，无额外对白和配乐。
场景转换：{link}。只执行所列时间范围，前后镜仅供衔接。
时间与道具：{props[n-1] if n not in [2,3,20,21] else {2:'睡着时杖平放在白花旁，啵啵始终在画外',3:'全程一支杖，先含星头再吞柄，完全吞下才亮腹光',20:'吐出前腹光亮，柄尖完全离口才熄灭',21:'右手先空着，握住杖柄才发力'}[n]}。无文字、界面、水印或分格。"""
        blocks=[];offset=0
        for j,(d,row) in enumerate(g):
            globalnum+=1
            info,cam,act,detail,fix,sfx=row
            dialogue=d['texts'].get('专业稿','').split('声音　')[-1].split('。'+sfx)[0] or '无对白'
            if n==30:dialogue='无对白，尾板文案由后期保留'
            if n==8:cam=['顺星星手势短移，青禾开口前稳住','缓推到星星挑眉为止，留在同一轴线'][j]
            if n==2:detail+=' 全程闭眼，最后一秒保持中景，不切脸部特写。'
            if n==30:when='傍晚 外 晨曦谷品牌尾板'
            shotsound=sfx+'。'+(link+'。' if j==len(g)-1 else '接下镜时保留环境底声，动作不回到起点。')
            if n!=30:detail+=' '+d['check']
            dialogue=dialogue.replace('」。','」\n')
            block=f"""镜头{globalnum:02}　{d['code']}｜{d['time']}｜{d['dur']}秒
场景：S{scene:02} {when}
景别：{size.split('/')[-1 if j else 0]}
机位角度：{angle.split('/')[-1 if j else 0]}。
构图：{layout}。
运镜：{cam}。
画面内容：{act}
人物情绪与肢体：{detail}
台词与旁白：{dialogue}
声音与衔接：{shotsound}"""
            blocks.append(block);offset+=d['dur']
            single=head(d['code'],d['time'],d['dur'],d['imgs'],False)+'\n\n'+block
            d['texts']={'单镜导演稿':single,**d['texts']}
            direct.append(single);put(R/d['folder']/'单镜导演稿.txt',single)
        grouped= [d['imgs'][0] for d,r in g] if len(g)>1 else g[0][0]['imgs']
        groupdir=R/'整段导演稿'/sh
        uploads=[]
        for k,src in enumerate(grouped,1):
            file=groupdir/'上传'/f'0{k}_{"开场" if k==1 else "后半动作参考"}.png'
            file.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(R/src,file);uploads.append(file.relative_to(R).as_posix())
        whole=head(sh,t,dur,uploads,True)+'\n\n'+'\n\n'.join(blocks)
        put(groupdir/'整段复制.txt',whole);alltext.append(whole)
        for d,r in g:
            d.update(groupPics=uploads,groupTime=t,groupDur=dur,groupFolder=groupdir.relative_to(R).as_posix())
            d['texts']={'整段导演稿':whole,**d['texts']}
        units.append((sh,title,t,whole))
    assert globalnum==53
    put(R/'全片导演脚本.txt','\n\n'.join(alltext))
    put(R/'53镜独立导演稿.txt','\n\n'.join(direct))
    put(R/'新增导演稿说明.txt','打开导演台选择整段导演稿，按整段目录编号绑定参考图。双图整段使用多图参考模式，第二张仅提示后半段，不能当尾帧。若平台不支持，分别使用单镜导演稿。SH02 无论哪种模式都只传 K06。所有对白从各自短镜的零秒起算。SH30 只做后期。原专业稿、精简稿和失败修正按单镜使用。')
