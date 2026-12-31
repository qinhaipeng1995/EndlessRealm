# 无尽荒境项目执行规范

2026-12-31　WORLD-BOSS04-CLEAN 已按用户要求删除第四位首领 12 张旧原画、12 份对应生图副本及 1 张旧对照图。后续生图取[现行镶钻拱冠原画索引](docs/art/world_routes/boss4/prompts.md)中的 hero、forge、forms 和 poses。保留前三位首领、攻击物和小怪受击素材。

2026-12-31　WORLD-BOSS04-R2 用户要求将军披风、完整盖顶并镶钻的皇冠，参考伊丽莎白一世加冕肖像。[琥珀统领图鉴](docs/art/world_routes/boss4/index.html)现用镂空金拱、绒衬、宝石冠圈与披风，旧式头盔和金翼试稿均不再使用。按[受击预览](docs/art/world_routes/boss4/react/index.html)先看蜜橙果冻、青柠跳跳、石壳团子各六格，回放时序见 react/motion.js。 [原画、样片与提示词](docs/art/world_routes/boss4/prompts.md)及 build/world_routes/boss4/r2。仅美术预览，未做首领受击或接入游戏。

2026-12-31　WORLD-BOSS04 用户要求参考前三位首领设计第四位。[琥珀统领图鉴](docs/art/world_routes/boss4/index.html)借鉴 JV06 和琥珀近卫原画。沿用第四村技能表，首领名暂定，三路依次斜裂方锤、双柱锤、回纹圆锤，神魔圣由次序决定。[素材及提示词](docs/art/world_routes/boss4/prompts.md)和 build/world_routes/boss4 保存设计与核验。西南神化有四个关键动作，九种形态和穿透弹按方位分行、阶段分列。仅美术预览，不改游戏、地图或发行包。

2026-12-30　WORLD-ROUTES-R7 用户认可 R6 西南森林村画风并要求其余 17 村三阶段各有方向特色。新增 51 张独立竖屏原画，[十八村对照](docs/art/world_routes/villages/index.html)同时读取 R6 的三张，按地域、方位、次序和六种路线查阅。西南斜断、东北层叠、西北缠绕。取图见[原画索引及提示词](docs/art/world_routes/villages/prompts.md)，制作与核验见 build/world_routes/villages，离线包 World-Routes-R7.zip。村口图仅供评审，五屏战场仍用 R9 清单，不改正式游戏和公共包。

2026-12-30　WORLD-ROUTES-R6 用户批准先画同一座西南森林村的神化、魔化、圣化全景。三张 941 × 1672 竖屏[村口效果图](docs/art/world_routes/forest/index.html)以 06 溪桥衔接区和 fauna/grove 左上格为参考。保留左桥横路与斜断巨杉。六条路线按西南到达顺序打开对应原画。提示词在同目录 prompts.md，检查在 build/world_routes/forest。仅供美术评审，未改九格图、五屏战场、游戏或公共发行件。

2026-12-30　WORLD-ROUTES-R5 用户要求随怪物同步更新攻击物。冰晶水灵的定点冰爆和熔芯果冻的原地喷火见[攻击物对照](docs/art/world_routes/attacks.html)。两张透明九格图位于 docs/art/world_routes/impact，取图与时序见 impact.js。方向选行，挑战顺序选列，与 fauna 原画一致。[三路十八村](docs/art/world_routes/index.html)可切换命中效果。build/world_routes/impact/check.cjs 已核对六条路线、18 款攻击物及解压副本。仅美术预览，保留 R9、游戏与发行包。

2026-12-30　WORLD-ROUTES-R4 用户要求怪物都加 2～3 个微变化。接续 R3 的六村、三方向与三阶段，现行主稿取 [fauna](docs/art/world_routes/fauna/)，hamlet 保留为对照。按[怪物细节对照](docs/art/world_routes/fauna.html)与[对应表](docs/art/world_routes/handoff.md)核对局部特征。[场景素材图鉴](docs/art/world_routes/materials.html)与路线预览均使用新版。保留 R9 五屏战场、隐藏碰撞、正式游戏和旧包。制作和验证在 build/world_routes。

2026-12-30　WORLD-ROUTES-R3 用户要求从简洁小屋版增加 4～5 个同等简洁的元素，并删除元素过于复杂的旧稿。[三路十八村](docs/art/world_routes/index.html)现使用 [hamlet](docs/art/world_routes/hamlet/) 六张九格画。每村一组配景、怪物只改一个部位。R1 繁复稿及副本已清理，R2 单屋版保留为过程稿。后续村落取 hamlet，五屏战场仍取 R9 的 wide 图。保持阶段顺序神化、魔化、圣化。

2026-12-30　WORLD-ROUTES-R1 用户最终明确，A 西南、B 东北、C 西北只代表方位，转化由每轮次序决定，依次为神化、魔化、圣化。按[三路十八村](docs/art/world_routes/index.html)与[对应表](docs/art/world_routes/handoff.md)接续。六种路线共用原 R9 十八区，六张九格图共 54 个村庄及怪物概念场景。战场构图仍用原 wide 参考。本轮只做独立预览，未修改正式游戏、数值或发行包。制图与离线验证在 build/world_routes。

2026-12-30　WORLD-ART-R9 用户要求设置玩家看不见且不能挤进去的障碍空间。[五屏战场独立预览](docs/art/world_atlas/index.html)的单人和四人模式常开隐藏阻挡，不提供关闭碰撞或显示碰撞区域的操作。位置由 [collision.js](docs/art/world_atlas/collision.js) 和 [footways.js](docs/art/world_atlas/footways.js) 约束。32 × 16 逻辑像素脚底，逐列检查，异常落点纠正。已调整森林边缘与 02 区 3 号出怪口，重算 18 区四人集合范围。更改地形后按[交付说明](docs/art/world_atlas/handoff.md)重新扫描和烘焙，工具与验证见 build/world_atlas/r9，独立包 World-Art-R9.zip。未更改正式游戏、服务器或公共测试包。

2026-12-30　WORLD-ART-R8 用户要求修正拉伸、贴片感与过宽道路，每图至少四个出怪口。已在[独立预览](docs/art/world_atlas/index.html)将 87 件主障碍锁定原比例，引入局部接触影、坡脚与沿路收窄。保留四人空地及左右玩家路口。18 区各有两处上侧洞窟、两处下侧地穴。每地域共用 4 件洞口和 4 件坡脚，按区域错开。接续见[通路与出怪口](docs/art/world_atlas/relief.jpg)、[坐标](docs/art/world_atlas/parts/sites.json)和 [R8 说明](docs/art/world_atlas/handoff.md)。构图参考仍只取 battle-references.json 的 wideNN.png。验证与制作记录在 build/world_atlas/r8，独立包 World-Art-R8.zip。未改正式游戏和公共包。

2026-12-30　WORLD-ART-R7 用户要求先拆素材，再尽量避免重复。先将 17 张现有图集拆成 96 件，再用六境各自的 01 号分件作材质参考，补画 3 张图集并拆出 48 件。[完整分件库](build/world_atlas/r7/library/index.html)内的 12 件组合试稿未上图。18 区使用 [87 件独立障碍和 18 件前景](docs/art/world_atlas/parts/index.html)，按编号和内容去重。选用单件和落点见 [parts.json](docs/art/world_atlas/parts/parts.json)，地形与脚底通路见 [terrain.js](docs/art/world_atlas/terrain.js)。生图构图仍只用 [清单](docs/art/world_atlas/battle-references.json)内的五屏左进右出底图。继承 R6 路线与四人空地，R7 取代两张图集反复摆放的做法。拆分、选择、预览与检查在 build/world_atlas/r7。独立预览，未接入正式游戏或公共包。

2026-12-30　WORLD-ART-R6 用户在森林三图用蓝框示意大面积阻挡，再指定以单根六棱岩柱为造型参考。18 区独立设计地势，沿用五屏连续横移、左入右出。**战斗地图生图仅取 [清单](docs/art/world_atlas/battle-references.json) 中对应的 wideNN.png。** 单块主岩 single.png 和矮台 edge.png 独立绘制，狭长处以少量岩块相接，避免复杂堆叠。[地势](docs/art/world_atlas/terrain.jpg)和[路线](docs/art/world_atlas/relief.jpg)按 [terrain.js](docs/art/world_atlas/terrain.js) 中各区的 regions 布置。四人空地随道路放宽处选址，宽度至少一屏。R4 固定第 2、4 屏的方案和 R5 草案均已替换，旧 relief 图集和 mass 试稿不参与后续生图或交付。独立验证 build/world_atlas/r6，交付 World-Art-R6.zip。未接入正式游戏。

2026-12-30　WORLD-ART-R4 用户确认左进右出。旧版 18 幅战场、18 个衔接区的归档、解压文件、旧提示词和同图生成缓存已清除。五屏底图继续沿用 R3 左右路口。障碍设计以 R6 为准。

2026-12-30　WORLD-ART-R3 用户要求出入口与横向移动一致。以[新版全幅清单](docs/art/world_atlas/battle-references.json)为准，战场第 1 屏从左进，第 5 屏向右出，两端各一对灯和一段石路。上、下边缘连续封闭，第三屏不再画纵向通道。衔接区左边过桥回城，右边进战斗区。出入口方向与怪物的上下交替出场分开。已替换 18 幅战场及 18 个衔接区，更新关口、长屏、低画质、[跑图样片](docs/art/world_atlas/walk.mp4)和[五屏对照](docs/art/world_atlas/route.jpg)。R2 包已清除。独立美术预览，未改公共包。

2026-12-30　WORLD-ART-R2 用户确认“维持竖屏，5 屏左右无缝连成一张大地图，镜头跟随角色”，并要求直接删除此前宽度不够的地图。**战斗地图生图只从 [18 张五屏全幅清单](docs/art/world_atlas/battle-references.json)选底图**，文件为 docs/art/world_atlas/wideNN.png。在同一幅地面横移，标准构图 45∶16，9∶16 仅为玩家视口。历史单屏战斗图、旧副本和缓存已清理。01 为晨曦谷，06 与 toNN 为衔接区，views、thumb、角色与道具均不作战斗地图构图参考。旧 R1 或早期策划中的单屏战斗图要求已被本次口径覆盖。[五屏预览与世界图鉴](docs/art/world_atlas/index.html)及[交接](docs/art/world_atlas/handoff.md)独立于公共包，验证在 build/world_atlas。

2026-12-30　WORLD-PANO-R2 内置 imagegen 在原线路使用沙盘和五景总览成功生成[世界鸟瞰 R2](docs/art/world_panorama/world_r2.png)，已核对原图并更新[原画与沙盘对照页](docs/art/world_panorama/index.html)。详见[参考素材和提示词](docs/art/world_panorama/r2.md)。原 world.png 保留为 R1 沙盘。未切换线路，早前网络错误的具体原因未确认。未改动游戏、首批原稿和发行包。

2026-12-30　WORLD-PANO 用户“你出一个全地图的整体效果图我看下整体的，大概什么样，我可以看大概全景”。接续 WORLD-R1，已用项目 Three.js 完成[横版沙盘全景与三方向查看](docs/art/world_panorama/index.html)。晨曦谷与 18 区按规划摆放，海岸和地标位置为提案。构图源在 docs/art/world_panorama/terrain.js，构建与检查在 build/world_panorama。保留首批原稿、游戏与发行包。

2026-12-30　WORLD-R1 第一批概念稿仅保留[晨曦谷](docs/art/world_r1/01_dawn_valley.png)。战斗区接续 WORLD-ART-R2。

2026-12-26　JV08-CACHE-PUB 已接续 MAP01-PUB 发布 [dev.16.0.45 公共测试](docs/release_16_0_45.md)，发布占用解除。仅将 JV08-30/current35 的静态物件复用移入现行 CrowdFloor。保留原绘制节奏、画质、树冠遮挡、联机和存档逻辑。按 build/integration_16_0_45 的 input.json、source.json、touched.json 和 release.json 局部接续，previous 保留 .44 回滚副本。855 项串行、278 项专项、三端界面和双端模拟四席验证通过，未测手机真机。

2026-12-24　MAP01-PUB 已接续 JV07-RAGE-PUB 发布 [dev.16.0.44 公共测试](docs/release_16_0_44.md)，发布占用解除。用户“你合并到公共测试包里面”授权合入按等级换图、回营、跨区追击与个人地图收益。按 build/integration_16_0_44 的 input.json、touched.json、source.json 和 release.json 局部接续。previous 独立回滚，retired 留存迁入 music 分包的旧风声文件。保留 configs/mapProgress、shared/progress、脚底分区、追击交接、队员确认集合、个人收益余量和原存档键，保留血怒换装、毒池、联机、无广告位隐藏与六分包。846 项串行、259 项公共专项、354 个公共文件、四份包、28 份模拟旧档及双端四人房复核通过，双端主包各余 30,822 字节，未测真机。MAP01-D 旧补丁已接收，勿重复套用。

2026-12-24　MAP01-D 接用户“根据建议你来完成下，还有平衡下地图掉落收益”，确认低 1／2／3／4 档及以上按 80%／55%／35%／20% 结算。[等级换图、回营、追击与收益验收](docs/map01_play.md)及[三端实绘和试玩](docs/art/map01/play/index.html)已完成。基线 dev.16.0.43，隔离 build/dev16/MAP01/candidate，限副本 shared、configs、client、server、tools、tests、验证和构建、docs/art/map01、docs/map01*、docs/dev16.md、CHANGELOG.md 与本登记。846 项串行、双端四人房与三端预览通过，未测真机，未占公共发布。后续按 build/dev16/MAP01/delivery/manifest.json 和 docs/art/map01/play/map01.patch 局部核差。保留原档、队友自愿集合、脚底分区、六分包及风声迁移。双端主包各余 30,822 字节。

2026-12-24　MAP01 本会话负责用户提出的按等级切图、分级复活与边界卡怪分析。只读 dev.16.0.43，隔离 build/dev16/MAP01，限内存模拟、docs/art/map01、docs/map01*、docs/dev16.md、CHANGELOG.md 和本登记。[MAP01-01～03 R1 手机交互稿](docs/map01.html)与[复现和新旧规则](docs/map01.md)已由 MAP01-D 接续。保留横向边界 28 单位攻防错位和等级压缩测试受随机营地干扰的复现记录。

