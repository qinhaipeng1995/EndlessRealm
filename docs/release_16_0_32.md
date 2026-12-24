# 无尽荒境 dev.16.0.32 公共测试

2026-12-24　接续 [dev.16.0.31](release_16_0_31.md)，合入已批准的 [AD01-01～06 R1](ad01.md)。[快速试玩](../build/dev16/AD01/try/index.html)可切换六个场景和共享额度用尽状态，使用临时存档。

[三端运行画面与 R1 对照](ad01_play.html)　·　[奖励、次数和验收说明](ad01_acceptance.md)　·　[微信预览](../build/mini/mini-wx.html)　·　[抖音预览](../build/mini/mini-tt.html)　·　[网页试玩](../index.html)

## 本次可测内容

六处每日共享 8 次。点选带视频图标的按钮才开始播放，完整观看并保存成功才扣次数。中途取消、加载失败、过期或重复回调不发奖。免费路径继续保留，四人战斗、倒地救援及重连期间不播放。

| 入口 | 奖励 | 单项上限 |
| --- | --- | --- |
| 单机首领倒地 | 原地满血，保护 5 秒。免费回营出营保护 8 秒 | 同一场 1 次，每日 3 次 |
| 首领额外补给 | 每箱 200 金币及 3 晶石 | 每次个人有效结算 1 箱，每天 5 箱 |
| 精灵赠礼 | 晶石 5、握芯 3、强化精粹 3。另有每日免费 200 金币 | 三份各 1 次，每天 3 次 |
| 营地强化师 | 10 级起每次得 3 点精粹，强化概率不变 | 每天 2 次 |
| 技能三选一 | 每次新换一组 3 张候选，保留升级点 | 每段单机冒险先免费 1 次，可再看 2 次 |
| 精灵寻物 | 送回所选整箱原物，背包不足先整理 | 每天 1 箱 |

**广告位待补充。** 本测试版使用明确标注的 4 秒模拟视频，没有真实广告收益。原生接口用两端独立占位值验证回调分支。测试结果不代表微信、抖音真机投放或结算。可连接服务时校准北京时间，离线按本机时间换日。同机同平台两职业共享额度，跨设备账号和服务端回执核验待正式接入。

## 检查记录

- [严格编译](../build/integration_16_0_32/strict.log)、[743 项全量串行测试](../build/integration_16_0_32/serial-final.log)、[双端原有界面、切后台与续玩](../build/integration_16_0_32/mini-ui.log)、[三端六处触控](../build/integration_16_0_32/ad01-ui.log)、[旧存档迁移](../build/integration_16_0_32/upgrade.log)均通过。原有宿主测试发现恢复前台时可能重复请求一帧，已移除新增的重置操作并复测。
- 六个主题插图打包为 254,040 字节的 `gifts.webp`，归现有 `guide` 分包。微信、抖音主包各 2,952,641 字节，余 47,359 字节。每端总计 11,255,578 字节。保留六分包、90 个音频文件、原存档键、前序职业挂点与换装、怪物及联机功能。
- [公共文件和三包核对](../build/integration_16_0_32/publish.log)覆盖 344 个公共构建文件、26 个改动文件和三份发行包。[公共专项](../build/integration_16_0_32/public-focused.log)　·　[公共三端触控](../build/integration_16_0_32/public-ad01-ui.log)　·　[四席解包测试](../build/integration_16_0_32/public-party-smoke.log)　·　[网页下载件与校时](../build/integration_16_0_32/public-web-zip.log)。
- 接续时核对 [输入清单](../build/integration_16_0_32/input.json)、[改动范围](../build/integration_16_0_32/touched.json) 和 [发行清单](../build/integration_16_0_32/release.json)。原版变更前文件保存在 `previous`。后续公共测试如需保留双端模拟，构建时使用 `--public-split --reuse --ad-preview`。

## 一项随机地图测试的复核

首次修复后回归中，原有等级同步测试有一次未命中。用同一批 1,200 个地图种子[对照 .31 与 .32](../build/integration_16_0_32/probe-camp.log)，两版均有相同的 75 个场景被营地阻挡，其他场景均命中两次。原用例随机生成地图，未排除攻击路径穿过保护区的情况。[首次日志](../build/integration_16_0_32/serial-first.log)和[复跑结果](../build/integration_16_0_32/serial-final.log)均保留。未改攻击判定和原测试断言。该随机用例今后仍可能受地图影响。

## 下载

[微信小游戏](../releases/dev16.0.32/endless-wx-v0.9.0-dev16.0.32.zip)　·　[抖音小游戏](../releases/dev16.0.32/endless-tt-v0.9.0-dev16.0.32.zip)　·　[小游戏四人联机](../releases/dev16.0.32/endless-mini-party-v0.9.0-dev16.0.32.zip)　·　[网页四人联机](../build/integration_16_0_32/build/ad01/endless-web-party-dev16.0.32.zip)
