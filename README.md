# 无尽荒境 · EndlessRealm

[四转职快速试炼](build/careers/index.html) · [职业独立试玩](build/careers/mini/晨曦谷-触控试玩.html) · [触发和验收规则](docs/careers.md)。快速试炼可直接切换四个职业、半速观察并手动觉醒，不读写存档。独立试玩从一级开始，离线存档与公共预览分开。

## 从 Git 获取后运行

使用 Node.js 24，在项目根目录执行 `npm ci`。运行 `npm run build` 生成浏览器脚本，或运行 `npm run build:mini` 生成小游戏构建。下文的本地试玩链接和发行压缩包依赖构建产物，仓库不包含这些文件。

## V0.9.0-dev.12 · 首领战利品

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [掉落与定位截图](docs/mini.md) · [本机联机包](endless-mini-party-v0.9.0-dev12.zip) · [微信](endless-wx-v0.9.0-dev12.zip) · [抖音](endless-tt-v0.9.0-dev12.zip)

击败首领后，查看个人结算卡。已入包可直接查看装备，未拾取可在地图开放后定位。满包时先整理，装备保留在原世界。

[职业战斗试玩](build/mini/晨曦谷-触控试玩.html) · 暂停 → 技能图鉴 → 演示。剑士观看完整三斩，法师在实战中观察减速。浏览器单人版可在暂停菜单切换实验 3D。

微信、抖音竖屏合作冒险小游戏。单手移动，自动战斗，逐步解锁装备和职业成长。

- [总体开发计划 V2.1](docs/plan.md)
- [美术与分级界面规范](docs/visual.md)
- [开发与验收规范](AGENTS.md)
- [更新记录](CHANGELOG.md)

## V0.9.0-dev.11 · 首领阶段与避险

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [首领截图与数据](docs/boss_phase.md) · [联机包](endless-mini-party-v0.9.0-dev11.zip) · [微信](endless-wx-v0.9.0-dev11.zip) · [抖音](endless-tt-v0.9.0-dev11.zip)

首领战显示生命百分比、落点数和倒计时。站进首领预警圈时可参考地面双箭头走位。正式平台真机与弱网仍待验。

## V0.9.0-dev.10 · 怪群分散与攻击动作

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [模拟截图](docs/mini.md) · [十分钟对照](docs/waves.md) · [联机包](endless-mini-party-v0.9.0-dev10.zip) · [微信](endless-wx-v0.9.0-dev10.zip) · [抖音](endless-tt-v0.9.0-dev10.zip)

新增十二格怪物动作和六种攻击落点反馈。近战追到玩家即可触发接触判定，站桩时注意走位。当前为本机技术预览。

## V0.9.0-dev.9 · 角色动作与怪物反馈

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [模拟截图](docs/mini.md) · [联机包](endless-mini-party-v0.9.0-dev9.zip) · [微信](endless-wx-v0.9.0-dev9.zip) · [抖音](endless-tt-v0.9.0-dev9.zip)

双职业新增待机、受击和倒地姿态。九类怪物使用分开的动作节奏，剑气和阴影已更新。正式平台与真机待验。

## V0.9.0-dev.8 · 技能实战演示

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [截图与靶场数据](docs/mini.md) · [联机包](endless-mini-party-v0.9.0-dev8.zip) · [微信](endless-wx-v0.9.0-dev8.zip) · [抖音](endless-tt-v0.9.0-dev8.zip)

暂停 → 技能图鉴 → 演示。可半速观察双职业普攻及四种自动技能的强化和组合。联机时真实战斗继续。当前为本地技术预览，尚未完成双端真机测试。

## V0.9.0-dev.7 · 掉落、背包与音效

[打开触控试玩](build/mini/晨曦谷-触控试玩.html) · [拾取截图和操作](docs/mini.md) · [联机试玩包](endless-mini-party-v0.9.0-dev7.zip)。点拾取卡定位高品质物品，背包点「新装备」继续查看。地图开放后，附近有掉落时可选「地面装备」导航。暂停菜单可切换音效。

## V0.9.0-dev.6 · 识别怪物与打击反馈

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [战斗截图与图鉴](docs/mini.md) · [十分钟对照表](docs/pace_dev6.csv)。暂停 → 怪物图鉴，查看常见怪、首领、地域变体和精英招式。战斗中注意“抗”和“弱”及首领落点。普通波仍为 30 秒，按场上剩余数量分开增援。下方组队入口继续可用。

## V0.9.0-dev.5 · 本机好友冒险

