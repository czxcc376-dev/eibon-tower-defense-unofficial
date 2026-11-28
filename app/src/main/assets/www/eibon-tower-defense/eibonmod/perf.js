/*
 * 设备自适应性能。
 *
 * 核心发现：游戏 fitBattlefield() 里 `denseRendering` 声明后从未赋值，恒为 false，
 * 使画布像素比上限一直按 2073600 像素（约 1920×1080）计算，低端机每帧按这个分辨率重绘。
 *
 * 本模块在游戏脚本执行前重定义 window.devicePixelRatio 的 getter，
 * 返回「真实 DPR × 档位系数」，从而在不改游戏源码的前提下控制画布分辨率。
 *
 * 档位由原生侧 DeviceProfile 判定（核心数 / 内存 / 分辨率），
 * 再叠加运行时帧率采样做动态调节。
 */
(() => {
  'use strict';
  if (window.EibonPerf) return;

  const TIERS = {
    high: { cap: 2073600, dprScale: 1.0, label: '高' },
    mid: { cap: 1166400, dprScale: 0.78, label: '中' },
    low: { cap: 829440, dprScale: 0.62, label: '低' }
  };

  const ORDER = ['low', 'mid', 'high'];

  const state = {
    auto: true,
    tier: 'high',
    reason: '未初始化',
    drops: 0,
    fps: 0,
    nativeDpr: (typeof window.devicePixelRatio === 'number' ? window.devicePixelRatio : 1)
  };

  /* ---------------- 原生档位 ---------------- */

  function nativeTier() {
    // 优先本窗口的桥；iframe 内不可见时回退到父窗口
    const bridges = [];
    try { if (window.EibonDevice) bridges.push(window.EibonDevice); } catch (e) { /* 忽略 */ }
    try {
      if (window.parent && window.parent !== window && window.parent.EibonDevice) {
        bridges.push(window.parent.EibonDevice);
      }
    } catch (e) { /* 跨域时忽略 */ }

    for (const host of bridges) {
      try {
        if (!host || typeof host.profile !== 'function') continue;
        const p = JSON.parse(host.profile());
        if (!p || !p.tier) continue;
        state.reason = p.reason || '原生判定';
        return p.tier;
      } catch (e) {
        /* 换下一个 */
      }
    }
    return null;
  }

  /* ---------------- 浏览器侧兜底 ---------------- */

  function guessTier() {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 0; // GB，部分浏览器不提供
    const pixels = (screen.width || 0) * (screen.height || 0) * (window.devicePixelRatio || 1);

    if (cores >= 8 && (mem === 0 || mem >= 6) && pixels >= 2000000) return 'high';
    if (cores >= 6 && (mem === 0 || mem >= 4)) return 'mid';
    return 'low';
  }

  /* ---------------- DPR 拦截 ---------------- */

  let installed = false;

  function installDprHook() {
    if (installed) return;
    try {
      const descriptor = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
      const original = descriptor && descriptor.get
        ? descriptor.get.bind(window)
        : () => window.devicePixelRatio;

      Object.defineProperty(window, 'devicePixelRatio', {
        configurable: true,
        get() {
          const base = original() || 1;
          state.nativeDpr = base;
          if (!state.auto) return base;
          return Math.max(0.5, base * TIERS[state.tier].dprScale);
        }
      });
      installed = true;
    } catch (e) {
      /* 拦截失败时游戏按原始 DPR 运行，不影响可玩性 */
    }
  }

  /* ---------------- 档位切换 ---------------- */

  function setTier(tier, reason) {
    if (!TIERS[tier]) return;
    if (state.tier === tier && !reason) return;
    state.tier = tier;
    if (reason) state.reason = reason;
    // 让游戏重新计算画布尺寸
    try {
      window.dispatchEvent(new Event('resize'));
    } catch (e) {
      /* 忽略 */
    }
  }

  function setAuto(enabled) {
    state.auto = !!enabled;
    if (state.auto) {
      const tier = nativeTier() || guessTier();
      setTier(tier, '自动判定');
    } else {
      setTier(state.tier, '手动指定');
    }
  }

  /* ---------------- 帧率采样 ---------------- */

  const samples = [];
  let lastFrame = 0;
  let lowStreak = 0;
  let highStreak = 0;

  function tickFrame(now) {
    if (lastFrame) {
      const delta = now - lastFrame;
      if (delta > 0 && delta < 1000) samples.push(delta);
      if (samples.length > 60) samples.shift();
    }
    lastFrame = now;
    requestAnimationFrame(tickFrame);
  }

  function median(list) {
    if (!list.length) return 0;
    const sorted = [...list].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  function evaluate() {
    if (samples.length < 20) return;
    const m = median(samples);
    if (!m) return;
    state.fps = Math.round(1000 / m);

    if (!state.auto) return;
    if (state.drops >= 2) return; // 单局最多降 2 次，防抖动

    const index = ORDER.indexOf(state.tier);

    if (state.fps < 42) {
      lowStreak++;
      highStreak = 0;
      if (lowStreak >= 3 && index > 0) {
        lowStreak = 0;
        state.drops++;
        setTier(ORDER[index - 1], `帧率 ${state.fps} 偏低，自动降档`);
      }
    } else if (state.fps > 57) {
      highStreak++;
      lowStreak = 0;
      if (highStreak >= 10 && state.drops > 0 && index < ORDER.length - 1) {
        highStreak = 0;
        state.drops--;
        setTier(ORDER[index + 1], `帧率 ${state.fps} 充足，自动升档`);
      }
    } else {
      lowStreak = 0;
      highStreak = 0;
    }
  }

  /* ---------------- 对外接口 ---------------- */

  function report() {
    const t = TIERS[state.tier];
    return {
      tier: state.tier,
      label: t.label,
      auto: state.auto,
      reason: state.reason,
      fps: state.fps,
      dprScale: t.dprScale,
      nativeDpr: state.nativeDpr,
      drops: state.drops
    };
  }

  window.EibonPerf = {
    get tier() { return state.tier; },
    get auto() { return state.auto; },
    report,
    setTier(tier) { setTier(tier, '手动指定'); },
    setAuto,
    TIERS
  };

  /* ---------------- 启动 ---------------- */

  const initial = nativeTier() || guessTier();
  state.tier = initial;
  if (!state.reason || state.reason === '未初始化') state.reason = '浏览器兜底判定';

  installDprHook();
  requestAnimationFrame(tickFrame);
  setInterval(evaluate, 2000);
})();
