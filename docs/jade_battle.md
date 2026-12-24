# 御剑使 · 持剑跑攻送审

## JV01-E02 R7 · 试衣首开与四人转身　2026-12-24

已随 [dev.16.0.38](release_16_0_38.md) 发布。沿用 R7 战斗及三套试衣，新增首帧准备、转身调度与回退复测。[三态实绘与双档比对](art/jv01_e/fast_r7/index.html) · [数据和限制](jade_fast.md)。

## JV01-E02 R7 · 三套立体试衣　2026-12-24

[转身试穿](../build/dev16/JV01-E02-R7-SUIT/try.html) · [同机位前后对照与手机实绘](art/jv01_e/suit_r7/index.html) · [微信混搭模拟](../build/dev16/JV01-E02-R7-SUIT/game-wx.html) · [抖音青岚模拟](../build/dev16/JV01-E02-R7-SUIT/game-tt.html)

接续 .24 装备页和 [JV07-01～03 R1](art/jv07/review.md)。沿用 R7 脸、马尾、握剑姿势和衣摆，晨风加白羽肩、云纹开襟和浅色裤装，星砂加尖襟和星扣，青岚叠叶配浅色内袍。按原袍表面裁制外襟，修正首轮星砂、青岚侧后方露底。八槽分别驱动，卸下武器时恢复原剑。试穿按钮“看精修前”对照的是 JV07 初版，保留当前角度和穿戴组合。

**接收情况**　[单文件交付](../build/dev16/JV01-E02-R7-SUIT/delivery/README.md) 已在 JV07/fit 和 JV07/probe29 两份候选读到相同散列 574e4e99。公共整合由 JV07-PUB 排期 dev.16.0.31。本轮未单独切换公共包。演示页以临时数据启动，未接入正式存档。战斗图集和低画质平面绘制仍由 JV07 负责，新制立体部件只在立体试衣中显示。

- [转身实绘](art/jv01_e/suit_r7/rotate.png)与[几何检查](../build/dev16/JV01-E02-R7-SUIT/review/metrics.json)覆盖三套、混搭和全部卸下。各绕一周取 72 个角度，按 444 试衣坐标投影网格顶点，最小边距 16.13。对比换剑前后其他部件的几何、颜色和可见性。连续换装 96 次并结束试衣后，跟踪的 115 份几何均触发释放事件。网格检查不包含着色器摆动，不代表所有搭配逐帧无相交。
- 满装单人可见网格从 23 降至 21。青岚可见几何的顶点属性和索引从 1,123,348 增至 1,218,960 字节，未计驱动、纹理与其他对象。此数值与下载包大小分开统计。
- JV07/probe26 和 probe29 的隔离副本均通过网页、双端构建、类型检查及 33 项专项。以接入前 probe29 为对照，微信和抖音各自主包由 2,955,411 增至 2,958,645 字节，试衣分包仍为 2,008,985 字节，六分包不变，各端合计 11,346,908 字节。[构建记录](../build/dev16/JV01-E02-R7-SUIT/verify29.log)
- Edge 触控模拟在 360 × 640、390 × 844 和 1060 × 780 检查切套、混搭、逐槽替换、卸装、旋转和前后对照。390 × 844 完成全部操作，另两档检查切套、卸装与宽度。已检查[网页装备页混搭](../build/dev16/JV01-E02-R7-SUIT/review/entry/mixed/web_model.png)及[微信、抖音模拟](art/jv01_e/suit_r7/mobile.png)的立体和图集切换。未做真机、长时间显存、四人联机及公共包发布后复核。

## JV01-E02 R7 · 装备页　2026-12-24

[dev.16.0.24](release_16_0_24.md) 已修复试衣沿用通用剑士的问题。[装备页实测](art/jv01_e/fit_r7/index.html) · [原剑试玩](../build/integration_16_0_24/build/jade/try-wx.html)。试衣网格与贴图由 tools/bake-jade-fit.mjs 在集成副本中从 R7 本地源提取。眼部使用绑定坐标，马尾和围巾按离根距离摆动。装备页按 444 坐标投影八槽。三套换剑与原剑互斥。低画质立体不可用时显示固定视角。战斗仍使用 .22 的 72 帧图集。

