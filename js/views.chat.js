/* ============================================================
   游鉴 · 消息列表 / 交易群
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon, money = YJ.money;

  var STAGE = {
    trading: { t: '交易中', c: 'ok' },
    rebind: { t: '换绑阶段', c: 'warn' },
    done: { t: '已完成', c: '' }
  };

  function seenKey(id) { return 'yj_seen_' + id; }
  function markSeen(id) { try { localStorage.setItem(seenKey(id), new Date().toISOString()); } catch (e) { } }

  YJ.refreshUnread = async function () {
    if (!YJ.state.session) { YJ.state.unread = 0; YJ.updateTabs(); return; }
    try {
      var list = await api.myConversationsAll();
      var n = 0;
      list.forEach(function (c) {
        var seen = localStorage.getItem(seenKey(c.id));
        if (!seen || new Date(c.last_message_at) > new Date(seen)) n++;
      });
      YJ.state.unread = n;
      YJ.updateTabs();
    } catch (e) { }
  };

  /* ---------------- 会话列表 ---------------- */
  YJ.route('/chats', function () {
    if (!YJ.state.session) { YJ.go('/login'); return '<div class="boot"><p class="boot-tip">前往登录…</p></div>'; }
    setTimeout(loadChats, 0);
    return ui.topbar({ title: '消息', sub: '交易群与平台通知',
      right: '<button class="icon-btn" onclick="YJ.go(\'/notifications\')">' + icon('bell', 19) + '</button>' }) +
      '<div class="page pb">' +
      '<div class="rail mt8" style="gap:8px">' +
      '<button class="chip on" id="tab-conv">交易群</button>' +
      '<button class="chip" id="tab-order">我的订单</button>' +
      '</div>' +
      '<div id="chat-list" class="mt16">' + ui.skeletonGrid(2) + '</div>' +
      '</div>';
  });

  async function loadChats() {
    var box = YJ.$('#chat-list');
    var tabConv = YJ.$('#tab-conv');
    if (tabConv) tabConv.onclick = function () { loadChats(); };
    var tabOrder = YJ.$('#tab-order');
    if (tabOrder) tabOrder.onclick = function () { loadOrders(); };

    try {
      var list = await api.myConversationsAll();
      if (!box) return;
      box.innerHTML = list.length
        ? '<div class="list">' + list.map(function (c) {
          var st = STAGE[c.stage] || STAGE.trading;
          var seen = localStorage.getItem(seenKey(c.id));
          var unread = !seen || new Date(c.last_message_at) > new Date(seen);
          var amt = c.order ? (c.order.is_free ? '内部权益' : '¥' + money(c.order.amount)) : '';
          return '<a class="conv-item" href="#/chat/' + c.id + '">' +
            '<div class="ava sm" style="width:44px;height:44px">' + icon('chat', 20) + '</div>' +
            '<div class="grow">' +
            '<div class="between"><div class="small ellipsis" style="font-weight:500">' + esc(c.title) + '</div>' +
            '<span class="tiny dim" style="flex:0 0 auto;margin-left:8px">' + YJ.timeAgo(c.last_message_at) + '</span></div>' +
            '<div class="row mt4" style="gap:6px">' +
            '<span class="chip ' + st.c + '" style="height:20px;font-size:10px;padding:0 7px">' + st.t + '</span>' +
            '<span class="tiny dim ellipsis">' + esc(c.last_message || '交易群已创建') + '</span></div>' +
            '</div>' +
            (unread ? '<span class="unread"></span>' : '') +
            '</a>';
        }).join('') + '</div>'
        : ui.empty('chat', '还没有交易群', '拍下一个账号后，系统会自动为你建群',
          '<button class="btn mt16" onclick="YJ.go(\'/market\')">去逛一逛</button>');
      YJ.refreshUnread();
    } catch (e) {
      if (box) box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e));
    }

    if (tabConv) tabConv.classList.add('on');
    if (tabOrder) tabOrder.classList.remove('on');
  }

  async function loadOrders() {
    var box = YJ.$('#chat-list');
    var t1 = YJ.$('#tab-conv'), t2 = YJ.$('#tab-order');
    if (t1) t1.classList.remove('on');
    if (t2) t2.classList.add('on');
    box.innerHTML = '<div class="sk" style="height:80px"></div><div class="sk mt12" style="height:80px"></div>';
    try {
      var list = await api.myOrders();
      box.innerHTML = list.length ? '<div class="list">' + list.map(function (o) {
        return '<div class="card tight"><div class="between">' +
          '<div class="small" style="font-weight:500">' + esc(o.product ? o.product.title : '订单') + '</div>' +
          ui.statusChip(o.status) + '</div>' +
          '<div class="row mt8"><span class="sn" style="font-size:10.5px">' + esc(o.order_no) + '</span>' +
          '<span class="tiny dim">' + YJ.fmtDate(o.created_at) + '</span></div>' +
          '<div class="between mt8"><span class="tiny dim">' + (o.buyer_id === (YJ.state.profile && YJ.state.profile.id) ? '我是买家' : '我是卖家') + '</span>' +
          '<b style="color:var(--gold)">' + (o.is_free ? '¥0' : '¥' + money(o.amount)) + '</b></div>' +
          '</div>';
      }).join('') + '</div>' : ui.empty('doc', '还没有订单');
    } catch (e) { box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e)); }
  }

  /* ---------------- 交易群 ---------------- */
  YJ.route('/chat/:id', function (r) {
    if (!YJ.state.session) { YJ.go('/login'); return '<div class="boot"><p class="boot-tip">前往登录…</p></div>'; }
    var id = r.params.id;
    setTimeout(function () { mountChat(id); }, 0);
    return '<div class="chat-wrap"><header class="topbar solid">' +
      '<button class="icon-btn plain" onclick="YJ.go(\'/chats\')">' + icon('back', 22) + '</button>' +
      '<div class="grow"><h1 id="ch-title">交易群</h1><div class="sub" id="ch-sub">正在载入…</div></div>' +
      '<button class="icon-btn" id="ch-members">' + icon('users', 19) + '</button></header>' +
      '<div id="ch-info"></div><div class="chat-body" id="chat-body"></div>' +
      '<div id="ch-quick"></div><div id="ch-tools"></div><div class="chat-input" id="ch-input"></div></div>';
  });

  var chatCtx = null;

  async function mountChat(id) {
    markSeen(id);
    try {
      var conv = await api.getConversation(id);
      if (!conv) { YJ.toast('交易群不存在或无权限查看', 'err'); YJ.go('/chats'); return; }
      var members = await api.getMembers(id);
      var me = YJ.state.profile;
      var myRole = 'buyer';
      members.forEach(function (m) { if (me && m.user_id === me.id) myRole = m.member_role; });
      var isSupport = api.isSupport();
      var role = isSupport ? 'support' : myRole;

      chatCtx = { conv: conv, members: members, role: role, isSupport: isSupport };

      YJ.$('#ch-title').textContent = conv.title;
      YJ.$('#ch-sub').textContent = (conv.order ? conv.order.order_no : '') + ' · 客服全程监督';
      YJ.$('#ch-members').onclick = function () { showMembers(members); };

      renderInfo(conv);
      renderTools();
      renderQuick();
      renderInput();

      var msgs = await api.getMessages(id);
      paintMessages(msgs);

      var bodyEl = YJ.$('#chat-body');
      if (bodyEl) {
        bodyEl.onclick = function (e) {
          var im = e.target.closest('[data-img]');
          if (im) viewImage(im.dataset.img);
        };
      }

      var off = api.subscribeMessages(id, function (p) {
        if (p.eventType === 'INSERT' && p.new) {
          appendMessage(p.new);
          markSeen(id);
        } else if (p.eventType === 'UPDATE') {
          api.getMessages(id).then(paintMessages);
        }
      });
      var timer = setInterval(function () {
        if (!document.getElementById('chat-body')) { clearInterval(timer); off(); return; }
        api.getMessages(id).then(function (m) {
          var cur = document.querySelectorAll('#chat-body .msg').length;
          if (m.length !== cur) paintMessages(m);
        });
      }, 8000);
      YJ.onRouteMount(function () { off(); clearInterval(timer); chatCtx = null; });
    } catch (e) {
      YJ.toast(api.errMsg(e), 'err');
    }
  }

  function renderInfo(conv) {
    var host = YJ.$('#ch-info');
    if (!host) return;
    var st = STAGE[conv.stage] || STAGE.trading;
    var o = conv.order || {};
    var p = o.product || {};
    host.innerHTML = '<div class="stage-tip">' +
      '<span class="chip ' + st.c + '" style="height:20px;font-size:10px;padding:0 7px">' + st.t + '</span>' +
      '<span class="grow ellipsis">' + esc(p.title || conv.title) + '</span>' +
      '<span class="sn" style="font-size:10px;padding:2px 6px">' + esc(p.code || '') + '</span></div>';
  }

  function renderTools() {
    var host = YJ.$('#ch-tools');
    if (!host) return;
    var c = chatCtx;
    if (!c || !c.isSupport) { host.innerHTML = ''; return; }
    var o = c.conv.order || {};
    var extra = '';
    if (o.status === 'pending_payment') {
      extra = '<button class="t" data-act="confirmPay">' + icon('wallet', 13) + '确认已收款</button>';
    }
    host.innerHTML = '<div class="support-tools">' +
      '<button class="t" data-act="start">' + icon('megaphone', 13) + '交易即将开始</button>' +
      '<button class="t" data-act="rebind">' + icon('key', 13) + '进入换绑阶段</button>' +
      '<button class="t" data-act="credential">' + icon('edit', 13) + '让卖家填账号</button>' +
      '<button class="t" data-act="submitSecret">' + icon('shield', 13) + '代卖家录入</button>' +
      '<button class="t" data-act="release">' + icon('check', 13) + '下发账号给买家</button>' +
      '<button class="t" data-act="done">' + icon('spark', 13) + '交易完成</button>' +
      extra +
      '<button class="t" data-act="cancel" style="background:rgba(255,107,114,.1);border-color:rgba(255,107,114,.3);color:#FF9498">关闭订单</button>' +
      '</div>';

    host.onclick = async function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var act = b.dataset.act;
      b.disabled = true;
      try {
        if (act === 'confirmPay') {
          await api.confirmPayment(o.id); YJ.toast('已确认收款', 'ok');
        } else if (act === 'start') {
          await api.assistantNotice(c.conv.id, 'start'); YJ.toast('已通知全群', 'ok');
        } else if (act === 'rebind') {
          await api.assistantNotice(c.conv.id, 'rebind'); YJ.toast('已通知换绑', 'ok');
        } else if (act === 'credential') {
          await api.assistantNotice(c.conv.id, 'credential'); YJ.toast('已发送填写卡片', 'ok');
        } else if (act === 'submitSecret') {
          openCredentialEditor(true);
        } else if (act === 'release') {
          await api.releaseCredential(c.conv.id); YJ.toast('账号已下发给买家', 'ok');
        } else if (act === 'done') {
          var ok = await YJ.confirm({ title: '确认交易完成', text: '完成后订单将标记为已完成，商品下架。', ok: '确认完成' });
          if (ok) { await api.assistantNotice(c.conv.id, 'done'); YJ.toast('交易已完成', 'ok'); }
        } else if (act === 'cancel') {
          var reason = await YJ.prompt({ title: '关闭订单', placeholder: '选择取消或退款，可填写原因' });
          var act2 = await YJ.confirm({ title: '选择处理方式', text: '取消订单不涉及退款；退款将把款项退回买家。', ok: '取消订单' });
          if (act2) { await api.closeOrder(o.id, 'cancelled'); YJ.toast('订单已取消', 'ok'); }
        }
        refreshChat();
      } catch (err) {
        YJ.toast(api.errMsg(err), 'err');
      }
      b.disabled = false;
    };
  }

  async function refreshChat() {
    var id = chatCtx && chatCtx.conv.id;
    if (!id) return;
    var conv = await api.getConversation(id);
    if (!conv) return;
    chatCtx.conv = conv;
    renderInfo(conv);
    renderTools();
    var msgs = await api.getMessages(id);
    paintMessages(msgs);
  }

  /* ---------- 催办 ---------- */
  function memberName(role) {
    var c = chatCtx;
    if (!c) return '';
    for (var i = 0; i < c.members.length; i++) {
      if (c.members[i].member_role === role && c.members[i].profile) return c.members[i].profile.username;
    }
    return role === 'buyer' ? '买家' : role === 'seller' ? '卖家' : '客服';
  }

  function renderQuick() {
    var host = YJ.$('#ch-quick');
    if (!host) return;
    var c = chatCtx;
    if (!c) { host.innerHTML = ''; return; }
    var items = [];
    if (c.isSupport || c.role === 'support') {
      items = [{ r: 'buyer', t: '催买家' }, { r: 'seller', t: '催卖家' }];
    } else if (c.role === 'seller') {
      items = [{ r: 'buyer', t: '催买家' }, { r: 'support', t: '催客服' }];
    } else {
      items = [{ r: 'seller', t: '催卖家' }, { r: 'support', t: '催客服' }];
    }
    host.innerHTML = '<div class="quick-row">' +
      items.map(function (x) {
        return '<button data-ping="' + x.r + '">' + icon('bell', 13) + x.t + '</button>';
      }).join('') + '</div>';
    host.onclick = async function (e) {
      var b = e.target.closest('[data-ping]');
      if (!b) return;
      var name = memberName(b.dataset.ping);
      b.disabled = true;
      try {
        await api.sendMessage(c.conv.id, '@' + name + ' 我有急事需处理', 'text');
        YJ.toast('已提醒' + name, 'ok');
      } catch (err) {
        YJ.toast(api.errMsg(err), 'err');
      }
      b.disabled = false;
    };
  }

  /* ---------- 图片查看 ---------- */
  function viewImage(src) {
    var box = document.createElement('div');
    box.className = 'img-viewer';
    box.innerHTML = '<img src="' + esc(src) + '">';
    box.onclick = function () { box.remove(); };
    document.body.appendChild(box);
  }
  YJ.viewImage = viewImage;

  function renderInput() {
    var host = YJ.$('#ch-input');
    if (!host) return;
    host.innerHTML = '<button class="img-btn" id="ch-img">' + icon('camera', 19) + '</button>' +
      '<textarea id="ch-text" rows="1" placeholder="输入消息…"></textarea>' +
      '<button class="send" id="ch-send">' + icon('send', 19) + '</button>';
    var ta = YJ.$('#ch-text');
    ta.addEventListener('input', function () {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 110) + 'px';
    });
    YJ.$('#ch-send').onclick = send;
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
    });

    var picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/*';
    picker.style.display = 'none';
    document.body.appendChild(picker);
    YJ.onRouteMount(function () { picker.remove(); });

    YJ.$('#ch-img').onclick = function () { picker.click(); };
    picker.onchange = async function () {
      var f = picker.files && picker.files[0];
      picker.value = '';
      if (!f) return;
      try {
        YJ.toast('图片上传中…');
        var blob = await YJ.imageToBlob(f, 1500, 0.86);
        blob.name = 'chat-' + Date.now() + '.jpg';
        var urls = await api.uploadImages([blob]);
        await api.sendMessage(chatCtx.conv.id, urls[0], 'image');
      } catch (err) {
        YJ.toast(api.errMsg(err), 'err');
      }
    };

    async function send() {
      var v = ta.value.trim();
      if (!v) return;
      ta.value = ''; ta.style.height = 'auto';
      try { await api.sendMessage(chatCtx.conv.id, v, 'text'); } catch (e) { YJ.toast(api.errMsg(e), 'err'); }
    }
  }

  /* ---------- 消息渲染 ---------- */
  function highlight(text) {
    var s = esc(text);
    s = s.replace(/@所有人/g, '<span class="at">@所有人</span>');
    s = s.replace(/@([\u4e00-\u9fa5A-Za-z0-9_]{1,12})(?!<)/g, function (m, n) {
      return '<span class="at">@' + n + '</span>';
    });
    return s.replace(/\n/g, '<br>');
  }

  function bubble(m, me) {
    var mine = m.sender_id && me && m.sender_id === me.id;
    if (m.type === 'system') {
      return '<div class="msg system"><div class="bubble">' + highlight(m.content) + '</div></div>';
    }
    if (m.type === 'notice') {
      return '<div class="msg assistant"><div class="ava sm" style="background:rgba(51,214,159,.16);border-color:rgba(51,214,159,.3)">🎧</div>' +
        '<div class="bubble-wrap" style="max-width:86%"><div class="who">游鉴小助理 ' + ui.roleTag('assistant') + '</div>' +
        '<div class="notice-card"><div class="nt">' + icon('megaphone', 13) + '平台通知</div>' + highlight(m.content) + '</div></div></div>';
    }
    if (m.type === 'credential_form' || m.type === 'credential_done') {
      return credentialCard(m);
    }
    if (m.type === 'image') {
      return '<div class="msg' + (mine ? ' mine' : '') + '">' +
        (mine ? '' : '<div class="ava sm">' + (m.sender_role === 'support' ? '🛡️' : m.sender_role === 'seller' ? '💼' : '🎮') + '</div>') +
        '<div class="bubble-wrap"><div class="who">' + esc(m.sender_name) + ' ' + ui.roleTag(m.sender_role) + '</div>' +
        '<div class="bubble image"><img data-img="' + esc(m.content) + '" src="' + esc(m.content) + '" loading="lazy" alt="图片"></div></div></div>';
    }
    return '<div class="msg' + (mine ? ' mine' : '') + '">' +
      (mine ? '' : '<div class="ava sm">' + (m.sender_role === 'support' ? '🛡️' : m.sender_role === 'seller' ? '💼' : '🎮') + '</div>') +
      '<div class="bubble-wrap"><div class="who">' + esc(m.sender_name) + ' ' + ui.roleTag(m.sender_role) + '</div>' +
      '<div class="bubble">' + highlight(m.content) + '</div></div></div>';
  }

  function credentialCard(m) {
    var c = chatCtx;
    var isSeller = c && c.role === 'seller';
    var isSupport = c && c.isSupport;
    var filled = m.payload && m.payload.filled;
    var body;
    if (m.type === 'credential_done') {
      body = '<div class="cred-card" style="background:rgba(51,214,159,.08);border-color:rgba(51,214,159,.28)">' +
        '<div class="ct" style="color:#5FE3B4">' + icon('check', 15) + '账号信息已提交</div>' +
        '<p class="tiny" style="color:var(--muted);line-height:1.6">客服正在核验，核验通过后会下发账号密码。请买家耐心等待。</p></div>';
    } else if (filled) {
      body = '<div class="cred-card" style="background:rgba(51,214,159,.08);border-color:rgba(51,214,159,.28)">' +
        '<div class="ct" style="color:#5FE3B4">' + icon('check', 15) + '卖家已填写账号信息</div>' +
        '<p class="tiny" style="color:var(--muted);line-height:1.6">内容仅客服与买家可见，请勿在群内截图传播。</p>' +
        (isSupport || isSeller ? '<button class="btn ghost sm mt12" id="cred-view">查看 / 修改</button>' : '') +
        '</div>';
    } else {
      body = '<div class="cred-card">' +
        '<div class="ct">' + icon('key', 15) + '账号信息填写</div>' +
        '<p class="tiny" style="color:var(--muted);line-height:1.65;margin-bottom:12px">' +
        (isSeller ? '请填写本次交易的账号与密码，仅客服与买家可见。' : '等待卖家填写账号信息…') + '</p>' +
        (isSeller ? '<button class="btn sm block" id="cred-fill">填写账号信息</button>' : '') +
        '</div>';
    }
    var out = '<div class="msg assistant"><div class="ava sm" style="background:rgba(51,214,159,.16);border-color:rgba(51,214,159,.3)">🎧</div>' +
      '<div class="bubble-wrap" style="max-width:86%"><div class="who">游鉴小助理 ' + ui.roleTag('assistant') + '</div>' + body + '</div></div>';
    setTimeout(function () {
      var f = document.getElementById('cred-fill');
      if (f) f.onclick = function () { openCredentialEditor(false); };
      var v = document.getElementById('cred-view');
      if (v) v.onclick = function () { openCredentialEditor(true); };
    }, 0);
    return out;
  }

  function paintMessages(list) {
    var host = YJ.$('#chat-body');
    if (!host) return;
    var me = YJ.state.profile;
    if (!list.length) {
      host.innerHTML = '<div class="msg system"><div class="bubble">交易群已创建，客服会尽快开始流程</div></div>';
      return;
    }
    host.innerHTML = list.map(function (m) { return bubble(m, me); }).join('');
    host.scrollTop = host.scrollHeight;
  }

  function appendMessage(m) {
    var host = YJ.$('#chat-body');
    if (!host) return;
    var nearBottom = host.scrollHeight - host.scrollTop - host.clientHeight < 160;
    host.insertAdjacentHTML('beforeend', bubble(m, YJ.state.profile));
    if (nearBottom) host.scrollTop = host.scrollHeight;
    if (m.type === 'credential_form') setTimeout(function () { paintMessagesFromCache(); }, 60);
  }

  function paintMessagesFromCache() { }

  /* ---------- 凭据编辑 ---------- */
  async function openCredentialEditor(isSupportEdit) {
    var c = chatCtx;
    if (!c) return;
    var cur = null;
    try { cur = await api.getCredential(c.conv.id); } catch (e) { }
    YJ.sheet({
      title: isSupportEdit ? '录入账号信息' : '填写账号信息',
      content:
        '<p class="tiny dim" style="margin-bottom:14px;line-height:1.6">提交后将发送到交易群，仅客服与买家可见，请确认无误。</p>' +
        '<div class="field"><label>登录账号<b>*</b></label><input class="input" id="ce-acc" value="' + esc(cur ? cur.account : '') + '" placeholder="手机号 / 邮箱 / 账号"></div>' +
        '<div class="field"><label>登录密码<b>*</b></label><input class="input" id="ce-pwd" value="' + esc(cur ? cur.password : '') + '" placeholder="密码"></div>' +
        '<div class="field"><label>补充说明</label><input class="input" id="ce-extra" value="' + esc(cur ? cur.extra : '') + '" placeholder="如：换绑需短信验证码"></div>' +
        '<div class="err" id="ce-err"></div>' +
        '<button class="btn block mt16" id="ce-ok">提交</button>',
      onMount: function (el) {
        el.querySelector('#ce-ok').onclick = async function () {
          var acc = el.querySelector('#ce-acc').value.trim();
          var pwd = el.querySelector('#ce-pwd').value.trim();
          var ex = el.querySelector('#ce-extra').value.trim();
          if (!acc || !pwd) { el.querySelector('#ce-err').textContent = '账号与密码不能为空'; return; }
          this.disabled = true; this.textContent = '提交中…';
          try {
            await api.submitCredential(c.conv.id, acc, pwd, ex);
            YJ.closeModal(); YJ.toast('已提交', 'ok');
            refreshChat();
          } catch (e) {
            el.querySelector('#ce-err').textContent = api.errMsg(e);
            this.disabled = false; this.textContent = '提交';
          }
        };
      }
    });
  }

  /* ---------- 成员 ---------- */
  function showMembers(members) {
    var order = { support: 0, assistant: 1, buyer: 2, seller: 3 };
    var list = members.slice().sort(function (a, b) {
      return (order[a.member_role] || 9) - (order[b.member_role] || 9);
    });
    var html = '<div class="list">' + list.map(function (m) {
      var pr = m.profile || {};
      return '<div class="card tight"><div class="row">' + ui.avatar(pr, 'sm') +
        '<div class="grow"><div class="small" style="font-weight:500">' + esc(pr.username || '游鉴用户') + '</div>' +
        '<div class="tiny dim">' + (pr.role === 'support' ? '平台官方客服' : '已加入交易群') + '</div></div>' +
        ui.roleTag(m.member_role) + '</div></div>';
    }).join('') +
      '<div class="card tight"><div class="row"><div class="ava sm" style="background:rgba(51,214,159,.16)">🎧</div>' +
      '<div class="grow"><div class="small" style="font-weight:500">游鉴小助理</div>' +
      '<div class="tiny dim">自动发送平台通知</div></div>' + ui.roleTag('assistant') + '</div></div></div>';
    YJ.sheet({ title: '群成员（' + (list.length + 1) + '）', content: html });
  }

})(window);
