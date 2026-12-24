# 御剑使独立重制记录　范围限 tools/jade、build/jade_studio 与角色设定，不切换公共包。

2026-12-20　JV01 A 批由本会话负责。用户批准整体计划并要求执行。沿用 JV01 R1 原三视图优先，范围 tools/jade/study、build/dev16/JV01/a1 和独立审图记录。先做姿态、拆装与造型审样，未逐图批准前不接入运行代码，不改公共包。

## JV01-D01～D05 R5 · 待机眨眼与衣摆近景待审

2026-12-23　[dev.16.0.3](release_16_0_3.md) 已按用户指示先接入 R4 战斗动作。[直接试御剑使](../build/integration_16_0_3/build/jade/御剑使试玩.html)使用独立角色，点「继续冒险」后可看持剑跑和走攻。实测飞剑环绕时偶尔经过脸侧，下一轮建议先调飞剑前后层次和投影，再核对战斗尺寸下的清晰度。

[R5 实时近景](../build/dev16/JV01-D5/index.html)复用相邻 D4 目录的四套模型，单独打开需同时保留 D4。用「神态」查看[第 81 帧睁眼](../build/dev16/JV01-D5/portrait81.png)、[第 85 帧正面闭眼](../build/dev16/JV01-D5/portrait85.png)与[第 47 帧斜侧闭眼](../build/dev16/JV01-D5/portrait47.png)。[衣摆](../build/dev16/JV01-D5/fabric87.png)在原金边上方补细纹，分开发束明暗。[竖屏审稿](../build/dev16/JV01-D5/phone_85.png)和[走攻](../build/dev16/JV01-D5/phone_33.png)来自本地 WebGL 预览。

这轮通过材质模拟眼睑与高光轻移，没有改眼球骨骼或绑定真实目标，未加入公共图集。用 node tools/jade/sword/detail-study.mjs 复现。已检查青玉原套正面和斜侧，其他套装及低精度极端转角仍待复核。未使用新增 Meshy 积分。

## JV01-D01～D05 R4 · 战斗动作已接入，以下为原审稿记录

2026-12-23　延续原三视图优先，保留 R3 的剑向、脚步与九秒动作。R4 是独立审稿，未更改公共游戏、实际攻击判定、伤害、存档或联机。C 组 R2 仍待确认。未消耗新 Meshy 积分。

[实时审稿](../build/dev16/JV01-D4/index.html) · [神态与动作同步动图](../build/dev16/JV01-D4/sword.webp) · [R3 与 R4 对照](../build/dev16/JV01-D4/compare.png) · [九格细节](../build/dev16/JV01-D4/details.png) · [离线包](../build/dev16/JV01-D4/jv01_d_r4.zip)

解压后打开 index.html。全身模式可逐帧查看剑光与命中。切换「神态」或「衣料」时，镜头跟随头部或胸部，暂时隐藏剑身、剑光和命中闪光，切回「全身」可还原。近景仍可拖动转身、换装或切换精度。浏览器缺少 WebGL 2 时可直接查看动图。

| 图号 | 推荐观察位置 | 这版关注点 |
| --- | --- | --- |
| D01 [持剑跑](../build/dev16/JV01-D4/d01.png) | [发束](../build/dev16/JV01-D4/locks.png)与[衣料](../build/dev16/JV01-D4/cloth.png) | 保留马尾骨骼回弹，外层发梢再错开一点。暖棕发束、素布、青色丝带与金边分开处理高光。 |
| D02 [移动出剑](../build/dev16/JV01-D4/d02.png) | 45° 第 32、33、35 帧 | [接触前后](../build/dev16/JV01-D4/contact.png)。同帧可对照[开启](../build/dev16/JV01-D4/hit.png)和[关闭](../build/dev16/JV01-D4/miss.png)，保留剑光单独开关。 |
| D03 [定身斩与回防](../build/dev16/JV01-D4/d03.png) | [神态对照](../build/dev16/JV01-D4/expressions.png) | 左为 85 帧待机微笑，中为 33 帧出剑专注，右为 68 帧受击。眉头、眼周与嘴角随动作改变。 |
| D04 [三连击](../build/dev16/JV01-D4/d04.png) | 横斩 104、上挑 119.5、突刺 135 帧 | 前两次取剑刃靠前位置，突刺取剑尖。每次只显示一个接触点。 |
| D05 [御剑](../build/dev16/JV01-D4/d05.png) | [觉醒](../build/dev16/JV01-D4/d06.png)第 181 帧 | 只取主剑尖端。剑影与法阵保持独立，避免重复闪光。 |

移动与定身下劈分别在第 33、57 帧标记接触。全部六次均按已变形剑身取样，约四帧内淡出。这是预览选定的接触时刻，未模拟真实敌人的碰撞。正式接入应以命中事件和实际接触位置触发，落空不闪，另需复核受击红闪、镜头震动与危险预警的叠加。

### R4 模型与预览的区别

四套 Blender 文件每套检查 433 个时刻，共 1,732 个样本。未检出新增活动发梢与上、下飘带或头脸与整剑相交。旧版其余接触检查沿用 R3 记录。12 份 GLB 回读核对表情权重、动作接缝、脚步和剑向通过。每份高清新增约 167 KB，轻量和战斗各约 56 KB。桌面 Edge 已测 320、390、1240 像素宽度、三种镜头、命中切换、白模、半速、整套换装和缺高清回退。动图为 216 帧、9 秒，离线包 37 项逐项校验通过。未测八槽自由混搭、双端真机、多人同屏及实际命中反馈。

[青玉 Blender 源文件](../build/dev16/JV01-D4/original/beauty.blend) · [高清](../build/dev16/JV01-D4/original/jade_high.glb) · [轻量](../build/dev16/JV01-D4/original/jade_low.glb) · [战斗](../build/dev16/JV01-D4/original/jade_battle.glb) · [验证记录](../build/dev16/JV01-D4/verified.json)

Blender 及 GLB 保存专注、微笑、受击和发梢形变及时间曲线，沿用原有皮肤贴图。GLB 的 16 个持剑片段共用新增权重表，保留旧动作。模型调整了已有 Linen 与 Jade silk 材质的粗糙度。发丝、脸部补光、织纹、金属反光和战斗特效由独立预览页实现，其他渲染器需要对应的材质设置。表情依靠网格形变，近看眼睑与嘴角的细节仍受原贴图和网格密度影响。

复现时用 Blender 分别打开 JV01-D3 四套 sword.blend 并运行 tools/jade/sword/beauty.py，再对新 beauty.blend 运行 check_face.py。项目根目录用 Node 运行同目录 build.mjs、verify.mjs、inspect.mjs、review.mjs，各带 --r4。另运行 close.mjs 取近景，最后运行 archive.ps1 -R4。全套四个目录为 original、wind、star、jade。离线包供审稿，源模型保留在对应目录内。

## JV01-D01～D05 R3 · 跑姿、连击与御剑觉醒，历史审稿

2026-12-23　接续用户要求的五项精修，保留原三视图优先和 R2 的正握剑向。御剑使独立动作设计由本会话负责，隔离目录为 build/dev16/JV01-D3。D 组以 R3 送审，C 组 R2 仍待确认。未使用新 Meshy 积分，未更改游戏、职业数值、伤害判定、存档、联机或公共包。

[九秒动图](../build/dev16/JV01-D3/sword.webp) · [实时审稿页](../build/dev16/JV01-D3/index.html) · [R2 与 R3 对照](../build/dev16/JV01-D3/compare.png) · [关键帧](../build/dev16/JV01-D3/check.png) · [离线预览包](../build/dev16/JV01-D3/jv01_d_r3.zip)

| 图号 | 时间条，24 帧/秒 | 设计与观察方法 |
| --- | --- | --- |
| [D01 持剑跑](../build/dev16/JV01-D3/d01.png) | 0～24 | 第 14 帧胸部轴线从后仰约 8.5° 改为前倾约 5.5°。点[侧面落脚对照](../build/dev16/JV01-D3/stride.png)，看脚底随深色刻度向后移动。 |
| [D02 走攻与收步](../build/dev16/JV01-D3/d02.png) | 24～48 | 保留跑步下肢节拍。转肩后压剑，马尾与上、下飘带各自延迟回弹。关闭剑光，或切到[侧面白模](../build/dev16/JV01-D3/clay.png)检查主剑。 |
| [D03 定身斩与回防](../build/dev16/JV01-D3/d03.png) | 48～96 | 屈膝蓄力、前送、收势，受击时重心后移再回正。双腿反算落脚位置，袍内侧为屈膝让位。 |
| D04 [横斩](../build/dev16/JV01-D3/d04.png)、[上挑](../build/dev16/JV01-D3/d07.png)、[突刺](../build/dev16/JV01-D3/d08.png) | 96～144 | 前一招结束时直接进入下一招。单招停在交接帧，「三连击」从头循环。横斩建议看 45°，突刺建议看 90°。 |
| D05 [悬剑](../build/dev16/JV01-D3/d05.png)与[觉醒出剑](../build/dev16/JV01-D3/d06.png) | 144～216 | 手指松开，主剑离手悬停，剑阵展开，剑柄返回掌心后扣指。用「御剑全段」查看完整交接。 |