2026-12-24　JV07-RAGE-PUB 已接续 JV04-30-PUB 发布 [dev.16.0.43 公共测试](docs/release_16_0_43.md)，发布占用解除。用户“你可以合并到公共包里面”批准血怒战士三套八槽试玩并授权合包。[三端实测和队友视角](docs/art/jv07/pub_43/index.html)。按 build/integration_16_0_43 的 input.json、touched.json、source.json、release.json 局部接续，previous 独立备份。保留 client/rage、rageAtlas、jadeFitting、webJadeFit、wardrobeScene、试衣线程、mini/field、peers、wear、hd、fitting、tools/build-mini.mjs 和 subpackages.mjs，动作图和索引在 monsters，试衣资源在 music。保留 .42 毒池与怪潮、其他职业、流畅档、无广告位隐藏、六分包、原存档和联机。828 项串行、206 项公共专项、354 个公共文件、四份包与双端四人房模拟已复核，主包各余 1,120 字节，未测真机。

2026-12-24　GIT02 本会话负责从 47a23e3 同步至 dev.16.0.41 的游戏源码、资源、工具、测试、文档和 releases 下 39 个版本的三端发行件。用户指定宣发资料留在本地。验证目录 build/git-sync-47a23e3，不占公共发布，不纳入同步期间新增的 JV07-RAGE 预览和 JV04-30-PUB 候选。

2026-12-24　JV04-30-PUB 已接续 AD01-HIDE-PUB 发布 [dev.16.0.42 公共测试](docs/release_16_0_42.md)，发布占用解除。用户批准 JV04-P01 R2 及气泡、流动、消散动画，授权低端四人密集齐射 30 帧目标优化与验收后合包。[三端实绘和动画](docs/art/jv04/pool/r2_play/index.html)及[帧间隔复测](docs/jv04_perf30.md)可查。按 build/integration_16_0_42 内 input.json、touched.json、source.json、release.json 局部接续，previous 独立备份。保留 client/poisonArt、ranged、monsterArt、mini/crowdSprites、start、field、expedition 雨景、actors、main、双档 ranged.webp 与 tools/venom-cell、pack-jv04，保留前序 CrowdFloor、CrowdPace、无 ID 隐藏、联机、存档和六分包。勿重套 JV04-PERF 旧补丁。825 项串行、154 项公共专项、346 个公共文件和四份包已核对。双端主包各余 3,911 字节。公共四倍降速短测微信 29.43、抖音 29.38 FPS，仍有长帧，未测真机。

2026-12-24　AD01 归档迁回完成。用户“你放到D盘，C盘的清理掉”。15 个旧预览文件与 4 个独立验证包已按 SHA-256 校验后恢复至 D 盘原路径，见 build/dev16/AD01-HIDE/archived-*.json。C 盘对应归档和本次两处解包临时目录已清理。公共发行件和存档未改。

2026-12-24　JV07-RAGE 用户“先把血怒战士的三套装备和八槽换装完整做出来，注意美术效果，完成后测试下跑动、攻击和换装有没有穿模，给我看下实际效果。”只读 dev.16.0.41 与已有 Meshy 晨风样模。隔离 build/dev16/JV07-RAGE，限副本角色、装备、动作、试玩与测试，docs/art/jv07/rage、docs/jv07_rage* 及本登记。保留其他职业、原存档与发布包，不额外计费、不对外上传。[独立试玩](docs/art/jv07/rage/index.html)、[10 秒动作实绘](docs/art/jv07/rage/motion.webp)及[验证与变更](docs/jv07_rage.md)已完成。三套各八件，65,536 种附件状态、1,113 次动作采样、逐槽换回和手机尺寸交互已复核。骨架与附加件在独立页面加载时组装，未合入公共包。

2026-12-24　JV05-30-PUB 已接续 JV06-R2-PUB 发布 [dev.16.0.37 公共测试](docs/release_16_0_37.md)，发布占用解除，交接 JV01-FAST-PUB dev.16.0.38。用户“你再针对熔岩和龙骨地域四人联机怪物多的时候掉帧的问题优化下，尽量稳定在30帧，注意不要影响美术效果，优化完再测试下，没问题就合并到公共测试包里面。”[实绘](docs/jv05_perf30.html)与[压测](docs/jv05_perf30.md)已完成。最终归档 build/integration_16_0_37_jv05，按 input.json、touched.json 和 release.json 局部接续，previous 留作回滚。跳过暂缓 .36，旧 build/integration_16_0_37 含未发布预演，禁止回写。保留 client/crowd、mini/crowdFloor、mini/start 流畅四人密集 30 帧、contact 三队友五牌小标、impact 飘字避让、预警和 leaderEdge。后续 JV02、JV08 等请勿重复绘制流血牌或叠加帧率限制。保留各组增量、原存档、联机协议和六分包。783 项串行、142 项公共专项、344 个公共文件和四包通过。双端主包各余 106,316 字节。

2026-12-24　AD01-HIDE-PUB 已接续 JV03-30-PUB 发布 [dev.16.0.41 公共测试](docs/release_16_0_41.md)，发布占用解除。用户追加“没有广告id的时候，不显示广告”，覆盖旧 --ad-preview 模拟播放约定。按 build/integration_16_0_41 的 touched.json、input.json、release.json 局部接续。保留 client/mini/gifts、rewardVideo、start、preview 和 tools/build-mini 的双端独立 ID 与宿主能力判断，免费赠礼与换组、原存档、联机、.40 全量增量与六分包。以 client/web.ts 为网页入口，小游戏使用 --public-split --reuse。只读归档部分相同素材、说明、previous 和发行件使用 NTFS 硬链接，接续时复制到新目录后修改。两端主包各余 7,719 字节，818 项串行、95 项公共专项、三端解包与公共触控、346 个公共文件和四份下载件通过。旧临时预览及独立包的本机归档清单在 build/dev16/AD01-HIDE/archived-*.json。

2026-12-24　JV07-3D 对照用户所附 model_0.15.png、JV07 R1 与 JV02-01 R1 诊断立体试衣。用户“允许做一个 15 积分样模”，仅向 Meshy 提交血怒战士晨风重甲的单人参考图，仅一次带贴图生成。限 docs/art/jv07/fit_r2、docs/jv07_fit_r2*、build/dev16/JV07-PERF 内诊断与本登记。保留 R7 和原稿，未经另行批准不批量、不替换游戏、不新增计费。用户另已允许下载这一个 GLB 并检查。[单模对照与离线转身](docs/art/jv07/fit_r2/compare.html)已完成，共用 15 积分。单连通网格、无骨骼或动作，未接入游戏。

2026-12-24　JV03-30-PUB 已接续 JV02-30-PUB 发布 [dev.16.0.40 公共测试](docs/release_16_0_40.md)，发布占用解除，交接 AD01-HIDE dev.16.0.41。用户“你再针对低端手机四人联机，法师、元素术士和星界召唤师同时跑动、施法时的掉帧问题优化下，尽量稳定在30帧，注意不要影响美术效果，优化完再测试下，没问题就合并到公共测试包里面。”见[同帧画面与双端测量](docs/jv03_perf30.md)。从 build/integration_16_0_40 的 touched.json、input.json、release.json 局部接续。保留 client/castOrigin、mini/casterWear、四人步态、先画队友弹道、JV02 的 CrowdPace 与 CrowdFloor、JV07 混搭、.38 试衣、六分包和原存档。.36 仍暂缓，勿回写独立预演。双端主包各余 7,931 字节，旧文件保留在 previous。

2026-12-24　JV07-PERF 用户“你再模拟下低端手机四人联机，六个职业分别穿戴三套装备，频繁混搭、换武器和卸装，同时跑动和攻击，看下有没有卡顿、掉帧、穿模或者队友外观不同步的问题，有问题你直接优化下。”接续 dev.16.0.31，隔离 build/dev16/JV07-PERF，限副本穿戴绘制、职业挂点、外观同步与性能验证，独立构建、docs/art/jv07/perf、docs/jv07_perf* 及本登记。保留 JV02、JV03、JV08、AD01、PW03 等并行增量、原存档和联机规则，不占公共发布。[独立回放及四席实绘](docs/jv07_perf.md)已完成，87 项专项通过。流畅档补轻量职业动作，保留内存回退。长帧仍有波动，未合包。后续按 manifest.json 与当时的近战动作及分包核差。

2026-12-24　JV01-FAST-PUB 已接续 JV05-30-PUB 发布 [dev.16.0.38 公共测试](docs/release_16_0_38.md)，发布占用解除，交接 JV02-30-PUB dev.16.0.39。用户“你再针对首次打开装备加载慢和网页四人联机旋转人物卡顿的问题优化下，注意不要影响美术效果，优化完再测试下，没问题就合并到公共测试包里面。”[首开、转身与验收](docs/jade_fast.md)已完成。后续从 build/integration_16_0_38 按 touched.json、input.json、release.json 局部接续，保留 previous、client/partyFitting、fittingWorker、wardrobeScene、jadeFitting、main、gear.css、mini/fitting、bag、hd、start 的首帧预热、位图释放、图集回退与联机刷新，保留 JV05 密集战、原存档、联机门槛和六分包。790 项串行、81 项公共专项、344 个公共文件及四包核对通过。极端压力下仍有超时记录，重跑通过。两端主包各余 102,960 字节。

2026-12-24　JV02-30-PUB 已接续 JV01-FAST-PUB 发布 [dev.16.0.39 公共测试](docs/release_16_0_39.md)，发布占用解除，交接 JV03-30-PUB dev.16.0.40。用户批准 JV02-01～03 R1 并授权剑士与血怒战士四人跑攻、技能及低端档 30 帧目标优化与合包。[双端四席实绘](docs/art/jv02/perf30/index.html)与[帧间隔记录](docs/jv02_perf30.md)见报告。807 项串行、25 项公共专项、346 个公共文件、三份发行包与网页四人包复核通过。主包各余 11,696 字节。四倍降速仍有长帧，双端公共复测分别 29.1、28.3 FPS。后续从 build/integration_16_0_39 按 touched.json、input.json、merged.json 与 release.json 局部核差。保留六分包、原存档、四人协议和 heavyReady、blade_lite.webp 与双端资源打包、client/mini/bladeBatch、共用 CrowdPace 和 CrowdFloor 的底图分层、装备及飘字处理。保留 .37 最终归档与 .38 试衣，.36 暂缓。build/dev16/JV02-30 内旧稿只作诊断。

2026-12-24　JV08-30 / JV08-30-PUB 暂缓 用户“你再针对四人同时觉醒、怪物多的时候跑动卡顿的问题优化下，尽量稳定在30帧，注意不要影响美术效果，优化完再测试下，没问题就合并到公共测试包里面。”接续 JV08-PERF 与 dev.16.0.30，隔离 build/dev16/JV08-30，限副本四人跑动绘制、联机表现、测试、工具、双端与网页构建和 docs/art/jv08/perf30、docs/jv08_perf30*、版本记录及本登记。原登记 .36 暂缓，未占用发布。JV06-R2 完成后 JV05-30-PUB 可直接按 .35 最终归档接续其 .37，跳过 .36。JV08 此后按最新归档重新排队。保留各组专项、战斗规则、协议、存档和六分包。未交接前不占发布。 用户补充“我看里面有很多光圈这些特效不好，你按美术总监分析下再出效果图”。先在 docs/art/jv08/vfx 出图送审，限该目录与本登记。用户已选“B 修正版职业短尾 + C 震地预警（推荐）”，仅在本候选内接入两端职业、星兽、队友和震地预警绘制并复测。保留 JV06-R2 的其他招式、精英识别和交接顺序。四人同屏流血过密时复用 JV02-30 的五牌和小标绘法，client/contact.ts、main.ts、mini/field.ts 限三位队友传位避脸。JV02-30 后续合并时沿用同一套上限，保留其额外名牌避让，勿叠画。 [JV08-30-B+C 独立验收与实绘](docs/jv08_perf30.md)见 build/dev16/JV08-30/current35 及 artifacts.json，796 项通过。四倍压力下仍有明显长帧，未合公共包。后续以当前公共归档为准，不直接回写任何预演副本。

2026-12-24　JV04-PERF 接用户“你再模拟下低端手机四人联机，常见怪和远程怪大量出现，同时发射绿色种子、月牙和毒瓶的时候，看下有没有卡顿、掉帧、敌弹看不清或者毒池和攻击预警被技能特效遮挡的问题，有问题你直接优化下。”及“毒池你分析下，我看美术效果不好，你可以分析后出一个效果图”。接续 dev.16.0.30，只读最新公共入口，隔离 build/dev16/JV04-PERF，限副本普通与远程怪绘制、技能遮挡、弹体与预警、测试与独立构建、docs/art/jv04/pool、docs/jv04_perf* 和本登记。新毒池仅出图待审，保留既有数值、存档及其他 JV 专项，不占公共发布。[四人压力与遮挡复测](docs/jv04_perf.md)已完成独立优化和 78 项回归，保留长帧风险。复用 JV08-PERF 地表缓存，整合时去重。[JV04-P01 R2 改稿及对照](docs/jv04_perf.html)待审，未发布。

2026-12-24　JV03-PERF 用户“你再模拟下低端手机四人联机，法师、元素术士和星界召唤师同时跑动、施法，怪物多的时候看下有没有卡顿、掉帧、法术偏离杖头或者特效遮挡人物和怪物攻击预警的问题，有问题你直接优化下。”接续 dev.16.0.29，隔离 build/dev16/JV03-PERF。限副本法系角色、本人和队友施法表现、低端同屏开销与遮挡、专项验证和独立构建，另含 docs/jv03_perf*、docs/art/jv03/perf 和本登记。保留战斗判定、联机、存档、其他组性能专项与发布次序，不占公共发布。已在隔离版修正雷链与星弹起点、图层及同屏名牌，新增流畅档法系穿戴缓存、阴影和屏外绘制优化。见[实绘与测量](docs/jv03_perf.md)、[同帧对照](docs/art/jv03/perf/index.html)和 build/dev16/JV03-PERF 的 manifest.json、runtime.patch。保留 JV04 怪物、JV07 穿戴与 JV08 等后续增量。本轮为早期独立验证，后续按 JV03-30-PUB 合入 dev.16.0.40，请勿重复套用旧补丁。

2026-12-24　JV06-R2-PUB 已接续 UX17-PUB 发布 [dev.16.0.35 公共测试](docs/release_16_0_35.md)，发布占用解除，交接 JV08-30-PUB。用户批准 JV06-01～03 R1 与测试合包，接续“根据建议全部完成”。[实绘对照](docs/art/jv06/r2/public/index.html)及[四人同屏](docs/art/jv06/r2/public/crowd.html)已验证。按 build/integration_16_0_35 的 input.json、touched.json、release.json 局部接续。保留 leaderMotion、leaderCues、leaderArt、attackFx、contact、heading、eliteStrike、eliteArt、boss、actors、main、mini/field、mini/hud、手记避让、tests/jv06*、PW03、UX17、AD01 模拟视频、职业与穿戴、存档和六分包。775 项串行、134 项公共专项、344 个公共文件和四份下载包已核对，主包各余 111,927 字节。保留 previous，before-hud 是旧候选，不能用作接收基线。

