/*
 * 移植层稳健性补丁，运行在 play.html（游戏文档）内。
 *
 * 1. 隐藏离线不可用的「游玩名册」入口
 * 2. 进入战斗前自动备份存档
 * 3. 触屏撤回模式下高亮当前格
 */
(() => {
  'use strict';
  if (window.EibonPortFix) return;

  /* ---------------- 1. 离线名册 ---------------- */

  function hideLedger() {
    const entry = document.getElementById('player-ledger-button');
    if (entry) {
      entry.hidden = true;
      entry.setAttribute('aria-hidden', 'true');
      entry.style.display = 'none';
    }
    const scene = document.getElementById('player-ledger');
    if (scene && !scene.hidden) scene.hidden = true;
  }

  /* ---------------- 2. 存档自动备份 ---------------- */

  const SAVE_KEYS = ['eibon.meta.v1', 'eibon.campaign.v2', 'eibon.deck.v1'];
  let lastBackupAt = 0;

  function backupSaves(force) {
    const now = Date.now();
    if (!force && now - lastBackupAt < 20000) return;
    lastBackupAt = now;

    const data = {};
    for (const key of SAVE_KEYS) {
      try {
        data[key] = localStorage.getItem(key);
      } catch (e) {
        data[key] = null;
      }
    }
    if (!Object.values(data).some((v) => v)) return;

    const payload = JSON.stringify({ version: 1, savedAt: now, data }, null, 2);
    try {
      const host = window.EibonSave;
      if (host && host.write) host.write(payload);
    } catch (e) {
      /* 无原生桥时忽略 */
    }
  }

  function watchBattleStart() {
    // 用 MutationObserver 观察战斗界面出现，而不是轮询
    const target = document.querySelector('.game-shell');
    if (!target) return;
    let wasRunning = false;
    setInterval(() => {
      try {
        const game = window.EibonUI && window.EibonUI.getGame ? window.EibonUI.getGame() : null;
        const running = !!(game && game.phase === 'running');
        if (running && !wasRunning) backupSaves(true);
        wasRunning = running;
      } catch (e) {
        /* 忽略 */
      }
    }, 1500);
  }

  /* ---------------- 3. 触屏撤回高亮 ---------------- */

  let highlight = null;

  function ensureHighlight() {
    if (highlight) return highlight;
    highlight = document.createElement('div');
    highlight.className = 'eibon-touch-highlight';
    highlight.hidden = true;
    document.body.appendChild(highlight);
    return highlight;
  }

  function paintHighlight(x, y, size) {
    const node = ensureHighlight();
    node.hidden = false;
    node.style.left = (x - size / 2) + 'px';
    node.style.top = (y - size / 2) + 'px';
    node.style.width = size + 'px';
    node.style.height = size + 'px';
  }

  function hideHighlight() {
    if (highlight) highlight.hidden = true;
  }

  function installTouchPreview() {
    const canvas = document.getElementById('game');
    if (!canvas) return;

    let active = false;

    const isShovelMode = () => {
      try {
        const btn = document.getElementById('shovel-button');
        return btn ? btn.getAttribute('aria-pressed') === 'true' || btn.classList.contains('active') : false;
      } catch (e) {
        return false;
      }
    };

    canvas.addEventListener('touchstart', (ev) => {
      if (!isShovelMode()) return;
      active = true;
      const t = ev.touches[0];
      paintHighlight(t.clientX, t.clientY, 54);
    }, { passive: true });

    canvas.addEventListener('touchmove', (ev) => {
      if (!active) return;
      const t = ev.touches[0];
      paintHighlight(t.clientX, t.clientY, 54);
    }, { passive: true });

    canvas.addEventListener('touchend', () => {
      active = false;
      hideHighlight();
    }, { passive: true });

    canvas.addEventListener('touchcancel', () => {
      active = false;
      hideHighlight();
    }, { passive: true });
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    hideLedger();
    // 名册脚本可能在之后才插入，用 observer 兜底
    const observer = new MutationObserver(hideLedger);
    observer.observe(document.body, { childList: true, subtree: true });

    watchBattleStart();
    installTouchPreview();

    // 启动时若有备份但本地为空，提示恢复
    setTimeout(() => {
      try {
        const host = window.EibonSave;
        if (!host || !host.exists) return;
        const hasLocal = SAVE_KEYS.some((k) => localStorage.getItem(k));
        if (!hasLocal && host.exists()) {
          const ok = window.confirm('检测到本地存档备份，是否恢复？');
          if (ok) {
            const raw = host.read();
            if (raw) {
              const parsed = JSON.parse(raw);
              const data = parsed.data || parsed;
              for (const k of Object.keys(data)) {
                if (data[k] != null) localStorage.setItem(k, data[k]);
              }
              location.reload();
            }
          }
        }
      } catch (e) {
        /* 忽略 */
      }
    }, 2500);
  }

  window.EibonPortFix = { backupSaves, hideLedger };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
