# 晨曦谷 · 双职业四套立体造型

公共测试已接入立体材质和眉眼发束，见[公共美术复核](art_public.md)。[直接进入网页立体战斗](../立体冒险.html)。下文保留独立制作阶段记录。

材质与布料轮限定角色网格、穿戴层、试衣间灯光、独立展示和测试。保留动作与触控入口。初始图、换装、转身、抬臂和移动时，检查脚底接触、发丝与金属反光、披风领口稳定和末端延迟。仅展示，不写档或联网。

本轮按已确认的[剑士四造型概念图](art/sword_outfits_concept_v1.png)制作，原画由项目背包参考图经 imagegen 生成，仅作美术参考。范围为双职业角色与穿戴网格、背包灯光站姿、图集穿戴、独立对比与回归。保留触控画布接口和职业挂件，构建限定在 build/wardrobe/stardust。

执行 `node tools/build-stardust.mjs` 后打开[试衣间](../build/wardrobe/stardust/index.html)，滑杆同步转身，切换剑士和法师。可切换到星砂品质对比。试穿混搭页仅用内存样例。对比页需要 WebGL 2。背包失去立体渲染能力时回退图集。

## 实机复核

运行 `node tests/stardust-ui.mjs` 生成 Edge 截图。[剑士](../build/wardrobe/stardust/sword.png)、[法师](../build/wardrobe/stardust/mage.png)、[背面](../build/wardrobe/stardust/back.png)、[混搭背包](../build/wardrobe/stardust/bag.png)、[图集降级](../build/wardrobe/stardust/atlas.png)、[战斗尺寸](../build/wardrobe/stardust/battle.png)、[放大检查](../build/wardrobe/stardust/battle-detail.png)。

战斗检查取自 createScene。上四行剑士，下四行法师，各按初始、星砂、晨风、青岚排序。约 106 像素角色保留周边空白。检查正侧背、抬臂、迈步共 40 格，握柄保持掌心锚点，抽查未见明显衣摆穿腿。抬臂侧移除大肩甲，发饰避开刘海，缩小披风根部宽度。服装以程序曲面、顶点色和分层网格实现，图集仍是简化穿戴。

## 验证版本

[独立触控试玩](../build/wardrobe/stardust/verified/build/mini/晨曦谷-触控试玩.html)使用 .test-wardrobe-latest 的复制件，合入本次双职业模型、服装、展示灯光与共用图集绘制。仅写 build/wardrobe/stardust/verified，未更新公共发行包。严格编译、双端无 DOM 宿主、238 项串行测试、10 组 Edge 回归通过。并行测试曾出现房间超时计数偏差，串行复跑全部通过。界面覆盖 mini-ui、outfit-atlas、mage-model、wardrobe-trial、wear-ui、ui、pickup-ui、pickup-party、party-ui、careers-ui。

共享开发副本 game 另测严格编译和 26 项相关测试通过。触控端正在更换背包布局，先后遇到强化目标不符及“横拖角色转身”标签断言失败，不能据此确认最新版触控流程。未测手机真机、弱网和所有动作过渡帧。

本轮范围为 shared/appearance.ts、client/modelWear.ts、背包渲染入口、浏览器与触控穿戴图层、独立对比页及测试。只输出 build/wardrobe/stardust。保留其他会话的动作、装备交互、公共包和截图。

穿卸、试穿或收到队友快照时，按槽位套装、品质与武器强化重绘。试穿只改变本地画面。旧快照缺少品质时使用基础外观。沿用二、四、六件阈值，不增加战斗收益。验收对比初始、普通、史诗及强化，检查同套换品质、卸下、混搭、转身、图集回退与重连。
