# 三套装备图标

仓库、背包和穿戴栏共用 27 款图标。晨风沿用原有白银、海蓝和金色几何镶嵌。星砂以紫色星冠、星月和粉色宝石为主。青岚采用叶片、弧刃和橙色水滴。品质仍由格框和文字表达，强化、锁定独立显示。

| 造型 | 晨风 | 星砂 | 青岚 |
|---|---|---|---|
| 剑 | <img width="64" src="../client/assets/icons/sword.svg" alt="晨风剑"> | <img width="64" src="../client/assets/icons/star_sword.svg" alt="星砂剑"> | <img width="64" src="../client/assets/icons/jade_sword.svg" alt="青岚剑"> |
| 星杖 | <img width="64" src="../client/assets/icons/staff.svg" alt="晨风星杖"> | <img width="64" src="../client/assets/icons/star_staff.svg" alt="星砂星杖"> | <img width="64" src="../client/assets/icons/jade_staff.svg" alt="青岚星杖"> |
| 冠 | <img width="64" src="../client/assets/icons/helmet.svg" alt="晨风冠"> | <img width="64" src="../client/assets/icons/star_helmet.svg" alt="星砂冠"> | <img width="64" src="../client/assets/icons/jade_helmet.svg" alt="青岚冠"> |
| 袍 | <img width="64" src="../client/assets/icons/armor.svg" alt="晨风袍"> | <img width="64" src="../client/assets/icons/star_armor.svg" alt="星砂袍"> | <img width="64" src="../client/assets/icons/jade_armor.svg" alt="青岚袍"> |
| 裤 | <img width="64" src="../client/assets/icons/pants.svg" alt="晨风裤"> | <img width="64" src="../client/assets/icons/star_pants.svg" alt="星砂裤"> | <img width="64" src="../client/assets/icons/jade_pants.svg" alt="青岚裤"> |
| 靴 | <img width="64" src="../client/assets/icons/boots.svg" alt="晨风靴"> | <img width="64" src="../client/assets/icons/star_boots.svg" alt="星砂靴"> | <img width="64" src="../client/assets/icons/jade_boots.svg" alt="青岚靴"> |
| 项链 | <img width="64" src="../client/assets/icons/necklace.svg" alt="晨风项链"> | <img width="64" src="../client/assets/icons/star_necklace.svg" alt="星砂项链"> | <img width="64" src="../client/assets/icons/jade_necklace.svg" alt="青岚项链"> |
| 戒指 | <img width="64" src="../client/assets/icons/ring.svg" alt="晨风戒指"> | <img width="64" src="../client/assets/icons/star_ring.svg" alt="星砂戒指"> | <img width="64" src="../client/assets/icons/jade_ring.svg" alt="青岚戒指"> |
| 手镯 | <img width="64" src="../client/assets/icons/bracelet.svg" alt="晨风手镯"> | <img width="64" src="../client/assets/icons/star_bracelet.svg" alt="星砂手镯"> | <img width="64" src="../client/assets/icons/jade_bracelet.svg" alt="青岚手镯"> |

## 接入与兼容

`client/gearPanel.ts` 的 `gearIcon(p, job)` 取套装前缀和职业对应的部位名，返回不带扩展名的图标名。晨风和未指定外观的套装继续使用原文件。两系法师转职显示星杖，剑士转职显示剑。仓库交接后以查看者职业显示。仅展示层读取装备，角色档案、服务器协议、强化结果和属性不变。

## 资源与验收

本次新增 18 个项目原创透明 SVG，96 × 96，合计 42,440 字节。图形为独立路径与渐变，无远程引用。已通过 XML 解析、严格类型检查、Edge 解码及目视检查。用两职业、三套装、八部位分别打开背包和仓库，共核对 48 组图标路径。尚未验证微信及抖音原生加载。此项只覆盖装备界面，角色模型换装与战场掉落表现单独验收。
