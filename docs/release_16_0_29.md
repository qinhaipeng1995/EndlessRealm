# 无尽荒境 dev.16.0.29 公共测试

2026-12-24　接续 [dev.16.0.28](release_16_0_28.md)，按审批通过的 [JV03-01～03 R1](art/jv03/review.md) 更新法师与两位转职。

[三端施法与试衣对照](art/jv03/play/index.html) · [离线触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页入口](../index.html?class=mage) · [动作与验收说明](jv03.md)

![从上到下分别为法师、元素术士和星界召唤师，依次演示向前出手、向后举杖和收招](art/jv03/play/fx.png)

## 版本内容

- 三职业各有独立的战斗、受击、头像和图集试衣造型。小游戏装备页横拖可见正面、侧面和背面，换武器时替换原杖头。立体试衣与网页实验模型保留原有管线。
- 施法取蓝星中心、冰火双晶之间、翼珠中心为起点。移动时靴子跟随十二步相，前射、反向举杖和压杖收招使用同一套挂点。攻击扇区、射程、伤害与原有联机、存档规则不变。
- 保留御剑使 R7、剑士与血怒战士、星兽和觉醒、三首领、地域怪、装备与弱网修复。基础档 54,896 字节，高清档 262,870 字节。微信和抖音主包各 2,958,605 字节，余 41,395 字节。各端总量 11,154,318 字节，沿用六分包。

## 下载与验证

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信小游戏](../releases/dev16.0.29/endless-wx-v0.9.0-dev16.0.29.zip) | 167 | `5eea771fd26485bf09189744f1907a09cdc6025fb3e601d73990e8ed639ac63c` |
| [抖音小游戏](../releases/dev16.0.29/endless-tt-v0.9.0-dev16.0.29.zip) | 167 | `96757d0fd7109fac763a0d1da7601a90d3aa54be7852144b9ec8a26bbcadca21` |
| [四人联机包](../releases/dev16.0.29/endless-mini-party-v0.9.0-dev16.0.29.zip) | 67 | `1a5bc97f885a41e013328cf600eabeb508b419aa168dbda5d6f1150557989e03` |

已完成类型检查、[698 项串行测试](../build/integration_16_0_29/serial-final.log)、三职业施法与试衣、旧档升级、双端完整界面流程、四职业同房混装、觉醒与重入。发布前核对 340 个公共构建文件和三份压缩包的每个条目。微信与抖音使用浏览器模拟宿主，未做真机测试。

发布后通过 [42 项公共专项](../build/integration_16_0_29/public-tests.log)、[双端与网页运行](../build/integration_16_0_29/public-view.log)、[四人联机包实测](../build/integration_16_0_29/public-zip.log) 及 [340 份构建文件与三包复核](../build/integration_16_0_29/public-check.log)。

后续整合请以 [touched.json](../build/integration_16_0_29/touched.json)、[input.json](../build/integration_16_0_29/input.json) 与 [release.json](../build/integration_16_0_29/release.json) 为准。保留 `heroes` 中的 `mage_397f408fe1cc517e.webp` 与基础档 `assets/mage.webp`。旧包备份在同级 `previous`，已移出的旧高清图集在 `retired`。
