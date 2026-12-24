# 无尽荒境 · JV02 剑士与血怒战士

2026-12-24　用户已确认 JV02-01～03 R1 全部通过，授权按图开发、测试通过后合入公共测试包。已随 [dev.16.0.28](../../release_16_0_28.md) 发布。可查看[运行对照](play/index.html)。以下保留 2026-12-23 原始概念稿。基准为 [dev.16.0.22](../../release_16_0_22.md) 与 [JV3D 分工](../../jv3d_review.md)。本轮只画剑士和血怒战士。

## 先看手机尺寸

各单屏均为 390 × 844 PNG。建议在手机上点开单张看，或在电脑上按原尺寸看。先看能否凭发型、衣摆、肩宽和剑形辨认职业，再放大看脸和材质。

| 角色 | JV02-01 R1 | JV02-03 R1 左跑 | 右跑 | 蓄力 | 命中 |
| --- | --- | --- | --- | --- | --- |
| 剑士 | [定妆](r1_phone_s_idle.png) | [跨步](r1_phone_s_left.png) | [蹬地](r1_phone_s_right.png) | [收肘](r1_phone_s_ready.png) | [送剑](r1_phone_s_hit.png) |
| 血怒战士 | [定妆](r1_phone_r_idle.png) | [横持](r1_phone_r_left.png) | [落跟](r1_phone_r_right.png) | [举剑](r1_phone_r_ready.png) | [砸地](r1_phone_r_hit.png) |

## 按图号审阅

| 图号与原图 | 审查重点 |
| --- | --- |
| [JV02-01 R1 · 全身定妆与战斗距离](r1_01.png) | 左侧剑士用白绳束发、湖蓝双飘带、利落的短衣和露齿笑，和御剑使的青玉发箍、长袍及环剑区分。中间的血怒战士收窄眼形、加宽下颌，靠双角、宽肩、重靴和红色宽刃识别。右侧仅引用 R7 微信模拟原画面。 |
| [JV02-02 R1 · 正侧后三视图](r1_02.png) | 两行按正面、朝右侧面、背面排列，横线对照发顶、腰、膝和脚底。看下颌能否露出、左右手是否清楚、髋甲是否给膝盖腾出空间。正背面均按角色左手握剑，侧面由远侧手握柄。 |
| [JV02-03 R1 · 走攻与第三斩](r1_03.png) | 上半部含左右跑、蓄力和命中各两姿，下半部为四张竖屏模拟。剑士单手前送，血怒战士双手举剑后压身，碎火集中于触地处。另看 [A · 四幅左右跑竖屏](r1_03_run.png) 和 [B · 重击脚底与刃尖放大](r1_03_weight.png)。 |

01、02 和 03 均已通过。A、B 是 03 的补图。

## 尺寸、参照与限制

- [R7 公共画面](../jv01_e/pub_r7/index.html)的[微信待机原图](../../../build/integration_16_0_22/build/jade/public/wx_idle.png)为 780 × 1688，折算为 390 × 844 后发梢至靴底约 85 像素。01 的第三栏直接按比例引用该图，两名新角色按相近高度排入前两栏。03 屈膝时身高随姿势降低，血怒举剑时刃尖高于头顶。
- 新角色、草地、果冻位置及投影是静态审图合成。竖屏以同一张待机图为背景参考，去掉御剑使、环剑和方向标识后排入新稿。头像、任务文字和小地图仅提供界面密度参照，未按新角色或朝向重绘。落点参照取自项目[果冻表情图集](../../../client/assets/jelly_faces.png)。不表达技能半径、数值或新的界面规则。
- 造型对照[第一波](../first-wave.png)、[剑士原始动作](../hero_states.png)、[换装原稿第一位](../sword_outfits_concept_v1.png)、[御剑使原三视图](../jade_turnaround.png)及 [R7 跑攻标尺](../jv01_e/charge_r7/phone.png)。血怒的双角护额、宽刃和第三斩参考[职业规则](../../careers.md)，移动参考[走攻说明](../../motion.md)。参考画面中的御剑使与果冻未另做造型。
- 各视角和动作是分别出图的视觉方案。发束、护手、握柄长度和甲片细节会有小幅差异，静态握点与脚底标线只表示动作意图。送审时尚未进行游戏接入及运行验证。概念图只用于对照，不能用作运行截图。

