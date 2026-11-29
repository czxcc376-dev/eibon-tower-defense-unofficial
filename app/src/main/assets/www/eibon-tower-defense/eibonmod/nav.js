/*
 * 移植层返回键逻辑 + 退出确认弹窗 + 触控手感优化。
 *
 * 返回优先级（与游戏 Esc 键保持一致，并覆盖更多层级）：
 *   1. MOD 文本面板
 *   2. MOD 抽屉
 *   3. 退出确认弹窗（已打开则关闭）
 *   4. 设置面板      → 回主菜单
 *   5. 编队选择      → 主线回主线图 / 其它回主菜单
 *   6. 主线地图      → 回主菜单
 *   7. 图鉴手册      → 关闭
 *   8. 结算界面      → 回主菜单
 *   9. 暂停界面      → 继续游戏
 *  10. 战斗进行中    → 暂停
 *  11. 主菜单        → 弹退出确认
 */
(() => {
  'use strict';
  if (window.EibonNav) return;

  const layer = () => window.EibonPortLayer || document.body;

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const visible = (id) => {
    const node = document.getElementById(id);
    return !!(node && !node.hidden);
  };

  const click = (id) => {
    const node = document.getElementById(id);
    if (node) {
      node.click();
      return true;
    }
    return false;
  };

  const getGame = () => {
    try {
      return window.EibonUI && window.EibonUI.getGame ? window.EibonUI.getGame() : null;
    } catch (e) {
      return null;
    }
  };

  /* ---------------- 退出确认弹窗 ---------------- */

  let quitDialog = null;

  function buildQuitDialog() {
    const overlay = el('div', 'eibon-quit-overlay');
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const box = el('div', 'eibon-quit-box');

    const title = el('h2', 'eibon-quit-title', '退出游戏');
    box.appendChild(title);

    const text = el('p', 'eibon-quit-text', '确定要退出《异象大战伊波恩 移植版》吗？');
    box.appendChild(text);

    const actions = el('div', 'eibon-quit-actions');

    const cancel = el('button', 'eibon-quit-btn eibon-quit-cancel', '取消');
    cancel.type = 'button';
    cancel.onclick = () => hideQuit();
    actions.appendChild(cancel);

    const confirm = el('button', 'eibon-quit-btn eibon-quit-confirm', '退出');
    confirm.type = 'button';
    confirm.onclick = () => {
      try {
        if (window.EibonHost && window.EibonHost.exit) window.EibonHost.exit();
        else if (window.parent && window.parent.EibonHost && window.parent.EibonHost.exit) {
          window.parent.EibonHost.exit();
        }
      } catch (e) {
        /* 忽略 */
      }
    };
    actions.appendChild(confirm);

    box.appendChild(actions);
    overlay.appendChild(box);
    layer().appendChild(overlay);
    return overlay;
  }

  function showQuit() {
    if (!quitDialog) quitDialog = buildQuitDialog();
    quitDialog.hidden = false;
    // 让取消按钮拿到焦点，避免误触退出
    const cancel = quitDialog.querySelector('.eibon-quit-cancel');
    if (cancel) cancel.focus({ preventScroll: true });
  }

  function hideQuit() {
    if (quitDialog) quitDialog.hidden = true;
  }

  function quitVisible() {
    return !!(quitDialog && !quitDialog.hidden);
  }

  /* ---------------- 返回处理 ---------------- */

  /** @returns {'handled'|'exit'} */
  function handleBack() {
    // 1. MOD 文本面板
    const textPanel = document.querySelector('.eibon-mod-text-overlay');
    if (textPanel && !textPanel.hidden) {
      textPanel.hidden = true;
      return 'handled';
    }

    // 2. MOD 抽屉
    if (window.EibonMod && window.EibonMod.isOpen && window.EibonMod.isOpen()) {
      window.EibonMod.close();
      return 'handled';
    }

    // 3. 退出确认弹窗本身
    if (quitVisible()) {
      hideQuit();
      return 'handled';
    }

    // 4. 设置 → 主菜单
    if (visible('settings')) {
      if (!click('close-settings')) {
        document.getElementById('settings').hidden = true;
      }
      // 设置关闭后回到主菜单
      setTimeout(() => {
        if (!visible('menu') && window.EibonUI && window.EibonUI.home) window.EibonUI.home();
      }, 0);
      return 'handled';
    }

    // 5. 编队选择 → 主线图 / 主菜单
    if (visible('deck-picker')) {
      const game = getGame();
      if (game && game.mode === 'campaign' && click('close-deck')) return 'handled';
      if (click('close-deck')) return 'handled';
      if (window.EibonUI && window.EibonUI.home) window.EibonUI.home();
      return 'handled';
    }

    // 6. 主线地图 → 主菜单
    if (visible('campaign-map')) {
      if (!click('close-campaign')) {
        if (window.EibonUI && window.EibonUI.home) window.EibonUI.home();
      }
      return 'handled';
    }

    // 7. 图鉴 → 关闭
    if (visible('guide')) {
      if (!click('close-guide')) {
        document.getElementById('guide').hidden = true;
      }
      return 'handled';
    }

    // 8. 结算 → 主菜单
    if (visible('result')) {
      if (!click('result-home')) {
        if (window.EibonUI && window.EibonUI.home) window.EibonUI.home();
      }
      return 'handled';
    }

    // 9. 暂停 → 继续
    if (visible('pause-cover')) {
      if (!click('resume-button')) {
        const game = getGame();
        if (game && game.phase === 'paused') game.pause();
      }
      return 'handled';
    }

    // 10. 战斗中 → 暂停
    const game = getGame();
    if (game && game.phase === 'running') {
      if (game.pause()) {
        try {
          window.EibonUI.refresh();
        } catch (e) {
          /* 忽略 */
        }
      }
      return 'handled';
    }

    // 11. 主菜单 → 退出确认
    if (visible('menu')) {
      showQuit();
      return 'handled';
    }

    // 兜底：任何情况下都不直接退出，先回主菜单
    if (window.EibonUI && window.EibonUI.home) {
      window.EibonUI.home();
      return 'handled';
    }
    return 'exit';
  }

  window.EibonNav = {
    handleBack,
    showQuit,
    hideQuit
  };
})();
