# 御剑使 R7 · 装备首开与四人转身

2026-12-24　[手机实绘与测量](art/jv01_e/fast_r7/index.html) · [逐轮结果，含失败样本](art/jv01_e/fast_r7/metrics.json) · [三套试穿](../build/dev16/JV01-E02-R7-SUIT/try.html) · [上一轮压力测试](jade_low.md)

## 这次动了什么

- 网页联机等战场出图并收到后续有效快照才启动试衣线程。保留一张 444 × 444 透明首帧，按 RGBA8 计算像素约占 0.75 MiB，显存和浏览器副本另计。20 秒后释放，命中后立即交付并释放。职业、甲种、品质、八槽、武器强化和角度必须相符。用户提前点开可以接管同一次绘制。
- 拖动时先显示已完成帧，再画最新角度。换装淘汰旧外观，关页丢弃迟到帧。一次按下只读一次拖动宽度，线程复用相同外观，跳过御剑使未使用的阴影贴图更新，保留三处触地阴影。装备面板完全遮挡战场时暂停重复绘制，照常推进联机和救援状态。
- 网页单机在暂停菜单或波间静止时用浏览器的空闲回调。小游戏优先加载已经需要的服装资源，仅在衣装分包已到本地、角色空闲、画质允许时分步准备。开包过早先显示原图集。流畅档、内存回退和资源失效保留原路径。没有增加模型或图集，没有调整断线门槛、存档键、攻击判定或数值。
- 顶点直接写入定长缓冲，法线按原索引顺序计算。网页仍为 384 渲染、444 输出，小游戏仍为 288 渲染。原光源、材质、描边、武器、服装挂点和纹理沿用公共版本。24 个三维网格部件的法线与 Three.js 通用实现逐字节相同。

## 同一基线的压力结果

使用 dev.16.0.37 最终归档与同基线局部接入 12 个文件的 dev.16.0.38 候选。固定波间休整，23 级御剑使，三套装备加混搭。四个不同账号同一临时房、真实本机服务与独立 SQLite，轮换两把武器。核对动作回执、服务端结算次数、最终穿戴、队友八槽、票据、页面异常。390 × 693 触控窗口、DPR 1、报告 2 个逻辑核心、主线程 4 倍耗时、Edge 软件 WebGL。四窗口模式在四席到齐后限速，等 750 毫秒再开始。单窗口模式在加入前限速，另三席由实际 PartyLink 客户端轮询和换装。每次往返拖动约 1.05 秒。

| 四个网页同时操作 | [优化前](../build/dev16/JV01-E02-R7-FAST/evidence/match37-web/summary.json) | [优化后](../build/dev16/JV01-E02-R7-FAST/evidence/match38-web/summary.json) |
| --- | ---: | ---: |
| 首次看到人物，中位 | 554 ms | 318 ms |
| 首次立体可用，中位 | 4,756 ms | 648 ms |
| 再开立体可用，中位 | 332 ms | 211 ms |
| 拖动期间人物提交帧数 | 119 | 309 |
| 相邻人物帧间隔 P95 | 320 ms | 87 ms |
| 最长停帧，含拖动首尾 | 1,782 ms | 116 ms |
| 实际换装结算 | 12 / 12 | 12 / 12 |

首开从触屏到人物画布提交，预热移到了此前的休整时间。相邻帧间隔只统计人物真实提交，包含首尾的等待另记。测量不涵盖屏幕实际扫描输出、网络下载和硬件功耗。表中为同一基线的完整轮次，前后分时运行。同机 CPU、图形与存储争用会改变结果，不能按比例推算真机提速。

- 最终基线双端同房单窗口模拟，微信首次立体由 [4,631](../build/dev16/JV01-E02-R7-FAST/evidence/match37-wx/summary.json) 降至 [1,334 ms](../build/dev16/JV01-E02-R7-FAST/evidence/match38-wx/summary.json)，抖音由 [1,395](../build/dev16/JV01-E02-R7-FAST/evidence/match37-tt/summary.json) 降至 [1,118 ms](../build/dev16/JV01-E02-R7-FAST/evidence/match38-tt/summary.json)。另一轮 [微信](../build/dev16/JV01-E02-R7-FAST/evidence/proof38-wx/summary.json)、[抖音](../build/dev16/JV01-E02-R7-FAST/evidence/proof38-tt/summary.json) 首次立体为 1,892 和 2,181 ms，说明单次首开有波动。流畅档首次分别为 14、31 ms，未创建试衣模型画面。该档记录里模型帧为零，最长等待字段不适用。单机旧档在菜单停留至少 2.6 秒的一次早期对照从 3,163 降至 917 ms，见[原始时间](../build/dev16/JV01-E02-R7-FAST/evidence/solo/metrics.json)。
- [候选复测](../build/dev16/JV01-E02-R7-FAST/evidence/proof38-web/summary.json)首次立体 317 ms，人物帧间隔 P95 为 105 ms，最长停帧 164 ms。较早的 [.34 基线](../build/dev16/JV01-E02-R7-FAST/evidence/v34-web/summary.json) 与 [该版最终优化](../build/dev16/JV01-E02-R7-FAST/evidence/pairAfter-web/summary.json) 也各完成 12 次，首次立体分别为 9,981、399 ms，最长停帧 951、630 ms。
- 未完成的轮次不计入上表。早期 .31 和 .34 的对照与中间候选都出现过 HTTP 409 席位过期。一个入房长任务达 5.1 秒，随后把预热移至战场和后续心跳就绪之后。一次并发构建期间的中间候选仍掉两席，原版重跑也有一席超时，详见 [final34](../build/dev16/JV01-E02-R7-FAST/evidence/final34-web/run.log) 和 [pairBefore](../build/dev16/JV01-E02-R7-FAST/evidence/pairBefore-web/run.log)。保留服务器 4.5 秒失效规则。跨进程长时间抢占、设备冻结、低内存回收仍有风险。
- [180 帧转身](../build/dev16/JV01-E02-R7-FAST/evidence/turns/frames.json)和 5 次卸装换回、资源释放重建检查通过。两档各 5 个角度 × 5 套装逐像素同机位对比。覆盖原剑、换装剑、混搭与冠饰、衣摆、发束。只对所测画面和挂点负责，不推断任意姿势下模型内部绝无相交。
- 未测物理低端安卓、iPhone、微信与抖音原生容器、四台真实手机、温控降频或广域网。波间压力测试没有同时叠加满屏首领、怪物和觉醒。 

