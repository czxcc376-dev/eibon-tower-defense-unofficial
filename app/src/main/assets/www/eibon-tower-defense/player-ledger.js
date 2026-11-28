/* Guest entry, public play records, and an explicitly approximate historical baseline. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const api = ['localhost', '127.0.0.1'].includes(location.hostname) ? '/api/eibon/' : 'https://zhisan.site/api/eibon/';
  const tokenKey = 'eibon.players.token.v1', profileKey = 'eibon.players.profile.v2';
  const startKey = 'eibon.players.pending.v2', scoreKey = 'eibon.players.endless.pending.v1';
  // Rounded from 1,427 IP/browser-family/OS game-resource signatures; not confirmed starts.
  const historicalEstimate = 1400, format = n => n.toLocaleString('zh-CN');
  const icon = name => `<img src="assets/ui-icons/${name}.svg" alt="">`;
  let token = '', storageOK = true, profile = null, me = null, next = null, busy = false;
  let welcome = false, bootstrapped = false, lastFocus = null, profileSync = null, scoreBusy = false, activeRun = null;
  const shownPlayers = new Set();
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  try {
    token = localStorage.getItem(tokenKey) || '';
    if (!/^[a-f0-9]{64}$/.test(token)) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(tokenKey, token);
    }
  } catch { storageOK = false; token = ''; }
  const saved = read(profileKey);
  if (saved && ['guest', 'named'].includes(saved.kind) && typeof saved.name === 'string') profile = saved;
  function saveProfile(value) { profile = value; if (!write(profileKey, value)) storageOK = false; }
  function validName(value) {
    const name = value.normalize('NFKC').trim();
    if ([...name].length < 2 || [...name].length > 20 || !/^[\p{L}\p{N} _·-]+$/u.test(name)) throw new Error('昵称需要 2–20 个字，可用汉字、字母、数字、空格和 _-·。');
    if (/(管理员|官方客服|操你|傻逼|傻屄|fuck|shit|色情|博彩)/i.test(name.replaceAll(' ', ''))) throw new Error('请换一个友善、不冒充官方的昵称。');
    return name;
  }
  const entry = document.createElement('button');
  entry.id = 'player-ledger-button'; entry.type = 'button';
  entry.title = '查看游玩名册与无尽纪录；人数包含历史估算';
  entry.innerHTML = `${icon('users')}<span class="ledger-entry-label">游玩名册</span><span id="player-count">人数读取中…</span>`;
  $('.menu-footer').append(entry);
  const scene = document.createElement('section');
  scene.id = 'player-ledger'; scene.hidden = true;
  scene.setAttribute('role', 'dialog'); scene.setAttribute('aria-modal', 'true'); scene.setAttribute('aria-labelledby', 'player-ledger-title');
  scene.innerHTML = `<div class="ledger-sheet">
    <header class="ledger-heading"><div><h2 id="player-ledger-title" tabindex="-1">游玩名册</h2><p id="ledger-count-detail">正在读取游玩人数…</p><p id="ledger-count-breakdown" class="ledger-muted"></p></div><button type="button" class="ledger-close" aria-label="关闭游玩名册">${icon('close')}</button></header>
    <section class="ledger-welcome" hidden><p>留个名字，或直接以游客身份进入。无需注册账号。</p>
      <form id="ledger-welcome-form"><label class="ledger-name-label" for="ledger-welcome-name">公开昵称</label><input id="ledger-welcome-name" class="ledger-name-input" maxlength="20" autocomplete="off" placeholder="想让大家怎么称呼你？" aria-describedby="ledger-welcome-help">
        <p id="ledger-welcome-help" class="ledger-muted">昵称会显示在游玩名册中，游客用编号显示。无尽最高纪录会自动保存。</p>
        <div class="ledger-entry-actions"><button id="ledger-enter-named" type="submit" class="ledger-primary">使用昵称进入</button><button id="ledger-enter-guest" type="button">游客进入</button></div>
      </form><p id="ledger-welcome-status" role="status" aria-live="polite"></p><p class="ledger-welcome-note ledger-muted">来过就算一位。身份保存在当前浏览器，无需密码。</p>
    </section>
    <div class="ledger-body"><section class="ledger-names-section" aria-labelledby="ledger-names-heading">
      <h3 id="ledger-names-heading">无尽排行榜</h3><p id="ledger-anonymous" class="ledger-muted">昵称与游客同榜 · 同波次并列</p>
      <div class="ledger-rank-heading" aria-hidden="true"><span>名次</span><span>玩家</span><span>最高波次</span></div>
      <p id="ledger-list-status" role="status">正在读取排行榜…</p><ol id="ledger-names" aria-label="无尽最高波次排名"></ol>
      <button type="button" id="ledger-more" hidden>查看更多排名</button><button type="button" id="ledger-retry" hidden>重新读取</button>
    </section><section class="ledger-sign-section" aria-labelledby="ledger-sign-heading">
      <h3 id="ledger-sign-heading">我的游玩身份</h3><p id="ledger-me-status" class="ledger-muted">正在读取本机状态…</p><p id="ledger-my-record"></p>
      <form id="ledger-form"><label class="ledger-name-label" for="ledger-name">公开昵称</label><input id="ledger-name" class="ledger-name-input" maxlength="20" autocomplete="off" placeholder="2–20 个字，不要填写联系方式" aria-describedby="ledger-name-help">
        <p id="ledger-name-help" class="ledger-muted">昵称公开显示，改名不会影响游玩纪录。</p><button id="ledger-submit" type="submit" class="ledger-primary">使用这个昵称</button>
      </form><button type="button" id="ledger-withdraw">切换为游客</button><p id="ledger-action-status" role="status" aria-live="polite"></p>
    </section></div>
    <details class="ledger-policy"><summary>人数与排行说明</summary><p>打开游戏就计入到访人数，同一浏览器只记一次。总数包含历史估算约 1,400 人，再加上线后的新增访客。历史基数来自 2026/10/29—11/12 的游戏加载日志；旧玩家回访、换设备或清除数据可能重复计入，所以显示为“约”。旧日志没有昵称和无尽成绩，不补造名单。</p><p id="ledger-since"></p><p>按无尽最高到达波次从高到低排列，昵称玩家和游客都能上榜。同波次并列，例如 1、1、3；并列时按首次到访顺序展示。未玩过无尽的访客排在末尾，不占名次。</p><p>进入新波次时保存纪录，低成绩不会覆盖高成绩。改名或切换游客不清除纪录；身份保存在当前浏览器，换设备暂不能合并。成绩由游戏客户端上报，排行榜供交流，不作防作弊认证。</p></details>
  </div>`;
  document.body.append(scene);
  const status = text => { $('#ledger-action-status').textContent = text; };
  const request = async (route, options = {}) => {
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(api + route, { cache: 'no-store', credentials: 'omit', ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.auth && token ? { Authorization: 'Bearer ' + token } : {}) }, signal: controller.signal });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || '名册暂时不可用，请稍后重试。'); return data;
    } catch (error) {
      if (error.name === 'AbortError' || error instanceof TypeError || error instanceof SyntaxError) throw new Error('暂时连不上名册，请稍后重试。游戏不受影响。'); throw error;
    } finally { clearTimeout(timeout); }
  };
  function paintSummary(data) {
    const count = Number(data.players), listed = Number(data.listed);
    if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(listed) || listed < 0 || listed > count) throw new Error('人数数据暂时不可用。');
    $('#player-count').textContent = `约 ${format(historicalEstimate + count)} 人来过`;
    $('#ledger-count-detail').textContent = `约 ${format(historicalEstimate + count)} 人来过伊波恩`;
    $('#ledger-count-breakdown').textContent = `历史估算约 ${format(historicalEstimate)} 人 ＋ 新增访客 ${format(count)} 人`;
    $('#ledger-anonymous').textContent = '昵称与游客同榜 · 同波次并列';
    const date = new Date(data.since); $('#ledger-since').textContent = Number.isNaN(date.getTime()) ? '' : '新名册启用日期：' + date.toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }) + '。';
  }
  async function refreshSummary() {
    try { paintSummary(await request('summary')); }
    catch { $('#player-count').textContent = '人数暂不可用'; $('#ledger-count-detail').textContent = '人数暂时无法读取，不影响游玩'; $('#ledger-count-breakdown').textContent = '历史估算约 1,400；新增记录暂时无法读取，暂不显示合计。'; $('#ledger-anonymous').textContent = '玩家数量暂时无法读取；恢复连接后可重新读取名册。'; }
  }
  function paintMe() {
    $('#ledger-name').disabled = !storageOK || busy; $('#ledger-submit').disabled = !storageOK || busy; $('#ledger-withdraw').disabled = busy;
    $('#ledger-submit').textContent = me?.listed ? '更新公开昵称' : '使用这个昵称';
    $('#ledger-name').value = profile?.kind === 'named' ? profile.name : (me?.name || '');
    $('#ledger-me-status').textContent = !storageOK ? '本地存储不可用，仍可游客游玩，但无法保存身份与服务器纪录。' : !me ? '身份暂时无法读取，本机选择仍保留，游戏不受影响。' : profile?.pending ? (profile.kind === 'named' ? `已登记「${profile.name}」，等待同步。` : '已选择游客，等待同步。') : me.listed ? `当前昵称：${me.name}` : me.visited ? `当前身份：${me.guestLabel || '游客'}` : '当前为游客，可以填写昵称，也可直接游玩。';
    $('#ledger-my-record').textContent = !me ? '我的无尽纪录：暂时无法读取，不会清除已保存纪录。' : me.endlessBest > 0 ? `我的无尽纪录：第 ${format(me.endlessBest)} 波` : '我的无尽纪录：尚未开始无尽加班';
  }
  async function refreshMe() { try { me = storageOK && token ? await request('me', { auth: true }) : null; } catch { me = null; } paintMe(); }
  async function syncProfile() {
    if (!storageOK || !profile?.pending || !me?.visited) return false;
    if (profileSync) return profileSync;
    const choice = profile;
    profileSync = (async () => { me = await request('consent', { method: 'POST', auth: true, body: JSON.stringify({ consent: choice.kind === 'named', ...(choice.kind === 'named' ? { name: choice.name } : {}) }) }); if (profile === choice) saveProfile({ ...choice, pending: false }); return true; })();
    try { return await profileSync; } finally { profileSync = null; }
  }
  async function loadNames(reset = true) {
    $('#ledger-retry').hidden = true; $('#ledger-more').disabled = true;
    if (reset) { $('#ledger-names').replaceChildren(); next = null; shownPlayers.clear(); }
    $('#ledger-list-status').textContent = '正在读取排行榜…';
    try {
      const result = await request('leaderboard' + (!reset && next ? '?after=' + encodeURIComponent(next) : ''));
      for (const player of result.players) {
        if (shownPlayers.has(player.playerId)) continue;
        shownPlayers.add(player.playerId);
        const li = document.createElement('li'), rank = document.createElement('span'), name = document.createElement('span'), score = document.createElement('span');
        const ranked = Number.isSafeInteger(player.rank) && player.rank > 0 && player.endlessBest > 0;
        rank.className = 'ledger-rank'; name.className = 'ledger-player-name'; score.className = 'ledger-wave';
        rank.textContent = ranked ? format(player.rank) : '—'; rank.setAttribute('aria-label', ranked ? `第 ${player.rank} 名` : '暂未上榜');
        name.textContent = player.name; score.textContent = ranked ? `第 ${format(player.endlessBest)} 波` : '暂无纪录';
        li.classList.toggle('is-guest', player.guest); li.classList.toggle('is-leading', ranked && player.rank <= 3); li.classList.toggle('is-unranked', !ranked);
        li.append(rank, name, score); $('#ledger-names').append(li);
      }
      next = result.next; $('#ledger-more').hidden = !next;
      $('#ledger-list-status').textContent = $('#ledger-names').children.length ? '' : '还没有访客纪录。来挑战无尽加班，留下你的最高波次。';
    } catch (error) { $('#ledger-list-status').textContent = error.message; $('#ledger-retry').hidden = false; }
    finally { $('#ledger-more').disabled = false; }
  }
  function setView(isWelcome) {
    welcome = isWelcome; scene.classList.toggle('is-welcome', welcome);
    $('.ledger-welcome').hidden = !welcome; $('.ledger-body').hidden = welcome; $('.ledger-policy').hidden = welcome;
    $('#ledger-count-detail').hidden = welcome; $('#ledger-count-breakdown').hidden = welcome;
    $('#player-ledger-title').textContent = welcome ? '欢迎来伊波恩值班' : '游玩名册';
    $('.ledger-close').setAttribute('aria-label', welcome ? '以游客身份进入' : '关闭游玩名册');
  }
  function close() { scene.hidden = true; window.EibonUI.syncDialogs(); lastFocus?.focus({ preventScroll: true }); }
  async function refreshLedger() {
    await refreshMe(); try { await syncProfile(); await flushScore(); } catch {} paintMe();
    await Promise.all([refreshSummary(), loadNames()]);
  }
  function openLedger() { lastFocus = document.activeElement; setView(false); scene.hidden = false; window.EibonUI.syncDialogs(); $('.ledger-close').focus({ preventScroll: true }); status(''); void refreshLedger(); }
  function maybeWelcome() {
    if (!bootstrapped || profile || !scene.hidden || $('#menu').hidden || document.body.hasAttribute('data-eibon-loading')) return;
    lastFocus = document.activeElement; setView(true); scene.hidden = false; window.EibonUI.syncDialogs();
    $('#ledger-welcome-name').disabled = !storageOK; $('#ledger-enter-named').disabled = !storageOK;
    $('#ledger-welcome-status').textContent = storageOK ? '' : '本地存储不可用，请选择游客进入，游戏仍可正常游玩。'; $('#player-ledger-title').focus({ preventScroll: true });
  }
  async function chooseIdentity(kind, value, fromWelcome = false) {
    if (busy) return;
    const message = text => { if (fromWelcome) $('#ledger-welcome-status').textContent = text; else status(text); };
    let name = ''; try { if (kind === 'named') name = validName(value); } catch (error) { message(error.message); return; }
    if (kind === 'named' && !storageOK) { message('本地存储不可用，请选择游客进入。'); return; }
    saveProfile({ kind, name, pending: true });
    if (fromWelcome) { close(); paintMe(); void (async () => { try { await ensureVisit(); await syncProfile(); } catch {} paintMe(); void refreshSummary(); })(); return; }
    busy = true; paintMe(); message('正在保存…');
    try {
      await ensureVisit(); const synced = await syncProfile();
      if (synced) { await Promise.all([loadNames(), refreshSummary()]); message(kind === 'named' ? '昵称已公开，无尽纪录保持不变。' : '已改为游客，昵称已撤下，无尽纪录保持不变。'); }
      else message('已在本机保存，联网后继续同步；游戏不受影响。');
    } catch (error) { message('本机选择已保存。' + error.message); }
    finally { busy = false; paintMe(); }
  }
  entry.onclick = openLedger; $('.ledger-close').onclick = () => welcome ? chooseIdentity('guest', '', true) : close();
  $('#ledger-welcome-form').onsubmit = e => { e.preventDefault(); void chooseIdentity('named', $('#ledger-welcome-name').value, true); };
  $('#ledger-enter-guest').onclick = () => chooseIdentity('guest', '', true);
  $('#ledger-form').onsubmit = e => { e.preventDefault(); void chooseIdentity('named', $('#ledger-name').value); };
  $('#ledger-withdraw').onclick = () => chooseIdentity('guest', '');
  $('#ledger-more').onclick = () => loadNames(false); $('#ledger-retry').onclick = refreshLedger;
  document.addEventListener('keydown', event => {
    if (scene.hidden) return; event.stopImmediatePropagation();
    if (event.key === 'Escape') { event.preventDefault(); if (welcome) void chooseIdentity('guest', '', true); else close(); }
    if (event.key === 'Tab') {
      const items = [...scene.querySelectorAll('button, input, summary')].filter(el => !el.disabled && !el.hidden && el.getClientRects().length), first = items[0], last = items.at(-1);
      if (!items.includes(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
  }, true);
  async function flushScore() {
    const record = read(scoreKey); if (!storageOK || !record || scoreBusy) return;
    scoreBusy = true;
    try {
      await request('start', { method: 'POST', auth: true, body: JSON.stringify({ session: record.session, mode: 'endless' }) });
      const result = await request('endless', { method: 'POST', auth: true, body: JSON.stringify(record) });
      if (me) me.endlessBest = Math.max(me.endlessBest || 0, result.endlessBest);
      const current = read(scoreKey); if (current?.session === record.session && current.wave <= record.wave) write(scoreKey, null);
    } finally { scoreBusy = false; }
  }
  async function ensureVisit() {
    if (!storageOK || !token) return;
    paintSummary(await request('visit', { method: 'POST', auth: true, body: '{}' }));
    await refreshMe();
  }
  async function sendStart(run, retry = true) {
    if (!storageOK || !run?.session) return;
    try {
      paintSummary(await request('start', { method: 'POST', auth: true, body: JSON.stringify(run) }));
      if (read(startKey)?.session === run.session) write(startKey, null);
      await refreshMe(); try { await syncProfile(); await flushScore(); } catch {} paintMe(); void refreshSummary(); return true;
    } catch { if (retry) setTimeout(() => void sendStart(run, false), 15000); return false; }
  }
  window.addEventListener('eibon:started', event => {
    if (!storageOK) return; activeRun = { session: crypto.randomUUID(), mode: event.detail?.mode || 'day' }; write(startKey, activeRun); void sendStart(activeRun);
  });
  window.addEventListener('eibon:endless-progress', event => {
    if (!storageOK || activeRun?.mode !== 'endless') return;
    const wave = event.detail?.wave; if (!Number.isInteger(wave) || wave < 1 || wave > 10000) return;
    const previous = read(scoreKey); if (!previous || wave > previous.wave) write(scoreKey, { session: activeRun.session, wave });
    void flushScore().catch(() => {});
  });
  window.addEventListener('online', () => { void sendStart(read(startKey)); void ensureVisit().then(refreshLedger).catch(() => {}); });
  new MutationObserver(() => { if (!$('#menu').hidden) { void refreshSummary(); maybeWelcome(); } }).observe($('#menu'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(maybeWelcome).observe(document.body, { attributes: true, attributeFilter: ['data-eibon-loading'] });
  paintMe(); void refreshSummary();
  void (async () => {
    try { await ensureVisit(); } catch { await refreshMe(); setTimeout(() => void ensureVisit().then(syncProfile).catch(() => {}), 15000); }
    if (!profile && me?.listed) saveProfile({ kind: 'named', name: me.name, pending: false });
    try { await syncProfile(); await flushScore(); } catch {} paintMe(); bootstrapped = true; maybeWelcome();
  })();
  void sendStart(read(startKey));
  try { const legacy = localStorage.getItem('eibon.players.pending.v1'); if (/^[a-f0-9-]{32,36}$/.test(legacy || '')) void sendStart({ session: legacy, mode: 'day' }, false).then(ok => { if (ok) localStorage.removeItem('eibon.players.pending.v1'); }); } catch {}
})();
