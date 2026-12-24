# JV08 召唤物与四职业觉醒

**2026-12-24 · JV08-01 R1、JV08-02 R1、JV08-03 R1 视觉方案全部通过。** 用户在本组审图会话确认“JV08-01～03 R1 全部通过”。

2026-12-24 已在 [dev.16.0.25](../../release_16_0_25.md) 公共测试版接入。查看[三端实绘](public/index.html)或[四职业触控试玩](../../../build/integration_16_0_25/build/jv08/play/index.html)。

2026-12-23 送审的三张主图和四张补图按原样保留，图内“待审”为出图时标记。以下是静态概念合成，手机画面按 390 × 844 排版。人物、怪物与界面用于比较距离和遮挡。送审当时未接入运行包。

| 图号 | 建议先看 | 再看 | 审查重点 |
| --- | --- | --- | --- |
| JV08-01 R1 | [四种组合的手机距离](r1_01_phone.png) | [星兽与协击主图](r1_01.png) · [造型近景](star_forms.png) | 无翼和有翼能否分清，三兽是否挡脸，能否与橙色果冻区分 |
| JV08-02 R1 | [四职业峰值及三种剑效](r1_02_phone.png) | [十二帧主图](r1_02.png) · [起手和结束竖屏](r1_02_edges.png) | 三剑与八剑能否数清，六颗流星是否分出先后，结束时是否恢复常态 |
| JV08-03 R1 | [四人、怪潮与低画质主图](r1_03.png) | 同图下方的局部对照 | 先找红圈外沿，再找自己、三只星兽和队友觉醒纹章 |

本次批准范围涵盖星兽造型与协击表现、四职业觉醒特效、四人混战预警及低画质表现。沿用现行技能数量、时序与数值，不涉及人物定妆、按钮或规则变更。开发和公共包复测记录见上方链接。

## JV08-01 R1 · 星兽与群星守护

![星兽近景、作战位置与协击](r1_01.png)

- 金色星角、紫色尖耳和奶白脸区分友方星兽与橙色圆身果冻。普攻 5 级展开双翼。平时一只，觉醒三只，未进化也可以觉醒。觉醒结束保留原进化状态。
- 星兽跟随主人沿椭圆绕行，水平半轴 54、竖直半轴 37，中心比主人高 12。相位为战斗毫秒数除以 520，三只相隔 120°。图下方虚线是讲解标记，回位指继续绕行一周，约 3.27 秒回到同一相位。星兽不会飞去撞怪。
- 紫色星弹从杖头发出，金色协击弹从星兽当时的位置发出。协击优先选择星弹主目标，须从星兽算起距离小于 235。目标无效或超距时另寻有效目标，无有效目标不发射。协击间隔 1050 ms，进化前后威力为普攻的 70% 和 95%。图示同一目标，未规定两弹必须同时发射。

## JV08-02 R1 · 四次独立施放

![四职业关键帧](r1_02.png)

真实释放沿用 15 级转职、30 级已转职且存活、能量满后手动触发。总时长 6500 ms。手机按钮按剩余秒数向上取整，因此刚开始可显示 7 秒。起手姿态在小游戏和队友图层用前 480 ms 分三段，实时立体姿态用 860 ms。两者均不决定技能总时长。峰值指便于审查特效的选帧。

| 职业 | 起手 / 峰值 / 结束，单位 ms | 立体演出节奏 |
| --- | --- | --- |
| 血怒战士 · 血怒爆发 | 128 / 570 / 6500 | 压身举剑。18 粒赤金碎火从 160 ms 起分三批，相邻批间隔 47 ms，每粒抛落 870 ms |
| 御剑使 · 御剑领域 | 442 / 930 / 6500 | 八剑每隔 32 ms 升起一把，单剑 1040 ms，进度过 58% 后加速外放。远侧剑在发束后 |
| 元素术士 · 星雨降临 | 212 / 680 / 6500 | 六颗流星每隔 126 ms 出现一颗，各下落 730 ms。第六颗在 630 ms 开始，第一颗在 730 ms 结束。竖屏稿将靠近背包的尾迹缩短，保留星核位置 |
| 星界召唤师 · 群星守护 | 155 / 560 / 6500 | 三兽在觉醒生效时就位，各自的八点星光依次相隔 110 ms 开始，每组持续 1050 ms |

