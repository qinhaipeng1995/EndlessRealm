# 无尽荒境 dev.16.0.40 · 法系四人跑动施法

2026-12-24　接续 [dev.16.0.39](release_16_0_39.md)，合入已审 JV03-01～03 R1 的联机表现优化。流畅档四人怪群战以每秒 30 帧为目标。保留同款原画、12 步相、三套八槽穿戴、反向出手、怪物攻击预警、联机判定与存档。未引入暂缓的 .36 预演。

[合并前后实绘](art/jv03/perf30/index.html) · [双端帧率与核验方法](jv03_perf30.md) · [微信触控](../build/mini/mini-wx.html) · [抖音触控](../build/mini/mini-tt.html) · [网页试玩](../index.html)

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信小游戏](../releases/dev16.0.40/endless-wx-v0.9.0-dev16.0.40.zip) | 170 | `85fdfffdf984c9ee7e4570c26a978428db5091e9af326f40e025e2a6a58d06d6` |
| [抖音小游戏](../releases/dev16.0.40/endless-tt-v0.9.0-dev16.0.40.zip) | 170 | `60be362778c3b0c94911ea8595e201f00acc7ee7dfdeb9011f410bfda655b840` |
| [小游戏四人联机包](../releases/dev16.0.40/endless-mini-party-v0.9.0-dev16.0.40.zip) | 70 | `67bf4922d963636be6c27e52a7ec256aa8c023fc1788174d7e804666bf0c3c1b` |
| [网页四人包](../build/integration_16_0_40/build/jv03-30/endless-web-party-dev16.0.40.zip) | 201 | `c782801973d0a2efcd36091045b81665b31b099b6bf7910ede319cf6d089872e` |

网页四人包解压后运行 `start-party.cmd`。小游戏四人包解压后运行 `start-mini.cmd`，保留原 4399 地址，微信、抖音各自建房。

## 验收和交接

- 微信、抖音主包各 2,992,069 字节，余 7,931 字节，各保留六分包。三职业仍使用原高清和基础图集，无新增下载图。
- 候选通过严格类型检查、813 项串行测试和 165 项专项测试。公共切换后复核 346 个构建文件、16 项源码与测试差异、三份 ZIP 和网页四人包，复测四人入房、断线重连、穿戴、觉醒、施法及同帧画面。浏览器低端档模拟仍有长帧，实体手机持续发热和实际网络未覆盖。
- 从 `build/integration_16_0_40` 接续，按 [touched.json](../build/integration_16_0_40/touched.json)、[input.json](../build/integration_16_0_40/input.json)、[release.json](../build/integration_16_0_40/release.json) 核差。旧文件见 `previous`。继续保留 JV02 的 CrowdPace、CrowdFloor、JV07 装具和 JV03 施法定位，后续变更小程序画质时复测内存告警与透明角色回退。
