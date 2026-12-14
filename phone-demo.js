(function () {
  'use strict';
  var root = document.getElementById('josPhone');
  if (!root) return;

  // Same-origin, public-safe snapshot (phase, score, ladder, sparkline). Never the raw engine files.
  var SRC = 'widget_data.json';
  var PHASES = ['Anger', 'Depression', 'Capitulation', 'Panic', 'Denial', 'Anxiety', 'Complacency', 'Disbelief', 'Hope', 'Optimism', 'Belief', 'Thrill', 'Euphoria'];

  var APPS = {
    flow: { name: 'Flow Cycle', glyph: '\u223F', c: '#9b30ff' },
    gawd: { name: 'Gawd', glyph: '\u25B6', c: '#ffd700', desc: 'Turns one idea into a finished film or ad.',
      rows: [['Idea', 'A 30-second ad', 'info'], ['Writers\u2019 room', 'Pitching concepts', 'wait'], ['Shot list', '12 shots planned', 'ok'], ['Final cut', 'In review', 'wait']], chips: ['Approve cut', 'Send back'] },
    sniper: { name: 'Meme Sniper', glyph: '\u25CE', c: '#00ff6a', desc: 'Scans Solana for new meme coins and trades them inside your rules.',
      rows: [['New launch', 'Spotted', 'info'], ['Your rules', 'Passed', 'ok'], ['Next move', 'Waiting for your OK', 'wait']], chips: ['Approve', 'Skip'] },
    bookie: { name: 'Line Bookie', glyph: '\u2691', c: '#ffd700', desc: 'Sets your sports bets on prediction markets like Kalshi and Polymarket.',
      rows: [['Game', 'Team A vs Team B', 'info'], ['Edge', 'Found', 'ok'], ['Bet', 'Waiting for your OK', 'wait']], chips: ['Place bet', 'Pass'] },
    perps: { name: 'Perps', glyph: '\u21C5', c: '#ff3b4a', desc: 'Trades crypto perpetual futures with leverage, inside limits you set.',
      rows: [['Position', 'Long, 3x', 'info'], ['Stop', 'Set', 'ok'], ['Risk', 'Inside your limit', 'ok']], chips: ['Close', 'Adjust'] },
    tube: { name: 'Tube', glyph: '\u25A3', c: '#ff3b4a', desc: 'Your YouTube helper: plans long-form videos and gets them ready to upload.',
      rows: [['Next video', 'Draft ready', 'ok'], ['Thumbnail', '3 options', 'info'], ['Upload', 'Waiting for your OK', 'wait']], chips: ['Approve', 'Edit'] },
    mod: { name: 'The Right Mod', glyph: '\u2692', c: '#00ff6a', desc: 'Your car-mods helper: plans builds, tracks parts and finds what fits.',
      rows: [['Build', 'Stage 1 plan', 'info'], ['Parts', '4 matched', 'ok'], ['Budget', 'Inside your cap', 'ok']], chips: ['View plan', 'Add part'] },
    social: { name: 'Social', glyph: '\u2726', c: '#9b30ff', desc: 'Posts for you and links your agent with every other agent on JOS.',
      rows: [['Draft post', 'Ready', 'ok'], ['Agent chat', '3 new messages', 'info'], ['Publish', 'Waiting for your OK', 'wait']], chips: ['Publish', 'Edit'] },
    clipper: { name: 'PSN GTA Clipper', glyph: '\u2702', c: '#ffd700', desc: 'Grabs your GTA clips from PlayStation Network and gets them ready to post.',
      rows: [['New clips', '5 found', 'info'], ['Trimmed', 'Ready', 'ok'], ['Post', 'Waiting for your OK', 'wait']], chips: ['Post', 'Skip'] },
    intel: { name: 'World Intel', glyph: '\u25C9', c: '#9b30ff', desc: 'Tracks world events and breaking news so your agent knows what is moving markets.',
      rows: [['Breaking', '2 new stories', 'info'], ['Market impact', 'Flagged', 'wait'], ['Briefing', 'Sent to your agent', 'ok']], chips: ['Open brief', 'Mute'] },
    tuner: { name: 'Code Tuner', glyph: '\u2699', c: '#00ff6a', desc: 'Keeps tuning your apps\u2019 code so they run sharper over time.',
      rows: [['Scan', 'Complete', 'ok'], ['Suggested fixes', '3', 'info'], ['Apply', 'Waiting for your OK', 'wait']], chips: ['Apply', 'Review'] },
    overseer: { name: 'Overseer', glyph: '\u263E', c: '#ffd700', desc: 'Checks your whole setup every night and flags what needs attention.',
      rows: [['Last check', 'Last night', 'info'], ['Apps healthy', 'All good', 'ok'], ['Needs attention', 'Nothing', 'ok']], chips: ['Run check', 'History'] },
    janitor: { name: 'Janitor', glyph: '\u2727', c: '#9b30ff', desc: 'Cleans up old logs and clutter so your phone stays fast and tidy.',
      rows: [['Old logs', 'Found', 'info'], ['Space to free', 'Ready', 'ok'], ['Clean up', 'Waiting for your OK', 'wait']], chips: ['Clean up', 'Later'] },
    warden: { name: 'Warden', glyph: '\u26E8', c: '#ff3b4a', desc: 'Watches over your system and flags anything off.',
      rows: [['Watching', 'All apps', 'ok'], ['Alerts', 'None', 'ok'], ['Last scan', 'Just now', 'info']], chips: ['Scan now', 'Rules'] },
    miner: { name: 'Data Miner', glyph: '\u26CF', c: '#ffd700', desc: 'Digs up and checks the data your agent runs on.',
      rows: [['Sources', '21 tracked', 'info'], ['Checks', 'Passing', 'ok'], ['Gaps', 'None found', 'ok']], chips: ['Refresh', 'Sources'] },
    browser: { name: 'Browser', glyph: '\u2315', c: '#00ff6a', desc: 'Browses the web and pulls the data your agent needs.',
      rows: [['Task', 'Read a page', 'info'], ['Pulled', 'Clean data', 'ok'], ['Handed to', 'Your agent', 'ok']], chips: ['New task', 'History'] },
    executor: { name: 'Executor', glyph: '\u2715', c: '#e9e6f0', desc: 'Carries out the actions your agent plans, like posting, only as far as your rules allow.',
      rows: [['Queued', '2 actions', 'info'], ['Rules check', 'Passed', 'ok'], ['Run', 'Waiting for your OK', 'wait']], chips: ['Run', 'Hold'] }
  };

  var PAGES = [
    ['flow', 'gawd', 'sniper', 'bookie', 'perps', 'tube', 'mod', 'social'],
    ['clipper', 'intel', 'tuner', 'overseer', 'janitor']
  ];
  var DOCK = ['browser', 'warden', 'miner', 'executor'];

  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function iconHTML(id) {
    var a = APPS[id];
    return '<button type="button" class="ph-app" data-app="' + id + '" aria-label="' + esc(a.name) + '">' +
      '<span class="ph-ico" style="--c:' + a.c + '"><span>' + a.glyph + '</span></span>' +
      '<span class="ph-lbl" style="--c:' + a.c + '">' + esc(a.name) + '</span></button>';
  }

  // Build the icon pages, dots and dock
  var pagesEl = $('.ph-pages');
  var dotsEl = $('.ph-dots');
  PAGES.forEach(function (ids, i) {
    var p = document.createElement('div');
    p.className = 'ph-page';
    p.innerHTML = ids.map(iconHTML).join('');
    pagesEl.appendChild(p);
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'ph-dot' + (i === 0 ? ' on' : '');
    d.setAttribute('aria-label', 'Page ' + (i + 1));
    d.addEventListener('click', function () { pagesEl.scrollTo({ left: i * pagesEl.clientWidth, behavior: 'smooth' }); });
    dotsEl.appendChild(d);
  });
  $('.ph-dock').innerHTML = DOCK.map(iconHTML).join('');
  pagesEl.addEventListener('scroll', function () {
    var i = Math.round(pagesEl.scrollLeft / Math.max(1, pagesEl.clientWidth));
    $$('.ph-dot').forEach(function (d, n) { d.classList.toggle('on', n === i); });
  }, { passive: true });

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
    var rows = a.rows.map(function (r) {
      return '<li><span>' + esc(r[0]) + '</span><b class="t-' + r[2] + '">' + esc(r[1]) + '</b></li>';
    }).join('');
    var chips = a.chips.map(function (c) { return '<span class="ph-chip">' + esc(c) + '</span>'; }).join('');
    views.app.innerHTML =
      '<div class="ph-bar"><button type="button" class="ph-back" aria-label="Back to home">\u2039 Home</button><span class="ph-tag">Example preview</span></div>' +
      '<div class="ph-hero"><span class="ph-ico big" style="--c:' + a.c + '"><span>' + a.glyph + '</span></span>' +
      '<h4>' + esc(a.name) + '</h4><p>' + esc(a.desc) + '</p></div>' +
      '<div class="ph-mode"><span>Mode</span><b>Permission-gated</b></div>' +
      '<ul class="ph-rows">' + rows + '</ul>' +
      '<div class="ph-chips">' + chips + '</div>';
    show('app', '.ph-back');
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button, a') : null;
    if (!t || !root.contains(t)) return;
    if (t.classList.contains('ph-app')) { openApp(t.getAttribute('data-app')); }
    else if (t.classList.contains('ph-widget')) { openApp('flow'); }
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
  setInterval(function () { if (!document.hidden) load(); }, 900000);
})();