<details>
<summary>制图记录与提示词原文</summary>

使用内置 imagegen 生成原画及定向修图，保留透明通道后按上述尺寸排版、加图号和标线。以下是实际使用的提示词，按输入先后列出。中间稿名称用于说明引用关系，审图以表内 PNG 为准。

#### 1　双人定妆

输入顺序为`sword_outfits_concept_v1.png`、`hero_states.png`、`jade_turnaround.png`。

```text
Use case: identity-preserve / character concept. Create a pristine EXTREMELY HIGH END 3D collectible JRPG hero pair for the original Chinese mobile game 无尽荒境, using the FIRST unarmored swordsman from the far left of reference 1 as a starting design. Reference 2 top row = his original in-game design with distinctive white tie, dark ponytail and cyan scarf. Reference 3 = art direction, likeness quality, head to body proportions and materials ONLY, do NOT copy that jade character or design. 
Create just TWO figures as clean isolated full body renders, facing camera in lively confident 3/4 front standing poses turning slightly towards viewer's right, feet at same level. WIDE landscape format 3:2. Both heroes about same height around 3.1 heads tall including hair. Each character and their sword completely within its own half, ample transparent gap between, nothing overlapping, roomy safe margins at sides. Make both fill the height. NO text, no stage or shadows cast on floor, no FX. Transparent background. 
LEFT 45%: the independent lead starting swordsman. Nimble, bright young adult, lean and athletic. Rounded but distinct heroic expressive face, one confident eyebrow higher, bright large warm brown reflective eyes, a cheeky slightly open smile with a sliver of white teeth. Dark ink-black sculpted hair tinted midnight indigo, bold asymmetric side swept short bangs with one forehead flick, ivory tie and a compact lifted HIGH ponytail swooping back in two or three pointed curved locks. Recognizable strong silhouette. Saturated lake SKY BLUE scarf with two flowing different-length fabric ends to the left, white narrow diagonal stripe near the tips. SHORT ivory crossed martial jacket ending just below the belt, deep blue side panel, rolled sleeves, dark navy under-collar, one amber triangular fastening at the belt, a blue tied sash tail off to the side, visible dark indigo trousers down to cream boot cuffs, caramel leather split bracers and short rounded boots with tan tread. Warm brushed brass hardware, no ornate trim, absolutely NO jade or robe skirt. A SINGLE modest short straight double edged sword on the right side of his image, gripped with one hand, pointing diagonally up and away from face. Glacial glassy blue faceted blade, small simple warm gold bar guard, dark wrap grip, gold pommel. Other fist loose. Visible legs.
RIGHT 55%: his Bloodrage Warrior advancement. A supremely charismatic stockier distinctly different face with squarer jaw, tan skin, narrower intense amber eyes under powerful dark angled eyebrows, determined compressed mouth. Swept back sculptural black hair with deep burgundy tips, gathered in high short red-bound thick hair tuft. Burnished gold forehead band with ruby kite centerpiece and TWO short thick upswept red-gold horns at temples. Very broad shoulders, thicker arms and boots, low wide solid stance, two huge rounded crimson lacquered layered pauldrons, beveled warm gold edges, dark graphite blued steel breastplate, crimson scarf cowl and short split red tails blown left, chunky gauntlets, segmented hip armor with visible thighs, articulated large knee plates. High contrast, large clean shapes, only a few gold edges and a central recurring diamond. NO skulls. Holds ONE massive heavy BROAD straight two-handed greatsword in a low one-hand idle grip to his outer right, big faceted deep scarlet red blade, thick bright hot tangerine bevel, dark fuller and short chunky gold guard. Point diagonally towards ground out to the right, fully in frame.
Exceptional 3D hand sculpted toy rendering, premium polished soft vinyl, delicate satin fabric weave, sculpted hair locks with fine directional grooves, soft subsurface skin peach blush, big eye catchlights, soft warm key from upper left, cool fill, creamy rim lights and contact occlusion. Joyful bright and dimensional like references. No outlines, no painted look, no fake stickers, no pedestals, no extra objects, no text, no other cast. Ensure clean hands gripping sword hilts, exactly two swords.
```