2026-12-24　JV04-PUB 已接续 JV03-PUB 发布 [dev.16.0.30 公共测试](docs/release_16_0_30.md)，发布占用解除，交接 JV07-PUB。用户批准 [JV04-01～03 R1](docs/art/jv04/review.md) 并要求强化草地种子，授权开发、测试后合包。[三端实绘](docs/art/jv04/play/index.html)和[验收](docs/jv04.md)通过。按 build/integration_16_0_30 的 touched.json、input.json 和 release.json 局部接续。保留 client/monsterArt、actors、main、mini/field、mini/bestiary、ranged、poisonArt、creatures、creature_states、四格 jelly_faces、五列三行 ranged、分格烘焙保护和图集预算测试，保留前序职业、地域、首领、弱网、原存档与六分包。705 项串行、55 项公共专项、340 个文件、三份发行包、独立网页四人包与 8 组战斗画面复测通过。主包各余 69,497 字节。旧图仅存 previous 与 retired 备查。

2026-12-24　JV02-PERF 用户“你再模拟下低端手机四人联机，剑士和血怒战士同时跑动、攻击、释放技能，怪物多的时候看下有没有卡顿、掉帧、动作不自然或者特效遮挡的问题，有问题你直接优化下。”接续 dev.16.0.29，隔离 build/dev16/JV02-PERF。[四席对照](docs/art/jv02/perf/index.html)与[压测记录](docs/jv02_perf.md)已交付，独立候选待整合。限副本剑士与血怒战士跑攻、技能显示与同屏性能、测试、独立构建、docs/jv02_perf*、docs/art/jv02/perf 和本登记。按 manifest30.json 对照 runtime30.patch 局部接收，保留 JV04 远程怪与地域信号、JV07 装备、JV03/05/08 性能专项、其他组改动、存档与组队超时。保留客户端插值步相、可选 heavyReady 显示、名牌避让与流血层数上限。限速仍有长帧，未做真机承诺，不占公共发布。

2026-12-24　JV01-E02-R7-LOW 御剑使会话接用户“你模拟下低端手机四人联机，频繁打开装备、换装和旋转人物，看下会不会卡顿、穿模或者显示异常，有问题你直接优化下。”只读公共入口及 JV07、PW03，接续已接收三套立体试衣的 probe29 独立快照。隔离 build/dev16/JV01-E02-R7-LOW，限副本人物换装渲染和调度、模拟、工具与测试、独立构建及 docs/art/jv01_e/low_r7、docs/jade_low*、专项变更与本登记。已完成[独立修复与验证](docs/jade_low.md)及[转身和窗口实绘](docs/art/jv01_e/low_r7/index.html)。[七文件局部差异](build/dev16/JV01-E02-R7-LOW/delivery/runtime.patch)已在 .31 副本核对可应用，保留过载失败与复测。42 项专项通过。未切换公共包，保留 JV07、PW02/03、其他并行分工、六分包、联机规则、存档及战斗数值。

2026-12-24　JV03-PUB 已接续 JV02-PUB 发布 [dev.16.0.29 公共测试](docs/release_16_0_29.md)，发布占用解除，交接 JV04-PUB。用户批准 [JV03-01～03 R1](docs/art/jv03/review.md) 并授权测试通过后合包。[三端运行与试衣](docs/art/jv03/play/index.html)和[验收记录](docs/jv03.md)可查。从 build/integration_16_0_29 的 touched.json、input.json、release.json 局部接续，保留 client/casters.ts 的 444 坐标职业挂点、英雄分包 mage_397f408fe1cc517e.webp 与基础档 mage.webp、星兽避让、R7、JV02、弱网、首领、地域怪、六分包和原存档。保留 previous、retired，勿恢复旧法师图集。698 项串行、42 项公共专项、三端操作、四职业混装联机、340 份公共构建文件和三包复核通过。主包各余 41,395 字节。

2026-12-24　JV08-PERF 用户“你再模拟下低端手机四人联机同时觉醒，怪物多的时候看下会不会卡顿，特效会不会挡住人物和怪物的攻击预警，有问题你直接优化下。”接续 dev.16.0.27 初测与 dev.16.0.29 归档核差，隔离 build/dev16/JV08-PERF，限副本四人觉醒、角色遮挡与预警绘制、专项测试、构建、docs/art/jv08/perf、docs/jv08_perf*、版本记录和本登记。不占公共发布，保留战斗、联机、存档、六分包、JV05-PERF 地域怪专项以及 JV02～07 后续发布。 [独立结果](docs/jv08_perf.md)与[同帧对照](docs/art/jv08/perf/index.html)已完成。103 项专项与双端四席操作通过，双端跑动间隔 P95 有回升，真机待测。按 build/dev16/JV08-PERF/touched.json、runtime.patch 与 verification.patch 局部接续。dev.16.0.30 只读合并检查通过，未发布。

2026-12-24　JV05-PERF 用户“你模拟下四人联机，六个地域的怪物大量出现的时候，看下有没有卡顿、掉帧或者技能预警看不清的问题，有问题你直接解决下。”已在 build/dev16/JV05-PERF 完成[四人怪潮实测与修复](docs/jv05_perf.md)及[画面对照](docs/jv05_perf.html)。dev.16.0.27 初测，已接续 dev.16.0.30 的远程弹体与侧身动作，独立副本 compat30、runtime30.patch 和 source30.json 供后续局部整合。保留各组并行发布、原战斗数值、联机、存档、六分包，不占公共发布。仅限专项副本、docs/jv05_perf*、docs/art/jv05/perf 及本登记。

2026-12-24　JV01-E02-R7-SUIT 御剑使会话单独负责。接用户“根据建议继续”对照已批 JV07-01～03 R1，已复核御剑使三套装备的立体轮廓、八槽挂点、换剑与卸装，完成独立适配、手机实绘和转身试玩。只读 .24 和 JV07 副本，隔离 build/dev16/JV01-E02-R7-SUIT，限该目录、docs/art/jv01_e/suit_r7、docs/jade_battle.md、专项记录及本登记。交接 JV07-PUB，[单文件适配](build/dev16/JV01-E02-R7-SUIT/delivery/jadeFitting.ts)对应 JV07/fit/client/jadeFitting.ts 的 6010c7c6 原底，见同目录 hashes.json。[转身试穿](build/dev16/JV01-E02-R7-SUIT/try.html)与双端实测通过。[实绘与记录](docs/art/jv01_e/suit_r7/index.html)已交付，[核对](build/dev16/JV01-E02-R7-SUIT/delivery/receipt.json) JV07/fit 和 JV07/probe29 已接收 574e4e99，不重复套用。待 JV07-PUB .31 整合。不跨组改写或单独占用公共发布。不改玩法、存档、联机，不使用 Meshy。

2026-12-24　UX17-PUB 已接续 PW03-PUB 发布 [dev.16.0.34 公共测试](docs/release_16_0_34.md)，发布占用解除，交接 JV06-R2 dev.16.0.35。用户“可以，你把UX17-01～06 R1全部合并到公共测试包里面，合并完再测试下。”批准 [UX17-01～06 R1 及续战修复](docs/ux17.md) 与公共整合。[运行对照及试玩](docs/ux17_public.html)、760 项串行、119 项公共专项、344 个公共文件、三份 ZIP 与网页四人包、两端及解压四窗口复测通过。接续 build/integration_16_0_34，按 touched.json、input.json、release.json 局部核差。保留 client/mini/expedition、expeditionTrial、adventureWeb、shared/expedition、首领续战、受击合字、集合服务时钟、前后台旧帧隔离、PW03、AD01 与六职业，保留 tools/compact-keys.mjs、原存档和六分包。首领图集第一排为果冻王、石壳长老、星芒女王，后续首领调整同步核对亮相、图册与练习。双端主包各余 119,528 字节，previous 保留。

2026-12-24　PW03-PUB 已接续 AD01-PUB 发布 [dev.16.0.33 公共测试](docs/release_16_0_33.md)，发布占用解除，交接 UX17-PUB。用户“你把这次四人联机的修复合并到公共测试包里面，合并完再测试下。”授权[四人联机修复](docs/pw03.md)。后续从 build/integration_16_0_33 按 input.json、touched.json、release.json 局部合入。保留 partyLink 的 suspend、resume、networkRestored 和过期回调隔离，main.ts 的缓存恢复、mini/start.ts 的隐藏与恢复帧、mini/host.ts 与 preview.html 的网络通知、tests/pw03* 和 pw02-weak 的离房等待。保留 PW01/02、各 JV、AD01 奖励中断与 --ad-preview、六分包、原存档及 4.5 秒过期后手动重连。主包各余 46,419 字节。747 项串行、113 项公共专项、344 个公共文件、三份发行包与网页四人包已核对，长测与复测边界见发布记录。

2026-12-24　AD01-PUB 已接续 JV07-PUB 发布 [dev.16.0.32 公共测试](docs/release_16_0_32.md)，发布占用解除，交接 PW03-PUB。用户批准 [AD01-01～06 R1](docs/ad01.md) 全部效果、奖励和次数，授权验收后合包。[三端对照](docs/ad01_play.html)与[验收记录](docs/ad01_acceptance.md)可用。后续从 build/integration_16_0_32 按 input.json、touched.json、release.json 局部接续。请保留原存档键、六分包、共享八次、联机隔离、`guide/assets/gifts.webp`、client/mini/start.ts 与 main.ts 接线、AD01-HIDE 无 ID 隐藏规则和全部前序改动。公共主包各余 47,359 字节，743 项串行及 204 项公共专项通过。

2026-12-24　AD01 [AD01-01～06 R1 手机稿](docs/ad01.html)及[奖励和次数](docs/ad01.md)已经用户全部批准，开发与公共整合登记见 AD01-D / AD01-PUB。用户已追加无 ID 不展示广告，模拟视频仅为历史验收记录。

2026-12-24　PW03 [独立长测和修复](docs/pw03.md)接续 dev.16.0.23，已随 [dev.16.0.33](docs/release_16_0_33.md) 发布。build/dev16/PW03/candidate 和原始补丁仅作独立验收记录。合并已接入 AD01 的后台逻辑，后续接续 build/integration_16_0_33。

2026-12-24　JV07-PUB 已接续 JV04-PUB 发布 [dev.16.0.31 公共测试](docs/release_16_0_31.md)，发布占用解除，交接 AD01-PUB。用户批准 [JV07-01～03 R1](docs/art/jv07/review.md) 与开发、测试后合包。后续从 build/integration_16_0_31 按 touched.json、input.json、release.json 局部核差。保留 client/costume.ts、wearRole、jadeFitting 的 R7-SUIT 精修、职业挂点和试衣、client/mini/start.ts 与 hd.ts 的穿戴按需加载、两档 cloth_fit、wardrobe 分包及 tools/subpackages.mjs。沿用原存档、联机协议、六分包与 4399 服务。已通过 720 项串行、52 项公共专项、342 个公共文件、三份发行包、网页四人包与双端四人房复核，主包各余 69,406 字节。

2026-12-24　JV03-PUB 按用户批准 JV03-01～03 R1 及测试后合包指令，排在 JV02-PUB dev.16.0.28 之后登记 dev.16.0.29。限 JV03-D、build/integration_16_0_29、版本记录、双端网页与三份发行包。前序交接前仅独立候选。保留 PW02、R7 试衣、JV08、JV06、JV05、JV02 及其他组增量。JV03 替换两档 mage 图集，client/casters.ts 的 drawCaster 返回 444 坐标八槽挂点，供 JV07 接续。

2026-12-24　JV02-PUB 已接续 JV05-PUB 发布 [dev.16.0.28 公共测试](docs/release_16_0_28.md)，发布占用解除，交接 JV03-PUB。用户批准 JV02-01～03 R1、验收后合包。[三端运行对照](docs/art/jv02/play/index.html)、692 项全量、125 项公共专项、340 个公共文件、三包及网页四人包复核通过。后续从 build/integration_16_0_28 按 touched.json、input.json、release.json 局部接续。保留 client/vanguard*、guide 分包 vanguard_4700973ff4eea5d1.webp、职业头像、图集试衣与战斗挂点、R7、JV05、JV06、JV08、PW02、六分包和 previous。网页四人包在 build/jv02。立体装具由 JV07 接续。

2026-12-24　JV05-PUB 已接续 JV06-PUB 发布 [dev.16.0.27 公共测试](docs/release_16_0_27.md)，发布占用解除，交接 JV02-PUB。用户批准 JV05-01～03 R1、验收后合包。[六地域怪与双档实绘](docs/jv05.html)、684 项串行、113 项公共专项、338 个公共文件、52 张战斗画面、三包及网页四人包核对通过。后续从 build/integration_16_0_27 按 touched.json、input.json、release.json 局部核差，网页四人包在 build/jv05。保留 region_forms 七行四列、tools/bake-jv05.mjs 双档采样、地域图鉴与两冲提示、首领精英、星兽、R7、PW02、原存档、六分包与 previous、retired。

2026-12-24　UX17-D 由远征手记会话负责。用户“根据建议你全部完成”接续[UX17-01～06 R1](docs/ux17.md)全部画面、交互和稿内参数，[六组实绘和试玩](docs/ux17_play.html)及[独立验收](docs/ux17_acceptance.md)已完成，待整合。接续 dev.16.0.22、PW02 三文件和 UX17-FIX，隔离 build/dev16/UX17，限副本 shared、client、server、configs、tools、tests、构建和试玩，及 docs/art/ux17/play、docs/ux17*、docs/dev16.md、CHANGELOG.md 与本登记。保留其他候选、六分包、原存档键、战斗数值、组队规则，不占公共发布。 以 dev.16.0.23 核对 build/dev16/UX17/candidate 的 manifest.json 和 runtime.patch，续战修复已包含。保留 JV 系列各专项，后续仅局部合入。

2026-12-24　JV06-PUB 已接续 JV08-PUB 发布 [dev.16.0.26 公共测试](docs/release_16_0_26.md)，发布占用解除，交接 JV05-PUB。用户批准 JV06-01～03 R1、验收后合包。[三端画面与回退](docs/jv06.html)、675 项串行、公共专项、338 项公共文件、三包及网页四人包核对通过。后续按 build/integration_16_0_26 的 touched.json、input.json、release.json 局部核差。保留 client/leaderArt.ts、bosses 三列两行、boss_states 九格、eliteArt、预警前景边线、guideDrill 与图鉴、星兽、御剑使 R7 试衣、PW02、原存档、六分包和 previous、retired。

