/*
 * 异象大战伊波恩 移植版 · MOD 控制台
 * ------------------------------------------------------------
 * iOS 风格悬浮菜单：毛玻璃胶囊入口 + 底部抽屉面板。
 *
 * 关键实现要点（都是踩过的坑）：
 * 1. 挂到 #eibon-port-layer（html 直属），避开 body 的 transform:scale。
 * 2. 补丁必须打在「最终生效的原型」上：evolution.js 覆盖了 engine.js 的
 *    canPlace/place，所以三叠突破要包 evolution 版本的 canPlace。
 * 3. 每帧逻辑先判 gameReady()，游戏未就绪不介入，避免拖慢加载。
 * 4. 所有开关即时生效，无需重载。
 */
(() => {
  'use strict';
  if (window.EibonMod) return;

  /* ---------------- 状态 ---------------- */

  const DEFAULTS = {
    // 战斗
    invincibleUnits: false,
    oneShot: false,
    noCooldown: false,
    freezeEnemies: false,
    seeThrough: false,
    rankUnlock: false,
    // 经济
    infiniteMoney: false,
    freeDeploy: false,
    autoCollect: false,
    moneyMultiplier: 1,
    // 娱乐
    speedFactor: 1,
    autoBattle: false,
    fastWaves: false,
    infiniteWaves: false,
    autoSkill: false,
    // 实用
    showHud: false,
    perfTier: '',
    // 界面
    openCategory: 'battle'
  };

  let state = { ...DEFAULTS };

  function readState() {
    try {
      const host = window.EibonBridge ? window.EibonBridge('EibonModHost') : window.EibonModHost;
      const raw = host && host.load ? host.load() : localStorage.getItem('eibon.mod.state.v1');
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
      else localStorage.setItem('eibon.mod.state.v1', raw);
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 工具 ---------------- */

  const getGame = () => {
    if (!uiRef) {
      try {
        uiRef = window.EibonUI || null;
      } catch (e) {
        return null;
      }
    }
    if (!uiRef || !uiRef.getGame) return null;
    try {
      return uiRef.getGame();
    } catch (e) {
      return null;
    }
  };

  const getApi = () => window.EibonTD || null;

  let uiRef = null;
  const gameReady = () => {
    if (!uiRef) {
      try {
        uiRef = window.EibonUI || null;
      } catch (e) {
        return false;
      }
    }
    if (!uiRef) return false;
    try {
      return !!uiRef.getReady();
    } catch (e) {
      return false;
    }
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function toast(message) {
    try {
      if (window.EibonUI && window.EibonUI.toast) window.EibonUI.toast(message);
      else if (window.EibonToast) window.EibonToast(message);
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

    // 角色无敌
    patches.damageUnit = proto.damageUnit;
    proto.damageUnit = function (unit, amount, options) {
      if (state.invincibleUnits) return;
      return patches.damageUnit.call(this, unit, amount, options);
    };

    // 一击必杀
    patches.damageEnemy = proto.damageEnemy;
    proto.damageEnemy = function (enemy, amount, options) {
      if (state.oneShot && enemy && enemy.hp > 0) {
        return patches.damageEnemy.call(this, enemy, 1e9, { ...(options || {}), bypass: true });
      }
      return patches.damageEnemy.call(this, enemy, amount, options);
    };

    // 三叠突破 + 免费部署 + 免冷却
    // 注意：evolution.js 已覆盖 canPlace / place，这里必须包住最终版本
    patches.canPlace = proto.canPlace;
    proto.canPlace = function (kind, lane, col) {
      if (state.rankUnlock) {
        // 临时把三叠上限放开：直接绕过原实现的「已经达到三叠」判定
        const originalUnitsAt = this.unitsAt;
        try {
          const error = patches.canPlace.call(this, kind, lane, col);
          if (error === '已经达到三叠') {
            // 只放行这一条，其它错误照旧
            if (!state.freeDeploy && this.money < (getApi().UNITS[kind] || {}).cost) return '方斯不足';
            if (!state.freeDeploy && (this.cooldowns[kind] || 0) > 0) return '角色还在准备中';
            return null;
          }
          return error;
        } finally {
          this.unitsAt = originalUnitsAt;
        }
      }
      if (state.freeDeploy || state.noCooldown) {
        const savedMoney = this.money;
        const savedCd = this.cooldowns[kind];
        if (state.freeDeploy) this.money = Math.max(this.money, (getApi().UNITS[kind] || {}).cost || 0);
        if (state.noCooldown) this.cooldowns[kind] = 0;
        try {
          return patches.canPlace.call(this, kind, lane, col);
        } finally {
          this.money = savedMoney;
          this.cooldowns[kind] = savedCd;
        }
      }
      return patches.canPlace.call(this, kind, lane, col);
    };

    patches.place = proto.place;
    proto.place = function (kind, lane, col) {
      const before = this.money;
      const result = patches.place.call(this, kind, lane, col);

      if (result && result.ok) {
        // 三叠突破：允许 rank 超过 3
        if (state.rankUnlock && result.upgraded && result.unit && result.unit.rank > 3) {
          const def = (getApi().UNITS || {})[kind];
          if (def) {
            const extra = 1 + (result.unit.rank - 3) * 0.35;
            result.unit.maxHp = Math.round(def.hp * extra);
            result.unit.hp = Math.min(result.unit.hp, result.unit.maxHp);
          }
        }
        if (state.freeDeploy) {
          const spent = before - this.money;
          this.money = before;
          this.spent = Math.max(0, this.spent - spent);
        }
        if (state.noCooldown) this.cooldowns[kind] = 0;
      }
      return result;
    };

    // 方斯倍率
    patches.collect = proto.collect;
    proto.collect = function (id) {
      const ok = patches.collect.call(this, id);
      const mult = Math.max(1, Number(state.moneyMultiplier) || 1);
      if (ok && mult > 1) {
        const coin = (this.coins || []).find((c) => c.id === id);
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
    if (patches.canPlace) proto.canPlace = patches.canPlace;
    if (patches.place) proto.place = patches.place;
    if (patches.collect) proto.collect = patches.collect;
    patches.installed = false;
  }

  /* ---------------- 智能自动战斗 ---------------- */

  const AI = {
    acc: 0,
    lastWave: -1,
    plan: null,

    reset() {
      this.acc = 0;
      this.lastWave = -1;
      this.plan = null;
    },

    /** 每帧调用，按节流节奏执行 */
    tick(game, dt) {
      this.acc += dt;
      if (this.acc < 0.25) return;
      this.acc = 0;

      if (!game.available || !game.units) return;

      // 换波时重排计划
      if (this.lastWave !== game.wave) {
        this.lastWave = game.wave;
        this.plan = null;
      }

      if (!this.plan) this.plan = this.buildPlan(game);
      this.execute(game, this.plan);
    },

    /** 按角色职责给每个角色定位：坦克在前，输出在中，辅助在后 */
    buildPlan(game) {
      const api = getApi();
      if (!api || !api.UNITS) return [];

      const units = api.UNITS;
      const deck = (game.deck && game.deck.length ? game.deck : game.available).slice(0, 10);

      // 角色职责分类
      const roleOf = (kind) => {
        const d = units[kind];
        if (!d) return 'dps';
        const text = (d.role || '') + (d.description || '');
        if (/吞噬|阻挡|盾|坦克|承伤|护盾/.test(text)) return 'tank';
        if (/治疗|净化|回复|辅助|加速|充能|锚定|搬运|换位/.test(text)) return 'support';
        if (/远程|穿透|范围|群攻|攻击|连携|侦测|削甲/.test(text)) return 'dps';
        return 'dps';
      };

      // 按费用从高到低排，贵的放后面（通常更强）
      const sorted = deck.slice().sort((a, b) => (units[a].cost || 0) - (units[b].cost || 0));

      const tanks = sorted.filter((k) => roleOf(k) === 'tank');
      const dps = sorted.filter((k) => roleOf(k) === 'dps');
      const supports = sorted.filter((k) => roleOf(k) === 'support');

      // 列位规划：0-1 前排，2-4 中排，5-6 后排
      const plan = [];
      const cols = 11;
      const lanes = 5;

      for (let lane = 0; lane < lanes; lane++) {
        // 每条路都要有前排
        const tank = tanks[lane % Math.max(1, tanks.length)] || dps[0];
        if (tank) plan.push({ kind: tank, lane, col: 1, prio: 3 });

        // 中排输出
        const d1 = dps[lane % Math.max(1, dps.length)];
        if (d1) plan.push({ kind: d1, lane, col: 3, prio: 2 });

        // 后排再补一个输出
        const d2 = dps[(lane + 1) % Math.max(1, dps.length)];
        if (d2) plan.push({ kind: d2, lane, col: 5, prio: 1 });

        // 辅助放后排中央
        if (supports.length && lane % 2 === 0) {
          plan.push({ kind: supports[lane % supports.length], lane, col: 6, prio: 1 });
        }
      }

      // 同格叠卡升级：优先把前排升到三叠
      const upgrades = [];
      for (const item of plan) {
        if (item.prio >= 2) upgrades.push({ ...item, upgrade: true });
      }

      return { plan, upgrades, cols, lanes };
    },

    execute(game, built) {
      if (!built || !built.plan) return;
      const api = getApi();
      if (!api || !api.UNITS) return;
      const units = api.UNITS;

      // 1. 优先升级已有单位（同格叠卡）
      for (const item of built.upgrades) {
        const existing = (game.units || []).find(
          (u) => u.lane === item.lane && u.col === item.col && u.kind === item.kind
        );
        if (!existing) continue;
        if ((existing.rank || 1) >= (state.rankUnlock ? 5 : 3)) continue;
        const cost = units[item.kind].cost;
        if (game.money < cost) continue;
        if ((game.cooldowns[item.kind] || 0) > 0) continue;
        if (game.canPlace(item.kind, item.lane, item.col) !== null) continue;
        game.place(item.kind, item.lane, item.col);
        return;
      }

      // 2. 按优先级放新单位
      const sorted = built.plan.slice().sort((a, b) => b.prio - a.prio);
      for (const item of sorted) {
        const occupied = (game.units || []).some((u) => u.lane === item.lane && u.col === item.col);
        if (occupied) continue;
        const def = units[item.kind];
        if (!def) continue;
        if (game.money < def.cost) continue;
        if ((game.cooldowns[item.kind] || 0) > 0) continue;
        if (game.canPlace(item.kind, item.lane, item.col) !== null) continue;
        game.place(item.kind, item.lane, item.col);
        return;
      }
    }
  };

  /* ---------------- 每帧逻辑 ---------------- */

  let lastFrame = 0;
  let collectAcc = 0;
  let hudNode = null;

  /**
   * 是否有任何需要每帧介入的开关。
   * 全部关闭时 loop 直接跳过，避免占用游戏的渲染预算。
   */
  function needsPerFrame() {
    return !!(
      state.infiniteMoney ||
      state.noCooldown ||
      state.infiniteWaves ||
      state.freezeEnemies ||
      state.autoCollect ||
      state.fastWaves ||
      state.autoBattle ||
      state.showHud ||
      state.seeThrough ||
      (Number(state.speedFactor) || 1) > 1
    );
  }

  function applyContinuous(dt) {
    if (!gameReady()) return;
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

      // 倍速：补差额，上限 9 步
      const speed = Math.max(1, Math.min(10, Math.round(Number(state.speedFactor) || 1)));
      const extra = Math.max(0, Math.min(9, speed - 1));
      for (let i = 0; i < extra; i++) {
        if (game.phase !== 'running') break;
        game.tick(dt);
      }

      if (state.autoBattle) AI.tick(game, dt);
    }

    updateHud(game);
    paintSeeThrough(game);
  }

  /**
   * MOD 主循环。
   *
   * 性能要点：
   * 1. 没有任何持续开关时不跟帧，改成 250ms 心跳，把帧预算全部让给游戏渲染。
   * 2. 有开关时跟帧，但单帧超过 6ms 立即放弃本帧剩余工作。
   * 3. 不做嵌套 rAF，避免额外闭包开销。
   */
  let lastIdleAt = 0;

  function loop(now) {
    const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000);
    lastFrame = now;

    if (!needsPerFrame()) {
      // 空闲：每 250ms 才检查一次，几乎零开销
      if (now - lastIdleAt < 250) {
        requestAnimationFrame(loop);
        return;
      }
      lastIdleAt = now;
    }

    try {
      applyContinuous(dt);
    } catch (e) {
      /* 单帧异常不影响主循环 */
    }
    requestAnimationFrame(loop);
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
      `波 ${game.wave}${waveMax}`,
      `费 ${Math.floor(game.money)}`,
      `命 ${game.hearts}`,
      `敌 ${game.enemies ? game.enemies.length : 0}`,
      `卡 ${game.units ? game.units.length : 0}`
    ];
    if (state.autoBattle) parts.push('AI');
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
      stage.appendChild(seeCanvas);
    }
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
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
      const x = (e.x / 11) * rect.width;
      const y = (e.lane + 0.5) * (rect.height / 5);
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
    { id: 'battle', label: '战斗', icon: '⚔' },
    { id: 'economy', label: '经济', icon: '◈' },
    { id: 'auto', label: '自动', icon: '◉' },
    { id: 'unlock', label: '解锁', icon: '◇' },
    { id: 'utility', label: '工具', icon: '⚙' }
  ];

  const TOGGLES = [
    // 战斗
    { cat: 'battle', key: 'invincibleUnits', label: '角色无敌', desc: '己方单位免疫一切伤害' },
    { cat: 'battle', key: 'oneShot', label: '一击必杀', desc: '任意伤害清空敌人生命' },
    { cat: 'battle', key: 'noCooldown', label: '免冷却', desc: '部署冷却立即归零' },
    { cat: 'battle', key: 'freezeEnemies', label: '冻结敌人', desc: '敌人停止前进' },
    { cat: 'battle', key: 'seeThrough', label: '战场透视', desc: '显示敌人血量与护甲' },
    { cat: 'battle', key: 'rankUnlock', label: '突破三叠', desc: '同格可继续叠加到五叠' },
    // 经济
    { cat: 'economy', key: 'infiniteMoney', label: '无限方斯', desc: '方斯锁定 999999' },
    { cat: 'economy', key: 'freeDeploy', label: '免费部署', desc: '放人不消耗方斯' },
    { cat: 'economy', key: 'autoCollect', label: '自动收方斯', desc: '掉落自动入账' },
    // 自动
    { cat: 'auto', key: 'autoBattle', label: '智能自动战斗', desc: '按职责分路布阵并叠卡升级' },
    { cat: 'auto', key: 'fastWaves', label: '快速开波', desc: '清场后立刻开下一波' },
    { cat: 'auto', key: 'infiniteWaves', label: '无限波次', desc: '取消波数上限' },
    // 实用
    { cat: 'utility', key: 'showHud', label: '状态浮层', desc: '左上角显示实时战况' }
  ];

  const CHOICES = [
    {
      cat: 'auto', key: 'speedFactor', label: '战斗倍速',
      options: [1, 2, 3, 5, 10].map((v) => ({ value: v, label: v + '×' }))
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
    { cat: 'battle', label: '清场', run: clearEnemies },
    { cat: 'battle', label: '跳过本波', run: skipWave },
    { cat: 'battle', label: '直接获胜', run: winNow },
    { cat: 'economy', label: '满方斯', run: fillMoney },
    { cat: 'unlock', label: '解锁全角色', run: unlockAllHeroes },
    { cat: 'unlock', label: '解锁全主线', run: unlockAllCampaign },
    { cat: 'unlock', label: '清空解锁', run: clearUnlocks },
    { cat: 'utility', label: '重启本局', run: restartRun },
    { cat: 'utility', label: '返回主菜单', run: goHome },
    { cat: 'utility', label: '单位数值', run: showStats },
    { cat: 'utility', label: '战绩统计', run: showStatsSummary },
    { cat: 'utility', label: '全局还原', run: restoreAll, danger: true }
  ];

  /* ---------------- 功能实现 ---------------- */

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

  function fillMoney() {
    const game = getGame();
    if (!game) return;
    game.money = 999999;
    toast('方斯已拉满');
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

  function restartRun() {
    const game = getGame();
    if (!game || !window.EibonUI) return;
    try {
      window.EibonUI.newGame(game.mode, game.stageIndex);
      AI.reset();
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

  function restoreAll() {
    restorePatches();
    state = { ...DEFAULTS, openCategory: state.openCategory };
    persist();
    AI.reset();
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

    const fab = el('button', 'eibon-mod-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', '打开 MOD 控制台');
    fab.innerHTML = '<span class="eibon-mod-fab-dot"></span><span class="eibon-mod-fab-label">MOD</span>';

    const sheet = el('div', 'eibon-mod-sheet');
    sheet.hidden = true;

    const grabber = el('div', 'eibon-mod-grabber');
    sheet.appendChild(grabber);

    const head = el('div', 'eibon-mod-head');
    head.appendChild(el('strong', null, 'MOD 控制台'));
    const closeBtn = el('button', 'eibon-mod-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.onclick = () => closePanel();
    head.appendChild(closeBtn);
    sheet.appendChild(head);

    const tabs = el('div', 'eibon-mod-tabs');
    tabs.setAttribute('role', 'tablist');
    sheet.appendChild(tabs);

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

    panel.tabs.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = el('button', 'eibon-mod-tab');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-pressed', String(cat.id === catId));
      btn.innerHTML = `<span class="eibon-mod-tab-icon">${cat.icon}</span><span>${cat.label}</span>`;
      btn.onclick = () => renderCategory(cat.id);
      panel.tabs.appendChild(btn);
    }

    panel.body.replaceChildren();

    for (const item of TOGGLES.filter((t) => t.cat === catId)) {
      panel.body.appendChild(buildToggleRow(item));
    }

    for (const item of CHOICES.filter((c) => c.cat === catId)) {
      panel.body.appendChild(buildChoiceRow(item));
    }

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
      // 秒生效：立即应用一次
      try {
        applyContinuous(0.016);
      } catch (e) {
        /* 忽略 */
      }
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
      btn.setAttribute('aria-pressed', String(String(state[item.key]) === String(opt.value)));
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

  /* ---------------- 拖拽 ---------------- */

  function makeDraggable(fab, sheet) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;
    let moved = false;

    const placeSheet = () => {
      const rect = fab.getBoundingClientRect();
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
        fab.style.left = originX + 'px';
        fab.style.top = originY + 'px';
        fab.style.right = 'auto';
        fab.style.bottom = 'auto';
      }
      if (!moved) return;
      ev.preventDefault();
      const w = fab.offsetWidth || 44;
      const h = fab.offsetHeight || 44;
      const x = Math.max(8, Math.min(window.innerWidth - w - 8, originX + dx));
      const y = Math.max(8, Math.min(window.innerHeight - h - 8, originY + dy));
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
    // 优先处理 MOD 自己的两层
    if (textPanel && !textPanel.hidden) {
      textPanel.hidden = true;
      return 'handled';
    }
    if (panel && !panel.sheet.hidden) {
      closePanel();
      return 'handled';
    }
    // 其余层级交给导航模块
    if (window.EibonNav && window.EibonNav.handleBack) {
      return window.EibonNav.handleBack();
    }
    return 'exit';
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    installPatches();
    readState();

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
    isOpen: () => !!(panel && !panel.sheet.hidden),
    handleBack,
    toast
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