#### 2　战场空景

输入顺序为`wx_idle.png`。

```text
Use case: precise-object-edit. Reference 1 is a screenshot from our original mobile game. Make an EXACT same aspect portrait 390:844 presentation environment plate for placing a concept design later. Preserve the image, exact same positions, same exact crop and size, match pixel for pixel as much as possible. The ONLY change is to remove the tiny human player character from the very center, including the ponytail, sword, and the two tiny orbiting swords, also remove the little cyan facing chevron and surrounding two cyan dashes. Preserve his small oval neutral ground shadow for placing a new character. Fill with currently surrounding grass and the curved white circle line. Keep all other things unchanged, especially HUD, all typography, little orange slimes, camp portal, bridge, ground stones, yellow-green soft grass. Do not add new elements, text, particles, watermarks or characters.
```

#### 3　剑士三视图

输入顺序为双人定妆。

```text
Use case: identity-preserve. Produce a professional 3D video game sculpt turnaround triptych. Input 1 is our own first-draft concept pair; draw ONLY the starting swordsman on the LEFT SIDE OF IMAGE (the blue scarf character, NO armored warrior). Lock his exact identity, facial expression, proportions, wardrobe construction and materials. 
Wide landscape, image ratio about 2:1. THREE independent full standing figures in ONE ROW, same character seen from 3 exact orthogonal angles by rotating his whole body, same relaxed neutral A stance, same pose, same scale. Each figure occupies nearly full canvas height, perfectly aligned at tops of hair and soles of boots. Studio orthographic camera AT MID TORSO HEIGHT, no perspective. 
1 LEFT: Dead straight-on FRONT view, nose centered, both ears visible evenly. 
2 CENTER: perfect 90 degree RIGHT-FACING SIDE PROFILE, looking to the RIGHT edge of the image, one eye visible, legs overlap. 
3 RIGHT: exact 180 degree REAR facing away from viewer. No trace of face in rear. 
Feet planted shoulder width apart, arms relaxed held a bit away from waist, near-linear wrists, empty hand relaxed, thumb and rounded fingers readable. Hold his ONE SWORD in anatomical LEFT hand (on viewer's RIGHT when seen from front, on viewer's LEFT when seen from rear), pointing diagonally down and a little away and forward with tip clear of the ground; do not cover his legs with sword. Show grip guard and depth of blade. Keep clothing, belt, boots and sword form, linear dimensions and position consistent between views. Preserve plausible nape, shoulder volume, palms, belt at hips, room for knees and boots. Hair and cloth move with rotation. Do not turn his head independently.
He has a joyful open confident smiling face, bright dark brown round eyes, high swooping ink black ponytail with ivory tie, side swept indigo black bangs, his signature sky blue double-ended scarf with white stripes near the tips, short ivory asymmetrical martial tunic with navy inset, caramel leather bracers with gold edging, brown belt with amber gold triangular clasp, knotted sky blue sash on his left hip, loose indigo pants, cream boot cuffs, brown boots. Compact straight double edged faceted ice blue short sword, plain gold rectangular guard, dark wrapped short hilt with gold pommel. Keep the simple starter outfit exactly, no armor, no jade ornaments, no long coat.
Preserve superb tactile premium 3D toy render quality, exceptionally clean, very rounded sculpted hair locks, warm soft lighting from upper left, natural specular highlights, translucent skin peach blush, fine weave fabric, eye catchlights, detailed brushed trim, soft contact occlusion. Three full figures neatly separated side by side. NO cropping any part including hair, boots or swords. Absolutely no scenery, no shadow on floor, no frames or guides, no typography, no labels, no icons, NO extra poses or objects; TRANSPARENT alpha background.
```

