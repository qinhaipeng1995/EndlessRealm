# 无尽荒境 · 熔岩山脉第四首领

[首领图鉴](index.html)　/　[四位首领同框对照](../../../../build/world_routes/boss4/scale.jpg)　/　[村庄原画](../villages/index.html#3/0/0/0)

[第四村技能表](../../../game-rules-spec.md#1434-v22-怪物技能数据表目标值待实现)沿用「琥珀近卫」一名。现有普通近卫已经使用这个名字，首领暂名「琥珀统领」。保留小近卫的紫色果冻身体和琥珀盾，短剑换熔岩锤，统领改戴镶钻拱冠，增加金边披风。四个技能按原表的前摇和范围示意，冲锋的火焰来自盾芯。半血狂暴延续[前三位的处理](../../jv06/review.md)，只在下次锁定时强化。

| 方位 | 武器 | 地形 | 穿透弹 |
| --- | --- | --- | --- |
| 西南 | 斜裂方锤 | 裂峰飞火 | 单尖 |
| 东北 | 双柱锤 | 玄武岩柱墙 | 双尖 |
| 西北 | 回纹圆锤 | 绕岩熔流 | 卷尾 |

九格自上而下对应三路，自左至右对应开局神化、中局魔化、终局圣化。锤头与弹尾随方位改变，皇冠主石和披风分为青玉红披风、红宝石暗红披风、白钻白金披风。爆裂火焰沿用[熔岩地域原稿](../impact/basalt.png)。[预警示意](index.html#moves)取西南神化为例，沿用 [13 区五屏底图](../../world_atlas/wide13.png)，未接入碰撞、技能或正式客户端。

本批用内置 imagegen 更新四张统领原画和三张小怪受击图集。穿透弹沿用首版。动作图按左上、右上、左下、右下依次为蓄力、命中、盾冲和狂暴。分格坐标与预览自测保存在 build/world_routes/boss4。

## 镶钻皇冠与披风

后续生图使用当前的[统领定妆](hero.png)、[熔炉村口](forge.png)、[三路九种形态](forms.png)和[战斗动作](poses.png)。旧原画和中间试稿已删除。下方保留当时的生成提示词，文中的图片顺序仅记录当时的输入。

皇冠轮廓参考英国国家肖像馆的[伊丽莎白一世加冕肖像 NPG 5175](https://www.npg.org.uk/collections/search/portrait/mw02070/Queen-Elizabeth-I)及[肖像细节](https://commons.wikimedia.org/wiki/File:Elizabeth_I_in_coronation_robes.jpg)。金拱镂空，红绒衬底遮住整个头顶。冠圈中央保留阶段色，白钻和珍珠沿拱架排布。游戏造型保留琥珀盾与熔岩锤。

## 三只小怪的受击样片

[逐帧预览](react/index.html)　/　[视频](react/reactions.mp4)　/　[四分之一速动图](react/reactions.gif)

点场地触发一次受击，进度条的零点为接触时刻。点击动作分解里的任一格定格，按播放继续。使用 02 区五屏底图中段，不改实际战斗。每只六格，依次从左往右、从上到下读。击退轨迹只在预览内表现。空格可暂停或播放，图片未加载时先检查是否保留了相对目录。

| 小怪 | 动作重点 | 恢复时间 | 战斗绘制框 |
| --- | --- | --- | --- |
| 蜜橙果冻 | 后仰压扁，向上回弹 | 335 毫秒 | 62 |
| 青柠跳跳 | 后坐露爪，长耳滞后甩回 | 382 毫秒 | 45 |
| 石壳团子 | 后倾、缩壳，探头观察 | 478 毫秒 | 57 |

尺寸取自 [JV04](../../jv04/review.md)。时间、脚底和重心插值见 [motion.js](react/motion.js)。本次仅试做小怪受击，首领动作图中的砸地是主动攻击。下列图集路径相对于本页，原稿参考路径相对于 docs/art。

## [熔炉村口](forge.png)

村口构图沿用本页的[熔炉村口](forge.png)，角色造型以[统领定妆](hero.png)为准。

```text
A precise localized crown edit for the large hero in the right foreground ONLY in the first picture, preserving the landscape 16:9 full bleed illustration of the pair in their volcanic village. Image ONE is the editing target and its current winged headband is outdated. Completely REPLACE the headwear of the big purple commander with the unmistakable new ENGLISH TUDOR ROYAL CORONATION CROWN from image TWO. Follow image TWO literally: a wide round level gold circlet studded with cabochon rubies, white diamonds and a central emerald, low red velvet cushion covering the top of the head, four slender airy OPENWORK GOLD ARCHES encrusted with sparkling diamonds and pearls, space between arches, a four-square white diamond cluster at center and small red jewel with gold cross pattée on top. Full crown with a royal silhouette. Absolutely NO WINGS at temples, NO spiky tiara, NO knight helmet, NO bald purple forehead above the crown band. Preserve the stern little purple jelly face, cape, amber shield at right as seen, hammer on viewer left and feet from the reference. Beautiful original warm expressive chibi collectible art with bright volumetric lighting and dimensional glossy highlights. Keep the entire crown and all cape and weapon tips within frame, no clipping. No type, icons, text, frames, watermarks. Keep the little guard on the left unchanged, including his silver helmet and pink plume. Only the BIG purple commander receives a royal crown EXACTLY as in reference two. Leave the red gold-edged cape visible in full. Preserve the original sunlit forge environment, soft atmospheric light, mountains and stone platform and existing sense of weight. Ensure sufficient room over the big commander's head for the ENTIRE royal finial with clear blue space above it. If needed zoom out slightly. Show the scenery through the open arches of the crown, naturally integrate its sparkle, light and shadow. NO other characters.
```

## [三路九种形态](forms.png)

方位和阶段以[现行九格图](forms.png)为准。

```text
Create a precision SQUARE 3x3 transparent sprite sheet with exactly nine sprites by updating the crown design of EVERY ONE OF THE NINE variants shown in image 1. Image ONE is the editing target and its current winged headband is outdated. Completely REPLACE the headwear of the big purple commander with the unmistakable new ENGLISH TUDOR ROYAL CORONATION CROWN from image TWO. Follow image TWO literally: a wide round level gold circlet studded with cabochon rubies, white diamonds and a central emerald, low red velvet cushion covering the top of the head, four slender airy OPENWORK GOLD ARCHES encrusted with sparkling diamonds and pearls, space between arches, a four-square white diamond cluster at center and small red jewel with gold cross pattée on top. Full crown with a royal silhouette. Absolutely NO WINGS at temples, NO spiky tiara, NO knight helmet, NO bald purple forehead above the crown band. Preserve the stern little purple jelly face, cape, amber shield at right as seen, hammer on viewer left and feet from the reference. Beautiful original warm expressive chibi collectible art with bright volumetric lighting and dimensional glossy highlights. Keep the entire crown and all cape and weapon tips within frame, no clipping. No type, icons, text, frames, watermarks. Uniform 3 by 3 invisible grid, each sprite centered and occupying no more than 85% of its cell, leaving a safe transparent gap above crown and below feet. No cast shadow. True transparent alpha background, and visible TRANSPARENCY through the royal crown arches. High quality, consistent size and pose. IDENTICAL crown shape and diamond details from image 2 in ALL NINE variants. 
PRESERVE CHARACTER VARIATIONS. TOP ROW: a square stone hammer with a single glowing diagonal fissure. MIDDLE ROW: uneven twin vertical basalt blocks fused into a stepped double hammer. BOTTOM ROW: cylindrical round hammer with glowing SPIRAL facing us. Big distinct amber kite shield in each. 
Column colors MUST remain: left column exactly like image 2, gold royal crown with green jewel, red velvet, bright RED CAPE and lava hammer. All three center column keep dark garnet metalwork, ruby jewel, pale diamonds, dark ruby velvet with BLACK CHERRY CAPE and black hammer with scarlet marks. Right column pearl white velvet and GOLDEN royal crown studded with icy white brilliant diamonds, PEARL WHITE cape trimmed in gold, ivory hammer with gold marks. Keep purple jelly body each time. Consistent view. Each character is entirely within its own cell, ample transparent gutters between them.
```

## [统领定妆](hero.png)

以[现行定妆](hero.png)为准，皇冠参考上方加冕肖像。

```text
Redesign JUST the crown on the purple commander from image ONE to match the magnificent and delicate ENGLISH TUDOR CORONATION CROWN of image TWO. Second reference for CROWN SHAPE and construction ONLY. Absolutely no human faces or hair. NO WINGS LEFT, remove every single old pointed blade beside the head. Entirely replace headgear. This is a ROYAL CORONATION CROWN, not a helmet, tiara, headband, winged hat or red turban. Get the unmistakable SILHOUETTE of reference 2. 
Clearly defined OPENWORK ARCHES. Build a wide, level, circular gold coronation circlet with smooth rounded lower rim encircling the top of its head just above the eyebrows, on a slight curve. Central large square-cut JADE GREEN emerald on the band, prominent paired red ruby cabochons, ice WHITE DIAMONDS set into gold, and pearls flanking the center. Above that band is a LOW crimson velvet cushion, enough to COVER the bald top completely. Then airy intersecting open filigree GOLD ARCHES studded with small luminous white diamonds / pearls curving up from the outer edges of the band and meeting at the middle, with LARGE SEE THROUGH SPACES showing TRANSPARENCY BETWEEN the low red velvet and the arches, as seen IN REF 2. Elegant raised central four-lozenge diamond cluster glitters in white over the crimson cap. Top it with a small ruby teardrop beneath a short gold cross pattée set with a sparkling white brilliant-cut diamond, like the painting's finial. The entire crown is broad and REGAL, recognizable from the English Elizabeth I coronation portrait, with gentle domed outline. Truly jeweled like English crown jewels but edited down to distinct bold faceted forms so it reads well at small sizes. No spikes at the temples, no wings or exposed purple skin above band. 
Preserve from image ONE everything EXCEPT the crown. Same expression, grumpy glossy purple jelly, short round feet, molten rock hammer with single diagonal amber cleft, bright amber shield and billowing red cape with gold hem. Same pose. The crown sits ON his head, centered and firmly touching it. Match 2.5D polished collectible art style of image 1, dimensional glossy highlights, rich juice colors, lovingly crafted gold and diamond cuts. Entire single sprite fully inside the canvas. Ensure adequate margins around all objects including crown finial. Square TRUE TRANSPARENT background. No vignette, words, scenery, ground, UI or disconnected elements.
```

## [西南神化攻击与狂暴](poses.png)

姿态以[现行动作图](poses.png)为准，皇冠和披风沿用[统领定妆](hero.png)。

```text
Edit image one. Apply this crown update to ALL FOUR poses in the 2 by 2 action sprite sheet of the original amber commander. Image ONE is the editing target and its current winged headband is outdated. Completely REPLACE the headwear of the big purple commander with the unmistakable new ENGLISH TUDOR ROYAL CORONATION CROWN from image TWO. Follow image TWO literally: a wide round level gold circlet studded with cabochon rubies, white diamonds and a central emerald, low red velvet cushion covering the top of the head, four slender airy OPENWORK GOLD ARCHES encrusted with sparkling diamonds and pearls, space between arches, a four-square white diamond cluster at center and small red jewel with gold cross pattée on top. Full crown with a royal silhouette. Absolutely NO WINGS at temples, NO spiky tiara, NO knight helmet, NO bald purple forehead above the crown band. Preserve the stern little purple jelly face, cape, amber shield at right as seen, hammer on viewer left and feet from the reference. Beautiful original warm expressive chibi collectible art with bright volumetric lighting and dimensional glossy highlights. Keep the entire crown and all cape and weapon tips within frame, no clipping. No type, icons, text, frames, watermarks. FOUR complete separate characters, 2x2 invisible aligned grid on true transparent SQUARE alpha background. Leave clear gaps between ALL four cells. A full 8% clear safe margin inside each cell. Keep each of the four distinctly different dynamic poses, facial expressions and exact equipment of ref 1, use crown and costume from ref 2 consistently in all four, including the white diamonds, green central square jewel, open arched crown with golden cross and crimson velvet inside. Beautiful wide sweeping red cloak with gold hem. TOP LEFT: frown, scrunch up and lift the hammer high overhead to left to attack, mouth closed. TOP RIGHT: eyes completely shut, pressed way down yelling and squashed, hammer DOWN touches ground handle vertical, head and crown dipped, cape flying. BOTTOM LEFT: full sprint to the right with shield thrust forwards, leaning forward behind it, hammer trails behind to left, cape streaming horizontally left, crown angled slightly forward but securely on his head. BOTTOM RIGHT: Both eyes are glowing fierce molten gold with open shouting mouth and cape surging up on both sides, braced stance, same regal crown. No detached trash or separate effects, no ground line, no drop shadow, whole hammer and full crown and feet inside each quadrant with good spacing.
```

## [青柠跳跳](react/bunny.png)

参考图为 jv04/source/common.png、jv04/source/hurt.png。

```text
A precise 6-pose sequential animation production cel sprite sheet of just ONE existing original character from reference 1: the mint green JELLY RABBIT at TOP CENTER of ref 1, also at TOP LEFT of ref 2.. Adorable translucent seafoam mint-green bunny shaped like a little green jelly dumpling, no neck, no separate head. Exactly 2 large soft long green ears with pink inside, 2 little front paws, 2 bigger hind feet with pink pads and a small round ball tail. Glossy material, no fur. Left-facing 3/4 view, slight overhead. Its little body gets knocked back and lands on its bottom. ERGONOMIC MOTION: supple ears follow the body with a one-frame delay. This is the SAME model in every frame. Match its colors, anatomy, scale, details, proportions, number of limbs, adorably tactile glossy translucent candy-like finish and soft directional upper left lighting EXACTLY. Reference 2 gives a pained expression example. A clean professional mobile RPG sprite sheet, landscape rectangle 3:2. Make exactly TWO ROWS of THREE COLUMNS each, 6 complete ISOLATED full characters. Each in the center of its own equal imaginary square, consistent scale with an empty transparent margin of at least 9% on all four sides of EACH square. Upright unrotated camera. Fully transparent clear background. No captions, numbers, text, borders, floor, cast ground shadows, impact graphics, noise, sparks, stars, projectiles, weapons or floating effects. All SIX same creature. Absolutely NO other creature. Entire silhouette including ears, horns and feet must fit. 
Show a clear sequence of six different physically convincing poses for one quick hit reaction from a blow arriving FROM THE LEFT. Articulate the individual body parts, strong silhouette and organic weight transfer. Do not mirror or turn the animal around, maintain same camera and body volume. The creature faces slightly LEFT in all six cels. Consecutive poses, reading order LEFT to RIGHT upper row first then lower row:
1 TOP LEFT: at rest low to the ground on all fours, bright open eyes, smile. Two long ears swept diagonally up to the RIGHT. 
2 TOP MIDDLE: sudden cringe, eyes squeezed shut, shoulders hunched, front feet lifting, both big ears tilt far FORWARD over its head still pointing slightly LEFT as the body starts back to the RIGHT. 
3 TOP RIGHT: midway through falling backwards to the RIGHT in air, paws tucked close, both back feet coming forwards, cute strained eyes squeezed >< and little yelp. Both ears bend forward together pointing to UPPER LEFT. 
4 BOTTOM LEFT: most dramatic pose just like first sprite in ref 2. Sitting tumbled on its rump, two back feet kicking UP towards viewer on lower left, pink pawpads visible, arms at cheeks, eyes squeezed ><, yelp. Both ears fly backwards streaming out to the RIGHT.
5 BOTTOM CENTER: spring forward onto the two forepaws again, butt raised, two long ears FLOP DOWN low behind it to the right, blinks with one eye open. 
6 BOTTOM RIGHT: recovery, same size neutral and happy on all fours as frame 1, ears lifting halfway back up at a slightly lower angle, round eyes again.
Check TWO rows of THREE figures each evenly spaced; evenly sized cells and clear continuous transparent gutters between every frame. No panel dividers, no contact between characters, no background gradient.
```

## [蜜橙果冻](react/jelly.png)

参考图为 jv04/source/common.png、jv04/source/jelly.png。

```text
A precise 6-pose sequential animation production cel sprite sheet of just ONE existing original character from reference 1: the TOP LEFT small orange and gold honey jelly with two purple horns and a tiny yellow heart enclosed in its belly.. Two rounded soft purple jelly horns, two tiny orange ball arms, pink cheeks, orange upper body fading to transparent yellow-orange flattened soft base, little heart. NO legs or feet. Face toward camera angled just a few degrees LEFT. Preserve bright colors and highlights. Hit on its left side pushes the top to the RIGHT, then jiggles back. This is the SAME model in every frame. Match its colors, anatomy, scale, details, proportions, number of limbs, adorably tactile glossy translucent candy-like finish and soft directional upper left lighting EXACTLY. Reference 2 gives a pained expression example. A clean professional mobile RPG sprite sheet, landscape rectangle 3:2. Make exactly TWO ROWS of THREE COLUMNS each, 6 complete ISOLATED full characters. Each in the center of its own equal imaginary square, consistent scale with an empty transparent margin of at least 9% on all four sides of EACH square. Upright unrotated camera. Fully transparent clear background. No captions, numbers, text, borders, floor, cast ground shadows, impact graphics, noise, sparks, stars, projectiles, weapons or floating effects. All SIX same creature. Absolutely NO other creature. Entire silhouette including ears, horns and feet must fit. 
Show a clear sequence of six different physically convincing poses for one quick hit reaction from a blow arriving FROM THE LEFT. Articulate the individual body parts, strong silhouette and organic weight transfer. Do not mirror or turn the animal around, maintain same camera and body volume. The creature faces slightly LEFT in all six cels. Consecutive poses, reading order LEFT to RIGHT upper row first then lower row:
1 TOP LEFT: rest, perfect round gumdrop body, happy open eyes and smile, arms low.
2 TOP CENTER: hit just lands, left cheek dents in a bit, eyes squeeze >< and the horns are still upright, left arm tucked, body starts to lean right.
3 TOP RIGHT: clearly recoiling, closed eyes > <, open tiny yelp mouth. Base still catches on ground at left while crown, face and both horns lean WAY over to the RIGHT. A supple wonky diagonal shape.
4 BOTTOM LEFT: maximal squash on landing, much LOWER AND WIDER than normal like a flattened jelly pancake, arms at edges, horns splayed far apart, eyes squeezed shut. No liquid splatter.
5 BOTTOM CENTER: elastic rebound to an obviously TALLER and NARROWER vertical pear shape, arms up, horns bend inwards, surprised open eyes, little round O mouth.
6 BOTTOM RIGHT: return to near-rest plump low broad shape, arms low, little relieved smile, wide shiny open eyes, purple horns settling.
Check TWO rows of THREE figures each evenly spaced; evenly sized cells and clear continuous transparent gutters between every frame. No panel dividers, no contact between characters, no background gradient.
```

## [石壳团子](react/turtle.png)

参考图为 jv04/source/common.png、jv04/source/hurt.png。

```text
A precise 6-pose sequential animation production cel sprite sheet of just ONE existing original character from reference 1: the tiny BLUE TURTLE at TOP RIGHT of ref 1 carrying a bulky violet-grey block stone shell with a little two-leaf green sprout on top. TOP CENTER of ref 2 shows the same turtle.. Same 3/4 camera looking slightly down, facing towards viewer LEFT, same blue jelly head and 4 stubby blue feet, tan belly, never a tail or ears. Heavy RIGID domed stone shell with a few dark grey-purple facets, small patch of green moss and one bright green small sprout with two leaves sprouting from its TOP. Shell maintains the same solid size and shape across ALL frames, it can rock as the character retreats inside it. Clearly stage a dramatic head-withdrawal into the shell on impact, then a careful peek back out. This is the SAME model in every frame. Match its colors, anatomy, scale, details, proportions, number of limbs, adorably tactile glossy translucent candy-like finish and soft directional upper left lighting EXACTLY. Reference 2 gives a pained expression example. A clean professional mobile RPG sprite sheet, landscape rectangle 3:2. Make exactly TWO ROWS of THREE COLUMNS each, 6 complete ISOLATED full characters. Each in the center of its own equal imaginary square, consistent scale with an empty transparent margin of at least 9% on all four sides of EACH square. Upright unrotated camera. Fully transparent clear background. No captions, numbers, text, borders, floor, cast ground shadows, impact graphics, noise, sparks, stars, projectiles, weapons or floating effects. All SIX same creature. Absolutely NO other creature. Entire silhouette including ears, horns and feet must fit. 
Show a clear sequence of six different physically convincing poses for one quick hit reaction from a blow arriving FROM THE LEFT. Articulate the individual body parts, strong silhouette and organic weight transfer. Do not mirror or turn the animal around, maintain same camera and body volume. The creature faces slightly LEFT in all six cels. Consecutive poses, reading order LEFT to RIGHT upper row first then lower row:
1 TOP LEFT: normal, fully extended round blue head looking out towards left and open eyes, feet planted, little confident smile, sprout upright.
2 TOP MIDDLE: on first contact it instantly winces and its head starts pulling back, eyes >< shut, mouth O, both front legs buckle inwards. Sprout tilts left.
3 TOP RIGHT: impact makes the shell rock onto its back edge, front of shell tilts upward to left showing a little belly. Blue feet folded, HALF of wincing blue head peeks from under the lip of the shell.
4 BOTTOM LEFT: lands clamped flat on the ground in full defense. ONLY the heavy stone shell resting flush on ground, sprout bending dramatically to the right, all feet and head withdrawn COMPLETELY INSIDE SHELL. A low dark shadow under shell opening. Absolutely no face visible in this one pose.
5 BOTTOM CENTER: a tiny blue half head with ONE EYE PEEKING cautiously from down low inside the shadowed shell opening, tiny front paws begin to come out, sprout rebounds LEFT.
6 BOTTOM RIGHT: blue head almost all the way out, both eyes open with slightly concerned expression. Four feet now down and same size as 1; rigid shell lifted, sprout settling upright again.
Check TWO rows of THREE figures each evenly spaced; evenly sized cells and clear continuous transparent gutters between every frame. No panel dividers, no contact between characters, no background gradient.
```

## [九种穿透弹](bolts.png)

参考图为 world_routes/impact/basalt.png、jv04/source/common.png。

```text
A single SQUARE, transparent-background professional game VFX sprite sheet, for the original amber shield knight at bottom RIGHT of reference 2. Exactly nine separate projectile sprites, equally spaced in a precise invisible THREE BY THREE GRID with three COLUMNS and three ROWS. No text, numbers, people, characters, shields, borders, floor, gridlines, shadows, background color or separators. Each sprite fits fully inside its cell, centered in its cell with plenty of clear alpha between cells. Each occupies only 79 percent of one cell's width. Polished jewel-like 2.5D hand painted chibi mobile RPG art matching image one, clean shapes that read at 28 px. 
Every single sprite is a HORIZONTALLY FLYING PIERCING AMBER BOLT, point facing to the RIGHT, elegant tapered tail trailing to the LEFT, never vertical. A very clear solid golden-orange translucent faceted crystal spearhead on the RIGHT side with a fine bright glint, like a shard of the knight's amber shield, and a beautifully simple compact colored flame trail streaming toward the LEFT. No speed lines or stray particles, no explosion. Wide and compact. Strong solid silhouette. Exactly follow the color AND shape system of image one translated into horizontal missiles:
Top ROW: ONE single slanted angular amber spear point, single angled flame streak. 
Middle ROW: ONE combined stepped arrowhead of two fused unequal parallel amber crystals pointing right like a double basalt pillar, short twin flame tails.
Bottom ROW: ONE gently swept talon-shaped amber point, tail curls into one elegant hook or spiral.
Left COLUMN, all three: mint jade GREEN luminous flame tail and green inner gem line, golden-orange crystal tip.
Middle COLUMN, all three: vivid RUBY RED crimson flame tail with dark plum edge, red core and golden-orange crystal tip.
Right COLUMN, all three: luminous pearl WHITE with golden flame borders, warm white core and amber-gold crystal tip. 
Keep pointed tip right, tails left, legs of each row aligned, blank transparent margins around EVERY sprite.
```
