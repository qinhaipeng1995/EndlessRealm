# 御剑使独立重制记录　范围限 tools/jade、build/jade_studio 与角色设定，不切换公共包。

[三视设定](art/jade_turnaround.png) 由 imagegen 参考 [原稿](art/wardrobe_jade_concept.png) 补画，侧背面属于推定。[预览](../build/jade_studio/index.html) 使用 Blender 程序建模导出的真实分件 GLB。打开后拖动转身，展示角度可调原稿透明度。原稿仅供对照，缺图仍可看模型。需要 WebGL2。无网络、资产和存档读写。

在项目根目录依次运行以下命令。重建会覆盖独立生成文件，手工雕刻请另存。

    D:/Blender/blender-4.5.9-windows-x64/blender.exe -b --factory-startup --python-exit-code 1 -P tools/jade/sculpt.py
    node tools/jade/build.mjs
    node tools/jade/check.mjs

Edge 验证加载与叠图透明度，输出展示、侧、背、正、白模、隐藏剑截图。展示 56292 三角面。按展示截图高 547，纵坐标乘 288/547 再加 44，估读发顶 70、剑尖 115、下巴 175、腰扣 218、靴底 317。原稿对应 71、113、178、214、312。围巾左缘约 74，目标 89。马尾侧面、眉眼、衣褶、材质高光和站姿待重做。未验证轮廓重合率、真机、联机、装备切换及战斗。当前仅节点动画，尚无蒙皮和高模烘焙。
第二阶段仅在 tools/jade 与 build/jade_volume 验证按原稿截面重建和分件 UV 烘焙，保留初样。
