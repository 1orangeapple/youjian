/* ============================================================
   游鉴 · 多账号快捷切换
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ;
  var KEY = 'yj_accounts_v1';
  var MAX = 6;

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Object.prototype.toString.call(list) === '[object Array]' ? list : [];
    } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { }
  }

  var A = YJ.accounts = {};

  A.list = read;

  A.save = function (session, profile) {
    if (!session || !session.user) return;
    var list = read();
    var item = {
      id: session.user.id,
      email: session.user.email || '',
      username: profile ? profile.username : (session.user.email || '游鉴用户').split('@')[0],
      avatar: profile ? (profile.avatar || '🦊') : '🦊',
      role: profile ? profile.role : 'user',
      token: {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at || 0
      },
      at: Date.now()
    };
    var found = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].id === item.id) { found = i; break; } }
    if (found >= 0) list[found] = item; else list.unshift(item);
    if (list.length > MAX) list = list.slice(0, MAX);
    write(list);
  };

  A.current = function () {
    return YJ.state.session && YJ.state.session.user ? YJ.state.session.user.id : null;
  };

  A.remove = function (id) {
    write(read().filter(function (x) { return x.id !== id; }));
  };

  A.switchTo = async function (id) {
    var list = read();
    var item = null;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { item = list[i]; break; } }
    if (!item) throw new Error('该账号已被移除');
    if (A.current() === id) { YJ.closeModal(); return; }
    if (A.current()) A.save(YJ.state.session, YJ.state.profile);
    var r = await YJ.sb.auth.setSession({
      access_token: item.token.access_token,
      refresh_token: item.token.refresh_token
    });
    if (r.error) throw r.error;
    await YJ.api.loadProfile();
    A.save(YJ.state.session, YJ.state.profile);
    YJ.closeModal();
    YJ.toast('已切换到 ' + item.username, 'ok');
    YJ.go('/me', true);
    YJ.render();
    YJ.refreshUnread && YJ.refreshUnread();
  };

  /* ---------- 切换面板 ---------- */
  A.open = function () {
    var list = read();
    var cur = A.current();
    var rows = list.map(function (a) {
      var on = a.id === cur;
      var avatar = (a.avatar && a.avatar.length > 3)
        ? '<img src="' + YJ.esc(a.avatar) + '" style="width:100%;height:100%;object-fit:cover">'
        : YJ.esc(a.avatar || '🦊');
      return '<div class="acct-row' + (on ? ' on' : '') + '" data-id="' + YJ.esc(a.id) + '">' +
        '<div class="ava">' + avatar + '</div>' +
        '<div class="grow"><div class="small" style="font-weight:500">' + YJ.esc(a.username) +
        (a.role === 'support' ? ' <span class="role support">客服</span>' : '') + '</div>' +
        '<div class="tiny dim">' + YJ.esc(a.email) + '</div></div>' +
        (on ? '<span class="chip on" style="height:22px;font-size:10.5px">当前</span>'
          : '<button class="acct-del" data-del="' + YJ.esc(a.id) + '">移除</button>') +
        '</div>';
    }).join('');

    YJ.sheet({
      title: '切换账号',
      content:
        (list.length ? '<div class="acct-list">' + rows + '</div>'
          : '<p class="small muted" style="padding:10px 2px 16px">还没有保存其他账号</p>') +
        '<button class="btn ghost block mt16" id="acct-add">' + YJ.icon('plus', 17) + ' 添加新账号</button>' +
        '<p class="hint" style="text-align:center">最多保存 ' + MAX + ' 个账号，切换无需重新输入密码</p>',
      onMount: function (el) {
        el.querySelector('#acct-add').onclick = function () {
          YJ.closeModal();
          YJ.go('/login');
        };
        el.onclick = async function (e) {
          var del = e.target.closest('[data-del]');
          if (del) {
            e.stopPropagation();
            A.remove(del.dataset.del);
            A.open();
            return;
          }
          var row = e.target.closest('.acct-row');
          if (!row) return;
          var id = row.dataset.id;
          if (id === A.current()) { YJ.closeModal(); return; }
          row.style.opacity = '.5';
          try { await A.switchTo(id); }
          catch (err) {
            row.style.opacity = '1';
            YJ.toast('切换失败：' + YJ.api.errMsg(err), 'err');
          }
        };
      }
    });
  };

  /* ---------- 登录页顶部快捷入口 ---------- */
  A.quickBar = function () {
    var list = read();
    if (!list.length) return '';
    var cur = A.current();
    return '<div class="mt16"><div class="tiny dim" style="margin-bottom:8px">快捷登录</div>' +
      '<div class="rail">' + list.map(function (a) {
        var avatar = (a.avatar && a.avatar.length > 3)
          ? '<img src="' + YJ.esc(a.avatar) + '" style="width:100%;height:100%;object-fit:cover">'
          : YJ.esc(a.avatar || '🦊');
        return '<button class="acct-chip' + (a.id === cur ? ' on' : '') + '" data-quick="' + YJ.esc(a.id) + '">' +
          '<span class="ava sm">' + avatar + '</span><span>' + YJ.esc(a.username) + '</span></button>';
      }).join('') + '</div></div>';
  };

  A.bindQuick = function (root) {
    var bar = root.querySelector('[data-quick]');
    if (!bar) return;
    root.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-quick]');
      if (!b) return;
      b.style.opacity = '.6';
      try { await A.switchTo(b.dataset.quick); }
      catch (err) {
        b.style.opacity = '1';
        YJ.toast('该账号登录已过期，请用密码登录一次', 'err');
      }
    });
  };

})(window);
