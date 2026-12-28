(function () {
  'use strict';

  var Jos = window.JosSupabase;
  var statusEl = document.getElementById('account-status');
  var setupNotice = document.getElementById('setup-notice');
  var previewNotice = document.getElementById('preview-notice');
  var authPanel = document.getElementById('auth-panel');
  var accountPanel = document.getElementById('account-panel');
  var heading = document.getElementById('account-heading');
  var lead = document.getElementById('account-lead');
  var tabSignup = document.getElementById('tab-signup');
  var tabSignin = document.getElementById('tab-signin');
  var signupForm = document.getElementById('signup-form');
  var signinForm = document.getElementById('signin-form');
  var signupMsg = document.getElementById('signup-msg');
  var signinMsg = document.getElementById('signin-msg');
  var profileForm = document.getElementById('profile-form');
  var profileMsg = document.getElementById('profile-msg');
  var signoutBtn = document.getElementById('signout-btn');
  var updatesStatus = document.getElementById('updates-status');
  var updatesList = document.getElementById('updates-list');
  var currentProfile = null;
  var busy = false;
  var previewMode = /(?:\?|&)preview=1(?:&|$)/.test(location.search);

  function setStatus(text) {
    if (!statusEl) return;
    statusEl.hidden = !text;
    statusEl.textContent = text || '';
  }

  function svgIcon(path) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
  }

  function showAuth(which) {
    var signup = which !== 'signin';
    signupForm.hidden = !signup;
    signinForm.hidden = signup;
    tabSignup.classList.toggle('on', signup);
    tabSignin.classList.toggle('on', !signup);
    tabSignup.setAttribute('aria-selected', signup ? 'true' : 'false');
    tabSignin.setAttribute('aria-selected', signup ? 'false' : 'true');
  }

  function showSignedOut() {
    currentProfile = null;
    heading.textContent = 'Your JOS account';
    lead.textContent = 'Create an account or sign in. This login becomes your JOS Phone sign-in.';
    authPanel.hidden = false;
    accountPanel.hidden = true;
    setStatus('');
    if (location.hash === '#signin') showAuth('signin');
    else showAuth('signup');
  }

  function fillAccount(profile, user) {
    currentProfile = profile;
    var email = (profile && profile.email) || (user && user.email) || '';
    var name = (profile && profile.display_name) || '';
    var optedIn = !profile || profile.marketing_opt_in !== false;
    document.getElementById('detail-email').textContent = email || 'Not set';
    document.getElementById('detail-name').textContent = name || 'Not set';
    document.getElementById('detail-created').textContent = Jos.formatDate(profile && profile.created_at) || 'Just now';
    document.getElementById('detail-status').textContent = 'On the early access list';
    document.getElementById('profile-name').value = name;
    document.getElementById('profile-marketing').checked = optedIn;
    document.getElementById('detail-optin-pill').textContent = optedIn ? 'OPTED IN' : 'OPTED OUT';
    document.getElementById('detail-optin-pill').className = 'status-pill ' + (optedIn ? 'emerald' : 'muted');
    document.getElementById('account-role-pill').textContent = profile && profile.role === 'admin' ? 'ADMIN' : 'USER';
    heading.textContent = name ? 'Welcome, ' + name : 'Your JOS account';
    lead.textContent = 'You are signed in. This account will be your JOS Phone sign-in.';
    authPanel.hidden = true;
    accountPanel.hidden = false;
    setStatus('');
  }

  function renderUpdates(rows) {
    updatesList.innerHTML = '';
    document.getElementById('updates-count-pill').textContent = String((rows && rows.length) || 0);
    if (!rows || !rows.length) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = previewMode ? 'No live updates in this layout preview.' : 'No updates yet. Check back soon.';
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
      pill.className = 'status-pill emerald';
      pill.textContent = 'PUBLISHED';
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
      item.appendChild(top);
      item.appendChild(title);
      item.appendChild(body);
      item.appendChild(foot);
      updatesList.appendChild(item);
    });
  }

  async function loadProfile(user) {
    var sb = Jos.getClient();
    var result = await sb.from('profiles').select('id, email, display_name, role, marketing_opt_in, signup_source, created_at').eq('id', user.id).maybeSingle();
    if (result.error) throw result.error;
    return result.data;
  }

  async function loadUpdates() {
    updatesStatus.hidden = false;
    updatesStatus.textContent = 'Loading updates...';
    updatesList.innerHTML = '';
    var sb = Jos.getClient();
    var result = await sb
      .from('jos_updates')
      .select('id, title, body, category, created_at')
      .eq('published', true)
      .order('created_at', { ascending: false });
    if (result.error) {
      updatesStatus.hidden = false;
      updatesStatus.textContent = Jos.friendlyError(result.error, 'Could not load updates. Please try again.');
      return;
    }
    renderUpdates(result.data || []);
  }

  async function enterSession(session) {
    if (!session || !session.user) {
      showSignedOut();
      return;
    }
    setStatus('Loading your account...');
    authPanel.hidden = true;
    accountPanel.hidden = true;
    try {
      var profile = await loadProfile(session.user);
      if (profile && profile.role === 'admin') {
        location.replace('admin.html');
        return;
      }
      if (!profile) {
        profile = {
          email: session.user.email,
          display_name: (session.user.user_metadata && session.user.user_metadata.display_name) || '',
          marketing_opt_in: true,
          created_at: session.user.created_at
        };
      }
      fillAccount(profile, session.user);
      await loadUpdates();
    } catch (error) {
      showSignedOut();
      setStatus(Jos.friendlyError(error, 'Could not load your account. Please sign in again.'));
    }
  }

  function disableAuthForms() {
    [signupForm, signinForm].forEach(function (form) {
      Array.prototype.forEach.call(form.elements, function (el) { el.disabled = true; });
    });
    tabSignup.disabled = false;
    tabSignin.disabled = false;
  }

  function showPreview() {
    previewNotice.hidden = false;
    fillAccount({
      email: 'preview@josphone.com',
      display_name: 'Preview',
      role: 'user',
      marketing_opt_in: true,
      created_at: new Date().toISOString()
    }, { email: 'preview@josphone.com' });
    renderUpdates([]);
    Array.prototype.forEach.call(profileForm.elements, function (el) { el.disabled = true; });
    signoutBtn.disabled = true;
  }

  async function boot() {
    if (previewMode) {
      if (!Jos.configured()) setupNotice.hidden = false;
      showPreview();
      return;
    }
    if (!Jos.configured() || !Jos.libraryReady()) {
      setupNotice.hidden = false;
      if (!Jos.libraryReady() && Jos.configured()) {
        setupNotice.querySelector('p').textContent = 'The account library failed to load. Check your connection and reload this page.';
      }
      showSignedOut();
      disableAuthForms();
      return;
    }

    var sb = Jos.getClient();
    var sessionResult = await sb.auth.getSession();
    await enterSession(sessionResult.data && sessionResult.data.session);

    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'SIGNED_OUT') showSignedOut();
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        enterSession(session);
      }
    });
  }

  tabSignup.addEventListener('click', function () {
    showAuth('signup');
    Jos.showMessage(signupMsg, '', '');
  });
  tabSignin.addEventListener('click', function () {
    showAuth('signin');
    Jos.showMessage(signinMsg, '', '');
  });

  signupForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    if (!Jos.configured() || !Jos.getClient()) {
      Jos.showMessage(signupMsg, 'Account service is not configured yet.', 'err');
      return;
    }
    var name = Jos.trim(document.getElementById('signup-name').value);
    var email = Jos.trim(document.getElementById('signup-email').value);
    var password = document.getElementById('signup-password').value;
    var confirm = document.getElementById('signup-password-confirm').value;
    var marketing = document.getElementById('signup-marketing').checked;
    var button = signupForm.querySelector('button[type="submit"]');

    if (!Jos.validEmail(email)) {
      Jos.showMessage(signupMsg, 'Please enter a valid email address.', 'err');
      document.getElementById('signup-email').focus();
      return;
    }
    if (password.length < 8) {
      Jos.showMessage(signupMsg, 'Use a password with at least 8 characters.', 'err');
      document.getElementById('signup-password').focus();
      return;
    }
    if (password !== confirm) {
      Jos.showMessage(signupMsg, 'Passwords do not match.', 'err');
      document.getElementById('signup-password-confirm').focus();
      return;
    }

    busy = true;
    Jos.setBusy(button, true, 'Creating...');
    Jos.showMessage(signupMsg, '', '');
    try {
      var sb = Jos.getClient();
      var result = await sb.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            display_name: name,
            marketing_opt_in: marketing,
            signup_source: 'josphone.com'
          }
        }
      });
      if (result.error) throw result.error;
      if (result.data && result.data.session) {
        await enterSession(result.data.session);
      } else {
        Jos.showMessage(signupMsg, 'Account created. Check your email to confirm, then sign in.', 'ok');
        showAuth('signin');
        document.getElementById('signin-email').value = email;
      }
    } catch (error) {
      Jos.showMessage(signupMsg, Jos.friendlyError(error, 'Could not create the account. Please try again.'), 'err');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  });

  signinForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    if (!Jos.configured() || !Jos.getClient()) {
      Jos.showMessage(signinMsg, 'Account service is not configured yet.', 'err');
      return;
    }
    var email = Jos.trim(document.getElementById('signin-email').value);
    var password = document.getElementById('signin-password').value;
    var button = signinForm.querySelector('button[type="submit"]');

    if (!Jos.validEmail(email)) {
      Jos.showMessage(signinMsg, 'Please enter a valid email address.', 'err');
      document.getElementById('signin-email').focus();
      return;
    }
    if (!password) {
      Jos.showMessage(signinMsg, 'Enter your password.', 'err');
      document.getElementById('signin-password').focus();
      return;
    }

    busy = true;
    Jos.setBusy(button, true, 'Signing in...');
    Jos.showMessage(signinMsg, '', '');
    try {
      var sb = Jos.getClient();
      var result = await sb.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      await enterSession(result.data.session);
    } catch (error) {
      Jos.showMessage(signinMsg, Jos.friendlyError(error, 'Could not sign in. Please try again.'), 'err');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  });

  profileForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy || !currentProfile || previewMode) return;
    var button = profileForm.querySelector('button[type="submit"]');
    var name = Jos.trim(document.getElementById('profile-name').value);
    var marketing = document.getElementById('profile-marketing').checked;
    busy = true;
    Jos.setBusy(button, true, 'Saving...');
    Jos.showMessage(profileMsg, '', '');
    try {
      var sb = Jos.getClient();
      var sessionResult = await sb.auth.getSession();
      var user = sessionResult.data && sessionResult.data.session && sessionResult.data.session.user;
      if (!user) throw new Error('Please sign in again.');
      var result = await sb
        .from('profiles')
        .update({ display_name: name || null, marketing_opt_in: marketing })
        .eq('id', user.id)
        .select('id, email, display_name, role, marketing_opt_in, signup_source, created_at')
        .maybeSingle();
      if (result.error) throw result.error;
      fillAccount(result.data || currentProfile, user);
      Jos.showMessage(profileMsg, 'Details saved.', 'ok');
    } catch (error) {
      Jos.showMessage(profileMsg, Jos.friendlyError(error, 'Could not save your details. Please try again.'), 'err');
    } finally {
      busy = false;
      Jos.setBusy(button, false);
    }
  });

  signoutBtn.addEventListener('click', async function () {
    if (busy || previewMode) return;
    busy = true;
    Jos.setBusy(signoutBtn, true, 'Signing out...');
    try {
      var sb = Jos.getClient();
      await sb.auth.signOut();
      showSignedOut();
    } catch (error) {
      setStatus(Jos.friendlyError(error, 'Could not sign out. Please try again.'));
    } finally {
      busy = false;
      Jos.setBusy(signoutBtn, false);
    }
  });

  boot().catch(function (error) {
    setStatus(Jos.friendlyError(error, 'Could not start the account page. Please reload.'));
  });
})();
