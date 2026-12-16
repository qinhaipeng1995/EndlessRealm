# 战斗场景扩展五轮 · 独立验收

[试玩与实机对照](../build/scene_expansion/试玩与对照.html) · [直接进桥口](../build/scene_expansion/桥口复测.html) · [网页](../build/scene_expansion/index.html) · [微信](../build/scene_expansion/build/mini/mini-wx.html) · [抖音](../build/scene_expansion/build/mini/mini-tt.html) · [原地形兼容版](../build/scene_expansion/classic/build/mini/mini-wx.html)

在桥口拖摇杆开战。下拉跳点会重开种子 2026 的实验战斗，跳点只供看景，远区需跑动触发战区。叠图白点标脚底，绿地可走，红色实体，蓝水黄桥。普通入口保留选角、地图和原操作。截图是实际客户端渲染，固定位置对照不锁定战斗帧。

## 五轮结果

1. [西岸原版](../build/scene_expansion/old0.png)和[新版](../build/scene_expansion/final0.png)均在 (250,120)。保留出生原画和水源间干地，缩短溪流采样段，压低重复桥面，用定点花丛衔接泉口、原画外沿与岸线。路石按种子留缺、转角和缩放。初稿斜桥柱穿出原画，已收短。斜溪仍有纹理拉伸，原画中的装饰沿用原碰撞。
2. 区块 390，出生区从 3×3 改为 11×11，边长 4290。外围每档七格即 2730，最外深渊继续延伸。早期 2080/2600 河距会淹没负坐标宝箱，改为 1950/2730 交替，河轴落在区块边界，桥号和引路同步。保留移速、危险圈、战区和地标键。生态影响敌人外观、障碍与目的地距离，扩图只给独立新档，未迁移旧世界。远处危险可能早于生态变化，未调数值。
3. [双泉](../build/scene_expansion/wide3.png)、[花坡石阵](../build/scene_expansion/wide4.png)、古道和加大树冠提供方位参照。低矮铺地没有额外阻挡、奖励或交互。保留旧营地、泉、宝箱和遗迹逻辑。
4. [林缘](../build/scene_expansion/wide12.png)使用世界坐标偏移与两层渐隐地表，网页插值带约 359，小游戏纹理相互覆盖约 360，实际可见渐变随地形变化。七生态复用各自地表、植被及岩石图集，树冠按遮挡淡出，环境粒子在预警和高负载时减绘。景深由地表阴影、层次和树冠遮挡表现。未加新图集或全屏模糊。
5. 同一西岸[原镜头](../build/scene_expansion/final0.png)、[拉远 12%](../build/scene_expansion/wide0.png)、[拉远 20%](../build/scene_expansion/far0.png)。按可见跨度计算，默认单人 1.12 倍，移动方向缓动最多约 13 单位，原镜头不提前。20% 下角色和预警更小。战斗、技能和预警共用投影，HUD 保持原尺寸。刷新与追击读取同步视野。联机保留原镜头和服务端视野。

## 验收与复测

在 build/scene_expansion 执行 node build.mjs，node classic.mjs 生成兼容副本。两版 TypeScript 严格检查通过。阶段脚本不需要重放。截图用 node capture.mjs，跑动用 node run.mjs，入口用 node verify.mjs。后者验证 24 张图和三档镜头跳点、叠图。

- [45 项通过](../build/scene_expansion/all.log)，覆盖 expansion、natural、navigation、traversal、fronts、front-api、party、party-server、skill 系列和 mini-save。含 24 种子三档屏边刷新、追击折返、40 次跨界预警、桥心、脚底、技能、旧档和平台隔离。兼容版对照通行版 9747 个种子区块组合。reach.mjs 对六个种子检查 38 个营地、192 个地标和 6534 个掉落点附近可达性。
- [网页跨区重载回程](../build/scene_expansion/front-final.log)、[网页四人](../build/scene_expansion/party-final.log)、[微信抖音四人](../build/scene_expansion/mini-party.log)、[扩图双端](../build/scene_expansion/mini-expanded.log)与[兼容双端](../build/scene_expansion/mini.log)通过。中间一次跨区回程剩余时间超出 500 毫秒断言，一次网页穿戴同步等待超时。未放宽断言，单独复测和最终复测均过，保留时序波动风险。
- [桌面 Edge 跑动采样](../build/scene_expansion/run.log)每档约 2.3 秒，记录动画回调耗时，不含 GPU 合成。原、12%、20% 的微信中位数依次为 2.3、2.6、2.5 毫秒，P95 为 5.6、10.3、4.1。抖音中位数 2.4、2.3、2.4，P95 为 4.3、3.9、5.8。样本较短，12% 选择依据是视距与可读性。两端代码与资源合计各 4,069,041 字节，兼容版各 4,069,051 字节，不含工程配置及平台打包开销。
- 未测微信抖音真机、低端长跑发热、平台审核、外网弱网重连、全部种子长期平衡、实验 3D 杖尖逐帧像素误差及真实公共旧档迁移。

## 公共交接

公共基线 dev.15.8.1。以 build/map_traversal 为本轮输入，shared/waves.ts 和 configs/waves.ts 与公共归档一致。保留通行专项脚底、桥口与路径依赖，勿整包回写。后续以最新公共源码局部合并 classic 中 client/valley.ts、vista.ts、terrain.ts、mini/field.ts、brook.ts、road.ts，核对 main.ts、scene.ts、mini/start.ts 的投影、视野和绘制顺序。先确认通行专项是否合入。保留新背包、动作、音频和公共存档键。

不要合入试验跳点、预览键、端口或整份入口。扩图使用 vista 前缀和本机 4497，兼容副本使用 classic 和 4498，模拟联机测试由副本服务动态分配端口。公共保留 4399。shared/world.ts 和 navigation.ts 的扩图规则需世界版本隔离、客户端和服务端同时启用，待玩法确认再合入。原地形兼容版以通行版为对照，未承诺与所有公共历史地形逐点相同。公共包、世界地图界面和其他会话产物未改。
