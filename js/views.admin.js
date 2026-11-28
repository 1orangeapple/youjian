/* ============================================================
   游鉴 · 审核中心（客服专用）
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon;

  YJ.route('/admin', function () {
    if (!YJ.state.session) { YJ.go('/login'); return ''; }
    if (!api.isSupport()) {
      return ui.topbar({ title: '审核中心', back: true }) +
        '<div class="page">' + ui.empty('lock', '仅官方客服可访问', '如需开通请联系平台管理员') + '</div>';
    }
    setTimeout(loadAdmin, 0);
    return ui.topbar({ title: '审核中心', sub: '客服工作台', back: true }) +
      '<div class="page pb">' +
      '<div class="rail mt8" style="gap:8px" id="ad-tabs">' +
      '<button class="chip on" data-tab="pending">待审核</button>' +
      '<button class="chip" data-tab="approved">在售</button>' +
      '<button class="chip" data-tab="all">全部</button>' +
      '<button class="chip" data-tab="members">会员</button>' +
      '</div>' +
      '<div id="ad-body" class="mt16">' +
      '<div class="sk" style="height:120px;border-radius:18px"></div>' +
      '<div class="sk mt12" style="height:120px;border-radius:18px"></div></div>' +
      '</div>';
  });

  function loadAdmin() {
    var tabs = YJ.$('#ad-tabs');
    tabs.onclick = function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      YJ.$$('[data-tab]', tabs).forEach(function (x) { x.classList.toggle('on', x === b); });
      if (b.dataset.tab === 'members') loadMembers();
      else loadProducts(b.dataset.tab);
    };
    loadProducts('pending');
  }

  async function loadProducts(tab) {
    var box = YJ.$('#ad-body');
    box.innerHTML = '<div class="sk" style="height:120px;border-radius:18px"></div>';
    try {
      var list = await api.pendingProducts(tab === 'all' ? 'all' : tab);
      if (!list.length) {
        box.innerHTML = ui.empty('check', tab === 'pending' ? '没有待审核的商品' : '暂无数据');
        return;
      }
      box.innerHTML = '<div class="list">' + list.map(function (p) {
        return '<div class="card tight">' +
          '<div class="row" style="align-items:flex-start">' +
          '<div style="width:74px;height:56px;border-radius:11px;overflow:hidden;flex:0 0 auto;background:#12162A">' +
          (p.cover ? '<img src="' + esc(p.cover) + '" style="width:100%;height:100%;object-fit:cover">' : '') + '</div>' +
          '<div class="grow">' +
          '<div class="small" style="font-weight:500;line-height:1.4">' + esc(p.title) + '</div>' +
          '<div class="row mt4" style="gap:6px"><span class="sn" style="font-size:10px;padding:2px 6px">' + esc(p.code) + '</span>' +
          '<span class="tiny dim">' + esc(p.game_name) + '</span></div></div>' +
          '<div style="text-align:right"><b style="color:var(--gold)">¥' + YJ.money(p.price) + '</b></div>' +
          '</div>' +
          '<div class="tiny dim mt8">卖家 ' + esc(p.seller ? p.seller.username : '—') + ' · ' + YJ.timeAgo(p.created_at) + '提交</div>' +
          (p.description ? '<div class="tiny muted mt4 clamp2" style="line-height:1.5">' + esc(p.description) + '</div>' : '') +
          '<div class="row mt12" style="gap:8px">' +
          '<button class="btn xs ghost" data-view="' + esc(p.code) + '">查看详情</button>' +
          (p.status === 'pending'
            ? '<span class="grow"></span><button class="btn xs danger" data-reject="' + p.id + '">驳回</button>' +
            '<button class="btn xs" data-pass="' + p.id + '">通过上架</button>'
            : '<span class="grow"></span>' + ui.statusChip(p.status)) +
          '</div></div>';
      }).join('') + '</div>';

      box.onclick = async function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.view) { YJ.go('/p/' + b.dataset.view); return; }
        if (b.dataset.pass) {
          b.disabled = true;
          try { await api.auditProduct(b.dataset.pass, true, ''); YJ.toast('已通过并上架', 'ok'); loadProducts(tab); }
          catch (err) { YJ.toast(api.errMsg(err), 'err'); b.disabled = false; }
        }
        if (b.dataset.reject) {
          var note = await YJ.prompt({ title: '驳回原因', placeholder: '例如：截图不清晰 / 缺少账号截图 / 价格异常' });
          if (note === null) return;
          b.disabled = true;
          try { await api.auditProduct(b.dataset.reject, false, note || '资料不完整'); YJ.toast('已驳回', 'ok'); loadProducts(tab); }
          catch (err) { YJ.toast(api.errMsg(err), 'err'); b.disabled = false; }
        }
      };
    } catch (e) {
      box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e));
    }
  }

  function loadMembers() {
    var box = YJ.$('#ad-body');
    box.innerHTML =
      '<div class="card tight"><div class="small" style="font-weight:500;margin-bottom:10px">会员权益管理</div>' +
      '<p class="tiny dim" style="line-height:1.7;margin-bottom:12px">' +
      '为指定用户开通「合伙人」权益后，该账号下单无需支付、直接进入交易流程，其余功能与普通用户完全一致。</p>' +
      '<div class="searchbar" style="height:44px">' + icon('search', 17) +
      '<input id="ad-user" placeholder="输入用户名搜索"><button class="go" id="ad-user-btn">搜索</button></div></div>' +
      '<div id="ad-users" class="list mt12"></div>';

    var input = YJ.$('#ad-user');
    var go = function () { searchUsers(input.value.trim()); };
    YJ.$('#ad-user-btn').onclick = go;
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    searchUsers('');

    async function searchUsers(kw) {
      var host = YJ.$('#ad-users');
      try {
        var list = kw ? await api.searchUsers(kw)
          : (await YJ.sb.from('profiles').select('id,username,avatar,role,is_internal,created_at')
            .order('created_at', { ascending: false }).limit(20)).data || [];
        host.innerHTML = list.map(function (u) {
          return '<div class="card tight"><div class="row">' + ui.avatar(u, 'sm') +
            '<div class="grow"><div class="small" style="font-weight:500">' + esc(u.username) +
            (u.role === 'support' ? ' <span class="role support">客服</span>' : '') +
            (u.is_internal ? ' <span class="role seller">合伙人</span>' : '') + '</div>' +
            '<div class="tiny dim">' + YJ.fmtDate(u.created_at) + ' 注册</div></div>' +
            '<button class="btn xs ' + (u.is_internal ? 'ghost' : 'soft') + '" data-u="' + esc(u.username) + '" data-v="' + (!u.is_internal) + '">' +
            (u.is_internal ? '取消权益' : '开通权益') + '</button></div></div>';
        }).join('') || '<p class="tiny dim" style="text-align:center;padding:16px">没有找到用户</p>';

        host.onclick = async function (e) {
          var b = e.target.closest('[data-u]'); if (!b) return;
          b.disabled = true;
          try {
            await api.grantInternal(b.dataset.u, b.dataset.v === 'true');
            YJ.toast('已更新', 'ok');
            searchUsers(input.value.trim());
          } catch (err) { YJ.toast(api.errMsg(err), 'err'); b.disabled = false; }
        };
      } catch (e) { host.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e)); }
    }
  }
})(window);
