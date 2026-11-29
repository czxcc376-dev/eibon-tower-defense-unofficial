/*
 * 异象大战伊波恩 移植版 · MOD 控制台
 * ------------------------------------------------------------
 * 独立胶囊按钮，右下角悬浮，六分类功能面板。
 *
 * 设计要点：
 * 1. 不再往 #settings 里塞入口，也不再 setInterval 轮询。
 * 2. 开关状态存 Android 原生 SharedPreferences（EibonModHost），与游戏存档隔离。
 * 3. 通过 window.EibonUI.getGame() 取真实 Game 实例，用原型补丁实现功能，
 *    不改游戏源码逻辑。
 * 4. 所有功能可还原，「全局还原」能清干净。
 */
(() => {
  'use strict';
  if (window.EibonMod) return;

  const MOD_KEY = 'eibon.mod.state.v1';

  /* ---------------- 状态 ---------------- */

  const DEFAULTS = {
    // 战斗
    invincibleUnits: false,
    oneShot: false,
    noCooldown: false,
    freezeEnemies: false,
    seeThrough: false,
    rankLimit: false,
    // 经济
    infiniteMoney: false,
    freeDeploy: false,
    autoCollect: false,
    moneyMultiplier: 1,
    // 娱乐
    speedFactor: 1,
    timeScale: 1,
    autoBattle: false,
    fastWaves: false,
    infiniteWaves: false,
    // 实用
    showHud: false,
    perfTier: '',
    // 抽象
    watermarkSplashShown: false,
    // 折叠状态
    openCategory: 'battle'
  };

  let state = { ...DEFAULTS };

  function readState() {
    try {
      const host = window.EibonBridge ? window.EibonBridge('EibonModHost') : window.EibonModHost;
      const raw = host && host.load ? host.load() : localStorage.getItem(MOD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const key of Object.keys(DEFAULTS)) {
          if (key in parsed) state[key] = parsed[key];
        }
      }
    } catch (e) {
      /* 保持默认 */
    }
  }

  function persist() {
    const raw = JSON.stringify(state);
    try {
      const host = window.EibonBridge ? window.EibonBridge('EibonModHost') : window.EibonModHost;
      if (host && host.save) host.save(raw);
      else localStorage.setItem(MOD_KEY, raw);
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 工具 ---------------- */

  const getGame = () => {
    try {
      return window.EibonUI && window.EibonUI.getGame ? window.EibonUI.getGame() : null;
    } catch (e) {
      return null;
    }
  };

  const getApi = () => window.EibonTD || null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function toast(message) {
    try {
      if (window.EibonUI && window.EibonUI.toast) window.EibonUI.toast(message);
      else if (window.EibonMod && window.EibonMod._toast) window.EibonMod._toast(message);
    } catch (e) {
      /* 静默 */
    }
  }

  /* ---------------- 原型补丁 ---------------- */

  const patches = { installed: false };

  function installPatches() {
    if (patches.installed) return;
    const api = getApi();
    if (!api || !api.Game) return;
    const proto = api.Game.prototype;

    const originalDamageUnit = proto.damageUnit;
    patches.damageUnit = originalDamageUnit;
    proto.damageUnit = function (unit, amount, options) {
      if (state.invincibleUnits) return;
      return originalDamageUnit.call(this, unit, amount, options);
    };

    const originalDamageEnemy = proto.damageEnemy;
    patches.damageEnemy = originalDamageEnemy;
    proto.damageEnemy = function (enemy, amount, options) {
      if (state.oneShot && enemy && enemy.hp > 0) {
        return originalDamageEnemy.call(this, enemy, 1e9, { ...(options || {}), bypass: true });
      }
      return originalDamageEnemy.call(this, enemy, amount, options);
    };

    const originalPlace = proto.place;
    patches.place = originalPlace;
    proto.place = function (kind, lane, col) {
      // 突破三叠：同格已有三叠时，手动追加一层
      if (state.rankLimit) {
        const existing = this.units.find((u) => u.lane === lane && u.col === col && u.kind === kind);
        if (existing && (existing.rank || 1) >= 3) {
          const def = (getApi().UNITS || {})[kind];
          if (def && this.money >= def.cost) {
            this.money -= def.cost;
            this.spent += def.cost;
            existing.rank = (existing.rank || 3) + 1;
            existing.hp = Math.max(existing.hp, def.hp * 1.5);
            existing.maxHp = Math.max(existing.maxHp || 0, existing.hp);
            this.feedback('突破三叠 ×' + existing.rank, lane, existing.x, '#ae527c');
            return { ok: true, unit: existing };
          }
        }
      }
      const before = this.money;
      const result = originalPlace.call(this, kind, lane, col);
      if (result && result.ok && state.freeDeploy) {
        const spent = before - this.money;
        this.money = before;
        this.spent = Math.max(0, this.spent - spent);
      }
      return result;
    };

    const originalCollect = proto.collect;
    patches.collect = originalCollect;
    proto.collect = function (id) {
      const ok = originalCollect.call(this, id);
      const mult = Math.max(1, Number(state.moneyMultiplier) || 1);
      if (ok && mult > 1) {
        const coin = this.coins.find((c) => c.id === id);
        if (coin) {
          const extra = coin.value * (mult - 1);
          this.money += extra;
          this.earned += extra;
        }
      }
      return ok;
    };

    patches.installed = true;
  }

  function restorePatches() {
    const api = getApi();
    if (!api || !api.Game || !patches.installed) return;
    const proto = api.Game.prototype;
    if (patches.damageUnit) proto.damageUnit = patches.damageUnit;
    if (patches.damageEnemy) proto.damageEnemy = patches.damageEnemy;
    if (patches.place) proto.place = patches.place;
    if (patches.collect) proto.collect = patches.collect;
    patches.installed = false;
  }

  /* ---------------- 每帧应用 ---------------- */

  let lastFrame = 0;
  let collectAcc = 0;
  let hudNode = null;

  function applyContinuous(dt) {
    // 游戏未就绪前不介入，避免干扰加载流程
    try {
      if (!window.EibonUI || !window.EibonUI.getReady || !window.EibonUI.getReady()) return;
    } catch (e) {
      return;
    }
    const game = getGame();
    if (!game) return;

    if (game.phase === 'running') {
      if (state.infiniteMoney) game.money = Math.max(game.money, 999999);
      if (state.noCooldown && game.cooldowns) {
        for (const key of Object.keys(game.cooldowns)) game.cooldowns[key] = 0;
      }
      if (state.infiniteWaves) game.maxWaves = Infinity;


      if (state.freezeEnemies && game.enemies) {
        for (const e of game.enemies) {
          if (e._modSpeed === undefined) e._modSpeed = e.speed;
          e.speed = 0;
        }
      } else if (game.enemies) {
        for (const e of game.enemies) {
          if (e._modSpeed !== undefined) {
            e.speed = e._modSpeed;
            e._modSpeed = undefined;
          }
        }
      }

      if (state.autoCollect) {
        collectAcc += dt;
        if (collectAcc > 0.4) {
          collectAcc = 0;
          if (game.coins && game.coins.length) game.collectAll();
        }
      }

      if (state.fastWaves && !game.spawns.length && !game.enemies.length) {
        game.waveWait = Math.max(game.waveWait, 6.1);
      }

      // 额外推进模拟步。
      // 注意：游戏自身每帧已在 animate() 里 tick 1~2 次，这里只补差额，
      // 且上限 9 步，避免设置异常时把一帧撑爆导致卡死。
      const speed = Math.max(1, Math.min(10, Math.round(Number(state.speedFactor) || 1)));
      const scale = Math.max(0.25, Math.min(5, Number(state.timeScale) || 1));
      const extra = Math.max(0, Math.min(9, speed - 1));
      for (let i = 0; i < extra; i++) {
        if (game.phase !== 'running') break;
        game.tick(dt * scale);
      }
      // 时间缩放小于 1 时不额外 tick（游戏自身已推进），大于 1 才补步
      if (extra === 0 && scale > 1) {
        game.tick(dt * (scale - 1));
      }

      if (state.autoBattle) autoDeploy(game);
    }

    updateHud(game);
    paintSeeThrough(game);
  }

  /** 自动战斗：把当前编队按最省的方式铺到空位上 */
  let autoAcc = 0;
  function autoDeploy(game) {
    autoAcc += 1;
    if (autoAcc < 30) return;
    autoAcc = 0;
    if (!game.available || !game.units) return;

    const api = getApi();
    if (!api || !api.UNITS) return;
    const units = api.UNITS;

    for (const kind of game.available) {
      const def = units[kind];
      if (!def || def.oneShot) continue;
      if (game.money < def.cost) continue;
      if (game.cooldowns && game.cooldowns[kind] > 0) continue;

      let placed = false;
      for (let lane = 0; lane < 5 && !placed; lane++) {
        for (let col = 1; col < 10 && !placed; col++) {
          if (game.canPlace(kind, lane, col) === null) {
            game.place(kind, lane, col);
            placed = true;
          }
        }
      }
      if (placed) break;
    }
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000);
    lastFrame = now;
    const started = performance.now();
    try {
      applyContinuous(dt);
    } catch (e) {
      /* 单帧异常不影响主循环 */
    }
    // 单帧预算 8ms，超了就跳一帧，避免拖垮游戏渲染
    const spent = performance.now() - started;
    if (spent > 8) {
      requestAnimationFrame(() => loop(performance.now()));
    } else {
      requestAnimationFrame(loop);
    }
  }

  /* ---------------- 状态浮层 ---------------- */

  function updateHud(game) {
    if (!state.showHud) {
      if (hudNode) hudNode.hidden = true;
      return;
    }
    if (!hudNode) {
      hudNode = el('div', 'eibon-mod-hud');
      (window.EibonPortLayer || document.body).appendChild(hudNode);
    }
    hudNode.hidden = false;
    const perf = window.EibonPerf ? window.EibonPerf.report() : null;
    const waveMax = game.maxWaves && Number.isFinite(game.maxWaves) ? '/' + game.maxWaves : '';
    const parts = [
      `波次 ${game.wave}${waveMax}`,
      `方斯 ${Math.floor(game.money)}`,
      `生命 ${game.hearts}`,
      `敌 ${game.enemies ? game.enemies.length : 0}`,
      `卡 ${game.units ? game.units.length : 0}`
    ];
    if (perf) parts.push(`${perf.fps}fps·${perf.label}`);
    hudNode.textContent = parts.join(' · ');
  }

  /* ---------------- 战场透视 ---------------- */

  let seeCanvas = null;

  function paintSeeThrough(game) {
    if (!state.seeThrough || !game || game.phase !== 'running' || !game.enemies) {
      if (seeCanvas) seeCanvas.hidden = true;
      return;
    }
    const stage = document.getElementById('stage');
    if (!stage) return;
    if (!seeCanvas) {
      seeCanvas = document.createElement('canvas');
      seeCanvas.className = 'eibon-mod-seethrough';
      seeCanvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:60;width:100%;height:100%';
      // stage 内部有 canvas#game 与多个绝对定位层，把透视层挂到 stage 上并保证层级最高
      stage.appendChild(seeCanvas);
    }
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (seeCanvas.width !== w || seeCanvas.height !== h) {
      seeCanvas.width = w;
      seeCanvas.height = h;
    }
    seeCanvas.hidden = false;
    const ctx = seeCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.font = '700 11px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';

    for (const e of game.enemies) {
      if (!e || e.hp <= 0) continue;
      // 敌人横向位置按格子比例换算到 stage 宽度
      const cols = 11;
      const x = (e.x / cols) * rect.width;
      const laneH = rect.height / 5;
      const y = (e.lane + 0.5) * laneH;
      if (x < -40 || x > rect.width + 40) continue;

      const label = `${Math.ceil(e.hp)}${e.armor > 0 ? '/' + Math.ceil(e.armor) : ''}`;
      const textW = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(10, 18, 15, 0.82)';
      ctx.fillRect(x - textW / 2, y - 20, textW, 15);
      ctx.strokeStyle = e.armor > 0 ? 'rgba(151,170,176,0.9)' : 'rgba(255,98,103,0.9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - textW / 2, y - 20, textW, 15);
      ctx.fillStyle = '#fff6e3';
      ctx.fillText(label, x, y - 9);
    }
    ctx.restore();
  }

  /* ---------------- 功能定义 ---------------- */

  const CATEGORIES = [
    { id: 'utility', label: '实用' },
    { id: 'unlock', label: '解锁' },
    { id: 'battle', label: '战斗' },
    { id: 'economy', label: '经济' },
    { id: 'fun', label: '娱乐' },
    { id: 'abstract', label: '抽象' }
  ];

  const TOGGLES = [
    // 实用
    { cat: 'utility', key: 'showHud', label: '状态浮层', desc: '左上角显示波次、方斯、帧率' },
    // 战斗
    { cat: 'battle', key: 'invincibleUnits', label: '角色无敌', desc: '己方单位免疫一切伤害' },
    { cat: 'battle', key: 'oneShot', label: '一击必杀', desc: '任意伤害直接清空敌人生命' },
    { cat: 'battle', key: 'noCooldown', label: '技能免冷却', desc: '所有角色冷却归零' },
    { cat: 'battle', key: 'freezeEnemies', label: '冻结敌人', desc: '敌人停止向前移动' },
    { cat: 'battle', key: 'seeThrough', label: '战场透视', desc: '在状态栏叠加敌人血量与护甲' },
    { cat: 'battle', key: 'rankLimit', label: '突破三叠', desc: '同格可无限叠加角色' },
    // 经济
    { cat: 'economy', key: 'infiniteMoney', label: '无限方斯', desc: '方斯锁定 999999' },
    { cat: 'economy', key: 'freeDeploy', label: '免费部署', desc: '放置角色不消耗方斯' },
    { cat: 'economy', key: 'autoCollect', label: '自动收方斯', desc: '掉落方斯自动入账' },
    // 娱乐
    { cat: 'fun', key: 'autoBattle', label: '自动战斗', desc: 'AI 自动把角色铺到空位' },
    { cat: 'fun', key: 'fastWaves', label: '快速开波', desc: '清场后立刻开始下一波' },
    { cat: 'fun', key: 'infiniteWaves', label: '无限波次', desc: '取消关卡波数上限' }
  ];

  const CHOICES = [
    {
      cat: 'fun', key: 'speedFactor', label: '战斗倍速',
      options: [1, 2, 3, 5, 10].map((v) => ({ value: v, label: v + '×' }))
    },
    {
      cat: 'fun', key: 'timeScale', label: '时间缩放',
      options: [0.25, 0.5, 1, 2, 5].map((v) => ({ value: v, label: v + '×' }))
    },
    {
      cat: 'economy', key: 'moneyMultiplier', label: '方斯倍率',
      options: [1, 2, 5, 10].map((v) => ({ value: v, label: v + '×' }))
    },
    {
      cat: 'utility', key: 'perfTier', label: '性能档位',
      options: [
        { value: '', label: '自动' },
        { value: 'high', label: '高' },
        { value: 'mid', label: '中' },
        { value: 'low', label: '低' }
      ]
    }
  ];

  const ACTIONS = [
    // 实用
    { cat: 'utility', label: '导出存档', run: exportSave },
    { cat: 'utility', label: '导入存档', run: importSave },
    { cat: 'utility', label: '本局快照', run: snapshotRun },
    { cat: 'utility', label: '重启本局', run: restartRun },
    { cat: 'utility', label: '返回主菜单', run: goHome },
    // 解锁
    { cat: 'unlock', label: '解锁全部角色', run: unlockAllHeroes },
    { cat: 'unlock', label: '解锁全部主线', run: unlockAllCampaign },
    { cat: 'unlock', label: '清空解锁', run: clearUnlocks },
    // 战斗
    { cat: 'battle', label: '立即清场', run: clearEnemies },
    { cat: 'battle', label: '跳过本波', run: skipWave },
    { cat: 'battle', label: '直接获胜', run: winNow },
    { cat: 'battle', label: '回滚上一波', run: rollbackWave },
    // 经济
    { cat: 'economy', label: '一键满方斯', run: fillMoney },
    // 抽象
    { cat: 'abstract', label: '关卡直达', run: jumpStage },
    { cat: 'abstract', label: '单位数值', run: showStats },
    { cat: 'abstract', label: '战斗日志', run: exportLog },
    { cat: 'abstract', label: '战绩统计', run: showStatsSummary },
    { cat: 'abstract', label: '全自动挂机', run: idleAll },
    { cat: 'abstract', label: '全局还原', run: restoreAll, danger: true }
  ];

  /* ---------------- 功能实现 ---------------- */

  const SAVE_KEYS = ['eibon.meta.v1', 'eibon.campaign.v2', 'eibon.deck.v1'];

  function collectSaves() {
    const data = {};
    for (const key of SAVE_KEYS) {
      try {
        data[key] = localStorage.getItem(key);
      } catch (e) {
        data[key] = null;
      }
    }
    return data;
  }

  function applySaves(data) {
    let applied = 0;
    for (const key of SAVE_KEYS) {
      const value = data[key];
      try {
        if (value != null && value !== '') {
          localStorage.setItem(key, value);
          applied++;
        } else {
          localStorage.removeItem(key);
        }
      } catch (e) {
        /* 单键失败继续 */
      }
    }
    return applied;
  }

  function exportSave() {
    const host = window.EibonBridge ? window.EibonBridge('EibonSave') : window.EibonSave;
    if (!host || !host.exportEncrypted) {
      toast('当前环境不支持加密导出');
      return;
    }
    const payload = JSON.stringify({
      app: 'eibon-port',
      version: 1,
      savedAt: Date.now(),
      data: collectSaves()
    });

    const encrypted = host.exportEncrypted(payload);
    if (!encrypted) {
      toast('加密失败');
      return;
    }
    const path = host.saveToFile(encrypted);
    if (path) {
      toast('存档已加密导出：' + path);
    } else {
      toast('写入文件失败');
    }
  }

  function importSave() {
    const host = window.EibonBridge ? window.EibonBridge('EibonSave') : window.EibonSave;
    if (!host) {
      toast('当前环境不支持导入');
      return;
    }
    // 优先读取应用私有目录里的最近备份，没有则弹文件选择器
    if (host.hasInternal && host.hasInternal()) {
      const useInternal = window.confirm('检测到上次导出的存档备份，是否直接导入？\n点取消可改为手动选择文件。');
      if (useInternal) {
        applyEncrypted(host.readInternal ? host.readInternal() : '');
        return;
      }
    }
    if (host.pickFile) {
      toast('请选择 .eibm 存档文件');
      host.pickFile();
    } else {
      toast('无法打开文件选择器');
    }
  }

  /** 解密并应用，失败给出明确原因 */
  function applyEncrypted(base64) {
    if (!base64) {
      toast('未读取到文件内容');
      return;
    }
    const host = window.EibonBridge ? window.EibonBridge('EibonSave') : window.EibonSave;
    const plain = host && host.importEncrypted ? host.importEncrypted(base64) : '';
    if (!plain) {
      toast('解密失败：文件损坏、被篡改，或来自其他设备');
      return;
    }
    try {
      const parsed = JSON.parse(plain);
      const data = parsed.data || parsed;
      const applied = applySaves(data);
      if (!applied) {
        toast('存档为空，未写入任何数据');
        return;
      }
      toast(`已导入 ${applied} 项存档，正在重新载入…`);
      setTimeout(() => location.reload(), 800);
    } catch (e) {
      toast('存档内容解析失败');
    }
  }

  /** 由 MainActivity 在文件选择后回调 */
  function onSaveFilePicked(base64) {
    applyEncrypted(base64);
  }

  function snapshotRun() {
    const game = getGame();
    if (!game) return;
    try {
      const snap = {
        mode: game.mode,
        wave: game.wave,
        money: game.money,
        hearts: game.hearts,
        units: (game.units || []).map((u) => ({ kind: u.kind, lane: u.lane, col: u.col }))
      };
      localStorage.setItem('eibon.modsnap.v1', JSON.stringify(snap));
      toast('已保存本局快照');
    } catch (e) {
      toast('快照失败');
    }
  }

  function restartRun() {
    const game = getGame();
    if (!game || !window.EibonUI) return;
    try {
      window.EibonUI.newGame(game.mode, game.stageIndex);
      closePanel();
      toast('已重启本局');
    } catch (e) {
      toast('重启失败');
    }
  }

  function goHome() {
    try {
      window.EibonUI.home();
      closePanel();
    } catch (e) {
      /* 忽略 */
    }
  }

  function unlockAllHeroes() {
    try {
      localStorage.setItem('eibon.demo.v1', JSON.stringify({ unlockCampaign: true }));
      toast('已解锁全部角色，正在重新载入…');
      setTimeout(() => location.reload(), 700);
    } catch (e) {
      toast('解锁失败');
    }
  }

  function unlockAllCampaign() {
    const api = getApi();
    const total = api && api.CAMPAIGN ? api.CAMPAIGN.length : 15;
    try {
      localStorage.setItem('eibon.campaign.v2', JSON.stringify({ cleared: total }));
      localStorage.setItem('eibon.campaign.v1', JSON.stringify({ cleared: total }));
      toast('主线已设为全通关，正在重新载入…');
      setTimeout(() => location.reload(), 700);
    } catch (e) {
      toast('解锁失败');
    }
  }

  function clearUnlocks() {
    try {
      localStorage.removeItem('eibon.demo.v1');
      toast('已清空解锁状态，正在重新载入…');
      setTimeout(() => location.reload(), 700);
    } catch (e) {
      toast('操作失败');
    }
  }

  function clearEnemies() {
    const game = getGame();
    if (!game || !game.enemies) return;
    let n = 0;
    for (const e of [...game.enemies]) {
      if (e.hp > 0) {
        game.damageEnemy(e, 1e9, { bypass: true });
        n++;
      }
    }
    toast(`已清除 ${n} 个敌人`);
  }

  function skipWave() {
    const game = getGame();
    if (!game || game.phase !== 'running') {
      toast('当前不在战斗中');
      return;
    }
    game.spawns = [];
    for (const e of [...game.enemies]) {
      if (e.hp > 0) game.damageEnemy(e, 1e9, { bypass: true });
    }
    game.waveWait = 6.1;
    toast('已跳过本波');
  }

  function winNow() {
    const game = getGame();
    if (!game || game.phase !== 'running') {
      toast('当前不在战斗中');
      return;
    }
    game.spawns = [];
    for (const e of [...game.enemies]) {
      if (e.hp > 0) game.damageEnemy(e, 1e9, { bypass: true });
    }
    game.phase = 'won';
    game.emit('end', { won: true });
    toast('已判定本局通关');
    closePanel();
  }

  function rollbackWave() {
    const game = getGame();
    if (!game) return;
    game.wave = Math.max(0, game.wave - 1);
    game.spawns = [];
    for (const e of [...game.enemies]) {
      if (e.hp > 0) game.damageEnemy(e, 1e9, { bypass: true });
    }
    game.waveWait = 0;
    toast(`已回滚到第 ${game.wave} 波`);
  }

  function fillMoney() {
    const game = getGame();
    if (!game) return;
    game.money = 999999;
    toast('方斯已拉满');
  }

  function jumpStage() {
    const api = getApi();
    const total = api && api.CAMPAIGN ? api.CAMPAIGN.length : 15;
    const input = window.prompt(`输入要跳转的关卡序号（1-${total}）`, '1');
    if (!input) return;
    const n = Math.max(1, Math.min(total, parseInt(input, 10) || 1));
    try {
      localStorage.setItem('eibon.campaign.v2', JSON.stringify({ cleared: n - 1 }));
      toast(`已跳到第 ${n} 关，正在重新载入…`);
      setTimeout(() => location.reload(), 700);
    } catch (e) {
      toast('跳转失败');
    }
  }

  function showStats() {
    const api = getApi();
    if (!api || !api.UNITS) return;
    const lines = [];
    for (const kind of Object.keys(api.UNITS)) {
      const u = api.UNITS[kind];
      if (u.oneShot || u.utility) continue;
      lines.push(`${u.name || kind}：费 ${u.cost} / 血 ${u.hp} / 伤 ${u.damage || '-'} / 冷却 ${u.cooldown}s`);
    }
    showTextPanel('单位数值', lines.join('\n'));
  }

  function exportLog() {
    const game = getGame();
    if (!game || !game.events) {
      toast('暂无日志');
      return;
    }
    const lines = game.events.map((e) => `[${(e.time || 0).toFixed(1)}s] ${e.type} ${JSON.stringify(e)}`);
    showTextPanel('战斗日志', lines.join('\n') || '（空）');
  }

  function showStatsSummary() {
    const game = getGame();
    if (!game) return;
    const lines = [
      `模式：${game.mode}`,
      `波次：${game.wave}${Number.isFinite(game.maxWaves) ? '/' + game.maxWaves : ''}`,
      `击杀：${game.kills || 0}`,
      `首领击杀：${game.bossKills || 0}`,
      `累计赚取：${Math.floor(game.earned || 0)}`,
      `累计花费：${Math.floor(game.spent || 0)}`,
      `当前方斯：${Math.floor(game.money)}`,
      `剩余生命：${game.hearts}`
    ];
    showTextPanel('战绩统计', lines.join('\n'));
  }

  function idleAll() {
    state.autoBattle = true;
    state.fastWaves = true;
    state.autoCollect = true;
    state.infiniteMoney = true;
    state.noCooldown = true;
    state.invincibleUnits = true;
    state.speedFactor = 3;
    persist();
    closePanel();
    rebuildPanel();
    toast('已开启全自动挂机');
  }

  function restoreAll() {
    restorePatches();
    state = { ...DEFAULTS, openCategory: state.openCategory };
    persist();
    if (window.EibonPerf) window.EibonPerf.setAuto(true);
    installPatches();
    closePanel();
    rebuildPanel();
    toast('已全局还原');
  }

  /* ---------------- 文本面板 ---------------- */

  let textPanel = null;

  function showTextPanel(title, text) {
    const layer = window.EibonPortLayer || document.body;
    if (!textPanel) {
      textPanel = el('div', 'eibon-mod-text-overlay');
      textPanel.hidden = true;
      layer.appendChild(textPanel);
    }
    textPanel.replaceChildren();
    const box = el('div', 'eibon-mod-text-box');
    const close = el('button', 'eibon-mod-text-close', '×');
    close.type = 'button';
    close.onclick = () => {
      textPanel.hidden = true;
    };
    box.appendChild(close);
    box.appendChild(el('h2', null, title));
    box.appendChild(el('pre', 'eibon-mod-pre', text));
    textPanel.appendChild(box);
    textPanel.hidden = false;
  }

  /* ---------------- 面板构建 ---------------- */

  let panel = null;
  let pausedSnapshot = null;

  function buildPanel() {
    const layer = window.EibonPortLayer || document.body;

    // 胶囊按钮
    const fab = el('button', 'eibon-mod-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', '打开 MOD 控制台');
    fab.innerHTML = '<span class="eibon-mod-fab-dot"></span><span class="eibon-mod-fab-label">MOD</span>';

    // 面板
    const sheet = el('div', 'eibon-mod-sheet');
    sheet.hidden = true;

    const head = el('div', 'eibon-mod-head');
    head.appendChild(el('strong', null, 'MOD 控制台'));
    const closeBtn = el('button', 'eibon-mod-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.onclick = () => closePanel();
    head.appendChild(closeBtn);
    sheet.appendChild(head);

    sheet.appendChild(el('p', 'eibon-mod-badge', '移植版附加功能 · 仅本机生效 · 不联网'));

    // 分类标签
    const tabs = el('div', 'eibon-mod-tabs');
    tabs.setAttribute('role', 'tablist');
    sheet.appendChild(tabs);

    // 内容区（唯一滚动容器）
    const body = el('div', 'eibon-mod-body');
    sheet.appendChild(body);

    layer.appendChild(sheet);
    layer.appendChild(fab);

    fab.onclick = () => togglePanel();
    makeDraggable(fab, sheet);

    return { fab, sheet, tabs, body, layer };
  }

  function togglePanel() {
    if (!panel) return;
    if (panel.sheet.hidden) openPanel();
    else closePanel();
  }

  function openPanel() {
    if (!panel) return;
    panel.sheet.hidden = false;
    panel.fab.classList.add('is-open');

    const game = getGame();
    if (game && game.phase === 'running') {
      pausedSnapshot = game.phase;
      game.pause();
    }
    renderCategory(state.openCategory);
  }

  function closePanel() {
    if (!panel) return;
    panel.sheet.hidden = true;
    panel.fab.classList.remove('is-open');

    const game = getGame();
    if (pausedSnapshot && game && game.phase === 'paused') game.pause();
    pausedSnapshot = null;
  }

  function rebuildPanel() {
    if (panel) renderCategory(state.openCategory);
  }

  function renderCategory(catId) {
    if (!panel) return;
    state.openCategory = catId;
    persist();

    // 标签
    panel.tabs.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = el('button', 'eibon-mod-tab', cat.label);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-pressed', String(cat.id === catId));
      btn.onclick = () => renderCategory(cat.id);
      panel.tabs.appendChild(btn);
    }

    // 内容
    panel.body.replaceChildren();

    // 开关
    for (const item of TOGGLES.filter((t) => t.cat === catId)) {
      panel.body.appendChild(buildToggleRow(item));
    }

    // 选择项
    for (const item of CHOICES.filter((c) => c.cat === catId)) {
      panel.body.appendChild(buildChoiceRow(item));
    }

    // 动作
    const actions = ACTIONS.filter((a) => a.cat === catId);
    if (actions.length) {
      const wrap = el('div', 'eibon-mod-actions');
      for (const action of actions) {
        const btn = el('button', 'eibon-mod-action' + (action.danger ? ' is-danger' : ''), action.label);
        btn.type = 'button';
        btn.onclick = () => {
          try {
            action.run();
          } catch (e) {
            toast('执行失败：' + (e && e.message ? e.message : '未知错误'));
          }
        };
        wrap.appendChild(btn);
      }
      panel.body.appendChild(wrap);
    }
  }

  function buildToggleRow(item) {
    const row = el('div', 'eibon-mod-row');
    const info = el('div', 'eibon-mod-row-info');
    info.appendChild(el('strong', null, item.label));
    info.appendChild(el('small', null, item.desc));
    row.appendChild(info);

    const btn = el('button', 'eibon-mod-switch');
    btn.type = 'button';
    const sync = () => {
      const on = !!state[item.key];
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-on', on);
      btn.innerHTML = '<span class="eibon-mod-switch-knob"></span>';
    };
    sync();
    btn.onclick = () => {
      state[item.key] = !state[item.key];
      persist();
      sync();
    };
    row.appendChild(btn);
    return row;
  }

  function buildChoiceRow(item) {
    const row = el('div', 'eibon-mod-row is-column');
    const info = el('div', 'eibon-mod-row-info');
    info.appendChild(el('strong', null, item.label));
    row.appendChild(info);

    const wrap = el('div', 'eibon-mod-choices');
    for (const opt of item.options) {
      const btn = el('button', 'eibon-mod-choice', opt.label);
      btn.type = 'button';
      const isActive = () => String(state[item.key]) === String(opt.value);
      btn.setAttribute('aria-pressed', String(isActive()));
      btn.onclick = () => {
        state[item.key] = opt.value;
        persist();
        for (const other of wrap.children) other.setAttribute('aria-pressed', String(other === btn));
        applyChoice(item.key, opt.value);
      };
      wrap.appendChild(btn);
    }
    row.appendChild(wrap);
    return row;
  }

  function applyChoice(key, value) {
    if (key === 'perfTier' && window.EibonPerf) {
      if (value === '') window.EibonPerf.setAuto(true);
      else {
        window.EibonPerf.setAuto(false);
        window.EibonPerf.setTier(value);
      }
    }
  }

  /* ---------------- 拖拽吸附 ---------------- */

  function makeDraggable(fab, sheet) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;
    let moved = false;

    const placeSheet = () => {
      const rect = fab.getBoundingClientRect();
      const sheetW = sheet.offsetWidth || 340;
      // 面板优先贴右，空间不足则贴左，始终不出屏
      const rightSide = rect.left + rect.width / 2 > window.innerWidth / 2;
      if (rightSide) {
        sheet.style.right = Math.max(8, window.innerWidth - rect.right) + 'px';
        sheet.style.left = 'auto';
      } else {
        sheet.style.left = Math.max(8, rect.left) + 'px';
        sheet.style.right = 'auto';
      }
      sheet.style.bottom = Math.max(8, window.innerHeight - rect.top + 8) + 'px';
    };

    const onDown = (ev) => {
      if (ev.target.closest('.eibon-mod-sheet')) return;
      const point = ev.touches ? ev.touches[0] : ev;
      dragging = true;
      moved = false;
      startX = point.clientX;
      startY = point.clientY;
      const rect = fab.getBoundingClientRect();
      originX = rect.left;
      originY = rect.top;
      fab.classList.add('is-dragging');
    };

    const onMove = (ev) => {
      if (!dragging) return;
      const point = ev.touches ? ev.touches[0] : ev;
      const dx = point.clientX - startX;
      const dy = point.clientY - startY;
      if (!moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        moved = true;
        // 首次真正拖动时把 fab 固定成 left/top 定位
        fab.style.left = originX + 'px';
        fab.style.top = originY + 'px';
        fab.style.right = 'auto';
        fab.style.bottom = 'auto';
      }
      if (!moved) return;
      ev.preventDefault();
      const size = fab.offsetWidth || 44;
      const x = Math.max(8, Math.min(window.innerWidth - size - 8, originX + dx));
      const y = Math.max(8, Math.min(window.innerHeight - (fab.offsetHeight || 44) - 8, originY + dy));
      fab.style.left = x + 'px';
      fab.style.top = y + 'px';
      placeSheet();
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove('is-dragging');
      if (!moved) {
        togglePanel();
        return;
      }
      // 吸附到最近左右边缘
      const rect = fab.getBoundingClientRect();
      const toLeft = rect.left + rect.width / 2 < window.innerWidth / 2;
      fab.style.left = toLeft ? '12px' : (window.innerWidth - rect.width - 12) + 'px';
      fab.style.top = Math.max(8, Math.min(window.innerHeight - rect.height - 8, rect.top)) + 'px';
      fab.style.right = 'auto';
      fab.style.bottom = 'auto';
      placeSheet();
    };

    fab.addEventListener('touchstart', onDown, { passive: true });
    fab.addEventListener('touchmove', onMove, { passive: false });
    fab.addEventListener('touchend', onUp);
    fab.addEventListener('mousedown', (ev) => {
      onDown(ev);
      const move = (e) => onMove(e);
      const up = () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
        onUp();
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });

    window.addEventListener('resize', placeSheet);
  }

  /* ---------------- 返回键 ---------------- */

  function handleBack() {
    if (textPanel && !textPanel.hidden) {
      textPanel.hidden = true;
      return 'handled';
    }
    if (panel && !panel.sheet.hidden) {
      closePanel();
      return 'handled';
    }
    return 'exit';
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    installPatches();
    readState();

    // 恢复性能档位
    if (window.EibonPerf) {
      if (state.perfTier) {
        window.EibonPerf.setAuto(false);
        window.EibonPerf.setTier(state.perfTier);
      } else {
        window.EibonPerf.setAuto(true);
      }
    }

    const attach = () => {
      if (!document.body) {
        setTimeout(attach, 120);
        return;
      }
      panel = buildPanel();
      requestAnimationFrame(loop);
    };
    attach();
  }

  window.EibonMod = {
    get state() { return { ...state }; },
    set(key, value) {
      if (key in DEFAULTS) {
        state[key] = value;
        persist();
      }
    },
    open: openPanel,
    close: closePanel,
    handleBack,
    onSaveFilePicked,
    toast
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
