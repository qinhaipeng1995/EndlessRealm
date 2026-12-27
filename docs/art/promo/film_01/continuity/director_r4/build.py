from look import *
import re,json,shutil,zipfile,os,csv
from hashlib import sha256
base=Path('director_r4')
o=base/'还我星杖_R4'
r3=Path('motion_r3/还我星杖_R3')
files=list(refs.values())+sorted((r3/'整段导演稿').glob('*/上传/*.png'))
def put(p,s):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s+'\n',encoding='utf8',newline='\n')
def copy(p,q):
    q.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(p,q)
    return q.relative_to(o).as_posix()
def tm(n):return f'{n//60:02}:{n%60:02}'
def sec(t):
    a,b=map(int,t.split(':'));return 60*a+b
rows=list(csv.DictReader((r3/'剪辑时间表.tsv').read_text('utf-8-sig').splitlines(),delimiter='\t'))
cues=[l.split('|') for l in (base/'调度.txt').read_text('utf-8-sig').splitlines()]
assert len(rows)==len(cues)==53
spec=[
('草里有双角',1,5,'午后树下，左上叶隙暖光。树根右后、石桥左远、白花在前，星星一直靠树。偷看时眼先行，摸空两次才清醒，问完停一拍再打嗝。','唯一蓝星杖在花旁，星头向左。13秒含住，16秒已吞完，此后地上只有压痕。腹光持续，嗝出的星点不带杖身。',[0,3,2,1,20,22,21,23,27]),
('你再想想',6,10,'暖光从左后照入，花坡接桥、桥后通洞。追逐向右，碰肩后青禾左星星右。急喘转一本正经，反问后留0.8秒。','星星空手，啵啵腹内微光。青禾从桥头才出现，剑入鞘、围巾完整。',[3,0,5,4,6,7,28,30,33,34,35]),
('墙后有王',11,15,'暗洞接蓝色天光。青禾左星星右，啵啵居中，入口上方石墙在二人身后。先从侧面看回头，再切向墙的背影关系。追上时得意，察觉低鸣转为恐惧。','法师空手，剑在鞘，啵啵有腹光。只有王戴金冠，17秒后才露冠，最后一秒离墙跃起。',[3,5,0,9,8,37,39,41,43,45]),
('树枝救场',16,19,'遗迹高墙下接圆形天井，左上天光照进石环，右侧断柱封路。先逃再战，笑点落在一朵小花上，末尾退路被堵。','青禾落地后右手拔一把剑。星星无杖，12秒后捡枝，花只开一次，17秒前丢下。啵啵藏石后。',[5,3,9,10,11,12,46,47,48,50,51,52]),
('还你星杖',20,23,'同一石环暖顶光，啵啵左下石后，星星在右柱旁，青禾守在柱前。先犹豫后决断，接稳才笑，并肩后点头合击。','啵啵吐出唯一星杖后腹光灭，星星右手接，青禾右手持剑。橙怪无冠，王冠不能脱落。',[0,3,5,9,2,11,10,53,55,57,59,60]),
('原来在求救',24,27,'天井右侧过柱到倒木，灰尘转暖色林光。青禾在星星左边，木缝在两人右侧。先辨认呼救再松口气，点头后留一拍反转。','先收剑藏杖才能救援。啵啵腹光已灭，幼崽三只各半身高，13秒抬木后才出缝。围巾只咬末端，松口后仍完整。',[3,5,0,14,15,10,13,62,63,64,66,68]),
('你来带路',28,30,'树荫过渡到暖光山谷。青禾左星星右，啵啵居中。两人先后看镜头，邀请自然。6秒金光遮满切左岸，桥在左后、溪水在右，俯看走攻，保持横屏动画。','星星右手取杖、左掌邀请。青禾剑入鞘。溪边只留星星和普通橙怪，杖发一弹。无摇杆、血条、数字、按钮及录屏边框。',[3,5,0,2,16,70,71,72])]
ident=['蜜橙透明、双紫角、粉腮，无冠','仅取午后树叶光色，方位看树下全景','蓝星金框、短木柄、尾珠；只取形制','紫发青挑染、月牙紫帽、紫金斗篷','只取花坡小径和逆光','深色高马尾、白袍、青围巾','只取桥拱和溪流','只取洞沿树根','只取蓝花石墙和拱柱','巨大金冠、双角、红披风与白毛领','圆形石环、右侧石柱','只取剑身与护手','只取开花后的白花形状','只取暖光与树皮，倒木位置按木缝图','单只幼崽造型，获救共三只','青色布料和金边','山谷暖光、远山和景深']
# 静态图只管指定内容
special={20:('草叶双角','只看草尖与蓝星前景'),22:('树下全景','沿用开场空间，左前啵啵、右后星星，蓝星贴白花'),21:('熟睡姿态','只看闭眼与手势，忽略鞋与杖的距离'),23:('咬合','只看唇缘含住金框，尚未吞完'),27:('惊叫','只取张嘴神情，不改变人与树的距离'),28:('侧跑','向右跑的姿态，腹光另保留'),30:('碰肩','只看左右关系和肩距'),33:('反问','只看空掌和表情'),34:('过桥','只看跑动次序和桥面'),35:('洞前','肩后看洞口'),37:('入洞','只看蓝光剪影'),39:('俯身','星星右侧俯身'),41:('指向','啵啵抬手'),43:('墙顶','王露出毛领后的体量'),45:('阴影','只看两人反应'),46:('下坠','只看头顶阴影与王腹'),47:('冲击','只看侧扑及尘浪'),48:('踏步','只看握剑朝向'),50:('枯枝','只看地面枝干'),51:('开花','只看握枝位置和眼神'),52:('围困','只看石环与围攻方向'),53:('石后','只看探头神态，腹光保留至吐杖'),55:('接杖','只看右手与飞行路径'),57:('并肩','只看左右分工'),59:('抬眼','只看王与两人间距'),60:('合击','只看交汇方向'),62:('引路','只看右行队形'),63:('倒木','缝隙位置，幼崽藏住'),64:('眼睛','只看暗缝亮点，限定三双'),66:('拥抱','只看手臂姿势，限定三只'),68:('含布','只看围巾与嘴的接触'),70:('邀请','只看眼神与左掌，右手持杖'),71:('左岸','沿溪移动的方向'),72:('走攻','只看弹道与目标')}
when=['0–5 10–16 5–10 12–14 26–30','0–6 6–11 15–19 19–24 24–27','0–6 8–11 11–14 17–24 24–30','0–3 3–6 6–12 12–14 14–17 17–23','0–3 5–8 10–13 16–19 19–22','3–6 6–9 9–13 16–20 20–24','0–6 6–11 11–14']
actors=['啵啵','星星','啵啵、星星','星星、啵啵','啵啵、星星','星星、啵啵','青禾、星星、啵啵','青禾、星星、啵啵','青禾、星星、啵啵','青禾、星星、啵啵','双人、啵啵','双人、啵啵','双人、啵啵','双人、啵啵、王、怪群','双人、啵啵、王','双人、王、怪群','青禾、怪群','星星','青禾、怪群','啵啵','星星','双人、怪群','双人、王','双人、啵啵','双人、幼崽眼睛','双人、啵啵、三幼崽','双人、啵啵、三幼崽','双人、啵啵','星星、橙怪','无']
style='16:9横版，原创圆润潮玩3D电影。柔和搪胶，发束、织物与金属层次分明，果冻透光，接触影贴合地面。暖金高光，暗部留色。全屏无分格、水印、字幕。'
rule='参考图各管指定内容，按镜号切景，镜内连续，禁止把图片依次融化变形。脚掌承重时钉在地面，蹬离后才移步，肩胯反摆，发梢与布料稍后跟随。果冻先压宽再腾空，落地缓冲。只有说话人对口型，听者闭口，环境声不断，原句只说一次，无旁白和配乐。'
def get(k):
    return (r3/f'整段导演稿/SH{k:02}/整段复制.txt').read_text('utf-8-sig')