2026-12-24　JV08-PUB 已接续 JV01-E02-R7-BAG-PUB 发布 [dev.16.0.25 公共测试](docs/release_16_0_25.md)，发布占用解除，交接 JV06-PUB。用户“可以，你就按JV08-01～03 R1的效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准 [JV08-01～03 R1](docs/art/jv08/review.md)。[三端实绘](docs/art/jv08/public/index.html)与[四职业试玩](build/integration_16_0_25/build/jv08/play/index.html)可用。后续从 build/integration_16_0_25 的 touched.json、input.json、release.json 局部接续。保留 client/astral.ts、mini/hd.ts、mini/field.ts、actors、eliteStrike、英雄分包 astral_a789b454f0a5907c.webp、tools/subpackages.mjs、tests/mini-ui.mjs 的 R7 试衣读取、PW02、原存档和六分包。网页四人 ZIP 需含 client/assets/astral.webp。双端主包各余 14,187 字节。669 项串行、84 项公共专项、21 组画面、338 个公共文件、三份发行包和网页四人下载件通过。上一版备份在 previous。

2026-12-24　JV01-E02-R7-BAG-PUB 已接续 PW02-PUB 发布 [dev.16.0.24 公共测试](docs/release_16_0_24.md)，发布占用解除，交接 JV08-PUB。用户“添加到公共包里面，再继续根据建议优化”授权 [R7 装备试衣](docs/art/jv01_e/fit_r7/index.html)。接续 build/integration_16_0_24 中 input.json、touched.json、release.json 局部核差，保留 previous、R7 战斗、御剑使试衣基模与职业传递、网页线程、双份 jade_idle.webp、衣橱分包 jade-fit.json 和 jade-skin.webp、tools/fit-shaders.mjs 及构建接线。保留 PW02、原存档、联机与六分包。主包各余 17,978 字节。JV07 接续御剑使基模和八槽预览。

2026-12-24　PW02-PUB 已接续 dev.16.0.22 发布 [dev.16.0.23 公共测试](docs/release_16_0_23.md)，发布占用解除，交接 JV01-E02-R7-BAG-PUB。用户“添加到公共包里面”授权 [PW02](docs/pw02.md)。后续从 build/integration_16_0_23 按 touched.json、input.json、release.json 局部接续。保留 client/partyLink.ts 的一次只读心跳、异常响应重试与 409 手动重连，main.ts、gearPanel.ts 的重开刷新及 tests/pw02*，PW01 试衣线程、R7、client/web.ts 构建入口、六分包、原存档与服务地址。received.json 为本次已接收的八份源码及测试，不要覆盖后续接线。双端主包各余 13,756 字节。654 项串行、109 项公共专项、330 个公共文件、三份发行包和网页四人下载件复测通过。

2026-12-24　JV07-D 六职业八槽换装。用户“JV07-01～03 R1 全部通过”“可以，你就按JV07-01～03 R1的效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准[本组 R1](docs/art/jv07/review.md)和验收后公共整合。已随 [dev.16.0.31](docs/release_16_0_31.md) 发布，[原稿与实绘](docs/jv07.html)包含三套六职业、混搭、转身、卸装及战斗分帧。build/dev16/JV07 是早期候选，后续仅按 JV07-PUB 最新归档接续。

2026-12-24　JV05-D 六地域怪。用户“可以，JV05-01～03 R1 全部通过，你按效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准[本组 R1](docs/art/jv05/review.md)及验收后整合。已从 build/dev16/JV05 独立验证，接续 dev.16.0.26 合入 dev.16.0.27，见 [JV05](docs/jv05.md)。未改战斗数值、联机和存档，未使用 Meshy。

2026-12-24　JV03-D 法师与两位转职。用户“可以，JV03-01～03 R1 全部通过，你按效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准[本组 R1](docs/art/jv03/review.md)及验收后整合。隔离 build/dev16/JV03 接续 dev.16.0.22，限三位法系角色绘制、动作、法术起点与穿戴适配、资源与分包、工具、测试与构建、docs/art/jv03、docs/jv03* 和本登记。发布前登记独占，按最新归档局部核差。保留并行组、PW02、UX17、御剑使 R7、六分包、数值、联机和存档，不使用 Meshy。

2026-12-24　JV06-D 三首领与精英预警。用户“可以，JV06-01～03 R1 全部通过，你按效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准[本组 R1](docs/art/jv06/review.md)及验收后整合。隔离 build/dev16/JV06，接续 dev.16.0.22，限首领与精英视觉、预警、图鉴、双档素材、相关工具、测试与构建、docs/art/jv06、docs/jv06* 和本登记。[三端实绘](docs/jv06.html)和[接入说明](docs/jv06.md)已完成。接续 .25 候选的 build/integration_16_0_26 已完成 675 项串行与三包核差，后续 JV05 可只读 touched.json、input.json、release.json 做准备。切换及交接以 JV06-PUB 为准。保留 JV02、JV04、PW02、UX17、御剑使 R7、六分包、原判定、联机和存档，不使用 Meshy。

2026-12-24　JV08-D [星兽与四职业觉醒 R1](docs/art/jv08/review.md) 已完成独立验收，随 JV08-PUB 在 dev.16.0.25 发布。build/dev16/JV08 保留接续 .22 的独立稿，后续按 build/integration_16_0_25 接续，勿用早期副本覆盖 PW02 或 R7 试衣。

2026-12-24　JV04-D 常见怪与远程怪。用户“可以，JV04-01～03 R1 全部按效果图来开发，注意美术效果，绿色种子在草地上再明显一点，完成后测试下，没问题就合并到公共测试包里面。”批准[本组 R1](docs/art/jv04/review.md)及验收后整合。隔离 build/dev16/JV04 接续 dev.16.0.22，仅涉及普通九怪、远程弹体和毒区表现，双档素材、图鉴、验证及相关工具、docs/art/jv04、docs/jv04* 和本登记。发布前核对最新归档、登记独占，按局部差异接续其他发布，保留 JV02 等并行分工、PW02、UX17、R7、数值、联机、存档与六分包。不使用 Meshy。[独立验收](docs/jv04.md)通过，658 项串行复跑、28 项相关专项、双端和网页[运行对照](docs/art/jv04/play/index.html)可核。按 manifest.json 的 29 项与 runtime.patch 局部接续，已随 JV04-PUB 合入 dev.16.0.30。

2026-12-23　JV02-D 剑士与血怒战士。用户“可以，JV02-01～03 R1 全部通过，你按效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准[本组全部 R1](docs/art/jv02/review.md)及验收后发布。本会话隔离 build/dev16/JV02，接续 dev.16.0.22，限副本角色绘制、动画、穿戴挂点、资源与分包、相关测试与构建、docs/art/jv02、docs/jv02* 及本登记。整合前按最新发布归档局部核差，保留 PW02、UX17、R7 和其他组分工，不使用 Meshy，不改存档、数值和联机规则。

2026-12-23　JV3D 美术统筹。用户“还有哪些需要完成的，你梳理下，总结后可以安排多个新聊天来完成，优先让他们出效果图，看过没有问题再开发”。接续 dev.16.0.22，仅视觉方案送审。统筹负责 docs/jv3d_review.md、docs/jv3d_review.html、docs/dev16.md、CHANGELOG.md 与本登记。七个同号独立聊天各负责一组，JV02 剑士与血怒战士、JV03 法师与两位转职、JV04 常见与远程怪、JV05 六地域怪、JV06 首领与精英、JV07 三套八槽职业适配、JV08 召唤与觉醒。隔离目录依次为 docs/art/jv02、jv03、jv04、jv05、jv06、jv07、jv08（均在 docs/art 下），各组仅写自己目录内的图稿和说明，登记、总表及变更记录由统筹统一维护。按[分工与验收](docs/jv3d_review.md)交付。图号逐组待审，不改代码、模型、运行素材、构建、存档或公共包，不消耗 Meshy 积分。保留 JV01-E02-R7-BAG、PW02、UX17 等已有分工。

2026-12-23　PW02 四人弱网穿戴、换装和重连在 build/dev16/PW02 [独立验收通过](docs/pw02.md)，已随 dev.16.0.23 发布。保留 2.5 秒请求与 4.5 秒席位门槛、手动重连、装备规则、存档和 PW01。

2026-12-23　UX17 由本会话接续用户“根据建议帮我完成”。只读 dev.16.0.22，按已批准的 UX16-04 R1 与 WR01 修复同一首领续战战报，隔离 build/dev16/UX17-FIX 限副本 shared、server/party.mjs、tests、构建、工具和验证。UX17-01～06 R1 与手册入口已完成[手机交互送审](docs/ux17.html)与[验证](docs/ux17.md)，待审，限 docs/art/ux17、docs/ux17*、docs/dev16.md、CHANGELOG.md 与本登记。新界面和规则未经审图不接入，不更改公共构建、存档或其他候选。UX16-04 续战统计修复已通过独立验收待整合。后续只取 build/dev16/UX17-FIX/candidate 的 runtime.patch 并核对 manifest.json，保留 PW02、JV3D、御剑使 R7 和六分包。

2026-12-23　JV01-E02-R7-BAG 御剑使会话单独负责。用户“我看装备里面的那个人物为什么不是我们最新的精修过的，你分析下”要求排查试衣人物差异。只读 dev.16.0.22 网页、双端、R7 原稿及试衣代码。[三端对照](build/dev16/JV01-E02-R7-BAG/index.html)已完成，立体与图集均沿用通用剑士。隔离 build/dev16/JV01-E02-R7-BAG，限该目录内诊断脚本、实测画面和本登记。仅分析，不改运行代码、存档或公共包，不占发布。

2026-12-23　PW01-PUB 用户“可以，你把四人联机背包穿戴超时的修复合并到公共测试包里面，合并完再测试下。”批准 [PW01](docs/pw01.md)。已由 UX16-PUB 随 dev.16.0.21 正式切换，本会话在 build/dev16/PW01/public 完成公共入口、网页四人下载件、小游戏双端模拟、46 项专项和三份包复核。不另占发布。保留 client/web.ts、client/partyFitting.ts、client/fittingWorker.ts 及背包接线，用 npm run build 生成原 client/play.js。保留 4.5 秒断线门槛与原存档。

2026-12-23　JV01-E02-R7-PUB 已接续 UX16-PUB 发布 [dev.16.0.22 公共测试](docs/release_16_0_22.md)，发布占用解除。用户“可以，你把御剑使R7合并到公共测试包里面，合并完再测试下。”批准 [R7-01～06](docs/jade_battle.md) 及合包复测。[双端跑攻实测与试玩](docs/art/jv01_e/pub_r7/index.html)已通过。后续从 build/integration_16_0_22 按 touched.json、input.json、release.json 局部接续，保留 client/jade*、actors、careerArt、mini/field、jade_224e926c964fff58.webp、tools/subpackages.mjs、PW01 和 client/web.ts 入口、冒险手册、六分包、原存档及 4399 服务。保留 previous 和 retired，勿将旧图集放回英雄分包。主包各余 14,388 字节，651 项串行、40 项公共专项、330 个公共文件、三份 ZIP 与双端四人房复测通过。

2026-12-23　WR01-PUB 已接续 JC01-PUB 发布 [dev.16.0.20 公共测试](docs/release_16_0_20.md)，发布占用解除，交接 UX16-D。用户“可以，你按这个效果图来开发，呼吸光效和消散效果也加上，完成后测试下，没问题就把营地和死亡重打波次一起合并到公共测试包里面”批准 [WR01-S R1 与营地 B、回营再战](docs/wr01_public.html)。后续接续 build/integration_16_0_20 的 touched.json、input.json 和 release.json 局部整合。保留 shared/retry.ts、战区与联机隔离、营地半径 112、出营 8 秒保护、client/protection.ts、campArt、转职、选卡、倍速、tools/compact-shaders.mjs 无损词典、六分包和原存档键。主包各余 16,718 字节。638 项串行、99 项公共专项、三端实绘、四人联机和三包复核通过。

2026-12-23　PW01 [网页四人试衣阻塞修复](docs/pw01.md)已在 build/dev16/PW01/web20 独立验收并随 dev.16.0.21 发布。build/dev16/PW01/current 下 runtime.patch 和 verification.patch 仅保留作早期记录，勿重复套用。

2026-12-23　WR01-S R1 由本会话接续用户“你可以出一个保护罩效果图”。只读 WR01 独立候选与运行截图，隔离 docs/art/wr01/shield，限该目录、docs/wr01_shield*、docs/dev16.md、CHANGELOG.md 和本登记。只做出营保护、临近结束与预警避让的手机效果图，未审不接入游戏，不改存档和公共包。

2026-12-23　UX16-PUB 已接续 WR01-PUB 发布 [dev.16.0.21 公共测试](docs/release_16_0_21.md)，发布占用解除，交接 JV01-E02-R7-PUB。用户“可以，UX16-01～04 R1 全部按效果图来开发，注意美术效果，完成后测试下，没问题就合并到公共测试包里面。”批准 [UX16-01～04 R1](docs/ux16.md) 及验收后公共发布，见[运行实绘](docs/ux16_play.html)。后续从 build/integration_16_0_21 按 touched.json、input.json 和 release.json 局部接续。保留 client/mini/journal、spoils、背包筛选、shared/journal、server/realms 个人战报与重连、PW01 九项增量及 client/web.ts 网页入口（npm run build）、tools/compact-shaders.mjs 扩展词典、六分包和原存档。received.json 只用于本次接收 .20 后已有的 PW01 九项，不要作为 .22 输入覆盖当前源码。双端主包各余 17,674 字节。648 项串行、122 项公共专项、三端实绘与三包复核通过。

2026-12-23　JC01-PUB 已接续 SC01-PUB 发布 [dev.16.0.19 公共测试](docs/release_16_0_19.md)，发布占用解除，交接 WR01-PUB。用户“可以，你按这个效果图来开发，完成后测试下，没问题就合并到公共测试包里面”批准 [JC01-01 R1](docs/jc01.md)。后续接续 build/integration_16_0_19，保留星翼转职、双端 jade_wings.webp、网页 client/assets 路径、构建着色器空白精简、SC01、SP01、原存档键与六分包。主包各余 4,207 字节。

2026-12-23　JV01-E02 R7 由本次接手御剑使的会话单独负责。用户“根据建议这些你全部完成”授权独立精修神态、马尾、蓄力剑角与脚底接触。[R7-01～06 审稿与试玩](docs/art/jv01_e/charge_r7/index.html)已批准，已随 dev.16.0.22 发布。只读原稿、R5、R6 和已交接公共归档，范围限 build/dev16/JV01-E02-R7、docs/art/jv01_e/charge_r7、tools/jade/charge/r7、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md 和本登记。试玩基于 dev.16.0.17，后续仅按最新归档核差，勿回写试玩代码。正式接续见 JV01-E02-R7-PUB。