使用 Node.js 24，双击 [start-mini.cmd](start-mini.cmd) 后打开 [微信预览](http://127.0.0.1:4399/build/mini/mini-wx.html) 或 [抖音预览](http://127.0.0.1:4399/build/mini/mini-tt.html)。选择职业，点右上角暂停 → 好友组队。请在独立窗口打开同平台链接，第二至四人分别在网址末尾加 `?player=2`、`?player=3`、`?player=4`。房号相同、账号和席位各不相同。只支持本机测试，切到后台会离队。[操作与验证范围](docs/mini.md)

## V0.9.0-dev.4 · 双职业与技能图鉴

[打开触控试玩](build/mini/晨曦谷-触控试玩.html) · [职业截图和验收](docs/mini.md)。新玩家先选剑士或法师。已有角色点暂停进入「切换角色」或「技能图鉴」。离线试玩按角色分别保存，浏览器联机版仍从根目录入口启动。

## V0.9.0-dev.3 · 小游戏地图与营地

[直接试玩](build/mini/晨曦谷-触控试玩.html) · [探索操作和模拟截图](docs/mini.md)。5 级或提前离开出生区后打开地图。选中「近营」并设为目的地，跟随箭头到达营地，接取巡查委托。遗失物可在地图中追踪。

## V0.9.0-dev.2 · 小游戏背包与装备养成

3 级拾取第一件装备后，点战场提示查看换装差值。10 级开启强化、继承和重铸，20 级开启附魔。[装备截图与验收](docs/mini.md)。

[触控试玩](build/mini/晨曦谷-触控试玩.html) · [双端工程与验收范围](docs/mini.md)。首次拖动开战。微信、抖音和浏览器各有独立试玩存档。完整联机体验继续使用 V0.8.9。

## V0.8.9 · 星辉遗迹

5 级后打开地图，点「遗迹」并设为目的地。靠近石碑，踩亮两枚星印，回到石门前开启秘匣。[路线和奖励](docs/ruins.md) · [实测画面](docs/status.md) · npm run check:ruins 验证探索、读档与开箱。

## V0.8.8 · 精英招式与分批增援

[精英招式与十分钟数据](docs/elites.md) · [实测画面](docs/status.md)。第 4 波起留意特殊精英左肩徽章和地面红圈，双星有两处落点。运行 npm run check:elites 验证三种攻击及恢复。

## V0.8.7 · 六种地域怪物

[查看七组形态与攻击提示](docs/region-forms.md) · [实测截图](docs/status.md)。运行 npm run build:regions 从项目模型烘焙动作图集，npm run check:regions 检查地域阵容和图层切换。

## V0.8.6 · 连斩与职业觉醒

[四职业战斗截图](docs/status.md) · [特效与验收](docs/feedback.md)。3 秒内接续击杀，3 连斩开始提示，10 连斩变金色。运行 npm run check:effects 检查四职业战斗与预警。

## V0.8.5 · 装备拾取

靠近地面装备自动拾取。点底部卡片或背包，直接查看刚捡到的装备。多件同时到达且空位不足时优先高品质。[规则](docs/pickup.md) · [浏览器截图](docs/status.md) · npm run check:pickup

## V0.8.4 · 七区环境

离开晨曦谷后，六个外区各有独立树石、植被、宝箱、治愈泉和路石。手动走位、过桥和靠近拾取的操作不变。[素材与规则](docs/biomes.md) · [七区截图](docs/status.md) · npm run check:biomes

## V0.8.3 · 怪潮模型

单人设置里将「角色外观」切换到实验 3D，继续冒险即可看到实时怪物。围攻时收起重复名牌。[九种怪物](docs/enemy-models.md) · [浏览器截图](docs/status.md) · npm run check:enemies

## V0.8.2 · 法师实时模型

单人选择法师，打开设置，点「角色外观」切换到实验 3D，再点「继续冒险」。查看[浏览器截图](docs/status.md)和[模型验收](docs/mage-model.md)。原画仍为默认，切换仅在当前页面有效。

## V0.8.1 · 分区探索

地图黄虚线是怪潮边界。离开无人留守的区域后，当地怪潮暂停，回来接着打。和队友贴近过界可以一起作战。[规则与测试](docs/fronts.md) · [浏览器截图](docs/status.md)

## V0.8 · 穿戴与试穿

打开背包，选装备后点角色试穿或预览卸下。再点一次还原，点下方穿戴或卸下才正式生效。点套装详情查看三套件数与全身属性变化。好友只能看到实际穿戴。[截图](docs/status.md) · [预览规则](docs/set-preview.md) · [联机同步](docs/appearance.md)

开发环境运行 npm run check:wear 检查动作格与试穿，npm run check:party 验证四窗口同步。构建完成后用 PowerShell 执行 ./tools/pack-preview.ps1 -Version 0.8.9 打包，目标文件须未存在。

## V0.7 · 晨曦谷战斗与探索

[战斗截图](docs/status.md) · [区域同步](docs/level-sync.md) · [装备图标](docs/gear-art.md) · [掉落反馈](docs/loot-art.md)

浏览器用同分辨率 WebP 载入，PNG 原图留在源码目录。替换原图后运行 `npm run build:art`，再运行 `npm run build`。使用 `npm run check:art` 在 Edge 验证攻击、同步提示和过桥。试玩包仅含运行文件。

## V0.6 · 角色跨世界与共享仓库

[账号与换房说明](docs/realms.md) · [试玩截图](docs/status.md)

默认使用六位模拟账号。请记下编号。设置中可切换世界、存取装备、返回大厅换职业。点大厅「模拟账号 ⇄」可恢复旧席位模式，两种进度分开保存。npm run check:realms 验证跨世界和跨职业存取。

### 四人好友世界

[试玩说明](试玩说明.txt) · [战斗与十分钟测试](docs/party.md) · [服务和存档](docs/party-server.md) · [组队界面](docs/party-ui.md)

Windows 安装 Node.js 24.22 后双击 start-party.cmd。也可执行 npm run party 并打开 [本机好友大厅](http://127.0.0.1:4398/#party)。同一台电脑上选同一平台、同一房号、不同席位。设置可新开组队窗口。服务端存档与单机隔离，房间成员可分别进入。联机时点右上角升级，打开菜单不暂停战斗。仅供本机联调，无真实平台身份验证。npm run check:party 验证四页面交互，npm run party:pace 模拟十分钟。

## 单人 · 晨曦谷冒险试玩

用 Edge 打开 [index.html](index.html)，无需联网。拖摇杆、滑动战场或用 WASD / 方向键。齿轮或 Esc 暂停。主界面默认使用样板风格动作图集，暂停菜单可试验 WebGL 3D 剑客、基础怪和首领。其余敌人仍使用预渲染图集。

- **首个远行目标**。5 级或离开初始区块后，点地图 → 营地 → 设为目的地。靠近帐篷接取巡查，按导航点亮两处烽火，在金圈中击败怪物，返回营地领取附魔卡。[营地与传送](docs/camps.md) · [地图](docs/map.md) · [生态变体](docs/variants.md)
- 每波 30 秒分批来怪，休整 2.4 秒，每五波挑战首领，果冻王、石壳长老、星芒女王轮换。[十分钟节奏实测](docs/waves.md)
- 点头像可切换剑士和法师，分别保存。法师使用星杖，星弹在命中位置爆炸。5 级开始加入月轮、寒冰阵和[组合进化](docs/skills.md)，暂停菜单查看搭配。外围河流需寻找桥梁。[导航规则](docs/navigation.md)
- 接近蓝球获得经验。2 级选技能，3 级首次晨风武器掉在身旁，靠近入包。地图在 5 级或走出初始区块后可用。走近宝箱、泉水和遗失物自动交互。
- 铁匠功能集成在背包。10 级开放强化、继承、重铸，15 级转职，20 级[选卡附魔](docs/gear.md)，转职后 30 级可手动觉醒。当前转职在本次存档不可逆。
- 普通装备满包保留地面。死亡时除穿戴装备和初始武器外，随机掉落背包候选装备的 30% 和强化石的 20%，向下取整。沿箭头返回捡取。
- 浏览器本机保存，换位置、清理缓存或使用其他浏览器可能无法续玩。重开清除当前进度。请不要同时在多个窗口编辑同一存档，出现存档冲突会停写。

[六张概念样板](docs/gallery.html) · [实际试玩截图与完成度](docs/status.md) · [图标](docs/art/icons.md) · [ImageGen 提示词](docs/art/prompts.md)

## 开发

Node.js 24，首次运行 npm ci。npm run build 进行严格检查并打包到 client/play.js。npm test 运行自动化测试。npm run pace 执行十分钟模拟。npm run patrol 模拟双职业远行。安装 Edge 后 npm run check:edge 验证交互。不要手改生成的 play.js。

战斗规则在 shared，参数在 configs，client 为浏览器验证层。[独立同步试验](docs/sync.md) 通过 npm run trial 启动，使用独立数据库，与本机单人游戏不共用资产。
