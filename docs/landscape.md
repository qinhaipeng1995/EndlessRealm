# 晨曦谷与外圈地标 · V0.9.0-dev.13

[触控试玩](../build/mini/晨曦谷-触控试玩.html) · [B 版概念参考](art/first-wave.png)

以下为 Edge 模拟宿主运行截图。首屏从新建剑士进入，地标画面用固定种子 2026 和指定测试坐标，以便复查。正式手机画质和帧率尚未验证。

<img src="art/mini_meadow_intro.png" width="232" alt="起步之前"> <img src="art/mini_site_chests.png" width="232" alt="两类宝箱"> <img src="art/mini_site_spring.png" width="232" alt="治愈泉及相邻营地">

<img src="art/mini_site_forest.png" width="232" alt="森林树冠淡化"> <img src="art/mini_site_grave.png" width="232" alt="墓地桥与路石"> <img src="art/mini_site_full_hp.png" width="232" alt="保留满血时的泉水">

## 如何验收

1. 新建剑士，起步前查看白色描边的等级、波次和移动提示。拖动后进入战斗，波次栏展示剩余时间。
2. 向西离开出生区，找到金色嫩叶宝箱。进入 32 个世界单位内会自动领取金币和强化石。往南或往北可以找到治愈泉，缺血时自动恢复至多 55 点。满血站在泉水上显示保留提示。
3. 死亡后回到紫色带锁箱附近，进入 36 个世界单位内自动找回。背包不足时余下装备仍在箱中。若同一帧触发找回和地标领取，两条记录都显示。多人按本人角色和世界访问记录结算。画面只读权威数据。
4. 外圈沿石路找桥。地图坐标、河流碰撞和过桥范围不变。走到树后观察树冠淡出，实体保留根部。附近地标与营地重叠时，帐篷向侧面让位，营地交互区保持原位。怪群密集或危险预警时收起地标说明。
5. 检查断流带的两处半圆河岸。河流拼接使用世界坐标和镜像周期。支持变换矩阵的宿主用 24 单位分段，普通直段的长屏测试不超过 51 次河身绘制。缺少该接口时退回 4 单位分段。这里只统计绘制调用，不代表手机帧率。

## 素材与实现

- [双宝箱](art/chests.png)和[治愈泉](art/spring.png)来自本项目原创 Three.js 几何模型。用 Node.js 24、Edge 和本机 Three.js 分别运行 tools/bake_chests.mjs、tools/bake_spring.mjs，输出透明 WebP。小游戏运行时使用预渲染图集。
- 外圈沿用 client/assets/waymarks.webp 的六列宝箱、泉水和路石。tools/bake-mini.mjs 复用 client/biomeGround.ts 生态图案和项目的溪流、草皮纹理。可执行 `node tools/bake-mini.mjs turf brook waymarks land` 重建。溪流贴图与源头同时烘焙。
- client/mini/road.ts 缓存最多 64 组路石。换区、返回负坐标及缓存淘汰后按种子生成。地标只在战场表现层展示，无新增存档字段、收费入口或属性改动。

## 已测范围

221 项自动化测试通过。tests/landmarks.test.mjs 覆盖同帧奖励、旧档与满血保留。tests/brook.test.mjs 检查断流、桥位、负坐标和接口降级。tests/road.test.mjs 检查世界种子、缓存淘汰与七个地表区域。tests/mini-ui.mjs 在两套模拟入口检查地标提示、存档与触控。tests/mini-party-ui.mjs 检查四窗口联机。尚未覆盖全部种子的装饰组合、跨设备弱网或手机长时间游玩。
