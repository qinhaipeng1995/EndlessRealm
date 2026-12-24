# 无尽荒境 dev.16.0.17 公共测试 · 单机战斗倍速

2026-12-23　SP01-R2-PUB 接续 [dev.16.0.16](release_16_0_16.md)。用户“可以，按这个来”批准 [SP01-01 R2 选档面板](sp01_r2.md)，接续 [SP01 R1 时钟规则](sp01.md)、主包优化和发布后复测。保留御剑使 R5 和石桥接岸。保留首剑、装备回收、武器保养、陷阱、营地、精灵、强化和前序战斗逻辑。

[公共微信入口](../build/mini/mini-wx.html) · [公共抖音入口](../build/mini/mini-tt.html) · [网页版](../index.html) · [免存档试第 4 波](../build/integration_16_0_17/build/sp01/wx.html#boss) · [独立稿与截图](sp01_acceptance.md)

[切换微信、抖音和网页，查看批准稿与六种运行状态](sp01_r2.html)。独立试玩只使用内存存档，刷新可重开。

## 使用方法

单机点波次右侧的 **1×**，选档期间战斗停表。选 **2×** 或 **3×** 后玩家、敌人、弹道、冷却与波次同步加速。点空白取消，网页还可以按 Esc。加速中点当前倍率一次回到常速。

| 场景 | 实际行为 |
| --- | --- |
| 满速时普通波 | 1× 约 30 秒，2× 约 15 秒，3× 约 10 秒 |
| 第一次进入首领战 | 回到 1×，仍可手动加速。危险提示优先显示 |
| 暂停、存档 | 暂停再继续保留本局倍率。读档、切后台、倒地、切角色或进出好友房重置为 1× |
| 地面装备 | 按前台有效游玩时间保留 90 秒。3× 打 30 秒后仍约剩 60 秒，新手首剑继续保留 |
| 低帧 | 按固定步长结算，加速时每帧最多 6 步。连续两个一秒窗口都低于目标的 90% 时降一档，不自动升档 |
| 好友房 | 同服时钟固定 1×，点带锁倍率只显示说明。双平台仍然隔离，服务地址沿用 4399 |

## 公共构建截图

[审批图](art/sp01/r2/sp01_01_r2.png) · [同机位抖音实绘](art/sp01/pub_16_0_17/tt_picker.png)。用独立书页、沙漏、三种蜜糖果冻切片，按运行时绘制倍率、时间、勾选和关闭按钮。按实际角色头顶位置收短面板，背景沿用实时战场。插画缺失时仍可选档。

| 平台 | 选档 | 双倍 | 三倍 | 首领 | 预警 | 低帧 |
| --- | --- | --- | --- | --- | --- | --- |
| 微信模拟 | [选档](art/sp01/pub_16_0_17/wx_picker.png) | [2×](art/sp01/pub_16_0_17/wx_speed2.png) | [3×](art/sp01/pub_16_0_17/wx_speed3.png) | [回速](art/sp01/pub_16_0_17/wx_boss.png) | [手动 3×](art/sp01/pub_16_0_17/wx_override.png) | [降档](art/sp01/pub_16_0_17/wx_slow.png) |
| 抖音模拟 | [选档](art/sp01/pub_16_0_17/tt_picker.png) | [2×](art/sp01/pub_16_0_17/tt_speed2.png) | [3×](art/sp01/pub_16_0_17/tt_speed3.png) | [回速](art/sp01/pub_16_0_17/tt_boss.png) | [手动 3×](art/sp01/pub_16_0_17/tt_override.png) | [降档](art/sp01/pub_16_0_17/tt_slow.png) |
| 网页 | [选档](art/sp01/pub_16_0_17/web_picker.png) | [2×](art/sp01/pub_16_0_17/web_speed2.png) | [3×](art/sp01/pub_16_0_17/web_speed3.png) | [回速](art/sp01/pub_16_0_17/web_boss.png) | [手动 3×](art/sp01/pub_16_0_17/web_override.png) | [降档](art/sp01/pub_16_0_17/web_slow.png) |

[微信模拟四人房](art/sp01/pub_16_0_17/wx_party.png) · [网页四人房](art/sp01/pub_16_0_17/web_party.png)

## 容量与发行包

微信、抖音主包均为 **2,989,065 字节**，较前版增加 26,485 字节，距离 3,000,000 字节上限还有 **10,935 字节**。单端全包 10,923,425 字节。保留六分包、90 条 MP3、原基础图与高清图、Three.js 许可和原存档键。无需二次压缩素材。独立试玩的临时存档和预置关卡不进公共包。

| 下载 | 文件数 | ZIP 字节 | SHA-256 |
| --- | ---: | ---: | --- |
| [微信](../releases/dev16.0.17/endless-wx-v0.9.0-dev16.0.17.zip) | 160 | 10,174,177 | `fe062f9a820b9542cd2a1da4b60d726bdce9c914937b900d5068ef2e6c4dae4a` |
| [抖音](../releases/dev16.0.17/endless-tt-v0.9.0-dev16.0.17.zip) | 160 | 10,174,171 | `e16b8ac01e4b6579b32267cacbc734b71b36a6737b6b648296f8096ba06c9548` |
| [本机四人](../releases/dev16.0.17/endless-mini-party-v0.9.0-dev16.0.17.zip) | 65 | 23,348,054 | `7b514a488e195375e2512fdc0a440cde9b461387c97fbe045dfe49fb70337c89` |

## 验收与交接

- 切换后的 [公共专项回归](../build/integration_16_0_17/public-focused.log) 共 42 项。另有 [公共入口五组复测](../build/integration_16_0_17/public-ui/status.log) 和 [发行版解压联机](../build/integration_16_0_17/public-zip.log)。后续由 SC01-PUB 从本版接续。

- [九组触控核验](../build/integration_16_0_17/build/sp01/phone-check/out.json)包括三端 320 × 700 和 430 × 932 的实绘触点，另在 360 × 640 主动模拟图集解码失败，确认标题、三档、时间和关闭按钮可用。

- 严格编译通过，[串行回归](../build/integration_16_0_17/serial-final.log) 613 项通过，失败、跳过、取消均为 0。覆盖 60、45、30 帧和低帧降档，两职业六组种子逐秒比对。
- [界面和宿主回归](../build/integration_16_0_17/ui/status.log)按每组最后一次结果复核 15 组。[旧档接续](../build/integration_16_0_17/upgrade.log)覆盖双端双职业、穿戴、搭配、冷却和重入。切换后在公共入口复测倍速、装备计时和四人房锁定，并从发行目录解压验证四人服务。
- [发布清单](../build/integration_16_0_17/release.json)覆盖 326 个公共构建文件，实际更新 10 个构建文件及 [21 项源码、测试和工具](../build/integration_16_0_17/touched.json)。核对根目录和版本目录三份 ZIP，压缩包内逐项比对。旧包保留，回滚文件在 [previous](../build/integration_16_0_17/previous/)。
- 本机 Edge 无界面浏览器和模拟宿主验收。未在微信或抖音真机、开发者工具及线上弱网环境测试，持续 3× 的帧率、耗电与发热待实测。