#### 4　血怒三视图

输入顺序为双人定妆。

```text
Use case: identity-preserve. Produce a professional 3D video game sculpt turnaround triptych. Input 1 is our own first-draft concept pair; draw ONLY the Bloodrage Warrior on the RIGHT SIDE OF IMAGE (the crimson armored one with the horned headband, NO blue scarf swordsman). Lock his exact identity, facial expression, proportions, wardrobe construction and materials. 
Wide landscape, image ratio about 2:1. THREE independent full standing figures in ONE ROW, same character seen from 3 exact orthogonal angles by rotating his whole body, same relaxed neutral A stance, same pose, same scale. Each figure occupies nearly full canvas height, perfectly aligned at tops of hair and soles of boots. Studio orthographic camera AT MID TORSO HEIGHT, no perspective. 
1 LEFT: Dead straight-on FRONT view, nose centered, both ears visible evenly. 
2 CENTER: perfect 90 degree RIGHT-FACING SIDE PROFILE, looking to the RIGHT edge of the image, one eye visible, legs overlap. 
3 RIGHT: exact 180 degree REAR facing away from viewer. No trace of face in rear. 
Feet planted shoulder width apart, arms relaxed held a bit away from waist, near-linear wrists, empty hand relaxed, thumb and rounded fingers readable. Hold his ONE SWORD in anatomical LEFT hand (on viewer's RIGHT when seen from front, on viewer's LEFT when seen from rear), pointing diagonally down and a little away and forward with tip clear of the ground; do not cover his legs with sword. Show grip guard and depth of blade. Keep clothing, belt, boots and sword form, linear dimensions and position consistent between views. Preserve plausible nape, shoulder volume, palms, belt at hips, room for knees and boots. Hair and cloth move with rotation. Do not turn his head independently.
He has a strong stocky body, slightly tanned character with a square face, determined compressed mouth, concentrated amber eyes under angled eyebrows. High black ponytail, red hair tie, burgundy tips. Preserve two short upward curved crimson horns with gold sockets on either side of his gold band with center ruby. Preserve oversized deep red rounded double-layer shoulder armor with bevelled gold borders, exposed short section of bicep, black gauntlets, dark gunmetal and gold plated chest, red cowl with two short thick trailing red scarf tails, hip faulds, scarlet central tabard, gold diamond knee guards, stompy iron boots. His massive scarlet straight greatsword has a central dark fuller, thick beveled bright red edges, a short golden block guard with an inset ruby and a dark wrap hilt. Preserve all this. Ensure blade looks massive in each view, no long robes or capes, no fantasies added.
Preserve superb tactile premium 3D toy render quality, exceptionally clean, very rounded sculpted hair locks, warm soft lighting from upper left, natural specular highlights, translucent skin peach blush, fine weave fabric, eye catchlights, detailed brushed trim, soft contact occlusion. Three full figures neatly separated side by side. NO cropping any part including hair, boots or swords. Absolutely no scenery, no shadow on floor, no frames or guides, no typography, no labels, no icons, NO extra poses or objects; TRANSPARENT alpha background.
```

#### 5　四个跑姿

输入顺序为双人定妆、`jv01_e/charge_r7/phone.png`。

