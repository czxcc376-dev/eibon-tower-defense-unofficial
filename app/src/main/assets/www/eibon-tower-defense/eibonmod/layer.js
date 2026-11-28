/*
 * 移植层基础设施。
 *
 * 1. 提供 #eibon-port-layer 挂载容器（挂在 html 下，绕开 body 的 transform:scale）。
 * 2. 提供 EibonBridge() 统一访问原生 JS 接口。
 *
 * 为什么需要 EibonBridge：
 * 游戏在手机上跑在 index.html 的 iframe 里，而 addJavascriptInterface 注入的对象
 * 只挂在顶层 window 上。iframe 内直接访问 window.EibonSave 会得到 undefined。
 * 因此这里统一做「本窗口 → 父窗口」的回退查找。
 */
(() => {
  'use strict';

  /* ---------------- 挂载层 ---------------- */

  function ensureLayer() {
    let layer = document.getElementById('eibon-port-layer');
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'eibon-port-layer';
    document.documentElement.appendChild(layer);
    return layer;
  }

  /* ---------------- 原生桥访问 ---------------- */

  function findBridge(name) {
    try {
      if (window[name]) return window[name];
    } catch (e) {
      /* 忽略 */
    }
    try {
      if (window.parent && window.parent !== window && window.parent[name]) {
        return window.parent[name];
      }
    } catch (e) {
      /* 跨域时忽略 */
    }
    try {
      if (window.top && window.top !== window && window.top[name]) {
        return window.top[name];
      }
    } catch (e) {
      /* 跨域时忽略 */
    }
    return null;
  }

  function bridge(name) {
    const found = findBridge(name);
    if (!found) return null;
    return found;
  }

  window.EibonPortLayer = ensureLayer();
  window.EibonBridge = bridge;
})();
