  /* 主题包模板：复制成 packs/forest.js 之类，改模型和编舞，然后 `node build.mjs forest`
   *
   * 约定
   *   画布是 192×108 的网格，只用灰度：越白 → 墨量越大。
   *   每套编舞 draw(ctx, t, S)，t 从 0 走到 1；t=0 和 t=1 时画面必须是空的。
   *   S 是 3D 面片收集器，画完模型要调用 S.flush(ctx)。
   *   可用工具：pose / body / fin / hose / eye / curve（src/kit.js），
   *             route / heading / swimmer / jumper / splash / bubbles（src/stage.js）
   */
  function paperPlane(S, P, ph) {
    const flap = 2 * Math.sin(ph);
    fin(S, P, [[24, 0, 0], [-18, -2 + flap, 26], [-12, 0, 0]], 1.0);
    fin(S, P, [[24, 0, 0], [-18, -2 + flap, -26], [-12, 0, 0]], 0.7, -1);
    fin(S, P, [[24, 0, 0], [-14, 10, 0], [-12, 0, 0]], 0.5, 1);
  }

  const ACTS = {
    plane: [
      { name: '滑翔', duration: 6000, draw(ctx, t, S) {
        const path = route([[-60, 70, 0], [40, 40, 30], [110, 62, 0], [260, 24, -40]]);
        const u = win(t, 0.02, 0.97);
        if (live(u)) {
          const p = path(u), h = heading(path, u);
          paperPlane(S, pose({ x: p.x, y: p.y, z: p.z, yaw: h.yaw, pitch: h.pitch, roll: -0.7 + 0.4 * Math.sin(u * 8), scale: 1.1 }), u * 20);
          S.flush(ctx);
        }
      } },
    ],
  };

  const PACK = {
    id: 'starter',
    title: '新主题',
    subtitle: '点击空白处出场',
    phrases: ['hello, dots', 'const theme = pack', 'render(frame)'],
    names: { plane: '纸飞机' },
    acts: ACTS,
  };
