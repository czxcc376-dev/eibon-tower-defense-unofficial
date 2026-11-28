/* Keep UI scale uniform; wider windows gain real layout space instead of side gutters. */
(() => {
  'use strict';
  let hosted = false;
  try { hosted = window.frameElement?.hasAttribute('data-eibon-landscape') === true; } catch {}
  const mobile = matchMedia('(pointer:coarse)').matches || matchMedia('(hover:none)').matches || navigator.maxTouchPoints > 0 || window.innerWidth <= 700;
  // A shared/direct play.html URL must enter the same rotated iframe as index.html.
  // Do this in the head, before the game starts, so a later device rotation never
  // reloads a running round or changes canvas pointer coordinates.
  if (mobile && !hosted) {
    const entry = new URL('./index.html', location.href);
    entry.search = location.search;
    entry.hash = location.hash;
    document.documentElement.style.visibility = 'hidden';
    location.replace(entry.href);
  }
  if (hosted) {
    const syncFullscreen = () => {
      const active = window.parent.EibonLandscapeHost?.isFullscreen() || false;
      document.getElementById('fullscreen-button')?.setAttribute('aria-pressed', String(active));
      const label = document.getElementById('fullscreen-label');
      if (label) label.textContent = active ? '退出全屏' : '全屏';
    };
    document.addEventListener('click', async event => {
      if (!event.target.closest?.('#fullscreen-button')) return;
      const host = window.parent.EibonLandscapeHost;
      if (!host) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const note = document.getElementById('fullscreen-note');
      if (note) note.textContent = '';
      try { await host.toggleFullscreen(); }
      catch { if (note) note.textContent = '已保持横屏显示；当前浏览器不支持全屏。'; }
      syncFullscreen();
    }, true);
    window.addEventListener('message', event => {
      if (event.source === window.parent && event.origin === location.origin && event.data?.type === 'eibon:fullscreen-change') syncFullscreen();
    });
    document.addEventListener('DOMContentLoaded', syncFullscreen);
  }
  const height = 941;
  const fit = () => {
    const scale = Math.min(window.innerHeight / height, window.innerWidth / 1672);
    document.documentElement.style.setProperty('--game-width', Math.max(1672,window.innerWidth/scale)+'px');
    document.documentElement.style.setProperty('--game-scale', String(scale));
  };
  window.EibonLayout = {
    height,
    point(clientX, clientY) {
      const bounds = document.body.getBoundingClientRect();
      return {x: (clientX - bounds.left) * document.body.clientWidth / bounds.width,
        y: (clientY - bounds.top) * height / bounds.height};
    }
  };
  window.addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', fit);
  fit();
})();
