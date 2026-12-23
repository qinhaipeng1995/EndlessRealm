# 无尽荒境 dev.15.9.3 · 战斗与怪物美术

2026-12-23　CB02-PUB。基于 dev.15.9.2 局部整合 [CB01 战斗](cb01.md) 和 [CB02 美术](cb02.md)。用户已批准 CB01 四项 R1、CB02 两张 R1 和审图通过后的公共切换与 Git 推送。

[微信包](../releases/dev15.9.3/endless-wx-v0.9.0-dev15.9.3.zip) · [抖音包](../releases/dev15.9.3/endless-tt-v0.9.0-dev15.9.3.zip) · [本机四人包](../releases/dev15.9.3/endless-mini-party-v0.9.0-dev15.9.3.zip)

下载四人包后完整解压，用 Node.js 24 运行 start-mini.cmd。单机可直接打开包内 build/mini/mini-wx.html。开发目录的 build/mini 和 client/play.js 属于本地构建，仓库源码还保留独立专项，复测本版请用上述归档。

## 实际战斗画面

下列截图来自 Edge 模拟宿主，使用预置战况复现各阶段。设计图中的头发橙线不作为特效。保留既有角色、怪物比例及受击帧。金色纹路和火星通过运行时叠绘实现，未更换模型。圆形范围按实际半径，冲锋虚线只表示方向。普攻扇区绘在角色下方，贴身遮挡时另有侧边起手短线。流血仅在最近目标展开时间，密集时显示血滴与层数。

| [01 甲壳强化、硬直与流血](art/cb02/armor_r1.png) | [02 冲锋与近战](art/cb02/crowd_r1.png) |
| --- | --- |
| ![微信模拟蓄力](art/cb02/wx_1.png) | ![微信模拟侧移](art/cb02/wx_5.png) |
| [抖音](art/cb02/tt_1.png) · [震地与流血结束](art/cb02/wx_6.png) | [抖音](art/cb02/tt_5.png) · [贴身起手](art/cb02/wx_3.png) · [网页](art/cb02/web.png) |

## 接续与核验

- 保留 CB01 依赖的同区战术、怪群让位与远程首波配置。人物与敌人相互阻挡，剑杖普攻附带硬直、三击流血。普通波停援缩至 2 秒，首领波保留 4 秒。未合入 ER16-B 装备经济、RV01、HF01 或 SK01。
- 地域图采用既有高清图集进入 monsters 分包，基础图重新烘焙。六分包、90 条音频、双端存档键、browser-only. 前缀、4399 本机服务和 Three.js 许可保留。微信、抖音各主包 2,906,994 字节，总包 8,478,254 字节。
- build/integration_15_9_3 严格编译，TEST_PUBLIC_SPLIT=1 串行测试 353 项通过。网页读档、运行、移动、暂停存档，双端 mini-ui、mini-party-ui、mini-wardrobe-host、网页四窗口联机通过。网页 ui 首次缺少旧版画廊测试文件，补齐后重测通过。最终补上贴身起手短线与精简画质分支后重建并重跑双端模拟及网页战斗测试。
- tools/pack-mini.ps1 -Version 15.9.3 逐项校验 ZIP，双端各 143 项，四人 52 项。发布前核对上版 290 个文件，局部替换 10 项、新增 2 项。node build/integration_15_9_3/publish.mjs --check 核对 292 个文件与三包。保留上版归档及 previous，回退清单见 delta.json。
- 未测微信、抖音原生设备、真实弱网、长期经济和平台审核。当前为项目公共测试包。
