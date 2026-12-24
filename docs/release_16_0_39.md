# 无尽荒境 dev.16.0.39 · 四人近战流畅度

2026-12-24　接续 [dev.16.0.38](release_16_0_38.md)。仅接入已通过的 JV02-01～03 R1 相关跑攻、换装显示与联机帧耗优化。保留 .37 怪物和 .38 试衣加载修复，未引入暂缓的 .36 预演。

[战斗画面与逐档数据](art/jv02/perf30/index.html) · [测试方法与限制](jv02_perf30.md) · [微信触控](../build/mini/mini-wx.html) · [抖音触控](../build/mini/mini-tt.html) · [网页游戏](../index.html)

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信小游戏](../releases/dev16.0.39/endless-wx-v0.9.0-dev16.0.39.zip) | 170 | `398c0f273179361703df16341cd9fc3ef8c0df4d10082589fff248ec387c41c6` |
| [抖音小游戏](../releases/dev16.0.39/endless-tt-v0.9.0-dev16.0.39.zip) | 170 | `43b90836b4d249fab171b25c87926a464c5916918973cc119fd8bf5757bfa118` |
| [小游戏四人联机包](../releases/dev16.0.39/endless-mini-party-v0.9.0-dev16.0.39.zip) | 70 | `e5ae996f3f68bf555cf075060f5310835c862bda4d5afbc9dfa41fe86f6438ce` |
| [网页四人包](../build/integration_16_0_39/build/jv02-30/endless-web-party-dev16.0.39.zip) | 201 | `63fe07120d15a82d220af74ade191fbac6f3bd58be43eee38e4b54c2910ba33a` |

网页四人包解压后运行 start-party.cmd，小游戏四人包解压后运行 start-mini.cmd。保留原 4399 地址，微信与抖音分开建房。

## 回归与交接

- 双端各六分包，主包 2988304 字节，余 11696 字节。轻量动作贴图仅按需解码，保留高清原图与旧设备回退。
- 807 项串行、25 项公共专项与两个平台四席房、动作及网页包复核通过。校验 346 个公共文件、三份发布 ZIP 和网页四人包。帧率为本机低端档模拟，重压时仍可能掉帧。
- 下一组从 `build/integration_16_0_39` 接续，以 touched.json、input.json、merged.json 与 release.json 逐项核差。保留 previous、blade_lite.webp、tools/build-mini.mjs、四席计时及地表缓存、原存档与已上线内容。JV02-30 下的早期副本仅供诊断。
