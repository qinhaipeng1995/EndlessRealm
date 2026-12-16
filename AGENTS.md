# 无尽荒境项目执行规范

## 公共构建与高清分包

青玉白袍总览与模型登记 dev.15.9.1，由本会话在 build/integration_15_9_1 接续 dev.15.9 详情版，保留高清六分包与详情交互，仅合入网页总览、立体服装和相应测试。等待详情版交接后再切换，不覆盖其他专项。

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
