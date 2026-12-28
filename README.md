# 我赢了我爸 · 掰手腕分镜实验室

[打开互动网页](https://leoai1988.github.io/grip/)　·　[三维推演](https://leoai1988.github.io/grip/#model)　·　[提示词](https://leoai1988.github.io/grip/#prompts)　·　[Skill](skills/arm-wrestling/SKILL.md)

[![第五组获胜分镜，红色背心的儿子与浅色 Polo 的父亲](docs/preview/05_NanoBanana3.webp)](https://leoai1988.github.io/grip/)

## 这场戏怎么做

本例为两个右手掰手腕，画面左边的成年儿子赢，右边的父亲输。先看入选的 [07 起始](docs/images/05_Seedream5.5.png) 和 [01 获胜](docs/images/05_NanoBanana3.jpg)。同样的两张参考和同样的获胜提示词，在两个模型中得到了两个不同阶段。做新镜头要分别准备开局和落桌的动作参考与提示词。

1. **先找支点**。看实拍中两人的头、肩、肘、腕，按角色追踪到各自的手。二维姿态识别能给出关节投影。两手重叠时，指尖归属与桌面接触仍需要其他视角。
2. **把双手摆成一组**。两个右肘落在同一桌面。虎口相扣，四指弯回对方的手背。保持握法绕两肘连线向下转，直到父亲的手背触桌。儿子的掌心朝下，父亲的指尖从下方回扣。
3. **让肩背跟上**。父亲低下参赛的右肩，胸口朝自己的右臂转，头颈顺着身体看向手。俯视检查臂长，反面检查手指，正面检查整体重心。
4. **分开动作和人物**。图一用 [起始](docs/media/ready.png) 或 [获胜](docs/media/win.png) 三维分镜，图二用 [三人肖像](docs/media/cast.png) 或自己的角色图。两张分开生成。局部修正可换成待修大图与 [手肘近景](docs/media/grip.png)。
5. **按画面验收**。先核对握法、两肘、负方手背和肩颈，再看人物与场景能否衔接。看不清的地方保留疑问。单张入选不保证两张可以直接接成视频。

[实测原词与七张原图](skills/arm-wrestling/references/storyboard.md) 和 [按目标整理的四套推荐模板](docs/assets/templates.json) 分开保存。三个模型每组各试一张，不能按入选数量判断模型稳定性。模板中的动作推演是设计建议，网站动画由 Blender 工程渲染。

## 安装 Skill

终端需可用的 Git、Node.js 与 npx。在新会话里使用。安装指令从同一仓库的 skill 分支单独下载技能，写入当前用户的全局技能目录。该分支和主分支的 skills 目录内容一致。

```sh
npx -y skills@1.4.4 add https://github.com/LeoAI1988/grip/tree/skill -a codex -g -y
```

```text
使用 $arm-wrestling，按《我赢了我爸》的示例做两张 16:9 写实分镜。左侧成年儿子赢，右侧父亲输，双方都用右手。先看三维参考，再分别生成起始和获胜画面。并排检查两张图的握法、肘尖、父亲肩背和头颈。
```

需要本地整理提示词和附件时，可从仓库根目录运行下列命令。Python 3.9+，无第三方依赖。输出目录必须是新目录或空目录。

```sh
python skills/arm-wrestling/scripts/prepare.py --shot pair --out ./storyboard
```

附带的姿势为双方用右手且画面左侧胜。要换胜方或手性，另选相应的动作参考。脚本只准备素材，不联网，不调用模型。

## 三维和测量数据

- [Blender 工程](docs/models/shot-05.blend) 有三个人和五台相机，使用 Blender 4.5 LTS。第 49 帧对应第五组的获胜参考。起始和中间动作按同一工程补做。
- [GLB](docs/models/pair.glb) 和 [同机位 MP4](docs/media/study.mp4)。GLB 使用红蓝两色分开标识双方，保留桌面和两位参赛者，方便检查遮挡。MP4 由三人场景按 24 帧/秒插值渲染。
- [motion.json](docs/models/motion.json) 中 points 为 49 帧的肘、腕、右肩、胸、左肩、头、颈、空闲肘和空闲腕。坐标单位毫米，Z 向上。GLB 中为米制 Y 向上。values 是 181 个位置的表面接触误差、双方肘部间隙与手部最低点距桌高度。数据只描述几何推演。
- [case.json](docs/assets/case.json) 中 tracking 为一段实拍第 52 至 78 帧的估计值。按左、右侧人物，各含鼻尖、左耳、左肩、右肩、右肘、右腕和双髋的横坐标、纵坐标与评分。原始测量画幅为 1536 × 810，坐标向右、向下为正。

## 维护

静态站点由 GitHub Pages 从 main 分支的 docs 目录发布。无需在线调用模型或第三方 CDN。本地预览可直接运行最后一条命令。修改 src 或输入 JSON 后重新构建。

```sh
npm ci
npm run build
npm run check
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

浏览器打开 http://127.0.0.1:8080/ 。网页优先加载精简后的 pair.bin，GLB 原件保留完整精度。直接双击 HTML 时部分浏览器会限制三维文件加载。见[素材与许可](THIRD_PARTY_NOTICES.md)。
