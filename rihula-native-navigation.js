/* RIHULA Native Navigation Layer — mobile polish
 * Keeps browser/Android system Back as the single back-navigation control.
 * Does not alter authentication, data, Supabase, payment, or notification logic.
 */
(function () {
  'use strict';

  // Remove only controls whose explicit purpose is going back. Do not touch
  // carousel arrows, pagination, close buttons, or other directional controls.
  function removeRedundantBackControls() {
    var selectors = [
      'button.back-btn',
      'button.back-button',
      'button.profile-panel-back',
      'button.modern-back',
      'button.group-back-btn',
      'button[aria-label="Back"]',
      'button[aria-label="Go back"]',
      'button[onclick*="history.back"]',
      'button[onclick*="history.go(-1)"]',
      'button[onclick*="showDashboard()"].back-btn',
      'a.af-back'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(function (button) {
      button.setAttribute('aria-hidden', 'true');
      button.setAttribute('tabindex', '-1');
      button.remove();
    });
    document.querySelectorAll('button, a').forEach(function (control) {
      var label = (control.innerText || control.getAttribute('aria-label') || '').trim();
      if (/^(←\s*)?back(\s+to\s+(profile|admin dashboard))?$/i.test(label)) control.remove();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', removeRedundantBackControls, { once: true });
  } else {
    removeRedundantBackControls();
  }

  // Also clean controls inserted later by page scripts/modals.
  if ('MutationObserver' in window && document.documentElement) {
    var observer = new MutationObserver(function () {
      removeRedundantBackControls();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(function () { observer.disconnect(); }, 10000);
  }

  // Use native history navigation. Never force logout or redirect on Back.
  // Let the browser/PWA return to the actual previous page naturally.
  window.RIHULA_NAVIGATION = Object.freeze({
    mode: 'native',
    back: function () {
      if (window.history.length > 1) window.history.back();
    }
  });
})();
