# dev.15.8.2 远程怪公共测试

[触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页](../index.html) · [微信](../endless-wx-v0.9.0-dev15.8.2.zip) · [抖音](../endless-tt-v0.9.0-dev15.8.2.zip) · [四人](../endless-mini-party-v0.9.0-dev15.8.2.zip)

以 dev.15.8.1 为基线合入[第一轮远程怪](ranged.md)。正常战斗从第 3 波开始投放豆荚团子，第 6 波起加入月光蝙蝠。原公共存档键、4399 地址、音效和追击修复保持不变。专项开场和内存档未带入。其他会话的地图、背包与图鉴练习增量仍独立保留。

候选目录 build/integration_15_8_2。工作区和候选严格编译通过，工作区 29 项专项、候选 [304 项串行回归](../build/integration_15_8_2/serial.log)、[双端触控](../build/integration_15_8_2/mini-ui.log)、[双端重连](../build/integration_15_8_2/mini-party-ui.log)通过。网页联机初测新图集返回 404，改用网页资源目录并等候解码后，[四窗口复测](../build/integration_15_8_2/party-final.log)和 [WebGL 弹道场景](../build/integration_15_8_2/web.png)通过。

微信、抖音各 4,081,637 字节，各 122 项。四人包 48 项，已解压启动并请求双端页面。三份 ZIP 逐项 SHA-256 比对通过。248 个公共文件和三份 ZIP 与候选一致。旧包保留，替换前文件在候选 previous。未上传外部平台，未测手机真机、平台审核、长期弱网和高波次难度平衡。