本次选择三招连续出剑，觉醒以一把实体主剑、四道青玉剑影和金色阵纹示意。主剑路径、掌指和身体动画写入 GLB 与 Blender。剑影、阵纹、剑光、投影与地面刻度由独立预览页绘制，不随模型导出。白模隐藏特效。斜视时个别剑影可能与人物轮廓重叠，游戏战斗尺寸下还需核对警示圈、遮挡与特效预算。未定义新技能、触发条件、冷却或伤害。

### R3 工程与复核

四套 Blender 文件各 433 个采样点，共 1,732 个。按放剑、悬空、回握分段检查握柄、腕部、剑身与服装、双手、头脸，另查双带和裤靴与袍身。修正浅屈膝的衣摆后，每套复查 38 个修改与邻近样本，汇总未检出上述检测项异常。离手过渡不要求四指持续接触。该测试不覆盖任意连续时刻或全部服装组合。

12 份 GLB 均通过动作分段、循环、落脚、剑刃方向、三连击与御剑行程核验。支撑段脚底标记相对刻度的最大偏差小于 0.0065 模型单位。桌面 Edge 已测 320、390、1240 像素宽度、单招结束停帧、换装保留视角与动作、剑光开关、白模、半速与高清缺失转轻量。动图解码为 216 帧、9 秒，离线包 28 项逐项核对 SHA-256 一致。

[青玉 Blender](../build/dev16/JV01-D3/original/sword.blend) · [高清 GLB](../build/dev16/JV01-D3/original/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-D3/original/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-D3/original/jade_battle.glb) · [模型核验](../build/dev16/JV01-D3/verified.json)

侧面刻度来自两轮左右脚承重开始后四帧内的脚底骨骼位置拟合。每帧约 0.06413 模型单位，每九帧一步。移动出剑沿用这段步态。该对照仅检验模型节奏，实战接入时还要按实际位移推进步态，并对齐原攻击时机。四套均为整套演示，未验证自由混搭、四人同屏、微信和抖音真机。

复现时从 JV01-C2 的 original、wind、star、jade 四个 wardrobe.blend 开始。Blender 后台执行 tools/jade/sword/pose.py，脚本参数为 `-- r3`。对输出的 sword.blend 执行 check.py。随后在项目根目录用 Node 依次运行 tools/jade/sword 下的 pack.mjs、build.mjs、verify.mjs、inspect.mjs 与 review.mjs，每条均带 `--r3`。最后执行 `./tools/jade/sword/archive.ps1 -R3`。inspect 读取 R2 页面作为旧版。首次烘焙后用 hem.py 调整浅屈膝时的衣摆并只重测修改帧及相邻帧，新烘焙已包含修正，无需重复运行 hem.py。

## JV01-D01～D03 R2 · 剑向与下劈，历史审稿

2026-12-23　用户指出持剑和攻击方向不对。此次按正握、面朝行进方向、剑刃向前下方斜劈设计。沿用既有持剑手和同一把剑。未更改已审人物造型、职业属性和伤害判定。D 组以 R2 送审，R1 保留作同机位对照。C 组仍待按图号确认。

[同机位新旧对照](../build/dev16/JV01-D2/compare.png) · [双机位动图](../build/dev16/JV01-D2/sword.webp) · [八方向实时审稿](../build/dev16/JV01-D2/index.html) · [白模](../build/dev16/JV01-D2/clay.png) · [四机位关键帧](../build/dev16/JV01-D2/check.png) · [离线包](../build/dev16/JV01-D2/jv01_d_r2.zip)

### 旧版问题与本次修正

R1 把原本用于正面展示的剑面角度带进了挥砍动作。待机时剑尖斜向身体外侧，侧看只露出很窄的剑脊。挥剑时剑尖扫过眼前，最用力时剑身宽面朝向挥动方向。检查握点、腕角和穿模无法发现这类问题。

R2 以皮质握柄的中轴校正刃口朝向，让前臂、手掌与剑作为一组运动。蓄力时抬肘，肩先转，随后压剑。收回时肘向外让开，避免剑柄尾端穿进衣袍。保留原有脚步和四秒时间线。

| 观察点 | R1 | R2 |
| --- | --- | --- |
| [D01 持剑跑](../build/dev16/JV01-D2/d01.png) · 90° 第 14 帧 | 剑身近乎竖直，侧面显短 | 剑尖朝前上方，能看清剑身宽面 |
| [D02 移动出剑](../build/dev16/JV01-D2/d02.png) · 正面第 31.5 帧 | 剑刃遮住一只眼睛 | 从脸的外侧出剑 |
| D02 第 34.5 帧相对水平面 | 上仰 31.2° | 下压 11.5° |
| [D03 定身斩](../build/dev16/JV01-D2/d03.png) · 第 58.5 帧 | 上仰 22.2° | 下压 11.5° |

数据取自青玉高清 GLB。按剑刃两侧最宽处的中点到尖端估算剑轴，沿时间轴每半帧读取一次。移动与定身下劈分别看第 29.5～34.5 和 53.5～58.5 帧。第 33、57 帧以剑尖速度方向在剑面法线上的绝对投影检查是否用剑面拍击，值越小越贴近剑刃所在平面。两次读数由 0.926、0.932 降至 0.021、0.032。该指标只用于动作审样，不决定攻击碰撞或命中时间。

### 复现与范围

四套各 193 个时间点均通过握柄、腕部连接和指定部位交叉检查。检查覆盖整剑与护腕、腕部、袍、头脸、双飘带和裤子。12 份 GLB 的两个下劈区间内剑尖仰角逐样本下降，掌骨对前臂最大偏转约 33.8°。桌面 Edge 已验证整套与精度切换、慢放、白模、手机宽度和高清缺失回退。动图解码为 96 帧、4 秒，离线包 22 项逐项核对 SHA-256 通过。

[Blender 源文件](../build/dev16/JV01-D2/original/sword.blend) · [高清 GLB](../build/dev16/JV01-D2/original/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-D2/original/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-D2/original/jade_battle.glb) · [验证数据](../build/dev16/JV01-D2/verified.json)

按下方 R1 工序从 C2 的四个 wardrobe.blend 重新制作。Blender 调用 pose.py 时在脚本参数末加 `-- r2`，使用 direction.py，输出到 JV01-D2。对新 sword.blend 运行 check.py。pack、build、verify、inspect、review 五个 mjs 脚本都带 `--r2`，archive.ps1 带 `-R2`。inspect 还需读取旧版页面生成对照图。用 `node tools/jade/sword/verify.mjs --probe` 可只读复查旧版青玉的剑向，完整验收不加 --probe。

离线包解压后打开 index.html。可在 90° 半速播放「移动出剑」，拖到第 31.5 帧后切换 0° 检查脸部。四套只支持整套切换。斜后角度出剑时剑身和人物轮廓仍可能重叠。尚未校准实战移速和命中窗口，未测微信、抖音真机和联机。未改游戏和公共包，未新增 Meshy 消耗。

## JV01-D01～D03 R1 · 持剑动作历史审稿

2026-12-23　接续 C 组 R2 的跑姿和四套衣装。只读原三视图、C2 和原素材归档，在 tools/jade/sword 与 build/dev16/JV01-D 单独制作。未使用新 Meshy 积分。A、B 通过的范围不变，C 组 R2 与 D 组 R1 仍待按图号确认。

[打开实时审稿页](../build/dev16/JV01-D/index.html) · [45° 与 90° 同步动图](../build/dev16/JV01-D/sword.webp) · [四机位关键帧](../build/dev16/JV01-D/check.png) · [侧面白模](../build/dev16/JV01-D/clay.png) · [离线审稿包](../build/dev16/JV01-D/jv01_d_review.zip)

解压后打开 index.html。预览需要 WebGL 2，浏览器不支持时可直接看 sword.webp。点击动作名可单独播放，起跑与收步停在末帧。拖动时间条可按半帧定位。建议先在 90° 白模看脚底和前臂，切到 315° 看握剑，再用 0° 看剑刃是否遮挡五官。套装仅供整套对比，八槽混搭仍在 [C2 试衣间](../build/dev16/JV01-C2/index.html)。

| 审稿项 | 时间条，24 帧/秒 | 观察重点 |
| --- | --- | --- |
| [D01 持剑起跑与跑步](../build/dev16/JV01-D/d01.png) | 0～6、6～24 | 手指握住剑柄，持剑臂减少前后摆幅，另一只手自然摆动，双脚沿用 C2 步态。 |
| [D02 移动出剑与收步](../build/dev16/JV01-D/d02.png) | 24～42、42～48 | 转肩、伸肘、压剑时保持原步频，前脚承重后收回后脚。正面第 31.5 帧剑刃短暂遮到一只眼睛，斜前与侧面可对照观察。 |
| [D03 定身斩、受击回防与待机](../build/dev16/JV01-D/d03.png) | 48～66、66～78、78～96 | 双脚站稳，上身后仰并回正，呼吸与马尾回摆后回到起始握姿。 |

### 可编辑动作与复现

[青玉 Blender 源文件](../build/dev16/JV01-D/original/sword.blend) · [高清 GLB](../build/dev16/JV01-D/original/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-D/original/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-D/original/jade_battle.glb) · [导出验证](../build/dev16/JV01-D/verified.json)

