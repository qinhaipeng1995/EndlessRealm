assert len(subtitles)==17 and len(allshots)==52 and sum(e[5] for e in tl)==180
assert [s[3].split('—')[1] for s in tl[:-1]]==[s[3].split('—')[0] for s in tl[1:]]
for d in D:
    assert re.findall('@(.*?png)',d['full'])==[x['file'] for x in d['refs']]
    assert len(d['refs'])==len(set(digest(o/i['path']) for i in d['refs']))
    for t in d['shots']:
        assert t['fit'] or t['id']=='SH30-A'
        assert set(t['fit'])<=set(i['file'] for i in d['refs'])
for u,z,l in subtitles:assert sum(d['full'].count(l) for d in D)==1
for f in (r3/'后期').glob('*.*'):copy(f,o/'后期'/f.name)
for name,h,items in [('上传清单','段号 顺序 文件 时间 用途 宽 高',refslist),('180秒剪辑时间表','段号 镜号 名称 全片 段内 秒 运镜 表演 对白段内时间 出镜衔接',tl)]:
    put(o/(name+'.tsv'),'\ufeff'+'\t'.join(h.split())+'\n'+'\n'.join('\t'.join(map(str,t)) for t in items))
put(o/'导演全稿.txt','\n\n'.join(d['time']+'\n'+d['full'] for d in D)+'\n\n'+shots[-1]['split'])
for k in range(1,31):
    sh=f'SH{k:02}'
    for f in sorted((r/sh).glob('K??.png')):copy(f,o/'旧帧对照_勿上传'/sh/f.name)
assert len(list((o/'旧帧对照_勿上传').glob('*/*.png')))==240
for k in range(1,30):
    left=[t for t in tl if t[1].startswith(f'SH{k:02}')][-1]
    right=tl[tl.index(left)+1]
    checks.append([left[1],right[1],left[3][-5:],'跨段' if left[0]!=right[0] else '段内',left[-1],right[7]])
assert sum(t[3]=='跨段' for t in checks)==6
put(o/'29处交接.tsv','\ufeff出镜\t入镜\t时间\t位置\t上镜末尾\t下镜动作\n'+'\n'.join('\t'.join(t) for t in checks))
put(o/'先读我.txt','''《还我星杖！》R4  ·  先完整解压，再打开导演台.html
1  选择 G01，16:9、1080P、30秒。清空上一条素材，只按序上传该段“仅上传这里”全部图片。不要添加旧帧、整版分镜或上次成片。
2  复制整段稿，在平台逐项核查 @文件名 是否变成对应缩略图标签。未识别时删掉该段纯文字引用，用 @ 重新选同名素材，保留后面的用途说明。上传顺序变动时以缩略图和文件名核实。精简稿单独使用。两种稿都不要再附旧版提示。
3  G01 先审 5–10 秒背部与树皮、袖口与腹部的位置，13秒咬合，16秒杖消失，20.8秒开口，28.6秒后才起跑。若熟睡镜仍滑动，使用 SH02-A 单独锁机试片，仅传该稿列出的图。若仍漂移，再只保留熟睡姿态图和对应说明作对比。未在平台实测，不承诺一次过片。
4  拆镜备用稿的起点重新归零。若通道没有目标秒数，选可覆盖的较长时长，末尾保持自然余动，剪回时间表。短镜补拍用整段字幕或全片字幕对时。G07 只生成14秒，176秒起加4秒后期品牌尾板。片尾不带虚拟按钮。
5  旧帧仅供对照，原画可能出现姿势跳变、反复登场、道具错位和幼崽数量变化。按新调度判定实际成片，尤其 SH02 脚边杖、SH04–05 腹光、SH15–16 起跳、SH20–21 弧顶、SH25–26 抬木、SH28 右手持杖。旧图冲突时不作为首尾帧上传。
6  进度保存在当前浏览器本机。没有自动提交、消费积分或改动游戏。验收以实际样片为准，检查口型、落脚、声音、动作方向和前后段交接后手动标记。''')
put(o/'导演台.html',(base/'ui.html').read_text('utf-8-sig').replace('DATA_HERE',json.dumps(D,ensure_ascii=False)).replace('CHECK_HERE',json.dumps(checks,ensure_ascii=False)))
print(len(refslist),'references')

