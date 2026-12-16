# 小游戏背包装备详情

[独立触控试玩](../build/jade_detail/review/build/mini/晨曦谷-触控试玩.html) · [微信模拟](../build/jade_detail/review/.test-mini_wx_bag_detail.png) · [抖音模拟](../build/jade_detail/review/.test-mini_tt_bag_detail.png)

点穿戴槽或背包格子展开，点另一件直接切换。点右上角箭头或在抽屉上半区下滑收起并退出试穿，保留选择和页码。底部锁定及穿戴、替换、卸下沿用原事务及防连点。保留满包提示、锻造确认、联机忙碌保护与图集回退。试穿和折叠不写档。

图标取当前图集实际尺寸。装备数值已计入词条和附魔，三栏比较角色穿戴前后总值，含套装变化。增减显示正负号和前后值，无变化显示原值。套装激活、降档、旧套失效单列。按安全区剩余高度调整布局，保留五列三行与翻页。示例戒指显示攻击 +10、防御不变、生命 +30 和四件套激活。

## 验收

- 工作区实现见 client/mini/bag.ts、host.ts、tests/mini-ui.mjs、mini-wardrobe-host.mjs。公共合入只取 host 的 safeExtra 和背包相关测试段，保留地图、图鉴等并发增量。需保留 wardrobeItems 的 JADE_ORDER 与 fitting 的站位。
- 最终候选 build/jade_detail/review 以 dev.15.8.4 为基线，沿用该版人物。严格编译、324 项串行、双端触控、无 DOM 回退、小游戏四人重连和网页四窗口通过。主包各 2,910,988 字节，含六分包各 8,203,602 字节。
- 初版 build/jade_detail 含并行人物和地图工作，网页 UI、换装、拾取及双窗口拾取通过。该副本的披风形态数量、两端专项分包路径、同步领取与四窗口计时断言未通过，不作发行基线。上述完整回归结果仅适用于 review。
- 后续已随 [dev.15.9](release_15_9.md) 切换公共包，未改资产规则与存档格式。未测手机真机。