```text
Use case: identity-preserve, premium 3D game action pose renders for a character concept sheet. Input 1 = my project's own new original costume designs. Keep their exact likenesses, proportions (3 heads tall), face, NO style changes. Input 2 = reference for tilt of the game camera and dynamic stride ONLY. Do not draw the jade robed figure from input 2, no orbiting swords, no other objects from input 2.
Match the same wonderful production quality as image 1 — beautifully finished 3D digitally sculpted collectible vinyl heroes with plush matte skin, big catchlights, elegant defined chunky midnight purple ink black hair locks with directional grooves, thick rounded bevels, believable high quality textile weave and gold speculars. Warm soft key light from upper left, rich rim light. TRANSPARENT alpha background. Clear air around EACH entire figure including tips of scarves and weapons, each pose contained in its own sector. No cropping, no frames, no text, no lines, no platforms. No flat anime, no outline, no gritty fantasy. 
Square image. A precise 2 x 2 sprite sheet grid without borders, four different fully visible independent figures, NO interaction. Each figure centered within its own quadrant with whitespace between quadrants. This is a study of high speed running with swords. Dynamic 3/4 running poses looking slightly down upon them by 20 degrees as in input 2. Powerful forward lean, vigorous long split strides, believable foot contacts, face always clearly readable. Hands GRIP the weapon at guard, other arm visibly pumping for balance. Keep weapon in character's anatomical LEFT hand throughout. Each one grips a single sword and is running, no attack effects. Ponytails and scarves streaming HARD back away from the direction of travel.
TOP ROW: TWO running poses of the left blue scarf hero. SWORDSMAN: his ivory-tied high swooping ink blue-black ponytail, short ivory asymmetric tunic, long bright sky blue double tail scarf with white tip stripes, amber triangular belt clasp and blue side knot, brown bracers, navy baggy pants, cream cuffs and short brown leather boots. Alert bright round brown eyes. Only ONE straight SHORT faceted ice blue sword with gold rectangular plain guard, brown handle and gold pommel.
TOP LEFT: sprint towards LEFT edge of canvas. Long airborne stride LEFT, sword carried low forward toward left edge; scarf and ponytail flowing to the right. 
TOP RIGHT: sprint to RIGHT edge of canvas. Push off from one toe, opposite knee drives in front, compact angled up sword carried in front to screen right, sword below eyes, scarf and ponytail trailing to left. 
BOTTOM ROW: TWO contrasting running poses of the right red heavy warrior. BLOODRAGE WARRIOR: his short crimson horns in golden brow band with red ruby center, red-tipped black ponytail tied in red, stern focused amber eyes, massive rounded red gold-trim pauldrons, red cowl with two scarf tails, thick graphite black chest armor, gauntlets and greaves, gold diamond kneecaps, heavy boots, hip lames and short split ruby red tabard. Only ONE straight massive broad blade made of faceted scarlet translucent red with dark central fuller, gold block guard with red inset and dark wrapped handle.
BOTTOM LEFT: charging to the LEFT, in a low wide weighty stride, red heavy blade carried low in front to the left with tip clear of ground. Hair and red cloth flowing back right.
BOTTOM RIGHT: charging toward RIGHT, short powerful stomping sprint, leading foot planting, other foot raised, thick heavy blade angled forward to right, red scarf and ponytail trailing left.
No shadows on floor, motion lines, VFX, dust, text or props. Isolated full body poses with lots of space between, plenty of padding.
```

#### 6　剑士蓄力，取左帧

输入顺序为双人定妆、`jv01_e/charge_r7/phone.png`。

