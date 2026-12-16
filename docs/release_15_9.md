# dev.15.9 · 小游戏装备详情

[公共触控试玩](../build/mini/晨曦谷-触控试玩.html) · [微信](../endless-wx-v0.9.0-dev15.9.zip) · [抖音](../endless-tt-v0.9.0-dev15.9.zip) · [本机四人](../endless-mini-party-v0.9.0-dev15.9.zip)

点装备查看大图、套装变化和三项属性差值。点其他装备直接切换，点箭头或在详情上半区下滑收起。试穿不写档，锁定和替换沿用原事务。见[交互说明](jade_detail.md)、[微信模拟](../build/integration_15_9_detail/.test-mini_wx_bag_detail.png)与[抖音模拟](../build/integration_15_9_detail/.test-mini_tt_bag_detail.png)。

从 build/integration_15_8_4 接续。发行基线为 build/integration_15_9_detail，早期 build/integration_15_9 仅作试验。保留 client/mini 的 bag、fitting、host 安全区、client/wardrobeItems.ts 的 JADE_ORDER 和两项触控测试。保留原公共人物及网页、跨波追击、远程怪、双端存档、4399 服务、Three.js 许可和六分包。

严格编译、[324 项串行](../build/integration_15_9_detail/regression.log)、[双端模拟](../build/integration_15_9_detail/mini-ui.log)、[四人重连](../build/integration_15_9_detail/mini-party-ui.log)、无 DOM 回退、网页 UI、试穿、拾取、双人拾取及网页四窗口均通过。未测手机真机，未上传外部平台。

主包各 2,910,988 字节，含分包各 8,203,602 字节。平台 ZIP 各 141 项含 90 条音频，四人 ZIP 48 项含弹道与配置，逐项哈希通过。解压四人包启动服务，两端返回 200。公共 288 个文件与三份 ZIP 对比一致。切换后再次验证双端图集回退与穿戴保存。旧版本及 build/integration_15_9_detail/previous 保留供回滚。