2026-12-23　JC01 R1 由转职入口会话负责。用户要求分析战场「转职」按钮并重新设计。只读所附 dev.16.0.14 截图、dev.16.0.17 与 SC01 已批选卡布局，隔离 docs/art/jc01，限该目录、docs/jc01*、docs/dev16.md、CHANGELOG.md 和本登记。[JC01-01 R1 星翼徽章](docs/jc01.html)已批准，已随 dev.16.0.19 发布。

2026-12-23　SC01-PUB 已接续 dev.16.0.17 发布 [dev.16.0.18 公共测试](docs/release_16_0_18.md)，发布占用解除，交接 JC01-PUB。用户“你合并到公共包里面”授权 [SC01-01 R1](docs/sc01.md)。后续接续 build/integration_16_0_18，保留 client/skillChoice.ts、skillPanel.ts、mini/hud.ts、start.ts、双端 skill_badges.webp 和缺图回退、倍速、原存档键及六分包。主包各余 1,427 字节。

2026-12-23　SP01-R2-PUB 已接续 dev.16.0.16 发布 [dev.16.0.17 公共测试](docs/release_16_0_17.md)，公共发布占用解除，交接 SC01-PUB。用户确认 [SP01-01 R2](docs/sp01_r2.md) 及 R1 功能，授权合包与发布后复测。后续接续 build/integration_16_0_17，保留 client/speedBook.ts、client/assets/speed_book.webp、tools/bake-speed.mjs、client/battleSpeed.ts、mini/speed.ts、start、main、冒险标题、提示与受击时钟、index.html、tests/sp01*、好友房锁定 1× 和原存档。战斗 2×、3× 仍向 Battle.step 传入实际拾取时间，保留 EQ06 的 90 秒回收与首剑例外、前序战斗、六分包和 4399 服务。

2026-12-23　EB04-PUB 已接续 dev.16.0.15 发布 [dev.16.0.16 公共测试](docs/release_16_0_16.md)，发布占用解除，交接 SP01-R2-PUB。用户「你合并到公共包里面」授权[石桥接岸修复](docs/eb04.html)。**最终归档 build/integration_16_0_16_eb04**，保留 client/bridges.ts、tests/eb03-bridge.test.mjs、tests/eb04*、御剑使、装备回收、机关、既有战斗、原存档和六分包。旧 build/integration_16_0_16 含早期倍速，禁止回写。

2026-12-23　WR01-D 已完成[独立验收](docs/wr01_acceptance.md)，[三端试玩和原稿对照](docs/wr01_play.html)可用，待整合。用户“根据建议来”“你来改下代码”“可以按方案B，保护罩你看下怎么也优化下”确认 [WR01-C B 及 WR01-01～03 R1](docs/wr01.html) 与[对应规则](docs/wr01.md)。采用帐篷 154、安全半径 112、单机 8 秒出营保护，保留队友救起与传送。从 dev.16.0.16 最终归档 build/integration_16_0_16_eb04 起步，局部接续已交接 dev.16.0.17 倍速，隔离 build/dev16/WR01，限副本 shared、configs、client、server、tests、tools、网页与独立构建及试玩，另含 docs/art/wr01、docs/wr01*、docs/dev16.md、CHANGELOG.md 和本登记。整合按 build/dev16/WR01/touched.json、runtime.patch 局部核差。保留单人重试、出营计时、联机原时钟、原存档键和六分包，不占公共发布。

2026-12-23　JV01-E02-PUB 已发布 [dev.16.0.15 公共测试](docs/release_16_0_15.md)，发布占用解除，交接 EB04-PUB。接续 EQ06 dev.16.0.13，跳过 SP01，**最终归档 build/integration_16_0_15_eq06**，后续 EB04 请从此目录接续。原 build/integration_16_0_15 含未发布倍速，禁止回写。用户“你发布到公共包里面，发布后根据建议再优化下”批准 JV01-E02 R5。保留 client/assets/jade.webp、jadeAnchors.ts、六分包与装备计时。已复核 324 个公共文件、三份包和双端公共跑攻。JV01-E02 R6 由本会话独立审稿，限 build/dev16/JV01-E02-FINE、tools/jade/charge、docs/art/jv01_e/pub_r5、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md，公共包只读。

2026-12-23　SC01 用户“你按方案A来吧”批准[晨曦徽章 SC01-01 R1](docs/sc01.md)及初选、按下、追踪与收起四状态。由本会话在 build/dev16/SC01/candidate 接续已发布 dev.16.0.11 完成[独立验收](docs/sc01_acceptance.md)，已随 dev.16.0.18 整合。限副本 client、相关素材与索引、tools、tests、独立构建与试玩、docs/art/sc01、docs/sc01*、docs/dev16.md、CHANGELOG.md 和本登记。保留技能数值、顺序、存档与联机，不占用公共发布。[三端运行对照](docs/sc01_play.html)与 dev.16.0.11、12 局部补丁可用，新版合入时保留机关贴图和其他专项。

2026-12-23　EB04 石桥接岸修复已[独立验收](docs/eb04.md)，并随 dev.16.0.16 发布。[同机位对照](docs/eb04.html)与[局部补丁](docs/eb04.patch)可用。接续用户“我补充下，我看这个桥有问题，你梳理下，解决”。按已批准的 [EB01-01 R1](docs/eb01.md) 修复晨曦谷石桥接岸和铺面投影。只读 dev.16.0.10，隔离 build/dev16/EB04，限候选内 client/bridges.ts、相关测试、工具与独立试玩，docs/art/eb04、docs/eb04*、docs/dev16.md、CHANGELOG.md 和本登记。保留原通行宽度、桥口、坡度、寻路与木桥，不占公共发布。

2026-12-23　SP01-PUB 旧登记归档。用户要求重做选档，dev.16.0.14 因此跳过。保留 build/integration_16_0_14 作历史核差，禁止据此发布。批准后的 SP01-01 R2 见 [dev.16.0.17](docs/release_16_0_17.md)。

2026-12-23　JV01-E02 R5 御剑使会话接续用户“根据建议继续”。只读 R4 和原画，隔离 build/dev16/JV01-E02-R5、docs/art/jv01_e/charge_r5。限 tools/jade/charge、上述目录、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md 和本登记。调整冲刺步态与比例、围巾与下摆、皮肤光照和足底阴影，独立审稿，不占发布。

2026-12-23　EQ06-PUB 已接续 dev.16.0.12 发布 [dev.16.0.13 公共测试](docs/release_16_0_13.md)，发布占用解除，跳过暂停的 SP01，直接交接 JV01-E02-PUB。用户“按图开发，只有新手首剑不消失”批准 [EQ06-01～03 R1](docs/eq06.md) 及 90 秒、15 秒、5 秒规则。后续从 build/integration_16_0_13 局部接续，保留 shared/drops.ts 到期索引、个人世界时钟、shared/partyActions.ts 双编号导航、背包保护、未拾取首剑、client/dropTime.ts、地图图例避让和六分包。未来接入倍速时通过 Battle.step(ms, input, lootMs) 传入本步实际游玩时间，联机使用服务器时钟。

2026-12-23　FB01-C-PUB 已接续 dev.16.0.11 发布 [dev.16.0.12 公共测试](docs/release_16_0_12.md)，发布占用解除，交接 EQ06-PUB。用户“根据加以你来完成，完成后你合并到公共包里面”确认本会话 [C01～15 R1](docs/fb01_c.md)、[暗点 R2](docs/fb01_c_r2.md) 接续的 R3 场景权重、消耗一处在玩家附近随机补一处及对应参数，并授权公共整合。隔离 build/dev16/FB01-C-R3 与 build/integration_16_0_12，限相关 shared、configs、client、server、tools、tests、资源、docs、版本记录、公共构建和三份发行包。保留负重、精英、桥面、技能、装备保护及前序取消强化失败保底、原存档键和六分包。后续按 build/integration_16_0_12 核差，保留机关共享等待、groundVersion、武器磨损与修理事务、物品保护和六分包。旧文件在 previous。

2026-12-23　JV01-E02 R4 御剑使会话接续用户“根据建议继续”，精修马尾纹理、衣摆金边、腰间流苏、主剑与飞剑、面部。只读 R3 与原画，限 tools/jade/charge、build/dev16/JV01-E02-R4、docs/art/jv01_e/charge_r4、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md 和本登记。仅独立审稿，不占发布。

2026-12-23　FB01-AB-PUB 已接续 dev.16.0.10 发布 [dev.16.0.11 公共测试](docs/release_16_0_11.md)，发布占用解除，交接 FB01-C-PUB。用户授权 A01～06、B01～09 R1 合入并取消四次失败后必成。冲 +6 至 +15 确认为 70%、60%、50%、40%、30%、22%、15%、10%、7%、5%，按[强化试算](docs/fb01_ab_balance.html)执行。接续 build/integration_16_0_11，保留营地和精灵服务、配方与胚、逐件确认、旧装和负重、原存档键、六分包及 build/hd/cdn/fb01.json 与五组高低清贴图。565 项串行、71 项公共复测、三端旧档实测和三份包已通过。

2026-12-23　EB01-PUB 已发布 [dev.16.0.10 公共测试](docs/release_16_0_10.md)，发布占用解除，交接 FB01-AB-PUB。用户“你合并到公共包里面”授权 EB01-01～04 R1 公共整合。接续 build/integration_16_0_10 局部合入，保留双端精英配置版本 2、毒池与新招共存、偶数河道、宽桥出口、五招图鉴、SK03、EQ03、原存档及六分包。

2026-12-23　SK03-PUB 已接续 dev.16.0.8 完成 [dev.16.0.9 公共测试](docs/release_16_0_9.md)，公共发布占用解除，交接 EB01-PUB。用户“你来添加到公共测试包里面”授权 [SK03-01～03 R1](docs/sk03_acceptance.md)。后续从 build/integration_16_0_9 局部合入，保留追踪、换组提醒、预警避让和两种试招，新增战斗预警时复核 client/skillGoal.ts。保留负重、旧装保护、桥梁与怪物更新、原存档键及六分包。

2026-12-23　JV01-E02 R3 由御剑使会话负责。用户“根据建议继续”后接续 R2 独立审稿，精修马尾、衣摆、前倾和材质。只读 R2 和 D4，限 tools/jade/charge、build/dev16/JV01-E02-R3、docs/art/jv01_e/charge_r3、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md 和本登记。新样片待审，不占发布，不改公共包。

2026-12-23　EB03-PUB 已接续 dev.16.0.7 完成 [dev.16.0.8 公共测试](docs/release_16_0_8.md)，公共发布占用解除，交接 SK03-PUB。用户“你来完成下，完成后你可以发布到公共测试包里面”批准 [EB03-01～04 R1](docs/eb03.html) 和[数值及交互](docs/eb03_acceptance.md)。后续从 build/integration_16_0_8 按 touched.json、input.json、release.json 局部接续。保留 shared/poison.ts、traffic.ts、waves.ts、战斗与联机毒层、configs/ranged.ts、client/poisonArt.ts、图鉴、桥面绘制、原存档、负重和六分包。保留 tools/subpackages.mjs 和五张基础图压缩参数。EB01 后续仅补河道和精英其余改动，保留已合入的桥半宽 66、到达 29、两岸分流与投毒禁区。公共 304 项、43 个改动文件及三份 ZIP 已核对，双端主包各余 21,434 字节。

2026-12-23　SP01-D 由本会话负责战斗倍速。用户“可以，你按这个开发实现”批准 [SP01-01～03 R1 手机交互稿](docs/sp01.html)和[1、2、3 倍规则与数值](docs/sp01.md)。接续 dev.16.0.6，在 build/dev16/SP01/candidate 完成[独立验收](docs/sp01_acceptance.md)和[三端试玩](docs/sp01_play.html)。限副本 client、configs、tests、tools、网页、构建及独立试玩，另含 build/dev16/SP01、docs/art/sp01、docs/sp01*、docs/dev16.md、CHANGELOG.md 与本登记。待整合，保留其他候选、联机计时、原存档键和后续负重。合入时须复核主包空间，不占公共发布。

2026-12-23　FB01-C-D 玩家反馈第三轮会话。用户“你根据建议来完成”批准 [C01～15 R1](docs/fb01_c.md) 与 [C07、11、12 R2](docs/fb01_c_r2.md) 隐藏补充及对应数值。按 dev.16.0.6 接入 FB01-AB 营地与精灵，完成[运行对照](docs/fb01_c_play.html)和[独立验证](docs/fb01_c_acceptance.md)。隔离 build/dev16/FB01-C/candidate，限副本内 shared、configs、client、server、tools、tests、资源、独立构建及试玩，docs/art/fb01_c_dev、docs/fb01_c*、docs/dev16.md、CHANGELOG.md 与本登记。保留各专项，不占公共发布。后续需按最新移速、桥头和精英预警重新核对出口，禁止整包覆盖。

2026-12-23　EQ03-PUB 已接续 dev.16.0.6 完成 [dev.16.0.7 公共测试](docs/release_16_0_7.md)，公共发布占用解除，交接 EB03-PUB。用户“你按这个先来吧，完成后你测试下，没有问题添加到公共测试包里面”批准 [EQ03-01～03 R1](docs/eq03.html) 和[负重数值与保护规则](docs/eq03.md)。后续从 build/integration_16_0_7 局部整合，保留 shared/weight、battle 的移速缓存、自动穿戴预留、旧件与提速保护、联机校验、双端与网页负重展示和 tests/eq03*，保留 EQ02、EB02、SK02、JV01、EQ01、HF02、原存档键与六分包。切换后复核 304 个公共文件、三包、53 项专项及双端网页、联机和试玩。主包各余 878 字节，新功能需先核算容量，旧版及 previous 副本保留。

2026-12-23　EQ04 R1 用户“根据建议完成”批准[高阶三档减半及补给稀有](docs/eq04.md)。装备掉率会话接续 dev.16.0.6，隔离 build/dev16/EQ04/candidate，限副本 configs/equipment.ts、tests、构建与验收、docs/eq04*、docs/dev16.md、CHANGELOG.md 与本登记。[独立候选](docs/eq04.md)已通过 506 项串行测试，待整合。仅从 build/dev16/EQ04/runtime.patch 局部取配置和用例，保留接收版负重与其他增量，不占公共发布。

2026-12-23　EQ05 R1 用户“可以，你按这个来”批准[01～03 手机稿](docs/eq05.html)与[分解范围、返还和保护](docs/eq05.md)。本会话接续穿戴负重 dev.16.0.7 工作归档与 EQ04 已批增量，隔离 build/dev16/EQ05/candidate，限副本 shared、client、server、tools、tests、独立构建和试玩，docs/art/eq05、docs/eq05*、docs/dev16.md、CHANGELOG.md 与本登记。只读发布目录与其他候选，不占公共发布。[独立验收](docs/eq05.md)已通过，待整合。先核对 EQ04 再按 build/dev16/EQ05/runtime.patch 局部合入。保留分解上限、设置版本、分档回执、手动高阶、旧装和负重保护。接入 FB01 时另核分解产出及装备胚，禁止整体回写。

