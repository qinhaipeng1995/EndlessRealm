# 无尽荒境 dev.16.0.31 公共测试

2026-12-24　接续 [dev.16.0.30](release_16_0_30.md)，按已批准的 [JV07-01～03 R1](art/jv07/review.md) 接入六职业八槽换装。

[原稿与运行对照](jv07.html) · [穿戴明细](jv07.md) · [离线触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页入口](../index.html) · [启动网页四人房](../start-party.cmd)

![六职业出手，从左至右为原装、晨风、星砂、青岚、混搭](art/jv07/play/field_strike.png)

## 穿戴变化

- 六个职业分别显示晨风、星砂和青岚。穿脱时按装备槽独立更新，战斗中主武器跟随出手动作，队友沿用已有外观快照。
- 试衣沿用各职业现有基模。御剑使合入 R7 三套肩饰、襟片及浅色下装，保留马尾和金边。其余职业通过肩袖、武器和冠帽区分。战斗与图集预览使用分层裁片，立体试衣使用模型部件。
- 基础服装图 324 × 324，高清图 864 × 864，按需使用原 wardrobe 分包。内存告警降回基础档，衣边和饰品细节较少。保留六分包、90 段音频、原存档、4399 服务与联机协议，不改变装备数值和战斗判定。
- 双端主包各 2,930,594 字节，余 69,406 字节，较上一版增加 91 字节。每端总量 10,979,491 字节。

## 下载与校验

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信](../releases/dev16.0.31/endless-wx-v0.9.0-dev16.0.31.zip) | 168 | `17e2b7b01883795bed62b27271d97c2b81026e0960b255b30126bb363943688a` |
| [抖音](../releases/dev16.0.31/endless-tt-v0.9.0-dev16.0.31.zip) | 168 | `73b0ed2803adbf8fb26079b032e5a544e3bb85afdd1f06f04b2e72721ea3d22d` |
| [本机四人](../releases/dev16.0.31/endless-mini-party-v0.9.0-dev16.0.31.zip) | 67 | `bcb31c6c921e26f293d8c03d2be3b06fe64491a22c5025534eedd9cbeeed19de` |
| [网页四人](../build/integration_16_0_31/build/jv07/endless-web-party-dev16.0.31.zip) | 197 | `fe101b1ec22274417a504de6cda4ba18ae1959480cb9bf06e72e084188be1db8` |

## 验收

- 类型检查、网页及双端构建通过。[全量 720 项](../build/integration_16_0_31/serial-final.log)与[公共专项 52 项](../build/integration_16_0_31/public-tests.log)均无失败或跳过。正侧背各 24 种穿戴，御剑使换剑、全卸后重穿与起始帧像素一致。
- 双端完整界面、试衣回退、旧档升级、四人同步觉醒、品质强化、切后台与重入通过。发布后复查 342 个公共构建文件，12 个构建增量及 36 个源文件、资源与清单增量。三份压缩包逐项比对。网页四人包另验 197 个文件和本机 HTTP 入口。
- [微信四人](../build/integration_16_0_31/public-wx.log) · [抖音四人](../build/integration_16_0_31/public-tt.log) · [双端解压试衣](../build/integration_16_0_31/public-mobile.log) · [本机四人解压](../build/integration_16_0_31/public-extract.log) · [网页服务](../build/integration_16_0_31/public-web.log)。手机画面为本地 Edge 宿主模拟，未做微信或抖音真机测试。

后续按 [touched.json](../build/integration_16_0_31/touched.json)、[input.json](../build/integration_16_0_31/input.json) 与 [release.json](../build/integration_16_0_31/release.json) 局部核差。保留 client/assets/cloth_fit.webp、client/mini/assets/cloth_fit.webp、两端 wardrobe 下的 cloth_fit_d26957b65753b70d.webp 和 R7 试衣资源。切换前备份在同级 previous。
