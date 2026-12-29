  /* ═══════════════════════════ 帧来源 + 播放器（与主题无关） ═══════════════════════════ */

  const FPS = 24;

  const creatureIds = Object.keys(PACK.acts);
  const actsOf = (id) => PACK.acts[id] || PACK.acts[creatureIds[0]];

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = GRID.width;
  maskCanvas.height = GRID.height;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const inkBuffer = new Uint8ClampedArray(GRID.width * GRID.height * 4);
  const sharedScene = scene();

  // show = { id, act, mirror }；t 为 0..1。返回 192×108 的墨量帧（G 通道 = 墨量）
  function frameInk(show, t) {
    const act = actsOf(show.id)[show.act];
    const out = inkBuffer;
    maskCtx.save();
    maskCtx.fillStyle = '#000';
    maskCtx.fillRect(0, 0, GRID.width, GRID.height);
    if (show.mirror) maskCtx.setTransform(-1, 0, 0, 1, GRID.width, 0);
    act.draw(maskCtx, clamp(t, 0, 1), sharedScene);
    maskCtx.restore();
    const img = maskCtx.getImageData(0, 0, GRID.width, GRID.height).data;
    for (let i = 0; i < img.length; i += 4) out[i + 1] = Math.round(MAX_INK * img[i] / 255);
    return out;
  }

  function createPlayer(canvas, params, onChange) {
    const ctx = canvas.getContext('2d');
    const layer = document.createElement('canvas');
    const g = layer.getContext('2d');
    let width = 0, height = 0, dpr = 1;
    let show = null, progress = 0, playing = false, paused = false, effect = 'dots', raf = 0, lastTime = 0, lastDraw = 0;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const emit = (reason) => onChange(reason);

    function paint() {
      const fadeTrail = params.trail && playing && !paused;
      if (fadeTrail) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      } else ctx.clearRect(0, 0, width, height);
      if (!show) return;
      const ink = frameInk(show, progress);
      if (!ink) return;
      const base = Math.min(Math.max(width * 0.94, 720), height * 1.6, 1120) * 1.12;
      const w = base * params.zoom, h = (w * GRID.height) / GRID.width;
      const color = getComputedStyle(canvas).color;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, width, height);
      g.fillStyle = g.strokeStyle = color;
      g.globalAlpha = 1;
      EFFECTS.find((e) => e.id === effect).draw(g, {
        ink, color, strong: params.ink || getComputedStyle(canvas).getPropertyValue('--home-whale-code-ink') || color, p: params, width: w, height: h, cell: w / GRID.width,
        left: (width - w) / 2, top: height * 0.43 - h / 2 + params.offset * height / 100,
        sample: makeSampler(ink, params.gamma),
      });
      // 首尾淡入淡出只在播放时生效，暂停 / 拖动时看原样
      ctx.globalAlpha = playing && !paused ? Math.min(1, progress * 15, (1 - progress) * 10) : 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      raf = 0;
      if (!playing || paused) return;
      const dt = Math.min(100, Math.max(0, now - lastTime)); // 切到后台再回来不会跳帧
      lastTime = now;
      progress += (dt * params.speed) / actsOf(show.id)[show.act].duration;
      if (progress >= 1) {
        progress = 1;
        playing = false;
        ctx.clearRect(0, 0, width, height);
        emit('end');
        return;
      }
      if (now - lastDraw >= 1000 / FPS - 2) { paint(); lastDraw = now; emit('frame'); }
      raf = requestAnimationFrame(tick);
    }
    const run = () => { cancelAnimationFrame(raf); lastTime = performance.now(); raf = requestAnimationFrame(tick); };

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = layer.width = Math.round(width * dpr);
      canvas.height = layer.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    }
    new ResizeObserver(() => requestAnimationFrame(resize)).observe(canvas);
    resize();

    function play(next, fx) {
      show = next;
      effect = fx;
      progress = 0;
      paused = false;
      playing = !media.matches;
      ctx.clearRect(0, 0, width, height);
      if (playing) run();
      emit('start');
    }

    return {
      play,
      paint,
      stop() { cancelAnimationFrame(raf); playing = false; paused = false; show = null; ctx.clearRect(0, 0, width, height); emit('stop'); },
      pause(value) {
        if (!show) return;
        paused = value;
        if (!paused) { if (progress >= 1) progress = 0; playing = !media.matches; run(); }
        paint();
        emit('pause');
      },
      seek(value) {
        if (!show) return;
        progress = clamp(value, 0, 1);
        paused = true;
        playing = true;
        paint();
        emit('seek');
      },
      setEffect(id) { effect = id; paint(); },
      state: () => ({ show, progress, playing, paused, effect, reduced: media.matches }),
    };
  }
