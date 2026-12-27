from pathlib import Path
import json,shutil,zipfile
from PIL import Image,ImageDraw,ImageFont,ImageOps
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
import textwrap
fm.registerFont(TTFont('cn','C:/Windows/Fonts/msyh.ttc'))
fm.registerFont(TTFont('bd','C:/Windows/Fonts/msyhbd.ttc'))
R=Path('无尽荒境_还我星杖_即梦制作包')
D=[R/(str(i).zfill(2)+'_'+s) for i,s in enumerate('使用说明 导演剧本 角色资产 场景资产 道具资产 逐镜生成包 声音制作 实机与片尾 后期剪辑'.split())]
for d in D:d.mkdir(parents=True,exist_ok=True)
def save(p,s):p.write_text(s,encoding='utf8',newline='\n')
def pdf(p):
 c=Canvas(str(p)+'.pdf',pagesize=(900,600));c.setTitle(p.name);return c
def txt(c,x,y,s,z=15,col='#17394A',bold=False):
 c.setFillColorRGB(*[int(col[i:i+2],16)/255 for i in (1,3,5)]);c.setFont('bd' if bold else 'cn',z);c.drawString(x,600-y,s)
def page(c,n,title):
 c.setFillColorRGB(.97,.98,.96);c.rect(0,0,900,600,fill=1,stroke=0)
 txt(c,36,35,'无尽荒境    /    还我星杖！       •       PROMO   F01                                    '+n,13,'#008076',True)
 txt(c,34,81,title,27,'#163747',True)
def para(c,x,y,s,w=52,z=14):
 for line in textwrap.wrap(s,w):txt(c,x,y,line,z);y+=z+6
 return y
def booklet(d,name,title,items):
 c=pdf(D[d]/name);page(c,name,title)
 for i,(a,b) in enumerate(items):
  y=130+i*73;txt(c,38,y,a,16,'#087D77',True);para(c,38,y+23,b,57,14)
 c.save()
