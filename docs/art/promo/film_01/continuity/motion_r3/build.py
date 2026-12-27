from pathlib import Path
from PIL import Image
import shutil,json,zipfile,hashlib,collections,sys
P=Path(__file__).resolve().parent
R=P/'还我星杖_R3'
S=P.parent/'还我星杖_R2'
def read(p):return p.read_text(encoding='utf8')
def save(p,s):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s,encoding='utf8',newline='\n')
def clock(s):return '%02d:%02d'%(s//60,s%60)
def copy(p,d):
    d.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(p,d)
items=json.loads(read(P.parent/'items.json'))
voices=[s.split() for s in json.loads(read(P.parent.parent/'data.json'))['lines']]
tone='疑惑 惊叫 关心 急喘 认真 压着火气 恍然 得意 忐忑 苦笑 无奈 得意 恍然 温柔 吃惊 亲切 笃定'.split()
rules={
'静':'接触点固定，呼吸从胸腹传到衣褶。眼神先行，微动自然回落。不要把整个人当作一层平移。',
'话':'只让当下说话的人对口型，听者闭口做眼神反应。重音配一次小动作，停顿仍有呼吸，原话只说一次。',
'跑':'落脚时承重脚相对脚下地标固定，髋部越过支撑点，脚尖蹬离后摆腿换脚，双臂与腿交替。发梢衣摆略迟于躯干，落脚影贴地。',
'动':'果冻保持体积，先压宽再弹起，腾空沿弧线，落点接触影收紧，着地缓冲再回圆。未起跳时底部不漂移。',
'触':'目光先找接触点，身体再跟上，碰到后才传力，松开后才分离。手指、握点和物体同步，不穿模或粘连。',
'战':'用脚下支撑带动躯干，出招有蓄力、加速、命中和减速回收。特效跟随发力点，受力方延后反应，不靠闪白或抖屏制造打击。',
'景':'固定石阶、树根与地平线的空间关系，运动中近景视差大于远景，景物不随人物整片移动。',
'后':'使用已排字素材合成，禁止交给模型重写文字。'}
effects=['树荫光斑缓慢游动，远处溪水持续流动','花茎受风轻摆，草叶受踩才弯','溪水流过桥洞，石桥稳固','洞口背光逐渐收窄','蓝花轻亮，石墙轮廓固定','细尘受冲击才扬起，日光稳定','苔藓与倒木保持原位，微风吹动叶尖','谷地暖逆光稳定，花草轻摆']
props=['杖平放草地','唯一星杖在草地左下','吞下前只有一支杖','星杖在啵啵腹内，法师没有武器','吐出的只是光点','法师空手，青禾尚未出场','剑在鞘内，法师无杖','法师空手，剑入鞘','左剑士右法师，法师无杖','左剑士右法师，法师无杖','啵啵腹中透光，法师无杖','小果冻无冠，法师无杖','啵啵无冠，法师无杖','大王戴冠，小果冻无冠','王始终在高处，法师无杖','法师无杖，王只砸一次','青禾只持一把剑','只有一根枯枝，不是星杖','怪群包围不穿过石柱','吐出后腹光熄灭','接住前右手为空','左剑右杖','左剑右杖','先收武器，幼崽不出场','倒木留在地上，只见三双眼','抬木之后才救出三只幼崽','只扯围巾尾端，幼崽安全落地','星星右手握杖，左手邀请','仅法师与蜜橙怪，无游戏界面','保留游戏名与引导语']
trans={
2:'从啵啵看向星星的视线切入。直接从熟睡中景开始，删掉旧稿空树横移和末秒跳近景。结尾按杖头位置切回草地。',
3:'在咬住一刻接 B。优先截取 A 实际咬合帧替代 B 首帧，检查柄长与方向。',
6:'用奔跑方向匹配切，若实际尾帧双脚悬空，向前找最近承重帧。不要用八格图直接约束步频。',
8:'A 的建议说完再切 B，问句后空 0.8 秒。音乐停顿在后期处理。',
10:'洞口最暗处切换遗迹，脚步声跨接。',
15:'王起跳后切 SH16，不重复蓄力。',
16:'冲击尘遮住脚部时切右侧落地，王不能重新升空。',
20:'沿杖向右上出画的速度切到 SH21 从左上入画。两段之间只飞出一根杖。',
23:'第一镜从王已在空中开始。交汇重音落在命中，尘雾遮挡切下段。',
27:'确认围巾松开、幼崽落地后再切邀请镜头。',
28:'两句说完后再叠加金光，使用导演参考 K08 作遮挡；不让模型同时处理对白与满屏变焦。',
29:'前段金光在本段开头约 6 帧内淡出，直接接 K02。末端星光叠入尾板，宣传动画不作实录。'}
diag='''SH02 原片复核与试片顺序
原片 1920×1080，标称 24 fps，约 5 秒。前四秒画面向左掠过，人物相对树根的支撑感弱。约 4.02—4.10 秒出现景别突变。抽帧不能证明缺帧，也不能证明多图是唯一原因。
先用 SH02 单张 K06 与专业稿试一条。检查靴跟旁草叶、背部树皮和杖头旁花朵的相对距离。若仍漂，保持同图与时长，仅将摄影机改为固定。若要单独验证多图的影响，保留相同文稿、模型与可用的随机种子，单独改变输入图，不要同时改变机位。
随后试 SH03 吞杖、SH06 追赶、SH16 重砸、SH23 合击。记录每次的首帧、提示词版本、参数、出现异常的时间；原速检查后慢放。若原视频文件本地正常而平台播放顿挫，先排查播放与导出链路。
'''
guide='''《还我星杖！》 R3    180 秒 / 30 段 / 53 镜
解压后打开「导演台.html」，点击短镜头编号。仅上传当前短镜的「上传」目录，单图模式放在首帧槽，双图模式按文件名分别放入首尾槽。专业、精简和失败稿三选一。不要把同一段的 A、B 图一起上传。八格、站位和旧版接点只用于核对，文字与推荐图以本版为准。
拆镜时长是剪辑目标。平台没有对应档位时选择更长档，动作完成后保留自然余量再剪，勿整体加速说话。跨镜接续优先取上一条实际成片的稳定尾帧，同机位才复用。重构图时保留动作方向与道具状态，用剪辑换景，不把两个角度强行补间。
若双图模式首尾拉扯，按失败稿仅传第一张。录音按字幕表另轨核对，音乐后配。进度与笔记保存在当前浏览器。SH30 为后期。未实际调用即梦，不承诺消除掉帧。
'''
save(R/'先读我.txt',guide+diag)
save(R/'试片'/'对照说明.txt',diag)
for f in ['中文字幕.srt','音乐提示词.txt','配音台词.xlsx']:copy(S/'06_声音制作'/f,R/'后期'/f)
for f in ['品牌尾板.png','游戏标题.png']:copy(S/'07_动画与片尾'/f,R/'后期'/f)
for folder in ['02_角色资产','03_场景资产','04_道具资产']:
    shutil.copytree(S/folder,R/'导演参考'/folder,dirs_exist_ok=True)
L=[];T=0;seen=[];manifest=[];lines=[];ids=collections.Counter()
for row in read(P/'motion.txt').splitlines():
    info,cam,act,detail,fix,sfx=row.split('|')
    n,dur,keys,kind,title=info.split()
    n=int(n);dur=int(dur);sh=f'SH{n:02}';ids[n]+=1;code=sh+'-'+'AB'[ids[n]-1]
    seg=items[n-1];offset=0 if ids[n]==1 else L[-1]['dur']
    assert T==sum(q['clock'][-1] for q in items[:n-1])+offset
    source=S/'05_逐镜生成包'/sh;dest=R/'逐镜'/sh/code
    refdir=R/'导演参考'/sh
    if not offset:
        for f in ['八格连续分镜.png','站位.png']+(['接点.png'] if n>1 else []):copy(source/f,refdir/f)
        if n==28:copy(source/'K08.png',R/'后期'/'遮挡金光.png')
    imgs=[];ispost=n==30
    for j,k in enumerate(keys.split(',')):
        if k=='0':break
        src=source/f'K{int(k):02}.png';target=dest/'上传'/f'0{j+1}_{"尾" if j else "首"}帧_K{int(k):02}.png'
        copy(src,target)
        with Image.open(target) as im:
            w,h=im.size;im.verify()
        assert .4<=w/h<=2.5 and w*9==h*16
        imgs.append(target.relative_to(R).as_posix());manifest.append([code,target.name,w,h])
    mode='后期合成' if ispost else '单图首帧' if len(imgs)==1 else '首尾双帧'
    talk=[]
    for j,(idx,b,e,who,word) in enumerate(voices):
        if n==int(idx) and offset<=float(b)<offset+dur:
            assert float(e)<=offset+dur
            seen.append(j);talk.append(f'{float(b)-offset:g}—{float(e)-offset:g}秒 {who}（{tone[j]}）「{word}」')
    speech='。'.join(talk) if talk else '无对白，不做说话口型'
    scene=1 if n<=5 else 2 if n<=8 else 3 if n==9 else 4 if n==10 else 5 if n<=15 else 6 if n<=23 else 7 if n<=27 else 8
    common=f'{dur}秒，16∶9，正常速度，一镜到底。沿用首帧的圆润潮玩3D电影造型、光线和比例。'
    audio=speech+'。'+sfx+'。无旁白、配乐、字幕、网格或界面。'
    if talk:audio+='只让说话者对口型，听者闭口，台词不重复。'
    env=effects[scene-1]
    if n==2:env='只有叶影轻摆、溪水缓流，杖头仅反光。'
    if n==2:
        rules['眠']='靴跟与衣角的接触影固定，手掌随腹部起伏，保持闭眼，末秒不切脸部特写。'
        kind='眠'
    fast=common+cam+'。'+act+'。'+props[n-1]+'。'+audio
    pro='\n'.join([common+('沿同一动作轨迹抵达尾帧，禁止交叉淡化。' if len(imgs)==2 else ''),'摄影机　'+cam+'。镜头平稳，不跳切、不突然变焦。','动作　'+act+'。'+detail,'接触与节奏　'+rules[kind]+'。'+props[n-1]+'。','环境　'+env+'。','声音　'+audio]).replace('。。','。')
    retry=common+'固定摄影机，锁住地面和背景。'+fix+'。'+props[n-1]+'。'+audio
    if n==2:retry=pro.replace(cam,fix)
    if ispost:pro=fast=retry=act+detail+'。'+sfx+'。素材见后期目录。'
    texts={'专业稿':pro,'精简稿':fast,'失败修正':retry} if not ispost else {'剪辑说明':pro}
    for name,s in texts.items():save(dest/(name+'.txt'),s)
    note=trans.get(n,seg['check'][1])+'。'+props[n-1]+'。'
    if code=='SH03-B':note+='替换实际咬合帧时保留尾图；若接点不符，改用单图。'
    if n==2:note='删去旧八格中的横移与末秒切近，仅用 K06。失败修正改用全程固定。'
    if n==30:note='用后期目录的品牌尾板。无需上传。'
    time=clock(T)+'—'+clock(T+dur)
    heading=f'{code}　{title}　{time}　{mode}'
    save(dest/'使用说明.txt',heading+'\n'+'\n'.join(imgs)+'\n'+note+('\n失败修正只上传首图。' if not ispost else ''))
    lines.append(heading+'\n'+pro)
    L.append(dict(code=code,sh=sh,title=title,mode=mode,imgs=imgs,kind=kind,cam=cam,check=rules[kind],note=note,dur=dur,time=time,texts=texts,folder=dest.relative_to(R).as_posix()))
    T+=dur
assert T==180 and len(L)==53 and seen==list(range(17)) and len(ids)==30
save(R/'53镜专业稿.txt','\n\n'.join(lines))
save(R/'上传比例核对.tsv','\ufeff镜号\t图片\t宽\t高\n'+'\n'.join('\t'.join(map(str,v)) for v in manifest))
save(R/'剪辑时间表.tsv','\ufeff镜号\t名称\t时间段\t秒\t模式\t机位\t剪辑提示\n'+'\n'.join('\t'.join(str(v[k]) for k in ['code','title','time','dur','mode','cam','note']) for v in L))
from director import enrich
enrich(L,R,props)
save(R/'导演台.html',read(P/'ui.html').replace('PAYLOAD',json.dumps(L,ensure_ascii=False)))
print(T,len(L),len(manifest),collections.Counter(a['mode'] for a in L))
if 'zip' in sys.argv:
    zpath=P/'PROMO_F01_R3_1.zip'
    with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as z:
        for f in R.rglob('*'):
            if f.is_file():z.write(f,f.relative_to(P))
    with zipfile.ZipFile(zpath) as z:
        assert z.testzip() is None
        print(len(z.namelist()),zpath.stat().st_size)