Blender 4.5 依次载入 JV01-C2 下 original、wind、star、jade 的 wardrobe.blend，运行 tools/jade/sword/pose.py。每套在 JV01-D 同名目录生成 sword.blend，新增动作在第 74～170 帧。对输出文件运行 check.py，记录 contacts.json。在项目根目录依次用 Node 执行 tools/jade/sword 下的 pack.mjs、build.mjs、verify.mjs、inspect.mjs 和 review.mjs，最后用 PowerShell 运行 archive.ps1。离线包只收审稿页、嵌入模型的脚本、许可、动图及截图。源模型和验证记录留在工程内。

### D 组验证结果

- 四套 Blender 文件从第 74 帧到 170 帧各检查 193 个时间点，共 772 个。所检剑刃与头发脸部、袍身、双飘带，手与袍，裤靴与袍，双带互相之间均未发现相交。握柄与四指接触，腕部与手及护臂保持连接。收步开始后每个样本的最低鞋底都在地面。检查仅覆盖列明的部位与时间点。
- 修正挥剑中手腕过折，让肩肘承担更多运动。12 份 GLB 回读的掌骨与前臂轴线最大夹角为 36.59°。持剑跑和移动出剑的腿部骨骼矩阵与 C2 跑步逐项差值小于 0.000001，七段动作对连续时间线的骨骼和袍摆权重差值小于 0.000002。靴底高度与 Blender 之间最大差值低于 0.000325 模型单位。
- 本机 Edge 检查 320、390、1240 像素宽度，四套三档切换、起跑与收步末帧、半速、白模、高清文件缺失转轻量。动图解码为 96 帧、4000 毫秒。离线压缩包共 21 项，逐项 SHA-256 与输出目录一致。

### 接入之前

四秒演示为原地骨骼动作，持剑跑每轮 0.75 秒。实战需要按实际移动距离校准脚底支撑，攻击跟随现有出手时机，受击保持移动朝向和已有伤害、保护规则。还要复核急转、倒地与复起、战斗尺寸下的预警遮挡、联机同步、弱网回退和双端真机帧率。此轮没有更改玩法、运行入口、存档、联机和公共包。其余职业、怪物、召唤物和觉醒未纳入这次御剑使样片。

## JV01-C01～C03 R2 · 御剑使独立审样，待确认

2026-12-23　用户要求继续复查。R2 接续 A、B 已审造型和 C 组 R1 试样，保留原三视图优先。由御剑使会话负责 tools/jade/refine、审样脚本可选参数和 build/dev16/JV01-C2。未新增 Meshy 消耗。未修改 build/dev16/JV01、素材归档、玩法、职业数值、存档、联机及公共版本。

[手机比例总览](../build/dev16/JV01-C2/review.html) · [青玉原套](../build/dev16/JV01-C2/original.html) · [八槽混搭](../build/dev16/JV01-C2/index.html) · [26 项离线包](../build/dev16/JV01-C2/jv01_c_r2.zip)。解压后打开 JV01-C2/review.html，旁边的 JV01 文件夹保留审定参考图。实时预览需要 WebGL 2，缺高清文件尝试轻量档。切换套装保留机位、步态及白模设置。

### 复查和修订

- [C01 起跑](../build/dev16/JV01-C2/c01.png) · [侧面和斜前方同步动图](../build/dev16/JV01-C2/takeoff.webp)。R1 点击跑步跳过 49～54 帧。R2 的「起跑」与「跑步」从 49 帧进入，0.25 秒后接每轮 0.75 秒的跑步。收拢摆臂时的手指，修整裤腰和前摆让位。动图含起步与两轮跑步，重播时返回站姿，不含停步动作。第 49～73 帧按半帧取样，青玉原套原先裤袍相交 6 个采样点，最低鞋底低于地面 0.002976 模型单位。新版四套各 49 个样本均未检出袍与裤、手、靴，双带之间或发束与飘带间相交。检查不覆盖所有连续时刻与自由混搭。
- [C02 造型](../build/dev16/JV01-C2/c02.png) · [正面](../build/dev16/JV01-C2/front.png) · [侧面](../build/dev16/JV01-C2/side.png)。改善刘海下的过渡、眼神光、下颌明暗和接地阴影。预览页的材质补光、投影不随 GLB 导出。原三视图的发束层次、嘴角线条和金边光泽仍有差异。
- [C03 战斗尺寸](../build/dev16/JV01-C2/c03.png)。以 dev.15.9.4 的 client/mini/field.ts 移动角色 106 像素绘制框作尺寸参考，三档同姿并列，非实机战斗画面。初次减面后战斗档仅因靴底支撑点被删，整帧离地计数由 6 变 8。重新锁定脚跟到脚尖的支撑点，12 份 GLB 循环都恢复为 6 帧腾空，按每秒 48 个采样核验支撑高度误差小于 0.00001 模型单位。

| 造型与源文件 | 高清三角面 | 轻量三角面 | 战斗三角面 |
| --- | ---: | ---: | ---: |
| [青玉白袍](../build/dev16/JV01-C2/original/wardrobe.blend) | [127,269](../build/dev16/JV01-C2/original/jade_high.glb) | [36,123](../build/dev16/JV01-C2/original/jade_low.glb) | [22,572](../build/dev16/JV01-C2/original/jade_battle.glb) |
| [晨风](../build/dev16/JV01-C2/wind/wardrobe.blend) | [140,677](../build/dev16/JV01-C2/wind/jade_high.glb) | [44,487](../build/dev16/JV01-C2/wind/jade_low.glb) | [24,432](../build/dev16/JV01-C2/wind/jade_battle.glb) |
| [星砂](../build/dev16/JV01-C2/star/wardrobe.blend) | [172,185](../build/dev16/JV01-C2/star/jade_high.glb) | [62,055](../build/dev16/JV01-C2/star/jade_low.glb) | [27,016](../build/dev16/JV01-C2/star/jade_battle.glb) |
| [青岚](../build/dev16/JV01-C2/jade/wardrobe.blend) | [143,789](../build/dev16/JV01-C2/jade/jade_high.glb) | [46,115](../build/dev16/JV01-C2/jade/jade_low.glb) | [24,678](../build/dev16/JV01-C2/jade/jade_battle.glb) |

### 接入前仍需完善

1. 跑步仍为原地空手，当前持剑与跑步独立。建议先审持剑起步、移动出剑与收势连续动作，保持脚步和移动朝向，预警与复活保护标记保持可见。另需转身、刹停、受击和倒地，实战步速未校准。
2. 近景优先检查马尾末端的侧向层次、眼睑和手部左右差异。其余职业、怪物、召唤与觉醒尚未按本套模型接入，不宜直接复制御剑使身形。
3. [去重试验](../build/dev16/JV01-C2/shared.json)中四份战斗 GLB 共 8,549,876 字节，分别 gzip 后合计 4,285,905 字节。复用完全相同的数据块后含索引共 2,946,788 字节，再 gzip 为 1,386,995 字节。逐个还原与源文件一致。此为离线容量模拟，不能等同于分包大小、加载速度或显存节省。公共整合后应重测最新分包余量、四人同屏、弱网回退及微信和抖音真机。

### 验证与复现

Blender 4.5 以 R1 各款 wardrobe.blend 为只读输入，按顺序运行 tools/jade/refine/fit.py、probe.py、三套混搭另运行 tools/jade/outfits/check.py、最后运行 tools/jade/refine/export.py。Blender 文件保留 24 fps 编辑时间轴。GLB 中 JadeMotion 保留完整 3 秒，另有 SwordPose、StartRun、Run 三段，共用原动画数据。

项目根目录依次用 Node 执行 tools/jade/outfits/ 下的 pack.mjs、build.mjs、verify.mjs、test.mjs，四项均须加 --refine。再用 Node 执行 tools/jade/refine/ 下的 verify.mjs、budget.mjs、shared.mjs、review.mjs，最后用 PowerShell 执行该目录的 archive.ps1。三档各验 65,536 种装配逻辑。GLB 导入测试记录见 [sampling.json](../build/dev16/JV01-C2/sampling.json)。Edge 覆盖三套八向、半速、混搭、高清缺失回退及 320、390 宽排版，动图复核 42 帧共 1.75 秒。仅离线验证。

## JV01-C01～C03 R1 · 历史审稿，保留对比

2026-12-21　用户要求改善跑步并继续还原。御剑使会话接续 A01～A03 R2、B01～B03 R1。保留原三视图优先的约定，保留 A、B 文件。未消耗 Meshy 积分，未改游戏、存档、战斗参数、联机和公共包。

[三张竖屏审稿](../build/dev16/JV01/polish/review.html) · [青玉白袍](../build/dev16/JV01/polish/original.html) · [三套混搭](../build/dev16/JV01/polish/index.html) · [27 项离线包](../build/dev16/JV01/polish/jv01_c_review.zip)。解压后打开 polish/review.html。独立模型页需要 WebGL 2，首帧为正侧面落脚，点播放或跑步开始循环。可切半速、定格落脚、蹬地与腾空，拖动转向。左图保留对应的 A 或 B 审定稿，未制作新的游戏界面。

### [C01 跑步](../build/dev16/JV01/polish/c01.png)

