/* ============================================================
   游鉴 · 通用组件
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ;
  var esc = YJ.esc, money = YJ.money, icon = YJ.icon, num = YJ.num;
  var ui = {};

  ui.topbar = function (opt) {
    opt = opt || {};
    var left = opt.back
      ? '<button class="icon-btn plain" onclick="' + (opt.backAction || 'history.back()') + '">' + icon('back', 22) + '</button>'
      : (opt.brand
        ? '<div class="brand"><span class="brand-mark">' + icon('shield', 22) + '</span>' +
        '<div class="brand-txt"><b>游鉴</b><span>' + esc(YJ.CFG.SLOGAN.split('·')[0].trim()) + '</span></div></div>'
        : '');
    return '<header class="topbar' + (opt.solid ? ' solid' : '') + '">' + left +
      (opt.title ? '<div class="grow"><h1>' + esc(opt.title) + '</h1>' +
        (opt.sub ? '<div class="sub">' + esc(opt.sub) + '</div>' : '') + '</div>' : '<div class="grow"></div>') +
      (opt.right || '') + '</header>';
  };

  ui.roleTag = function (role) {
    var map = { buyer: '买家', seller: '卖家', support: '客服', assistant: '小助理' };
    return '<span class="role ' + role + '">' + (map[role] || '成员') + '</span>';
  };

  var STATUS_MAP = {
    pending: { t: '待审核', c: 'warn' },
    approved: { t: '在售', c: 'ok' },
    rejected: { t: '未通过', c: 'bad' },
    sold: { t: '已售出', c: '' },
    offline: { t: '已下架', c: '' },
    pending_payment: { t: '待付款', c: 'warn' },
    paid: { t: '已付款', c: 'ok' },
    handover: { t: '交易中', c: 'ok' },
    completed: { t: '已完成', c: '' },
    cancelled: { t: '已取消', c: '' },
    refunded: { t: '已退款', c: 'bad' }
  };
  ui.statusChip = function (s) {
    var m = STATUS_MAP[s] || { t: s, c: '' };
    return '<span class="chip ' + m.c + '" style="height:22px;font-size:10.5px">' + m.t + '</span>';
  };

  ui.gameOf = function (id) {
    for (var i = 0; i < YJ.state.games.length; i++) if (YJ.state.games[i].id === id) return YJ.state.games[i];
    return null;
  };

  ui.goodsCard = function (p) {
    var cover = p.cover || (p.images && p.images[0]) || '';
    var sold = p.status === 'sold' || p.status === 'offline';
    return '<a class="goods" href="#/p/' + esc(p.code) + '">' +
      '<div class="thumb">' +
      (cover ? '<img loading="lazy" src="' + esc(cover) + '" alt="">' : '<div style="height:100%;display:grid;place-items:center;color:#2B3050">' + icon('img', 34) + '</div>') +
      '<span class="gcode">' + esc(p.code) + '</span>' +
      (sold ? '<div class="gsold"><span>' + (p.status === 'sold' ? '已售出' : '已下架') + '</span></div>' : '') +
      '</div>' +
      '<div class="gbody">' +
      '<div class="gtitle clamp2">' + esc(p.title) + '</div>' +
      '<div class="gprice"><b><i>¥</i>' + money(p.price) + '</b>' +
      (p.original_price ? '<s>¥' + money(p.original_price) + '</s>' : '') + '</div>' +
      '<div class="gmeta">' + icon('eye', 12) + '<span>' + num(p.view_count) + '</span>' +
      '<span style="opacity:.4">·</span><span class="ellipsis">' + esc(p.game_name) + '</span></div>' +
      '</div></a>';
  };

  ui.goodsRow = function (p) {
    var cover = p.cover || (p.images && p.images[0]) || '';
    return '<a class="goods-row" href="#/p/' + esc(p.code) + '">' +
      '<div class="thumb">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : '') + '</div>' +
      '<div class="grow">' +
      '<div class="small" style="font-weight:500;line-height:1.4" >' + esc(p.title) + '</div>' +
      '<div class="row mt8" style="gap:6px"><span class="sn" style="font-size:10.5px;padding:2px 6px">' + esc(p.code) + '</span>' +
      ui.statusChip(p.status) + '</div>' +
      '</div>' +
      '<div style="text-align:right"><b style="color:var(--gold);font-size:16px">¥' + money(p.price) + '</b></div>' +
      '</a>';
  };

  ui.empty = function (ic, text, sub, action) {
    return '<div class="empty"><div class="ic">' + icon(ic || 'doc', 28) + '</div>' +
      '<p>' + esc(text) + '</p>' + (sub ? '<span>' + esc(sub) + '</span>' : '') +
      (action || '') + '</div>';
  };

  ui.skeletonGrid = function (n) {
    var s = '';
    for (var i = 0; i < (n || 4); i++) {
      s += '<div class="goods"><div class="sk" style="aspect-ratio:16/11;border-radius:0"></div>' +
        '<div class="gbody"><div class="sk" style="height:12px;width:90%"></div>' +
        '<div class="sk mt8" style="height:12px;width:60%"></div>' +
        '<div class="sk mt8" style="height:16px;width:40%"></div></div></div>';
    }
    return '<div class="goods-grid">' + s + '</div>';
  };

  ui.gameRail = function (active, onPick, limit) {
    var list = YJ.state.games.slice(0, limit || 14);
    return '<div class="game-rail">' + list.map(function (g) {
      return '<button class="game-item' + (active === g.id ? ' on' : '') + '" data-game="' + g.id + '">' +
        '<img src="' + esc(g.icon) + '" alt="' + esc(g.name) + '" loading="lazy">' +
        '<span>' + esc(g.name) + '</span></button>';
    }).join('') + '</div>';
  };

  ui.avatar = function (profile, size) {
    var cls = 'ava' + (size ? ' ' + size : '');
    if (!profile) return '<div class="' + cls + '">🦊</div>';
    var a = profile.avatar || '🦊';
    if (a.length <= 3) return '<div class="' + cls + '">' + esc(a) + '</div>';
    return '<div class="' + cls + '"><img src="' + esc(a) + '" alt=""></div>';
  };

  ui.gamesPicker = function (onPick) {
    var body = '<div class="searchbar" style="height:44px;margin-bottom:14px">' + icon('search', 17) +
      '<input id="gp-search" placeholder="搜索游戏名称"><span style="width:8px"></span></div>' +
      '<div class="picker-grid" id="gp-grid"></div>';
    var box = YJ.sheet({
      title: '选择游戏', content: body,
      onMount: function (el) {
        var grid = el.querySelector('#gp-grid');
        var input = el.querySelector('#gp-search');
        function paint(kw) {
          var list = YJ.state.games.filter(function (g) {
            return !kw || g.name.indexOf(kw) >= 0 || g.publisherName.indexOf(kw) >= 0;
          });
          grid.innerHTML = list.map(function (g) {
            return '<button data-id="' + g.id + '"><img src="' + esc(g.icon) + '" style="width:54px;height:54px;border-radius:16px;object-fit:cover">' +
              '<span style="font-size:10.5px;color:var(--muted);text-align:center;line-height:1.3">' + esc(g.name) + '</span></button>';
          }).join('') || '<p class="muted small" style="grid-column:1/-1;text-align:center;padding:20px">没有找到相关游戏</p>';
        }
        paint('');
        input.oninput = function () { paint(input.value.trim()); };
        grid.onclick = function (e) {
          var b = e.target.closest('button[data-id]');
          if (!b) return;
          var g = ui.gameOf(b.dataset.id);
          YJ.closeModal();
          onPick(g);
        };
      }
    });
    return box;
  };

  ui.roleSwitch = function () { };

  YJ.ui = ui;
})(window);
