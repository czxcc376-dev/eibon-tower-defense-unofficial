/*
 * 移植版水印。
 *
 * 四个落点：
 *   1. 主菜单页脚（body 内，跟随游戏布局缩放）
 *   2. 加载页底部（body 内）
 *   3. 战斗左下角（port layer，真实视口像素，常驻可见）
 *   4. 设置面板说明块（body 内，约束在面板宽度）
 *
 * 首启另有一次全屏 splash，只显示一次。
 */
(() => {
  'use strict';
  if (window.EibonWatermark) return;

  const TEXT_MAIN = '网页移植版 · 非原作者移植 · 二创：uv 与小猫助手';
  const TEXT_SHORT = '移植版 · 二创 uv 与小猫助手';

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  const layer = () => window.EibonPortLayer || document.body;

  function prefsRead() {
    try {
      const host = window.EibonBridge ? window.EibonBridge('EibonModHost') : window.EibonModHost;
      return host && host.load ? host.load() : localStorage.getItem('eibon.mod.state.v1');
    } catch (e) {
      return null;
    }
  }

  function prefsWrite(patch) {
    try {
      const host = window.EibonBridge ? window.EibonBridge('EibonModHost') : window.EibonModHost;
      let state = {};
      if (host && host.load) {
        state = JSON.parse(host.load() || '{}');
        Object.assign(state, patch);
        host.save(JSON.stringify(state));
      } else {
        state = JSON.parse(localStorage.getItem('eibon.mod.state.v1') || '{}');
        Object.assign(state, patch);
        localStorage.setItem('eibon.mod.state.v1', JSON.stringify(state));
      }
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 主菜单页脚 ---------------- */

  function paintMenuFooter() {
    const footer = document.querySelector('#menu .menu-footer');
    if (!footer) return;
    let tag = footer.querySelector('.eibon-wm-menu');
    if (!tag) {
      tag = el('span', 'eibon-wm-menu eibon-watermark-text', TEXT_MAIN);
      footer.insertBefore(tag, footer.firstChild);
    }
    // 隐藏原有版权行，避免重复
    for (const child of footer.children) {
      if (child === tag || child.classList.contains('eibon-wm-menu')) continue;
      if (child.tagName === 'SPAN' && /异环同人|非官方作品/.test(child.textContent || '')) {
        child.classList.add('eibon-wm-hidden');
      }
    }
  }

  /* ---------------- 加载页 ---------------- */

  function paintLoading() {
    const box = document.querySelector('#eibon-loading .eibon-loading-bottom');
    if (!box || box.querySelector('.eibon-wm-loading')) return;
    box.appendChild(el('p', 'eibon-wm-loading eibon-watermark-text', TEXT_SHORT));
  }

  /* ---------------- 战斗左下角 ---------------- */

  let battleTag = null;

  function isBattleVisible() {
    // 菜单打开时不显示
    try {
      if (window.EibonUI && window.EibonUI.isMenu && window.EibonUI.isMenu()) return false;
    } catch (e) {
      /* 忽略 */
    }
    const menu = document.getElementById('menu');
    if (menu && !menu.hidden) return false;
    // 加载层还在时不显示
    const loading = document.getElementById('eibon-loading');
    if (loading && !loading.hidden && !loading.classList.contains('is-ready')) return false;
    return true;
  }

  function paintBattle() {
    if (!battleTag) {
      battleTag = el('div', 'eibon-wm-battle eibon-watermark-text', TEXT_SHORT);
      layer().appendChild(battleTag);
    }
    battleTag.hidden = !isBattleVisible();
  }

  /* ---------------- 设置面板 ---------------- */

  function paintSettings() {
    const panel = document.querySelector('#settings .settings-panel');
    if (!panel) return;
    if (panel.querySelector('.eibon-wm-settings')) return;

    const block = el('div', 'eibon-wm-settings');
    block.appendChild(el('p', 'eibon-wm-settings-title eibon-watermark-text', TEXT_MAIN));
    block.appendChild(el('p', 'eibon-wm-settings-note',
      '本版本由玩家自行移植到手机，不是原作者发布的版本。' +
      '游戏内容、美术与音乐版权归原作者枝散お所有。二创移植：uv 与小猫助手。' +
      '完全离线运行，不联网、不上传任何数据。'));

    const note = panel.querySelector('#settings-note');
    if (note && note.parentNode === panel) panel.insertBefore(block, note);
    else panel.appendChild(block);
  }

  /* ---------------- 首启 splash ---------------- */

  function showSplash() {
    try {
      const raw = prefsRead();
      const state = raw ? JSON.parse(raw) : {};
      if (state.watermarkSplashShown) return;
    } catch (e) {
      /* 读取失败也显示一次 */
    }

    const splash = el('div', 'eibon-wm-splash');
    const inner = el('div', 'eibon-wm-splash-inner');
    inner.appendChild(el('strong', 'eibon-wm-splash-title eibon-watermark-text', '网页移植版'));
    inner.appendChild(el('p', 'eibon-wm-splash-sub eibon-watermark-text', '非原作者移植 · 二创：uv 与小猫助手'));
    splash.appendChild(inner);
    layer().appendChild(splash);

    const remove = () => {
      splash.classList.add('is-out');
      setTimeout(() => splash.remove(), 520);
    };
    setTimeout(remove, 2800);
    splash.addEventListener('click', remove, { once: true });
    prefsWrite({ watermarkSplashShown: true });
  }

  /* ---------------- 统一刷新 ---------------- */

  function refresh() {
    try { paintMenuFooter(); } catch (e) { /* 单点失败不影响其它 */ }
    try { paintLoading(); } catch (e) { /* 同上 */ }
    try { paintBattle(); } catch (e) { /* 同上 */ }
    try { paintSettings(); } catch (e) { /* 同上 */ }
  }

  function boot() {
    refresh();

    // 防自触发：refresh() 本身会改 DOM，若直接监听 subtree+attributes 会无限递归，
    // 把主线程占满，表现为「动画还在动但加载卡住」。
    // 这里用节流 + 标志位：执行期间不再入队，且合并到下一帧。
    let scheduled = false;
    let running = false;

    const schedule = () => {
      if (scheduled || running) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        running = true;
        try {
          refresh();
        } finally {
          running = false;
        }
      });
    };

    const observer = new MutationObserver(schedule);
    // 只监听子节点增删，不监听属性变化，进一步降低触发频率
    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(showSplash, 900);
  }

  window.EibonWatermark = { refresh };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