[正面新旧动图](../build/dev16/JV01/polish/run_front.webp) · [侧面新旧动图](../build/dev16/JV01/polish/run_side.webp) · [原版分解](../build/dev16/JV01/polish/outfits_stride.png) · [精修分解](../build/dev16/JV01/polish/polish_stride.png)。动图为同机位逐帧绘制，解码均为 18 帧、750 毫秒。手臂与同侧腿反向，抬膝时收跟，踝部按鞋底最低点解算。支撑时屈膝缓冲，蹬地后有短暂腾空。双飘带与马尾分相摆动，增加独立跑动袍摆形态键 StrideDrape。

四套 Blender 源逐帧采样 49～73 帧。循环 55～72 帧，73 回到 55；每侧 6 个支撑采样，全周期 6 个腾空采样。首末脚趾、腕部和重心一致，支撑底面高度误差小于 0.001 模型单位。脚掌平贴段以每帧 0.064 模型单位补偿后验证落脚，未验证游戏实际移速。循环内未检出袍与双手、长裤、靴子相交。单独查看进入循环的 49～52 帧时，裤装与袍内侧有少量网格相交，包含沿用的第 49 帧站姿。逐帧结果在各款 stride.json，未穷举插值时刻或所有附件组合的穿插。

### [C02 造型和材质](../build/dev16/JV01/polish/c02.png)

[青玉正面](../build/dev16/JV01/polish/base_front.png) · [青玉侧面](../build/dev16/JV01/polish/base_side.png) · [三套高清](../build/dev16/JV01/polish/high_front.png)。修整马尾起伏与下摆折面。眼睛受光、面颊红润、发丝轮廓光与衣装金边的补光由预览页着色器实现，外部播放器直接打开 GLB 存在光照差异。脸颊、发梢与侧向飘带离三视图仍有差异。三套绑定同一套运行骨骼，保留各自的衣摆形态动画。切换三档保留动作和装备，高清或战斗文件缺失时尝试轻量，失败时保留左侧参考图。

### [C03 战斗减面](../build/dev16/JV01/polish/c03.png)

| 独立 Blender 样件 | 高清整装三角面 | 轻量 | 战斗试样 |
| --- | ---: | ---: | ---: |
| [青玉白袍](../build/dev16/JV01/polish/original/wardrobe.blend) | 127,268 | 36,123 | [22,526](../build/dev16/JV01/polish/original/jade_battle.glb) |
| [晨风](../build/dev16/JV01/polish/wind/wardrobe.blend) | 140,676 | 44,487 | [24,386](../build/dev16/JV01/polish/wind/jade_battle.glb) |
| [星砂](../build/dev16/JV01/polish/star/wardrobe.blend) | 172,184 | 62,055 | [26,970](../build/dev16/JV01/polish/star/jade_battle.glb) |
| [青岚](../build/dev16/JV01/polish/jade/wardrobe.blend) | 143,788 | 46,115 | [24,632](../build/dev16/JV01/polish/jade/jade_battle.glb) |

战斗档保留下巴、眉眼和马尾的网格，减少星纹、肩饰和飘带的细分。使用 512 贴图，近景可见云纹与五官细节损失。各款同目录保留 jade_high.glb 和 jade_low.glb。档位用于验证减面，未改变玩家现有双画质。审稿页会缓存已选档位的模型与贴图，不能直接作为多人战斗的资源方案。

### 测试与复现

三套八槽每档校验 65,536 种装配逻辑。Edge 实渲抽查三套三档各八向、混搭、卸装、白模、高清缺失回退，另测青玉三档、半速与阶段定格、320 和 390 宽以及桌面布局。审稿压缩包 27 项逐文件核对 SHA-256。未测真实手机、微信或抖音、联机、实际战斗帧率与内存峰值。

1. Blender 4.5 后台分别打开 outfits 下三份 wardrobe.blend，按顺序执行 tools/jade/polish 下的 stride.py、measure.py 以及 tools/jade/outfits 下的 check.py、export.py。青玉白袍打开 rig/jade.blend，仅运行前两项，stride.py 已调用原套导出器。
2. 项目根目录用 Node 依次执行 tools/jade/outfits 中的 pack.mjs、verify.mjs、build.mjs、test.mjs，四项均带 --polish。省略参数将针对 B，勿混用。用 Node 运行 tools/jade/polish/frames.mjs outfits polish、同目录 compare.mjs 和 review.mjs，最后执行同目录 archive.ps1。

## JV01 B 批造型 R1 已批准，独立模型验收完成

2026-12-21　[八槽试穿](../build/dev16/JV01/outfits/index.html)｜[离线包](../build/dev16/JV01/outfits/jv01_b_review.zip)｜[三套正面](../build/dev16/JV01/outfits/high_front.png)｜[高清八方向](../build/dev16/JV01/outfits/high_turn.png)｜[轻量八方向](../build/dev16/JV01/outfits/low_turn.png)｜[混搭](../build/dev16/JV01/outfits/mix_high.png)｜[侧面屈膝白模](../build/dev16/JV01/outfits/kneel.png)

离线包 8 个文件逐项核验 SHA-256，解压后打开 outfits/index.html。需要 WebGL 2。左图为最近选择的整套审定稿，右侧为实时 GLB。点击整套恢复正面持剑，点击单件保持机位和动作，点击原稿对照可收起左图。转身拖动或选固定角度。试穿只存本页，刷新恢复晨风。高档缺失会转轻量，两档都不可用时提示重试。主角基于 A 批 40 骨模型，未增加 Meshy 消耗。

| 套装与实渲对照 | Blender 源 | 高清 GLB 及整装三角面 | 轻量 GLB 及整装三角面 |
| --- | --- | ---: | ---: |
| [B01 晨风](../build/dev16/JV01/outfits/wind_high.png) | [源文件](../build/dev16/JV01/outfits/wind/wardrobe.blend) | [140,677](../build/dev16/JV01/outfits/wind/jade_high.glb) | [44,485](../build/dev16/JV01/outfits/wind/jade_low.glb) |
| [B02 星砂](../build/dev16/JV01/outfits/star_high.png) | [源文件](../build/dev16/JV01/outfits/star/wardrobe.blend) | [172,185](../build/dev16/JV01/outfits/star/jade_high.glb) | [62,053](../build/dev16/JV01/outfits/star/jade_low.glb) |
| [B03 青岚](../build/dev16/JV01/outfits/jade_high.png) | [源文件](../build/dev16/JV01/outfits/jade/wardrobe.blend) | [143,789](../build/dev16/JV01/outfits/jade/jade_high.glb) | [46,113](../build/dev16/JV01/outfits/jade/jade_low.glb) |

八槽顺序沿用武器、头盔、上衣、下装、鞋子、项链、戒指、手镯。星纹与下飘带同槽，戒指随持剑手中指，腰饰跟随袍摆让位。卸袍保留裤装时补全腰胯，卸裤、卸靴、卸冠与卸手镯使用素面替代件。单独卸剑保留原握姿，站姿及跑步按 A 批动作收剑。三套剑沿用同一轮廓，更换剑身与宝石配色。内衬用于验证接缝，尚未按整套精度精修。

- Blender 三套各 73 帧。附件与承接网格每帧有接触，含卸袍后的项链与内衬。修正指环内弧后，剑柄与指环、上下飘带两组均未检出三角面相交。检测范围限所列部件，不能排除其他局部穿插。
- 两档各遍历 4⁸ 种装配状态，检查 24 个槽位选项、内衬、重复网格与缺件。Edge 实际绘制抽测六份整套各八方向、混穿、全卸、逐槽穿回、跑步、白模、高低档状态保持、高清加载失败回退和 320、390、1340 宽布局。修正 Hand.L 与 HandL 名称冲突引起的重复绘制。整套实绘面数与导出统计一致。组合遍历未逐个验画。
- 此页为独立近景验收。每档同时载入三份同构骨架，同步时间并只显示一套身体，未做战斗多人预算优化。轻量档 512 贴图在近景可见眉眼与云纹损失，高清 2048 的发丝高光、金边与原稿仍有差异。尚未测微信、抖音真机、联机与游戏内换装。后续接入需另审交互与战斗，先复用骨架和公共贴图、单独制作战斗档，勿将验收包直接合入。

复现时使用 Blender 4.5 后台打开 build/dev16/JV01/rig/jade.blend，分别以 -- 0、-- 1、-- 2 传入款式，按顺序用 -P 执行 tools/jade/outfits 下的 tailor.py、check.py、export.py。然后在项目根目录依次用 node 运行该目录的 pack.mjs、verify.mjs、build.mjs、test.mjs，最后用 PowerShell 执行 archive.ps1。测试主动拦截一次 high.js 验证回退。

### 设计与审批记录

2026-12-21　JV01-B01 晨风、B02 星砂、B03 青岚 R1 用户明确通过。本会话负责 tools/jade/outfits、build/dev16/JV01/outfits 与审图记录，接续 A 批骨架制作八槽分件和独立混搭验收。不修改装备数据、存档、联机或公共包。

2026-12-21　本会话负责 JV01-B01～B03 R1，限 tools/jade/design、build/dev16/JV01/b1 及审图记录。基于 A 批独立模型和 sword_outfits_concept_v1.png 做三套八槽的造型概念，不接入背包、战斗或发布包。

