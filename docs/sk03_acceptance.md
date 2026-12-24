# SK03 R1 · 合招追踪、提醒与试招独立验收

后续已合入 [dev.16.0.9 公共测试](release_16_0_9.md)。[合并版运行对照](../build/integration_16_0_9/build/sk03/index.html)保留新版桥面和危险提示。以下是独立候选阶段的记录。

2026-12-23　用户“三项按图开发并测试”批准 [SK03-01～03 R1](sk03.md) 的[效果图](art/sk03/overview.png)与[交互](sk03.html)。已在 [dev.16.0.6](release_16_0_6.md) 的独立副本完成三项功能，待公共整合。公共测试目录与发布包保持原状。

[九组图与试玩](sk03_play.html) · [剑士](../build/dev16/SK03/candidate/build/sk03/sword.html) · [法师](../build/dev16/SK03/candidate/build/sk03/mage.html) · [冲锋预警](../build/dev16/SK03/candidate/build/sk03/risk.html)

## 怎么试

1. 进入剑士试玩，在暂停页点「技能图鉴 → 合并升级 → 追踪目标 → 返回选卡」。中间的飞剑轮 2 有焚月剑轮标记。选卡收起后点右侧「升级 ×1」。
2. 选中飞剑轮 2，右下提示「焚月剑轮等 2 组可换」。点右上角暂停，再进图鉴，先取消替换，再确认替换。法师可改追寒霜剑域。冲锋预警样例只保留暂停键小圆点。
3. 点图鉴右上角「演示」，选御雷飞剑，在密集小怪和单个首领之间切换。可以切换一到三阶、重播、调速及暂停。三个链接都使用内存进度，刷新后恢复样例。

## 运行截图与差异

| 追踪 | 选卡 | 新搭配 | 换组确认 |
| --- | --- | --- | --- |
| ![追踪](../build/dev16/SK03/candidate/build/sk03/shots/sword_track.png) | ![选卡](../build/dev16/SK03/candidate/build/sk03/shots/sword_cards.png) | ![提醒](../build/dev16/SK03/candidate/build/sk03/shots/sword_notice.png) | ![确认替换](../build/dev16/SK03/candidate/build/sk03/shots/sword_confirm.png) |

截图来自小游戏构建的手机比例浏览器模拟。以同一 9 级角色、第三波和同一组技能核对，补画追踪准星，单组停用与启用按稿同行显示。两组同时变化时分行列出全部名称。游戏采用画布文字和图集，字距、圆角、怪物表情和特效取帧与审稿存在细微差异。网页沿用原滚动面板和网页角色渲染。

[三阶群怪](../build/dev16/SK03/candidate/build/sk03/shots/sword_group.png) · [三阶首领](../build/dev16/SK03/candidate/build/sk03/shots/sword_boss.png) · [预警让位](../build/dev16/SK03/candidate/build/sk03/shots/risk_warning.png) · [法师改追](../build/dev16/SK03/candidate/build/sk03/shots/mage_retarget.png) · [网页图鉴](../build/dev16/SK03/candidate/build/sk03/shots/web_book.png)

## 验证

- 严格编译通过。[串行回归](../build/dev16/SK03/candidate/verified.log) 507 项全过，0 跳过。图标、替换排列与提示文案微调后，重建网页和双端，复跑[技能及职业 45 项](../build/dev16/SK03/candidate/final-skills.log)，全部通过。六配方 × 三阶 × 两靶位共 36 组逐一比对 R1 模拟的伤害、总命中和附加命中。
- [专项运行](../build/dev16/SK03/candidate/status.log)覆盖双端技能交互、存档重载、四人重连与觉醒、装备保护、背包、图鉴、三档画质与图集。职业试玩首次缺独立页面，使用已有构建脚本补齐后复测通过。[新流程回归](../build/dev16/SK03/candidate/sk03-ui.log)含剑士、法师、危险状态、重载与网页试招。[对照页](../build/dev16/SK03/review/links.log)在 390 和 1280 像素宽下核对九组图片和四个入口。
- [联机追踪](../build/dev16/SK03/candidate/sk02-online---tracking.log)使用本机服务和实际浏览器。第一次提交模拟旧技能点，服务端拒绝，不产生未读。重新选择成功后只扣一点，保留冰火双生，两个新配方同时记为未读。打开图鉴后清除，追踪单独保存在本机当前账号。第二账号检查搭配、重复操作、过期请求与重连恢复。
- [微信](../build/dev16/SK03/candidate/build/mini/wx-sizes.json)和[抖音](../build/dev16/SK03/candidate/build/mini/tt-sizes.json)六分包预算构建各为 2,998,744 字节主包，余 1,256 字节，总包各 9,289,376 字节。后续版本接入前需按当时基线重新量包。
- 没有变更选卡顺序、掉率、既有技能伤害、冷却、正式存档结构或服务端协议。追踪和未读是本机偏好，跨设备不同步。未测微信、抖音真机、安全区特例、实际弱网和长时间功耗。

## 后续局部整合

按 [16 项增量哈希](../build/dev16/SK03/candidate/sk03-manifest.json)对照 dev.16.0.6。保留后续版的客户端入口、预警、角色与装备变化，合入 client/skillGoal.ts、fusionPractice.ts、fusionInfo.ts、skillPanel.ts、main.ts、mini 的 hud、skills、demo、start 和 shared/skillTrial.ts。独立试玩脚本及测试不进公共包。回归 tests/sk03.test.mjs、sk03-ui.mjs、sk02-online.mjs --tracking、SK02、职业和双端套件，不整体回写独立工程。
