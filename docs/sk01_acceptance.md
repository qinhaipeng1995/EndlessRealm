# SK01 R1 技能美术与合并升级 · 独立验收

2026-12-23　用户“你按这个效果来”批准 [SK01-01 至 05 R1](sk01.html) 与[配方、门槛和威力](sk01.md)。**独立验收完成，待整合**。开发期间公共版升到 dev.16.0，最终候选位于 [build/dev16/SK01/current](../build/dev16/SK01/current/)，公共包未切换。

[试玩与五组运行对照](sk01_play.html)　·　[剑士 12 级](../build/dev16/SK01/current/build/sk01/sword.html)　·　[法师 10 级](../build/dev16/SK01/current/build/sk01/mage.html)

## 怎样看效果

点「继续冒险」。剑士选左侧「飞剑轮 3」，法师选中间「霜锁阵 3」。等选卡收起后，可点右侧「升级 ×1」重开。合招成功后仍按原冷却出招。火环须实际命中，下一轮月轮才会附火。霜雷莲华要等冰阵第三段，阵内须有存活目标。

暂停 → 技能图鉴 → 合并升级 → 点选配方 → 演示。小游戏演示使用固定练习靶，可切换两招、一至三阶、半速、重播与暂停。转职后原标题栏下的「试招」可进职业演示。网页版通过「查看技能」查两组进度，保留原技能和被动进化页。

两个链接是单机内存试玩。预置技能来自逐级可选路径，敌人使用固定初始站位和 2400 生命，错开首次施法时间以便观察。刷新还原，不读取或保存玩家进度。游戏内真实角色不会获得这些预置等级或生命值。

## 手机画幅对照

图为 Edge 运行中的候选画面，390 × 693 内容区、1.5 倍像素密度。战斗截图使用晨曦谷、同职业和固定站位，分段控制起手时间。设计稿隐藏的按键、血条和实际地标在运行画面中保留。火舌、玉刃、晶瓣、雷光实时绘制，轮廓和粒子密度与概念画有差异。八枚技能图标使用[单独图标稿](art/sk01/icons_r1.png)取格，未将整屏设计稿装入游戏。

| 批准稿 | 对应运行画面 | 重点 |
| --- | --- | --- |
| [01 火月](art/sk01/fire_review_r1.png) | [火环](art/sk01/run/wx_field_first.png) · [玉刃](art/sk01/run/wx_jade_cast.png) · [附火出手](art/sk01/run/wx_field_second.png) · [贯穿](art/sk01/run/wx_field_fusion.png) · [消散](art/sk01/run/wx_field_fade.png) | 火弧向前收束。怪群前只透出刃缘微光，近处预警时关闭 |
| [02 冰雷](art/sk01/frost_review_r1.png) | [结霜](art/sk01/run/tt_field_first.png) · [雷链](art/sk01/run/tt_field_second.png) · [末段](art/sk01/run/tt_field_fusion.png) · [消散](art/sk01/run/tt_field_fade.png) | 冰与雷独立结算，末段按阵内最近的存活目标落雷，最多 3 个 |
| [03 普攻](art/sk01/combat_review_r1.png) | [流风斩](art/sk01/run/wx_basic_cast.png) · [星弹](art/sk01/run/tt_basic_cast.png) · [冲锋预警](art/sk01/run/wx_danger_cast.png) | 维持角色动作和朝向，危险时简化装饰，显示冲锋路线、落点及文字 |
| [04 合并](art/sk01/flow_review_r1.png) | [门槛](art/sk01/run/wx_play_book.png) · [剑士选卡](art/sk01/run/wx_play_choose.png) · [成功](art/sk01/run/wx_play_notice.png) · [法师选卡](art/sk01/run/tt_play_choose.png) · [成功](art/sk01/run/tt_play_notice.png) | 三选一内给出配方，达标自动合并。已有技能不被消耗 |
| [05 升阶与异常](art/sk01/upgrade_review_r1.png) | [二阶选卡](art/sk01/run/wx_level_choose.png) · [二阶成功](art/sk01/run/wx_level_notice.png) · [两组共存](art/sk01/run/wx_max_book.png) · [过期](art/sk01/run/wx_stale.png) · [重选](art/sk01/run/wx_retry.png) | 本机房间提交旧学习序号，实际服务拒绝后仍有 1 点，重选成功后为 0 点 |
| 演示与网页 | [火月一阶](art/sk01/run/wx_play_trial.png) · [三阶](art/sk01/run/wx_play_third.png) · [冰雷一阶](art/sk01/run/tt_play_trial.png) · [三阶](art/sk01/run/tt_play_third.png) · [网页选卡](art/sk01/run/web_choose.png) · [网页图鉴](art/sk01/run/web_book.png) | 练习靶统计所有命中和伤害。追加威力指基础值，实际扣血受抗性等影响 |

