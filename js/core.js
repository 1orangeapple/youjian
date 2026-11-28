/* ============================================================
   游鉴 · 核心运行时（工具 / 路由 / 状态 / 提示 / 弹层）
   ============================================================ */
(function (w) {
  'use strict';

  var YJ = w.YJ = w.YJ || {};
  var CFG = w.YJ_CONFIG || {};

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(n) {
    var v = Number(n || 0);
    if (!v) return '0';
    return v % 1 === 0 ? String(v) : v.toFixed(2);
  }

  function num(n) {
    n = Number(n || 0);
    return n >= 10000 ? (n / 10000).toFixed(1).replace('.0', '') + 'w' : String(n);
  }

  function timeAgo(iso) {
    if (!iso) return '';
    var t = new Date(iso).getTime();
    var d = Date.now() - t;
    if (d < 60e3) return '刚刚';
    if (d < 3600e3) return Math.floor(d / 60e3) + ' 分钟前';
    if (d < 86400e3) return Math.floor(d / 3600e3) + ' 小时前';
    if (d < 7 * 86400e3) return Math.floor(d / 86400e3) + ' 天前';
    var dt = new Date(t);
    return (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
  }

  function clock(iso) {
    var dt = new Date(iso);
    var h = dt.getHours(), m = dt.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    var p = function (n) { return n < 10 ? '0' + n : n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function uid() { return Math.random().toString(36).slice(2, 10); }

  function copy(text) {
    var done = function () { toast('已复制到剪贴板', 'ok'); };
    if (navigator.clipboard && w.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请长按选择', 'err'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- 图标 ---------------- */
  var ICONS = {
    home: '<path d="M3 10.4 12 3l9 7.4V20a1 1 0 0 1-1 1h-5.2v-6.2H9.2V21H4a1 1 0 0 1-1-1z" stroke-linejoin="round"/>',
    market: '<path d="M4 7h16l-1.2 12.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8z" stroke-linejoin="round"/><path d="M8.5 7V5.6a3.5 3.5 0 0 1 7 0V7" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke-linecap="round"/>',
    chat: '<path d="M20 12.5c0 3.9-3.6 7-8 7-1 0-2-.15-2.9-.43L4 21l1.1-3.6A6.6 6.6 0 0 1 4 12.5c0-3.9 3.6-7 8-7s8 3.1 8 7z" stroke-linejoin="round"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.2c1.2-3.5 4.1-5.2 7.5-5.2s6.3 1.7 7.5 5.2" stroke-linecap="round"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/>',
    back: '<path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round"/>',
    right: '<path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/>',
    shield: '<path d="M12 3l7 2.8v6.3c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V5.8z" stroke-linejoin="round"/><path d="M8.8 12.2l2.4 2.4 4-4.2" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="4.8" y="10.5" width="14.4" height="9.7" rx="2.2"/><path d="M8.3 10.5V7.8a3.7 3.7 0 0 1 7.4 0v2.7" stroke-linecap="round"/>',
    copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.4"/><path d="M15.5 5.5H6.4A1.9 1.9 0 0 0 4.5 7.4v9.1" stroke-linecap="round"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="M4 17l4.4-4.2a2 2 0 0 1 2.7 0L20 20" stroke-linecap="round"/>',
    img: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="M4 17l4.4-4.2a2 2 0 0 1 2.7 0L20 20" stroke-linecap="round"/>',
    send: '<path d="M20 4 3.6 10.7l6.6 2.4 2.3 6.6L20 4z" stroke-linejoin="round"/>',
    eye: '<path d="M2.8 12S6 6.3 12 6.3 21.2 12 21.2 12 18 17.7 12 17.7 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
    trash: '<path d="M4.8 7h14.4M9.5 7V4.8h5V7M6.8 7l.8 12.2h8.8L17.2 7" stroke-linecap="round" stroke-linejoin="round"/>',
    edit: '<path d="M4.5 19.5l1-4.2L16.2 4.6a2 2 0 0 1 2.9 0l.3.3a2 2 0 0 1 0 2.9L8.7 18.5z" stroke-linejoin="round"/>',
    bell: '<path d="M6 9.6a6 6 0 1 1 12 0c0 4 .8 5.6 1.8 6.6H4.2C5.2 15.2 6 13.6 6 9.6z" stroke-linejoin="round"/><path d="M10 19.2a2 2 0 0 0 4 0" stroke-linecap="round"/>',
    wallet: '<rect x="3.4" y="6.2" width="17.2" height="12.6" rx="3"/><path d="M3.4 10h17.2"/><circle cx="16.6" cy="14.6" r="1.1" fill="currentColor" stroke="none"/>',
    logout: '<path d="M14.5 4.5h-8A1.9 1.9 0 0 0 4.6 6.4v11.2a1.9 1.9 0 0 0 1.9 1.9h8" stroke-linecap="round"/><path d="M17 8.6l3.4 3.4-3.4 3.4M20.2 12H9.6" stroke-linecap="round" stroke-linejoin="round"/>',
    camera: '<path d="M4 8.6h3.1l1.3-2h7.2l1.3 2H20a1.5 1.5 0 0 1 1.5 1.5v7.4A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-7.4A1.5 1.5 0 0 1 4 8.6z" stroke-linejoin="round"/><circle cx="12" cy="13.8" r="3.2"/>',
    users: '<circle cx="9" cy="8.4" r="3.2"/><path d="M2.8 19.4c1-3 3.4-4.6 6.2-4.6s5.2 1.6 6.2 4.6" stroke-linecap="round"/><path d="M16 5.6a3.2 3.2 0 0 1 0 6M17.6 15.2c2 .5 3.4 2 4 4.2" stroke-linecap="round"/>',
    grid: '<rect x="3.6" y="3.6" width="7" height="7" rx="2"/><rect x="13.4" y="3.6" width="7" height="7" rx="2"/><rect x="3.6" y="13.4" width="7" height="7" rx="2"/><rect x="13.4" y="13.4" width="7" height="7" rx="2"/>',
    doc: '<path d="M6 3.5h7.5L19 9v11.5H6z" stroke-linejoin="round"/><path d="M13.2 3.6V9H19" stroke-linejoin="round"/><path d="M9 13h6M9 16.4h4" stroke-linecap="round"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6" stroke-linecap="round"/>',
    spark: '<path d="M12 3l1.9 5.4L19 10l-5.1 1.6L12 17l-1.9-5.4L5 10l5.1-1.6z" stroke-linejoin="round"/>',
    megaphone: '<path d="M4 10.5v3l11 5V5.5z" stroke-linejoin="round"/><path d="M15 8.2a3.6 3.6 0 0 1 0 7.6M7 13.6V19h3v-4.6" stroke-linecap="round"/>',
    key: '<circle cx="8" cy="12" r="3.6"/><path d="M11.6 12H21M18 12v3.2M15.4 12v2.2" stroke-linecap="round"/>',
    fire: '<path d="M12 3.5s4.6 3.4 4.6 8a4.6 4.6 0 0 1-9.2 0c0-1.6.6-3 1.4-4.1.3 1.5 1.3 2.4 2.4 2.4.9 0 1.6-.7 1.6-1.9 0-1.4-.8-3-.8-4.4z" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8" stroke-linecap="round"/>',
    warn: '<path d="M12 4.2 21 19.6H3z" stroke-linejoin="round"/><path d="M12 9.6v4.2" stroke-linecap="round"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/>'
  };

  function icon(name, size, cls) {
    var p = ICONS[name] || '';
    return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" ' +
      'fill="none" stroke="currentColor" stroke-width="1.7" class="' + (cls || '') + '" ' +
      'stroke-linecap="round">' + p + '</svg>';
  }

  /* ---------------- Toast ---------------- */
  var toastHost = null;
  function toast(msg, type) {
    if (!toastHost) toastHost = $('#toast-host');
    var el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = (type === 'err' ? icon('warn', 15) : type === 'ok' ? icon('check', 15) : '') +
      '<span>' + esc(msg) + '</span>';
    toastHost.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s,transform .25s';
      el.style.opacity = '0'; el.style.transform = 'translateY(-8px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 2400);
  }

  /* ---------------- 弹层 ---------------- */
  function closeModal() {
    var host = $('#modal-host');
    if (host) host.innerHTML = '';
    document.body.style.overflow = '';
  }

  function sheet(opts) {
    var host = $('#modal-host');
    host.innerHTML = '';
    var mask = document.createElement('div');
    mask.className = 'mask' + (opts.center ? ' center' : '');
    mask.innerHTML = '<div class="sheet"><div class="grab"></div>' +
      (opts.title ? '<h3>' + esc(opts.title) + '</h3>' : '') +
      '<div class="sheet-body"></div></div>';
    host.appendChild(mask);
    document.body.style.overflow = 'hidden';
    var body = mask.querySelector('.sheet-body');
    if (typeof opts.content === 'string') body.innerHTML = opts.content;
    else if (opts.content) body.appendChild(opts.content);
    if (typeof opts.onMount === 'function') opts.onMount(body, mask);
    mask.addEventListener('click', function (e) {
      if (e.target === mask && opts.dismissable !== false) closeModal();
    });
    return { mask: mask, body: body, close: closeModal };
  }

  function confirmBox(opts) {
    return new Promise(function (resolve) {
      sheet({
        center: true, title: opts.title || '确认操作',
        content: '<p class="muted small" style="line-height:1.7;margin-bottom:18px">' + esc(opts.text || '') + '</p>' +
          '<div class="row" style="gap:10px">' +
          '<button class="btn ghost grow" data-no>取消</button>' +
          '<button class="btn grow ' + (opts.danger ? 'danger' : '') + '" data-yes>' + esc(opts.ok || '确定') + '</button></div>',
        onMount: function (body, mask) {
          body.querySelector('[data-no]').onclick = function () { closeModal(); resolve(false); };
          body.querySelector('[data-yes]').onclick = function () { closeModal(); resolve(true); };
          mask.addEventListener('click', function (e) { if (e.target === mask) resolve(false); });
        }
      });
    });
  }

  function promptBox(opts) {
    return new Promise(function (resolve) {
      sheet({
        center: true, title: opts.title || '请输入',
        content: '<textarea class="input" id="pb-input" placeholder="' + esc(opts.placeholder || '') + '"></textarea>' +
          '<div class="row mt16" style="gap:10px">' +
          '<button class="btn ghost grow" data-no>取消</button>' +
          '<button class="btn grow" data-yes>确定</button></div>',
        onMount: function (body) {
          var ta = body.querySelector('#pb-input');
          setTimeout(function () { ta.focus(); }, 120);
          body.querySelector('[data-no]').onclick = function () { closeModal(); resolve(null); };
          body.querySelector('[data-yes]').onclick = function () { var v = ta.value.trim(); closeModal(); resolve(v); };
        }
      });
    });
  }

  /* ---------------- 状态 ---------------- */
  var state = YJ.state = {
    session: null,
    profile: null,
    route: { path: '/', params: [] },
    games: w.YJ_GAMES || [],
    unread: 0,
    notifications: [],
    ready: false
  };

  /* ---------------- Supabase ---------------- */
  var configured = CFG.SUPABASE_URL && CFG.SUPABASE_URL.indexOf('YOUR-PROJECT') === -1 &&
    CFG.SUPABASE_ANON_KEY && CFG.SUPABASE_ANON_KEY.indexOf('YOUR-ANON') === -1;

  var sb = null;
  if (configured && w.supabase) {
    sb = w.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 8 } }
    });
  }
  YJ.sb = sb;
  YJ.configured = configured;

  /* ---------------- 路由 ---------------- */
  var routes = [];
  function route(pattern, handler) { routes.push({ pattern: pattern, handler: handler }); }

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h) h = '/';
    var qi = h.indexOf('?');
    var query = {};
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
      h = h.slice(0, qi);
    }
    var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    return { path: h, parts: parts, query: query };
  }

  function go(path, replace) {
    if (replace) location.replace('#' + path);
    else location.hash = path;
  }

  var currentCleanup = null;

  function render() {
    var r = parseHash();
    state.route = { path: r.path, parts: r.parts, query: r.query };
    if (typeof currentCleanup === 'function') {
      try { currentCleanup(); } catch (e) { }
      currentCleanup = null;
    }
    var app = $('#app');
    var matched = null;
    for (var i = 0; i < routes.length; i++) {
      var rt = routes[i];
      var pat = rt.pattern.split('/').filter(Boolean);
      if (pat.length !== r.parts.length) continue;
      var ok = true, params = {};
      for (var j = 0; j < pat.length; j++) {
        if (pat[j][0] === ':') params[pat[j].slice(1)] = r.parts[j];
        else if (pat[j] !== r.parts[j]) { ok = false; break; }
      }
      if (ok) { matched = { handler: rt.handler, params: params }; break; }
    }
    if (!matched) {
      app.innerHTML = '<div class="page"><div class="empty"><div class="ic">' + icon('warn', 28) +
        '</div><p>页面走丢了</p><span>返回大厅继续逛逛吧</span></div>' +
        '<button class="btn block" onclick="YJ.go(\'/\')">回到首页</button></div>';
      updateTabs();
      return;
    }
    var out = matched.handler(Object.assign({}, r, { params: matched.params }));
    if (out && typeof out.then === 'function') {
      out.then(function (html) { if (typeof html === 'string') app.innerHTML = html; });
    } else if (typeof out === 'string') {
      app.innerHTML = out;
    }
    updateTabs();
    w.scrollTo(0, 0);
  }

  function onRouteMount(fn) { currentCleanup = fn; }

  /* ---------------- 底部导航 ---------------- */
  var TAB_ITEMS = [
    { key: 'home', label: '大厅', icon: 'home', path: '/' },
    { key: 'market', label: '逛一逛', icon: 'market', path: '/market' },
    { key: 'publish', label: '发布', icon: 'plus', path: '/publish', pub: true },
    { key: 'chats', label: '消息', icon: 'chat', path: '/chats' },
    { key: 'me', label: '我的', icon: 'user', path: '/me' }
  ];

  var TAB_PATHS = { '/': 1, '/market': 1, '/publish': 1, '/chats': 1, '/me': 1 };
  function hiddenTabs() {
    return !TAB_PATHS[parseHash().path];
  }

  function updateTabs() {
    var bar = $('#tabbar');
    var hide = hiddenTabs() || !state.ready;
    var appEl = $('#app');
    if (appEl) appEl.classList.toggle('no-tab', hide);
    if (hide) { bar.hidden = true; return; }
    bar.hidden = false;
    var p = parseHash().path;
    var active = '/';
    if (p.indexOf('/market') === 0 || p.indexOf('/p/') === 0) active = '/market';
    else if (p.indexOf('/publish') === 0) active = '/publish';
    else if (p.indexOf('/chats') === 0) active = '/chats';
    else if (p.indexOf('/me') === 0) active = '/me';
    bar.innerHTML = TAB_ITEMS.map(function (t) {
      var on = active === t.path;
      if (t.pub) {
        return '<button class="pub" onclick="YJ.go(\'/publish\')"><span class="pub-dot">' + icon('plus', 22) + '</span><span>发布</span></button>';
      }
      return '<button class="' + (on ? 'on' : '') + (t.key === 'chats' && state.unread ? ' badge' : '') + '" ' +
        (t.key === 'chats' && state.unread ? 'data-badge="' + Math.min(state.unread, 99) + '"' : '') +
        ' onclick="YJ.go(\'' + t.path + '\')">' + icon(t.icon, 22) + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  YJ.go = go;
  YJ.route = route;
  YJ.render = render;
  YJ.onRouteMount = onRouteMount;
  YJ.updateTabs = updateTabs;
  YJ.toast = toast;
  YJ.sheet = sheet;
  YJ.closeModal = closeModal;
  YJ.confirm = confirmBox;
  YJ.prompt = promptBox;
  YJ.copy = copy;
  YJ.esc = esc;
  YJ.money = money;
  YJ.num = num;
  YJ.timeAgo = timeAgo;
  YJ.clock = clock;
  YJ.fmtDate = fmtDate;
  YJ.icon = icon;
  YJ.$ = $;
  YJ.$$ = $$;
  YJ.uid = uid;
  YJ.CFG = CFG;
  YJ.parseHash = parseHash;

  /* ---------------- 图片压缩 ---------------- */
  function imageToBlob(file, maxSize, quality) {
    maxSize = maxSize || 1400;
    quality = quality || 0.86;
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        var scale = Math.min(1, maxSize / Math.max(w, h));
        var cw = Math.round(w * scale), chh = Math.round(h * scale);
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = chh;
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#0B0E1A';
        ctx.fillRect(0, 0, cw, chh);
        ctx.drawImage(img, 0, 0, cw, chh);
        URL.revokeObjectURL(url);
        cv.toBlob(function (blob) {
          if (!blob) { resolve(file); return; }
          blob.name = (file.name || 'image') + '.jpg';
          resolve(blob);
        }, 'image/jpeg', quality);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  YJ.imageToBlob = imageToBlob;

})(window);
