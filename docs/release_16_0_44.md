# dev.16.0.44 · 等级换图、回营与低区收益

2026-12-24　MAP01-PUB 接续 .43，网页、微信和抖音的本地公共测试包均已更新。原版 .43 发行件保留。

[公共触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页入口](../index.html) · [规则、收益与初测](map01_play.md) · [独立场景练习](art/map01/play/index.html)

## 测试包下载

- [微信小游戏](../releases/dev16.0.44/endless-wx-v0.9.0-dev16.0.44.zip) 和 [抖音小游戏](../releases/dev16.0.44/endless-tt-v0.9.0-dev16.0.44.zip) 各 174 项。
- [小游戏联机服务](../releases/dev16.0.44/endless-mini-party-v0.9.0-dev16.0.44.zip) 共 72 项。联机测试请配套使用本版服务端，内含等级配置、换图判定及组队集合。
- [网页四人包](../releases/dev16.0.44/endless-web-party-dev16.0.44.zip) 共 204 项。

## 本次变化

单人角色在低于推荐等级的地域战斗，普通波结束前会收到 5 秒预告，可以选择「再留一波」。普通复活默认回本人等级对应的营地，可手动切回原绑定或出生地。首领战、选卡、救援、寻回遗失物品等情形会顺延。四人房由 1 号位在营地发起集合，队员在营地确认后同行，邀请有效 15 秒。越级挑战保留原位置。

| 等级 | 1～9 | 10～19 | 20～29 | 30～44 | 45～59 | 60～79 | 80～100 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 地图 | 晨曦谷 | 幽暗森林 | 遗忘墓地 | 冰封峡谷 | 熔岩山脉 | 龙骨荒原 | 无尽深渊 |

低 1、2、3、4 档及以上的普通怪和精英按 80%、55%、35%、20% 给金币、经验、强化石进度和随机掉落。按击杀时个人等级和怪物生成地域结算，低区装备等级封顶。首件武器、首领奖励次数、同级及越级收益保持原规则。

角色脚底用于分区，修复横向接缝只能挨打的问题。距离 240 单位内已锁定玩家的普通怪、远程怪及精英可跟进邻区，每人最多 6 只。近处符合条件的飞弹、毒池和前摇继续倒计时。首领留守，营地继续隔绝攻击。

## 公共包运行画面

以下画面由公共构建在本地浏览器加载模拟存档后截取。公共包不包含这些预设角色。

| 换图预告 · 微信 | 按等级复活 · 抖音 | 接缝追击 · 网页 |
| --- | --- | --- |
| ![微信换图](art/map01/public_44/wx-auto.png) | ![抖音复活](art/map01/public_44/tt-revive.png) | ![网页跨线](art/map01/public_44/web-edge.png) |

## 验收记录

- [类型检查与构建](../build/integration_16_0_44/checked.json)、[846 项串行回归](../build/integration_16_0_44/regression.log)、[公共目录 259 项专项](../build/integration_16_0_44/public-focus.log)通过。两批有重叠。核对 2,048 个种子 × 7 个等级段共 14,336 处默认落点。
- [旧档迁移](../build/integration_16_0_44/legacy.log)覆盖 .43 模拟的双端各 14 个门槛与边界等级、原存档键、绑定点、资产、复活保护以及四席混级重连。未读取或改写玩家真实存档。
- [双端触控](../build/integration_16_0_44/mini-ui.log)、[无 DOM 主包回退](../build/integration_16_0_44/host.log)、[微信四人](../build/integration_16_0_44/party-wx.log)和[抖音四人](../build/integration_16_0_44/party-tt.log)覆盖前后台、坏档、穿戴、移动和重入。三端无广告位时隐藏广告入口，免费操作可用。
- [公共包核对](../build/integration_16_0_44/check.log)逐项对照 354 个公共文件、41 项源码和测试变更、四份压缩包。[公共目录实测](../build/integration_16_0_44/public-map.log)覆盖换图和复活。[解包后联机与过线](../build/integration_16_0_44/unpacked-rooms.log)、[收益复测](../build/integration_16_0_44/unpacked-pace.log)、[三端操作](../build/integration_16_0_44/unpacked-ui.log)使用实际下载件。60 级、每区 6 场各 30 秒的固定样本中，晨曦谷得 368 金币和 6 颗强化石，龙骨荒原得 5,628 金币和 90 颗强化石。锁血定点测试未计死亡和修理成本。
- 六分包、90 条音频、原 4399 服务地址和平台存档隔离保留。两端主包均为 2,969,178 字节，距上限余 30,822 字节，总包各 13,338,987 字节。原环境风声随 music 分包加载，主包可独立开战。保留血怒战士三套八槽、毒池和怪潮等前序改动。
- 验收使用本机 Edge、小游戏宿主模拟与本地服务，未做手机真机长测，未向平台上传。

## 交接

[发布清单与校验值](../build/integration_16_0_44/release.json) · [原始输入](../build/integration_16_0_44/input.json) · [变更范围](../build/integration_16_0_44/touched.json) · [逐项核差](../build/integration_16_0_44/source.json)

后续从 build/integration_16_0_44 局部核差。previous 为原版回滚副本，retired 保存双端风声迁出主包前的文件。保留 configs/mapProgress.ts、shared/progress.ts、脚底判区、追击交接、个人收益余量和队伍邀请校验。网页从 client/web.ts 构建，小游戏采用 --public-split --reuse。
