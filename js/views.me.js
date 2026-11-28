/* ============================================================
   游鉴 · 个人中心 / 通知 / 协议
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon;

  YJ.route('/me', function () {
    if (!YJ.state.session) {
      return '<div class="auth-wrap"><div class="auth-logo"><div class="mark">' + icon('user', 34) + '</div>' +
        '<h2>个人中心</h2><p>登录后查看你的交易与账号</p></div>' +
        '<button class="btn block" onclick="YJ.go(\'/login\')">登录 / 注册</button>' +
        '<a class="btn ghost block mt12" href="#/privacy">隐私政策</a></div>';
    }
    setTimeout(loadMe, 0);
    return ui.topbar({ title: '我的', sub: '个人中心',
      right: '<button class="icon-btn" onclick="YJ.go(\'/notifications\')">' + icon('bell', 19) + '</button>' }) +
      '<div class="page pb"><div id="me-body">' +
      '<div class="sk" style="height:96px;border-radius:26px"></div>' +
      '<div class="sk mt16" style="height:64px;border-radius:18px"></div></div></div>';
  });

  async function loadMe() {
    var box = YJ.$('#me-body');
    try { await api.loadProfile(); } catch (e) { }
    var p = YJ.state.profile;
    if (!p) { box.innerHTML = ui.empty('warn', '资料读取失败', '请尝试重新登录'); return; }

    var counts = { selling: 0, sold: 0, orders: 0, chat: 0 };
    try {
      var r = await YJ.sb.from('products').select('status').eq('seller_id', p.id);
      (r.data || []).forEach(function (x) {
        if (x.status === 'approved' || x.status === 'pending') counts.selling++;
        if (x.status === 'sold') counts.sold++;
      });
      var o = await api.myOrders();
      counts.orders = o.length;
      var c = await api.myConversationsAll();
      counts.chat = c.length;
    } catch (e) { }

    var isSupport = p.role === 'support';
    box.innerHTML =
      '<div class="profile-head">' + ui.avatar(p, 'lg') +
      '<div class="grow"><div class="name">' + esc(p.username) +
      (isSupport ? '<span class="role support">官方客服</span>' : '') +
      (p.is_internal ? '<span class="role seller">合伙人</span>' : '') + '</div>' +
      '<div class="tiny dim mt4">ID ' + p.id.slice(0, 8) + ' · ' + YJ.fmtDate(p.created_at) + ' 加入</div>' +
      '<div class="tiny muted mt4">' + esc(p.bio || '这个人很低调，什么都没写') + '</div></div>' +
      '<button class="icon-btn" id="me-edit">' + icon('edit', 17) + '</button></div>' +

      '<div class="stat-row">' +
      '<button onclick="YJ.go(\'/mygoods\')"><b>' + counts.selling + '</b><span>在售/审核</span></button>' +
      '<button onclick="YJ.go(\'/mygoods\')"><b>' + counts.sold + '</b><span>已售出</span></button>' +
      '<button onclick="YJ.go(\'/chats\')"><b>' + counts.orders + '</b><span>订单</span></button>' +
      '<button onclick="YJ.go(\'/chats\')"><b>' + counts.chat + '</b><span>交易群</span></button>' +
      '</div>' +

      (isSupport ? '<div class="menu mt16">' +
        '<button class="menu-item" onclick="YJ.go(\'/admin\')"><span class="mi">' + icon('shield', 17) + '</span>' +
        '<span class="grow"><b style="font-size:14px;font-weight:500">审核中心</b>' +
        '<span class="tiny dim" style="display:block">商品审核 · 订单处理 · 会员权益</span></span>' +
        '<span class="arrow">›</span></button></div>' : '') +

      '<div class="menu mt16">' +
      item('users', '切换账号', '#', 'YJ.accounts.open()', YJ.accounts.list().length > 1 ? (YJ.accounts.list().length + ' 个') : '') +
      item('grid', '我的发布', '/mygoods') +
      item('wallet', '我的订单', '/chats') +
      item('chat', '交易群', '/chats') +
      item('bell', '消息通知', '/notifications') +
      '</div>' +

      '<div class="menu mt16">' +
      item('doc', '用户协议', '/terms') +
      item('shield', '隐私政策', '/privacy') +
      item('gear', '关于游鉴', '/about') +
      '</div>' +

      '<button class="btn danger block mt20" id="me-logout">退出登录</button>' +
      '<p class="footer-note">游鉴 v' + esc(YJ.CFG.VERSION) + ' · 官方客服全程陪同交易</p>';

    YJ.$('#me-edit').onclick = editProfile;
    YJ.$('#me-logout').onclick = async function () {
      var ok = await YJ.confirm({ title: '退出登录', text: '确定要退出当前账号吗？', ok: '退出' });
      if (!ok) return;
      await api.signOut();
      YJ.state.profile = null; YJ.state.session = null;
      YJ.go('/', true);
    };
  }

  function item(ic, label, path, action, extra) {
    var click = action || ("YJ.go('" + path + "')");
    return '<button class="menu-item" onclick="' + click + '">' +
      '<span class="mi">' + icon(ic, 17) + '</span>' +
      '<span class="grow" style="font-size:14px">' + label + '</span>' +
      (extra ? '<span class="tiny dim" style="margin-right:6px">' + extra + '</span>' : '') +
      '<span class="arrow">›</span></button>';
  }

  function editProfile() {
    var p = YJ.state.profile;
    var avatars = ['🦊', '🐯', '🐼', '🦉', '🐺', '🐲', '🦅', '🐳', '🦁', '🐨', '🦄', '🐧'];
    var chosen = p.avatar;
    function avaHtml(a) {
      return (a && a.length > 3)
        ? '<img src="' + esc(a) + '" style="width:100%;height:100%;object-fit:cover">'
        : esc(a || '🦊');
    }
    YJ.sheet({
      title: '编辑资料',
      content: '<div class="field"><label>头像</label>' +
        '<div class="row" style="gap:14px;margin-bottom:12px">' +
        '<div class="ava lg" id="ep-preview">' + avaHtml(chosen) + '</div>' +
        '<div class="col" style="gap:8px">' +
        '<button class="btn ghost sm" id="ep-upload">' + icon('camera', 15) + ' 上传图片</button>' +
        '<span class="tiny dim">支持 JPG/PNG，会自动裁剪为方形</span>' +
        '</div></div>' +
        '<div class="rail" id="ep-ava">' +
        avatars.map(function (a) {
          return '<button data-a="' + a + '" style="width:44px;height:44px;border-radius:14px;font-size:22px;flex:0 0 auto;' +
            'border:1px solid ' + (a === p.avatar ? 'rgba(124,92,255,.8)' : 'var(--line)') + ';background:var(--surface)">' + a + '</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>昵称</label><input class="input" id="ep-name" maxlength="14" value="' + esc(p.username) + '"></div>' +
        '<div class="field"><label>个性签名</label><input class="input" id="ep-bio" maxlength="30" value="' + esc(p.bio || '') + '" placeholder="一句话介绍自己"></div>' +
        '<div class="err" id="ep-err"></div>' +
        '<button class="btn block mt16" id="ep-ok">保存</button>',
      onMount: function (el) {
        var preview = el.querySelector('#ep-preview');
        el.querySelector('#ep-ava').onclick = function (e) {
          var b = e.target.closest('[data-a]'); if (!b) return;
          chosen = b.dataset.a;
          preview.innerHTML = avaHtml(chosen);
          YJ.$$('[data-a]', el).forEach(function (x) { x.style.borderColor = 'var(--line)'; });
          b.style.borderColor = 'rgba(124,92,255,.8)';
        };

        var picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'image/*';
        picker.style.display = 'none';
        document.body.appendChild(picker);
        el.querySelector('#ep-upload').onclick = function () { picker.click(); };
        picker.onchange = async function () {
          var f = picker.files && picker.files[0];
          picker.value = '';
          if (!f) return;
          var btn = el.querySelector('#ep-upload');
          btn.disabled = true; btn.textContent = '上传中…';
          try {
            var blob = await YJ.imageToBlob(f, 320, 0.9);
            blob.name = 'avatar-' + Date.now() + '.jpg';
            var urls = await YJ.api.uploadImages([blob]);
            chosen = urls[0];
            preview.innerHTML = avaHtml(chosen);
            YJ.$$('[data-a]', el).forEach(function (x) { x.style.borderColor = 'var(--line)'; });
            btn.textContent = '已上传';
          } catch (err) {
            btn.textContent = '上传失败';
            el.querySelector('#ep-err').textContent = YJ.api.errMsg(err);
          }
          btn.disabled = false;
          picker.remove();
        };

        el.querySelector('#ep-ok').onclick = async function () {
          var name = el.querySelector('#ep-name').value.trim();
          if (name.length < 2) { el.querySelector('#ep-err').textContent = '昵称至少 2 个字'; return; }
          this.disabled = true; this.textContent = '保存中…';
          try {
            await YJ.api.updateProfile({ username: name, avatar: chosen, bio: el.querySelector('#ep-bio').value.trim() });
            YJ.accounts.save(YJ.state.session, YJ.state.profile);
            YJ.closeModal(); YJ.toast('已保存', 'ok'); loadMe();
          } catch (e) {
            el.querySelector('#ep-err').textContent = YJ.api.errMsg(e);
            this.disabled = false; this.textContent = '保存';
          }
        };
      }
    });
  }

  /* ---------------- 通知 ---------------- */
  YJ.route('/notifications', function () {
    if (!YJ.state.session) { YJ.go('/login'); return ''; }
    setTimeout(async function () {
      var box = YJ.$('#nt-list');
      try {
        var list = await api.notifications();
        box.innerHTML = list.length ? '<div class="list">' + list.map(function (n) {
          var ic = n.kind === 'audit_pass' ? 'check' : n.kind === 'audit_reject' ? 'warn' : 'bell';
          var col = n.kind === 'audit_reject' ? 'var(--danger)' : n.kind === 'audit_pass' ? 'var(--ok)' : '#B9A8FF';
          return '<div class="card tight" ' + (n.link ? 'onclick="YJ.go(\'' + esc(n.link) + '\')" style="cursor:pointer"' : '') + '>' +
            '<div class="row" style="align-items:flex-start">' +
            '<span style="color:' + col + ';margin-top:2px">' + icon(ic, 17) + '</span>' +
            '<div class="grow"><div class="between"><span class="small" style="font-weight:500">' + esc(n.title) + '</span>' +
            '<span class="tiny dim">' + YJ.timeAgo(n.created_at) + '</span></div>' +
            '<div class="tiny muted mt4" style="line-height:1.6">' + esc(n.body) + '</div></div></div></div>';
        }).join('') + '</div>' : ui.empty('bell', '暂无通知');
        api.markAllRead();
      } catch (e) { box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e)); }
    }, 0);
    return ui.topbar({ title: '消息通知', back: true }) +
      '<div class="page pb"><div id="nt-list" class="mt12">' +
      '<div class="sk" style="height:74px"></div><div class="sk mt12" style="height:74px"></div></div></div>';
  });

  /* ---------------- 关于 ---------------- */
  YJ.route('/about', function () {
    return ui.topbar({ title: '关于游鉴', back: true }) +
      '<div class="page pb">' +
      '<div style="text-align:center;padding:30px 0 10px">' +
      '<div style="width:80px;height:80px;border-radius:26px;background:var(--grad);display:grid;place-items:center;margin:0 auto 16px;box-shadow:0 24px 48px -22px rgba(124,92,255,1)">' +
      icon('shield', 40) + '</div>' +
      '<h2 style="font-size:20px;letter-spacing:.3em;text-indent:.3em">游鉴</h2>' +
      '<p class="tiny dim mt8">v' + esc(YJ.CFG.VERSION) + '</p></div>' +
      '<div class="card mt20 doc">' +
      '<p>游鉴是一个专注游戏账号交易担保的平台。我们不参与账号定价，只做三件事：<b>审核上架信息、撮合买卖双方、监督交易流程</b>。</p>' +
      '<h3>交易流程</h3>' +
      '<ul><li>卖家上架账号 → 客服审核 → 展示在大厅</li>' +
      '<li>买家拍下 → 系统建立专属交易群</li>' +
      '<li>买家付款给客服 → 客服确认收款</li>' +
      '<li>卖家在群内提交账号信息 → 客服核验并下发</li>' +
      '<li>买家换绑完成 → 客服放款，交易结束</li></ul>' +
      '<h3>联系我们</h3>' +
      '<p>' + esc(YJ.CFG.CONTACT) + '</p>' +
      '</div>' +
      '<p class="footer-note">© ' + new Date().getFullYear() + ' 游鉴 · 保留所有权利</p>' +
      '</div>';
  });

  /* ---------------- 协议 ---------------- */
  YJ.route('/privacy', function () {
    return ui.topbar({ title: '隐私政策', back: true }) +
      '<div class="page pb"><div class="card mt12 doc">' +
      '<p class="updated">最近更新：2026 年 1 月 1 日 · 生效日期：2026 年 1 月 1 日</p>' +
      '<p>游鉴（以下简称"我们"）深知个人信息对你的重要性。本政策说明我们在你使用游鉴游戏账号交易服务时，如何收集、使用、存储和保护你的信息。请你仔细阅读并理解本政策。</p>' +

      '<h3>一、我们收集的信息</h3>' +
      '<ul>' +
      '<li><b>账号信息：</b>你注册时提供的邮箱、昵称、头像。邮箱仅用于登录与找回密码。</li>' +
      '<li><b>交易信息：</b>你发布或购买的商品信息、订单记录、交易群聊天记录、换绑所需的账号密码。</li>' +
      '<li><b>设备信息：</b>为保障账号安全，我们可能记录设备型号、操作系统版本与登录时间。</li>' +
      '</ul>' +

      '<h3>二、我们如何使用信息</h3>' +
      '<ul>' +
      '<li>完成账号注册、登录与身份识别；</li>' +
      '<li>撮合交易、建立交易群、监督交易流程；</li>' +
      '<li>审核商品信息，防范欺诈、盗号等违法违规行为；</li>' +
      '<li>处理交易纠纷、响应用户申诉。</li>' +
      '</ul>' +

      '<h3>三、信息的存储与保护</h3>' +
      '<p>你的数据存储于具备访问控制的云端数据库，传输过程使用 HTTPS 加密。账号密码等敏感字段仅官方客服与成交买家可见，普通用户无法读取。我们采用行级权限控制，确保每位用户只能访问与自己相关的数据。</p>' +
      '<p>我们建议你在交易完成后立即修改账号密码并绑定自己的手机号，避免账号被他人找回。</p>' +

      '<h3>四、信息的共享</h3>' +
      '<p>除以下情形外，我们不会向第三方共享你的个人信息：</p>' +
      '<ul>' +
      '<li>为完成交易，向交易相对方披露必要信息（如卖家昵称、商品信息）；</li>' +
      '<li>依据法律法规或司法机关的强制要求；</li>' +
      '<li>取得你的明确同意。</li>' +
      '</ul>' +

      '<h3>五、你的权利</h3>' +
      '<p>你有权访问、更正、删除你的个人信息，也可以注销账号。如需行使上述权利，可通过交易群联系官方客服。</p>' +

      '<h3>六、未成年人保护</h3>' +
      '<p>本服务面向年满 18 周岁的用户。若你未满 18 周岁，请在监护人陪同下阅读本政策并在其同意后使用本服务。</p>' +

      '<h3>七、政策更新</h3>' +
      '<p>本政策可能适时更新，更新后将在本页面公布。若你在更新后继续使用本服务，即视为接受修订后的政策。</p>' +

      '<h3>八、联系我们</h3>' +
      '<p>如对本政策有任何疑问，可通过站内交易群或官方客服渠道与我们联系。</p>' +
      '</div></div>';
  });

  YJ.route('/terms', function () {
    return ui.topbar({ title: '用户协议', back: true }) +
      '<div class="page pb"><div class="card mt12 doc">' +
      '<p class="updated">最近更新：2026 年 1 月 1 日</p>' +
      '<p>欢迎使用游鉴。在使用本平台服务前，请你认真阅读本协议全部内容。你注册、登录或使用本平台服务，即表示你已阅读并同意本协议。</p>' +

      '<h3>一、服务内容</h3>' +
      '<p>游鉴为游戏账号交易提供信息发布、交易撮合与流程监督服务。平台本身不销售游戏账号，交易标的由卖家提供。</p>' +

      '<h3>二、账号与实名</h3>' +
      '<ul>' +
      '<li>你应使用真实有效的信息注册，并对账号下的全部行为负责；</li>' +
      '<li>不得将账号出借、转让或出售给他人使用；</li>' +
      '<li>发现账号异常应立即联系官方客服。</li>' +
      '</ul>' +

      '<h3>三、上架规范</h3>' +
      '<ul>' +
      '<li>卖家应保证对交易账号享有合法处分权，账号来源合法；</li>' +
      '<li>应如实填写账号信息，不得虚构战力、皮肤、等级等；</li>' +
      '<li>禁止上架盗号、租号、共享号及涉及未成年人身份信息的账号；</li>' +
      '<li>所有商品须经客服审核后方可展示，平台有权拒绝或下架违规商品。</li>' +
      '</ul>' +

      '<h3>四、交易规则</h3>' +
      '<ul>' +
      '<li>买家应在交易群内按客服指引完成付款，<b>任何私下转账均不受平台保障</b>；</li>' +
      '<li>卖家应在客服监督下提交账号信息，不得私自更改密码或找回账号；</li>' +
      '<li>买家完成换绑并确认后，交易视为完成；</li>' +
      '<li>交易过程中如出现账号被找回、信息不实等情况，平台将介入处理，必要时冻结相关账号。</li>' +
      '</ul>' +

      '<h3>五、禁止行为</h3>' +
      '<p>用户不得利用本平台从事欺诈、洗钱、侵犯他人财产权或其他违法违规活动。一经查实，平台有权立即封禁账号并保留追究法律责任的权利。</p>' +

      '<h3>六、免责声明</h3>' +
      '<p>游戏账号交易存在固有风险，包括但不限于原号主找回、游戏官方封禁等。平台已尽合理审查义务，但不对因游戏运营方政策或用户自身原因造成的损失承担赔偿责任。</p>' +

      '<h3>七、协议变更</h3>' +
      '<p>平台有权根据业务需要修订本协议，修订内容将在本页面公示。若你不同意修订内容，应停止使用本服务。</p>' +

      '<h3>八、其他</h3>' +
      '<p>本协议的解释与争议解决适用中华人民共和国法律。如有疑问，请联系官方客服。</p>' +
      '</div></div>';
  });

})(window);