[三套竖屏概念稿](../build/dev16/JV01/b1/index.html)对应 [B01 晨风](../build/dev16/JV01/b1/b01.png)、[B02 星砂](../build/dev16/JV01/b1/b02.png)、[B03 青岚](../build/dev16/JV01/b1/b03.png)。羽冠、弦月冠、三叶冠对应头盔。肩饰、飘带、腰扣、襟片归上衣。项链、戒指与护腕分别对应项链、戒指、手镯。保留原武器、下装与鞋子槽位。该批原稿限定正面造型，绑定和混搭验收见上。以 rig/jade.blend 为输入，后台执行 tools/jade/design/looks.py，参数 -- 0、-- 1、-- 2 分别出图。node tools/jade/design/review.mjs 验证 1240、390、320 宽排版。

## JV01 A 批 R2 已批准，独立验收

2026-12-21　用户明确批准 JV01-A01～A03 R2，继续模型拆分、内衬、骨骼和换装验证。本会话负责 tools/jade/rig、build/dev16/JV01/rig，保留 tools/jade/study、build/dev16/JV01/a2，更新本页、docs/dev16.md 与 CHANGELOG.md。不改数值、存档和公共包。

[可动样板](../build/dev16/JV01/rig/index.html)与[审定稿](../build/dev16/JV01/a2/index.html)分开保存。点击 01～09 锁定批准稿的机位，拖动右侧模型看任意角度。01～04 对应 A01，05～06 对应 A02，07～09 对应 A03。左侧保留选中的审定稿，右侧用 Three.js 加载 GLB。离线转交可解压 [31 项校验包](../build/dev16/JV01/rig/jade_review.zip)，打开 rig/index.html 或 b1/index.html。仅供审阅，不能打入公共包。

### 可动样板记录

基于用户提供的原三视图、已授权下载的 Meshy 7.5 四边面源、M2、R7 握剑部件和 R2 副本，保留来源及原文件。消耗 0 Meshy 积分。40 根骨骼包含左手掌与 14 根指骨、剑挂点、脚底标记、双侧袍摆及原有马尾和双飘带。单一掌型连续开合，未使用 R1 的收缩替手。肩肘和髋膝增加可变形内衬，外层沿用 R2 网格并局部调整权重。6 组拆装为剑、冠、袍、裤、靴、护腕，项链和戒指待 B 批。冠、护腕和靴子用保留接缝的素面替代件，卸袍时上身补内衬，长裤切换到补全腰胯的版本。单独隐藏剑保留手势。

| 文件 | 贴图边长 | 整装三角面 | GLB 字节 |
| --- | ---: | ---: | ---: |
| [高清](../build/dev16/JV01/rig/jade_high.glb) | 2048 | 127269 | 7947176 |
| [轻量](../build/dev16/JV01/rig/jade_low.glb) | 512 | 36121 | 2506984 |

GLB 默认场景为青玉白袍，18 个替代节点索引在场景 extras.alternatives，验收页按需切换可见性。两档均为近景验证文件，轻量档省略法线和金属粗糙度贴图。网页离线脚本额外包含模型数据，未计入 GLB 大小。两档合计已接近小游戏现有总包剩余空间，后续需要战斗专用减面和资源复用。

[动作自检](../build/dev16/JV01/rig/motion.json)逐帧检查 Blender 1～73 帧，24 帧每秒。1 站立、13 持剑、25 屈膝、37 回到持剑、49 放松、55～73 跑步循环。飘带之间无相交，左腕与掌、护腕均保持接触，13～37 四指触柄，剑刃未与头脸或上衣相交。最低靴底相对地面误差最大 0.00020 模型单位。前后脚依次落地，屈膝支撑脚纵向漂移为零，跑步按每周期 0.56 单位补偿后纵向漂移小于 0.000001。不是对所有穿插、所有动作或游戏移动速度的保证。

Edge 实渲对照包含 [持剑](../build/dev16/JV01/rig/high5.png)、[屈膝侧面](../build/dev16/JV01/rig/high7.png)、[彩模八向](../build/dev16/JV01/rig/color_turn.png)、[白模八向](../build/dev16/JV01/rig/clay_turn.png)、[内衬八向](../build/dev16/JV01/rig/base_turn.png)。已测双档加载、九机位、穿脱、播放、回到首帧、高清脚本缺失回退以及 390 和 320 宽布局。实时高光、发丝、放松手指仍有差异。未测真机帧率、全组合碰撞、战斗和联机。不切换游戏版本。

### 重建与回退

在项目根目录用 Blender 4.5.9 后台打开 a2/study.blend，按顺序传 -P tools/jade/rig/assemble.py、-P tools/jade/rig/check.py、-P tools/jade/rig/export.py，设置 --python-exit-code 1。保留 [jade.blend](../build/dev16/JV01/rig/jade.blend)，导出时仅在内存改材质与分辨率。依次运行 node tools/jade/rig/pack.mjs、node tools/jade/rig/build.mjs、node tools/jade/rig/test.mjs。依赖本地 meshoptimizer、Three.js、esbuild、playwright-core 和 Edge。回退直接打开 a2 审定稿，不需要恢复公共包。

### 原 R2 送审记录

[R2 审图页](../build/dev16/JV01/a2/index.html)覆盖 JV01-A01 站姿、JV01-A02 持剑、JV01-A03 屈膝举剑，均已通过。上方比较原稿、R1、R2，按身高和躯干中心近似对齐。切换侧面多显示一张隐藏两条飘带的 R2，供检查肩颈和手腕。主视图始终保留双飘带。下方各卡片可换机位，切换版本或材质保留机位。缺图提示仅作用于对应位置。离线使用需保留相邻 a1 目录。

按原三视图调整马尾上卷和下缘、脸颊、眼周、耳廓、领围、静态手臂角度与侧面袍摆。重新布置两条飘带的截面、厚度、卷口及权重，修正折回位置的自相交。彩模同时调整发色、丝绸和金边的高光。保留[彩模侧面](../build/dev16/JV01/a2/profile.png)、[白模侧面](../build/dev16/JV01/a2/profile_clay.png)和[三组姿态](../build/dev16/JV01/a2/gallery.png)。原稿侧面省略飘带，完整侧面走向为推定。马尾内卷、颈后碎发、宽袖和外袍厚度仍有差异。

[九帧检查](../build/dev16/JV01/a2/check.json)覆盖三组定姿。各帧飘带间相交和单条非相邻面自相交均为零，附着点在领口附近，靴底最低点差最大 0.00166 模型单位。五个持剑机位四指触柄、腕与主体相接，剑刃未与主体相交。接触测试只检查表面相交，不判断穿入深度。临时定姿骨架、固定握剑手及连体服装沿用 R1。未测帧间碰撞、连续抓握、混穿、双画质运行或真机战斗。Edge 模拟宽 320、390、1440 验证两版九机位、彩白模、原稿叠加、缺图恢复与横向溢出。未改游戏、联机、存档或公共包。Meshy 本轮消耗 0 积分。

复现时从项目根目录用 Blender 4.5.9 后台打开 a1/study.blend，执行 tools/jade/study/refit.py 生成 a2/study.blend。在新副本上执行同目录 check.py。另开该副本，使用 -f 1..9 渲染彩模，再用 -P tools/jade/study/profile.py 输出无飘带侧面。重开副本在相同渲染参数之前加 -P tools/jade/study/clay.py 输出白模。最后运行 node tools/jade/study/refit.mjs。

## JV01 A 批 R1 姿态送审

2026-12-21　[彩模与白模审图页](../build/dev16/JV01/a1/index.html)含三组竖屏概念稿。JV01-A01 R1 为站姿与轮廓，机位 1 至 4。JV01-A02 R1 为持剑与握点，机位 5 至 6。JV01-A03 R1 为屈膝与举剑，机位 7 至 9。均待审，独立于 ER16 的 A 组。点击卡片切换角度、切换材质或叠加原稿，缺图只提示当前卡片，切换到可用图即恢复。无联机、存档或游戏入口。原稿叠加按身高和躯干中心近似对齐。

基于 M2 和 R7 持剑部件，在 Blender 设计副本上使用 20 根临时骨骼，区分袖口、手指、裤腿和袍摆的变形区域。剑与固定握姿手作为独立道具摆放，原手采用局部收缩。屈膝由关节和衣摆形态键共同展示。各帧切换姿态及相机，请逐帧看，不作为动作片段。正式角色需要重建手掌与手指的连续开合，拆出发冠、衣裤并补内衬。侧面发尾卷度、飘带边缘、袖腕和原画仍有差异。

以项目根目录为工作目录，在 Blender 4.5.9 后台打开 m2/jade.blend，分别用 -P 运行 tools/jade/study/survey.py 和 poses.py。前者检查连通性，后者保存 a1/study.blend。用该副本运行 check.py，再单独渲染全部帧。白模另开副本运行 clay.py 后渲染全部帧。node tools/jade/study/review.mjs 输出审图页与对照截图。

[九帧检查](../build/dev16/JV01/a1/check.json)显示两条飘带之间无三角面相交，左右靴底最低点高度差最大 0.00166 模型单位。持剑五帧检查四指与握柄、腕与主体相接以及剑刃与主体无相交。未测穿入深度、全部衣物接触、帧间碰撞或动作连续性。Edge 模拟 320、390、1240 宽通过角度切换、白模、原稿叠图和单图加载失败恢复，未测真机。Meshy 用量 0，保留样板预算。

