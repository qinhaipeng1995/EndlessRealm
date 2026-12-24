# 无尽荒境 dev.16.0.37 公共测试

2026-12-24　接续 [dev.16.0.35](release_16_0_35.md)。.36 暂缓。本次合入熔岩山脉和龙骨荒原的四人密集战斗优化。[双端同帧实绘](jv05_perf30.html) · [完整帧时间与画面验证](jv05_perf30.md)

[微信预览](../build/mini/mini-wx.html) · [抖音预览](../build/mini/mini-tt.html) · [网页单机](../index.html) · [本机四人启动](../start-party.cmd)

## 复测场景

1. 四人分别穿满八槽并在同一战区觉醒，向密集的熔芯果冻和龙骨冲锋手移动。流畅档场内有 60 只及以上怪物时以 30 帧绘制。菜单、救援、插值和网络收包不受这项限制。高清保持原刷新节奏。
2. 留意熔岩自爆圈边缘和剩余时间，龙骨第一冲的双箭和下一冲的单箭。危险范围照旧，角色与召唤物密集时加强身边的预警外缘。首领与精英继续最后绘制提示。
3. 同一画面流血目标较多时，优先显示近身与精英的层数，其余以小标避让。大量同时命中时，显示彼此错开且不压住队员的飘字，保留火花、受伤、拾取和实际伤害。人物、怪物、特效图集、投影和装备不换档。
4. 重进、转屏、切后台或收到内存警告时释放临时地面图。宿主缺少 2D 离屏能力或采样倍率超过 2 时沿用原地面绘制。保留六分包、原存档、4399 地址和已有职业、首领、广告、手记功能。没有改动服务器战斗和同步规则。

本机 Edge 模拟流畅档，四人同区开场 260 只怪。微信与抖音各测熔岩、龙骨，常规负载均为 30.0 帧/秒，三倍 CPU 减速下26.4～28.4 帧/秒。未跑实体手机和公网弱网。

## 下载

| 包 | 文件数 |
| --- | ---: |
| [微信](../releases/dev16.0.37/endless-wx-v0.9.0-dev16.0.37.zip) | 169 |
| [抖音](../releases/dev16.0.37/endless-tt-v0.9.0-dev16.0.37.zip) | 169 |
| [小游戏本机四人服务](../releases/dev16.0.37/endless-mini-party-v0.9.0-dev16.0.37.zip) | 70 |
| [网页四人版](../build/integration_16_0_37_jv05/build/jv05-hot/endless-web-party-dev16.0.37.zip) | 201 |

双端主包各 2,893,684 字节，余 106,316 字节。总包各 11,196,621 字节。分包与贴图保持原文件。以上为本机公共测试，未上传平台。

## 验收和交接

- 候选通过[严格编译](../build/integration_16_0_37_jv05/strict.log)、[783 项串行测试](../build/integration_16_0_37_jv05/regression.log)、[四席录制](../build/integration_16_0_37_jv05/replay.log)、[两档战场采样](../build/integration_16_0_37_jv05/hot.log)和[三端界面验证](../build/integration_16_0_37_jv05/checked.json)。四人战区峰值 260 只，测试使用本机浏览器模拟，未覆盖真机温升及公网延迟。
- 切换后核对 344 个公共文件与 4 个包，复跑[142 项专项](../build/integration_16_0_37_jv05/public-focus.log)、[小游戏四人房](../build/integration_16_0_37_jv05/public-download.log)、[微信](../build/integration_16_0_37_jv05/public-wx.log)、[抖音](../build/integration_16_0_37_jv05/public-tt.log)、[网页四窗口](../build/integration_16_0_37_jv05/public-webParty.log)及[地域画面](../build/integration_16_0_37_jv05/public-regions.log)。
- 最终归档为 build/integration_16_0_37_jv05。接续时比对 [input.json](../build/integration_16_0_37_jv05/input.json)、[touched.json](../build/integration_16_0_37_jv05/touched.json) 与 [release.json](../build/integration_16_0_37_jv05/release.json)。前版留在 previous。旧 build/integration_16_0_37 包含未发布的 .36 预演，禁止回写。后续处理四人流血牌与帧率时保留同一个显示上限和一个调度入口。
