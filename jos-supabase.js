(function (global) {
  'use strict';

  var cfg = global.JOS_SUPABASE || {};
  var client = null;

  function trim(value) {
    return String(value == null ? '' : value).trim();
  }

  function configured() {
    var url = trim(cfg.url);
    var key = trim(cfg.anonKey);
    if (!url || !key) return false;
    if (/YOUR_SUPABASE/i.test(url) || /YOUR_SUPABASE/i.test(key)) return false;
    if (url.indexOf('https://') !== 0) return false;
    return true;
  }

  function libraryReady() {
    return !!(global.supabase && typeof global.supabase.createClient === 'function');
  }

  function getClient() {
    if (!configured() || !libraryReady()) return null;
    if (!client) {
      client = global.supabase.createClient(trim(cfg.url), trim(cfg.anonKey), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
    return client;
  }

  function friendlyError(error, fallback) {
    var message = error && (error.message || error.error_description || error.msg);
    if (!message) return fallback || 'Something went wrong. Please try again.';
    if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
    if (/email not confirmed/i.test(message)) return 'Confirm your email, then sign in.';
    if (/user already registered/i.test(message)) return 'That email already has an account. Sign in instead.';
    if (/password/i.test(message) && /least/i.test(message)) return 'Use a password with at least 8 characters.';
    if (/rate limit/i.test(message) || /too many/i.test(message)) return 'Too many attempts. Wait a moment and try again.';
    if (/network/i.test(message) || /fetch/i.test(message)) return 'Could not reach the account service. Check your connection and try again.';
    return message;
  }

  function formatDate(value) {
    if (!value) return '';
    var date = new Date(value);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function setBusy(button, busy, busyLabel) {
    if (!button) return;
    if (busy) {
      if (!button.getAttribute('data-label')) button.setAttribute('data-label', button.textContent);
      button.disabled = true;
      button.textContent = busyLabel || 'Working...';
    } else {
      button.disabled = false;
      button.textContent = button.getAttribute('data-label') || button.textContent;
    }
  }

  function showMessage(el, text, kind) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.className = 'form-msg' + (kind ? ' ' + kind : '');
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim(value));
  }

  global.JosSupabase = {
    configured: configured,
    libraryReady: libraryReady,
    getClient: getClient,
    friendlyError: friendlyError,
    formatDate: formatDate,
    setBusy: setBusy,
    showMessage: showMessage,
    validEmail: validEmail,
    trim: trim
  };
})(window);