JV01 M2 本会话登记，限 tools/jade/meshy、build/dev16/JV01/m2。沿用原三视图，试修 M1 飘带、发尾并验证 GLB 材质，不改公共包。

[M2 实时转身](../build/dev16/JV01/m2/index.html)左侧或上方使用 M2 GLB，右侧或下方为 M1 最近角度的静帧。保留相邻 m1 目录。Blender 4.5.9 打开 m1/silk.blend 运行 refine.py，调整马尾和两条飘带，烘焙 4096 底色并导出独立工程与 GLB。两条飘带之间 BVH 相交对数为零，与主体接触集中在领口。导出时有共享贴图采样器警告，重导检查三张贴图均存在。打开 m2/jade.blend 运行 roundtrip.py 并渲染帧 1 到 8，检查重新载入的 GLB。主体和两条飘带合计 208226 三角面，43437540 字节。

Node 执行 tools/jade/meshy/build.mjs 和 check-turn.mjs，Edge 1110、390 宽检查八向、拖动、飘带开关和页面宽度，输出 [八向渲染](../build/dev16/JV01/m2/eight.png)。侧面飘带折角和发尾卷度仍与原稿有差异。无骨骼，服装未拆分，未测动作、真机与游戏包体。

JV01 M1 由本会话负责。用户授权下载两份 Meshy 7.5 Chibi Warrior 供本地 Blender 对照。仅使用 tools/jade/meshy 与 build/dev16/JV01/m1，不修改游戏或公共包。

[M1 三版八向对照](../build/dev16/JV01/m1/index.html)使用静帧。meshy-19cc76d7.glb 对应 quad，平台标记四边面，导入实际为 197834 三角面。meshy-3dc00c89.glb 对应 dense，2948252 三角面。两者均为单网格单材质，含底色、法线和金属粗糙度贴图，无骨骼动画。保留原下载。

Blender 4.5.9 后台运行 tools/jade/meshy/import.py，分别传入 quad 和 dense。打开 quad.blend 执行 scarf.py 生成 silk.blend，复用 R7 两条独立飘带和固定机位下的局部发色校正，未烘焙修色。对三份工程分别渲染帧 1 至 8，再运行 node tools/jade/meshy/check.mjs。已通过 Edge 1280 和 390 宽静帧检查。90 度飘带遮挡肩部，马尾末梢、衣摆和材质仍需修正。未测动态、换装和实机。

[三视设定](art/jade_turnaround.png) 由 imagegen 参考 [原稿](art/wardrobe_jade_concept.png) 补画，侧背面属于推定。[预览](../build/jade_studio/index.html) 使用 Blender 程序建模导出的真实分件 GLB。打开后拖动转身，展示角度可调原稿透明度。原稿仅供对照，缺图仍可看模型。需要 WebGL2。无网络、资产和存档读写。

在项目根目录依次运行以下命令。重建会覆盖独立生成文件，手工雕刻请另存。

    D:/Blender/blender-4.5.9-windows-x64/blender.exe -b --factory-startup --python-exit-code 1 -P tools/jade/sculpt.py
    node tools/jade/build.mjs
    node tools/jade/check.mjs

Edge 验证加载与叠图透明度，输出展示、侧、背、正、白模、隐藏剑截图。展示 56292 三角面。按展示截图高 547，纵坐标乘 288/547 再加 44，估读发顶 70、剑尖 115、下巴 175、腰扣 218、靴底 317。原稿对应 71、113、178、214、312。围巾左缘约 74，目标 89。马尾侧面、眉眼、衣褶、材质高光和站姿待重做。未验证轮廓重合率、真机、联机、装备切换及战斗。当前仅节点动画，尚无蒙皮和高模烘焙。

## 第二阶段　分件纹理与换装

[独立背包](../build/jade_volume/wardrobe/index.html) · [转身与叠图](../build/jade_volume/index.html) · [正面实测](../build/jade_volume/wardrobe/693.png) · [侧视](../build/jade_volume/2.png) · [测量结果](../build/jade_volume/metrics.json)

仅在 tools/jade 与 build/jade_volume 工作，保留初样。volume.py 沿原稿的横纵截面建立独立体积。unwrap.py 计算前向可见性，结合 sides.py 从青玉白袍定稿与补绘三视图烘焙独立 UV 图集。仅对照工具可手动叠加原稿，游戏试穿页只使用 GLB 和已有界面资源。模型沿用烘焙光影，预览采用无光照材质。白模可检查实际形状。初期双面纹理实验 bake.py 已由 unwrap.py 替代。

项目根目录重建命令如下，手工雕刻请另存。

    D:/Blender/blender-4.5.9-windows-x64/blender.exe -b --factory-startup --python-exit-code 1 -P tools/jade/unwrap.py
    node tools/jade/studio.mjs
    node tools/jade/review.mjs
    node tools/jade/wardrobe.mjs
    node tools/jade/try.mjs

Edge 渲染 53716 三角面。measure.mjs 独立手描原稿外缘及内侧空隙，实际 WebGL 画布按原稿分辨率还原后以半透明为阈值。交集 127901 像素，并集 136831，交并比 93.47%，仅重合处平均每通道绝对误差 9.60/255。手描边缘有误差，且正面纹理取自原稿，因此只反映指定视角的还原，不能用于推断侧面、动作或整套美术品质。

背包使用内存样例并复用当前工作区的展示和详情代码，不联网不写档。横拖转身，图集切换，点击装备查看详情并换装。390 × 693、320 × 568、390 × 844 均通过上述操作并确认青岚剑槽位变为 2。其他套装暂以分件变色、模型饰件和已有剑型表达，缺槽、法师或加载失败走原渲染流程。未验证全套组合。侧面马尾、领口和袖子存在纹理拉伸、穿插和接缝。未完成眨眼、动作骨骼、战斗、双端模拟、真机和包体验证，不作公共发行。

## 第三阶段　骨骼、眨眼与转身

[静帧](../build/jade_volume/0.png) · [闭眼](../build/jade_volume/blink.png) · [斜侧](../build/jade_volume/10.png) · [背包转身](../build/jade_volume/wardrobe/693-side.png) · [换剑](../build/jade_volume/wardrobe/693-changed.png)

第三阶段仍限 tools/jade、build/jade_volume 与本记录。第二阶段的重建命令和输出地址不变，第二阶段数据为当时的测量值。contour.py 处理截面曲率和纵深，lids.py 按脸部网格生成眼睑形态键，bind.py 建立 21 骨蒙皮、4 秒待机和眨眼。使用 GLB 时同步播放 JadeRig 和 Lids 两条动画。试穿页的换装挂件绑定到关节。按 96 个角度预计算取景范围，转身时避让装备格，默认方向保持原稿构图。

实际浏览器绘制 59704 三角面，GLB 4337300 字节。旧轮廓交集 128714、并集 138349，交并比 93.04%，比第二阶段下降约 0.43 个百分点。保留原先手描样本，补上遗漏的下围巾折返后另算得到 93.85%，新旧口径不混用。原口径重合区通道平均绝对误差 6.03/255。轮廓误差受手描偏差影响，以上数据仅适用于默认视角。

review.mjs 验证待机骨骼偏转与复位、眨眼权重开闭、原稿叠图，输出两侧、斜侧、背面、白模和隐藏佩剑截图。try.mjs 在三种尺寸执行横拖、图集切换和青岚剑换装断言，在 390 × 693 另验连续两帧变化。侧面衣摆和发束仍可见接缝，部分角度光影随贴图转动。未通过一比一验收，未验证全套装备与动作组合、双端真机和分包预算，未接入公共版本。

## 第四阶段　衣摆、转身受光与轻量版

[验收页](../build/jade_volume/compare.html) · [轻量版转身](../build/jade_volume/mobile.html) · [微信模拟](../build/jade_volume/mini/wx-normal.png) · [抖音模拟](../build/jade_volume/mini/tt-normal.png)

范围限 tools/jade 与 build/jade_volume，前述测量值保留为历史记录。robe.py 用连续开襟裁片、内衬和翻边替代重复的三块衣摆，visibility.py 按最终三角面做深度检测，避免把遮挡物投到内层。light.mjs 按蒙皮后的法线变化补偿烘焙光，转身时有动态高光。基础光照仍有部分随贴图旋转。实际显示 56932 个三角面。原手描轮廓交并比 92.92%，补齐下围巾后为 93.74%，略低于上轮。原口径重合区通道误差降至 4.94/255。分区统计是画面坐标粗分，并非逐部件语义分割。

按第二阶段重建后，在项目根目录执行以下命令。

    node tools/jade/pack.mjs
    node tools/jade/mobile-test.mjs
    node tools/jade/mini.mjs
    node tools/jade/mini-test.mjs
    node tools/jade/gallery.mjs

独立候选使用 build/integration_15_9_1 的源码和资源。只读归档，构建时局部注入新渲染器。后续公共合入需要重新核对最新分包、地图与前后台改动。模型、动画和纹理从 4474116 字节压到 1205890 字节。五个姿势用实际 WebGL 画布比较完整模型与轻量模型，最低交并比 99.9878%，只描述压缩误差。两个候选的主包各 2945007 字节，衣装包 1986132 字节，总计 9443511 字节。