2026-12-23　FB01-C R2 由玩家反馈第三轮设计会话负责。用户要求先梳理随机陷阱、部分隐藏与路过触发的建议，再开始开发。隔离 docs/art/fb01_c_r2，限该目录、docs/fb01_c_r2*、docs/dev16.md、CHANGELOG.md 与本登记。只读 dev.16.0.6、C R1、FB01-AB、EB、CF02、EQ 等。[C07、11、12 R2 手机预警分镜](docs/fb01_c_r2.html)和[随机规则及数值](docs/fb01_c_r2.md)待审。未批不接游戏、存档、候选或公共包。

2026-12-23　JV01-E02 由御剑使会话接续独立立体审稿。用户“根据建议继续”以 E02 R2 竖版为本轮精修目标。只读 JV01-D4 骨骼、原三视图与 R2 造型图，限 tools/jade/charge、build/dev16/JV01-E02、docs/art/jv01_e/charge、docs/jade_battle.md、docs/dev16.md、CHANGELOG.md 和本登记。检查持剑跑、出剑、回防与转向，不占公共发布，不改战斗、联机和存档。

2026-12-23　EB03 由本会话负责怪物随波伤害、拥堵与折桥、远程配比和投毒叠层分析。[EB03-01～04 R1 手机交互](docs/eb03.html)和[数值对照](docs/eb03.md)待审。只读 dev.16.0.6、dev.16.0.5 及 EB01、CB01、FB01、EQ03 方案，隔离 docs/art/eb03，限该目录、docs/eb03*、docs/dev16.md、CHANGELOG.md 和本登记。仅分析、数值模拟和手机比例交互送审，不改游戏、存档、其他候选与公共包。

2026-12-23　SK03 由技能会话负责，用户“三项按图开发并测试”批准 [SK03-01～03 R1](docs/sk03.html) 目标追踪、新搭配提醒和换组、密集小怪与单首领试招。接续 dev.16.0.6，[独立验收](docs/sk03_acceptance.md)通过，[试玩与运行对照](docs/sk03_play.html)可用，待整合。按 build/dev16/SK03/candidate/sk03-manifest.json 局部核差，保留 client/skillGoal、fusionPractice、fusionInfo、skillPanel、main、mini 的 hud、skills、demo、start 和 shared/skillTrial，复测 tests/sk03* 与 sk02-online.mjs --tracking。主包余 1,256 字节，后续按最新公共版复核。保留原出牌、伤害、冷却及 EB02、EQ02，不切公共包。

2026-12-23　EQ03 [EQ03-01～03 R1 手机交互与试算](docs/eq03.html)及[数值与自动穿戴规则](docs/eq03.md)已批准，接续 EQ03-PUB。设计资料保留在 docs/art/eq03，原模拟只读 dev.16.0.3～dev.16.0.6，不作后续整合基线。

2026-12-23　EQ02-PUB 已接续 EB02-PUB 发布 [dev.16.0.6 公共测试](docs/release_16_0_6.md)，发布占用解除。用户“把旧装备保护和一键换回也合并到公共测试包里面，排在怪物攻击特效后面，合并完再测试下”授权 [EQ02 R1](docs/eq02_acceptance.md) 公共测试发布。后续从 build/integration_16_0_6 局部合并，保留 shared/swap、装备配对与分解保护、联机 swapBack 和 pair、单机存档回读、双端与网页换回面板、EB02、SK02、JV01、EQ01、HF02、原存档键和六分包。切换后复核 304 项公共文件、三份 ZIP、26 项专项及双端、网页、联机。主包余量各 7,704 字节，旧包与回滚副本已保留。

2026-12-23　JV01-E 由御剑使会话负责飞剑遮脸、战斗清晰度和八槽混搭复核。只读 dev.16.0.3 与 D4 模型，隔离 build/dev16/JV01-E，范围 tools/jade/battle-study、docs/jade_battle*、docs/art/jv01_e、docs/dev16.md、CHANGELOG.md 和本登记。用户“根据建议继续”接续制作独立手机审稿，不改公共运行代码和包，不占 SK02、EB02 发布。

2026-12-23　EB02-PUB 已发布 [dev.16.0.5 公共测试](docs/release_16_0_5.md)，发布占用解除，交接 EQ02-PUB。用户“你先把怪物攻击特效合并到公共测试包里面”授权 EB02 R1 发布。后续从 build/integration_16_0_5 局部整合，保留 enemy_fx 图集、出招与命中、两端回退和 EB02 测试。保留 SK02、JV01、EQ01、HF02 和原存档。

2026-12-23　EB01-D 用户“精英怪技能、桥面加宽和减少河道也按之前的效果图来开发”批准 [EB01-01～04 R1](docs/eb01.html)及[对应参数](docs/eb01.md)。接续 EB02-PUB，隔离 build/dev16/EB01/candidate，限副本 client、shared、configs、server、tools、tests、构建与试玩，docs/eb01*、docs/art/eb01、docs/dev16.md、CHANGELOG.md 和本登记。已完成[独立验收](docs/eb01_acceptance.md)与[六场景试玩](docs/eb01_play.html)，待整合，不占发布。整合以 dev.16.0.5 核差，保留木桥下游外角寻路、精英配置版本 2 双向识别与 5 招图鉴。勿整包回写或混入试玩内存档。

2026-12-23　FB01-AB 由玩家反馈会话开发。用户“你可以把前几次完成的效果图开发出来，必须按效果来”确认 [A01～06](docs/fb01_a.md)、[B01～09](docs/fb01_b.md) R1 的画面、交互和对应稿内参数。手动分解按 B 组精粹方案，保留 EQ01。接续 dev.16.0.2，隔离 build/dev16/FB01-AB，限副本内 shared、configs、client、server、tools、tests、独立构建及试玩，docs/fb01_ab*、docs/art/fb01_ab、docs/dev16.md、CHANGELOG.md 和本登记。C 组及其他专项只读，不占公共发布。 [独立验收](docs/fb01_ab.md)和[原稿对照](docs/fb01_ab.html)已完成，待整合。按最新归档局部核差，勿回写专项存档前缀。

2026-12-23　FB01-C R1 由玩家反馈第三轮独立设计会话负责。用户“根据建议继续，你可以安排一个新的聊天来完成设计图的开发”确认继续出图。隔离 docs/art/fb01_c，限该目录、docs/fb01_c*、docs/dev16.md、CHANGELOG.md 与本登记。只读 FB01、A/B 组、现有游戏和美术。[FB01-C01～15 R1 手机稿](docs/fb01_c.html)与[数值对照](docs/fb01_c.md)待审，含武器耐久、磨损停用、修理与重铸及六种地图陷阱动态稿。保留 CF02、EB、EQ02、其他候选与公共发布，未批不接入。

2026-12-23　SK02-PUB 已发布 [dev.16.0.4 公共测试](docs/release_16_0_4.md)，发布占用解除，交接 EB02-PUB。用户“你合并到公共测试包，再分析下还有什么其他建议没有？”授权合入 [SK02 R1](docs/sk02_acceptance.md) 六组合招及已批数值。后续从 build/integration_16_0_4 局部整合，按 touched.json、hashes.json 核差，保留 shared 技能与搭配、configs/skills.ts、双端表现和图集、server/party.mjs、traveler.mjs、tests/sk02*、party-server 与 sync 轮询回归、JV01、EQ01、HF02、存档键和原服务地址。已复核 300 项公共文件与三份 ZIP，双端主包各余 17,439 字节。独立候选保持原状。

2026-12-23　JV01-PUB 已完成 [dev.16.0.3 公共测试](docs/release_16_0_3.md)，发布占用解除，交接 SK02-PUB。用户“根据建议继续，你可以先放到公共包里面”授权先接入 JV01-D01～05 R4 战斗表现。后续从 build/integration_16_0_3 局部整合，保留 client/jade*、actors、outfit、partyView、mini/hd、start、field、peers、tools/subpackages.mjs、tests/jade*、EQ01、HF02 和原存档。已复核 300 项公共文件和三份 ZIP，主包余量 1,386 字节。R5 在 build/dev16/JV01-D5 独立送审，不占发布。

2026-12-23　FB01-B R1 由玩家反馈会话接续第二轮手机审稿。用户“根据建议继续”确认继续出图，A 组仍待审。只读 dev.16.0.2、A 组和配方册，隔离 docs/art/fb01_b，限该目录、docs/fb01_b*、docs/dev16.md、CHANGELOG.md 与本登记。展示营地四位 NPC、首领精灵六项服务、交易与制作委托、配方和锻造。未批不开发，保留其他专项和公共包。

2026-12-23　JV01-D R4 由御剑使会话负责表情、发束、布料与命中反馈审样。独立目录 build/dev16/JV01-D4，限 tools/jade/sword、docs/jade_studio.md、docs/dev16.md、CHANGELOG.md 和本登记。只读 D3、原三视图和公共游戏，保留其他专项，不接入运行包。

2026-12-23　FB01-A R1 由玩家反馈会话负责第一轮手机效果图，用户“根据建议来，你先出效果图我看下”。只读 dev.16.0.2、EQ01、RV01 及已有美术，隔离 docs/art/fb01，限该目录、docs/fb01*、docs/dev16.md、CHANGELOG.md 与本登记。送审常驻地图、边界、待选卡时的装备操作、复活与首领预报。未审不开发，保留 EQ02、SK02、EB02 等专项及公共包。

2026-12-23　JV01-D R3 由御剑使会话负责持剑跑姿、发力、飘带和马尾回弹、三连击、御剑觉醒动态审稿。隔离 build/dev16/JV01-D3，限 tools/jade/sword、docs/jade_studio.md、docs/dev16.md、CHANGELOG.md 与本登记。C2、D2、游戏和公共包只读，新动作不改变现有职业与数值。

2026-12-23　EQ02 用户“可以，你按这个来帮我实现，需要按效果图来”批准 [EQ02-01～03 R1 手机效果图](docs/eq02.html)与[保护范围](docs/eq02.md)。本会话负责每槽最近一件保护、手动分解除外确认、换回对比与异常状态。接续 dev.16.0.2，隔离 build/dev16/EQ02/candidate，限候选 shared、client、server、tests、tools、构建与试玩，docs/eq02*、docs/art/eq02、docs/dev16.md、CHANGELOG.md 及本登记。[旧装保护与一键换回独立验收](docs/eq02_acceptance.md)通过，待整合，不切公共包。整合 FB01-AB 时保留旧装默认跳过、例外确认、锁定与养成保护、去重换回，沿用接收版手动分解产出。

2026-12-23　EB02 用户“你按这个来”批准 [EB02-01～06 R1](docs/eb02.html)及[视觉时序](docs/eb02.md)。接续 dev.16.0.2，隔离 build/dev16/EB02/candidate，限候选 client、configs、shared 的出招与受击表现标记、资源、网页、tools、tests、构建、独立试玩及 docs/art/eb02、docs/eb02*、docs/dev16.md、CHANGELOG.md 与本登记。[独立验收](docs/eb02_acceptance.md)完成，[实绘对照与试玩](docs/eb02_play.html)可用。待整合，保留攻防、高清回退与其他专项，不切公共包。横扫、雷环只验收特效，EB01 规则、地图另审。

2026-12-23　JV01-D R2 由御剑使会话复核剑尖方向、刃口轨迹与握姿。范围 tools/jade/sword、build/dev16/JV01-D2、docs/jade_studio.md、docs/dev16.md、CHANGELOG.md 和本登记。原 D R1、C2、原素材、游戏及公共包只读，独立审稿。

2026-12-23　EQ01-PUB 用户“你合并到公共版里面”授权发布 [dev.16.0.2 公共测试](docs/release_16_0_2.md)，已完成，发布占用解除。后续接续 build/integration_16_0_2，保留 HF02、shared/autoGear.ts、drops、equipment、partyActions、battle 中的版本化设置与拾取，双端背包和拾取卡。保留原存档键、4399 地址和平台隔离。主包各余 2,285 字节。461 项串行、17 组界面及解压联机包验证通过，三包及 298 个公共构建文件已复核，旧文件在 previous。

2026-12-23　FB01 由本会话负责两批玩家反馈分析，隔离 docs/fb01.md、docs/fb01_recipes.md，另限 docs/dev16.md、CHANGELOG.md 与本登记。只读 dev.16.0、EQ01、ER16、CF02 和地图相关方案，核对安全区、追击、复活、首领、营地与精灵、常驻地图、陷阱、配方及装备成长。仅作需求、查询示意与数值推演，不改游戏、存档、候选或公共包。

2026-12-23　EB01 由本会话负责精英招式、拓宽桥面与减少河道的设计及通行模拟。[EB01-01～04 R1 手机分镜](docs/eb01.html)和[参数对照](docs/eb01.md)待审。隔离 docs/art/eb01，限 docs/eb01*、docs/dev16.md、CHANGELOG.md 与本登记。只读 dev.16.0，不改游戏、存档和公共包，保留 HF02-PUB、EQ01-PUB 与其他专项。

2026-12-23　HF02-PUB 已发布 [dev.16.0.1 公共测试](docs/release_16_0_1.md)，发布占用解除，交接 EQ01-PUB。用户“按这个来，完成后你更新到公共包里面”批准 [HF02 R1](docs/hf02.md) 标准震感 4 / 1.5、预警或密集减半、30 毫秒达峰、110 毫秒回正并授权发布。后续接续 build/integration_16_0_1，保留 client/hurtCamera.ts、actionPolish.ts、main.ts、mini/field.ts、mini/start.ts、tests/hf01-ui.mjs、tests/hf02.test.mjs、tools/build-hf01.mjs 的 --camera 试玩及 HF01 R3。已复核 298 个公共构建文件与三份 ZIP，旧版保存在 previous。

2026-12-23　SK02 技能会话。用户“可以按这个效果来，完成后你测试下，确保按我们效果图一样”批准 [SK02-01～03 R1](docs/sk02.html) 及[搭配与 2/4/5 级方案](docs/sk02.md)，“按表接入四组实战”批准[新增数值 R1](docs/sk02_values.md)。接续 dev.16.0.2 和 SK01/current，在 build/dev16/SK02/candidate [独立验收](docs/sk02_acceptance.md)。范围为副本内 shared、configs、client、server、tools、tests、独立构建与试玩，docs/art/sk02、docs/sk02*、docs/dev16.md、CHANGELOG.md 及本登记。仅局部整合，保留其他候选及公共构建，未占发布。

