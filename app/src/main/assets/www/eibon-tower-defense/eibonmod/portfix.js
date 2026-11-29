/*
 * 移植层稳健性补丁，运行在 play.html（游戏文档）内。
 *
 * 1. 隐藏离线不可用的「游玩名册」入口
 * 2. 进入战斗前自动加密备份存档（走新的 EibonSave 接口）
 * 3. 触屏撤回模式下高亮当前格
 */
(() => {
  'use strict';
  if (window.EibonPortFix) return;

  const SAVE_KEYS = ['eibon.meta.v1', 'eibon.campaign.v2', 'eibon.deck.v1'];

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

  /* ---------------- 2. 自动加密备份 ---------------- */

  let lastBackupAt = 0;

  function backupSaves(force) {
    const now = Date.now();
    if (!force && now - lastBackupAt < 30000) return;

    const data = {};
    let hasAny = false;
    for (const key of SAVE_KEYS) {
      try {
        const value = localStorage.getItem(key);
        data[key] = value;
        if (value) hasAny = true;
      } catch (e) {
        data[key] = null;
      }
    }
    if (!hasAny) return;

    const host = window.EibonBridge ? window.EibonBridge('EibonSave') : window.EibonSave;
    if (!host || !host.exportEncrypted || !host.saveToFile) return;

    try {
      const payload = JSON.stringify({
        app: 'eibon-port',
        version: 1,
        auto: true,
        savedAt: now,
        data
      });
      const encrypted = host.exportEncrypted(payload);
      if (!encrypted) return;
      const path = host.saveToFile(encrypted);
      if (path) lastBackupAt = now;
    } catch (e) {
      /* 备份失败不影响游戏 */
    }
  }

  function watchBattleStart() {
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
    }, 2000);
  }

  /* ---------------- 3. 触屏撤回高亮 ---------------- */

  let highlight = null;

  function ensureHighlight() {
    if (highlight) return highlight;
    highlight = document.createElement('div');
    highlight.className = 'eibon-touch-highlight';
    highlight.hidden = true;
    (window.EibonPortLayer || document.body).appendChild(highlight);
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
        if (!btn) return false;
        return btn.getAttribute('aria-pressed') === 'true' || btn.classList.contains('active');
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
    // 同样防自触发：hideLedger 会改样式，节流到下一帧执行
    let ledgerScheduled = false;
    const observer = new MutationObserver(() => {
      if (ledgerScheduled) return;
      ledgerScheduled = true;
      requestAnimationFrame(() => {
        ledgerScheduled = false;
        hideLedger();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    watchBattleStart();
    installTouchPreview();

    // 启动时本地为空但有备份，提示恢复
    setTimeout(() => {
      try {
        const host = window.EibonBridge ? window.EibonBridge('EibonSave') : window.EibonSave;
        if (!host || !host.hasInternal || !host.hasInternal()) return;
        const hasLocal = SAVE_KEYS.some((k) => localStorage.getItem(k));
        if (hasLocal) return;

        const ok = window.confirm('检测到加密存档备份，是否恢复？');
        if (!ok) return;

        const raw = host.readInternal ? host.readInternal() : '';
        const plain = raw && host.importEncrypted ? host.importEncrypted(raw) : '';
        if (!plain) {
          window.alert('备份解密失败：文件损坏或来自其他设备。');
          return;
        }
        const parsed = JSON.parse(plain);
        const data = parsed.data || parsed;
        let applied = 0;
        for (const key of SAVE_KEYS) {
          if (data[key]) {
            localStorage.setItem(key, data[key]);
            applied++;
          }
        }
        if (applied) location.reload();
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
