# 无尽荒境 · JV06 三首领与精英预警

**JV06-01～03 R1 全部通过**　2026-12-23　·　造型概念与静态合成　·　只读参照 dev.16.0.22

[同族比例](r1_01_scale.png)　｜　[三首领定妆](r1_01.png)　｜　[首领预警](r1_02.png)　｜　[九个动作放大](r1_02_poses.png)　｜　[精英五招](r1_03.png)　｜　[返回集中看图](../../jv3d_review.html#jv06)

用户已批准三张 R1，授权按图接入、测试及通过后合入公共测试包。[运行实绘对照](../../jv06.html)和[接入说明](../../jv06.md)单列。下文保留原始概念图和审稿口径。

## JV06-01 R1　同族与首领

先看 [390 × 844 比例稿](r1_01_scale.png)。三行分别取同族、首领和御剑使 R7 对齐地面，供判断小尺寸轮廓。三组分开比较，不表示同时刷新。再放大看定妆。

![JV06-01 R1 同族和三位首领定妆概念图](r1_01.png)

- **果冻王**用紫角夹住短金冠，透亮的下腹和厚绒披风留出软硬对比。压低时能看见两侧小手。
- **石壳长老**把晶簇集中在背甲，白眉和胡须分开，靠眉弓和前足表现重量。抬爪时不盖住额心符纹。
- **星芒女王**用星冠、花瓣裙、短柄杖区分普通水灵，翅膀向上展开。看蓄力和落杖时能否分辨杖尖朝向。

普通同族沿用项目身份，仅作比例参照。放大图比较体积和材质。手机图按原绘制框排布，首领 111、精英 75、果冻 62、石壳与水灵 57，透明留边和姿态会使可见宽度不同。绘制框不代表碰撞范围。

## JV06-02 R1　三种关键态

![JV06-02 R1 狂暴后的手机预警与三态概念对照](r1_02.png)

[九个动作放大对照](r1_02_poses.png)　·　每格链接均为 390 × 844 手机模拟图。命中列取原地未撤离的示例，伤害数字只为说明遮挡。三列分别取样，间隔不代表连续帧。

| 首领 | 普通蓄力 | 普通命中 | 狂暴后重新锁定 |
| --- | --- | --- | --- |
| 果冻王 · 1.25 秒 | [压低，半径 72](r1_02_king_charge.png) | [举手弹起，单点震波](r1_02_king_hit.png) | [金眼，半径 82，向右出圈](r1_02_king_rage.png) |
| 石壳长老 · 1.45 秒 | [抬爪，半径 47](r1_02_elder_charge.png) | [双爪压地，三点裂地](r1_02_elder_hit.png) | [青晶亮起，半径 57，横穿阵列](r1_02_elder_rage.png) |
| 星芒女王 · 1.20 秒 | [举杖，三点半径 37](r1_02_queen_charge.png) | [展翼前指，三点星落](r1_02_queen_hit.png) | [紫翼，五点半径 47，向右下离开](r1_02_queen_rage.png) |

生命降至 50% 或以下时进入狂暴。若当前招式已锁定，保留原落点、半径和计时。下一次锁定才扩大半径，女王才由三点变五点。长老三点共线，相邻中心距为半径的 1.6 倍，示例分别选纵排和横排。女王副圈距中心 115，朝向会随施放次数旋转。两组强化示例均选第 3 次施放的方向。

地面红边给出判定范围，白色内圈和外沿进度表示蓄力。青色双箭头只在首领危险圈内且有可走方向时出现。本组用开阔地示意，选择让女王的翼尖避开上方落点的站位。冠、爪和受击碎光都收在角色或命中点附近。

## JV06-03 R1　同一批近战怪的五招

![JV06-03 R1 五招避让与肩侧标记概念图](r1_03.png)

金血条识别精英，金折角提示霸体，肩侧小纹章引用网页版已有图案。石壳和近卫各重复出现两次，换招时保留同一造型。青柠跳跳用低身前扑表现疾冲。仅以现有近战怪示范，不改变怪物池和招式分配。

| 精英招式 | 锁定画面 | 撤离画面 | 读图依据 |
| --- | --- | --- | --- |
| 震地 · 1.25 秒 | [石壳团子](r1_03_quake_lock.png) | [向右移出](r1_03_quake_safe.png) | 半径 72，圆心取锁定时的目标位置。 |
| 双星 · 1.30 秒 | [琥珀近卫](r1_03_twin_lock.png) | [离开两圈](r1_03_twin_safe.png) | 半径各 44，中心相距 94，间隙仅 6。示例往下离开两圈。 |
| 疾冲 · 1.05 秒 | [青柠跳跳](r1_03_rush_lock.png) | [侧移避开](r1_03_rush_safe.png) | 按 CB02 用虚线和箭头标方向。末端半径 46。若被截停，落点随之缩短。 |
| 弧光横扫 · 1.15 秒 | [琥珀近卫](r1_03_sweep_lock.png) | [越过侧边](r1_03_sweep_safe.png) | 扇心取施放者，半径 132，夹角 90°，锁定后朝向固定。 |
| 空心雷环 · 1.35 秒 | [石壳团子](r1_03_ring_lock.png) | [贴近内侧](r1_03_ring_in.png) · [撤到外侧](r1_03_ring_out.png) | 到圆心的距离在 70 至 140 之间会命中，含两条边。内侧留出草地底色。 |

手机图采用角色居中的镜头示意，锁定和避让两帧按相对位移排列。以玩家判定点和红边的相对位置读图，衣角和发梢可以跨过边线。安全位置只针对本招。原图中肩章随角色朝向避让，雷环示例放在画面右侧。精英疾冲虚线借用 CB02 方向信号，肩章与虚线在此是手机可读性提案。

## 参照、制作与边界

- 风格来自[第一波](../first-wave.png)、[御剑使原三视图](../jade_turnaround.png)、[R7 造型](../jv01_e/charge_r7/index.html)和[公共实绘](../jv01_e/pub_r7/index.html)。对照[首领状态原稿](../boss_states.png)、[普通怪原稿](../monster_common.png)。
- 预警对照[首领阶段](../../boss_phase.md)、[CB02](../../cb02.md)、[EB01](../../eb01.md)与[已发布画面](../../eb01_play.html)。只读核对 [dev.16.0.22](../../release_16_0_22.md) 归档的 [战斗](../../../build/integration_16_0_22/configs/battle.ts)、[波次](../../../build/integration_16_0_22/configs/waves.ts)、[精英](../../../build/integration_16_0_22/configs/elites.ts)、[锁定与判定](../../../build/integration_16_0_22/shared/waves.ts)、[绘制尺寸](../../../build/integration_16_0_22/client/mini/field.ts)、[纹章](../../../build/integration_16_0_22/client/eliteArt.ts)和[精英预警](../../../build/integration_16_0_22/client/eliteStrike.ts)。
- 内置 image_gen 生成定妆、新姿态和精英起手原画。离线画布排版，使用归档内的 meadow、jade、jelly_faces、creatures、enemy_fx、map_button 与背包图标作参照合成。简化地图、角色环剑及无关战斗信息，顶部模拟标识和底部说明只给审图者看。半径与站位按战斗坐标作图，界面、角度和光效仅用于比较。
- 以下记录保留概念稿阶段的图像来源。运行画面使用[关键态原画](source/action.png)、[精英起手原画](source/elite.png)与首张定妆图分层烘焙。

<details>
<summary>三次内置图片生成的提示词记录</summary>

以下保留原始出图指令，供复核参考图顺序与造型约束。第二条所说的参考图仅指本组设计沿用的初稿，三张 R1 均待用户审定。

**JV06-01 R1 · 定妆**

```text
Use case: stylized-concept. Create a beautiful finished WIDE landscape Chinese 3D creature design plate for our original mobile game 无尽荒境. Image 1 boss_states is the project's previous identity sheet. Image 2 monster_common is for the exact three small related creatures (upper left, upper right and bottom left). Image 3 first-wave supplies soft morning light & greens. Image 4 jade_turnaround provides premium material detail and toy proportions only. No humans.
Re-render as new painstakingly art-directed collectible maquettes, NOT a collage. One continuous shot across a long warm ivory limestone ledge in a sunlit dewy spring garden, softly distant pastel mint hills/clouds, soft blurred clusters of creamy daisies at the far margins, a few delicate sprigs. Fresh editorial calm, nuanced ambient occlusion and soft cast shadows down left, clear sparkling peach rimlight. Elevated 3/4 camera near orthographic facing slightly towards viewer. Clean shapes large, pristine dimensional modeling, smooth highlights, tactile contrasts, no outlines. Three pairs, SIX full bodies in all, shared ground line, same viewing scale, no grid separators. Each PAIR has the small ordinary creature at its left beside its much larger matching boss on the right, a little space between, no occlusion, bosses the same general size and roughly 2.1 times the width of their small kin. Silhouettes must stay separate. No plinths. Keep limbs in frame.
Left pair: tiny smiling translucent tangerine jelly with purple horns beside its proudly pouting FAT round honey-orange jelly KING. Two purple translucent little horns flanking a compact gold crown set with a cut ruby diamond, short red velvet cape with dense plush cream piping, twisted gold clasp. Stubby gelatin hands. A tight smug determined mouth, dark sharp brows and blushing cheeks. Subsurface amber glow and a few trapped bubbles inside.
Middle pair: tiny baby azure turtle with dark slate cobblestone shell and green sprout beside a colossal OLD sturdy blue TURTLE elder. Heavy warm ivory whiskers and brows sweep back from narrow calm watchful eyes, dark beveled basalt shell with a bright turquoise diamond rune at his forehead, graduated rough-cut glowing cyan crystal peaks on back. Weight on both very blunt clawed forefeet. Weathered matte rock against crystal.
Right pair: happy tiny round pink fire-wisp with curled ends, tiny glistening wings, tiny yellow star wand beside a regal fairy QUEEN made of rosy jelly petals with sculpted scalloped peony fringe, petal gown with satin raspberry gold trim, cool violet almond eyes, composed imperious expression, little gold tiara with a glowing pink star, one short pink star scepter and a pair of raised translucent blue-violet butterfly wings sloping upward and inwards. Not human. Keep her scepter clear of the baby.
Lettering precisely typeset in elegant dark pine Chinese, top left small “无尽荒境    /    JV06-01 R1    ·    概念图” and below larger “晨曦谷的三位首领”. Bottom on front of ledge, centered neatly beneath each PAIR exactly these three separate labels: “蜜橙果冻  ·  果冻王”     “石壳团子  ·  石壳长老”     “星芒水灵  ·  星芒女王”. No extra writing, no UI, no attack fx. Fill most of width with creatures.
```

**JV06-02 R1 · 首领分姿**

```text
Use case: stylized-concept. Create an original polished square TRANSPARENT character animation study sheet, exactly 3 columns and 3 rows, nine individual FULL BODY 3D render cutouts. No lettering, no base, no background, no shadow, no particles, no UI. This will supply the posing in a Chinese game concept board. Image 1 is our approved-for-this-study appearance reference for the big characters ONLY. Omit the little companions and scenery. Image 2 shows previous poses, maintain identities but render them afresh with much better dimensional form, believable toy materials, expressive weight, clear poses and polished edges, more of a 3/4 top view from 20 degrees above as seen in game, looking slightly toward viewer's right/down. Match new concept art Image 1. Respect the same 3x3 evenly spaced exact square grid of Image 2. Center each entire creature within its own cell using about 84% width, clear transparent vertical and horizontal gutters between all silhouettes, no clipping even at edges. Preserve essential silhouettes large. Beautiful soft key light high right, peach translucent rim and ground bounce, deep ambient occlusion in folds. Absolutely no text or borders.
COLUMN 1 in all three rows: our squishy translucent orange jelly KING with two purple horns framing a compact gold crown ruby diamond and red velvet fur-trimmed short cape clasped with a tiny gold braid. No arms except two small orange jelly balls. COLUMN 2 in all rows: our broad wise elder blue TURTLE with large ivory moustache arching and curling at tips and enormous thick white eyebrows, domed dark slate armor and brilliant turquoise diamond rune on forehead, cluster of cyan crystals rising on shell, four feet with blunt ivory claws. COLUMN 3 in all rows: our pink jelly flower fairy QUEEN (not human) violet almond eyes, sculpted pink peony fringe and raspberry gold petal gown, gold pink star diadem, matching little gold PINK star scepter held on viewer's left, translucent blue-violet wings.
TOP ROW anticipation: King squashes very low, feet spread, angry pout, hands at ground, cape pooled. Elder braces low with ONE massive paw raised facing out and eyes narrowing, deliberate. Queen raises wand to the sky, wings folded tightly behind, chin tilted down, eyes focused.
MIDDLE ROW attack: King springs up dramatically, stretched tall both little hands high, cape lifts and mouth shouts, eyes happily squeezed. Elder SLAMS both feet planted wide flat, mouth open roaring, head low, lifted whiskers. Queen points star wand directly out toward ground in front of her and calls out, wings open in a V.
BOTTOM ROW a new powered cast, much more fierce, internal emissive eyes with strong dark outlines and glow INSIDE the models, NO glow outside silhouette: King clenches fists in front, eyes yellow-gold and crown glints. Elder in low short-legged stance, blinding turquoise eyes, lit runes, head thrust forward under massive crystal shell. Queen calls forth magic, lifted scepter on a diagonal up, arched wings iridescent violet, eyes hot magenta. No extra stars or effects. All 9 bodies separate on true transparent background.
```

**JV06-03 R1 · 精英起手**

```text
Use case: stylized-concept. Make a wide 3:1 transparent strip of exactly THREE separate, full body original 3D game character cutouts, for a telegraph readability mockup. Three equally wide cells, centered at 1/6, 1/2 and 5/6 of the canvas. ONE existing creature per cell. No text, no grid, no fx in empty spaces, no shadows, no background or platform. Keep generous completely transparent margins and gutters and do not crop anything. Only existing three creatures. Use reference 1 monster_common for the identities. Match the physical texture in our second reference, morning light from upper right, dimensional ambient occlusion, tactile plush vs crystalline resin, warm sharp little smiles. Image 3 is the already established tension on shell armor. Camera tilted 22 degrees down, 3/4 looking toward viewer and a little toward frame right. All characters are ANTICIPATING DANGER and preparing to strike with a very determined frown. Clean silhouettes.
LEFT cell: reference 1 top right small blue turtle, crouched low on four stubby blue feet, weight on front, dark purple-grey faceted basalt dome shell, tiny bright green sprout on top. The seams between shell plates are LIT thin golden yellow lines like image 3, body remains blue outside armor, no shield bubble. No weapons, no facial hair. 
MIDDLE cell: reference 1 bottom right purple jelly armored guard. Squat and round, bright violet gelatin with tiny feet and hands, silver knight helmet with magenta plume curving back, angled eyes, clenched determined expression. Short silver sword warm gold hilt raised on viewer's left, on viewer's right a compact shield with a glinting CUT AMBER GEM, glint along helmet rim. No crown or limbs.
RIGHT cell: reference 1 top center mint green jelly bunny, pulling body low and launching to the right in a sprint, two long swept back mint bunny ears with rosy centers, dark sparkling oval determined eyes and pink cheek circles, translucent mint body and tiny glossy green jelly limbs, no armor of any kind. Keep entire body and ears clearly inside its own cell. All three bright polished round 3D collectible toys, freshly modeled in a strong charge pose, no gradients behind them.
```

</details>