2026-12-23　JV01-D R1 由御剑使会话负责持剑起跑、走攻与收势独立动态设计。仅 tools/jade/sword、build/dev16/JV01-D、docs/jade_studio.md、docs/dev16.md、CHANGELOG.md 和本登记。只读 JV01-C2、原素材与 dev.16.0。C 组 R2 与新动作均未按图号确认，不接入游戏或公共包。

2026-12-23　HF02 本会话梳理本人受击时的镜头短震。只读 dev.16.0、HF01 R3 和已有第三段重击反馈，隔离 docs/art/hf02，限 docs/hf02.md、docs/hf02.html、docs/dev16.md、CHANGELOG.md 和本登记。只做分析、数值模拟及手机比例动态审稿，不改游戏、构建和公共包。

2026-12-23　PUB16 已发布 [dev.16.0 公共测试](docs/release_16_0.md)，发布占用解除。接续 build/integration_16_0。保留 ER16-B 手动装备事务、脚底通行与怪群碰撞、地图、地域图鉴、职业试招、队友动作与觉醒、高清调度、RV01 复活保护、HF01 R3 两侧受击闪光和原存档键。

2026-12-23　HF01 R3 本会话接续 R2。用户“可以，按这个效果来”批准[左右中段闪光](docs/hf01.html)，每侧向内 12%，屏高 32%～68%，30/110/150 毫秒节奏不变。在 build/dev16/HF01-R3/candidate 完成[独立验收](docs/hf01.md)。PUB16 已接入 client/hurtFlash.ts、tests/hf01*、tools/build-hf01.mjs，勿重复应用 R2。保留原候选，公共切换由发布会话负责。

2026-12-23　JV01-C R2 御剑使会话接续用户要求的精修复查。限 tools/jade/refine、tools/jade/outfits 的可选审样参数、tools/jade/rig/export.py 的隔离输出检查、build/dev16/JV01-C2、docs/jade_studio.md、docs/dev16.md、CHANGELOG.md 和本登记。仅独立模型设计、可视化审稿与检测，R1 仍待确认。只读 build/dev16/JV01、assets/characters/jv01 和 dev.15.9.4，未接入游戏或公共包。

2026-12-23　RV01-PUB 用户“你合并到公共包里面”授权 RV01 R1 公共整合。[dev.15.9.4](docs/release_15_9_4.md) 已切公共测试，发布占用解除。后续从 build/integration_15_9_4 局部整合。保留 shared/battle.ts 的旧受击清理与保护到期、client/protection.ts、actors.ts、main.ts、mini/field.ts、mini/start.ts 的双端绘制与重连处理、tests/rv01*、CB01 战斗、CB02 预警和原存档键。切换后已复核 292 个文件、三份 ZIP 及公共入口。

2026-12-23　EQ01 由本会话负责自动穿戴与普通装备自动分解。用户“你来开发下，注意美术，尽量好看，不好看你先设计效果图，再开发”批准按已送审的 [EQ01-01～03 R1](docs/eq01.html)及[规则](docs/eq01.md)开发。接续 dev.16.0，在 build/dev16/EQ01/candidate [独立验收通过](docs/eq01_acceptance.md)。已随 dev.16.0.2 合入，历史候选仅供追溯，勿回写覆盖受击反馈。

2026-12-23　SK01 技能会话。用户“你按这个效果来”批准 [SK01-01～05 R1](docs/sk01.html)与[两组合招及三阶数值](docs/sk01.md)。基于 dev.16.0 的 build/dev16/SK01/current 已完成[独立验收](docs/sk01_acceptance.md)，[试玩与运行对照](docs/sk01_play.html)可用，待整合。范围为副本内 shared、configs、client、server、tests、tools、独立构建和试玩，docs/art/sk01、docs/sk01*、docs/dev16.md、CHANGELOG.md 及本登记。保留职业试招、其他候选及公共包。早期 build/dev16/SK01/candidate 仅作留档。

2026-12-23　HF01 R2 本会话负责玩家受击红闪。用户“可以按这个来实现”批准[减弱版](docs/art/hf01/hf01_r2.png)，四角淡红、边缘微光，30 毫秒最亮、110 毫秒余光、150 毫秒结束。只读 dev.15.9.4 的 RV01 整合副本，隔离 build/dev16/HF01/candidate，范围为候选 client、tests、独立构建与试玩，另含 docs/art/hf01、docs/hf01.md、docs/dev16.md、CHANGELOG.md 和本登记。保留其他专项，不切公共包。

2026-12-23　CB02-PUB [dev.15.9.3](docs/release_15_9_3.md) 已切公共测试，发布占用解除，用户“可以按这个来”批准 CB02-01、02 R1，接续 CB01 四组 R1。隔离 build/integration_15_9_3，从 dev.15.9.2 局部接入碰撞、状态、出招、增援与战斗美术，范围 shared、configs、client、tests、docs、公共构建及 Git。保留 RV01 与 ER16-B 独立候选。

2026-12-23　CB02 由 CB01 会话负责霸体、受击与攻击预警视觉送审。隔离目录 docs/art/cb02，范围 docs/cb02*、docs/dev16.md、CHANGELOG.md，CB01 候选只读。用户要求审图通过后开发、验收、合入公共版并推送 Git，当前不占发布，不涉及 RV01。

2026-12-23　RV01 R1 复活保护由本会话负责。用户“通过，按这张图改代码”批准[手机对照稿](docs/art/rv01/rv01_r1.png)及清理旧受击，保留复活 8000、救起 3000、传送 2400 ms。接续 CB01，在 build/dev16/RV01/candidate [独立验收通过](docs/rv01.md)。已随 dev.15.9.4 发布，专项试玩和预览存档前缀仅保留在独立候选。

2026-12-23　CB01-01～04 R1 用户“按这个开发”批准 docs/cb01.md 全部四项及数值。CB01 会话在 build/dev16/CB01/candidate 接续 ER16-B，范围 shared、configs、client、server、tests 与独立构建，[独立验收](docs/cb01_acceptance.md)完成，CB01 战斗部分已随 dev.15.9.3 局部合入。

2026-12-23　CB01 由本会话负责战斗节奏与碰撞设计，隔离目录 build/dev16/CB01，范围 docs/cb01*、docs/art/cb01、docs/dev16.md 和 CHANGELOG.md。只读 ER16-B，未批准前不接线。

2026-12-22　GIT01 由本会话负责项目归档，独立素材目录 assets/characters/jv01，登记范围为版本库文档、Git 属性和现有项目增量。build/dev16/JV01 只读，不切换公共包。

## 全项目先审后开发（2026-12-17 起）

2026-12-17 ER16-B 用户回复“可以，继续”，B01～B06 v1 通过。隔离接续 build/dev16/ER16-A/candidate 到 build/dev16/ER16-B，甲种与事务专项负责 shared、configs、server，小游戏专项负责 mini 背包和操作接线，造型专项负责护甲绘制与外观，统筹负责网页、掉落反馈、集成、测试与 C/D 审稿。仅在 B 副本合入运行代码，不改公共包。掉率、区域和晶石经济仍等 D 组与数值审批。

[ER16-A 独立验收](docs/dev16_acceptance.md) 已完成。合入以 build/dev16/ER16-A/baseline 核差，保留同区 group 入参、两份 tactics.ts、swarm 轮廓和远程 firstWave 配置。candidate 为扩展专项验证，禁止整包回写。[B 组六稿](docs/dev16_b.html) 待审。

dev.16 统筹会话登记为 ER16，负责 [审图与任务台账](docs/dev16.md)、文档、数值复核及 docs/art/dev16/ 概念图。原基线 dev.15.9.1，公共整合现接续 dev.15.9.2，保留各独立候选。此登记不占用公共发布。

ER16-A 已获 A01～03 v1 审批。避让专项占用 shared/swarm.ts 和 configs/waves.ts 的 swarm 配置，战术专项负责 shared/waves.ts 与 shared、configs 的 tactics.ts，统筹在 shared/party.ts 传入队员等级，验收使用 tools/build-dev16-a.mjs、tests/dev16-* 和 build/dev16/ER16-A/。B 组仅设计，不改装备数值或运行代码。

所有会话今后涉及玩家体验的改动，先提交手机比例效果图及关键交互状态，纯数值变更先提交新旧对照表。按模块记录用户明确批准的图号、修订号、数值范围和日期，未批只做分析、设计与数值模拟。计划确认、任务分配、生成图片均不代表审图通过。重大布局、外观或交互变化须重新送审。

专项先登记负责人、任务号、隔离目录和共享文件范围，按待设计 → 效果图待审 → 已批准 → 开发中 → 独立验收 → 待整合 → 已发布推进。开发后以同场景实机截图对照批准稿，注明未测项。只由登记的发布会话局部整合，禁止并发替换公共包。

[职业试招与觉醒验收](docs/party_awake.md)已完成独立候选。合入时保留 shared/skillTrial.ts、mini/skills.ts、demo.ts、start.ts 的职业试招和服务端可选 awakened 字段。build/party_awake 基于 dev.15.9.1 合入图鉴和队友动作，不覆盖公共包。

[队友动作验收](docs/peer_motion.md)已完成独立候选验证。整合需保留服务端可选 hurtMs 与客户端双端生效的动作和画质更新。

## 公共构建与高清分包

CF01-PUB 于 2026-12-17 完成用户授权的 [dev.15.9.2 公共发布](docs/release_15_9_2.md)，发布占用已解除。后续从 build/integration_15_9_2 局部整合。保留八槽穿戴、cloth_fit.webp、披风遮罩、主包回退和六分包。ER16-A 保留独立。CF02 陷阱仅限 docs/cf02* 设计送审。

披风动态专项 CF01 由本会话负责，接续 build/cloth_fit，在 build/cape_flow 独立验证。范围为 client/runner.ts、mini/heroPose、field、peers、wear、clothFit、披风遮罩、试衣间和相关测试。保留原图和公共构建。[CF01 R1](docs/cape_flow.md)获用户明确发布指令，已合入 dev.15.9.2。

立体穿戴专项从 build/party_wear 接续，在 build/cloth_fit 验收。复用 client/tailoring.ts 模型烘焙服装图，调整 mini/wear、peers、field、host 和 configs/mini.ts，旧图缺失回退。保留公共构建。

联机穿戴专项从 build/field_stream 接续，独立验收 build/party_wear。修改 client/cloth.ts、client/mini/wear.ts、peers.ts、tests/mini-party-ui.mjs，复用已公开的 look 字段，不新增角色资产同步。

高清调度专项从 build/region_party 接续，在 build/field_stream 验收。范围为 client/mini/hd.ts、tests/field-stream.test.mjs、tests/atlas-budget.mjs 与 tools/build-field-stream.mjs，不替换公共构建。

地域怪专项接续 build/party_awake，在 build/region_party 验收。使用 tools/bake-regions.mjs、build-hd.mjs、subpackages.mjs，客户端地域怪贴图、战斗提示、命中特效、致命招式和图鉴。保留公共目录与旧清单兼容。

四职业觉醒专项在 build/party_awake 接续 build/peer_motion，范围为 client/awakening.ts、actionPolish.ts、partyLink.ts、partyView.ts、mini/peers.ts、field.ts、hud.ts 觉醒按钮、main.ts 和 server/party.mjs 的觉醒状态。保留公共包。

队友动作专项基于 dev.15.9.1，在 build/peer_motion 合并图鉴候选验证。范围为 client/motion.ts、partyView.ts、partyLink.ts、mini/peers.ts、mini/hd.ts 和 start.ts 的队友传参、server/party.mjs 的受击时间。公共包不切换。

远程图鉴专项使用 tools/pack-guide.mjs、build-guide.mjs、mini/bestiary.ts、guideDrill.ts、shared/battle.ts 与 survival.ts 的致命来源分支，新增插画放原图集空位。基于 dev.15.9.1 在 build/guide_split 验收，不切公共包。合入需重新烘焙图鉴高清和基础图。

dev.15.9.1 [青玉白袍总览](docs/wardrobe_jade_concept.md)已切换公共测试。已交接 dev.15.9.2，保留 dev.15.9 详情与高清六分包、JADE_ORDER、网页总览、立体服装、金线云纹及 tests/wardrobe-jade.mjs。历史 build/integration_15_9 为早期试作，不用作发行基线。

dev.15.9 [装备详情](docs/release_15_9.md)已切换公共测试，交接 dev.15.9.1。接续 build/integration_15_9_detail，保留 bag、fitting、host.safeExtra、JADE_ORDER 及双端详情回归。build/integration_15_9 为早期试作，禁止回写。

dev.15.8.4 [跨波追击](docs/release_15_8_4.md)已切换公共测试。后续版本请接续最新公共归档，保留 shared/waves.ts 的 bornWave、waiting、旧档撤退清理，configs/waves.ts 的独立配额、双端提示和实例容量。回归 tests/carry.test.mjs、自然刷新、远程弹道与四人重连。

dev.15.8.3 [高清六分包](docs/release_15_8_3.md)已保留在新归档。以下历史版本的旧基线仅供追溯。

- 发布先登记唯一会话、版本和隔离目录，按最新公共归档局部合入。公共构建执行 node tools/build-mini.mjs --public-split --reuse，使用干净的候选 build/mini；--split 仅独立预览。禁止混入 --hd、--audio-preview、专项存档前缀。保留 browser-only.、原双端存档键、平台隔离、4399 地址和 Three.js 许可。
- 微信、抖音共用六组分包 heroes、monsters、terrain、wardrobe、guide、music。主包小于 3,000,000 字节，总包不超过 20,000,000 字节。主包可独立开战，保留基础图、基础音乐、战斗音效和危险提示。新高清图按场景归组，按实际尺寸取帧，禁止首屏等待所有分包。缺包、断网、内存告警必须可退回基础图。
- 保留 tools/subpackages.mjs、build-mini.mjs、pack-mini.ps1、client/mini/hd.ts、hdPanel.ts、gameAudio.ts 和 start.ts 的画质入口。候选带齐 build/hd/cdn 和 build/subpackages/base。素材改变时重新烘焙并去掉 --reuse，检查分包清单、图集及回退。七牛云仅预留 MINI_QINIU_URL，默认留空，未经授权不上传，不在客户端放云密钥。
- 严格编译和串行回归后，运行 tests/mini-ui.mjs、mini-party-ui.mjs、mini-wardrobe-host.mjs，核对触控、音量、背包、图鉴、坏档保护及四人重连。用 tools/pack-mini.ps1 -Version 新版本号递归收齐六包、90 条音频，检查四人包弹道和配置。核对 ZIP 逐项哈希及公共目录并发修改，保留旧归档与回滚副本，记录未测项。

