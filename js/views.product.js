/* ============================================================
   游鉴 · 商品详情 / 下单
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon, money = YJ.money;

  YJ.route('/p/:code', function (r) {
    var code = r.params.code;
    setTimeout(function () { loadDetail(code); }, 0);
    return ui.topbar({ back: true, title: '商品详情', solid: true }) +
      '<div class="page">' + ui.skeletonGrid(2) + '</div>';
  });

  async function loadDetail(code) {
    var app = YJ.$('#app');
    if (!YJ.sb) { app.innerHTML = ui.topbar({ back: true, title: '商品详情' }) + '<div class="page">' + ui.empty('gear', '尚未连接数据服务', '请先配置 Supabase') + '</div>'; return; }

    var p = null, secret = null;
    try { p = await api.getProductByCode(code); } catch (e) { }
    if (!p) {
      app.innerHTML = ui.topbar({ back: true, title: '商品详情' }) + '<div class="page">' +
        ui.empty('search', '没有找到编号 ' + api.normalizeCode(code), '检查一下编号是否输入正确',
          '<button class="btn ghost mt16" onclick="YJ.go(\'/market\')">去逛逛</button>') + '</div>';
      return;
    }

    var isMine = YJ.state.profile && p.seller_id === YJ.state.profile.id;
    var isSupport = api.isSupport();
    var pending = p.status === 'pending';
    var rejected = p.status === 'rejected';
    var sold = p.status === 'sold' || p.status === 'offline';
    var imgs = (p.images && p.images.length ? p.images : (p.cover ? [p.cover] : []));

    try { if (isMine || isSupport) secret = await api.getProductSecret(p.id); } catch (e) { }

    var html =
      '<div class="detail-cover">' +
      '<div class="detail-nav"><button class="icon-btn" onclick="history.back()">' + icon('back', 20) + '</button>' +
      '<button class="icon-btn" onclick="YJ.copy(\'' + esc(p.code) + '\')">' + icon('copy', 18) + '</button></div>' +
      (imgs.length
        ? '<div class="slides" id="slides">' + imgs.map(function (u) { return '<img src="' + esc(u) + '" alt="">'; }).join('') + '</div>'
        : '<div style="height:100%;display:grid;place-items:center;color:#2B3050">' + icon('img', 44) + '</div>') +
      (imgs.length > 1 ? '<div class="dots" id="dots">' + imgs.map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="page pb" style="padding-bottom:96px">' +
      (pending || rejected ? '<div class="card tight mt8" style="border-color:rgba(255,174,67,.3);background:rgba(255,174,67,.07)">' +
        '<div class="row"><span class="chip warn">' + (pending ? '审核中' : '未通过') + '</span>' +
        '<span class="small muted">' + (pending ? '商品正在客服审核，通过后自动上架' : '原因：' + esc(p.audit_note || '资料不完整')) + '</span></div></div>' : '') +
      '<div class="price-block">' +
      '<div class="now"><i>¥</i>' + money(p.price) + '</div>' +
      (p.original_price ? '<div class="old">¥' + money(p.original_price) + '</div>' : '') +
      (p.status === 'approved' ? '<span class="chip gold">官方担保</span>' : '') +
      '</div>' +
      '<h1 class="detail-title">' + esc(p.title) + '</h1>' +
      '<div class="row mt12" style="gap:8px;flex-wrap:wrap">' +
      '<span class="sn">编号 ' + esc(p.code) + ' · 点击复制</span>' +
      '<span class="chip">' + esc(p.game_name) + '</span>' +
      (p.platform ? '<span class="chip">' + esc(p.platform) + '</span>' : '') +
      '</div>' +

      '<div class="meta-grid">' +
      '<div><span>区服</span><b>' + esc(p.server || '不限') + '</b></div>' +
      '<div><span>等级/战力</span><b>' + esc(p.level_info || '见描述') + '</b></div>' +
      '<div><span>浏览</span><b>' + p.view_count + ' 次</b></div>' +
      '</div>' +

      '<div class="section-head"><h2>账号描述</h2></div>' +
      '<div class="card"><p class="desc">' + esc(p.description || '卖家很懒，什么都没写。') + '</p></div>' +

      '<div class="section-head"><h2>账号信息</h2></div>' +
      (secret && (secret.account || secret.note)
        ? '<div class="card"><div class="cred-card" style="background:rgba(51,214,159,.07);border-color:rgba(51,214,159,.25)">' +
        '<div class="ct">' + icon('key', 15) + '<span>已录入（仅本人可见）</span></div>' +
        '<div class="kv"><span>账号</span><b>' + esc(secret.account || '—') + '</b></div>' +
        '<div class="kv"><span>密码</span><b>' + (secret.password ? '••••••••' : '—') + '</b></div>' +
        (secret.note ? '<div class="kv"><span>备注</span><b>' + esc(secret.note) + '</b></div>' : '') +
        '</div></div>'
        : '<div class="locked">' + icon('lock', 18) + '<span>账号与密码在付款后由卖家在交易群内提交，客服核验后下发</span></div>') +

      '<div class="section-head"><h2>卖家</h2></div>' +
      '<div class="card tight"><div class="row">' + ui.avatar(p.seller, 'sm') +
      '<div class="grow"><div class="small" style="font-weight:500">' + esc(p.seller ? p.seller.username : '游鉴用户') + '</div>' +
      '<div class="tiny dim">' + YJ.timeAgo(p.created_at) + '发布</div></div>' +
      '<span class="chip ok">' + icon('shield', 12) + '担保交易</span></div></div>' +

      '<div class="card flat mt16">' +
      '<div class="row" style="gap:10px;margin-bottom:12px">' + icon('shield', 17) + '<span class="small" style="font-weight:500">游鉴三重保障</span></div>' +
      '<div class="tiny muted" style="line-height:2">' +
      '· 客服全程陪同换绑，账号异常可申诉<br>' +
      '· 交易资金由平台客服确认后放款<br>' +
      '· 账号信息加密留存，交易完成可追溯</div>' +
      '</div>' +

      '<p class="footer-note">上架时间 ' + YJ.fmtDate(p.created_at) + '</p>' +
      '</div>' +

      '<div class="buybar">' +
      '<div class="p"><b><i>¥</i>' + money(p.price) + '</b><span>' + (p.status === 'approved' ? '担保交易 · 客服陪同' : '当前不可购买') + '</span></div>' +
      (isMine
        ? '<button class="btn ghost" onclick="YJ.go(\'/mygoods\')">管理商品</button>'
        : sold ? '<button class="btn ghost" disabled>已下架</button>'
          : '<button class="btn" id="btn-buy">' + (YJ.state.profile && YJ.state.profile.is_internal ? '立即领取' : '立即购买') + '</button>') +
      '</div>';

    app.innerHTML = html;

    if (imgs.length > 1) {
      var sl = YJ.$('#slides'), dots = YJ.$('#dots');
      sl.onscroll = function () {
        var idx = Math.round(sl.scrollLeft / sl.clientWidth);
        YJ.$$('i', dots).forEach(function (d, i) { d.classList.toggle('on', i === idx); });
      };
    }

    var sn = app.querySelector('.sn');
    if (sn) sn.onclick = function () { YJ.copy(p.code); };

    var buy = YJ.$('#btn-buy');
    if (buy) buy.onclick = function () { startBuy(p); };

    if (p.status === 'approved') api.bumpView(p.id);
  }

  async function startBuy(p) {
    if (!YJ.state.session) {
      YJ.toast('请先登录');
      YJ.go('/login');
      return;
    }
    if (!YJ.state.profile) { await api.loadProfile().catch(function () { }); }
    var free = api.isInternal();
    var ok = await YJ.confirm({
      title: free ? '确认领取' : '确认下单',
      text: free
        ? '该账号将直接进入交易流程，金额 ¥0，无需付款。'
        : '下单后系统会为你创建专属交易群，客服将在群内发送收款方式。确认以 ¥' + money(p.price) + ' 拍下「' + p.title + '」？',
      ok: free ? '立即领取' : '确认下单'
    });
    if (!ok) return;

    try {
      YJ.sheet({ center: true, title: '正在创建订单', dismissable: false, content: '<p class="small muted" style="text-align:center;padding:10px 0">请稍候…</p>' });
      var res = await api.createOrder(p.id);
      YJ.closeModal();
      YJ.sheet({
        center: true, title: free ? '已进入交易流程' : '订单已创建',
        content: '<div class="card tight" style="text-align:center;margin-bottom:16px">' +
          '<div class="tiny dim">订单号</div>' +
          '<div style="font-family:ui-monospace,Menlo,monospace;font-size:16px;letter-spacing:.06em;margin-top:4px">' + esc(res.order_no) + '</div>' +
          '<div class="divider"></div>' +
          '<div class="tiny dim">应付金额</div>' +
          '<div style="font-size:24px;font-weight:700;color:var(--gold);margin-top:2px">¥' + money(res.amount) + '</div></div>' +
          '<p class="small muted" style="line-height:1.7;margin-bottom:16px">' +
          (free ? '交易群已建好，客服会尽快开始流程。' : '请进入交易群联系客服完成付款，付款后客服会立即开启交易流程。') + '</p>' +
          '<button class="btn block" onclick="YJ.closeModal();YJ.go(\'/chat/' + res.conversation_id + '\')">进入交易群</button>' +
          '<button class="btn ghost block mt8" onclick="YJ.closeModal()">稍后再说</button>'
      });
      YJ.refreshUnread && YJ.refreshUnread();
    } catch (e) {
      YJ.closeModal();
      YJ.toast(api.errMsg(e), 'err');
    }
  }

  YJ.startBuy = startBuy;
})(window);