def tc(t):return '%02d:%02d'%(t//60,t%60)
def stamp(t):return '00:'+tc(t)+',%03d'%round((t-int(t))*1000)
def table(d,n,h,w):books[str(D[d]/n)]=[w,[h.split()]];return books[str(D[d]/n)][1]
books={}
asset=table(0,'资产索引','编号 名称 造型及连续性 位置',[90,170,440,300])
script=table(1,'30镜分镜脚本','分镜序号 时长/S 景别 运镜 画面描述 对白/音效 入镜角色 场景标识 时间段',[95,80,105,135,425,245,185,205,140])
voice=table(6,'配音台词','镜号 开始 结束 角色 台词 表演',[85,145,145,90,310,230])
sound=table(6,'音效时间表','镜号 起点 结束 声音 画面同步点 音乐',[80,90,90,240,250,280])
edit=table(8,'180秒剪辑时间表','镜号 入点 出点 秒 起始帧 末帧 转场 接点',[80,100,100,70,90,90,210,290])
scenes='午睡大树 花海草坡 溪流石桥 巨树洞入口 发光遗迹 战斗广场 倒木巢穴 晨曦谷远山'.split()
lights='左上暖光穿过树叶|右侧浅金逆光|溪水蓝色反光|树洞内外强明暗差|蓝紫顶光与荧光花|天井日光照亮石环|金色斜光照亮青苔|夕阳暖逆光'.split('|')
cast='星星 青禾 啵啵 果冻王 小果冻群'.split()
looks='紫发青挑染、紫帽金月牙、白裙紫斗篷|高马尾白袍、青围巾、腰佩一把剑|透明蜜橙色、双紫角、无冠无披风|大体型、金冠红披风、白毛领|三只幼崽、短角、体长约啵啵一半'.split('|')
props='蓝星杖 佩剑 青围巾 开花树枝'.split()
def grid(ims,n,m,w,h):
 out=Image.new('RGB',(n*w,m*h),'white')
 for j,a in enumerate(ims):out.paste(a.resize((w,h),Image.Resampling.LANCZOS),(j%n*w,j//n*h))
 return out
def split(id,n,m):
 im=Image.open('raw/'+id+'.png').convert('RGB');w,h=im.size
 if id=='01':
  edges=[0,297,592,886,1109,1330]
  return [im.crop((j%2*591+5,edges[j//2]+6,j%2*591+586,edges[j//2+1]-6)) for j in [0,1,2,3,4,5,6,9]]
 return [im.crop((round(j%n*w/n),round(j//n*h/m),round((j%n+1)*w/n),round((j//n+1)*h/m))) for j in range(n*m)]
refs={}
for i,name in enumerate(cast):
 id='C0'+str(i+1);d=D[2]/(id+'_'+name);d.mkdir(exist_ok=True)
 shutil.copy('raw/'+id+'.png',d/'转身总览.png')
 for k,a in enumerate(split(id,4,2)):a.save(d/('%02d.png'%(k+1)))
 refs[id]=d/'01.png';asset.append([id,name,looks[i],str(d.relative_to(R))])
for j,name in enumerate(['表情','动作','身高比例']):shutil.copy('raw/A'+str(j+3)+'.png',D[2]/(name+'.png'))
for j in range(3):
 for k,a in enumerate(split('A'+str(j),2,2)):
  i=j*4+k if j<2 else k;id=('S' if j<2 else 'P')+'0'+str(i+1);name=(scenes if j<2 else props)[i]
  refs[id]=D[3 if j<2 else 4]/(id+'_'+name+'.png');a.save(refs[id]);asset.append([id,name,lights[i] if j<2 else ['只出现一支，03吞下，20吐出','青禾右手挥剑，收鞘后不重复','末端被咬后松开','只开一朵小花'][i],str(refs[id].relative_to(R))])
data=json.loads(Path('data.json').read_text(encoding='utf8'))
acts='我的星杖呢？|站住！你这只布丁！|好像追错地方了|第一次并肩作战|原来你是来求救的|接下来，轮到你了'.split('|')
music='96 BPM 木琴拨弦，偷走星杖后留两拍|144 BPM 手鼓与短笛，反问时抽空|72 BPM 空灵蓝调，低鼓接落地前静音|128 BPM 战鼓弦乐，花开处让位，合击落重拍|80 BPM 钢琴柔弦，围巾被咬切拨弦|120 BPM 铜管木琴重奏，最后四秒三音收束'.split('|')
starts=[0,30,60,90,135,162,180]
save(D[6]/'音乐提示词.txt','原创无歌词配乐，统一使用 D、升F、A 三音动机。对白时音乐降低 6 dB。\n'+'\n'.join(tc(starts[i])+'—'+tc(starts[i+1])+'  '+m for i,m in enumerate(music)))
srt=[];t=0;board=pdf(D[1]/'导演分镜册');story=pdf(D[1]/'完整故事剧本')
shutil.copy('raw/play.webm',D[7]/'公共测试版_竖屏无声.webm')
bg=ImageOps.fit(Image.open(refs['S08']).convert('RGB'),(1920,1080))
def finish(i,k):
 a=bg.copy()
 if i==29:
  g=Image.open('raw/g'+str(k)+'.png').convert('RGB');g.thumbnail((608,1080));a.paste(g,((1920-g.width)//2,0))
 else:
  draw=ImageDraw.Draw(a,'RGBA')
  draw.rectangle((0,0,1920,1080),(7,37,62,90))
  for title,y,size,start in [('无尽荒境',435,195,1),('下一段冒险，由你开始。',680,64,4)]:
   if k>=start:draw.text((960,y+max(0,3-k)*22),title,font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',size),fill='#FFF3C9',anchor='mm',stroke_width=size//17,stroke_fill='#074E54')
  x=340+172*k;y=266-72*(k%3)
  draw.polygon([(x,y-42),(x+10,y-10),(x+33,y),(x+10,y+10),(x,y+42),(x-10,y+10),(x-33,y),(x-10,y-10)],fill='#FFE391')
  if k==7:a.save(D[7]/'品牌尾板.png')
 return a
for i,(row,seq) in enumerate(zip(data['meta'],data['beats']),1):
 dur,si,cs,scale,move,fx=row.split();dur=int(dur);si=int(si)-1
 sh='SH%02d'%i;d=D[5]/sh;d.mkdir(exist_ok=True)
 scene='S0'+str(si+1);names=[cast[int(x)-1] for x in cs if x!='-']
 if i in (14,17,19,22):names+=['怪群']
 people='、'.join(names) or '无'
 if i==29:people='选角双职业、实机法师和怪群'
 sceneName=scene+' '+scenes[si];a=max(j for j,x in enumerate(starts) if t>=x)
 interval=tc(t)+'—'+tc(t+dur)
 beats=seq.split();assert len(beats)==8,(i,seq)
 times=[0,.8,1.6,2.4,3.2,4,5,6] if i==3 else [round(k*dur/7,1) for k in range(8)]
 dialogue=[]
 for l in data['lines']:
  no,b,e,who,words=l.split()
  if int(no)!=i:continue
  b=t+float(b);e=t+float(e);assert t<=b<e<=t+dur
  voice.append([sh,stamp(b),stamp(e),who,words,('清亮，吐槽时压低尾音' if who=='星星' else '温和，反应慢半拍')])
  srt.append(f'{len(srt)+1}\n{stamp(b)} --> {stamp(e)}\n{words}\n');dialogue.append(who+'「'+words+'」')
 say=' '.join(dialogue) or '无对白'
 state=('杖在草地，啵啵无冠' if i<3 else '只吞一支杖，杖头先入' if i==3 else '法师无星杖，啵啵腹中有星光' if i<20 else '吐杖后腹部熄光' if i==20 else '星杖回到法师右手，啵啵无冠' if i<29 else '保留原界面比例' if i==29 else '游戏名称和引导语由后期排字')
 style='圆润潮玩3D' if i<=28 else '竖屏实录合成' if i==29 else '品牌尾板'
 emotion=['好奇','慌张','不安','紧张','释然','期待'][a]
 desc=f'{style}，{lights[si]}。{people}。'+ '，'.join(beats)+'。'+emotion+'。'+state+'。'
 script.append([sh,dur,scale,move,desc,say+' / '+fx,people,sceneName,interval])
 sound.append([sh,tc(t),tc(t+dur),fx,' → '.join(beats[2:7:2]),music[a]])
 edit.append([sh,tc(t),tc(t+dur),dur,t*24,(t+dur)*24-1,{10:'洞口遮黑',23:'尘烟叠化',28:'金星擦亮',29:'切品牌尾板',30:'定格收尾'}.get(i,'动作硬切'),beats[-1]])
 keys=[scene]+['C0'+x for x in cs if x!='-']
 if i in (1,2,3,20,21,22,23,28):keys+=['P01']
 if i in (17,19,22,23):keys+=['P02']
 if i==27:keys+=['P03']
 if i==18:keys+=['P04']
 timeline='\n'.join(f'K{k+1:02d}   {times[k]:.1f} 秒   {b}' for k,b in enumerate(beats))
 lines='\n'.join(str(u)+'    '+str(v) for u,v in zip(script[0],script[-1]))
 save(d/'分镜脚本.txt',lines+'\n\n'+timeline)
 if i<=28:
  frames=split(sh[-2:],2,4)
  frames=[ImageOps.fit(f.crop((7,7,f.width-7,f.height-7)),(576,324)) for f in frames]
  links=[]
  for j,key in enumerate(keys,1):
   filename=f'参考{j}_{key}.png';shutil.copy(refs[key],d/filename)
   links.append(f'@图片{j} '+key+' '+next(r[1] for r in asset if r[0]==key))
  links.append(f'@图片{len(keys)+1} 八格连续分镜')
  upload='多图模式按以下顺序上传，最后一张为动作示意。\n'+'\n'.join(links)+'\n首尾模式单独传 K01.png 和 K08.png。'
  text=f'{dur}秒，16:9，全屏单镜头。{sceneName[4:]}，{scale}，{move}。'+desc.split('。')[0]+'。'+people+'，'+emotion+'。'+ '，'.join(str(tm)+'秒'+b for tm,b in zip(times,beats))+'。'+state+'。'+say+'。环境音保留'+fx+'，无配乐，无字幕，无水印，不出现网格、标点符号和编号，避免角色增殖及穿模。'
  multi='参考'+'，'.join(links)+'，按左到右逐行理解动作，画面始终为一个完整场景。'+text
  ends='从首帧自然连续过渡至尾帧，锁定脸型、服装及镜头轴线。'+text
  retry=f'{dur}秒，16:9单镜头，固定机位。{people}在{scenes[si]}，{beats[0]}，{beats[3]}，{beats[6]}，最后{beats[7]}。{state}。无文字。'
 else:
  frames=[finish(i,k) for k in range(8)]
  upload='不上传即梦。直接使用 07_实机与片尾 素材。'
  multi=ends=retry=upload+(' 02:48起，竖屏录屏等比居中，以S08填充两侧，入点叠加金光6帧。' if i==29 else ' 02:56切至品牌尾板，保持四秒。无尽荒境 / 下一段冒险，由你开始。')
 for k,f in enumerate(frames):f.save(d/('K%02d.png'%(k+1)))
 grid(frames,4,2,480,270).save(d/'八格连续分镜.png')
 for name,body in zip(['参考图上传顺序','多图参考提示词','首尾帧提示词','失败简化版'],[upload,multi,ends,retry]):save(d/(name+'.txt'),body)
 page(board,sh+'    /    '+interval,sceneName+'   ·   '+scale+'   /   '+move)
 board.drawImage(str(d/'八格连续分镜.png'),36,268,828,233)
 for k,b in enumerate(beats):txt(board,38+207*(k%4),360+29*(k//4),f'{k+1}   {times[k]:.1f}s   '+b,12)
 para(board,38,430,say,55);txt(board,38,493,'音效    '+fx+'       /       '+state,14,'#00746F')
 txt(board,38,551,'剪辑    '+edit[-1][-2]+'       ·       '+people+'       ·       '+lights[si],14);board.showPage()
 if t==starts[a]:page(story,tc(t)+' — '+tc(starts[a+1]),'第'+str(a+1)+'幕   /   '+acts[a]);y=120
 txt(story,36,y,sh+'    '+tc(t),13,'#00746F',True);y=para(story,150,y,'，'.join(beats)+'。',49,13)
 if dialogue:y=para(story,150,y,say,49,14)
 y+=13
 assert y<600,(i,y)
 t+=dur
 if t==starts[a+1]:story.showPage()
assert t==180
board.save();story.save()
save(D[6]/'中文字幕.srt','\n'.join(srt))
save(Path('books.json'),json.dumps(books,ensure_ascii=False))
booklet(0,'即梦生成操作指南','先做三镜，再按镜号剪入时间线',[
('01   先试 SH03、SH14、SH23','用吞杖检查道具消失，用登场检查体型，用合击检查左右站位。目标横屏 1920×1080、24 fps。分镜是构图参考，成片由即梦生成。'),
('02   多图参考','打开每镜的参考图上传顺序，按编号传参考图，最后传八格图。复制多图参考提示词。若平台没有对应的图片标签，手动绑定本次上传的缩略图。'),
('03   首尾帧','单独传 K01 和 K08，复制首尾帧提示词。若首尾错位，改用 K02 或 K07。复杂动作以 K04 为公共切点分两次生成，剪掉重复帧。'),
('04   时长与一致性','选择横屏。时长档位不合时选更长一档再剪短。每次只变一个条件。角色漂移先减少参考图，只留正面与场景。优先遵从文字动作，避免照搬八格边界。'),
('05   配音与剪辑','06 目录含字幕、台词和音乐提示词。按时间表后配音，保留喜剧停顿。SH29 和 SH30 直接合成，录屏无声。平台上的可点击入口单独配置。'),
('06   版本说明','未在即梦 2.6 账号内实测。多图与首尾帧为两种可选工作流。角色昵称与救援情节仅用于本片，游戏体验以实录为准。')])
booklet(8,'成片验收清单','交片前逐项检查',[
('画面','全片 4320 帧，首帧为 0，末帧为 4319。16∶9，无网格、字幕乱码、多余手指或重复武器。'),
('角色','啵啵无冠，果冻王有冠。只有一支星杖。03 吞下后消失，20 吐出，21 接住。围巾在 27 松开。'),
('情绪','04 对视留白，08 反问后留拍，18 花开减音乐，25 才揭示幼崽被困，28 两人直视观众。'),
('声音','核对 17 句对白、字幕起止、角色音色和授权。星弹与剑光各有落点，配乐不得盖住对白。'),
('实录','02:48 切入真机比例的浏览器录屏，不拉伸。02:56 切品牌尾板。检查渠道入口、标题和宣传标识。'),
('上线前','横屏、手机缩小、静音各看一遍。当前交付为制片素材，未完成即梦视频生成、混音或平台投放。')])
layout=pdf(D[3]/'俯视机位与走位')
for j,(place,track,view) in enumerate(zip(scenes,['左下草丛→树根→右侧出口','左花丛→撞肩→右出','左岸→桥心→右岸','前景→洞口→深处','入口→石阶→回望高台','左剑右杖→圆心→王后退','石柱→倒木→幼崽出巢','遗迹→山脊→回望观众'],['贴地推至树根','南侧平移','沿下游平移','身后推进','上方降至背后','正面跟拍与高位俯拍','从背后绕到侧面','后跟绕正面'])):
 page(layout,'S0'+str(j+1),place+'   /   '+view)
 layout.drawImage(str(refs['S0'+str(j+1)]),35,265,410,220)
 layout.setStrokeColorRGB(.12,.48,.43);layout.setLineWidth(2)
 pts=[(510,315),(651,403),(785,445)] if j<3 else [(535,305),(660,380),(675,465)]
 for k,((x,y),label) in enumerate(zip(pts,track.split('→'))):
  if k:layout.line(*pts[k-1],x,y)
  layout.circle(x,y,8);txt(layout,x+12,600-y,label,12)
 layout.setDash(4,3);layout.line(705,260,*pts[1]);layout.setDash();txt(layout,690,362,'主机位',13)
 txt(layout,37,400,'实线为走位，虚线为主机位视轴。示意图不按比例。',14)
 txt(layout,37,446,track+'     /     '+lights[j],16,'#06746A')
 layout.showPage()
layout.save()
shutil.copytree('review',D[0]/'批准稿',dirs_exist_ok=True)
folder=D[6]/'游戏原声参考';folder.mkdir(exist_ok=True)
bank=Path('../../../../build/mini/wx')
for name in 'pop_0 pop_1 spark_0 spark_1 cut_1 cut_2 slam danger burst_0 rescue accept orb_0 wind'.split():
 shutil.copy(next(bank.rglob(name+'.mp3')),folder)
save(folder/'使用位置.txt','来源为 dev.15.9.2 微信公共测试包，项目音频库与 docs/sfx-preview.md。仅作本片音效参考。\n03、05、06 选 pop 和 spark。14 选 danger。16 选 slam。17 选 cut。20、21 选 pop 和 spark。22、23 选 orb 和 burst。26 选 rescue。28 选 wind。29 选 accept。')
title=Image.new('RGBA',(1600,440));ImageDraw.Draw(title).text((800,200),'无尽荒境',font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',255),anchor='mm',fill='#FFF3C9',stroke_width=15,stroke_fill='#074E54');title.save(D[7]/'游戏标题.png')