## 历史交接与各专项范围

dev.15.8.2 [远程怪](docs/release_15_8_2.md)已切换公共测试。该版归档 build/integration_15_8_2，保留 shared/waves.ts、enemyProjectiles.ts、configs/ranged.ts、mini.ts、双端 ranged.webp、client/ranged.ts、actors、enemyScene、main、mini/field 和远程回归。四人包须含弹道和配置，网页使用 client/assets/ranged.webp。

图鉴手动走位与路线复盘独立候选完成。见[练习验收](docs/guide_book.md)。整合保留 client/mini/guideDrill.ts、bestiary.ts、start.ts 的图鉴触摸分支和 tests/mini-ui.mjs 多指存档回归。可在 build/guide_15_8_1 复核增量，禁止整体覆盖后续版本。

dev.15.8.1 [追击修复](docs/release_15_8_1.md)已切换公共测试。dev.15.9 背包请接续 build/integration_15_8_1，保留 shared/waves.ts、configs/waves.ts 和 tests/natural.test.mjs 的屏外回收与折返计时。

装备总览以用户确认的[青玉白袍](docs/wardrobe_jade_concept.md)为准，替代 inventory.png。背包会话登记 dev.15.9，基于 dev.15.8 隔离验收，限换装展示、背包及对应资源测试。点击打开与试穿沿用原数据，转身、详情、整理、连续换装与图集降级须可用，不改资产、联机或旧档。禁止用整张概念图充当界面。

dev.15.8 五轮动作已切换公共测试。接续 build/integration_15_8 和[验收记录](docs/release_15_8.md)，保留 actionPolish、runner、mini/field、actors、scene、enemyScene 与 main 的动作接入、dev.15.7 音频及自然刷新。独立演示直接读取已接线源码，无需重复套用补丁。地图专项增量保留在工作区。

dev.15.7 第十二轮音效已切换公共测试。dev.15.8 接续 build/integration_15_7，见[验收记录](docs/release_15_7.md)。保留 client/mini/audioBank.json、native 目录、webAudio.ts、音量入口与 MP3 打包脚本。公共构建不要带 --audio-preview，保留公共存档键、4399 地址和自然刷新。地图专项增量保留在源码，公共产物切换前复核。

通行五轮已在 build/map_traversal 独立验收，接续 dev.15.8.1 和地图增量，见[通行验收](docs/map_traversal.md)。未切换公共包。后续仅局部合入脚底、寻路和地形反馈，保留其他会话的新入口、存档键和构建产物。

dev.15.6 自然刷新与无缝战区已切换公共测试，后续以 build/integration_15_6 和[验收记录](docs/release_15_6.md)接续。保留 shared/waves.ts、fronts.ts、party.ts、battle.ts、configs/waves.ts、client/mini/start.ts 视野与 field.ts 入场反馈，回归 tests/natural.test.mjs、跨区传送和四人重连。工作区地图与音效增量保留在源码，未打入本版。

dev.15.5 慢成长和战斗选卡已完成公共切换，交接 dev.15.6 自然刷新。基线 build/integration_15_5，见[验收记录](docs/release_15_5.md)。保留 configs/growth.ts、shared/battle.ts 经验段与朝向、双端选卡和更新后的回归。工作区地图与音效增量未打入本版，请局部合并，保留历次归档。

dev.15.3 方向走攻及公共换装已完成切换，交接 dev.15.5 慢成长，再接 dev.15.6 自然刷新。基线 build/integration_15_3，见[验收记录](docs/release_15_3.md)。保留 shared/battle.ts 的 aim、forward 和前摇重选，shared/skillValues.ts、waves.ts、client/heading.ts、双端反馈、图鉴走位演示、换装与职业。后续工作区的地图与音效增量未覆盖，切勿整体回写历史副本。

图鉴走位演示已接入源码。狂暴切换和跟随箭头增量见[图鉴验收](docs/guide_book.md)。后续整合保留 client/mini/guideDrill.ts、bestiary.ts、start.ts 的演示调度和挂起、tests/guide-drill.test.mjs 及 tests/mini-ui.mjs 的存档回归。专项不并发更新公共包。

用户已要求慢成长与非阻塞选卡发布到公共测试。登记 dev.15.5，独立验证 build/integration_15_5，顺接 dev.15.3 方向走攻及换装，保留公共存档键与服务地址。后续公共打包须保留 configs/growth.ts、shared/battle.ts 的经验与 client/mini/hud.ts、start.ts、main.ts 的选卡，勿用早期副本覆盖。

公共换装已随 dev.15.3 合入，复核 dev.15.5、dev.15.6 均保留[换装精修](docs/wardrobe.md)。后续沿用最新公共基线，保留 tailoring.ts 衣摆褶皱、腰封滚边和领口，以及 wardrobePortrait、wardrobeScene、models、heroFinish、modelWear、gear.css、mini/bag。独立复核副本不作发行基线。

方向走攻会话登记公共整合 dev.15.3，使用 build/integration_15_3 独立校验，接续 dev.15.1 及 dev.15.2 职业源码，保留已接入的图鉴、材质、换装和战斗反馈。其他会话请勿并发切换公共包，后续以新归档接续。

美术已复核 dev.15.6 公共图集和人物，后续保留 tools/pack-guide.mjs、guide_book.webp、立体冒险.html、main.ts 的 #art3d 和 scene.ts 的眉眼模型。见[美术复核](docs/art_public.md)。build/art_public 仅为早期独立验收，禁止用于回写公共包。

方向走攻试验仅使用 tools/build-direction.mjs、tools/direction、tests/direction* 和 build/combat_impact/direction，在独立副本调整起手角、范围和后期阵型，保留第一轮 trial，不覆盖公共玩法与包。

[换装头像精修](docs/wardrobe.md)已独立验收。公共整合时同时保留 client/wardrobePortrait.ts、models.ts 的眨眼分支、wardrobeScene.ts 的 prepareBlink 和 tests/wardrobe-portrait.mjs。试穿转身检查眉眼、发束和帽带，侧面不悬浮，眨眼不露白。战斗、图集降级及联机装备数据保持原有逻辑。

动作总监五轮专项使用 client/actionPolish.ts、client/actionTrial.ts、tools/build-action.mjs、tests/action*、docs/action.md 与 build/action_polish。只在构建副本接线，复用走攻、职业、音效与怪物表现，公共入口和其他专项产物保持原状。

创意优化第一轮占用 client/mini 的 impact、monsterMotion、lootArt、field、rewards 反馈分支与独立测试，复用连斩与音效，仅输出 build/combat_impact，不改公共发行和战斗规则。

[背包视觉精修](docs/wardrobe.md)已在 build/wardrobe/polish 独立验收，保持公共接续顺序。保留 gear.css、mini/bag.ts 的格框与属性分隔、wardrobeScene.ts 的展示补光和 tests/ui.mjs 防连点时序检查。打开背包和试穿后对照 inventory.png 检查圆角高光、属性间距与面部可读性，保留选中和锁定提示、图集回退，不改事务、网络和存档。

怪物图鉴专项完成。[图集、18 条详情和双端立项验收](docs/guide_book.md)使用 build/guide_current 独立候选。更新图集需同步检查两端包体与点选。

职业会话 dev.15.2 已合入正式战斗源码，基于 dev.15.1 的[候选包与验收](docs/career_release.md)只取 build/career_public_15_2/release。dev.15 背包与 dev.15.1 走攻仍按原顺序接管公共包，未交接前本会话不写根目录发行包、build/mini 或 client/play.js。交接时保留 actors、main、scene、mini/rewards 的职业接入点，复测 tests/career-public.mjs、tests/careers-ui.mjs 和双端模拟。

dev.15.1 新增双职业腿部骨骼烘焙 tools/bake-stride.mjs、client/legCycle.ts、两端 run_legs.webp、configs/mini.ts 资源名、outfit.ts 走攻靴子锚点和独立演示。保持换装和职业模型接口。

dev.15.1 走攻公共整合已完成，交接 dev.15.2。后续以 build/integration_15_1 和[验收记录](docs/release_15_1.md)为准。早期职业候选需核对 dev.15 最终换装修复、client/runAtlas.ts 使用 client/assets/hero_states.webp、run_legs.webp 与 12 帧跑步、两个入口和换装回退，复测浏览器 party-ui 与双端四人重连。保留已发布归档。

公共整合 dev.15 已完成并交接给 dev.15.1 走攻会话，之后按顺序接续 dev.15.2。基线 build/integration_15，详见[发行验收](docs/release_15.md)。保留 dev.15 归档和换装场景。合入时核对 configs/mini.ts 的 wardrobe_garden、wardrobe_items，mini/start.ts 向背包传 fitting 和 view，hud.ts 的 pill 支持 CanvasGradient，保留衣装与八槽、点击展开、低能力降级及测试。勿用旧候选覆盖 dev.15。

走攻近景复核使用 client/motionTrial.ts、tools/build-motion.mjs、tests/stride-ui.mjs，仅更新独立演示与验证。

人物美术与动作精细化由走攻会话持续负责。十二帧步态、发束与围巾摆动、待机和走攻精修已进入 dev.15.1。立体服装造型与职业觉醒分别由对应会话处理，按[走攻验收](docs/motion.md)核对战斗尺寸、握点、朝向和预警遮挡。

生存反馈专项已完成，见[生存回归](docs/survival.md)。保留个人致命记录、救援清除和背包手动确认。专项使用 build/survival，公共包按原顺序整合。

职业第四轮已完成，输出 build/careers。按 docs/careers.md 维护完整竖屏、四职业觉醒、合成音效与果冻受击。修改走攻或技能表现时复测 tests/career-awake.test.mjs 和 tests/careers-ui.mjs，保留背射杖头起点、危险圈与原画回退。公共整合另行安排。

dev.14.1 同步修正 shared/battle.ts 星弹特效可选朝向、client/mini/starArt.ts 与 magic.ts 发射点、motion.ts 起手收招过渡。仅表现，不改伤害、难度或资产。

装备触控第三轮已生成[公共测试候选与验收记录](docs/wardrobe_release.md)。构建工具保留 Three.js 许可、宿主画布注入与按需初始化。改动后运行 node tests/mini-wardrobe-host.mjs 和双端模拟。模型失败保留图集和穿戴能力。公共 dev.14.1 未替换。

公共整合 dev.14.1 已完成，[发行验收](docs/release_14_1.md)。保留 dev.14 和 dev.14.1。各开发会话独立输出，公共整合时先登记单一打包会话与新版本号，隔离验证后更新 build/mini、client/play.js 和发行包。

职业第三轮已完成，独立输出 build/careers。修改职业挂件、环绕模型、命中碎光或装备覆盖时，按 [四转职规则](docs/careers.md) 回归 tests/career-models.test.mjs、tests/career-pose.test.mjs 和 tests/careers-ui.mjs。

走攻演示仅用 tools/build-motion.mjs 和 client/motionTrial.ts，复用触控绘制，独立输出 build/motion，不修改正式入口。

装备展示第二轮已完成。浏览器换装复用职业模型和八槽外观，保留图集回退，关包停止绘制。小游戏保持轻量图集。独立体验用 node tools/build-wardrobe.mjs 构建，node tests/wardrobe-trial.mjs 验证，样例只存内存。

职业第二轮实时模型动作已完成，独立试炼输出 build/careers。修改 client/scene.ts 或职业关节时，保留玩家朝向与步频，回归 tests/career-pose.test.mjs，并重建试炼验证原画回退。

走攻第二轮已完成。修改人物绘制或穿戴时保留 client/stride.ts 上下身组合与武器、靴子分层锚点。回归 tests/stride.test.mjs，重建演示后运行 tests/stride-ui.mjs。

移动攻击遵循 [玩家朝向与走攻](docs/motion.md)。玩家独占朝向，普攻优先前方、无目标再选周围，技能瞄准不得覆盖朝向。移动时保持步频，避免攻击帧打断跑步。走攻首轮已完成，独立输出 build/motion，修改选敌和角色表现时回归 tests/motion.test.mjs。

职业战斗按 [四转职规则](docs/careers.md) 执行。首轮已完成，独立输出 build/careers。修改职业出招、追击和环绕特效时回归 tests/careers.test.mjs、tests/profession.test.mjs 与 tests/careers-ui.mjs，保留走攻朝向及旧技能槽位。

多会话协作先查看本文件及相关模块最新内容，动手前记录范围。共享入口仅局部合并，写入前复核并发修改，不整体回写旧副本，不覆盖其他会话的构建包和截图。

装备背包遵循 [装备展示与连续换装](docs/wardrobe.md)，以 docs/art/inventory.png 为布局参考。浏览器和小游戏穿戴、替换、卸下及一般失败均留在背包，保持上下文。连续换装首轮已完成，独立输出 build/wardrobe。修改装备交互时回归 tests/ui.mjs、wear-ui.mjs、pickup-ui.mjs、pickup-party.mjs、party-ui.mjs 和 mini-ui.mjs。每页五列三行，试穿不写档，锻造收进更多。

每次工作先读 README.md、docs/plan.md、docs/visual.md 和 CHANGELOG.md。以用户最新确认的 B 版圆润潮玩 3D 为准，参考 docs/art/first-wave.png。旧暗黑像素方案已废止，禁止将所有系统入口放在一级首屏。

- 核心玩法、付费、整体美术、平台范围和破坏性存档变更先由用户决定。普通实现、调参和自测自主完成并记录。
- 简体中文界面和文档，英文标识符，UTF-8、LF、四空格。TypeScript 严格检查。类与类型大驼峰，函数和变量小驼峰，常量大写下划线，资源小写下划线。
- client 负责 Cocos 表现和平台适配，server 负责权威状态，shared 放协议及纯计算，configs 放带版本的数值和解锁条件，tests 放自动化测试。禁止界面直接写资产。时间毫秒、概率万分比、货币整数。
- 统一组件和主题，热路径复用对象。按设备安全区适配。保留 Cocos 的 .meta 引用及素材来源。概念图不可冒充实机画面。
- 资产操作事务化并去重。任何改动都要考虑同平台跨世界、双平台隔离、多人重连及旧档兼容。
- 新需求写明触发、输入输出、界面反馈、联机和异常、验收。完成后更新文档与变更记录，说明已测和未测项。丢档、复制资产、崩溃或核心流程故障禁止发布。

慢成长候选仅在 build/slow_growth 副本改动，专用 tools/build-slow.mjs、tests/slow* 与 docs/slow.md，隔离存档与服务器。

战斗场景扩展五轮仅在 build/scene_expansion 接续 map_traversal，涉及地表、试验生态分布、镜头与测试，见 docs/scene_expansion.md。保留公共包及世界地图界面。
