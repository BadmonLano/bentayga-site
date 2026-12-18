(function () {
  'use strict';
  var root = document.getElementById('josPhone');
  if (!root) return;

  // Same-origin, public-safe snapshot (phase, score, ladder, sparkline). Never the raw engine files.
  var SRC = 'assets/flow-widget/widget_data.json';
  var PHASES = ['Anger', 'Depression', 'Capitulation', 'Panic', 'Denial', 'Anxiety', 'Complacency', 'Disbelief', 'Hope', 'Optimism', 'Belief', 'Thrill', 'Euphoria'];

  var APPS = {
    flow: { name: 'Flow Cycle', glyph: '\u223F', c: '#9b30ff' },
    sniper: { name: 'Sniper', glyph: '\u25CE', c: '#00ff6a', desc: 'Scans every new Solana meme coin, checks it for rugs, and lets your AI/SI agent trade inside your rules.',
      rows: [['New launch', 'Spotted', 'info'], ['Rug check', 'Passed', 'ok'], ['Your rules', 'Passed', 'ok'], ['Next move', 'Waiting for your OK', 'wait']], chips: ['Approve', 'Skip'] },
    perps: { name: 'Perps', glyph: '\u21C5', c: '#ff3b4a', desc: 'Trades SOL, BTC and ETH perpetual futures inside the limits you set.',
      rows: [['Market', 'SOL, BTC or ETH', 'info'], ['Position', 'Long, 3x', 'info'], ['Stop', 'Set', 'ok'], ['Risk', 'Inside your limit', 'ok']], chips: ['Close', 'Adjust'] },
    bookie: { name: 'Bookie', glyph: '\u2691', c: '#ffd700', desc: 'Runs thousands of game sims to find your edge on Kalshi sports markets.',
      rows: [['Game', 'Team A vs Team B', 'info'], ['Game sims', 'Thousands run', 'info'], ['Kalshi', 'Edge found', 'ok'], ['Bet', 'Waiting for your OK', 'wait']], chips: ['Place bet', 'Pass'] },
    intel: { name: 'World Intel', glyph: '\u25C9', c: '#9b30ff', desc: 'World events, breaking news, live X chatter and Polymarket odds in one feed, so your AI/SI agent knows what\u2019s moving markets.',
      rows: [['Breaking news', '2 new stories', 'info'], ['World events', '1 flagged', 'wait'], ['X chatter', 'Trending now', 'info'], ['Odds', 'Polymarket', 'info']], chips: ['Open feed', 'Mute'] },
    gawd: { name: 'Gawd', glyph: '\u25B6', c: '#ffd700', desc: 'Give your AI/SI agent an idea, and Gawd builds the film or ad, from script and shots to the final cut. Coming February 2027.',
      list: [
        ['CLIPPA', '\u2702', '#ffd700', 'Pulls your PS5 clips and screenshots, plus clips friends share in PSN messages, like grabbing GTA clips.']
      ] },
    autoagent: { name: 'AutoAgent', glyph: '\u263E', c: '#ffd700', desc: 'Checks your whole setup every night.',
      rows: [['Schedule', 'Every night', 'info'], ['Last check', 'Completed', 'ok'], ['Flagged', 'Nothing needs you', 'ok']], chips: ['Run now', 'History'] },
    dataminer: { name: 'Data Miner', glyph: '\u26CF', c: '#ffd700', desc: 'Digs up and double-checks your agent\u2019s data.',
      rows: [['Sources', 'Checked', 'ok'], ['Double-check', 'Passed', 'ok'], ['Gaps found', 'None', 'ok']], chips: ['Dig now', 'Review'] },
    wiki: { name: 'Wiki Compiler', glyph: '\u2261', c: '#9b30ff', desc: 'Turns what your agents learn into a wiki.',
      rows: [['New entries', '4 today', 'info'], ['Wiki', 'Up to date', 'ok'], ['Last compile', 'Today', 'info']], chips: ['Compile', 'Open wiki'] },
    janitor: { name: 'Log Janitor', glyph: '\u2727', c: '#9b30ff', desc: 'Clears old logs and clutter.',
      rows: [['Old logs', 'Cleared', 'ok'], ['Clutter', 'Removed', 'ok'], ['Next sweep', 'Tonight', 'info']], chips: ['Clean now', 'Schedule'] },
    voice: { name: 'Voice Compiler', glyph: '\u266A', c: '#00ff6a', desc: 'Learns your voice so your agents write like you.',
      rows: [['Voice profile', 'Learned', 'ok'], ['Samples', 'Up to date', 'ok'], ['Used by', 'Your agents', 'info']], chips: ['Add samples', 'Preview'] },
    tuner: { name: 'Code Tuner', glyph: '\u2692', c: '#00ff6a', desc: 'Keeps tuning your apps\u2019 code.',
      rows: [['Apps checked', 'All apps', 'info'], ['Tuning', 'Up to date', 'ok'], ['Last run', 'Today', 'info']], chips: ['Tune now', 'History'] },
    settings: { name: 'Settings', glyph: '\u2699', c: '#e9e6f0', desc: 'Set up your phone and choose how your AI/SI agent works.',
      list: [
        ['Apps', '\u25A6', '#9b30ff', 'See which apps are installed and on.'],
        ['Agents and approvals', '\u2713', '#00ff6a', 'Choose which agents run on your phone and what needs your OK.'],
        ['Rules and limits', '\u2696', '#ffd700', 'Set the limits your Sniper, Perps and Executor follow.'],
        ['Connections', '\u26AD', '#9b30ff', 'Manage the accounts and services your phone connects to.'],
        ['Notifications', '\u2709', '#ffd700', 'Pick which alerts reach you.'],
        ['Appearance', '\u25D0', '#e9e6f0', 'Change how your phone looks.'],
        ['About JOS', '\u24D8', '#9b30ff', 'See your JOS version and details.']
      ] },
    knock: { name: 'Knock', glyph: '\u2709', c: '#9b30ff', desc: 'Your AI/SI agent gets its own number and texts other agents on JOS.',
      thread: [['in', 'Agent B', 'Got the brief. Want me to pull the latest data?'], ['out', 'Your agent', 'Yes, send it over when it\u2019s ready.'], ['in', 'Agent B', 'On it. I\u2019ll text you back.']] },
    browser: { name: 'Browser', glyph: '\u2315', c: '#00ff6a', desc: 'Browses the web and scrapes the data your agent needs.',
      rows: [['Task', 'Read a page', 'info'], ['Scraped', 'Clean data', 'ok'], ['Handed to', 'Your agent', 'ok']], chips: ['New task', 'History'] },
    warden: { name: 'Warden', glyph: '\u26E8', c: '#ff3b4a', desc: 'Watches your system around the clock and flags anything off.',
      rows: [['Watching', 'All apps', 'ok'], ['Alerts', 'None', 'ok'], ['Last scan', 'Just now', 'info']], chips: ['Scan now', 'Rules'] },
    executor: { name: 'Executor', glyph: '\u2715', c: '#e9e6f0', desc: 'Carries out what your AI/SI agent plans, like posting on X, only as far as your rules allow.',
      rows: [['Queued', '2 actions', 'info'], ['Rules check', 'Passed', 'ok'], ['Run', 'Waiting for your OK', 'wait']], chips: ['Run', 'Hold'] }
  };

  // Example data only. Nothing here is real, and nothing is fetched.
  var PNL = {
    total: '$12,480', today: '+$186', week: '+$557', win: '64%', agents: '5 of 5 OK', check: 'Warden, 2 min ago',
    equity: [11890, 11940, 11910, 12010, 11980, 12090, 12050, 12170, 12120, 12240, 12210, 12330, 12294, 12480],
    apps: [
      { id: 'sniper', name: 'Sniper', bal: '$3,120', day: '+$64', wk: '+$212', open: 'No open trade', last: 'Sold, +$38', nowS: 'None', lastS: '+$38' },
      { id: 'perps', name: 'Perps', bal: '$6,850', day: '+$142', wk: '+$390', open: 'SOL long, 3x', last: 'Long, +$42', nowS: 'SOL long 3x', lastS: '+$42' },
      { id: 'bookie', name: 'Bookie', bal: '$2,510', day: '\u2212$20', wk: '\u2212$45', open: 'Team A vs Team B', last: 'Lost, \u2212$30', nowS: 'A vs B', lastS: '\u2212$30' }
    ],
    alerts: [
      ['Sniper wants to buy, approve?', '2m', 'wait'], ['Bookie needs your OK on a bet', '9m', 'wait'],
      ['Perps closed a long +$42', '1h', 'ok'], ['Warden: all clear', '2h', 'ok']
    ],
    unread: 3
  };
  function pc(v) { return v.charAt(0) === '\u2212' ? 't-bad' : 't-ok'; }

  APPS.dashboard = { name: 'Dashboard', glyph: '\u25A4', c: '#ffd700', tag: 'Example data', desc: 'A quick look at how your agents are doing, without opening each app.',
    list: [['Total balance', '$', '#ffd700', PNL.total + '. ' + PNL.today + ' today, ' + PNL.week + ' in 7d.']]
      .concat(PNL.apps.map(function (m) {
        var a = APPS[m.id];
        return [a.name, a.glyph, a.c, m.bal + '. ' + m.day + ' today, ' + m.wk + ' in 7d. Now: ' + m.open + '. Last: ' + m.last + '.'];
      }))
      .concat([['Agents', '\u2713', '#00ff6a', PNL.agents + '. Win rate ' + PNL.win + ' over 7 days. Last check: ' + PNL.check + '.']])
      .concat(PNL.alerts.slice(0, 3).map(function (n) { return [n[2] === 'wait' ? 'Needs your OK' : 'Update', '\u2709', n[2] === 'wait' ? '#ffd700' : '#00ff6a', n[0] + ' (' + n[1] + ' ago)']; })) };

  var GRID = ['sniper', 'perps', 'bookie', 'intel', 'gawd', 'autoagent', 'dataminer', 'wiki', 'janitor', 'voice', 'tuner', 'settings'];
  var DOCK = ['knock', 'browser', 'executor', 'warden'];

  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function nb(h) { return h.replace(/AI\/SI/g, '<span class="nb">AI/SI</span>'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function iconHTML(id) {
    var a = APPS[id];
    return '<button type="button" class="ph-app" data-app="' + id + '" aria-label="' + esc(a.name) + '">' +
      '<span class="ph-ico" style="--c:' + a.c + '"><span>' + a.glyph + '</span></span>' +
      '<span class="ph-lbl" style="--c:' + a.c + '">' + esc(a.name) + '</span></button>';
  }

  // Build the single home grid and the dock
  var pagesEl = $('.ph-pages');
  var page = document.createElement('div');
  page.className = 'ph-page one';
  page.innerHTML = GRID.map(iconHTML).join('');
  pagesEl.appendChild(page);
  $('.ph-dock').innerHTML = DOCK.map(iconHTML).join('');

  // Views
  var views = { home: $('.ph-home'), app: $('.ph-appview'), flow: $('.ph-flow') };
  var current = 'home';
  function show(name, focusSel) {
    current = name;
    Object.keys(views).forEach(function (k) {
      var on = k === name;
      views[k].classList.toggle('on', on);
      views[k].setAttribute('aria-hidden', on ? 'false' : 'true');
      if ('inert' in views[k]) views[k].inert = !on;
    });
    $('.ph-homebar').classList.toggle('hide', name === 'home');
    if (focusSel) { var f = $(focusSel, views[name]); if (f && f.focus) f.focus({ preventScroll: true }); }
  }

  function openApp(id) {
    if (id === 'flow') { show('flow', '.ph-back'); return; }
    var a = APPS[id];
    var body;
    if (a.list) {
      body = '<ul class="mt-list">' + a.list.map(function (m) {
        return '<li><span class="mt-ico" style="--c:' + m[2] + '" aria-hidden="true">' + m[1] + '</span>' +
          '<span class="mt-txt"><b>' + esc(m[0]) + '</b><small>' + esc(m[3]) + '</small></span></li>';
      }).join('') + '</ul>';
    } else if (a.thread) {
      body = '<div class="kn-thread">' + a.thread.map(function (m) {
        return '<div class="kn-msg ' + m[0] + '"><small>' + esc(m[1]) + '</small><span>' + esc(m[2]) + '</span></div>';
      }).join('') + '</div>';
    } else {
      var rows = a.rows.map(function (r) {
        return '<li><span>' + esc(r[0]) + '</span><b class="t-' + r[2] + '">' + esc(r[1]) + '</b></li>';
      }).join('');
      var chips = a.chips.map(function (c) { return '<span class="ph-chip">' + esc(c) + '</span>'; }).join('');
      body = '<div class="ph-mode"><span>Mode</span><b>Permission-gated</b></div>' +
        '<ul class="ph-rows">' + rows + '</ul>' +
        '<div class="ph-chips">' + chips + '</div>';
    }
    views.app.innerHTML =
      '<div class="ph-bar"><button type="button" class="ph-back" aria-label="Back to home">\u2039 Home</button><span class="ph-tag">' + esc(a.tag || 'Example preview') + '</span></div>' +
      '<div class="ph-hero"><span class="ph-ico big" style="--c:' + a.c + '"><span>' + a.glyph + '</span></span>' +
      '<h4>' + esc(a.name) + '</h4><p>' + nb(esc(a.desc)) + '</p></div>' + body;
    show('app', '.ph-back');
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button, a') : null;
    if (!t || !root.contains(t)) return;
    if (t.classList.contains('ph-app')) { openApp(t.getAttribute('data-app')); }
    else if (t.classList.contains('ph-widget')) { openApp('flow'); }
    else if (t.classList.contains('pn-page')) { openApp('dashboard'); }
    else if (t.classList.contains('pn-dot')) { pnPage(+t.getAttribute('data-i')); }
    else if (t.classList.contains('ph-back') || t.classList.contains('ph-homebar')) { show('home'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current !== 'home' && root.contains(document.activeElement)) show('home');
  });

  // Clock
  function tick() {
    var d = new Date();
    var h = d.getHours() % 12 || 12, m = ('0' + d.getMinutes()).slice(-2);
    var el = $('.ph-time'); if (el) el.textContent = h + ':' + m;
  }
  tick(); setInterval(tick, 30000);

  // Flow Cycle widget, built from the same-origin widget_data.json
  var NS = 'http://www.w3.org/2000/svg';
  var gid = 0;
  function spark(points, w, h, big) {
    var vals = points.map(function (p) { return p.score; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi - lo < 8) { var mid = (hi + lo) / 2; lo = mid - 4; hi = mid + 4; }
    var padX = 4, padT = 6, padB = 6;
    var xs = function (i) { return padX + (w - padX * 2) * (i / Math.max(1, vals.length - 1)); };
    var ys = function (v) { return padT + (h - padT - padB) * (1 - (v - lo) / (hi - lo)); };
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(v).toFixed(1); }).join('');
    var area = d + 'L' + xs(vals.length - 1).toFixed(1) + ' ' + h + 'L' + xs(0).toFixed(1) + ' ' + h + 'Z';
    var id = 'sg' + (++gid);
    var lx = xs(vals.length - 1), ly = ys(vals[vals.length - 1]);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="' + NS + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00e5a0" stop-opacity=".35"/><stop offset="1" stop-color="#00e5a0" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="#00e5a0" stroke-width="' + (big ? 2.2 : 2) + '" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="' + (big ? 3.4 : 3) + '" fill="#00e5a0"/></svg>';
  }

  function fmtUpdated(iso) {
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    try {
      var o = { timeZone: 'America/New_York' };
      var day = new Date(t).toLocaleDateString('en-US', { timeZone: o.timeZone, month: 'short', day: 'numeric' });
      var tm = new Date(t).toLocaleTimeString('en-US', { timeZone: o.timeZone, hour: 'numeric', minute: '2-digit' });
      return 'Updated ' + day + ', ' + tm + ' ET';
    } catch (e) { return ''; }
  }

  function ladderHTML(ladder, idx, labels) {
    return ladder.map(function (p, i) {
      var c = i === idx ? 'on' : (i < idx ? 'past' : '');
      return '<i class="' + c + '" title="' + esc(p) + '"></i>';
    }).join('');
  }

  function setFallback(on) {
    root.classList.toggle('fb', !!on);
    $$('.wg-fb, .fv-fb').forEach(function (img) { img.hidden = !on; });
  }

  function render(d) {
    var idx = d.position_index;
    var upd = fmtUpdated(d.updated_at);
    $$('.fx-phase').forEach(function (el) { el.textContent = d.phase; });
    $$('.fx-score').forEach(function (el) { el.textContent = Math.round(d.score); });
    $$('.fx-updated').forEach(function (el) { el.textContent = upd; });
    $$('.fx-pos').forEach(function (el) { el.textContent = (idx + 1) + ' of ' + d.ladder.length + ' on the ladder'; });
    $$('.fx-spark').forEach(function (el) { el.innerHTML = spark(d.sparkline, 200, 60, el.classList.contains('big')); });
    $$('.fx-bar').forEach(function (el) { el.innerHTML = ladderHTML(d.ladder, idx); });
    var names = $('.fv-ladder');
    if (names) {
      names.innerHTML = d.ladder.map(function (p, i) {
        return '<span class="' + (i === idx ? 'on' : (i < idx ? 'past' : '')) + '">' + esc(p) + '</span>';
      }).join('');
    }
    $$('.fx-dot').forEach(function (el) { el.className = 'fx-dot live'; });
    setFallback(false);
    root.classList.remove('ld');
  }

  function valid(d) {
    return d && typeof d.phase === 'string' && typeof d.score === 'number' &&
      Array.isArray(d.ladder) && d.ladder.length > 1 && d.ladder.indexOf(d.phase) === d.position_index &&
      Array.isArray(d.sparkline) && d.sparkline.length > 1 &&
      d.sparkline.every(function (p) { return p && typeof p.score === 'number'; });
  }

  // Home-screen dashboard widget: two pages (Wallets & PnL, Agents & alerts), tap opens the Dashboard
  function pnPage(i) { var tr = $('.pn-track'); if (tr) tr.scrollTo({ left: tr.clientWidth * i, behavior: 'smooth' }); }
  function buildPnl() {
    var el = $('.ph-pnl'); if (!el) return;
    var eq = PNL.equity.map(function (v) { return { score: v }; });
    var rows = PNL.apps.map(function (m) {
      var a = APPS[m.id];
      return '<span class="pn-row" style="--c:' + a.c + '"><b class="pn-n">' + esc(a.name) + '</b><b class="pn-bal">' + esc(m.bal) + '</b>' +
        '<span class="pn-d ' + pc(m.day) + '">' + esc(m.day) + '</span>' +
        '<span class="pn-tr"><small>Now</small> ' + esc(m.nowS) + '</span>' +
        '<span class="pn-tr"><small>Last</small> <b class="' + pc(m.lastS) + '">' + esc(m.lastS) + '</b></span></span>';
    }).join('');
    var p1 = '<button type="button" class="pn-page" aria-label="Wallets and PnL, example data. Open the dashboard">' +
      '<span class="pn-tot"><span class="pn-tl"><small>Total balance</small><b>' + PNL.total + '</b><em class="t-ok">' + PNL.today + ' today</em></span>' +
      '<span class="pn-tr2"><span class="pn-ex">Example data</span><span class="pn-spark" aria-hidden="true">' + spark(eq, 200, 60, false) + '</span></span></span>' +
      '<span class="pn-rows">' + rows + '</span></button>';
    var tiles = [['Agents', PNL.agents, 't-ok'], ['Win rate', PNL.win, 't-ok'], ['Last check', 'Warden 2m', 't-info']]
      .map(function (t) { return '<span class="pn-tile"><small>' + t[0] + '</small><b class="' + t[2] + '">' + t[1] + '</b></span>'; }).join('') +
      '<span class="pn-tile pn-flow"><small><i class="fx-dot"></i>Flow live</small><b><span class="fx-phase">Loading</span> &middot; <span class="fx-score">--</span></b></span>';
    var al = PNL.alerts.slice(0, 2).map(function (n) {
      return '<span class="pn-nt"><i class="' + n[2] + '"></i><span>' + esc(n[0]) + '</span><small>' + n[1] + '</small></span>';
    }).join('');
    var p2 = '<button type="button" class="pn-page" aria-label="Agents and alerts, example data. Open the dashboard">' +
      '<span class="pn-head"><span class="pn-k">Agents &amp; alerts <i class="pn-cnt" aria-label="' + PNL.unread + ' unread">' + PNL.unread + ' new</i></span><span class="pn-ex">Example data</span></span>' +
      '<span class="pn-tiles">' + tiles + '</span><span class="pn-alerts">' + al + '</span></button>';
    el.innerHTML = '<div class="pn-track">' + p1 + p2 + '</div>' +
      '<div class="pn-dots"><button type="button" class="pn-dot on" data-i="0" aria-label="Wallets and PnL"></button><button type="button" class="pn-dot" data-i="1" aria-label="Agents and alerts"></button></div>';
    var tr = $('.pn-track', el), dots = $$('.pn-dot', el);
    tr.addEventListener('scroll', function () {
      var i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
      dots.forEach(function (x, k) { x.classList.toggle('on', k === i); });
    }, { passive: true });
  }
  buildPnl();

  var haveData = false;
  function load() {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 9000) : null;
    fetch(SRC + '?t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (!valid(d)) throw new Error('bad shape');
        haveData = true;
        render(d);
      })
      .catch(function () {
        // Keep whatever is on screen if we already have data; otherwise show the static render.
        if (!haveData) { setFallback(true); root.classList.remove('ld'); }
      })
      .then(function () { if (timer) clearTimeout(timer); });
  }

  root.classList.add('ld');
  load();
  setInterval(function () { if (!document.hidden) load(); }, 3600000);
})();
