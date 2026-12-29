  /* ═══════════════════════════ 控制台（与主题无关） ═══════════════════════════ */

  const $ = (s) => document.querySelector(s);
  const root = document.documentElement;
  const canvas = $('#whale');

  const DEFAULTS = { theme: null, effect: 'auto', act: 'random', dir: 'random', speed: 1, density: 1, size: 1, gamma: 1, angle: 45, opacity: 18, zoom: 1, offset: 0, ink: '', loop: false, water: true, bubbles: true, trail: false, title: true };
  const STORE = 'dot-stage:' + PACK.id;
  const params = { ...DEFAULTS };
  try { Object.assign(params, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(params)); } catch (e) {} };

  let selected = creatureIds[0];
  let tour = false, tourTimer = 0, autoIndex = 0, player = null;
  const lastAct = {};

  document.title = PACK.title;
  $('#title').textContent = PACK.title;
  $('#subtitle').textContent = PACK.subtitle;

  function chips(host, list, attr, onPick) {
    host.textContent = '';
    for (const [value, label] of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset[attr] = value;
      b.textContent = label;
      b.addEventListener('click', () => onPick(value));
      host.appendChild(b);
    }
  }
  const mark = (host, attr, value) => host.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(value))));

  /* ── 出场 ── */
  function pickShow(id) {
    const acts = actsOf(id);
    let act;
    if (params.act !== 'random' && acts[params.act]) act = Number(params.act);
    else if (lastAct[id] === undefined) act = 0;
    else act = (lastAct[id] + 1 + Math.floor(Math.random() * Math.max(1, acts.length - 1))) % acts.length;
    const mirror = params.dir === 'random' ? lastAct[id] !== undefined && Math.random() < 0.5 : params.dir === 'left';
    lastAct[id] = act;
    return { id, act, mirror };
  }
  function pickEffect() {
    if (params.effect !== 'auto') return params.effect;
    return EFFECTS[autoIndex++ % EFFECTS.length].id;
  }
  function clearTimer() { if (tourTimer) { clearTimeout(tourTimer); tourTimer = 0; } }
  function trigger() { clearTimer(); player.play(pickShow(selected), pickEffect()); }

  function select(id, playNow = true) {
    if (id !== selected) params.act = 'random';
    selected = id;
    mark($('#creatures'), 'creature', id);
    chips($('#acts'), [['random', '轮换'], ...actsOf(id).map((a, i) => [String(i), a.name])], 'act', (v) => { params.act = v; mark($('#acts'), 'act', v); save(); trigger(); });
    mark($('#acts'), 'act', params.act);
    if (playNow) trigger();
  }

  /* ── 状态与时间轴 ── */
  function update(reason) {
    if (!player) return;
    const s = player.state();
    let text = '点击空白处，或选一个角色';
    if (s.show) text = [PACK.names[s.show.id], actsOf(s.show.id)[s.show.act].name, EFFECTS.find((e) => e.id === s.effect).name].join(' · ');
    if (s.reduced) text = '系统开启了「减少动态效果」，可拖动进度条查看画面';
    if ($('#status').textContent !== text) $('#status').textContent = text;
    $('#progress').value = Math.round(s.progress * 1000);
    $('#frame').textContent = s.show ? `${(s.progress * actsOf(s.show.id)[s.show.act].duration / 1000).toFixed(1)}s` : '0.0s';
    $('#pause').textContent = s.playing && !s.paused ? '暂停' : '播放';

    if (reason === 'end') {
      if (params.loop) { player.play(s.show, pickEffect()); return; }
      if (tour) scheduleNext();
    }
  }
  function scheduleNext() {
    clearTimer();
    tourTimer = setTimeout(() => {
      tourTimer = 0;
      const s = player.state();
      if (!tour || (s.playing && !s.paused)) return;
      select(creatureIds[(creatureIds.indexOf(selected) + 1) % creatureIds.length]);
    }, 1300 / params.speed);
  }

  /* ── 参数控件 ── */
  const SLIDERS = [
    ['speed', '速度', 0.25, 2.5, 0.05, (v) => v.toFixed(2) + '×'],
    ['opacity', '浓度', 5, 90, 1, (v) => v + '%'],
    ['density', '网格疏密', 0.6, 2.4, 0.05, (v) => v.toFixed(2)],
    ['size', '点 / 线粗细', 0.4, 1.8, 0.05, (v) => v.toFixed(2)],
    ['gamma', '反差', 0.5, 2.4, 0.05, (v) => v.toFixed(2)],
    ['angle', '网角', 0, 90, 1, (v) => v + '°'],
    ['zoom', '画面大小', 0.5, 1.6, 0.05, (v) => v.toFixed(2) + '×'],
    ['offset', '上下位置', -25, 25, 1, (v) => String(v)],
  ];
  const TOGGLES = [['loop', '单场循环'], ['water', '水面与水花'], ['bubbles', '气泡'], ['trail', '残影'], ['title', '显示标题']];
  const INKS = [['', '随主题'], ['#2747b0', '靛蓝'], ['#c4432b', '朱砂'], ['#1f7a63', '松绿'], ['#c98a1b', '琥珀']];

  function apply() {
    canvas.style.opacity = String(params.opacity / 100);
    canvas.style.color = params.ink || '';
    FX.water = params.water;
    FX.bubbles = params.bubbles;
    $('.hero').style.visibility = params.title ? '' : 'hidden';
    for (const [key, , , , , format] of SLIDERS) { $('#p-' + key).value = params[key]; $('#v-' + key).textContent = format(Number(params[key])); }
    for (const [key] of TOGGLES) $('#p-' + key).checked = params[key];
    mark($('#effects'), 'effect', params.effect);
    mark($('#dirs'), 'dir', params.dir);
    mark($('#inks'), 'ink', params.ink);
    $('#custom-ink').value = params.ink || '#555555';
    player?.paint();
    save();
  }

  for (const [key, label, min, max, step] of SLIDERS) {
    const row = document.createElement('label');
    row.className = 'slider';
    row.innerHTML = `<span>${label}</span><input id="p-${key}" type="range" min="${min}" max="${max}" step="${step}"><output id="v-${key}"></output>`;
    $('#sliders').appendChild(row);
    row.querySelector('input').addEventListener('input', (e) => { params[key] = Number(e.target.value); apply(); });
  }
  for (const [key, label] of TOGGLES) {
    const row = document.createElement('label');
    row.className = 'toggle';
    row.innerHTML = `<input id="p-${key}" type="checkbox"><span>${label}</span>`;
    $('#toggles').appendChild(row);
    row.querySelector('input').addEventListener('change', (e) => { params[key] = e.target.checked; apply(); });
  }
  chips($('#creatures'), creatureIds.map((id) => [id, PACK.names[id]]), 'creature', (id) => select(id));
  chips($('#effects'), [['auto', '自动轮换'], ...EFFECTS.map((e) => [e.id, e.name])], 'effect', (v) => {
    params.effect = v;
    apply();
    if (v !== 'auto' && player.state().show) player.setEffect(v); // 立即换印法，动作不重来
    else trigger();
  });
  chips($('#dirs'), [['random', '随机'], ['right', '从左入场'], ['left', '从右入场']], 'dir', (v) => { params.dir = v; apply(); trigger(); });
  chips($('#inks'), INKS, 'ink', (v) => { params.ink = v; apply(); });
  $('#custom-ink').addEventListener('input', (e) => { params.ink = e.target.value; apply(); });

  function setTheme(theme) {
    params.theme = theme;
    root.dataset.theme = theme;
    document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === theme)));
    apply();
  }
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeSet)));

  const panel = $('#panel');
  const setPanel = (open) => { panel.hidden = !open; $('#panel-toggle').setAttribute('aria-pressed', String(open)); };
  $('#panel-toggle').addEventListener('click', () => setPanel(panel.hidden));
  $('#panel-close').addEventListener('click', () => setPanel(false));

  $('#replay').addEventListener('click', trigger);
  $('#pause').addEventListener('click', () => { const s = player.state(); if (!s.show) trigger(); else player.pause(s.playing && !s.paused); });
  const stepFrame = (n) => { const s = player.state(); if (s.show) player.seek(s.progress + n / (FPS * actsOf(s.show.id)[s.show.act].duration / 1000)); };
  $('#prev').addEventListener('click', () => stepFrame(-1));
  $('#next').addEventListener('click', () => stepFrame(1));
  $('#progress').addEventListener('input', (e) => { clearTimer(); player.seek(e.target.value / 1000); });
  $('#tour').addEventListener('click', () => {
    tour = !tour;
    $('#tour').setAttribute('aria-pressed', String(tour));
    clearTimer();
    const s = player.state();
    if (tour && !s.reduced && !(s.playing && !s.paused)) trigger();
  });
  $('#stage').addEventListener('click', () => { const s = player.state(); if (!s.playing || s.paused) trigger(); });

  $('#copy').addEventListener('click', async () => {
    const text = JSON.stringify({ pack: PACK.id, creature: selected, ...params }, null, 2);
    $('#config').value = text;
    $('#config').hidden = false;
    try { await navigator.clipboard.writeText(text); $('#copy').textContent = '已复制'; } catch (e) { $('#config').select(); $('#copy').textContent = '请手动复制'; }
    setTimeout(() => { $('#copy').textContent = '复制当前配置'; }, 1600);
  });
  $('#reset').addEventListener('click', () => { Object.assign(params, DEFAULTS, { theme: params.theme }); apply(); select(selected, false); });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, button')) return;
    if (e.code === 'Space') { e.preventDefault(); $('#pause').click(); }
    else if (e.key === 'ArrowLeft') stepFrame(-1);
    else if (e.key === 'ArrowRight') stepFrame(1);
    else if (e.key === 'h') document.body.classList.toggle('bare');
    else if (e.key === 'r') trigger();
  });

  player = createPlayer(canvas, params, update);
  select(selected, false);
  setTheme(params.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  update();

  const dock = $('.dock');
  new ResizeObserver(() => root.style.setProperty('--dock-h', dock.offsetHeight + 'px')).observe(dock);

  /* 调试 / 二次开发接口 */
  window.DotStage = {
    pack: PACK.id,
    acts: Object.fromEntries(creatureIds.map((id) => [id, actsOf(id).map((a) => a.name)])),
    effects: EFFECTS.map((e) => e.id),
    state: () => player.state(),
    inkAt: (id, t, act = 0) => frameInk({ id, act }, t),
    play: (id, act = 0, effect = 'dots') => { selected = id; player.play({ id, act }, effect); },
    seek: (t) => player.seek(t),
    setTheme,
  };
