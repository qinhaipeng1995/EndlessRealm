# SC01-01 R1 · 晨曦徽章独立验收

已随 [dev.16.0.18 公共测试](release_16_0_18.md) 合入。下文保留 dev.16.0.11 独立验收与当时的补丁，后续请接续 build/integration_16_0_18。

2026-12-23　用户“你按方案A来吧”确认[方案 A 及四种状态](sc01.md)。已完成独立开发和运行核对，待公共整合。B 稿保留供追溯。

[批准稿与运行对照](sc01_play.html)　·　[剑士首选](../build/dev16/SC01/candidate/build/sc01/first.html)　·　[追踪焚月剑轮](../build/dev16/SC01/candidate/build/sc01/tracked.html)　·　[法师选卡](../build/dev16/SC01/candidate/build/sc01/mage.html)

三个试玩入口都在页面内存中保存进度。点「继续冒险」展开，刷新可重来。按住中间卡再滑出不扣点，松手选中后消耗一次，左手可继续走位。六秒收起后点「升级 ×1」重开。

## 画面与手势

| 核对项 | 批准稿 | Edge 运行画面 | 结果 |
| --- | --- | --- | --- |
| 首次选择 | [A 初选](art/sc01/adefault_r1.png) | [微信模拟](art/sc01/live/first.png) · [网页实战](art/sc01/live/web.png) | 暖白瓷面，三格金边圆徽，伤害 44、34 与基础攻击 +6 对齐 |
| 按下 | [A 按下](art/sc01/apress_r1.png) | [按住引雷剑](art/sc01/live/down.png) | 中卡下沉 2 像素并亮边。滑出取消，保留 320 毫秒防连点 |
| 追踪 | [A 追踪](art/sc01/atracked_r1.png) | [微信模拟](art/sc01/live/tracked.png) · [网页](art/sc01/live/web_track.png) | 飞剑轮 2 对准焚月剑轮指针，说明解锁后可换组 |
| 收起 | [A 收起](art/sc01/afold_r1.png) | [保留升级点](art/sc01/live/fold.png) | 六秒自动收起和手动收起均能重开 |
| 额外覆盖 | [原图](art/sc01/original.png) | [抖音法师](art/sc01/live/mage.png) · [320 像素网页](art/sc01/live/web_320.png) | 法师仍用星弹，窄屏选卡的标题、收益与条件无溢出 |

- 游戏在 390 × 693 逻辑画面绘制。常规状态升级入口在右下，觉醒、营地或精灵服务占用时，入口移到右侧上方，避免热区重叠。合招追踪提示也为场景服务让位。危险预警沿用原有避让规则。
- 前三枚徽章使用批准的[透明原图](art/sc01/badges_r1.png)，以 336 × 112 WebP 共用，22,352 字节。其他技能沿用原图标和金边圆框。缺图时回退原图集。玩家移动和截图时间会改变背景、连斩数和怪物位置。
- 数值、出牌与扣点仍取现有游戏逻辑。未改 shared、server、正式存档键、技能平衡及公共发行物。

## 验证与范围

- TypeScript 严格编译通过。选卡专项、联机入口、地图按钮共 9 项串行测试通过，覆盖全职业预览、主动与被动进化、触控边界、觉醒避让和贴图回退。
- 独立候选运行了 tests/sc01-ui.mjs、ui.mjs、mage.mjs、sk03-ui.mjs、mini-ui.mjs、mini-wardrobe-host.mjs、mini-party-ui.mjs 和 sk02-online.mjs --tracking。覆盖实战升级、拖动取消、连续点选、转职与觉醒、图鉴追踪、拒绝后重试、四人重连及平台隔离。最后调整了被动进化名与网页长文案字号，重新构建并复查相关用例。
- dev.16.0.11 副本按正式分包配置构建，微信、抖音主包各 2,979,030 字节，总包各 10,628,708 字节。六分包保留。未在微信和抖音真机上测试，后续合并须以当时的版本复核体积和安全区。

## 整合交接

[候选源码](../build/dev16/SC01/candidate/)接续截图对应的 dev.16.0.11。两份运行补丁择一使用，勿重复套用。运行变更涉及 client/skillChoice.ts、skillPanel.ts、main.ts、mini/hud.ts、start.ts、host.ts、mini/assets/skill_badges.webp、configs/mini.ts 与 index.html。

- [dev.16.0.11 运行补丁](sc01.patch)和[工具与测试](sc01_verification.patch)在原归档通过 git apply --check。
- [dev.16.0.12 运行补丁](sc01_for_16_0_12.patch)保留机关资源及缺图回退，与同一份工具和测试在该归档通过 git apply --check。仅检查补丁可用性，未在此版替换文件或运行整包验证。后续版本须按最新归档局部合入。
- 在候选目录执行 node tools/sc01-preview.mjs 可从已构建的 build/mini 生成三份试玩，node tests/sc01-ui.mjs 导出运行图。原图变更时才需要用 tools/sc01-atlas.mjs 重新生成 WebP。
