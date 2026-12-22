# 晨曦谷 · 职业试招与联机觉醒

[离线试玩](../build/party_awake/trial.html) · [微信模拟](../build/party_awake/build/mini/mini-wx.html) · [抖音模拟](../build/party_awake/build/mini/mini-tt.html) · [技能图鉴入口](art/mini_awake_entry.png)

## 玩家流程

15 级转职后，进入暂停菜单的「技能图鉴」，点职业卡上的「试招」。可以切换同一基础职业的两个分支。选「常态」或「觉醒」重新开始，底部可以重播、切换速度或暂停。联机时实际战斗继续。真实角色仍须 30 级、转职、存活且能量满才能手动觉醒。试招不改角色的职业、技能点、能量、装备或世界状态。

固定试炼使用独立角色、进化普攻、九个固定靶，调用战斗中的转职、觉醒和攻击逻辑。计时 6.5 秒，留 1 秒观察结算。目标不移动、不反击，固定靶数据仅展示同职业的变化。移动、敌人防御、技能组合和实战密度都会影响结果。

| 试招画面 | 常态命中 | 觉醒命中 | 常态总伤害 | 觉醒总伤害 |
| --- | ---: | ---: | ---: | ---: |
| [血怒战士](art/mini_awake_rage.png) | 65 | 65 | 3735 | 4240 |
| [御剑使](art/mini_awake_blade.png) | 90 | 198 | 4560 | 10176 |
| [元素术士](art/mini_awake_element.png) | 39 | 147 | 2223 | 8379 |
| [星界召唤师](art/mini_awake_stars.png) | 46 | 60 | 2378 | 3078 |

## 联机表现

[血怒战士视角](art/mini_awake_team.png) · [御剑使视角](art/mini_awake_swords.png) · [结束后](art/mini_awake_end.png)

觉醒前 480 毫秒按职业取三段姿势。跑动时保留腿部，受击、蓄力和普攻优先。服务端只在存活且觉醒有效时发送可选的剩余毫秒数 awakened。客户端按最后一帧快照时间推进，重连按剩余时间恢复，旧快照缺字段时隐藏。释放效果由自身战斗层展示，队友只显示名牌纹章与计时弧。首领预警或密集场景下收掉队友起势和扩散星点。重叠站位下名牌仍可能相互遮挡。

## 验收记录

1. 项目根目录运行 node tools/build-guide.mjs --guide-split 准备图鉴，随后运行 node tools/build-peer-motion.mjs --awake、node tools/awake-preview.mjs 和 node tests/awake-preview.mjs。离线网页只读本地内嵌素材，四个入口、常态切换、关闭和本地存储隔离已测。
2. 在 build/party_awake 运行 node tests/mini-party-ui.mjs --awake 及追加 --awake-tt 的版本。测试在独立数据库中建立四名满能量测试角色，四个窗口点击觉醒，检查队友职业、倒计时、结束清理、离队重入及跨平台存档隔离。
3. 候选通过严格编译和 182 项串行回归，覆盖动作、觉醒、职业、组队、跨世界、技能、音效、图鉴和高清回退等。node tests/mini-ui.mjs 验证四职业试招后存档不变、返回正式战斗手动觉醒及双端触控流程。node tests/mini-wardrobe-host.mjs 验证无 DOM 初始化和穿戴存档。
4. 本轮沿用原有职业图集和六分包，每端主包 2,928,943 字节，合计 8,268,117 字节。截图来自浏览器模拟，未验证微信和抖音原生真机、跨设备弱网、大规模联机或平台上传。独立候选未切公共版。
