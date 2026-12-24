# SP01 R1 · 单机战斗倍速独立验收

2026-12-23　用户“可以，你按这个开发实现”批准 [SP01-01～03 R1](sp01.html)及[三档时间、首领回速与降档参数](sp01.md)。以开发开始时的公共归档 [dev.16.0.6](release_16_0_6.md) 制作[独立副本](../build/dev16/SP01/candidate/)，未切换公共构建和发行包。

[打开试玩和双端、网页截图对照](sp01_play.html) · [微信模拟](../build/dev16/SP01/candidate/build/sp01/wx.html) · [抖音模拟](../build/dev16/SP01/candidate/build/sp01/tt.html) · [网页版](../build/dev16/SP01/candidate/sp01-web.html) · [直达首领前一波](../build/dev16/SP01/candidate/build/sp01/wx.html#boss)

## 操作

点波次右侧的 1×，单机停表。选 2× 或 3× 返回战斗，点空白取消，网页也支持 Esc。加速中点倍率一次回常速。普通战斗波在满速下约需 30 / 15 / 10 秒。暂停后继续保留当局倍率，读档、倒地、换角色、切后台、进出好友世界恢复 1×。首领入场时自动回常速，同一场可手动再选。好友房只显示带锁的 1×，点击说明原因，房间不会暂停。

试玩页采用临时存储，刷新即重开。选「试试首领回速」，点「继续冒险」，用第 4 波最后 15 战斗秒体验加速及第 5 波回速。分镜稿、试玩预置和临时存储均不进入小游戏主包。

## 实际构建画面

以下为 Edge 浏览器中执行独立构建的截图，微信、抖音采用模拟宿主。原稿基于 390 × 693 安全内容区，运行画面按宿主缩放。

| 审批项 | 微信 | 抖音 | 网页 |
| --- | --- | --- | --- |
| SP01-01　选档暂停 | [选档](art/sp01/checked/wx_picker.png) | [选档](art/sp01/checked/tt_picker.png) | [选档](art/sp01/checked/web_picker.png) |
| SP01-02　战士觉醒与 2× | [战士](art/sp01/checked/wx_hero.png) | [战士](art/sp01/checked/tt_hero.png) | [战士](art/sp01/checked/web_hero.png) |
| SP01-02　3× 常驻与退出提示 | [清怪](art/sp01/checked/wx_speed3.png) | [清怪](art/sp01/checked/tt_speed3.png) | [清怪](art/sp01/checked/web_speed3.png) |
| SP01-03　首领入场与预警 | [自动回速](art/sp01/checked/wx_boss.png) · [震地](art/sp01/checked/wx_warning.png) | [自动回速](art/sp01/checked/tt_boss.png) · [震地](art/sp01/checked/tt_warning.png) | [自动回速](art/sp01/checked/web_boss.png) · [手动 3×](art/sp01/checked/web_override.png) |
| SP01-03　低帧率 | [降档](art/sp01/checked/wx_slow.png) | [降档](art/sp01/checked/tt_slow.png) | [降档](art/sp01/checked/web_slow.png) |
| SP01-03　同服四人 | [锁定 1×](art/sp01/checked/wx_party.png) | 已测平台隔离，未单独截取锁定画面 | [锁定 1×](art/sp01/checked/web_party.png) |

按钮位置、三档配色、暂停和单击回速与批准稿对应。小游戏使用原有画布圆角和字体，网页保留原生暂停图标与秒数。回速提示在首领生成时出现，实际震地时独立展示预警。提示高度按战斗提示条错开，首领入场和震地分开取帧，避免把回速提示误当作每次出招都会重置。

## 核验记录

- 严格 TypeScript 编译、网页打包、微信及抖音六分包构建通过。两个主包均 2,996,000 字节，总包各 9,286,632 字节。宿主无 DOM 初始化、图集回退和穿戴保存通过。
- [9 项倍速测试](../build/dev16/SP01/candidate/tests/sp01.test.mjs)通过。固定输入下，两职业各 6 个种子，1×、2×、3× 各跑 60 战斗秒，24 组加速对照的逐秒序列化战斗状态与 1× 一致。验证 30、45、60 帧，单次长帧、持续低帧、同场手动覆盖、跨区、死亡及红闪时钟。
- [三端界面专项](../build/dev16/SP01/candidate/tests/sp01-ui.mjs)读取实际构建，控制渲染帧时间，100 毫秒分别推进 200 / 300 毫秒。核对取消、选档不补算、暂停、回速、重载、低帧降档、首领入场、后续手动加速和小游戏切后台。[独立试玩检查](../build/dev16/SP01/candidate/tests/sp01-preview.mjs)覆盖三个入口的首次走位、第 4 波、觉醒和临时存档隔离。
- 原双端界面回归覆盖多指、旧档、坏档、转职、复活、装备、图鉴、地图和音效。小游戏四人移动、离队重连、平台隔离和网页四窗口救援、技能、换装、房主重入通过。网页四窗口的穿戴响应等待曾超时，专项运行将等待上限从 12 秒调到 45 秒，并同时等待点击与响应，保留原有八槽断言，复测通过。
- 首轮回归发现无受击特效的联机快照仍可触发短震，已补回判定。两项分包检查最初读了预览目录，改用与独立六分包构建匹配的 TEST_PUBLIC_SPLIT=1。[最终串行记录](../build/dev16/SP01/serial-final.log)共 511 项，510 通过，HF01 联机旧伤一项超过原有 5 秒时限。未放宽该项断言或超时，单独按文件串行重跑 HF01、HF02 及分包共 [16 项全部通过](../build/dev16/SP01/targeted.log)。
- 尚未在微信、抖音真机验证持续 3× 的帧率、内存、发热、系统中断、保存耗时和触感。以上模拟结果不保证所有设备都能持续跑满 3×。

## 局部合入注意事项

1. 仅取副本的 client/battleSpeed.ts、mini/speed.ts、mini/hud.ts、mini/start.ts、mini/rewards.ts、hurtCamera.ts、main.ts 和 index.html 增量。测试及试玩脚本位于 tests/sp01*、tests/mini-party-ui.mjs、tests/party-ui.mjs 和 tools/build-sp01.mjs。共享战斗规则、掉率、资产、存档键及联机协议保持原样。
2. 每次加速都按每步 1000 / 60 毫秒执行，单帧至多 6 步。每一步处理奖励、死亡、出怪、存档和首领保护，再绘制一次。连续两个约 1 秒窗口的实际推进均低于目标 90% 才降一档，不自动升档。1× 小游戏沿用 5 步上限，网页常速仍按原单帧时间推进。
3. 开发过程中 [dev.16.0.7](release_16_0_7.md) 已另行发布。本副本不含该版负重，main.ts、mini/start.ts、mini/rewards.ts 存在重叠，后续由发布会话按届时最新归档合入。dev.16.0.7 主包为 2,999,122 字节，只余 878 字节。本专项相对 dev.16.0.6 净增 3,704 字节，直接相加估算约 3,002,826 字节。实际合并前须腾出空间并复测主包，禁止覆盖新版源文件或直接用本副本发布。