```text
Use case: identity-preserve, premium 3D game action pose renders for a character concept sheet. Input 1 = my project's own new original costume designs. Keep their exact likenesses, proportions (3 heads tall), face, NO style changes. Input 2 = reference for tilt of the game camera and dynamic stride ONLY. Do not draw the jade robed figure from input 2, no orbiting swords, no other objects from input 2.
Match the same wonderful production quality as image 1 — beautifully finished 3D digitally sculpted collectible vinyl heroes with plush matte skin, big catchlights, elegant defined chunky midnight purple ink black hair locks with directional grooves, thick rounded bevels, believable high quality textile weave and gold speculars. Warm soft key light from upper left, rich rim light. TRANSPARENT alpha background. Clear air around EACH entire figure including tips of scarves and weapons, each pose contained in its own sector. No cropping, no frames, no text, no lines, no platforms. No flat anime, no outline, no gritty fantasy.  A wide horizontal 2:1 image with TWO distinct poses of THE SAME HERO. They are two separate keyframes, no interaction. Each pose must be centered in its own half with lots of clear space between, each figure occupying as much height as possible, whole figure from head to toe in frame with padding and every weapon fully visible. Both poses face the RIGHT EDGE; dynamic readable 3/4 view from the front and side, camera elevated 20 degrees looking down on them like input 2, no foreshortening. No speed lines. Believable foot placement and balance, carefully model each hand gripping hilt and thumb visible, gaze to the right. Hair plume and fabric trail behind to screen left. No enemies. No cast shadows.  ONLY the starting blue scarf hero from the LEFT of image 1, no red warrior. SWORDSMAN: his ivory-tied high swooping ink blue-black ponytail, short ivory asymmetric tunic, long bright sky blue double tail scarf with white tip stripes, amber triangular belt clasp and blue side knot, brown bracers, navy baggy pants, cream cuffs and short brown leather boots. Alert bright round brown eyes. Only ONE straight SHORT faceted ice blue sword with gold rectangular plain guard, brown handle and gold pommel.
On LEFT of canvas — sword WINDUP. In anticipation of an explosive sword sweep, he sinks onto the BACK leg in a fencing stance, feet apart and firmly planted, torso and hips coiled, looking focused with mouth closed. Left hand gripping hilt pulled in close to his ribs with sword tip diagonally UP in the air at screen right, away from his face at about 47 degrees. Other arm bent out for balance, blue scarf gently trailing to screen left. No special effects.
On RIGHT of canvas — the subsequent very dynamic sword STRIKE at impact. Step far to screen RIGHT into a DEEP LOW LUNGE, front knee bent over planted boot, trailing leg extended long behind with heel UP and ball of foot pressing into floor. His sword arm fully extended forward to the RIGHT at chest height, delivering one horizontal cutting blow with short blue sword, leading edge at a SMALL crisp turquoise white four-point impact glint at its tip. Other hand stretched open behind to screen LEFT counter-balancing the strike. Resolute game face, a small battle cry. Short and very thin pale cyan edge trail UNDER the blade, nothing across face, legs or torso. Show his grounded feet. Both figures have coherent proportions and same costume.
```

#### 7　剑士命中改姿

输入顺序为双人定妆、`hero_states.png`。

```text
Use case: identity-preserve, 3D game dynamic concept pose. Image 1: our own original pair. Draw ONLY the hero on the LEFT in blue and ivory. Image 2: upper left pose is his sword hand and chest orientation reference — the sword ALWAYS goes in the screen RIGHT hand like the upper left figure's. Preserve the face and costume of image 1 exactly. SWORDSMAN: his ivory-tied high swooping ink blue-black ponytail, short ivory asymmetric tunic, long bright sky blue double tail scarf with white tip stripes, amber triangular belt clasp and blue side knot, brown bracers, navy baggy pants, cream cuffs and short brown leather boots. Alert bright round brown eyes. Only ONE straight SHORT faceted ice blue sword with gold rectangular plain guard, brown handle and gold pommel.
ONE full-body dynamic action pose: from a mostly FRONT VIEW, CHEST OPEN TOWARDS THE CAMERA, sword strike toward SCREEN RIGHT with his anatomical LEFT arm extended out exactly like the upper left hero in input 2, but thrust fully forward in a fierce, expressive fencing attack finish. He must look to screen right with determined brown eyes and a spirited battle cry. His blue sword arm on viewer's RIGHT stretches straight out FAR TO RIGHT at shoulder height with the ice blue sword almost horizontal projecting forward to screen right, so his whole white crossover jacket and THROAT scarf are fully visible to us. Keep sword arm BEHIND the chest in perspective. Other empty arm is on viewer's left, extends fully out to viewer's LEFT with open hand spread like a balancing wing DOWN away from his scarf. NO arm crossing torso. Dynamic forward lean and DEEP long grounded split lunge with viewer's right knee bent over planted boot, viewer's left leg pushed straight out far behind with toe pressing ground. Body mass low at full extension, ponytail and striped blue scarf trailing to screen left. At the blade tip to far right: ONE small crisp mint four-point hit spark and a very short curved cyan blade trail, otherwise clean. No magic FX across body. No other characters, no platforms, no scenery, no text, no floor shadows. Transparent background.
Wide 3:2 full length action render with ALL anatomy, hair and ends of the sword in frame. Elevated game camera angle, look down 20 degrees. Match input 1 premium collectible 3D vinyl skin, hair sculpt and tactile fine fabric weave with warm lighting top left, rich glossy studio highlights, distinct satin, gold and leather finishes. Preserve his proportions, no change of identity.
```

