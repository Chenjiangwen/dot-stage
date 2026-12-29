# 点阵舞台 · 项目说明与 SOP

## 背景与偏好
- 起点是“点阵海洋”页面（DSH 默认皮肤彩蛋），这套风格会作为后续开发的皮肤与设计基础。
- 要求：动作像经典鲸鱼跃身一样灵动（有水花、有体积、身体和尾巴会弯）；出场方式和动作要多样；每个角色 2–3 套编舞。
- 控制台要细，能自己调出各种效果。
- 当前主题是海洋，框架要能换主题。

## 结构
```
src/shell.html   页面外壳、配色变量、控件布局
src/kit.js       迷你 3D：pose / body / fin / hose，柔体弯曲
src/stage.js     水花水幕气泡、轨迹、jumper / swimmer
src/fills.js     印法（EFFECTS 数组）
src/player.js    帧生成与播放（暂停、进度、速度、残影）
src/ui.js        控制台、巡游、配置保存
packs/ocean.js   海洋主题：模型 + 编舞 + 文案
packs/starter.js 新主题模板
build.mjs        node build.mjs [主题名]  → 单文件 HTML
```
只改 `src/` 和 `packs/`，不要手改生成的 HTML。

## 新增一个主题
1. 复制 `packs/starter.js` 为 `packs/<名字>.js`。
2. 写模型函数：`body` 画躯干，`fin` 画片状部件，`hose` 画触手、藤蔓。`boat` 之类的新模型可以替换模板里的纸飞机。
3. 写编舞：`draw(ctx, t, S)`，每个角色 3 套，入场路线要有明显差别。
4. 填 `PACK`：id、title、subtitle、phrases、names、acts，替换模板里的 `plane` / `paperPlane`。
5. `node build.mjs <名字>`，得到 `<名字>.html`。

## 新增一种印法
在 `src/fills.js` 的 `EFFECTS` 里加 `{ id, name, draw(g, env) }`。用 `env.sample(gx, gy)` 取墨量，控制台会自动出现按钮。

## 让动作灵动的要点
- 轮廓要一眼认得出：先对照真实动物的比例（吻、背鳍、尾柄、尾叶）。
- 要会转体：给 yaw / roll 随时间的变化，别只做平移。
- 要会弯：`flex` 的 `k` 控制弓背，`amp` / `side` 控制甩尾；出水猛、顶点缓、入水收。
- 跃起用 `jumper`，它自带滞空节奏、水幕、水花和甩落水珠。
- 同一场里放大小、远近不同的个体，节奏错开。

## 发布前检查
- [ ] 每套编舞在 t=0 和 t=1 时画面为空（程序编舞）
- [ ] 巡游时一场演到 100% 才换
- [ ] 三套配色、手机宽度（390px）都看过
- [ ] 暂停、拖动进度、逐帧可用
- [ ] 浏览器控制台无报错
- [ ] 单帧生成低于约 15 ms

调试接口：`window.DotStage.acts`、`.inkAt(id, t, act)`、`.play(id, act, effect)`、`.seek(t)`。

## 公开版本的素材范围
原设计中的“经典跃身”使用了 DSH 品牌包的鲸鱼图集。本仓库不再附带图集、不再包含该动作，也不依赖 DSH 的安装路径；海洋包保留两套自绘的鲸鱼编舞。`assets/` 目录供后续自主创作的主题素材使用。