## 结算与回归

- [技能配置](../build/dev16/SK01/current/configs/skills.ts)保留编号。两招较低等级达 3、4、5 时为一、二、三阶。附火取火环基础威力的 20%、30%、40%，附雷取雷链的 40%、60%、80%，只对追加部分按 5 级封顶并向下取整。原招、被动进化与多向贯穿独立保留。
- [战斗判定](../build/dev16/SK01/current/shared/battle.ts)只用本人的两个技能推导阶数，不新增资产、存档字段或学习指令。蓄火仅在战斗内有效，不能叠加。旧档按原等级取阶。额外伤害不递归触发控制、回复或另一组合招。
- 严格编译与[串行回归](../build/dev16/SK01/current/build/sk01-serial.log)共 460 项，全部通过。含 [12 项专项](../build/dev16/SK01/current/tests/sk01.test.mjs)，覆盖两种学习顺序、同步被动进化、四向去重、死亡和转场清理、首领、旧档、跨职业、同时生效及指令重发。
- [选卡与试招](../build/dev16/SK01/current/tests/sk01-ui.mjs)、[本机重选](../build/dev16/SK01/current/tests/sk01-online.mjs)、网页四窗口、微信和抖音触控模拟、四职业同步觉醒及离队重入、平台隔离、基础图集降级、装备、复活、受击与减少动态回归通过。抖音四人觉醒首轮等待状态结束超时，使用原超时和断言单独重跑通过。HF01 补建专用试玩入口后通过。
- 按 dev.16.0 画质参数完整重烘分包。两端主包均为 **2,995,003 字节**，比上限少 4,997 字节，含六分包各 8,612,823 字节。再次加资源前需重算余量。未制作发行 ZIP。
- 未测微信与抖音真机、低端机帧耗和长时发热、异地弱网四人连续战斗及长期群怪收益。模拟截图与本机房间不能替代这些检查。

## 整合交接

按 [dev.16.0](release_16_0.md) 与 current 的差异局部接入。保留职业试招、觉醒、脚底通行、区域怪物、装备操作、复活保护及 HF01 R3。早期 candidate 基于 dev.15.9.4，仅作留档。

1. 同步 configs/skills、shared 的 battle、skillValues、skillTrial 与 server/party 的图标白名单及离开清理。网页和小游戏共用 client/skillArt、fusionInfo。保留 client/mini/skills、demo 和 start 中独立的职业与合招入口。
2. 八枚 WebP、图标表和 gear.webp 需一并接入。变更图标后先用 tools/bake-skill-icons.mjs 指定图标稿，再运行 tools/bake-mini-gear.mjs。构建小游戏时首轮使用 `node tools/build-mini.mjs --public-split`，后续仅代码改动可复用基础图。
3. 在 current 内运行 `node tools/sk01-preview.mjs` 生成内存试玩，`node tests/sk01-ui.mjs` 与 `node tests/sk01-online.mjs` 导出截图。合并前重做双端包体、回退、触控及四人回归，不将本地试玩宿主或练习角色写入发行包。