**剑效分层**　常态三剑沿轨道运行，接近脸、握点、靴子或方向箭头时可淡出。八剑是立体觉醒起手。范围脉冲的十二道放射剑另作范围提示。为看清数量，分镜将三层分开，手持主剑不计入飞剑。御剑和元素的范围脉冲间隔 580 ms，范围 255，按真实目标结算。十二道剑与六颗流星均不代表固定命中次数。

本组把立体演出放到手机比例上预览。现行小游戏与组队主要使用轻量纹章。近景用归档帧示意起势和发力，未制作新动作。竖屏对照省略无关的攻击、伤害数字和掉落，结束帧假定没有新增充能。镜头、尾迹避让和材质均为本次审图选择。

## JV08-03 R1 · 四人混战

![四人视角与相同预警进度](r1_03.png)

- 4 号星界召唤师看本人的职业效果。1 号血怒、2 号元素、3 号御剑保留名牌旁的职业纹章和剩余时间弧。队友不重复铺开本人演出。
- 左屏 14 只怪，后两屏均为 31 只怪的模拟摆位。精英震地半径 72，预警共 1250 ms，已过 900 ms，余 350 ms。白色进度弧在前景，红圈外是这一次震地的安全侧。怪数用于画面压力对照，不推演具体波次的生成和存活数。
- 超过 24 只怪或遇危险预警时，收掉环剑、装饰碎光、队友起势和扩散星点。中屏借用立体试炼的 0.72 倍星兽表现作为高清收敛提案。右屏沿用小游戏轻量星形，保留数量、轨道与计时。静帧不验证同位名牌遮挡、动态帧率或网络同步。

## 参照与制作

- [审图总表](../../jv3d_review.md) · [dev.16.0.22](../../release_16_0_22.md) · [职业规则](../../careers.md) · [联机觉醒](../../party_awake.md) · [美术规范](../../visual.md)
- [御剑使原三视图](../jade_turnaround.png) · [晨曦谷 B 版](../first-wave.png) · [R7 审稿](../jv01_e/charge_r7/phone.png) · [R7 公共对照](../jv01_e/pub_r7/r7.png) · [星兽试招](../mini_awake_stars.png) · [四人原稿](../mini_awake_team.png)
- 按 [归档](../../../build/integration_16_0_22/) 只读核对 [战斗结算](../../../build/integration_16_0_22/shared/battle.ts)、[战斗参数](../../../build/integration_16_0_22/configs/battle.ts)、[职业参数](../../../build/integration_16_0_22/configs/careers.ts)、[立体演出](../../../build/integration_16_0_22/client/careerAwake.ts)、[星兽与环剑](../../../build/integration_16_0_22/client/careerEffects.ts)、[飞剑与脉冲](../../../build/integration_16_0_22/client/careerArt.ts)、[纹章](../../../build/integration_16_0_22/client/awakening.ts)、[星兽轻量绘制](../../../build/integration_16_0_22/client/mini/starArt.ts)及[精英预警参数](../../../build/integration_16_0_22/configs/elites.ts)。
- 内置 imagegen 生成星兽、晨曦谷空景和效果材质，再按时序与坐标做静态图版。人物沿用归档的 jade、hero_moves、mage，敌人沿用 jelly_faces、creatures。手机界面参考归档 .test-mini_wx_* 和 public-shots/wx_wake_4.png。人物仅作比例和遮挡参照，职业外貌仍归各自专项。
- 只交付本目录图片和说明。未改代码、模型、运行素材、按钮、规则、构建、存档、公共包或共享记录。未使用 Meshy、未上传。

<details>
<summary>内置 imagegen 的三组原图生成提示词</summary>

#### 星兽双形态

