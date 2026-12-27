from pathlib import Path
P=Path('continuity')
src=Path('build.py').read_text(encoding='utf8')
exec(src[:src.index("srt=[]")].replace("Path('无尽荒境_还我星杖_即梦制作包')","P/'还我星杖_R2'").replace('实机与片尾','动画与片尾'))
import html,hashlib,re
old=next(Path('.').glob('无尽*制作包'))
shutil.copytree(old/'06_声音制作'/'游戏原声参考',D[6]/'游戏原声参考',dirs_exist_ok=True)
save(D[6]/'游戏原声参考'/'使用位置.txt','项目微信公共测试包音效参考。03 pop，05 spark，16 slam，17 cut，22 orb，23 burst，26 rescue，28 wind，29 orb 与 spark。')
shutil.copytree('review',D[0]/'批准稿',dirs_exist_ok=True)
shutil.copy(P/'hero.png',D[7]/'溪边星弹_概念稿.png')
for n in ['游戏标题','品牌尾板']:shutil.copy(old/'07_实机与片尾'/(n+'.png'),D[7])
notes=(P/'notes.txt').read_text(encoding='utf8').splitlines()
acting=(P/'acting.txt').read_text(encoding='utf8').splitlines()
lights[1]='左后浅金逆光'
books2=table(1,'短镜调度表','镜头 全片时间 段内秒 景别 机位 构图 运镜 演员动作 声音 台词',[90,160,100,110,150,275,240,350,270,300])
continuity=table(8,'连续性检查','段号 进入方式 交接要求 道具 站位 避免',[90,120,340,320,320,260])
new={2:'草地杖头 树干入画 紫帽入画 靠树闭眼 胸口起伏 手指松开 星杖闪光 睡脸近景',6:'法师追出 穿过花丛 果冻压低 跳起 伸手扑空 踉跄撑地 再次起跑 逼近桥头',15:'王俯视 两人对望 青禾比划 星星苦笑 王蓄力 腾空 双人抬头 阴影盖下',16:'阴影盖下 青禾拉人 王落地 侧跃避开 冲击扩散 花瓣飞起 屈膝落地 怪群逼近',18:'看见枯枝 俯身 拾起 举起 闭眼 花开 睁眼 叹气',21:'星杖从左上飞入 伸右手 握住 抬眼 微笑 站稳 转身 举杖',24:'金尘散去 收起武器 啵啵招手 向右奔跑 经过石柱 向光处跑 倒木出现 两人停住',25:'两人停住 靠近倒木 听到呼救 蹲下 缝里微光 三双眼睛 星星询问 画外回应',26:'画外回应 抬起倒木 幼崽钻出 扑向星星 接住三只 青禾蹲下 抚摸幼崽 笑着叮嘱',28:'跑近溪边 回头取杖 星星开口 伸出左手 青禾接话 啵啵弹起 金星飞近 金光满屏',29:'金光满屏 溪流显现 沿岸侧移 怪群靠近 举起星杖 金星飞出 击中前排 星光绽放',30:'星光绽放 山谷渐显 标题出现 标题落稳 引导语出现 两行同屏 保持可读 定格结束'}
shared={4,5,6,8,10,11,12,14,15,16,23,25,26,27,29,30}
cover={11,24,29,30}
def kind(i):return '开场' if i==1 else '遮挡转场' if i in cover else '共享帧' if i in shared else '动作匹配切'
cuts={1:0,2:0,3:3,4:4,5:3,6:3,7:3,8:4,9:0,10:3,11:0,12:2,13:3,14:0,15:3,16:3,17:3,18:2,19:0,20:3,21:3,22:3,23:3,24:3,25:3,26:3,27:4,28:3,29:5,30:0}
tones=iter('半信半疑 惊叫 关心 急喘 认真建议 压着火气 后知后觉 得意 小心试探 干笑 无奈 得意 恍然 轻声叮嘱 受惊 亲切 笃定'.split())
board=pdf(D[1]/'导演分镜册');manual=pdf(D[1]/'完整导演脚本');joins=pdf(D[8]/'29处前后接点')
summary=pdf(D[1]/'完整故事剧本')
t=0;srt=[];items=[];full=[]
def frame(d,k):return d/f'K{k:02}.png'
def matrix(d,si,pos,cs):
 out=Image.new('RGB',(960,540),'#F5F3DF');g=ImageDraw.Draw(out)
 def label(x,y,v,c='#133845',size=25):g.text((x,y),v,font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',size),fill=c,anchor='mm')
 label(480,35,scenes[si]+'   /   '+lights[si])
 g.rounded_rectangle((40,73,920,376),24,fill='#CEE9D9')
 label(480,109,['树根与草地','花丛与桥头','溪水与石桥','树洞入口','石阶与高台','圆形石阵','倒木与草丛','远山与溪流'][si])
 for c in cs:
  if c=='-':continue
  x,y={'1':(700,265),'2':(230,265),'3':(465,208),'4':(480,145),'5':(795,165)}[c]
  if i<=6:x=235 if c=='3' else 705
  if i in [17,18,19,20,21,29]:x=310 if i in [17,20,29] else 660
  if i in [25,26,27]:x={'1':430,'2':155,'3':730,'5':595}[c];y=200 if c=='5' else 285
  if i in [9,10,24]:x={'1':430,'2':180,'3':740}[c]
  label(x,y,'● '+cast[int(c)-1],['#6B369D','#006659','#A54400','#8C1541','#9A5D06'][int(c)-1])
 label(480,348,{'1':'','2':''}.get('',pos),size=21)
 label(480,403,'↑  主机位    '+angle);label(480,470,notes[i-1],size=22)
 out.save(d/'站位.png')
for i,(row,line) in enumerate(zip(data['meta'],acting),1):
 dur,s,_,scale,move,fx=row.split();dur=int(dur);si=int(s)-1
 cs,angle,pos,act1,act2,bridge=line.split('|')
 if i==29:scale,move,fx='俯视全景','从金光中升高，沿溪流跟拍','溪声、星弹与命中碎光'
 if i==28:move='正面轻退后稳住'
 if i==21:move='跟杖向右下，接住时停稳'
 if i==8:move='跟手势短移，在青禾开口前停稳'
 sh=f'SH{i:02}';d=D[5]/sh;d.mkdir(exist_ok=True)
 b=new.get(i,data['beats'][i-1]).split()
 if i in shared:b[0]=prev
 if i==16:b[1:4]=['青禾拉人侧跃','王落地','冲击扩散']
 if i==16:b[4]='尘浪追近'
 if i==8:b[4:]=['摊手反问','青禾眨眼','恍然点头','同时起跑']
 if i==8:b[1:4]=['星星急指','青禾回望','认真建议']
 if i==23:b[1]='相视点头'
 prev=b[-1];assert len(b)==8
 scene=f'S0{s} '+scenes[si]+' · '+('午后外景' if i<10 else '洞内暮色' if i<16 else '黄昏外景')
 if i==29:scene='S08 晨曦谷溪岸 · 黄昏外景'
 people='、'.join(cast[int(x)-1] for x in cs if x!='-') or '无'
 if i in (16,17,19,22,29):people+='、蜜橙怪群'
 state=('唯一星杖平放草地' if i<3 else '星头先入，吞尽后腹亮' if i==3 else '杖在啵啵腹中，法师空手' if i<20 else '吐杖后腹光熄灭' if i==20 else '星星右手握唯一星杖' if i<24 else '收杖入斗篷，佩剑入鞘' if i<28 else '右手持杖，左手自由' if i<30 else '仅后期排字')
 if i==18:state='真杖在啵啵腹中，星星只拿一根开花枯枝'
 if i==27:state+='，围巾只咬末端，松口后放下三只幼崽'
 if i==21:state='先空手，接住后右手持杖'
 if i==28:state='先取出星杖交右手，左手邀请'
 ban=['禁止提前吞杖','禁止果冻挡住睡脸','禁止出现第二根杖','不可重新睡熟','吐出的是光星','青禾不得提前出现','不提前起跑','听者闭口，答完再跑','不逆向过桥','不提前照亮遗迹','禁止掉头','不可增添魔杖','不要越轴','王只登场一次','王不可消失','不重复起跳','不新增紫怪','不生成魔杖','不瞬移脱围','不残留第二根杖','不换手','不丢杖','王不可再次落回中心','不得提前出现幼崽','禁止抬枝或抱幼崽','抬枝前禁止脱困','不咬颈部','发言时正脸可见','无UI、无边框、无真人录屏','禁止新增按钮'][i-1]
 interval=tc(t)+'—'+tc(t+dur)
 if i<=29:
  f=P/(sh[2:]+'.png')
  if f.exists():
   a=Image.open(f).convert('RGB');w,h=a.size
   frames=[ImageOps.fit(a.crop((round(k%2*w/2)+7,round(k//2*h/4)+7,round((k%2+1)*w/2)-7,round((k//2+1)*h/4)-7)),(576,324)) for k in range(8)]
  else:frames=[Image.open(frame(old/D[5].name/sh,k)).convert('RGB') for k in range(1,9)]
 else:frames=[Image.open(frame(old/D[5].name/sh,k)).convert('RGB') for k in range(1,9)]
 if i in shared:frames[0]=Image.open(frame(last,8)).convert('RGB')
 if i==16:frames[1]=Image.open(frame(old/D[5].name/sh,3)).convert('RGB')
 for k,f in enumerate(frames,1):f.save(frame(d,k))
 grid(frames,4,2,480,270).save(d/'八格连续分镜.png')
 matrix(d,si,pos,cs)
 if i>1:
  pair=grid([Image.open(frame(last,k)) for k in [7,8]]+frames[:2],4,1,480,270);pair.save(d/'接点.png')
  page(joins,interval, f'SH{i-1:02}   →   {sh}     /     '+kind(i))
  joins.drawImage(str(d/'接点.png'),32,318,836,118)
  txt(joins,36,141,'上一段 K07                       上一段 K08                       本段 K01                          本段 K02')
  para(joins,36,340,notes[i-1]+'。'+state+'。'+ban+'。')
  txt(joins,36,462,'同图接点只保留一次。异机位按动作或视线切，禁止让角色在两种构图之间变形。',14);joins.showPage()
 keys=['C0'+x for x in cs if x!='-']+['S0'+s]
 if i in [1,2,3,20,21,22,23,28,29]:keys+=['P01']
 if i in [17,19]:keys+=['P02']
 if i==27:keys+=['P03']
 if i==18:keys+=['P04']
 files=[(refs[k],next(r[1] for r in asset if r[0]==k)) for k in keys]+[(d/'站位.png','站位示意，仅取空间关系'),(d/'八格连续分镜.png','动作顺序，左到右逐行')]
 if i==29:files[1]=(P/'hero.png','溪岸与星弹，采用此光色与怪物造型')
 if i>1:files.append((frame(last,8),'上段尾帧，仅供衔接'))
 if i==30:files=[(frame(last,8),'星光入点'),(D[7]/'品牌尾板.png','标题定格')]
 assets=[];bind=[]
 for j,(file,name) in enumerate(files,1):
  fn=f'{j:02}_{name.split("，")[0]}.png'
  if name.startswith('动作顺序'):grid(frames,2,4,576,324).save(d/fn)
  else:shutil.copy(file,d/fn)
  assets.append(fn);bind.append(f'@图片{j} 是{name}。')
 last=d
 times=[round(k*dur/7,1) for k in range(8)]
 if i==28:times=[0,.7,1.1,2.4,3.1,5.3,5.6,6]
 if i==8:times=[0,.5,1.6,3.9,4.7,6,6.7,8]
 if i==29:times=[0,1,2,3.5,5,6,7,8]
 speech=[]
 for l in data['lines']:
  n,x,y,who,words=l.split()
  if int(n)!=i:continue
  x=float(x);y=float(y);tone=next(tones);speech.append((x,y,who+'（'+tone+'）「'+words+'」'))
  voice.append([sh,stamp(t+x),stamp(t+y),who,words,tone]);srt.append(f'{len(srt)+1}\n{stamp(t+x)} --> {stamp(t+y)}\n{words}\n')
 say=' '.join(r[2] for r in speech) or '无对白'
 base=f'{sh}  {interval}  {dur}秒  16∶9  原创圆润潮玩3D电影，柔和搪胶、发束分明、果冻透光、自然接触阴影。{scene}，{lights[si]}。'+ '；'.join(cast[int(c)-1]+looks[int(c)-1] for c in cs if c!='-')+'。\n'+kind(i)+'。'+notes[i-1]+'。'+state+'。'+ban+'。按时间逐句对口型，听者闭口，不重念，无旁白，无配乐、字幕、水印和网格。'
 if i==30:base='SH30  02:56—03:00   4秒  后期合成，不上传即梦。沿命中高光叠化至山谷，使用已排字尾板。'
 short=[];ranges=[(0,4,0,cuts[i]),(4,8,cuts[i],dur)] if cuts[i] else [(0,8,0,dur)]
 for z,(u,v,start,end) in enumerate(ranges):
  label=sh+'-'+'AB'[z];talk=[]
  for x,y,word in speech:
   if start<=x<end:
    assert y<=end,(i,x,y,end)
    talk.append(f'{x-start:g}—{y-start:g}秒 '+word)
  words='；'.join(talk) or '无对白，角色不说话'
  act=[act1,act2][z] if cuts[i] else act1+'；'+act2
  cam=angle if not z else ('平视正偏40°' if i==8 else angle+'，保持同侧视轴')
  size=scale if not z else ('双人近景' if i==8 else scale+'，重构动作落点')
  motion=move if not z else ('慢推至抬眉停稳，答完轻拉' if i==8 else '顺着'+b[u]+'微调构图，至'+b[v-1]+'刹稳')
  sync=bridge+('。只录本镜时段的声音' if cuts[i] else '')
  line=f'{label} ｜ {tc(t+start)}—{tc(t+end)} ｜ 段内 {start}—{end} 秒 ｜ 本镜 {end-start} 秒'
  block='\n'.join([line,'场景　'+scene+'　入镜　'+people,'景别　'+size,'机位角度　'+cam,'构图　'+pos,'运镜　'+motion,'画面内容　'+' → '.join(b[u:v]),'人物情绪与肢体　'+act,'台词与旁白（本短镜起算）　'+words,'声音与衔接　'+sync,'首尾要求　从'+b[u]+'接到'+b[v-1]+f'，参考 K{u+1:02} 至 K{v:02}。'])
  short.append(block)
  standalone='\n'.join(bind)+'\n'+base.replace(f'{dur}秒，', '').replace(f'{dur}秒  16',f'{end-start}秒  16')+f'\n只生成以下短镜，时长{end-start}秒，忽略其他格的动作。\n'+block
  save(d/(label+'.txt'),standalone)
  books2.append([label,tc(t+start)+'—'+tc(t+end),f'{start}—{end}',size,cam,pos,motion,act,sync,words])
  page(manual,interval,label+'   /   '+scene)
  py=115
  for part in block.splitlines()+[state+'。'+ban+'。',notes[i-1]]:py=para(manual,36,py,part,55,14)+6
  assert py<605,(i,py)
  manual.showPage()
 body='\n\n'.join(short)
 whole='\n'.join(bind)+'\n'+base+'\n'+body
 ends=base+'\n从 K01 平滑接入，K08 落稳。\n'+body
 mode='按数字顺序上传，核对即梦内的图片绑定。\n'+'\n'.join(assets)+'\n首尾模式只传 K01、K08。拆镜若以首尾方式生成，按各自标注的 K 编号。'
 if i==30:mode=base;ends=base
 timeline='\n'.join(f'K{k+1:02}  {times[k]}秒  {p}' for k,p in enumerate(b))
 for n,val in [('整段复制',whole),('分镜脚本',whole+'\n'+timeline),('首尾帧提示词',ends),('参考图上传顺序',mode),('失败简化版',base+'\n固定机位。'+act1+'。'+act2+'。'+say)]:
  save(d/(n+'.txt'),val)
 full.append(whole);a=max(j for j in range(6) if t>=starts[j])
 script.append([sh,dur,scale,move,lights[si]+'。'+act1+'。'+act2,say+' / '+fx,people,scene,interval])
 sound.append([sh,tc(t),tc(t+dur),fx,bridge,music[a]])
 edit.append([sh,tc(t),tc(t+dur),dur,t*24,(t+dur)*24-1,kind(i+1) if i<30 else '定格',b[-1]])
 continuity.append([sh,kind(i),notes[i-1],state,pos,ban])
 page(board,interval,sh+'   /   '+scene);board.drawImage(str(d/'八格连续分镜.png'),36,268,828,233)
 for k,p in enumerate(b):txt(board,37+207*(k%4),360+28*(k//4),f'{k+1}   {times[k]}s   '+p,12)
 para(board,36,422,say,58,13);para(board,36,489,kind(i)+' · '+notes[i-1]+'。'+state+'。'+ban+'。',55,14);board.showPage()
 if t==starts[a]:page(summary,tc(t)+'—'+tc(starts[a+1]),acts[a]);sy=117
 txt(summary,36,sy,sh+'  '+tc(t),12,'#00746F');sy=para(summary,145,sy,act1+'。'+act2+'。',55,12)
 if speech:sy=para(summary,145,sy,say,55,12)
 sy+=7;assert sy<602,(i,sy)
 t+=dur
 if t==starts[a+1]:summary.showPage()
 items.append(dict(id=sh,name=b[-1],time=interval,files=assets,frames=b,clock=times,mode=mode,check=continuity[-1][1:],parts=['整段复制']+[sh+'-'+x for x in 'AB'[:len(short)]]+['首尾帧提示词','失败简化版']))
assert t==180
for c in [manual,board,joins,summary]:c.save()
save(D[1]/'整片导演稿.txt','\n\n'.join(full));save(D[6]/'中文字幕.srt','\n'.join(srt))
save(P/'books.json',json.dumps(books,ensure_ascii=False))
save(P/'items.json',json.dumps(items,ensure_ascii=False))
booklet(0,'即梦生成操作指南','还我星杖！  /  R2 离线导演台',[
('01   解压后进入导演台','在浏览器打开从这里开始.html。先看前段尾帧和本段首帧，再看八格表演。所有时间为成片目标，平台档位不匹配时选长一档剪短。'),
('02   多图模式','按段内数字编号上传，按顺序绑定即梦参考图，再复制整段。站位图只约束空间，别让文字进入视频。平台参考位不足时切换首尾模式。'),
('03   拆镜与口型','复杂段分 A、B 两条独立稿。拆镜台词从各短镜零秒起算。八帧是动作参考，按台词表精确卡口型；交界重复帧只留一次。'),
('04   连续性','共享帧直接沿用；匹配切保留前镜方位和速度；遮挡转场在暗部、尘烟或金光最满时剪。逐项查看 08 目录接点册。'),
('05   声音与片尾','配音、环境声分轨，音乐统一后配。SH29 为宣传动画。SH30 手动叠化，标题保持可读。进度仅存当前浏览器。'),
('06   待验','即梦 2.6 账号、动态接点、最终口型和混音未实测。新绘镜头为送审版本。')])
booklet(8,'成片验收清单','180 秒  /  4320 帧',[(str(i+1)+'  '+acts[i],m) for i,m in enumerate(['吞杖后检查草地与腹光。','碰撞前不出现青禾。反问后静0.8秒。','检查王冠只升起一次、两人不换边。','先震地再反击，只有一根杖；接杖不反向。','三只幼崽先困后救，松口再跑。','回头后发言。溪边战斗无界面。检查尾板、字幕和声画同步。'])])
exec(src[src.index('layout=pdf'):src.index('folder=D[6]')])
review=pdf(D[0]/'重点修订送审')
for i in [6,15,18,21,24,29]:
 d=D[5]/f'SH{i:02}'
 page(review,'PROMO-F01-R2   /   待审',f'SH{i:02}  ·  '+items[i-1]['name'])
 review.drawImage(str(d/'八格连续分镜.png'),35,270,830,234)
 txt(review,35,362,'前段末两帧                                      本段起始两帧                本段末帧与下段首帧',13)
 pair=Image.new('RGB',(2880,270))
 pair.paste(Image.open(d/'接点.png'))
 pair.paste(grid([Image.open(frame(d,8)),Image.open(frame(D[5]/f'SH{i+1:02}',1))],2,1,480,270),(1920,0))
 review.drawInlineImage(pair,35,147,830,78)
 para(review,35,495,notes[i-1]+'。下一段，'+notes[i]+'。')
 review.showPage()
review.save()
rel=pdf(D[2]/'角色关系与持物')
page(rel,'人物调度','从追逐到合作')
for j,(x,y) in enumerate([(90,310),(665,310),(380,310),(380,455),(380,125)]):
 rel.drawImage(str(refs[f'C0{j+1}']),x,y-56,120,112,preserveAspectRatio=True)
 txt(rel,x+15,600-y+73,cast[j],13)
for x,y,s in [(220,292,'失杖追赶 →'),(530,292,'← 保护同伴'),(525,145,'王阻路，两人合击'),(525,471,'啵啵带路，救出三只')]:txt(rel,x,y,s,15)
txt(rel,36,572,'画面左右以摄影机为准。星星右手持杖、左掌邀请。青禾右手拔剑，围巾尾端可动。转身图按第一行正面起顺序看。',12)
rel.save()
