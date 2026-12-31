/* RIHULA icon consistency layer. Replaces navigation emoji only; keeps labels and actions intact. */
(function () {
  'use strict';
  var icons = {
    'dashboard':'layout-dashboard','all members':'users','pending members':'user-round-clock',
    'online members':'users-round','record contribution':'wallet','leaderboard':'trophy',
    'edit member':'user-round-pen','edit contribution':'file-pen-line','gallery':'images',
    'finance centre':'chart-no-axes-combined','automatic till payments':'smartphone',
    'send notifications':'bell','admin activities':'history','whatsapp members':'message-circle',
    'login as member':'user-round','view website':'globe','logout':'log-out',
    'home':'house','profile':'user-round','contributions':'wallet','savings':'piggy-bank',
    'chat':'message-circle','notifications':'bell','settings':'settings'
  };
  var paths = {
    'layout-dashboard':'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'users':'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-round-clock':'<circle cx="10" cy="8" r="5"/><path d="M2 21a8 8 0 0 1 13-6"/><circle cx="18" cy="18" r="4"/><path d="M18 16v2l1.5 1"/>',
    'users-round':'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 8v6m3-3h-6"/>',
    'wallet':'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h2"/>',
    'trophy':'<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/>',
    'user-round-pen':'<circle cx="10" cy="8" r="5"/><path d="M2 21a8 8 0 0 1 12-7"/><path d="m16 18 4-4 2 2-4 4-3 1z"/>',
    'file-pen-line':'<path d="M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9l5 5v4"/><path d="M14 3v6h6m-7 9 5-5 2 2-5 5-3 1z"/>',
    'images':'<rect x="3" y="3" width="14" height="14" rx="2"/><path d="m3 13 4-4 3 3 2-2 5 5M17 7h4v14H7v-4"/>',
    'chart-no-axes-combined':'<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/>',
    'smartphone':'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    'bell':'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
    'history':'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/>',
    'message-circle':'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
    'user-round':'<circle cx="12" cy="8" r="5"/><path d="M3 21a9 9 0 0 1 18 0"/>',
    'globe':'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
    'log-out':'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/>',
    'house':'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    'piggy-bank':'<path d="M19 5c-2-2-5-2-7-1L9 3 8 6a7 7 0 0 0-4 6v3h2l2 3h7l2-3h2l1-4-2-2z"/><path d="M14 9h.01M5 11H3m8 7v2"/>',
    'settings':'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2z"/>'
  };
  function makeIcon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('fill','none');
    svg.setAttribute('stroke','currentColor'); svg.setAttribute('stroke-width','1.8');
    svg.setAttribute('stroke-linecap','round'); svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('aria-hidden','true'); svg.setAttribute('focusable','false');
    svg.classList.add('rihula-icon'); svg.innerHTML = paths[name] || paths['layout-dashboard'];
    return svg;
  }
  function enhance() {
    document.querySelectorAll('.admin-nav-item, .bottom-nav .nav-item').forEach(function (item) {
      var labelNode = item.querySelector('span:last-child');
      var label = (labelNode ? labelNode.textContent : item.textContent).trim().toLowerCase().replace(/\s+/g,' ');
      var key = Object.keys(icons).find(function (k) { return label.indexOf(k) !== -1; });
      if (!key) return;
      var slot = item.querySelector('.nav-icon') || item.querySelector('span:first-child');
      if (!slot || slot.querySelector('.rihula-icon')) return;
      slot.textContent = ''; slot.appendChild(makeIcon(icons[key]));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',enhance,{once:true});
  else enhance();
  if ('MutationObserver' in window) {
    var observer = new MutationObserver(enhance);
    observer.observe(document.documentElement,{childList:true,subtree:true});
    window.setTimeout(function(){observer.disconnect();},12000);
  }
})();
