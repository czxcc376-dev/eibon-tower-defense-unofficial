/*
 * 移动端触控手感优化。
 *
 * 1. 消除 300ms 点击延迟与双击缩放
 * 2. 禁用长按选中、文本选择、图片拖拽
 * 3. 消除滚动回弹与过度滚动
 * 4. 给所有可点元素加按下反馈
 * 5. 阻止双指缩放
 */
(() => {
  'use strict';
  if (window.EibonTouch) return;

  /* ---------------- 1. 视口与手势 ---------------- */

  function patchViewport() {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      document.head.appendChild(meta);
    }
    // user-scalable=no 阻止双指缩放；maximum-scale=1 兜底
    meta.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  }

  /* ---------------- 2. 全局样式 ---------------- */

  function injectStyle() {
    if (document.getElementById('eibon-touch-style')) return;
    const style = document.createElement('style');
    style.id = 'eibon-touch-style';
    style.textContent = `
      html, body {
        -webkit-tap-highlight-color: transparent;
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        user-select: none;
        overscroll-behavior: none;
        touch-action: manipulation;
      }
      /* 输入框仍允许选择与输入 */
      input, textarea, [contenteditable="true"] {
        -webkit-user-select: text;
        user-select: text;
        touch-action: auto;
      }
      /* 图片不允许拖拽 */
      img {
        -webkit-user-drag: none;
        user-drag: none;
        pointer-events: none;
      }
      /* 可交互元素统一按下反馈 */
      button:not(:disabled),
      .unit-card,
      .tool-card,
      .deck-card,
      .deck-slot,
      .chapter-card,
      .big-play,
      .toggle-button {
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition: transform 0.14s cubic-bezier(0.34, 1.4, 0.64, 1), filter 0.14s ease;
      }
      button:not(:disabled):active,
      .unit-card:active,
      .tool-card:active,
      .deck-card:active,
      .chapter-card:active {
        transform: scale(0.96);
        filter: brightness(1.06);
      }
      /* 减少动效时不缩放 */
      .reduce-motion button:active,
      .reduce-motion .unit-card:active,
      .reduce-motion .tool-card:active,
      .reduce-motion .deck-card:active,
      .reduce-motion .chapter-card:active {
        transform: none;
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------------- 3. 阻止双指缩放 ---------------- */

  function blockGestureZoom() {
    // 双指触控直接阻止
    document.addEventListener('touchstart', (ev) => {
      if (ev.touches.length > 1) ev.preventDefault();
    }, { passive: false });

    // iOS 风格手势事件
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
      document.addEventListener(type, (ev) => ev.preventDefault(), { passive: false });
    }

    // 双击缩放
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (ev) => {
      const now = Date.now();
      if (now - lastTouchEnd < 300) ev.preventDefault();
      lastTouchEnd = now;
    }, { passive: false });
  }

  /* ---------------- 4. 拖拽部署的移动阈值 ---------------- */

  function improveDragThreshold() {
    const canvas = document.getElementById('game');
    if (!canvas) return;

    // 游戏自身用 pointer 事件处理拖拽。这里只补一个轻量的
    // 「手指移动超过 8px 才算拖拽」的视觉反馈，避免误触。
    let touchStart = null;

    canvas.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1) return;
      const t = ev.touches[0];
      touchStart = { x: t.clientX, y: t.clientY, at: Date.now() };
    }, { passive: true });

    canvas.addEventListener('touchmove', (ev) => {
      if (!touchStart || ev.touches.length !== 1) return;
      const t = ev.touches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      // 移动超过阈值时给个轻微缩放反馈，表示进入拖拽态
      if (Math.hypot(dx, dy) > 8) {
        canvas.classList.add('is-dragging');
      }
    }, { passive: true });

    const clearDrag = () => {
      touchStart = null;
      canvas.classList.remove('is-dragging');
    };
    canvas.addEventListener('touchend', clearDrag, { passive: true });
    canvas.addEventListener('touchcancel', clearDrag, { passive: true });
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    patchViewport();
    injectStyle();
    blockGestureZoom();
    improveDragThreshold();
  }

  window.EibonTouch = { boot };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