## JV01-E02 R7 青玉白袍 · 四项精修　2026-12-23　已发布 dev.16.0.22

[公共版实测](art/jv01_e/pub_r7/index.html) · [微信原剑](../build/integration_16_0_22/build/jade/wx.html) · [抖音换装剑](../build/integration_16_0_22/build/jade/tt.html) · [正式公共触控入口](../build/mini/晨曦谷-触控试玩.html) · [发行包与复测记录](release_16_0_22.md)

[对照册](art/jv01_e/charge_r7/index.html) · [原剑试玩](../build/dev16/JV01-E02-R7/review.html#original) · [换装剑试玩](../build/dev16/JV01-E02-R7/review_tt.html) · [三维旋转与侧跑标尺](../build/dev16/JV01-E02-R7/index.html) · [循环动图](art/jv01_e/charge_r7/charge.webp) · [离线审稿包](../build/dev16/JV01-E02-R7/jade_r7_review.zip)

用户“可以，你把御剑使R7合并到公共测试包里面，合并完再测试下。”确认 R7-01～06。已接续 dev.16.0.21 局部整合，复测公共入口、双端四人房和三份 ZIP。保留原三视图、R5、R6 与独立审图文件。未消耗 Meshy 积分。

### 如何看和试

用浏览器打开试玩，进入 23 级御剑使样例，拖动左下摇杆靠近敌人即可走攻。先向右再向左观察主剑、攻击弧和方向提示。两份 HTML 均内嵌贴图与游戏样例，默认显示换装剑，地址附加 `#original` 后重新打开可看原剑。样例仅在内存中保存，刷新重置，未接入联机。三维页可旋转、逐帧、切白模，点击「侧跑标尺」再播放可检查步态。

![蓄力前摇同机位复核](art/jv01_e/charge_r7/ready_pair.png)

| 图号 | 复核内容 |
| --- | --- |
| [R7-01](art/jv01_e/charge_r7/ready_pair.png) | 第 13 帧，肩肘前送、手腕与剑柄联动，眉眼露出。原机位对照使用 R5 骨骼重建 R6 材质，R6 原交付为预渲染图集。 |
| [R7-02](art/jv01_e/charge_r7/compare.png) | [原三视图](art/jade_turnaround.png)定脸型和发束，[八视图](art/dev16/jv01/jade_eight_r1.png)辅助检查。[冲刺原稿](art/jv01_e/e02_r2.png)对照第 17 帧。两幅模型使用相同相机，概念图没有相机数据。 |
| [R7-03](art/jv01_e/charge_r7/mobile.png) | 待机保留笑意，跑动略收眉，前摇集中视线，出剑加深眉形，收招放松。原剑、换装剑使用同一人物与同帧挂点。修订定身三段和走攻的上身采样。 |
| [R7-04](art/jv01_e/charge_r7/clay.png) | 四束马尾加厚根部，分开卷梢的弯曲与高光。发尾用两组形态键错相，三档 GLB 和 Blender 都保留形变。 |
| [R7-05](art/jv01_e/charge_r7/support.png) | 侧面第 14、17、18、20 帧分别为蹬离、腾空、脚跟接触、弯膝。另看[战斗 12 步相](art/jv01_e/charge_r7/steps.png)。 |
| [R7-06](art/jv01_e/charge_r7/index.html#left) | 向左走攻、攻击弧光与两端内存告警后的原基础人物。 |

### 三维源与战斗表现

- **三维**　[Blender](../build/dev16/JV01-E02-R7/charge.blend) · [高清 GLB](../build/dev16/JV01-E02-R7/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-E02-R7/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-E02-R7/jade_battle.glb)。54 帧循环，24 帧每秒，半帧采样骨骼，四分之一帧补垂直重心。三维页额外绘制发丝、皮肤补光、飞剑、脚底投影。GLB 保留原地跑，标尺按每帧 0.0675 模型单位相对移动。
- **接触**　109 个半帧采样点、[23 组网格](../build/dev16/JV01-E02-R7/overlap.json)未检出相交。脸部检测从头发与脸的合并网格中取前脸，发根与原马尾芯正常相接。加密到 217 个位置时发现 Blender 靴子旋转插值翻转和最深约 0.00126 单位的穿地。统一四元数方向、补重心后，[复测](../build/dev16/JV01-E02-R7/trace.json)最低点与地面的差小于 0.000001 单位。第 18 帧前跟着地时鞋尖还离地 0.0286，第 20 帧膝盖弯曲由 73.3° 增至 80.6°。支撑前 3 帧固定后跟区域的前后漂移范围为 0.017～0.025 单位，仍有滚动。
- **握剑**　[骨骼验证](../build/dev16/JV01-E02-R7/verified.json)最大握点偏差约 0.00000023 单位，腕部弯曲最大约 34°。第 17 帧主剑投影保留 98.8% 长度。战斗第 39 帧由 R6 挂点约 55.6° 调整至 R7 投影约 43.7°。全 72 帧换装挂点角度量化误差小于 2°。
- **战斗**　以开工时已交接的 dev.16.0.17 归档做浏览器隔离模拟。R6 的对照截图仍来自 dev.16.0.15。延用原步频，12 个下身步相分别搭配持剑、前摇、出剑和收势。位移驱动步相，支撑时补偿踝点移动，鞋跟和鞋尖分别投影阴影。战斗仍是离线渲染的离散动作，在慢放、转身和突然停步时能看到相邻帧切换。保留三剑相位与转速，按箭头和人物区域淡出，局部会只看见一至两把飞剑。

| 图集 | 像素 | WebP 字节 | 单张 RGBA |
| --- | ---: | ---: | ---: |
| R5 | 1920 × 1440 | 594,338 | 10.55 MiB |
| R6 | 2304 × 1368 | 399,788 | 12.02 MiB |
| R7 | 2304 × 1368 | 412,348 | 12.02 MiB |

主体和原刃分开，换剑绘制主体后沿挂点画装备。以上只统计图集，未计浏览器、额外画布、音频和 GPU 副本。dev.16.0.22 每端英雄分包 1,795,572 字节，主包 2,985,612 字节。公共运行版以打包后的 game.js 和 play.js 复核，双端跑动和攻防共 12 步相，原剑与换装剑的关键格均与审稿一致。断网、英雄分包失败和内存告警均回退基础人物。下方为独立审稿测量。

### 验收边界与复现

微信、抖音模拟各记录 210 次高清绘制，包含 86 次朝左、全部 12 个步相和 24 个出剑样本。两端攻击弧光的水平方向均与人物朝向一致。每端 77 对直行支撑采样中，相邻时刻横向世界坐标差最大约为脚踝 0.31、脚跟区域中心 1.59 个游戏单位。该测量按人物实际位移和投影坐标计算，包含鞋底滚动，不覆盖急转和受击。触发内存告警后各推进 18 帧，均未再调用高清人物图集。

飞剑保留 3 个相位，按 540 个轨道时刻、24 个箭头角度与 72 帧左右投影检查。可见飞剑中心线与箭头中心、眉眼、手与剑根、靴子采样点的最小间距分别约为 14.0、23.1、27.8、11.4 个游戏单位。测量取常规姿态的投影点，未覆盖受击旋转或全部特效像素。对照册已检查 50 张引用图与 360、390、430 三种屏宽。离线包解压逐项核对 98 个条目。

[运行测量](../build/dev16/JV01-E02-R7/audit.json) · [触控记录](../build/dev16/JV01-E02-R7/touch.json) · [图集成本](../build/dev16/JV01-E02-R7/budget.json) · [微信模拟轨迹](../build/dev16/JV01-E02-R7/mobile/wx.json) · [抖音模拟轨迹](../build/dev16/JV01-E02-R7/mobile/tt.json)

试玩在 Edge 宿主中检查。未做微信、抖音真机帧率与热量、联机队友、八槽混搭全排列、正式包限额和全项目回归。原稿的金属细节、发丝反光、袍摆褶皱仍比模型丰富。手机上的眼神和嘴角差异比三维近景细微。未将换装逻辑、审图脚本、样例存档写入正式代码。

制作脚本在 [tools/jade/charge/r7](../tools/jade/charge/r7/)。从项目根目录用 Blender 4.5.9 后台加载 R5 的 charge.blend 执行 refine.py，在 R7 工程依次执行 interpolate.py、contact_trace.py、overlap.py。用 Node 依次运行 pack.mjs、studio.mjs --bake、shots.mjs、build/dev16/JV01-E02-R7/film.mjs、retest.mjs 和 portable.mjs。审稿工具依赖本地 Edge 和 R3～R6 原始资产，输出仅在 R7 隔离范围内。

## JV01-E02 R6 青玉白袍 · 独立精修样板　2026-12-23　待审

[R5 与 R6 同帧对照](../build/dev16/JV01-E02-FINE/compare.html) · [R6 触控试玩](../build/dev16/JV01-E02-FINE/review.html) · [原剑出招](../build/dev16/JV01-E02-FINE/sword.png) · [换装持剑跑](../build/dev16/JV01-E02-FINE/gear.png) · [蓄力](../build/dev16/JV01-E02-FINE/ready.png)

用户“发布后根据建议再优化下”。R5 已随 dev.16.0.15 发布，dev.16.0.16 也沿用该英雄图集。R6 仅在独立审稿页展示，使用 dev.16.0.15 的战斗画面与输入，保留 72 帧坐标、动作时序、触控、伤害和装备。图号 JV01-E02 R6 涵盖原剑、换装剑各五个状态。对照页点击查看完整竖屏。

- 眉眼提高明暗对比，脸颊补暖光。头发沿发束方向调整高光，白袍压低过亮的褶面，围巾保留青玉色。
- 飞剑保留三把的轨道时序，补上分色剑脊、金色护手和玉扣。后排接近头部时淡出，前排外倾并下移，减少与方向箭头和靴子的重叠。部分角度只看得到两把。前摇中主剑仍会短时经过脸侧，建议审稿时连看蓄力和出剑。
- 原图上下两组各存一份人物。R6 把不带原刃的主体与对应原刃分开存，换装不再存第二份身体。单位长度采样提高 50%，裁去右侧空白。每个动作的剑刃区域见 [blade.json](../build/dev16/JV01-E02-FINE/blade.json)。

| 指标 | 公共 R5 | 审稿 R6 |
| --- | ---: | ---: |
| 图集像素 | 1920 × 1440 | 2304 × 1368 |
| WebP 质量 82，字节 | 594,338 | 399,788 |
| 单张解码 RGBA 估算 | 10.55 MiB | 12.02 MiB |
| 原剑人物绘制次数 | 1 | 2 |

图集压缩体积减少 32.7%，未计裁片坐标、绘制逻辑及试玩页保留的公共资源。审稿页为独立 Canvas 绘制对照，正式接入需替换图集读取、飞剑绘制与尺寸校验，复测高清调度、队友、低画质回退、包体和真机帧率。尚未完成这些正式接入与真机检查。未使用 Meshy 积分。

[重新烘焙](../tools/jade/charge/atlas.mjs)使用参数 `--fine`，然后执行[独立审稿工具](../tools/jade/charge/review.mjs)。Edge 模拟已核对 20 张图片、两端同帧与挂点、触控跑动、样例存档隔离，见[验证记录](../build/dev16/JV01-E02-FINE/verify.log)。

## JV01-E02 R5 冲刺步态与衣料精修　2026-12-23　已发布

用户“你发布到公共包里面，发布后根据建议再优化下”批准 R5，高清战斗图集已接入[公共测试 dev.16.0.15](release_16_0_15.md)。[手机比例战斗对照](art/jv01_e/pub_r5/index.html)。下文是发布前的三维预览记录。

[逐帧旋转预览](../build/dev16/JV01-E02-R5/index.html) · [R4 与 R5 对照](art/jv01_e/charge_r5/compare.html) · [侧面步态分解](art/jv01_e/charge_r5/steps.png) · [循环动图](art/jv01_e/charge_r5/charge.webp) · [缩小观察](art/jv01_e/charge_r5/small.webp) · [离线审稿包](../build/dev16/JV01-E02-R5/jv01_e02_review.zip)

![R4、R5 与原目标同机位出剑对照](art/jv01_e/charge_r5/compare.png)

用户“根据建议继续”。保留 R4 和[原三视图](art/jade_turnaround.png)，用 [R2 概念图](art/jv01_e/e02_r2.png)对照冲刺剪影。预览默认停在第 17 帧，可切换半速、白模和不同视角。无 WebGL 2 时可看动图。

- **身体比例与步态**　略收头部比例，延长腿部并加大靴子。用脚踝目标和固定腿长计算膝盖角度，按脚底实际高度校正重心。第 17 帧两脚踝在原机位的水平间距增加约 22%，握点至剑尖的投影约为实际长度的 99%。这是画面比例，未改移动速度、伤害或攻击范围。
- **衣料运动**　两条围巾有不同的起伏相位。袍摆褶皱与金边使用同一组变形，腰部仍固定。[侧视](art/jv01_e/charge_r5/compare_side.png)、[白模](art/jv01_e/charge_r5/clay.png)和[正面](art/jv01_e/charge_r5/compare_front.png)可检查衣摆与前腿关系。
- **皮肤与落地**　预览页增加面部暖色反光和轮廓光，按两只靴子的脚跟、脚尖位置及离地高度调整接触阴影。[手机比例](art/jv01_e/charge_r5/phone.png)、[轻量](art/jv01_e/charge_r5/low.png)和[战斗档](art/jv01_e/charge_r5/battle.png)均为浏览器预览。

### 纠正围巾相交检查

R4 的早期检测直接比较了不同局部坐标系的网格。围巾原始网格有单独缩放和偏移，旧记录关于围巾的结论以本次复测为准。将每个网格变换到主剑所在坐标系后，[R4 复测](../build/dev16/JV01-E02-R5/baseline_overlap.json)在第 23.5、24、24.5 帧检出马尾卷发与上围巾相交。R5 调整围巾运动和马尾扬起时机后重测。详见 [R5 相交记录](../build/dev16/JV01-E02-R5/overlap.json)及[动作和脚底数据](../build/dev16/JV01-E02-R5/verified.json)。范围限 Blender 源模型、109 个半帧采样点和 18 组网格。

### 工程与范围

R5 的 18 组检测在 109 个采样点均未检出相交。已核对脚跟和脚尖 4 个区域的最低点与整靴最低点一致。第 17 帧两脚离地，第 18 帧前脚跟接触地面，第 20 帧膝盖弯曲缓冲。落地前半帧另做了重心过渡校正。

[Blender 工程](../build/dev16/JV01-E02-R5/charge.blend) · [高清 GLB](../build/dev16/JV01-E02-R5/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-E02-R5/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-E02-R5/jade_battle.glb)

三档模型包含骨骼动作、围巾和下摆变形。展示灯光、皮肤补光、足底阴影、飞剑与光尾在预览页绘制。仍为镜像方向的原地循环，未验证实际位移、换装挂点、多人同步、真机性能和包体，公共包未改。

脚本在 `tools/jade/charge`。从 R4 的 `charge.blend` 分别运行 `contact.py` 和 `sprint.py`，再从 R5 工程运行 `contact.py`。用 Node 依次运行 `pack.mjs`、`verify.mjs`、`build.mjs`、`shots.mjs`、`steps.mjs`、`film.mjs`、`compare.mjs`、`share.mjs`，每次均传 `--r5`。保留 R3、R4 的源数据和 R4 独立预览，供打包和同机位对照使用。

## JV01-E02 R4 金玉与衣摆精修　2026-12-23　待审

> 更正：旧测试没有把围巾与身体网格的局部坐标统一。下方历史检测记录中涉及围巾的结果已由 [R5 同坐标复测](../build/dev16/JV01-E02-R5/baseline_overlap.json)替代，R4 上围巾和马尾卷发在回防时有 3 个采样点相交。

[打开新旧对照](art/jv01_e/charge_r4/compare.html) · [旋转和逐帧查看](../build/dev16/JV01-E02-R4/index.html) · [连续动作](art/jv01_e/charge_r4/charge.webp) · [缩小观察](art/jv01_e/charge_r4/small.webp) · [离线审稿包](../build/dev16/JV01-E02-R4/jv01_e02_review.zip)

![同机位出剑，左为 R3，中为 R4，右为 R2 概念参考](art/jv01_e/charge_r4/compare.png)

用户“根据建议继续”。保留 R3 独立样片，沿用[青玉三视图](art/jade_turnaround.png)和[跑攻目标](art/jv01_e/e02_r2.png)。先看[正面出剑](art/jv01_e/charge_r4/compare_front.png)，再切到[侧面](art/jv01_e/charge_r4/compare_side.png)和[白模](art/jv01_e/charge_r4/clay.png)。预览默认停在第 17 帧，播放后可调速及拖动查看回防。没有 WebGL 2 时可用动图。

| 部位 | 本次处理 | 核对内容 |
| --- | --- | --- |
| 马尾与神态 | 四束卷发按发流布置纹理坐标，嵌入发丝贴图，调整眉眼、微笑和面部补光 | [手机比例](art/jv01_e/charge_r4/phone.png)下的发束分层与眼神 |
| 衣摆与流苏 | 金边跟随原有两组衣摆变形。旧流苏收进内衬，新增玉扣和有回摆的丝束 | [持剑跑](art/jv01_e/charge_r4/carry.png)和[回防](art/jv01_e/charge_r4/return.png)时的腰部轮廓 |
| 主剑与飞剑 | 双面金玉花瓣剑格。出剑时前臂带动手掌和整把剑一起外转，避开正面视线 | [正面](art/jv01_e/charge_r4/front.png)第 17 帧双眼无遮挡，斜前方主机位握点到剑尖的投影由约 91% 增至约 99% |

### 验证与范围

以 24 帧每秒播放，54 帧循环共 2.25 秒。Blender 对首尾在内的 109 个姿势做[18 组网格相交检查](../build/dev16/JV01-E02-R4/overlap.json)，均未检出相交。包含新增的剑格对衣物、流苏与头部，主剑对流苏和金边，靴子对金边。检测不涵盖所有物件和采样间隙。[动作数据](../build/dev16/JV01-E02-R4/verified.json)中握点漂移小于 0.000002 个模型单位。投影比例仅表示几何长度。

源文件为 [Blender](../build/dev16/JV01-E02-R4/charge.blend)、[高清 GLB](../build/dev16/JV01-E02-R4/jade_high.glb)、[轻量 GLB](../build/dev16/JV01-E02-R4/jade_low.glb)、[战斗 GLB](../build/dev16/JV01-E02-R4/jade_battle.glb)。单独加载 GLB 时可见主剑花饰、金边、流苏和马尾贴图。飞剑、光尾、额外高光、面部补光与场景由网页绘制。沿用镜像角色和原地循环，未接入实际移动、穿戴、技能或联机，未测真机性能，未替换公共包。

重建时保留 R3 的工程、动作和基础网格。脚本在 `tools/jade/charge`。用 Blender 从 R3 工程执行 `finish.py`，用生成的 R4 工程依次执行 `silk.py`、`lining.py`、`check.py`。随后在项目根目录依次执行该脚本目录的 `pack.mjs`、`verify.mjs`、`build.mjs`、`shots.mjs`、`film.mjs`、`compare.mjs`、`share.mjs`，每条 Node 命令都带 `--r4`。每次完整重建从 R3 开始，以免重复压缩旧流苏。

## JV01-E02 R3 立体动作样片　2026-12-23　待审

[新旧动作对照](art/jv01_e/charge_r3/compare.html) · [旋转查看 R3](../build/dev16/JV01-E02-R3/index.html) · [循环动图](art/jv01_e/charge_r3/charge.webp) · [缩小观察](art/jv01_e/charge_r3/small.webp) · [离线审稿包](../build/dev16/JV01-E02-R3/jv01_e02_review.zip)

![出剑时的 R2、R3 与原概念图](art/jv01_e/charge_r3/compare.png)

用户“根据建议继续”。以[青玉三视图](art/jade_turnaround.png)为造型依据，沿用 R2 出剑方向和镜头。对照页可切换[侧面](art/jv01_e/charge_r3/compare_side.png)、[白模](art/jv01_e/charge_r3/clay.png)、[背面](art/jv01_e/charge_r3/back.png)及连续动作。预览页可播放、调速和拖动视角。设备没有 WebGL 2 时可查看动图。

- 马尾增加四束渐细的立体卷发，绑定到同一根马尾骨骼，调整摆动相位。三档分别增加 13,232、5,348、2,168 个三角面。
- 保留腰带位置，后摆向后上方展开。袍身和马尾的基础形状、变形目标和法线一起调整。网页预览减少发丝过亮区域，区分白袍、金边和青色围巾的反光。
- 冲刺时增加肩背前倾，头部回正，回防时持剑臂短暂抬高 6°。第 17 帧握点到剑尖的投影维持约 91%。[采样数据](../build/dev16/JV01-E02-R3/verified.json)与[相交记录](../build/dev16/JV01-E02-R3/overlap.json)可复查。

[Blender 工程](../build/dev16/JV01-E02-R3/charge.blend) · [高清 GLB](../build/dev16/JV01-E02-R3/jade_high.glb) · [轻量 GLB](../build/dev16/JV01-E02-R3/jade_low.glb) · [战斗 GLB](../build/dev16/JV01-E02-R3/jade_battle.glb) · [手机比例](art/jv01_e/charge_r3/phone.png)

复核 109 个姿势，握柄相对手掌漂移小于 0.000002 个模型单位。原有六组加卷发与主剑、上围巾、下围巾三组，均未检出三角面相交。此项针对 Blender 源模型的半帧采样，未涵盖全部物件和帧间时刻。Edge 已打开高清、[轻量](art/jv01_e/charge_r3/low.png)与[战斗](art/jv01_e/charge_r3/battle.png)模型。卷发细丝和袍摆金边的厚度仍与原画有差异。

制作脚本在 `tools/jade/charge`。用 Blender 从 D4 原始工程运行 `motion.py`，再从 R3 的 `charge.blend` 依次运行 `curls.py` 和 `check.py`。在项目根目录用 Node 依次执行该脚本目录下的 `pack.mjs`、`verify.mjs`、`build.mjs`、`shots.mjs`、`film.mjs`、`compare.mjs`、`share.mjs`。对照页读取保留的 R2 截图和动图。

预览使用镜像朝向和原地跑攻。飞剑、光尾、场景和附加材质由网页绘制。三档模型为审稿资源，未进入小游戏主包。实际移动、转向、穿戴挂点、战斗预警、多人同步和真机性能仍待验证。

## JV01-E02 R2 立体动作样片　2026-12-23　待审

[打开独立预览](../build/dev16/JV01-E02/index.html) · [离线审稿包](../build/dev16/JV01-E02/jv01_e02_review.zip) · [动作循环](art/jv01_e/charge/charge.webp) · [缩小观察](art/jv01_e/charge/small.webp) · [手机比例](art/jv01_e/charge/phone.png) · [侧面白模](art/jv01_e/charge/clay.png)

![左为独立预览模型，右为 R2 造型目标](art/jv01_e/charge/review.png)

用户“根据建议继续”，本轮沿用青玉原三视图和 JV01-D4 角色骨骼，参考 R2 处理出剑与跑动。打开时停在出剑瞬间，点击播放循环 2.25 秒。可调速、拖动进度条、左右转动观察角度、切换白模及飞剑。没有 WebGL 2 时可直接看动图。

| 动作 | 观察重点 |
| --- | --- |
| [持剑跑](art/jv01_e/charge/carry.png) → [蓄力](art/jv01_e/charge/lift.png) | 保持脚步节奏，剑柄随手掌抬起 |
| [出剑](art/jv01_e/charge/strike.png) | 镜像角色让持剑臂靠近镜头，另一臂向后平衡。沿剑轴将剑格外的剑身延长约 28%，保留握柄和剑首 |
| [落刃](art/jv01_e/charge/follow.png) → [回防](art/jv01_e/charge/return.png) | 手腕带剑落下，观察飞剑与握拳、袖口的间距 |
| [正面](art/jv01_e/charge/front.png) · [侧面](art/jv01_e/charge/side.png) · [背面](art/jv01_e/charge/back.png) | 核对发束、围巾、靴口和后袍摆的轮廓 |

### 检查与限制

- Blender 4.5.9 以半帧间隔检查 109 个姿势，包含首尾重复姿势。收小后腿的额外后摆后，靴口与袍摆原先 6 个相交采样点已消除。剑与头发面部、上下围巾及袍身，上下围巾之间，靴与袍摆共 6 组均未检出三角面相交。测试范围见[网格检查](../build/dev16/JV01-E02/overlap.json)。
- [动作检查](../build/dev16/JV01-E02/verified.json)中，握柄相对手掌漂移小于 0.000001 个模型单位。水平 48°、俯视 12° 的正交机位下，第 17 帧握点至剑尖投影约为实际距离的 91%，斜向上约 38°。投影长度不代表遮挡测量。三档 GLB 均检查数据长度、通道与采样数。Edge 核对高清预览、侧面白模、播放及飞剑开关。
- 仍需精修马尾内侧发束、袍摆厚度和褶皱。镜像会影响左右挂点。三把飞剑、光尾、草地和展示灯光由预览页绘制。转动视角和原地循环无法验证战斗转向、移动滑步、装备挂点及预警遮挡。未测真机、联机和包体，未改公共包、战斗判定或存档。

### 制作文件

[Blender 源文件](../build/dev16/JV01-E02/charge.blend)的动作区间为 302～356 帧。导出的[高清](../build/dev16/JV01-E02/jade_high.glb)、[低模](../build/dev16/JV01-E02/jade_low.glb)、[战斗](../build/dev16/JV01-E02/jade_battle.glb)文件包含 JadeCharge 整段和 Carry、MovingCut、Return 三个片段。

脚本位于 `tools/jade/charge`。依次用 Blender 从 D4 的 `original/beauty.blend` 执行 `motion.py`，从生成的 `charge.blend` 执行 `check.py`。在项目根目录用 Node 顺序执行该目录下的 `pack.mjs`、`verify.mjs`、`build.mjs`、`shots.mjs`、`film.mjs`、`share.mjs`。后两项图像输出需要本机 Edge。

## JV01-E02 R2　2026-12-23　原概念稿

![持剑跑攻 R2 效果图](art/jv01_e/e02_r2.png)

用户反馈[上一版跑攻画面](art/jv01_e/e02_zoom.png)效果不好。新图以[青玉原三视图](art/jade_turnaround.png)为准，使用 imagegen 重做。图中角色为观察握柄和腿部动作而放大。正式战斗的镜头、占屏尺寸、攻击范围和判定尚未调整。

- **剑与手**　握拳贴住剑格下方，剑首露出拳外。斜前方出剑时，能从剑格连续读到剑尖。避免让剑正对镜头缩成短刃。
- **跑姿**　前靴准备落地，后脚离地，腿间留空。手臂反摆，袍摆、流苏和围巾随重心向后。静帧不能验证脚底打滑和收招衔接，后续需补同机位连续帧。
- **飞剑**　三把小剑与主剑统一金玉剑格和蓝色刃面，错开五官、手与主剑，使用细而短的光尾。实际尺寸仍需检查预警和方向提示。

本次仅提交造型稿。项目里的 R4 模型、战斗图集、穿戴、联机、存档和公共包维持原状。审批后先在独立场景验证跑动、出剑、回防和转向，再以同一机位检查缩小后的画面。

## 早期对照与技术检查

[R1 动作对照](jade_battle.html)保留旧跑姿用于定位问题，不能用它预览 R2。固定背景取自 dev.16.0.3 绘制逻辑，左右采用同一帧，旧侧采用原穿戴画法。四种预设可离线查看，实时自选八槽依赖同项目的 build/dev16/JV01-D4 与 WebGL 2。该页不处理战斗和存档。

四套预设各 72 格。按 GLB 节点枚举 65,536 种选择，检查手部、头部和饰件是否重复、缺件或串套。此项只检查节点归属，无法证明姿态都无穿插。[尺寸与费用估算](../build/dev16/JV01-E/audit.json)记录单张图集和多套合计。运行包不宜按组合整套预烘焙。建议优先验证共享身体、独立装备和远近遮挡层，保留低画质回退。

复现旧稿用 tools/jade/battle-study 目录下的 bake.mjs、scene.mjs、audit.mjs 和 publish-study.mjs。脚本保留被退回的 E02 原文件，不生成或覆盖 R2。
