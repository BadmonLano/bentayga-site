(function () {
  'use strict';

  var Jos = window.JosSupabase;
  var statusEl = document.getElementById('admin-status');
  var setupNotice = document.getElementById('setup-notice');
  var loginPanel = document.getElementById('admin-login');
  var deniedPanel = document.getElementById('admin-denied');
  var appPanel = document.getElementById('admin-app');
  var signinForm = document.getElementById('admin-signin-form');
  var signinMsg = document.getElementById('admin-signin-msg');
  var customersStatus = document.getElementById('customers-status');
  var customersBody = document.getElementById('customers-body');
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

  function filteredCustomers() {
    var q = Jos.trim(searchInput.value).toLowerCase();
    var filter = filterSelect.value;
    return customers.filter(function (row) {
      var email = String(row.email || '').toLowerCase();
      var name = String(row.display_name || '').toLowerCase();
      var matchesQuery = !q || email.indexOf(q) !== -1 || name.indexOf(q) !== -1;
      var matchesFilter = filter === 'all' ||
        (filter === 'optin' && row.marketing_opt_in) ||
        (filter === 'optout' && !row.marketing_opt_in);
      return matchesQuery && matchesFilter;
    });
  }

  function renderCustomers() {
    var rows = filteredCustomers();
    customersBody.innerHTML = '';
    document.getElementById('stat-total').textContent = String(customers.length);
    document.getElementById('stat-optin').textContent = String(customers.filter(function (row) { return row.marketing_opt_in; }).length);

    if (!customers.length) {
      customersStatus.hidden = false;
      customersStatus.textContent = 'No customers have signed up yet.';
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
      [row.email || '', row.display_name || '', Jos.formatDate(row.created_at), row.marketing_opt_in ? 'Yes' : 'No'].forEach(function (value) {
        var td = document.createElement('td');
        td.textContent = value;
        tr.appendChild(td);
      });
      customersBody.appendChild(tr);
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
    updatesList.innerHTML = '';
    document.getElementById('stat-updates').textContent = String(updates.filter(function (row) { return row.published; }).length);
    if (!updates.length) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = 'No updates yet. Publish the first one above.';
      return;
    }
    updatesStatus.hidden = true;
    updates.forEach(function (row) {
      var item = document.createElement('article');
      item.className = 'update-item' + (row.published ? '' : ' unpublished');
      var meta = document.createElement('p');
      meta.className = 'update-meta';
      meta.textContent = (row.published ? 'Published' : 'Unpublished') + ' · ' + (row.category || 'General') + ' · ' + Jos.formatDate(row.created_at);
      var title = document.createElement('h3');
      title.textContent = row.title || 'Update';
      var body = document.createElement('p');
      body.textContent = row.body || '';
      var actions = document.createElement('div');
      actions.className = 'update-actions';
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn ghost';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', function () { startEdit(row); });
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn ghost';
      toggleBtn.textContent = row.published ? 'Unpublish' : 'Publish';
      toggleBtn.addEventListener('click', function () { togglePublish(row, toggleBtn); });
      actions.appendChild(editBtn);
      actions.appendChild(toggleBtn);
      item.appendChild(meta);
      item.appendChild(title);
      item.appendChild(body);
      item.appendChild(actions);
      updatesList.appendChild(item);
    });
  }

  function startEdit(row) {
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
      customersStatus.hidden = false;
      customersStatus.textContent = Jos.friendlyError(result.error, 'Could not load customers.');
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
      return;
    }
    updates = result.data || [];
    renderUpdates();
  }

  async function togglePublish(row, button) {
    if (busy) return;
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
    document.getElementById('admin-who').textContent = 'Signed in as ' + (result.data.email || session.user.email || 'admin');
    showApp();
    await Promise.all([loadCustomers(), loadUpdates()]);
    return true;
  }

  async function boot() {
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
    if (busy || !adminUser) return;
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
  filterSelect.addEventListener('change', renderCustomers);
  exportBtn.addEventListener('click', exportCsv);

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
