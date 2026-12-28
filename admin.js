(function () {
  'use strict';

  var Jos = window.JosSupabase;
  var statusEl = document.getElementById('admin-status');
  var setupNotice = document.getElementById('setup-notice');
  var previewNotice = document.getElementById('preview-notice');
  var loginPanel = document.getElementById('admin-login');
  var deniedPanel = document.getElementById('admin-denied');
  var appPanel = document.getElementById('admin-app');
  var shell = document.getElementById('admin-shell');
  var signinForm = document.getElementById('admin-signin-form');
  var signinMsg = document.getElementById('admin-signin-msg');
  var customersStatus = document.getElementById('customers-status');
  var customersBody = document.getElementById('customers-body');
  var customersCards = document.getElementById('customers-cards');
  var customersTableWrap = document.getElementById('customers-table-wrap');
  var searchInput = document.getElementById('customer-search');
  var filterSelect = document.getElementById('customer-filter');
  var exportBtn = document.getElementById('export-csv');
  var updateForm = document.getElementById('update-form');
  var updateMsg = document.getElementById('update-msg');
  var updatesStatus = document.getElementById('admin-updates-status');
  var updatesList = document.getElementById('admin-updates-list');
  var customers = [];
  var updates = [];
  var busy = false;
  var adminUser = null;
  var previewMode = /(?:\?|&)preview=1(?:&|$)/.test(location.search);
  var currentView = 'overview';
  var customerView = 'cards';
  var updateFilter = 'all';

  function isPreview() {
    return previewMode;
  }

  function setStatus(text) {
    statusEl.hidden = !text;
    statusEl.textContent = text || '';
  }

  function showLogin() {
    loginPanel.hidden = false;
    deniedPanel.hidden = true;
    appPanel.hidden = true;
    setStatus('');
  }

  function showDenied() {
    loginPanel.hidden = true;
    deniedPanel.hidden = false;
    appPanel.hidden = true;
    setStatus('');
  }

  function showApp() {
    loginPanel.hidden = true;
    deniedPanel.hidden = true;
    appPanel.hidden = false;
    setStatus('');
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(value);
  }

  function svgIcon(path) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
  }

  function filteredCustomers() {
    var q = Jos.trim(searchInput.value).toLowerCase();
    var filter = filterSelect.value;
    return customers.filter(function (row) {
      var email = String(row.email || '').toLowerCase();
      var name = String(row.display_name || '').toLowerCase();
      var matchesQuery = !q || email.indexOf(q) !== -1 || name.indexOf(q) !== -1;
      var matchesFilter = filter === 'all' ||
        (filter === 'optin' && row.marketing_opt_in) ||
        (filter === 'optout' && !row.marketing_opt_in) ||
        (filter === 'admins' && row.role === 'admin');
      return matchesQuery && matchesFilter;
    });
  }

  function filteredUpdates() {
    return updates.filter(function (row) {
      if (updateFilter === 'published') return !!row.published;
      if (updateFilter === 'drafts') return !row.published;
      return true;
    });
  }

  function weekCount() {
    var cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return customers.filter(function (row) {
      var time = new Date(row.created_at).getTime();
      return !isNaN(time) && time >= cutoff;
    }).length;
  }

  function renderSpark() {
    var chart = document.getElementById('signup-spark');
    if (!chart) return;
    chart.innerHTML = '';
    var days = 14;
    var buckets = [];
    var i;
    for (i = 0; i < days; i += 1) buckets.push(0);
    customers.forEach(function (row) {
      var time = new Date(row.created_at).getTime();
      if (isNaN(time)) return;
      var age = Math.floor((Date.now() - time) / (24 * 60 * 60 * 1000));
      if (age >= 0 && age < days) buckets[days - 1 - age] += 1;
    });
    var max = Math.max.apply(null, buckets.concat([1]));
    buckets.forEach(function (count, index) {
      var col = document.createElement('div');
      var lit = Math.max(1, Math.round((count / max) * 8));
      var recent = index >= days - 4;
      col.className = 'dot-col' + (recent && count ? ' on' : '');
      for (i = 0; i < 8; i += 1) {
        var dot = document.createElement('i');
        if (count && i < lit) dot.className = 'lit';
        col.appendChild(dot);
      }
      if (!count) {
        col.className = 'dot-col';
      }
      chart.appendChild(col);
    });
  }

  function renderCounts() {
    var optin = customers.filter(function (row) { return row.marketing_opt_in; }).length;
    var admins = customers.filter(function (row) { return row.role === 'admin'; }).length;
    var published = updates.filter(function (row) { return row.published; }).length;
    var drafts = updates.length - published;
    var pct = customers.length ? Math.round((optin / customers.length) * 100) : 0;
    setText('stat-total', customers.length);
    setText('stat-optin', optin);
    setText('stat-updates', published);
    setText('count-all', customers.length);
    setText('count-optin', optin);
    setText('count-admins', admins);
    setText('count-published', published);
    setText('count-drafts', drafts);
    setText('customers-count-pill', filteredCustomers().length);
    setText('updates-count-pill', filteredUpdates().length);
    setText('kpi-signup-pill', weekCount() + ' this week');
    setText('kpi-optin-pill', pct + '%');
    setText('kpi-updates-pill', published ? 'Live' : 'None live');
    renderSpark();
  }

  function customerCard(row) {
    var card = document.createElement('article');
    card.className = 'inner-card';
    var top = document.createElement('div');
    top.className = 'inner-card-top';
    var kicker = document.createElement('span');
    kicker.className = 'inner-kicker';
    kicker.innerHTML = svgIcon('<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.5 19"/>') + ' Customer';
    var pills = document.createElement('div');
    pills.style.display = 'flex';
    pills.style.gap = '8px';
    var role = document.createElement('span');
    role.className = 'status-pill ' + (row.role === 'admin' ? 'gold' : 'muted');
    role.textContent = row.role === 'admin' ? 'ADMIN' : 'USER';
    var opt = document.createElement('span');
    opt.className = 'status-pill ' + (row.marketing_opt_in ? 'emerald' : 'muted');
    opt.textContent = row.marketing_opt_in ? 'OPTED IN' : 'OPTED OUT';
    pills.appendChild(role);
    pills.appendChild(opt);
    top.appendChild(kicker);
    top.appendChild(pills);
    var title = document.createElement('h3');
    title.textContent = row.display_name || row.email || 'Customer';
    var email = document.createElement('p');
    email.textContent = row.email || '';
    var foot = document.createElement('div');
    foot.className = 'inner-card-foot';
    var stamp = document.createElement('span');
    stamp.innerHTML = svgIcon('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>') + (Jos.formatDate(row.created_at) || 'Unknown date');
    foot.appendChild(stamp);
    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(email);
    card.appendChild(foot);
    return card;
  }

  function renderCustomers() {
    var rows = filteredCustomers();
    customersBody.innerHTML = '';
    customersCards.innerHTML = '';
    renderCounts();
    customersTableWrap.hidden = customerView !== 'table';
    customersCards.hidden = customerView !== 'cards';

    if (!customers.length) {
      customersStatus.hidden = false;
      customersStatus.textContent = isPreview() ? 'No live customer rows in this layout preview.' : 'No customers have signed up yet.';
      return;
    }
    if (!rows.length) {
      customersStatus.hidden = false;
      customersStatus.textContent = 'No customers match that search.';
      return;
    }
    customersStatus.hidden = true;
    rows.forEach(function (row) {
      var tr = document.createElement('tr');
      [row.email || '', row.display_name || '', Jos.formatDate(row.created_at), row.marketing_opt_in ? 'Yes' : 'No', row.role === 'admin' ? 'Admin' : 'User'].forEach(function (value) {
        var td = document.createElement('td');
        td.textContent = value;
        tr.appendChild(td);
      });
      customersBody.appendChild(tr);
      customersCards.appendChild(customerCard(row));
    });
  }

  function csvEscape(value) {
    var text = String(value == null ? '' : value);
    if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function exportCsv() {
    var rows = filteredCustomers();
    if (!rows.length) {
      customersStatus.hidden = false;
      customersStatus.textContent = 'There are no customers to export.';
      setView('customers');
      return;
    }
    var lines = ['email,display_name,created_at,marketing_opt_in,signup_source'];
    rows.forEach(function (row) {
      lines.push([
        csvEscape(row.email),
        csvEscape(row.display_name),
        csvEscape(row.created_at),
        csvEscape(row.marketing_opt_in ? 'true' : 'false'),
        csvEscape(row.signup_source)
      ].join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'jos-customers.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function resetUpdateForm() {
    document.getElementById('update-id').value = '';
    document.getElementById('update-title').value = '';
    document.getElementById('update-category').value = 'General';
    document.getElementById('update-body').value = '';
    document.getElementById('update-published').checked = true;
    document.getElementById('update-submit').textContent = 'Publish update';
    document.getElementById('update-submit').setAttribute('data-label', 'Publish update');
    document.getElementById('update-cancel').hidden = true;
  }

  function renderUpdates() {
    var rows = filteredUpdates();
    updatesList.innerHTML = '';
    renderCounts();
    if (!updates.length) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = isPreview() ? 'No live updates in this layout preview.' : 'No updates yet. Publish the first one above.';
      return;
    }
    if (!rows.length) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = 'No updates match that filter.';
      return;
    }
    updatesStatus.hidden = true;
    rows.forEach(function (row) {
      var item = document.createElement('article');
      item.className = 'inner-card';
      var top = document.createElement('div');
      top.className = 'inner-card-top';
      var kicker = document.createElement('span');
      kicker.className = 'inner-kicker';
      kicker.innerHTML = svgIcon('<path d="M5 5h14v11H8l-3 3V5z"/>') + (row.category || 'General');
      var pill = document.createElement('span');
      pill.className = 'status-pill ' + (row.published ? 'emerald' : 'muted');
      pill.textContent = row.published ? 'PUBLISHED' : 'DRAFT';
      top.appendChild(kicker);
      top.appendChild(pill);
      var title = document.createElement('h3');
      title.textContent = row.title || 'Update';
      var body = document.createElement('p');
      body.textContent = row.body || '';
      var foot = document.createElement('div');
      foot.className = 'inner-card-foot';
      var stamp = document.createElement('span');
      stamp.innerHTML = svgIcon('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>') + (Jos.formatDate(row.created_at) || '');
      foot.appendChild(stamp);
      var actions = document.createElement('div');
      actions.className = 'update-actions';
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn ghost compact-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', function () { startEdit(row); });
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn ghost compact-btn';
      toggleBtn.textContent = row.published ? 'Unpublish' : 'Publish';
      toggleBtn.addEventListener('click', function () { togglePublish(row, toggleBtn); });
      actions.appendChild(editBtn);
      actions.appendChild(toggleBtn);
      item.appendChild(top);
      item.appendChild(title);
      item.appendChild(body);
      item.appendChild(foot);
      item.appendChild(actions);
      updatesList.appendChild(item);
    });
  }

  function startEdit(row) {
    setView('updates');
    document.getElementById('update-id').value = row.id;
    document.getElementById('update-title').value = row.title || '';
    document.getElementById('update-category').value = row.category || 'General';
    document.getElementById('update-body').value = row.body || '';
    document.getElementById('update-published').checked = !!row.published;
    document.getElementById('update-submit').textContent = 'Save update';
    document.getElementById('update-submit').setAttribute('data-label', 'Save update');
    document.getElementById('update-cancel').hidden = false;
    document.getElementById('update-title').focus();
    Jos.showMessage(updateMsg, '', '');
  }

  function setView(view) {
    currentView = view || 'overview';
    document.getElementById('view-overview').hidden = currentView !== 'overview';
    document.getElementById('view-customers').hidden = currentView !== 'customers';
    document.getElementById('view-updates').hidden = currentView !== 'updates';
    document.getElementById('work-title').textContent = currentView === 'customers' ? 'Customers' : currentView === 'updates' ? 'Updates' : 'Overview';
    document.getElementById('work-sub').textContent = currentView === 'customers'
      ? 'Search, filter, and export signed-up JOS accounts.'
      : currentView === 'updates'
        ? 'Compose, publish, edit, or unpublish product updates.'
        : 'Signup totals, marketing reach, and the latest JOS updates.';
    document.getElementById('crumb-page').innerHTML = currentView === 'customers'
      ? svgIcon('<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.5 19"/>') + ' Customers'
      : currentView === 'updates'
        ? svgIcon('<path d="M5 5h14v11H8l-3 3V5z"/>') + ' Updates'
        : svgIcon('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>') + ' Overview';
    Array.prototype.forEach.call(document.querySelectorAll('.side-link, .side-filter, .side-action[data-view]'), function (el) {
      var match = el.getAttribute('data-view') === currentView && !el.getAttribute('data-filter') && !el.getAttribute('data-update-filter');
      if (el.classList.contains('side-filter')) {
        match = el.getAttribute('data-view') === currentView && (
          (el.getAttribute('data-filter') && el.getAttribute('data-filter') === filterSelect.value) ||
          (el.getAttribute('data-update-filter') && el.getAttribute('data-update-filter') === updateFilter)
        );
      }
      el.classList.toggle('on', !!match);
    });
    shell.classList.remove('drawer-open');
  }

  async function loadCustomers() {
    customersStatus.hidden = false;
    customersStatus.textContent = 'Loading customers...';
    var sb = Jos.getClient();
    var result = await sb
      .from('profiles')
      .select('id, email, display_name, role, marketing_opt_in, signup_source, created_at')
      .order('created_at', { ascending: false });
    if (result.error) {
      customers = [];
      customersBody.innerHTML = '';
      customersCards.innerHTML = '';
      customersStatus.hidden = false;
      customersStatus.textContent = Jos.friendlyError(result.error, 'Could not load customers.');
      renderCounts();
      return;
    }
    customers = result.data || [];
    renderCustomers();
  }

  async function loadUpdates() {
    updatesStatus.hidden = false;
    updatesStatus.textContent = 'Loading updates...';
    var sb = Jos.getClient();
    var result = await sb
      .from('jos_updates')
      .select('id, title, body, category, published, created_by, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (result.error) {
      updates = [];
      updatesList.innerHTML = '';
      updatesStatus.hidden = false;
      updatesStatus.textContent = Jos.friendlyError(result.error, 'Could not load updates.');
      renderCounts();
      return;
    }
    updates = result.data || [];
    renderUpdates();
  }

  async function togglePublish(row, button) {
    if (busy || isPreview()) return;
    busy = true;
    Jos.setBusy(button, true, row.published ? 'Unpublishing...' : 'Publishing...');
    try {
      var sb = Jos.getClient();
      var result = await sb.from('jos_updates').update({ published: !row.published }).eq('id', row.id);
      if (result.error) throw result.error;
      await loadUpdates();
    } catch (error) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = Jos.friendlyError(error, 'Could not change publish status.');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  }

  async function requireAdmin(session) {
    if (!session || !session.user) {
      adminUser = null;
      showLogin();
      return false;
    }
    setStatus('Checking admin access...');
    loginPanel.hidden = true;
    deniedPanel.hidden = true;
    appPanel.hidden = true;
    var sb = Jos.getClient();
    var result = await sb.from('profiles').select('id, email, display_name, role').eq('id', session.user.id).maybeSingle();
    if (result.error) {
      showDenied();
      return false;
    }
    if (!result.data || result.data.role !== 'admin') {
      showDenied();
      return false;
    }
    adminUser = session.user;
    document.getElementById('admin-who').textContent = result.data.email || session.user.email || 'admin';
    showApp();
    setView('overview');
    await Promise.all([loadCustomers(), loadUpdates()]);
    return true;
  }

  function showPreview() {
    previewNotice.hidden = false;
    document.getElementById('admin-who').textContent = 'Layout preview';
    showApp();
    customers = [];
    updates = [];
    renderCustomers();
    renderUpdates();
    setView('overview');
    Array.prototype.forEach.call(updateForm.elements, function (el) { el.disabled = true; });
    exportBtn.disabled = true;
  }

  async function boot() {
    if (isPreview()) {
      if (!Jos.configured()) setupNotice.hidden = false;
      showPreview();
      return;
    }
    if (!Jos.configured() || !Jos.libraryReady()) {
      setupNotice.hidden = false;
      if (!Jos.libraryReady() && Jos.configured()) {
        setupNotice.querySelector('p').textContent = 'The account library failed to load. Check your connection and reload this page.';
      }
      showLogin();
      Array.prototype.forEach.call(signinForm.elements, function (el) { el.disabled = true; });
      return;
    }
    var sb = Jos.getClient();
    var sessionResult = await sb.auth.getSession();
    await requireAdmin(sessionResult.data && sessionResult.data.session);
    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'SIGNED_OUT') {
        adminUser = null;
        showLogin();
      }
    });
  }

  signinForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    if (!Jos.configured() || !Jos.getClient()) {
      Jos.showMessage(signinMsg, 'Account service is not configured yet.', 'err');
      return;
    }
    var email = Jos.trim(document.getElementById('admin-email').value);
    var password = document.getElementById('admin-password').value;
    var button = signinForm.querySelector('button[type="submit"]');
    if (!Jos.validEmail(email)) {
      Jos.showMessage(signinMsg, 'Please enter a valid email address.', 'err');
      return;
    }
    if (!password) {
      Jos.showMessage(signinMsg, 'Enter your password.', 'err');
      return;
    }
    busy = true;
    Jos.setBusy(button, true, 'Signing in...');
    Jos.showMessage(signinMsg, '', '');
    try {
      var sb = Jos.getClient();
      var result = await sb.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      var allowed = await requireAdmin(result.data.session);
      if (!allowed) Jos.showMessage(signinMsg, '', '');
    } catch (error) {
      showLogin();
      Jos.showMessage(signinMsg, Jos.friendlyError(error, 'Could not sign in. Please try again.'), 'err');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  });

  updateForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy || !adminUser || isPreview()) return;
    var id = document.getElementById('update-id').value;
    var title = Jos.trim(document.getElementById('update-title').value);
    var category = document.getElementById('update-category').value;
    var body = Jos.trim(document.getElementById('update-body').value);
    var published = document.getElementById('update-published').checked;
    var button = document.getElementById('update-submit');
    if (!title) {
      Jos.showMessage(updateMsg, 'Add a title for this update.', 'err');
      return;
    }
    if (!body) {
      Jos.showMessage(updateMsg, 'Add the update text.', 'err');
      return;
    }
    busy = true;
    Jos.setBusy(button, true, id ? 'Saving...' : 'Publishing...');
    Jos.showMessage(updateMsg, '', '');
    try {
      var sb = Jos.getClient();
      var payload = { title: title, body: body, category: category, published: published };
      var result;
      if (id) {
        result = await sb.from('jos_updates').update(payload).eq('id', id);
      } else {
        payload.created_by = adminUser.id;
        result = await sb.from('jos_updates').insert(payload);
      }
      if (result.error) throw result.error;
      resetUpdateForm();
      Jos.showMessage(updateMsg, id ? 'Update saved.' : 'Update published.', 'ok');
      await loadUpdates();
    } catch (error) {
      Jos.showMessage(updateMsg, Jos.friendlyError(error, 'Could not save the update.'), 'err');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  });

  document.getElementById('update-cancel').addEventListener('click', function () {
    resetUpdateForm();
    Jos.showMessage(updateMsg, '', '');
  });

  searchInput.addEventListener('input', renderCustomers);
  filterSelect.addEventListener('change', function () {
    renderCustomers();
    setView('customers');
  });
  exportBtn.addEventListener('click', exportCsv);
  document.getElementById('side-export').addEventListener('click', exportCsv);

  document.getElementById('sidebar-toggle').addEventListener('click', function () {
    if (window.matchMedia('(max-width:980px)').matches) shell.classList.remove('drawer-open');
    else shell.classList.toggle('collapsed');
  });
  document.getElementById('sidebar-open').addEventListener('click', function () {
    shell.classList.add('drawer-open');
  });
  document.getElementById('sidebar-open-login').addEventListener('click', function () {
    shell.classList.add('drawer-open');
  });

  Array.prototype.forEach.call(document.querySelectorAll('.side-group-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var group = btn.parentNode;
      var open = btn.getAttribute('aria-expanded') !== 'false';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      group.classList.toggle('closed', open);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (el) {
    el.addEventListener('click', function () {
      if (el.getAttribute('data-filter')) filterSelect.value = el.getAttribute('data-filter');
      if (el.getAttribute('data-update-filter')) {
        updateFilter = el.getAttribute('data-update-filter');
        Array.prototype.forEach.call(document.querySelectorAll('.pill-tab[data-update-filter]'), function (tab) {
          tab.classList.toggle('on', tab.getAttribute('data-update-filter') === updateFilter);
        });
      }
      setView(el.getAttribute('data-view'));
      if (currentView === 'customers') renderCustomers();
      if (currentView === 'updates') renderUpdates();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-customer-view]'), function (btn) {
    btn.addEventListener('click', function () {
      customerView = btn.getAttribute('data-customer-view');
      Array.prototype.forEach.call(document.querySelectorAll('[data-customer-view]'), function (tab) {
        tab.classList.toggle('on', tab === btn);
      });
      renderCustomers();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.pill-tab[data-update-filter]'), function (btn) {
    btn.addEventListener('click', function () {
      updateFilter = btn.getAttribute('data-update-filter');
      Array.prototype.forEach.call(document.querySelectorAll('.pill-tab[data-update-filter]'), function (tab) {
        tab.classList.toggle('on', tab === btn);
      });
      renderUpdates();
    });
  });

  async function signOutAdmin() {
    var sb = Jos.getClient();
    if (sb) await sb.auth.signOut();
    adminUser = null;
    showLogin();
  }

  document.getElementById('admin-signout').addEventListener('click', signOutAdmin);
  document.getElementById('denied-signout').addEventListener('click', signOutAdmin);

  boot().catch(function (error) {
    setStatus(Jos.friendlyError(error, 'Could not start the portal. Please reload.'));
  });
})();
