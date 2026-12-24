# 无尽荒境 dev.16.0.42 公共测试

2026-12-24　接续 [dev.16.0.41](release_16_0_41.md) · [毒池动画与齐射对照](art/jv04/pool/r2_play/index.html) · [四人房帧率与测试范围](jv04_perf30.md)

[微信小游戏](../releases/dev16.0.42/endless-wx-v0.9.0-dev16.0.42.zip) · [抖音小游戏](../releases/dev16.0.42/endless-tt-v0.9.0-dev16.0.42.zip) · [小游戏四人包](../releases/dev16.0.42/endless-mini-party-v0.9.0-dev16.0.42.zip) · [网页四人包](../build/integration_16_0_42/build/jv04-30/endless-web-party-dev16.0.42.zip)

[微信触控试玩](../build/mini/mini-wx.html) · [抖音触控试玩](../build/mini/mini-tt.html) · [网页试玩](../index.html)

## 本版变化

毒池采用通过审图的 JV04-P01 R2。半透明液膜下能看见地表，药液缓慢流动，气泡错峰破裂。最后半秒液面开始收缩，等边界和读秒消失再进入。绿色种子在雨天保留亮边，月牙经过紫色怪物或毒池时有深色弧背。毒瓶落点和攻击预警继续显示在技能层之上。

四人密集怪潮保留原有 30 帧目标和地表缓存，增加普通怪稳定姿势复用，精简重复的远处血条。内存告警时回退。未改毒池范围、时长和叠层，未改弹道、攻击频率、联机服务和原存档。保留两端无广告位 ID 时隐藏视频入口的规则。

## 验收与接续

- [完整串行](../build/integration_16_0_42/regression.log) 825 项，[候选专项](../build/integration_16_0_42/focus.log)及[公共专项](../build/integration_16_0_42/public-focus.log)各 154 项通过。[三端战斗画面](../build/integration_16_0_42/game-public.log)覆盖普通怪、蓄力、齐射、雨景和回退。[公共入口](../build/integration_16_0_42/public-ui.log)复测复活、领取、换组、强化与地图。
- [两端解包与四人房](../build/integration_16_0_42/public-download.log)复核微信和抖音各 170 项、小游戏联机包 70 项及重连与重复请求。[网页四人包](../build/integration_16_0_42/public-webZip.log)复核 201 项和本机服务。未上传平台。低端档模拟结果仍有长帧，未做真机持续性能承诺。
- [接收清单](../build/integration_16_0_42/input.json)、[改动清单](../build/integration_16_0_42/touched.json)、[逐文件摘要](../build/integration_16_0_42/source.json)与[发行清单](../build/integration_16_0_42/release.json)可查。归档位于 `build/integration_16_0_42`，旧版变化文件和构建备份在 `previous`。共 14 个源文件、测试与素材变化，10 项构建变化，核对 346 个公共文件。
- 网页入口 `client/web.ts`，双端按 `node tools/build-mini.mjs --public-split --reuse` 构建，保持六分包。双端主包均为 2,996,089 字节，各余 3,911 字节。后续按最新归档局部接续，保留 `tools/venom-cell.mjs`、`tools/pack-jv04.mjs` 和双档 ranged.webp，避免旧毒池覆盖新稿。
