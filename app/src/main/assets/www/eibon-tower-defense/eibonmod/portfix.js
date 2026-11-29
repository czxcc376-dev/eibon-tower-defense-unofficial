/*
 * 移植层稳健性补丁，运行在 play.html（游戏文档）内。
 *
 * 1. 隐藏离线不可用的「游玩名册」入口
 * 2. 触屏撤回模式下高亮当前格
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

  /* ---------------- 2. 触屏撤回高亮 ---------------- */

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

    // 防自触发：节流到下一帧，避免 observer 递归占满主线程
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

    installTouchPreview();
  }

  window.EibonPortFix = { hideLedger };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