## 正式整合和复测

[dev.16.0.38 发行版本](release_16_0_38.md) 从 .37 的最终归档 build/integration_16_0_37_jv05 局部接续。第一次接收后上游补充了 7 个文件，已作废原先 788 项结果，重新构建后 790 项串行、50 项专项通过。接收前后的原稿均保留。首领、地域怪、战斗节奏与密集伤害飘字沿用 .37。没有接入暂缓的 .36 预演。

**高频检查。** [四窗各六轮](../build/dev16/JV01-E02-R7-FAST/evidence/soak38-web/summary.json)共 24 笔结算，四个窗口各一条试衣线程，收图和释放分别为 392、407、398、369 张，合计 1,566 张。单席同时持有的已交付位图峰值为一张。这里统计的是显式交付和关闭，未测整机显存或系统回收。早期 repeat38 监听装在消费者之后，统计漏记已关闭的位图，已改为在线程创建时先监听并核对关闭后宽高归零。[held38](../build/dev16/JV01-E02-R7-FAST/evidence/held38-web/summary.json) 同机压力测试仍有两席超过时限，未计入通过样本。

**公共入口。** [网页首轮](../build/dev16/JV01-E02-R7-FAST/evidence/post38-web/summary.json)四席各 3 笔全部结算，转身都有新帧。二号席在关闭面板后发生 409，连续两次收到移动回执相隔 6,884 ms，其他三席只读到两位队友，该轮判失败。[分席记录](../build/dev16/JV01-E02-R7-FAST/evidence/post38-web/2.json)。同机多进程争用可拖长整个页面任务，不能仅凭这次记录确定根因。[四窗口重跑](../build/dev16/JV01-E02-R7-FAST/evidence/post38check-web/summary.json)保持相同的 4 倍限速和三轮换装，关页后延长观察至 6.2 秒。四席各保留原票据，12 笔全部结算，额外收到 58、53、57、55 次移动回执，全程最大相邻移动回执间隔 926 ms。首次立体中位数 1,270 ms，重开 111 ms，拖动帧间隔 P95 为 48 ms，最长停帧 96 ms。[一窗三客户端](../build/dev16/JV01-E02-R7-FAST/evidence/post38one-web/summary.json)在入房前就限速，四席各完成 6 笔结算，关页后主窗口继续收到 51 次回执。未调整服务端的 4.5 秒席位门槛。

[微信预览](../build/dev16/JV01-E02-R7-FAST/evidence/post38-wx/summary.json)与[抖音预览](../build/dev16/JV01-E02-R7-FAST/evidence/post38-tt/summary.json)各完成三轮，首次立体分别 1,375 和 1,636 ms，人物帧间隔 P95 分别 40 和 36 ms。流畅档 [微信](../build/dev16/JV01-E02-R7-FAST/evidence/post38-wxlow/summary.json) 27 ms、[抖音](../build/dev16/JV01-E02-R7-FAST/evidence/post38-ttlow/summary.json) 51 ms。[网页单机旧档](../build/dev16/JV01-E02-R7-FAST/evidence/post38-solo/metrics.json)首次 521 ms、重开 45 ms，测试在暂停菜单停留后开包。

**下载件。** [网页解压件四窗口](../build/dev16/JV01-E02-R7-FAST/evidence/zip38-web/summary.json)完成 8 笔，人物帧间隔 P95 76 ms，最长 102 ms。[小游戏四人包微信](../build/dev16/JV01-E02-R7-FAST/evidence/zip38-wx/summary.json)、[抖音](../build/dev16/JV01-E02-R7-FAST/evidence/zip38-tt/summary.json)分别完成 8 笔。启动的是包内服务、页面与数据逻辑，测试端造数、三名队友驱动来自同版本源码。微信与抖音平台提交包做文件和容量核对。测试均使用临时账号和库。

**复现。** 专用脚本位于 [JV01-E02-R7-FAST](../build/dev16/JV01-E02-R7-FAST/)。在该目录用新的输出名运行 `node suite.mjs ../../integration_16_0_38/ 新轮次 web/3/all wx/3 tt/3 wxlow/2 ttlow/2`。环境变量 COAST 设为 6200 时额外观察关闭后的 6.2 秒。汇总数据由 [metrics.json](art/jv01_e/fast_r7/metrics.json) 提供。