双端模拟用内存样例启动，首次打开剑士背包按需加载。八槽有装备时可使用新模型。缺槽、法师和资源异常回到原有展示。模拟测到正常加载 56932 个三角面，缺分包或坏数据时 46072 个。覆盖横拖、图集切换、内存告警回退、微信 556 与抖音 384 两种离屏尺寸。浏览器三尺寸试穿、动态与换剑复测通过。验收页在 390 和 1200 像素宽度下切换图片与叠图通过。以上均为 Edge 测试，未在平台真机测帧率与内存，未测所有装备组合、联机和战斗。当前侧面的发束、袖口与衣带仍有接缝。未达一比一，不切换公共版本。

## 第五阶段 · 侧面白模复查

使用 tools/jade 和 build/jade_volume 核对边缘，保留前两种手描评估。
按侧面反馈先做去剑白模多角度对照，检查头颈、袖腕、后摆与腿部的空间关系。范围仍限独立候选。

打开 build/jade_volume/profile.html 查看五组四列对照。打开 index.html，点击白模、切换佩剑、平视检查，再切换两侧和背面。白模关闭纹理，平视去掉展示投影的高差。修改前后展示投影不同。clay_before 是本轮修改前留档，常规 review.mjs 只写 clay 与 level 等当前结果，不要把 clay_before 传给脚本。

原来把原图约 20 像素的前后脚高差直接留在网格上。新版以两脚深度差 113 推定俯角，将平底鞋放回同一地面，再用投影保留展示高差。Blender 分别断言两只鞋至少 20 个落地顶点。平视检查两脚齐地。后摆外扩并收拢裤腿，背面云纹处原有穿插消失。额头下颌、眉眼、耳窝、袖腕、手指和腰扣调整了截面与曲率。同步修复闭眼外眼角残线、轻量眨眼位移和试穿足底阴影定位。

前一阶段原手描交并比 92.92%，本轮 92.93%。补围巾口径从 93.74% 到 93.51%，重合区域 RGB 通道平均误差从 4.94 升至 5.16。只测展示角度。缺少定稿侧视，侧面按造型推定。白模仍有发尾结块、拇指和手掌缺少独立结构、前襟偏薄等问题。上色后侧发、腕甲、腰带和靴面还有拉伸或断纹。下一步先用平视白模拆分发束与手掌、加厚衣摆，再按部位重排侧面 UV。

复测 Blender 4.5.9、studio、review、pack、mobile-test、mini、mini-test、wardrobe、try、gallery。59694 个三角面，21 关节，四秒循环。轻量包 1201030 字节，五种姿势与完整模型比较最低交并比 99.988%。微信与抖音各主包 2945251、衣装 1981272、总计 9438895 字节。双端模拟正常加载与异常回退、浏览器三尺寸试穿通过，20 张对照图路径存在。未测平台真机、全装备组合、战斗和联机。未改公共包、存档和服务端。

## JV01 R1 · 侧面造型设计

御剑使人物会话负责，2026-12-17 登记为待设计。隔离在 docs/art/dev16/jv01/ 和 docs/jv01.html。共享记录限本页和 CHANGELOG.md。只读第五阶段模型，做静态白模设计和手机审图，不改客户端、构建及公共包。原青玉白袍仅作为已确认的正面参考。

**2026-12-17 · JV01 R1 效果图待审**　[逐向对照](jv01.html) · [彩色八视图](art/dev16/jv01/jade_eight_r1.png) · [白模八视图](art/dev16/jv01/clay_sheet.png) · [静态设计工程](art/dev16/jv01/eight_r1.blend)

按用户提供的 [原三视图](art/jade_turnaround.png) 补齐侧后、侧前及另一侧朝向。imagegen 第一稿 angles_draft 两侧缺少飘带，留档不用。第二稿 exec-d8c70487-cb04-40c6-bda3-4e670b009555 为本次彩稿。衣襟方向、发束与飘带各角度存在生成差别。用三视图定主形，用彩稿补充可见细节，不能将其当成严格的投影测量数据。

maquette.py 的 turn 参数生成一尊放松站姿白模及八台相机。时间轴 1 至 8 帧依次为 0° 至 315°，角度从正面向画面右侧增加。全部正交尺度 304，768 像素正方形，未对单图单独缩放。另有握拳姿势研究，未把空手立姿强套在战斗姿势上。侧面重点看鬓发、耳朵、护腕与衣摆，135° 和 315° 检查飘带的透视缩短与遮挡。仍需调整刘海层次、侧脸、领口、飘带和靴型，未完成上色、拓扑优化或游戏绑定。

重开 Blender 工程逐帧验证相机名与正交尺度。Edge 390 × 693 和 1180 × 900 检查全部方向、图片加载、末尾循环和辅助线。手机截图 phone_0 至 phone_7。未测试真机。当前仅申请彩色造型方向审图，白模用于查错，待项目确认后进入实装。

### JV01 R1 已批准造型参考，进入独立开发

2026-12-17 用户确认“同意，按原三视图优先”。用原三视图正面与侧面约束同一模型。八视图为补充，青玉白袍展示姿势另验。登记 tools/jade/figure 和 build/dev16/JV01，公共包不切换。

### JV01 彩色模型和轻量复核

[独立预览](../build/dev16/JV01/index.html) · [八向渲染](../build/dev16/JV01/eight.png) · [侧面白模](../build/dev16/JV01/clay_2.png) · [原稿叠图](../build/dev16/JV01/overlay_2.png)

以三视图空手站姿重建头脸、虹膜、分束头发、衣装、手脚与配饰。原侧视图省略了围巾飘带，模型按前后稿保留两条。预览默认展示 Blender 渲染，横拖切换实时模型，可选白模、八个固定方向及轻量几何。仅正面、朝右侧面与背面可叠加原三视图。12 项手读参考坐标与完整网格极值见 landmarks.json。下巴相差约 1 像素，发顶约 4 像素，侧面鞋尖约 2 像素。局部量取不能证明整体一致。

由 Blender 4.5.9 执行 tools/jade/figure/studio.py 并传入 -- all head，随后按序用 Node 执行同目录 lite.mjs、build.mjs、landmarks.mjs、check.mjs。完整版保留分件，轻量版以 meshoptimizer 按部位减面再按材质合并，位置、法线与顶点色量化。第一轮鞋底金边出现锯齿，第二轮增加法线约束并保留更多交界面。完整 GLB 为 7488104 字节和 329222 三角面，轻量 GLB 为 1464256 字节和 96416 三角面，合并为 18 组。轻量版仅供静态对照，不能直接用于分件换装。

Edge 模拟 390、1200 宽度通过，覆盖拖转、图层切换、原图定位、白模。960 像素画布八向对照见 lite.json，完整与轻量实时轮廓最低交并比 99.75%，重合区域 RGB 通道平均绝对误差最大 4.58 以内。该指标只衡量减面。尚待校准发束、衣褶、飘带与侧面轮廓。未做新版持剑姿势、骨骼动作、游戏接入和真机性能验证，不改公共包、存档或联机。

## JV01 持剑造型校对

JV01 持剑造型校对由本会话负责，范围 tools/jade/figure 和 build/dev16/JV01/armed，沿用批准的三视图优先与 R1 补充参考。保留中立版，不改运行入口。

打开 [持剑校对页](../build/dev16/JV01/armed/index.html) 切换白模与实时模型。正面可拖动原稿叠加滑杆。以装备图的脚底 y=753 和中心 x=478 对齐，原稿每 0.71 像素对应建模坐标一单位。持剑版头部单独放大 9%，肩部转身，腿部渐变转向，重做手臂、握拳和晶剑。持剑图只有正面，其他角度用于检查结构。后脚透视、发梢、飘带截面、袍摆褶皱和金饰仍有差异。

Blender 后台运行 studio.py -- armed all，依次运行 lite.mjs armed、build.mjs armed 和 check.mjs armed。打开持剑工程后台运行 contact.py。实测四指与剑柄、掌心有局部网格相交，未测穿入深度。裤腿与外袍、剑刃与脸和发束均无相交。Edge 390 和 1200 宽通过。完整模型 328492 三角面，轻量版 93224 三角面、1424824 字节。八方向减面前后最低轮廓交并比 99.68%，只衡量减面保真。独立静态校对，未做动作、换装接入、真机测试或公共发布。

## JV01 R2 侧面精修

JV01 R2 本会话登记，tools/jade/figure 内调整脸部曲面、发束和织物，隔离到 build/dev16/JV01/r2，沿用原三视图优先，不改运行包。

[同尺度三面校对](../build/dev16/JV01/r2/compare.html)可进入空手和持剑八向页。选择 90°、白模、隐藏飘带后拖动原稿滑杆检查空手侧面。隐藏飘带会使用分件模型，切到轻量或渲染图恢复飘带。原图侧面省略了飘带。R2 融合鼻尖和面部，调整眼周深度、眉形、发束、发色和围巾，增加袍摆褶皱、分片内衬、腰扣和靴子金饰。单独的持剑版保留头部放大 9% 的处理。

