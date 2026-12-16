# 动作总监五轮对照

已于 [dev.15.8](release_15_8.md) 接入公共战斗。以下截图和逐帧数据取自独立触控演示。

打开 [微信配置](../build/action_polish/index.html) 或 [抖音配置](../build/action_polish/tt.html)。默认第一轮，左边是上一轮，右边是本轮。切换到第五轮右侧查看累计效果。使用项目现有 B 版双职业图集、腿部烘焙和怪物素材。页面离线运行，不读写账号。演示只使用触控绘制路径。

## 五轮证据

|轮次|触发与表现|原尺寸|近景|密集预警、八槽与队友|
|---|---|---|---|---|
|一|普攻结算时对齐踏步和倾身，轻扫、回挑、重斩分别保持 22、12、44 毫秒，重击镜头 105 毫秒|[对照](../build/action_polish/1_index_native.png)|[对照](../build/action_polish/1_index_close.png)|[对照](../build/action_polish/1_index_dense.png)|
|二|距离驱动的 12 帧腿部叠加八个承重及反扭关键点，沿用急停落脚和朝向|[对照](../build/action_polish/2_index_native.png)|[对照](../build/action_polish/2_index_close.png)|[对照](../build/action_polish/2_index_dense.png)|
|三|九类怪物复用原步态，静止过渡、受击沿玩家至敌人的方向回弹。密集时距离超过 155 的普通无预警怪使用静态姿态|[对照](../build/action_polish/3_index_native.png)|[退场](../build/action_polish/3_index_death.png)|[对照](../build/action_polish/3_index_dense.png)|
|四|沿用分区马尾、披风、后襟、呼吸和眨眼，叠加转向与出招惯性，挂件独立偏移，靴子坐标保持|[对照](../build/action_polish/4_index_native.png)|[对照](../build/action_polish/4_index_close.png)|[对照](../build/action_polish/4_index_dense.png)|
|五|职业姿势按释放年龄分段，关闭特效后检查重心和杖手|[对照](../build/action_polish/5_index_native.png)|[对照](../build/action_polish/5_index_close.png)|[对照](../build/action_polish/5_index_dense.png)|

同一出招后约 83 毫秒的[战士压低](../build/action_polish/5_index_job0.png)、[御剑使提身](../build/action_polish/5_index_job1.png)、[术士展臂](../build/action_polish/5_index_job2.png)、[召唤师举杖](../build/action_polish/5_index_job3.png)。截图按每逻辑像素两倍采样，近景四倍，浏览器显示大小随窗口缩放。抖音截图文件名用 tt 替换 index。

## 时间与边界

[逐帧记录](../build/action_polish/timing.json)用 Battle.practice 每步 1000/60 毫秒推进。第 8 帧首次扣血、hit 事件、165 毫秒闪白计时与声音请求同时出现。旧踏步曲线理论峰值 59.8 毫秒，离散采样最大值在 50 毫秒。旧重斩倾身在 94 毫秒进入平台，采样首次达峰 100 毫秒。前两斩倾身采样峰值 133 毫秒。新踏步及倾身在第 1 轮均从结算帧达峰。角色起伏、刀光延伸和星弹飞行保留后续运动，背射沿用施法朝向和实际落点。没有测量刀尖像素与碰撞边界的逐像素交点。只保持局部姿态，输入、步频和战斗时钟继续推进。

命中声沿用 160 毫秒间隔，重音和镜头共用 420 毫秒间隔。演示点击声音后播放现有 hit_0、slam。减动关闭新增镜头、保持、惯性和职业附加位移。预警优先绘制，密集时省略退场残像。死亡使用上一帧敌人引用与 burst 坐标匹配，缺失或重连时回退碎光。方向取本机玩家到怪物的相对位置，队友命中时无法保证还原真实施力者。退场按钮注入演示事件。八槽和密集队友仅作绘制样例，队友仍沿用原绘制与快照字段。

## 构建与交接

1. 使用 Node 24，需已有 build/sfx/game/encoded 中的 hit_0.mp3 和 slam.mp3。运行 node tools/build-action.mjs，再执行 node tests/action.test.mjs。依次运行 node tests/action-ui.mjs 1 至 5。每轮在两份页面切换半速、暂停逐帧、转向背射、预警、三位模拟队友、换装、旧图集和减动。第一轮还检查浏览器播放请求成功。
2. 执行 node build/action_polish/host.mjs 和 node build/action_polish/simulate.mjs。仅生成无 DOM 模拟用 game.js，验证双端初始化、图集回退及穿戴保存，不可用于发行。node tests/action-regression.mjs 复用现有走攻及职业演示和公共入口，截图重定向至专项目录。这些基线回归不代表 WebGL 已接入新动作。
3. 严格检查项目及生成的 field.ts、runner.ts。[回归记录](../build/action_polish/regression.txt)包含走攻、职业、怪物、多人和声音。Edge 双端页面共用触控逻辑。真机帧耗、扬声器延迟、平台开发者工具、弱网多人重连和真人盲辨未测。
4. dev.15.8 已直接使用 client/actionPolish.ts。公共入口默认第五轮，演示直接读取正式绘制源码，历史补丁不再应用。公共音频由 dev.15.7 原系统播放。宿主支持时读取系统减动设置。
