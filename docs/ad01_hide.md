# AD01 · 无广告位时的界面与验收

2026-12-24　用户追加“没有广告id的时候，不显示广告”。已于 [dev.16.0.41 公共测试](release_16_0_41.md) 生效，覆盖此前的模拟播放约定。

[免费功能快速试玩](../build/dev16/AD01/try/index.html)　·　[微信预览](../build/mini/mini-wx.html)　·　[抖音预览](../build/mini/mini-tt.html)　·　[网页试玩](../index.html)

[微信包](../releases/dev16.0.41/endless-wx-v0.9.0-dev16.0.41.zip)　·　[抖音包](../releases/dev16.0.41/endless-tt-v0.9.0-dev16.0.41.zip)　·　[小游戏四人包](../releases/dev16.0.41/endless-mini-party-v0.9.0-dev16.0.41.zip)　·　[网页四人包](../build/integration_16_0_41/build/ad01-hide/endless-web-party-dev16.0.41.zip)

## 玩家会看到什么

| 场景与运行截图 | 没有本端广告位 ID 时 |
| --- | --- |
| [首领倒地](../build/integration_16_0_41/build/ad01-hide/public-ui/tt-revive.png) | 直接显示原有回营续战。保留首领进度和出营保护。 |
| [营地](../build/integration_16_0_41/build/ad01-hide/public-ui/wx-gate.png) | 不显示首领额外箱、寄存提示、精灵寻物。常规击败奖励照常结算。 |
| [每日赠礼](../build/integration_16_0_41/build/ad01-hide/public-ui/wx-daily.png) | 只显示每日免费 200 金币，领取后显示已领取。缩短弹窗并居中。 |
| [强化师](../build/integration_16_0_41/build/ad01-hide/public-ui/tt-forge.png) | 保留正常强化与材料余额，隐藏额外精粹入口。 |
| [技能三选一](../build/integration_16_0_41/build/ad01-hide/public-ui/wx-shuffled.png) | 保留每段一次免费换组，换组后可点选技能或稍后再选。 |
| [遗失箱](../build/integration_16_0_41/build/ad01-hide/public-ui/tt-map.png) | 保留原箱和导航。玩家可以走回去取，地图不提供视频委托。 |

无 ID 时不创建广告实例，不显示观看按钮、广告次数、奖励项、倒计时或模拟播放，旧点击位置也不会触发视频领取。原存档、已用次数和资格没有被清空。联机限制不变。

## 构建与验证

[公共版 818 项完整测试](../build/integration_16_0_41/regression.log)、[95 项发布后专项](../build/integration_16_0_41/public-focus.log)和[三端公共入口](../build/integration_16_0_41/public-ui.log)通过。上方截图来自公共版。

## 基于 dev.16.0.33 的独立验证记录

独立包已由 .41 取代。[4 个独立验证包](../build/dev16/AD01-HIDE/archived-independent.json)和[15 个旧预览文件](../build/dev16/AD01-HIDE/archived-previews.json)已按哈希校验并迁回 D 盘原路径，保留[独立包校验](../build/dev16/AD01-HIDE/packages.json)。C 盘对应副本及本次解包缓存已清理。

[752 项串行测试](../build/dev16/AD01-HIDE/serial.log)全部通过。[完整解包后的三端触控](../build/dev16/AD01-HIDE/no-id-complete.log)覆盖免费回营、领取及防重复、换组后选卡、强化与导航。第一次网页抽检只解出脚本和首页，资源不齐，已修正验证脚本并按完整归档复测。分别在[仅微信有测试 ID](../build/dev16/AD01-HIDE/with-sdk-wx.log)和[仅抖音有测试 ID](../build/dev16/AD01-HIDE/with-sdk-tt.log)时验证了配置端的六处流程、取消和重复回调，以及另一端的隐藏效果。

- 两端分别读取 `WX_REWARDED_AD_UNIT_ID` 与 `TT_REWARDED_AD_UNIT_ID`，忽略首尾空白。缺少本端配置、仅有空白或宿主不提供 `createRewardedVideoAd` 时都隐藏。网页和本地浏览器预览无原生宿主能力，也会隐藏。旧构建参数 `--ad-preview` 不再启用演示。设置真实 ID 后需重新构建对应端。
- 独立版按 `node tools/build-mini.mjs --public-split --reuse` 方式构建。核对了旧参数兼容、[隐藏与点击保护](../build/dev16/AD01-HIDE/candidate/tests/ad01-visibility.test.mjs)、[三端触控脚本](../build/dev16/AD01-HIDE/candidate/tests/ad01-ui.mjs)及曾发出的快速试玩链接。截图来自本地 Edge 的 390 × 693 视口。
- 只在独立的测试构建里使用临时标识和宿主接口替身。下载包未写入测试广告位或测试宿主。尚未收到真实 ID，未验证线上广告库存、真机回调或收益。
- [七个改动文件](../build/dev16/AD01-HIDE/touched.json)　·　[基线与候选校验](../build/dev16/AD01-HIDE/source.json)　·　[相对 .33 的局部补丁](../build/dev16/AD01-HIDE/runtime.patch)。后续接收时对照最新归档逐文件合并，保留前序各组的增量。