def fields(k,id):
    raw=get(k).split(id+'｜')[-1].split('\n镜头')[0]
    return dict(re.findall(r'^([^\n：]+)：([^\n]+)',raw,re.M))
def parts(a,b):
    return f'{tm(a)}—{tm(b)}'
def digest(p):return sha256(p.read_bytes()).hexdigest()
D=[]; allshots=[]; refslist=[]; tl=[]; subtitles=[]; checks=[]
subs=(r3/'后期/中文字幕.srt').read_text('utf-8-sig').strip().split('\n\n')
def clock(t):
    h,m,s=map(float,t.replace(',','.').split(':'));return int(round((h*3600+m*60+s)*10))
def srt(t):return '00:'+tm(t//10)+f',{t%10}00'
for sub in subs:
    _,times,line=sub.splitlines()
    subtitles.append((*map(clock,times.split(' --> ')),line))
for gi,(name,lo,hi,space,props,ids) in enumerate(spec):
    g=f'G{gi+1:02}'
    folder=o/'七段制作'/g
    start,end=[0,30,60,90,113,135,162][gi],[30,60,90,113,135,162,180][gi]
    gen=min(end,176)-start
    refs4=[]; ticks=iter(when[gi].split())
    for j,i in enumerate(ids,1):
        label,desc=special.get(i,('', ''))
        timing=''
        if i<20:label,desc=files[i].stem[3:],ident[i]
        else:timing=next(ticks)+'秒'
        file=f'{g}_{j:02}_{label}.png'
        path=copy(files[i],folder/'仅上传这里'/file)
        with Image.open(files[i]) as im:w,h=im.size
        assert .39<=w/h<=2.50
        refs4.append(dict(file=file,path=path,desc=timing+desc,tag=label,id=i,t=timing))
        refslist.append([g,j,file,timing or '按角色或场景出场',desc,w,h])
    refs4.sort(key=lambda z:int(z['file'][4:6]))
    def bind(rr):
        return '\n'.join(f'@{x["file"]} {x["desc"]}。' for x in rr)
    head=f'{g}《{name}》{gen}秒，时间从本段零秒起算。表演中的相对秒数从该镜开始计，台词用段内时间。\n'+bind(refs4)+'\n统一视觉与连续性提示\n视觉风格：'+style+'\n空间与情绪：'+space+'\n时间与道具：'+props+'\n动作与声音：'+rule
    short=[];shots=[]; local=[]
    for j,(row,(beat,out)) in enumerate(zip(rows,cues),1):
        id=row['镜号'];k=int(id[2:4])
        if not lo<=k<=hi:continue
        a,b=map(sec,row['时间段'].split('—'));x,y=a-start,b-start
        v=fields(k,id)
        comp=v['构图'];cam=v['运镜'];action=v['画面内容']
        if j==2:comp='右侧树根与星星肩背贴合，取帽檐至叠手，鞋尖与星杖在画外。';cam='沿视线硬切到固定中近景，全程锁住树皮纹理，禁止横移、推拉、跟焦。';action='首帧星星已经靠树熟睡，背、臀、脚跟原地承重，啵啵画外。';v['景别']='中近景'
        if j==4:comp='啵啵左前，嘴边只余向右的木柄，星星仍在右后。'
        if j in (11,12):comp='桥头青禾在左，星星在右，两人之间通向桥顶。'
        if j==18:action='两人在石阶放慢脚步，蓝花依次点亮，啵啵在前方小跳。'
        if j==27:comp='王压在左后，青禾与星星在右侧落地。'
        if j==31:comp='星星右侧，枝尖靠近面部，后方石柱虚焦。'
        if j==36:comp='星星右侧，杖柄在右手，杖头贴近画面上沿。'
        if j==38:comp='双人面向镜头，青禾左星星右，怪群分向两翼。'
        if j==46:comp='左侧青禾已放下木头，星星在右抱三只，啵啵在臂弯外。'
        if j==49:action='星星取杖转身看镜头，右手握杖，左掌发出邀请。'
        if j==2:beat='前两秒吸气，胸口带动手掌微升。随后两秒呼气，指尖松开。末秒发梢轻摆，眼皮不动。'
        if j==1:beat='首秒草叶分开，双角先露。随后两秒第一跳压弯草叶，再用一秒小跳刹住，末秒转眼。'
        if j==2:v['机位角度']='树根高，平视，斜侧30°。'
        sound=v['声音与衔接'].split('。')[0]+'。'
        if j==28:sound='剑风掠过，命中轻啵。'
        if j==46:sound='呼吸放缓，轻柔对白。'
        sublist=[(u,z,l) for u,z,l in subtitles if a*10<=u<b*10]
        def lines(offset):
            dd=[]
            for u,z,l in sublist:
                assert z<=b*10
                who=re.search(r'(星星|青禾)（[^）]+）「'+re.escape(l)+'」',get(k))[0]
                dd.append(f'{(u-offset*10)/10:g}–{(z-offset*10)/10:g}秒 '+who)
            return '；'.join(dd) or '无对白，保留自然呼吸。'
        for u,z,l in sublist:local.append(f'{len(local)+1}\n{srt(u-start*10)} --> {srt(z-start*10)}\n{l}')
        title=f'镜头{j:02}　{id} {row["名称"]}'
        desc=f'场景：{v["场景"]}｜入镜：{actors[k-1].replace("双人","青禾、星星")}\n景别：{v["景别"]}\n机位角度：{v["机位角度"]}\n构图：{comp}\n运镜：{cam}\n画面内容：{action}\n人物情绪与肢体：{beat}'
        def fmt(offset):
            return f'{title}｜{parts(a-offset,b-offset)}｜{b-a}秒\n{desc}\n台词与旁白：{lines(offset)}\n声音与衔接：{sound}{out}'
        post=k==30
        cue=fmt(start)
        if not post:short.append(f'{x}–{y}秒 {v["景别"]}，{comp}{cam}{action}{beat}{lines(start) if sublist else ""}{sound}{out}')
        fit=[]
        for rr in refs4:
            if rr['t']:
                ab=list(map(int,rr['t'][:-1].split('–')))
                if not (ab[0]<y and ab[-1]>x):continue
            elif rr['id'] in [0,3,5,9,14] and ['啵啵','星星','青禾','王','幼崽'][[0,3,5,9,14].index(rr['id'])] not in desc.split('\n')[0]:continue
            elif rr['id']==2 and (5<=j<=8 or j==33):continue
            elif rr['id']==12 and j!=31:continue
            elif rr['id']==11 and j not in (27,28,29,32,37,38,39,40):continue
            elif rr['id']==14 and j<45:continue
            elif rr['id']==15 and j<46:continue
            elif rr['id'] in [4,6,7] and rr['id']!={6:4,7:4,8:4,9:6,10:7}[k]:continue
            elif rr['id']==13 and j<42 or rr['id']==10 and gi==5 and j>42:continue
            fit.append(rr)
        if j==2:fit=[rr for rr in fit if rr['id'] in (3,21)]
        if j==1:fit=[rr for rr in fit if rr['id']!=22]
        if post:fit=[]
        lock=[
            '啵啵无冠，腹内未发光。草里只有一支杖。',
            '坐姿固定，草地上的杖全程在画外。只做呼吸，禁止起身。',
            '唯一星杖由蓝星端开始入口，木柄在右。' if j==3 else '开场嘴已含住蓝星，尾珠消失后才出现腹光。',
            '草地上没有杖，啵啵腹中仅有星光。',
            '星杖仍在啵啵体内，星星空手，打嗝不吐杖。',
            *['啵啵无冠，腹中微光。星星空手。'+('青禾的剑在鞘内。' if k>=7 else '青禾尚未出场。')]*8,
            '只有王戴冠。星星空手，青禾剑在鞘，啵啵腹中微光。',
            '王始终戴冠，星星无杖，青禾剑在鞘，啵啵无冠。',
            '星星空手。青禾剑在鞘，落地后才拔剑。',
            '青禾右手单剑，橙怪无冠。',
            '右手只拿树枝，不出现星杖或佩剑。' if j==31 else '先空手，地上只有枯枝，没有花或星杖。',
            '青禾右手持一把剑，退到右柱。',
            '啵啵无冠，腹光明亮。星杖尚未露出。' if j==33 else '只吐一支星杖，吐出后腹光灭。',
            '星星右手接杖，树枝已丢下。' if j==35 else '唯一蓝星杖已握在右手，不重复飞入。',
            '左青禾持剑，右星星持杖。','左青禾持剑，右星星持杖，王戴唯一皇冠。',
            '从持剑持杖开始，啵啵腹光已灭，幼崽未出现。' if j==41 else '武器收好，啵啵无腹光，幼崽尚未露面。',
            '武器已收，倒木压实，幼崽身体不能出缝。',
            '青禾剑在鞘，星星空手。啵啵无冠，三只幼崽各约它一半大。',
            '三幼崽在星星怀中，啵啵无冠，围巾始终系在青禾颈上。',
            '剑入鞘。星星右手持杖，左掌邀请。啵啵无冠。',
            '只拍星星右手持杖走攻与普通橙怪，横版动画，无游戏界面。',
            '仅后期。'][k-1]
        single='\n'.join('@'+rr['file']+' '+rr['desc'].removeprefix(rr['t']) for rr in fit)
        if j==2:single=single.replace("忽略鞋与杖的距离","仅取帽檐至叠手")
        split=('仅后期合成，使用后期/品牌尾板.png。' if post else single+'\n'+style+(rule if j!=2 else '无台词无音乐，不出现其他角色。')+'\n道具与入镜状态：'+lock+'\n独立单镜，秒数从零起。只拍本镜，衔接提示不提前演。')+'\n'+fmt(a)
        put(folder/'拆镜备用'/f'{id}.txt',split)
        shots.append(dict(id=id,name=row['名称'],time=row['时间段'],cue=cue,split=split,fit=[rr['file'] for rr in fit],out=out))
        tl.append([g,id,row['名称'],row['时间段'],parts(x,y),b-a,cam,beat,lines(start),out])
        if not post:allshots.append(cue)
    full=head+'\n'+ '\n\n'.join(t['cue'] for t in shots if t['id']!='SH30-A')
    slim=head+'\n'+'\n'.join(short)
    for f,content in [('整段复制',full),('精简执行',slim),('上传顺序',bind(refs4))]:put(folder/(f+'.txt'),content)
    if local:put(folder/'段内字幕.srt','\n\n'.join(local))
    D.append(dict(g=g,name=name,gen=gen,time=parts(start,end),full=full,slim=slim,shots=shots,refs=refs4,space=space,props=props,lo=lo,hi=hi))
print([len(d['full']) for d in D])

exec((base/'finish.py').read_text('utf-8-sig'))