Use case: stylized-concept. Original companion creature design for the existing colorful 3D game 无尽荒境. Create ONE transparent landscape wide 2:1 clean studio presentation of TWO separate hovering collectible figurines, no text, no lines, no ground shadows, no border. Reference 1 for beautiful soft toy rendering, round shapes, grass bounce light only; do NOT depict the orange jelly enemies or characters. Reference 2 the tiny golden star-shaped allies with purple ears are the specific protagonists to refine. Two copies of EXACTLY THE SAME tiny friendly luminous star cub ("星兽"), ZERO humans, full bodies, front 3/4 view slightly angled to viewer's right, lightly seen from above. Left centered at 25% canvas width = base form with NO wings. Right centered at 75% canvas width = same size same body evolved with a single pair of spread ivory wings, each wing like three beautifully sculpted overlapping ivory & butter-gold chubby feathers curved slightly upward. Both have two tall pointy softly beveled AMETHYST kitten ears with lavender inset, a plump squat STAR-shaped golden butter-yellow body with a short top tuft and rounded little points forming outstretched nubby arms and two small gold oval feet. Rounded cream ivory inset face like a little kitten mask with softly scalloped forehead, sparkling dark plum oval bead eyes with two clean specular dots, soft coral cheek blush, minuscule joyful cat smile. One prominent faceted violet diamond gem set into forehead with a thin polished gold bevel. Tiny engraved star glints in gold near the tips, charming chubby silhouette, legible at icon scale, no fur. High-end physically shaded sculpted satin vinyl, subtle warm subsurface scattering, luminous edges, polished gemstone and gold material contrast, careful occlusion and soft directional daylight from top left. Body diameter about 28% canvas width each. Centered vertically. Leave ample transparent gutter between the two and clear margins on all sides. Maintain the same identity for both, only change is wings, a mild determined expression on the evolved one. No extraneous stars or sparkles around them. No cast shadows, no lettering or graphics.

#### 晨曦谷空景

Use case: stylized-concept. New clean environmental plate for concept boards of the original game 无尽荒境. Very tall narrow smartphone portrait aspect 9:19.5 full bleed. Using the provided first-wave image as strict art direction, render a second empty stretch of THIS SAME sunny garden meadow from the same raised overhead orthographic gameplay camera, soft tactile high-end rounded 3D toys. The framing is slightly further out. NO human NO monster NO slime NO characters NO text NO symbols NO numbers NO overlay NO UI. Need abundant continuous empty sunny grass covering 80% image for a crowded combat layout to be superimposed later. A narrow sparkling turquoise creek with an ivory stone footbridge at the extreme upper right corner only. Little pink spring blossoms over tumbled stone wall, two soft tiered topiary trees at extreme upper left, a few daisies decorating the boundary. A subtle path of tiny weathered pale stepping stones, worn and half hidden, curving from the bridge to vanish at the left edge well ABOVE center. Expansive bright yellow-green smooth lawn with very delicate fine soft variegation, sunlit, NOT oversaturated. The entire middle 65% is continuous low-contrast unobstructed playable lawn extending left to right. A few clover leaves. At the very foot of frame softly defocused tree canopies and pink flowers on both lower corners. Lighting and bouncy color faithful to reference. No landscape horizon or sky. No concentric patterns or arena.

#### 四职业效果材质

Use case: stylized-concept. Create a SQUARE 1:1 transparent studio render reference sheet with FOUR separate spectacular fantasy visual effects, with one single object centered in each quadrant, perfectly isolated, absolutely no backgrounds, letters or lines. Original mobile game 无尽荒境. Ref 1 defines the stylized 3D luminous magic effect materials. Ref 2 defines the accurate turquoise flying sword motif, not the heroine. Ref 3 the star cub's amethyst jewel for color reference. Only four isolated flame / sword / meteor / crescent subjects, no people, no creature, no environment, no title. High-end rounded collectible toy game art direction, deep saturated color contrast and sparkling luminous highlights like translucent polished candy-glass with a brilliant warm core, luscious highlights, crisp edges, no black linework. Designed for a small size. Keep each object safely inside its quadrant with at least a 7% gutter between objects, no clipping. 
Upper LEFT quadrant (25%,25%): one compact stylized lively red-orange flame crest with two curled chip-like flame tips bent to right on top, brilliant golden flame-shaped heart, outer blood red rim, sculptural pure silhouette like a burst of fire. 
Upper RIGHT (75%,25%): ONE single elegant Chinese straight MAGIC FLYING SHORT SWORD shown exactly vertical pointing UP hilt down, a slender long double-edged diamond faceted translucent mint jade and icy aqua-white blade, simple small V-shaped golden guard with a single set turquoise gem, very short emerald hilt and gold pommel. Match the little guardian swords around ref 2. No glow covering the blade, no other swords.
Lower LEFT (25%,75%): one elegant LONG stylized shooting star pointing vertically straight DOWN. small round incandescent golden solar glass stone at bottom, very bright buttery yellow center and bold golden-orange rim. Above it an elegant pointed tapering translucent red-orange and gold fire trail going straight UP like a long upright teardrop, molten golden and white streaks.
Lower RIGHT (75%,75%): one lustrous chunky purple-violet crescent moon crest with thin gold edge, horns pointing to upper right, tiny polished golden 4 pointed glint inside the hollow of the crescent. No background, no floor, no distracting flares.

</details>
