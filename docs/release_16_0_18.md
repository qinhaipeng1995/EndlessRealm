# 无尽荒境 dev.16.0.18 公共测试 · 晨曦徽章

2026-12-23　SC01-PUB 接续 [dev.16.0.17](release_16_0_17.md)。用户“你按方案A来吧”选定[晨曦徽章 SC01-01 R1](sc01.md)，随后“你合并到公共包里面”授权本次合包。

[网页](../index.html) · [微信](../build/mini/mini-wx.html) · [抖音](../build/mini/mini-tt.html) · [选卡试玩](../build/integration_16_0_18/build/sc01/first.html) · [合招追踪](../build/integration_16_0_18/build/sc01/tracked.html) · [法师试玩](../build/integration_16_0_18/build/sc01/mage.html)

三个专项试玩点「继续冒险」即可操作，进度仅保留在本页。公共入口继续读取原存档，联机建议四人使用同一版客户端和服务包。

## 战斗中选技能

底部三张暖白金边卡突出招式图标、名称和本次收益，搭配条件单列。按住卡片有下沉和亮边反馈，松开选中，滑出取消。保留 320 毫秒防连点、6 秒收起与危险预警避让。收起后点「升级 ×N」重新展开。右下方有觉醒、营地或精灵服务时，升级入口上移。

金色指针跟随当前追踪的合招。技能出现顺序、伤害、学习成本与服务器确认保持原版规则。沿用倍速、石桥、御剑使、首剑保护、装备回收计时、武器磨损及机关。

| 初选 | 按住引雷剑 | 合招追踪 | 收起 |
| --- | --- | --- | --- |
| ![初选](art/sc01/pub_16_0_18/first.png) | ![按下](art/sc01/pub_16_0_18/down.png) | ![追踪](art/sc01/pub_16_0_18/tracked.png) | ![收起](art/sc01/pub_16_0_18/fold.png) |

以上为切换后本机 Edge 从公共入口载入预设战斗的截图。[网页窄屏](art/sc01/pub_16_0_18/web_320.png) · [网页追踪](art/sc01/pub_16_0_18/web_track.png) · [抖音法师](art/sc01/pub_16_0_18/mage.png) · [原批准稿](art/sc01/adefault_r1.png)

## 下载与核对

| 压缩包 | 包内文件数 | SHA-256 |
| --- | ---: | --- |
| [微信](../releases/dev16.0.18/endless-wx-v0.9.0-dev16.0.18.zip) | 161 | `bacb1fe9486cecfdd83a0755e912476f8b4857c165bf66ff364c5252260dae9a` |
| [抖音](../releases/dev16.0.18/endless-tt-v0.9.0-dev16.0.18.zip) | 161 | `861cdd7ded08f89262ba6956a523a2788d631ff4346fef33257020dfe7582151` |
| [本机四人](../releases/dev16.0.18/endless-mini-party-v0.9.0-dev16.0.18.zip) | 65 | `2a39bca05d860a069d2fbf6cce1e99a08ec64e36908c23b8d040c551de2b7382` |

- 两端主包各 2,998,573 字节，距离 3,000,000 字节上限还有 1,427 字节。总包各 10,932,933 字节。六组分包、90 条音频和原存档键均保留。
- 网页三格徽章为 336 × 112，小游戏使用 216 × 72 压缩透明贴图，5,904 字节。缺图时使用原技能图标。清理旧版不再触发的居中选卡绘制，保留双分支转职。
- 严格编译和 [618 项串行测试](../build/integration_16_0_18/serial-final.log)通过。[界面与联机测试](../build/integration_16_0_18/ui/status.log)按每组最后一次结果复核。遗失箱防重复和首领定位两个测试固定成品掉落输入，避免随机生成装备胚。实际掉落规则未改，装备胚另有回归覆盖。
- [双端双职业旧档](../build/integration_16_0_18/upgrade.log) · [公共入口复测](../build/integration_16_0_18/public-choice.log) · [公共专项 84 项](../build/integration_16_0_18/public-focused.log) · [四人重连](../build/integration_16_0_18/public-ui/status.log) · [发行包解压验证](../build/integration_16_0_18/public-zip.log)。
- 已核对 [328 个公共文件和三份包](../build/integration_16_0_18/release.json)，实际替换或增加 10 份构建文件及 [21 项源码、素材与测试](../build/integration_16_0_18/touched.json)。后续从 build/integration_16_0_18 局部合入，旧包与 previous 备份保留。
- 本机默认 Edge 同开四个网页时，[上一版](../build/integration_16_0_18/default-browser/old.log)和[本版](../build/integration_16_0_18/default-browser/new.log)均收到选卡成功回执，升级点从 1 降至 0。两版随后都在穿戴步骤出现连接超时，原因未确定。候选用软件渲染通过，公共入口用软件渲染并限制测试窗口刷新频率后，救援、选卡、穿戴同步和离队重连通过。服务器 4.5 秒超时、游戏帧率、客户端网络设置及原有断言均未改变。小游戏四人重连按原测试通过。
- 仅完成本机模拟和本机四人服务验证，未测微信、抖音原生真机和外网弱网，未向平台上传。
