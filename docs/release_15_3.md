# dev.15.3 方向走攻公共测试

[本版触控](../build/integration_15_3/build/mini/晨曦谷-触控试玩.html) · [本版网页](../build/integration_15_3/index.html) · [微信](../endless-wx-v0.9.0-dev15.3.zip) · [抖音](../endless-tt-v0.9.0-dev15.3.zip) · [本机四人](../endless-mini-party-v0.9.0-dev15.3.zip)

从 dev.15.1 公共版接续，整合工作区四职业、换装和人物材质、怪物图鉴走位演示、击败反馈及方向走攻。保留十二帧步态、试穿、八槽、图集回退、存档键和联机地址。原入口备份在 build/integration_15_3/previous，旧 ZIP 留在根目录。后续音效、地图、慢成长与自然刷新按各自候选接续。

## 操作与规则

拖动摇杆或用方向键移动，松手后保留朝向。箭头指正前方，起手转金。剑士前方 140°，血怒战士 150°，御剑使 130°，法师系 120°。前摇期间转向会重选前方目标，没有可用目标会取消并退回冷却。旧档缺少角度时按左右朝向恢复。单机和联机使用同一套选敌及伤害判定，组队请使用同版服务端。

普攻横扫上限 180°。技能范围、雷电数量及两翼进场按[试验记录](direction.md)调整。自动技能、召唤物和觉醒仍能清背。普攻重击、受击回弹、击败碎粒、经验拖尾、进化与连斩反馈沿用[首轮](combat_impact.md)，网页沿用自身音源。无目标取消时不播放命中声。密集场景减少装饰，优先显示预警。

## 验收

- 严格编译及[293 项测试](../build/integration_15_3/regression.log)通过。首领测试主动面向上方目标，动作测试让靶子随前方移动，浏览器冒险测试转向清怪。原有升级、伤害、预警和换装断言保留。独立试验的自然刷新测试不代表本版启用自然刷新。
- [双端模拟](../build/integration_15_3/mini-ui.log)、[四人重连与平台隔离](../build/integration_15_3/mini-party-ui.log)、[网页组队](../build/integration_15_3/party-ui.log)、[四职业](../build/integration_15_3/career-public.log)、[职业演示](../build/integration_15_3/careers-ui.log)、[头像](../build/integration_15_3/wardrobe-portrait.log)、[冒险及装备](../build/integration_15_3/retest.log)通过。无 DOM 初始化、图集降级、穿戴保存通过。
- 单端代码及资源 4,147,791 字节。微信与抖音各 37 文件，四人包 45 文件，逐项校验。四人包解压后双端页面均返回 HTTP 200。公共入口与 ZIP 共 81 个文件通过 [SHA-256 核对](../build/integration_15_3/public-sha256.json)。
- 未测试真机持续帧率、实际玩家后期平衡和公网弱网。未提交外部平台。第 21 波预设中召唤师站桩压力高于御剑使，保留移动反打验证入口。
