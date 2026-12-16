# 方向走攻与后期怪潮试验

[新旧版试玩](../build/combat_impact/direction/index.html)　[完整微信模拟](../build/combat_impact/direction/build/mini/mini-wx.html)　[完整抖音模拟](../build/combat_impact/direction/build/mini/mini-tt.html)

从第一轮 trial 副本构建，保留原版作对照。八个预设入口都用内存档，刷新重开。完整 HTML 另用 direction 前缀存储。多人验证使用同版副本服务端，避免与其他候选的判定混用。未更新公共包。

## 手感检查

1. 双向夹击只带普攻。拖动后松手，箭头保留最后有效方向。边界短弧表示起手范围，密集时仅保留箭头。剑士 140°，血怒战士 150°，御剑使 130°，法师与两个法系转职 120°。未输入时按角色左右朝向，旧档缺方向也沿用左右朝向。
2. 范围内优先最近目标。115 毫秒前摇结束再次检查，原目标失效时改找当前前方敌人，没有目标就取消并退回普攻冷却。剑斩以朝向为轴，横扫从 150° 成长到 180°。血怒第三击也不打背后。法师锁定前方目标后仍按落点溅射。召唤、职业追击、自动技能与觉醒可独立攻击。
3. 剑士距离上限 165，御剑使 190。法师射程 210，溅射 72，元素术士保留额外 12。火环半径上限 190，雷电搜索 210 且最多八目标，保留进化追加。冰爆半径上限 135。未增加敌人血量、伤害或批次数量。
4. 第 6 波起每三个普通批次有一批两翼进场，第 11 波起每两批一批，第 21 波起持续夹击，第 31 波收窄两翼。沿用原怪种、精英、分批、地形可达性与首领规则。未加入新怪种或盾牌朝向判定。

## 对照结果

最后一次放宽两翼间距后的[十分钟数据](../build/combat_impact/direction/pace.json)。每行每版含剑士、法师各三个种子，固定 50 毫秒步长，自动升级和穿第一件武器。受击统计新 hurt 事件。出生点附近绕圈和向外探索会进入不同战区，不能按相同波数理解。

| 路线 | 击杀，原版 → 新版 | 受击 | 倒地 |
| --- | ---: | ---: | ---: |
| 绕圈避险 | 7674 → 8184 | 187 → 255 | 0 → 0 |
| 持续远行 | 9268 → 8625 | 607 → 650 | 25 → 29 |

[第 21 波单独测试](../build/combat_impact/direction/late.json)从同档位 32 级预设开始，每职业每走法四个种子，30 秒或首次倒地即止。站桩御剑使两版均无倒地，受击从 8 次到 28 次。站桩星界召唤师从零次倒地到四次。绕圈时两个职业均存活，总击杀从 984 到 968，受击从 16 到 40。小样本反映走法差异，无法推断真人胜率。尤其要复核站桩召唤师和外圈早期压力。

## 复跑

保留 build/combat_impact/trial，在根目录执行 node tools/build-direction.mjs。脚本只在 direction 下复制、适配和严格检查源码，按新规则更新副本测试的旧背击和范围预期，职业反向演示增加左侧靶子。随后运行 tests/direction-check.mjs、direction-pace.mjs、direction-late.mjs、direction-ui.mjs。

已通过 [11 项方向专项](../build/combat_impact/direction/check.log)、[89 项回归](../build/combat_impact/direction/regression.log)、[八入口实操](../build/combat_impact/direction/scenes.log)、[双端模拟](../build/combat_impact/direction/ui.log)、[四人重入](../build/combat_impact/direction/party.log)和[职业演示](../build/combat_impact/direction/careers.log)。未做真机持续性能、真人手感与公网弱网测试。
