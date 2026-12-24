# 无尽荒境 dev.16.0.28 公共测试

2026-12-24　接续 [dev.16.0.27](release_16_0_27.md)，合入已批准的 [JV02-01～03 R1](art/jv02/review.md)。[战斗与试衣实绘](art/jv02/play/index.html)可切换平台、动作与回退状态。

[打开触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页入口](../index.html) · [动作说明](jv02.md)

![微信宿主模拟的剑士、血怒战士待机、左右跑和走攻](../build/integration_16_0_28/build/jv02/public/overview.png)

## 版本内容

- 剑士使用蓝围巾、短衣和窄刃，血怒战士使用角冠、红披肩、重甲和宽刃。战斗、队友与图集试衣按职业显示，换剑隐藏原刃。三视图用于前视试衣和动作体积校对。
- 沿用原画动作渲染，以 12 个立体烘焙步相驱动跑步。第三斩使用双手举剑和压身命中，降低特效时收起刃尖碎火。网页实验 3D 与可旋转试衣仍沿用既有模型管线。
- 新增的 `vanguard_4700973ff4eea5d1.webp` 为 257,420 字节，放在现有 `guide` 分包。双端主包各 2,966,222 字节，余 33,778 字节，每端总量 11,405,353 字节。保留六分包、御剑使 R7、星兽与觉醒、首领与地域怪、弱网重连和原存档。
- 未调整伤害、职业数值、技能时钟、联机协议或存档键。未上传平台，未消耗 Meshy 积分。

## 核对结果

[50 张公共运行截图](../build/integration_16_0_28/public-shots.log)中，30 张与候选文件一致，其余 20 张的[角色区域对照](../build/integration_16_0_28/build/jv02/comparison.png)按左候选、右公共排列。战场掉落物、飘字和截图时点有差异。双端各职业的姿势编号和 12 步记录一致。

- [严格编译](../build/integration_16_0_28/strict.log)、[692 项串行测试](../build/integration_16_0_28/serial-final.log)、[旧档迁移](../build/integration_16_0_28/upgrade.log)和[试衣、四人同房](../build/integration_16_0_28/ui/status.log)通过。网页和小游戏宿主均核对四人移动和离队重入。
- 发布后 [125 项专项](../build/integration_16_0_28/public-tests.log)通过。复核[双端和网页战斗](../build/integration_16_0_28/public-motion.log)、[网页图集试衣](../build/integration_16_0_28/public-fit.log)、[离线与缺包](../build/integration_16_0_28/public-fallback.log)。手机展示为本地微信与抖音宿主模拟，尚未在实体设备上验证。
- [340 个公共文件与三包核对](../build/integration_16_0_28/public-check.log)、[小游戏四人解包启动和四席验证](../build/integration_16_0_28/public-party-smoke.log)、[网页四人包启动和资源比对](../build/integration_16_0_28/public-web.log)均通过。

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信](../releases/dev16.0.28/endless-wx-v0.9.0-dev16.0.28.zip) | 167 | `3337e379effd9e2b34128d8ba00c3d89b35392324fc9ab8dd653a2f030a97087` |
| [抖音](../releases/dev16.0.28/endless-tt-v0.9.0-dev16.0.28.zip) | 167 | `780876368e7bc5d286122297d5db5af6b1ad5540a2b588dabac2baed574d53d0` |
| [小游戏四人](../releases/dev16.0.28/endless-mini-party-v0.9.0-dev16.0.28.zip) | 67 | `b671db0f4d700bbb609c133b41bfa7531c34f541c88871a0b89e3a59b9675aa6` |
| [网页四人](../build/integration_16_0_28/build/jv02/endless-web-party-dev16.0.28.zip) | 194 | `043191d4c088190df3ebf7b2549e95db4e8f7fc5bf2a9415ee912d63f9369a08` |

后续以 [build/integration_16_0_28](../build/integration_16_0_28/) 的 [touched.json](../build/integration_16_0_28/touched.json)、[input.json](../build/integration_16_0_28/input.json) 和 [release.json](../build/integration_16_0_28/release.json) 核差。保留 `previous` 及原发行件。挂点位于 `client/vanguard.ts` 与 `client/vanguardFrames.ts`。