2026-12-20 在 Blender 4.5.9 后台分别以 r2 all 和 r2 armed all 运行 studio.py。各版本以 r2 或 r2 armed 运行 lite.mjs、build.mjs、check.mjs。空手运行 landmarks.mjs r2，持剑工程运行 contact.py，最后运行 compare.mjs check。17 处人工读图坐标与网格边界或中点偏差至多 3 原图像素。仅代表抽样点，侧面虹膜横坐标约 1020.3。持剑检查四指与掌心和剑柄有交叠，裤腿及内衬与外袍、剑刃与头发和脸未检测到相交。未测所有网格或动作。

Edge 390、1200 宽复核两套校对页，390、1620 宽复核并排页。空手和持剑的轻量版分别为 98265 和 95245 三角面，减面前后八向轮廓最低交并比分别为 99.72% 和 99.67%（向下截断），不用于计算原画相似度。马尾末梢、飘带卷边、袍摆内翻、靴头及发丝反光仍有差距。未接入运行包或真机验收。

## JV01 R3 外轮廓复核

JV01 R3 本会话登记，tools/jade/figure 调整马尾、飘带、衣摆翻边和鞋靴，隔离目录 build/dev16/JV01/r3，保留 R2，沿用原三视图优先。

2026-12-20 [原三面与 R3](../build/dev16/JV01/r3/compare.html) 支持勾选回看 R2，须保留同级 r2 目录。R3 重排马尾发束，调整双飘带弯曲和厚度，在外袍面片分出金边，修改裤脚、靴头和足弓。沿用 R2 生成及测试步骤，参数换为 r3。两套八向模型通过 390 和 1200 宽 Edge 检查，并排页通过 390 和 1620 宽版本切换检查，持剑 contact.py 复核通过。轻量版空手 96227 三角面，持剑 93378 三角面。

在两版校对页生成后运行 node tools/jade/figure/contour.mjs。测量原图第 20 到 807 行的外缘，单边连续三个像素与背景最大通道差达到 10，并且阈值改为 19 后边缘移动不超过 4 像素才计入。以实时白模透明度过半处为模型边缘，侧面隐藏飘带。结果存各自目录 contour.json，按高度分段，发梢、飘带与手臂可能进入相邻区域。误差单位为原图像素，不衡量内部细节、色彩或全图相似度。

侧面 20～244 行平均绝对偏差从 19.97 降到 17.38，531～676 行从 11.82 降到 7.95。背面 336～530 行从 20.02 升到 23.13，侧面 677～807 行从 5.59 升到 6.11。正面飘带左缘向内偏约 7.4。仍需复核后发分束、飘带回卷、靴筒和侧面袍摆内衬。未接入游戏、动作和真机测试，未发布。

## JV01 R4 后发与装备页实测

JV01 R4 本会话登记，tools/jade/figure 和 build/dev16/JV01/r4，原三视图优先，核对肩线、后发和飘带，保留已有版本及公共包。
JV01 R4 装备页复核限 tools/jade/figure 与 build/dev16/JV01/r4/wardrobe，使用已批准的青玉白袍装备页和内存试穿入口，仅独立构建，不修改客户端源码。

2026-12-20 [同尺度校对](../build/dev16/JV01/r4/compare.html)可回看 R3。R4 分层重做后发，收肩和围巾，增加护腕背纹。保持八个固定正交机位。原画正背面飘带伸出量不一致，取折中，正面最左端较原稿内收约 17 像素。沿用 R3 命令，版本参数改为 r4，轮廓运行 contour.mjs r4。空手及持剑八向、手机和桌面校对、接触检查通过。空手侧面头发区域误差从 17.38 降至 12.20，背面上身从 23.13 降至 13.43，正面 245 到 335 行从 15.13 升至 18.05。单位为原图像素，测量左右外缘，不能评价五官或内部细节。

[独立装备页](../build/dev16/JV01/r4/wardrobe/index.html)使用当前工作区的 wardrobeTrial、wardrobeScene 和 modelWear，仅在 esbuild 打包时接入。生成持剑 GLB 后依次执行 node tools/jade/figure/lite.mjs r4 armed wear、node tools/jade/figure/wardrobe.mjs 和 node tools/jade/figure/check-wardrobe.mjs。武器独立的 GLB 为 1449360 字节，94013 三角面，28 组。WebGL 使用青玉白袍七件加武器套号 0～2，套号 1、2 复用项目剑型。其他装备组合、未持剑、法师或模型失败回退原人物。

Edge 模拟 390×693、320×568、390×844 通过初始持剑、转身、图集切换和青岚剑更换，390×693 另测跳过载入回退。未逐件测其他装备，未测真机、多人和战斗。当前持剑为静态姿态，未绑定动作。发束光泽、飘带末端和背面衣褶仍有差异，未替换正式人物。

## JV01 R5 实时光影校对

JV01 R5 本会话登记，仅 tools/jade/figure 和 build/dev16/JV01/r5，沿用 R4 造型与已批准原稿，改善实时材质、光影及装备页预览。

[实时模型与原稿](../build/dev16/JV01/r5/wardrobe/review.html)和[内存试穿](../build/dev16/JV01/r5/wardrobe/index.html)使用同一渲染函数。选择持剑默认俯视约 7.3°，空手默认平视。拖动转身或选择角度可检查八向，左列固定原稿。选择空手侧面可查看飘带的实际遮挡，隐藏飘带的几何校对仍用 R4。原稿仅在对照页显示。

从 R4 完整 GLB 开始，在 tools/jade/figure 下按以下顺序用项目根目录作为工作目录执行。先用 Node 分别运行 lite.mjs r4 armed wear comb 和 lite.mjs r4 comb，再在 Blender 4.5.9 后台运行 occlusion.py。使用顶点法线半球内 32 条射线计算局部遮光，输出写入顶点色，发束保留原 UV。持剑 GLB 1647568 字节，空手 1690648 字节。实时边光、发丝纹理和晶剑辉光由 lighting.mjs 绘制，单独加载 GLB 时不含这些着色效果。最后用 Node 运行 wardrobe.mjs r5、check-review.mjs 和 check-wardrobe.mjs r5。

Edge 模拟 1280、390 宽对照页以及 390×693、320×568、390×844 试穿页。已验证 R4 与 R5 两套轻量模型的顶点位置、法线及三角面索引相同，检查切换姿势、俯视、持剑平视八向、转身、换青岚剑和模型缺失回退。持剑姿势的握点、衣摆、飘带、马尾和原图仍有差异。沿用 R4 换装范围，不改公共包，未绑定动作或真机验收。

## JV01 R6 持剑定位与空手侧面校对

本会话登记 tools/jade/figure 与 build/dev16/JV01/r6。用户确认 JV01 R1 八视图作辅助，以原三视图优先。空手沿用 R5 基础造型，将飘带改为沿肩侧展开。装备图用于持剑姿势、眼神、剑柄和衣饰定位。仅独立预览，不改公共包。

[八向校对页](../build/dev16/JV01/r6/wardrobe/review.html)可切换原稿、转身和调节叠加透明度。仅在对应水平角和俯仰角允许叠图。空手可隐藏飘带，默认显示。[试穿页](../build/dev16/JV01/r6/wardrobe/index.html)沿用 R5 范围和缺失回退。

从项目根目录用 Blender 后台运行 studio.py，分别传入 r6 和 r6 armed，再对两份 jade_figure.blend 运行 contact.py。用 Node 运行 lite.mjs r6 comb 和 lite.mjs r6 armed wear comb。Blender 执行 occlusion.py 传入 r6，随后用 Node 运行 wardrobe.mjs r6、pose-check.mjs、check-review.mjs r6、check-wardrobe.mjs r6。

持剑轻量文件 1631212 字节，空手 1671924 字节。原图九处人工标点投影误差最大 2.60 像素，见 [pose.json](../build/dev16/JV01/r6/pose.json)，不代表全图相似度。持剑手指接触剑柄和手掌，剑刃未与脸或发束相交，外袍未与裤子和内衬相交。空手两条飘带未与手臂组相交。仅检查指定网格，未测穿入深度或动态碰撞。

Edge 1280、390 宽实测两套姿势、叠图与机位限制，保存平视八向和隐藏飘带侧面。390×693、320×568、390×844 模拟试穿、转身、换剑和模型缺失回退通过。未做真机和动作绑定验收。侧面发束、下颌、袖口、衣摆、裤腿和靴底仍需对照原图精修。

## JV01 R7 头部手工校形

JV01 R7 由本会话负责，沿用原三视图优先的审批范围。仅在 tools/jade/figure 与 build/dev16/JV01/r7 手动调整本地 Blender 头部，保留 R6 与公共包。

沿用 R6 的构建和验证顺序，版本参数改为 r7。hairline.py 重排刘海、鬓发和耳后发束，portrait.py 调整下颌、眼窝及耳廓，lighting.mjs 增加顺发束的高光。用 Blender 打开空手版并后台运行 profile-study.py 输出[侧面白模](../build/dev16/JV01/r7/profile_clay.png)，左 R6 右 R7。两者共用相机和材质，场景左右光照有差别。

[实时对照](../build/dev16/JV01/r7/wardrobe/review.html)和[独立试穿](../build/dev16/JV01/r7/wardrobe/index.html)已通过 R6 同范围的 Edge 模拟及指定网格检查。持剑图左眼投影误差从 1.22 增至 2.10 像素，九点最大仍为 2.60 像素。刘海交叠、马尾末端和侧面嘴线仍需精修。未验收真机与动态表现。
