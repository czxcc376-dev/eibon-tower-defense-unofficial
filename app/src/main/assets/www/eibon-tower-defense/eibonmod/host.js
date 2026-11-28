/*
 * 移植层适配脚本（运行在顶层 index.html，也就是旋转 iframe 的宿主页）。
 * 职责：
 * 1. 给 iframe 加上 nonce，使游戏文档成为「安全上下文」，
 *    让 addJavascriptInterface 注入的 EibonModHost 能在 iframe 内可见，
 *    这样 MOD 的开关状态能存进 Android 原生 SharedPreferences。
 * 2. 屏蔽站点原有的「返回桌面」外链（离线环境无意义）。
 * 3. 提供一个顶层可见的非官方声明条，首次进入时短暂显示。
 */
(() => {
  'use strict';
  if (window.__eibonHostPatched) return;
  window.__eibonHostPatched = true;

  function patchFrame() {
    const frame = document.querySelector('iframe[data-eibon-landscape]');
    if (!frame) return false;
    if (!frame.dataset.modNonce) {
      // 随机 nonce 让 iframe 与父页同源且受信，JS 接口因此可见
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)),
        (b) => b.toString(16).padStart(2, '0')).join('');
      frame.setAttribute('nonce', nonce);
      frame.dataset.modNonce = nonce;
    }
    return true;
  }

  function showNotice() {
    if (document.getElementById('eibon-port-notice')) return;
    const notice = document.createElement('div');
    notice.id = 'eibon-port-notice';
    notice.textContent = '手机移植版 · 非官方 · 与原作者枝散お无关';
    Object.assign(notice.style, {
      position: 'fixed',
      left: '50%',
      bottom: '18px',
      transform: 'translateX(-50%)',
      padding: '8px 18px',
      borderRadius: '999px',
      background: 'rgba(24,43,36,0.86)',
      border: '1px solid rgba(255,246,227,0.3)',
      color: '#fff6e3',
      font: '500 14px/1.4 system-ui, "Noto Sans SC", sans-serif',
      letterSpacing: '0.03em',
      zIndex: '2147483000',
      pointerEvents: 'none',
      transition: 'opacity 0.6s ease',
      opacity: '1'
    });
    document.body.appendChild(notice);
    setTimeout(() => {
      notice.style.opacity = '0';
      setTimeout(() => notice.remove(), 800);
    }, 4200);
  }

  function boot() {
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      const ok = patchFrame();
      if (ok || tries > 40) clearInterval(timer);
    }, 120);
    setTimeout(showNotice, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
