/*
 * 异象大战伊波恩 · 非官方手机移植版 MOD 运行时
 * ------------------------------------------------------------
 * 重要结构说明：
 * 游戏在手机上由 index.html 承载一个旋转 90° 的 iframe，真正的游戏文档是 play.html。
 * 因此本脚本必须运行在 iframe 内部（已由 play.html 引入），才能拿到 EibonTD / EibonUI。
 *
 * 设计原则：
 * 1. 复用游戏自身的 DOM 结构与 CSS 类（overlay / centered-overlay / settings-panel /
 *    setting-row / toggle-button / close-button / eyebrow），外观与原生设置面板一致。
 * 2. 通过 window.EibonUI.getGame() 取真实 Game 实例，配合原型方法补丁实现功能，
 *    不修改游戏源码逻辑。
 * 3. 开关状态写 Android 原生 SharedPreferences（EibonModHost），浏览器调试回退 localStorage，
 *    与游戏存档完全隔离。
 */
(() => {
  'use strict';
  if (window.EibonMod) return;

  const MOD_KEY = 'eibon.mod.state.v1';

  const DEFAULTS = {
    infiniteMoney: false,
    keepHearts: false,
    invincibleUnits: false,
    oneShot: false,
    noCooldown: false,
    autoCollect: false,
    fastWaves: false,
    freezeEnemies: false,
    freeDeploy: false,
    speedFactor: 1,
    showHud: false
  };

  let state = { ...DEFAULTS };

  function readState() {
    try {
      const host = window.EibonModHost;
      const raw = host && host.load ? host.load() : localStorage.getItem(MOD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const key of Object.keys(DEFAULTS)) {
          if (key in parsed) state[key] = parsed[key];
        }
      }
    } catch (e) {
      /* 读取失败保持默认值 */
    }
  }

  function persist() {
    const raw = JSON.stringify(state);
    try {
      const host = window.EibonModHost;
      if (host && host.save) host.save(raw);
      else localStorage.setItem(MOD_KEY, raw);
    } catch (e) {
      /* 忽略持久化失败 */
    }
  }

  const getGame = () => {
    try {
      return window.EibonUI && window.EibonUI.getGame ? window.EibonUI.getGame() : null;
    } catch (e) {
      return null;
    }
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function toast(message) {
    try {
      if (window.EibonUI && window.EibonUI.toast) window.EibonUI.toast(message);
    } catch (e) {
      /* 静默 */
    }
  }

  /* ---------------- 原型补丁 ---------------- */

  let patched = false;

  function installPatches() {
    if (patched) return;
    const api = window.EibonTD;
    if (!api || !api.Game) return;
    const proto = api.Game.prototype;

    // 角色无敌
    const originalDamageUnit = proto.damageUnit;
    proto.damageUnit = function (unit, amount, options) {
      if (state.invincibleUnits) return;
      return originalDamageUnit.call(this, unit, amount, options);
    };

    // 一击必杀
    const originalDamageEnemy = proto.damageEnemy;
    proto.damageEnemy = function (enemy, amount, options) {
      if (state.oneShot && enemy && enemy.hp > 0) {
        return originalDamageEnemy.call(this, enemy, 1e9, { ...(options || {}), bypass: true });
      }
      return originalDamageEnemy.call(this, enemy, amount, options);
    };

    // 免费部署：放人后把扣掉的钱补回去
    const originalPlace = proto.place;
    proto.place = function (kind, lane, col) {
      const before = this.money;
      const result = originalPlace.call(this, kind, lane, col);
      if (state.freeDeploy && result && result.ok) {
        const spentNow = before - this.money;
        this.money = before;
        this.spent = Math.max(0, this.spent - spentNow);
      }
      return result;
    };

    patched = true;
  }

  /* ---------------- 每帧应用 ---------------- */

  let lastFrame = 0;
  let collectAcc = 0;

  function applyContinuous(dt) {
    const game = getGame();
    if (!game) return;

    if (game.phase === 'running') {
      if (state.infiniteMoney) game.money = Math.max(game.money, 999999);
      if (state.keepHearts) game.hearts = Math.max(game.hearts, 3);
      if (state.noCooldown && game.cooldowns) {
        for (const key of Object.keys(game.cooldowns)) game.cooldowns[key] = 0;
      }

      if (state.freezeEnemies && game.enemies) {
        for (const enemy of game.enemies) {
          if (enemy._modSpeed === undefined) enemy._modSpeed = enemy.speed;
          enemy.speed = 0;
        }
      } else if (game.enemies) {
        for (const enemy of game.enemies) {
          if (enemy._modSpeed !== undefined) {
            enemy.speed = enemy._modSpeed;
            enemy._modSpeed = undefined;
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

      // 额外推进模拟步数实现倍速（游戏自身每帧只跑 1~2 步）
      const extra = Math.max(0, Math.round(state.speedFactor) - 1);
      for (let i = 0; i < extra; i++) {
        if (game.phase !== 'running') break;
        game.tick(dt);
      }
    }

    updateHud(game);
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000);
    lastFrame = now;
    try {
      applyContinuous(dt);
    } catch (e) {
      /* 单帧异常不影响游戏主循环 */
    }
    requestAnimationFrame(loop);
  }

  /* ---------------- 状态浮层 ---------------- */

  let hud = null;

  function updateHud(game) {
    if (!state.showHud) {
      if (hud) hud.hidden = true;
      return;
    }
    if (!hud) {
      hud = el('div', 'eibon-mod-hud');
      document.body.appendChild(hud);
    }
    hud.hidden = false;
    const waveMax = game.maxWaves && Number.isFinite(game.maxWaves) ? '/' + game.maxWaves : '';
    hud.textContent =
      `波次 ${game.wave}${waveMax} · 方斯 ${Math.floor(game.money)} · 生命 ${game.hearts}` +
      ` · 敌人 ${game.enemies ? game.enemies.length : 0}` +
      ` · 角色 ${game.units ? game.units.length : 0} · ${state.speedFactor}×`;
  }

  /* ---------------- MOD 面板 ---------------- */

  const TOGGLES = [
    ['infiniteMoney', '无限方斯', '方斯始终保持在 999999'],
    ['keepHearts', '生命不减', '店铺生命锁定为 3'],
    ['invincibleUnits', '角色无敌', '己方单位免疫一切伤害'],
    ['oneShot', '一击必杀', '任意伤害直接清空敌人生命'],
    ['noCooldown', '技能免冷却', '所有角色冷却归零'],
    ['autoCollect', '自动收方斯', '掉落方斯自动入账'],
    ['fastWaves', '快速开波', '清场后立刻开始下一波'],
    ['freezeEnemies', '冻结敌人', '敌人停止向前移动'],
    ['freeDeploy', '免费部署', '放置角色不消耗方斯'],
    ['showHud', '状态浮层', '左上角显示实时战况']
  ];

  let panel = null;
  let pausedByMod = false;

  function buildPanel() {
    const overlay = el('div', 'overlay centered-overlay eibon-mod-overlay');
    overlay.id = 'eibon-mod-panel';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'eibon-mod-title');

    const box = el('div', 'settings-panel eibon-mod-settings');
    overlay.appendChild(box);

    const close = el('button', 'close-button');
    close.setAttribute('aria-label', '关闭 MOD 菜单');
    close.innerHTML = '<img src="assets/ui-icons/close.svg" alt="">';
    close.onclick = () => closePanel();
    box.appendChild(close);

    box.appendChild(el('p', 'eyebrow', 'EIBON / MOD CONSOLE'));
    const title = el('h2', null, 'MOD 菜单');
    title.id = 'eibon-mod-title';
    box.appendChild(title);

    box.appendChild(el('p', 'eibon-mod-badge',
      '玩家自制非官方移植版 · 与原作者枝散お无关 · 功能仅在本机生效'));

    for (const [key, label, desc] of TOGGLES) {
      const row = el('div', 'setting-row');
      const info = el('div');
      info.appendChild(el('strong', null, label));
      info.appendChild(el('small', null, desc));
      row.appendChild(info);

      const button = el('button', 'toggle-button', state[key] ? '开启' : '关闭');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(!!state[key]));
      button.onclick = () => {
        state[key] = !state[key];
        button.setAttribute('aria-pressed', String(state[key]));
        button.textContent = state[key] ? '开启' : '关闭';
        persist();
      };
      row.appendChild(button);
      box.appendChild(row);
    }

    // 战斗倍速
    const speedRow = el('div', 'setting-row');
    const speedInfo = el('div');
    speedInfo.appendChild(el('strong', null, '战斗倍速'));
    const speedValue = el('small', null, `当前 ${state.speedFactor}×`);
    speedInfo.appendChild(speedValue);
    speedRow.appendChild(speedInfo);

    const speedWrap = el('div', 'eibon-mod-speeds');
    for (const factor of [1, 2, 3, 5, 10]) {
      const button = el('button', 'toggle-button', factor + '×');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(state.speedFactor === factor));
      button.onclick = () => {
        state.speedFactor = factor;
        persist();
        speedValue.textContent = `当前 ${factor}×`;
        for (const other of speedWrap.children) {
          other.setAttribute('aria-pressed', String(other === button));
        }
      };
      speedWrap.appendChild(button);
    }
    speedRow.appendChild(speedWrap);
    box.appendChild(speedRow);

    // 一键操作
    const actions = el('div', 'eibon-mod-actions');
    for (const label of ['解锁全部角色', '解锁全部主线', '立即清场', '重置 MOD 设置']) {
      const button = el('button', 'toggle-button', label);
      button.type = 'button';
      button.onclick = () => runAction(label);
      actions.appendChild(button);
    }
    box.appendChild(actions);

    const note = el('p', null,
      'MOD 不联网、不上传存档，开关状态独立保存，不影响游戏原有进度与排名。');
    note.id = 'eibon-mod-note';
    note.setAttribute('role', 'status');
    box.appendChild(note);

    document.body.appendChild(overlay);
    return overlay;
  }

  function runAction(label) {
    const game = getGame();
    if (label === '解锁全部角色') {
      try {
        localStorage.setItem('eibon.demo.v1', JSON.stringify({ unlockCampaign: true }));
      } catch (e) { /* 忽略 */ }
      toast('已解锁全部角色，正在重新载入…');
      setTimeout(() => location.reload(), 700);
      return;
    }
    if (label === '解锁全部主线') {
      try {
        localStorage.setItem('eibon.campaign.v2', JSON.stringify({ cleared: 15 }));
        localStorage.setItem('eibon.campaign.v1', JSON.stringify({ cleared: 15 }));
      } catch (e) { /* 忽略 */ }
      toast('主线进度已设为全通关，正在重新载入…');
      setTimeout(() => location.reload(), 700);
      return;
    }
    if (label === '立即清场') {
      if (!game || !game.enemies) return;
      let cleared = 0;
      for (const enemy of [...game.enemies]) {
        if (enemy.hp > 0) {
          game.damageEnemy(enemy, 1e9, { bypass: true });
          cleared++;
        }
      }
      toast(`已清除 ${cleared} 个敌人`);
      return;
    }
    if (label === '重置 MOD 设置') {
      state = { ...DEFAULTS };
      persist();
      closePanel();
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      panel = null;
      toast('MOD 设置已重置');
    }
  }

  function openPanel() {
    if (!panel) panel = buildPanel();
    panel.hidden = false;
    const game = getGame();
    if (game && game.phase === 'running') {
      game.pause();
      pausedByMod = true;
    }
  }

  function closePanel() {
    if (panel) panel.hidden = true;
    const game = getGame();
    if (pausedByMod && game && game.phase === 'paused') game.pause();
    pausedByMod = false;
  }

  /* ---------------- 挂进原生设置面板 ---------------- */

  let entry = null;

  function ensureSettingsEntry() {
    const settingsPanel = document.querySelector('#settings .settings-panel');
    if (!settingsPanel) return false;

    if (entry && entry.parentNode) entry.parentNode.removeChild(entry);

    entry = el('div', 'setting-row eibon-mod-entry');
    const info = el('div');
    info.appendChild(el('strong', null, 'MOD 菜单'));
    info.appendChild(el('small', null, '非官方移植版附加功能'));
    entry.appendChild(info);

    const button = el('button', 'toggle-button', '打开');
    button.type = 'button';
    button.onclick = () => openPanel();
    entry.appendChild(button);

    const note = settingsPanel.querySelector('#settings-note');
    if (note && note.parentNode === settingsPanel) settingsPanel.insertBefore(entry, note);
    else settingsPanel.appendChild(entry);
    return true;
  }

  function ensureNotices() {
    const footer = document.querySelector('#menu .menu-footer');
    if (footer && !footer.querySelector('.eibon-mod-disclaimer')) {
      const tag = el('span', 'eibon-mod-disclaimer', '手机移植版 · 非官方');
      footer.insertBefore(tag, footer.firstChild);
    }
    const settingsPanel = document.querySelector('#settings .settings-panel');
    if (settingsPanel && !settingsPanel.querySelector('.eibon-mod-notice')) {
      const notice = el('p', 'eibon-mod-notice',
        '当前为玩家自制非官方移植版，与原作者枝散お无关，素材版权归原作者所有。');
      notice.id = 'eibon-mod-notice';
      const note = settingsPanel.querySelector('#settings-note');
      if (note && note.parentNode === settingsPanel) settingsPanel.insertBefore(notice, note);
      else settingsPanel.appendChild(notice);
    }
  }

  function handleBack() {
    if (panel && !panel.hidden) {
      closePanel();
      return 'handled';
    }
    return 'exit';
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    installPatches();
    readState();

    const attach = () => {
      if (!document.querySelector('#settings .settings-panel')) {
        setTimeout(attach, 200);
        return;
      }
      ensureSettingsEntry();
      ensureNotices();
      requestAnimationFrame(loop);
    };
    attach();

    // 游戏可能在运行中重建面板，定期兜底
    setInterval(() => {
      if (!document.querySelector('.eibon-mod-entry')) ensureSettingsEntry();
      ensureNotices();
    }, 2000);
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
    handleBack
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