#### 8　剑士空手修正

输入顺序为剑士命中改姿。

```text
Use case: precise-object-edit. This original project hero render has one tiny anatomical glitch in his open hand at the LEFT of the image. Keep the light blue short sword pointing right. Preserve ALL of the image including his wide grounded pose and the full sword tip. Correct only the spread open empty hand at image left: there should be FOUR clearly visible separate fingers and one thumb (a total of five on this hand), natural and individually sculpted, anatomically plausible, softly rounded like premium 3D vinyl. Current open hand shows just three fingers and a thumb; add the missing finger. Keep the size of his hand natural. Maintain the exact pose, hair, costume, camera angle, lighting, colors, and weapon. Wide 3:2 landscape. Fully visible including boots. No new things, transparent background.
```

#### 9　剑士命中透明底

输入顺序为剑士空手修正。

```text
Use case: background-extraction. Cut out the one full-body 3D sword hero in the input onto an absolutely clean, truly TRANSPARENT background. Remove ALL dark gradients, haze, every background color, and glow. Fully transparent empty pixels. Keep pixel-perfect original bright character, the blade's tiny star-shaped impact sparkle, his five fingertips, and the white-tipped blue scarf exactly as is, identical silhouette, same outfit. Keep every detail of facial expression, hair, costume and athletic low lunge, skin and boots. No shadows, no new elements, no matte, no tint, no floor, no dark vignettes, no text, no checkers. Complete hero inside the frame, no cropping. Wide 3:2.
```

#### 10　双手举剑和落剑草稿

输入顺序为双人定妆、`jv01_e/charge_r7/phone.png`。

