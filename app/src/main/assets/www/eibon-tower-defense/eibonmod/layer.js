/*
 * 移植层 UI 挂载容器。
 *
 * 关键约束：游戏的 landscape-layout.css 给 body 加了
 *   transform: translate(-50%,-50%) scale(var(--game-scale))
 * 这会让 body 内所有 position:fixed 元素失去视口定位，并且尺寸被缩放
 * （手机横屏下 --game-scale 通常只有 0.4~0.5）。
 *
 * 因此 MOD 胶囊与水印必须挂在 body 之外的 html 直属节点，
 * 才能用真实视口像素定位与显示。
 */
(() => {
  'use strict';

  function ensureLayer() {
    let layer = document.getElementById('eibon-port-layer');
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'eibon-port-layer';
    // 直接挂在 html 下，绕开 body 的 transform
    document.documentElement.appendChild(layer);
    return layer;
  }

  window.EibonPortLayer = ensureLayer();
})();