```text
Use case: identity-preserve, premium 3D game action pose renders for a character concept sheet. Input 1 = my project's own new original costume designs. Keep their exact likenesses, proportions (3 heads tall), face, NO style changes. Input 2 = reference for tilt of the game camera and dynamic stride ONLY. Do not draw the jade robed figure from input 2, no orbiting swords, no other objects from input 2.
Match the same wonderful production quality as image 1 — beautifully finished 3D digitally sculpted collectible vinyl heroes with plush matte skin, big catchlights, elegant defined chunky midnight purple ink black hair locks with directional grooves, thick rounded bevels, believable high quality textile weave and gold speculars. Warm soft key light from upper left, rich rim light. TRANSPARENT alpha background. Clear air around EACH entire figure including tips of scarves and weapons, each pose contained in its own sector. No cropping, no frames, no text, no lines, no platforms. No flat anime, no outline, no gritty fantasy.  A wide horizontal 2:1 image with TWO distinct poses of THE SAME HERO. They are two separate keyframes, no interaction. Each pose must be centered in its own half with lots of clear space between, each figure occupying as much height as possible, whole figure from head to toe in frame with padding and every weapon fully visible. Both poses face the RIGHT EDGE; dynamic readable 3/4 view from the front and side, camera elevated 20 degrees looking down on them like input 2, no foreshortening. No speed lines. Believable foot placement and balance, carefully model each hand gripping hilt and thumb visible, gaze to the right. Hair plume and fabric trail behind to screen left. No enemies. No cast shadows.  ONLY the bloodrage red armored advanced hero from the RIGHT of image 1, do NOT draw any blue hero. BLOODRAGE WARRIOR: his short crimson horns in golden brow band with red ruby center, red-tipped black ponytail tied in red, stern focused amber eyes, massive rounded red gold-trim pauldrons, red cowl with two scarf tails, thick graphite black chest armor, gauntlets and greaves, gold diamond kneecaps, heavy boots, hip lames and short split ruby red tabard. Only ONE straight massive broad blade made of faceted scarlet translucent red with dark central fuller, gold block guard with red inset and dark wrapped handle.
This is a heavy DOWNWARD two-handed greatsword slam in two key frames. Both gloved hands gripping the SAME single straight dark hilt together next to the guard in both views. Keep the giant red straight sword BROAD and same length in both views. 
On LEFT of canvas — anticipation, feet planted far apart, hips low over rear leg, weight back, knees flexed, lifting his heavy broadsword high over his head with elbows flexed, sword angled BACK toward upper left in preparation for a devastating downstroke to the right. His face clear under the guard, hard knitted brows, lips pressed, eyes focused down toward the right. No effects.
On RIGHT of canvas — immediate IMPACT. Now a LOW crushed forward stance, bends deeply at knees AND hips in a mighty diagonal downslam into the ground to his RIGHT, his red armored leg forward and front boot flat on ground directly under bent knee, rear leg pushing against ground. Stern battle cry, head pushed forward, face visible. Both hands CLOSE TOGETHER on hilt in front of right knee driving the massive thick red broad sword DOWN TO THE RIGHT until tip meets earth. A small controlled radial burst of amber red hot sparks, a couple tiny chunks of brown rock at the point of impact grounded to the same plane as his boots. No flames elsewhere. Show kinetic mass and weight especially at compressed stance, scarf and ponytail whip up to left from inertia. Keep feet UNOBSCURED, full figure with clearance around, no trails on armor. Preserve the horned headband, shoulder plates.
```

#### 11　举剑角度和握柄次序修正

输入顺序为双手举剑和落剑草稿。

```text
Use case: precise-object-edit. Input 1 is a pair of original poses of my red horned warrior for his heavy overhead downward sword strike to the RIGHT. Preserve the whole identity, costume, expression, pose style, high-end toy 3D material quality, composition and framing of the render. Maintain the exact same camera and ground. Change ONLY the wind-up pose at the left. 
Fix the sword angle and the two-hand grip on the LEFT POSE: Both hands aligned on one straight handle. Lift the sword more upright in front of and slightly above his forehead. Angle it steeply UPWARDS to the top of the image to leave clearly visible open air between the RED blade and his PONYTAIL. The golden pommel should be just in front of his brow off to the RIGHT of his face. Maintain a clearly visible determined face. The NEARER right arm (nearest the viewer, coming from the closest shoulder at the LEFT of frame) must grip the end of the handle closest to the pommel, LOWER on the sword than the other hand. The FAR hand (at viewer's right, anatomical left) is higher up on the handle next to the GOLD GUARD, slightly above the level of the top of his head. Keep both thick boots planted apart, knees deeply flexed, body leaning back loading weight for the strike. Preserve ONE majestic heavy gem-red broad straight blade with black fuller, blocky short gold guard and one red inset.
Do not crop! Keep the entire figure including all of the extended sword and boots on canvas. Extend canvas upward as necessary and keep transparent background. Do not alter the right finished groundstrike pose. No typography, no props or ground.
```

</details>
