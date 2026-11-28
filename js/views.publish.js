/* ============================================================
   游鉴 · 发布商品 / 我的发布
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon;

  var draft = {
    images: [],        // {file, url}
    game: null,
    platform: '安卓'
  };

  YJ.route('/publish', function () {
    if (!YJ.state.session) { YJ.go('/login'); return '<div class="boot"><p class="boot-tip">前往登录…</p></div>'; }
    var html =
      ui.topbar({ title: '上架账号', sub: '提交后由客服审核，通过即上架',
        right: '<a class="chip" href="#/mygoods" style="height:32px">我的发布</a>' }) +
      '<div class="page pb">' +
      '<div class="card mt4" style="border-color:rgba(124,92,255,.3);background:rgba(124,92,255,.07)">' +
      '<div class="row" style="align-items:flex-start">' +
      '<span style="color:#B9A8FF">' + icon('shield', 18) + '</span>' +
      '<div class="tiny" style="line-height:1.7;color:#C9C3EE">客服会在 5–30 分钟内完成审核。资料越完整，成交越快；禁止上架来源不明的账号。</div>' +
      '</div></div>' +

      '<div class="section-head"><h2>基础信息</h2></div>' +
      '<div class="field"><label>游戏<b>*</b></label>' +
      '<button class="input" id="pk-game" style="display:flex;align-items:center;gap:10px;text-align:left">' +
      '<span id="pk-game-txt" class="dim">选择游戏</span><span class="grow"></span>' + icon('right', 16) + '</button></div>' +

      '<div class="field"><label>标题<b>*</b></label>' +
      '<input class="input" id="pk-title" maxlength="40" placeholder="例如：全英雄全皮肤 战力8w 可小刀"></div>' +

      '<div class="row" style="gap:12px">' +
      '<div class="field grow"><label>售价（元）<b>*</b></label>' +
      '<div class="input-group"><span class="pre">¥</span><input id="pk-price" inputmode="decimal" placeholder="0.00"></div></div>' +
      '<div class="field grow"><label>原价（选填）</label>' +
      '<div class="input-group"><span class="pre">¥</span><input id="pk-oprice" inputmode="decimal" placeholder="划线价"></div></div>' +
      '</div>' +

      '<div class="row" style="gap:12px">' +
      '<div class="field grow"><label>区服</label><input class="input" id="pk-server" placeholder="如 微信区 / 安卓QQ" maxlength="20"></div>' +
      '<div class="field grow"><label>等级 / 战力</label><input class="input" id="pk-level" placeholder="如 87级 / 12w战" maxlength="20"></div>' +
      '</div>' +

      '<div class="field"><label>登录平台</label><div class="rail" id="pk-platform">' +
      ['安卓', 'iOS', '双端', 'PC'].map(function (x) {
        return '<button class="chip' + (x === '安卓' ? ' on' : '') + '" data-p="' + x + '">' + x + '</button>';
      }).join('') + '</div></div>' +

      '<div class="field"><label>账号截图 / 展示图（最多 6 张）</label>' +
      '<div class="uploader" id="pk-uploader"></div>' +
      '<div class="hint">第一张作为封面。建议上传真实截图，避免使用广告图。</div></div>' +

      '<div class="section-head"><h2>详细描述</h2></div>' +
      '<div class="field"><textarea class="input" id="pk-desc" maxlength="1200" style="min-height:120px" ' +
      'placeholder="账号亮点、皮肤数量、绑定情况、是否可二次实名等，写清楚更容易成交"></textarea></div>' +

      '<div class="section-head"><h2>账号信息（仅客服与成交买家可见）</h2></div>' +
      '<div class="field"><label>登录账号</label><input class="input" id="pk-acc" placeholder="选填，交易时也可在群内提交"></div>' +
      '<div class="field"><label>登录密码</label><input class="input" id="pk-pwd" placeholder="选填"></div>' +
      '<div class="field"><label>补充备注</label><input class="input" id="pk-note" placeholder="如：实名已解除 / 需验证手机号"></div>' +

      '<div class="err" id="pk-err"></div>' +
      '<button class="btn block mt20" id="pk-submit" style="height:52px">提交审核</button>' +
      '<p class="footer-note">提交后可在「我的发布」查看审核进度</p>' +
      '</div>';

    setTimeout(bindPublish, 0);
    return html;
  });

  function bindPublish() {
    var app = YJ.$('#app');
    var el = function (id) { return app.querySelector('#' + id); };

    el('pk-game').onclick = function () {
      ui.gamesPicker(function (g) {
        draft.game = g;
        var t = el('pk-game-txt');
        t.className = '';
        t.innerHTML = '<img src="' + esc(g.icon) + '" style="width:26px;height:26px;border-radius:8px;vertical-align:-6px;margin-right:8px">' + esc(g.name);
      });
    };

    el('pk-platform').onclick = function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      draft.platform = b.dataset.p;
      YJ.$$('[data-p]', app).forEach(function (x) { x.classList.toggle('on', x === b); });
    };

    paintUploader();

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.multiple = true;
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
    fileInput.onchange = function () {
      var files = Array.prototype.slice.call(fileInput.files || []);
      files.slice(0, 6 - draft.images.length).forEach(function (f) {
        draft.images.push({ file: f, url: URL.createObjectURL(f) });
      });
      fileInput.value = '';
      paintUploader();
    };
    YJ.onRouteMount(function () { fileInput.remove(); });

    function paintUploader() {
      var box = el('pk-uploader');
      if (!box) return;
      box.innerHTML = draft.images.map(function (im, i) {
        return '<div class="up-cell"><img src="' + im.url + '"><button class="del" data-del="' + i + '">✕</button></div>';
      }).join('') + (draft.images.length < 6
        ? '<button class="up-cell" id="pk-add"><span class="add">' + icon('camera', 20) + '<span>添加图片</span></span></button>' : '');
      var add = box.querySelector('#pk-add');
      if (add) add.onclick = function () { fileInput.click(); };
      box.onclick = function (e) {
        var d = e.target.closest('[data-del]');
        if (d) { draft.images.splice(+d.dataset.del, 1); paintUploader(); }
      };
    }

    el('pk-submit').onclick = async function () {
      var btn = this;
      var errEl = el('pk-err');
      errEl.textContent = '';
      var title = el('pk-title').value.trim();
      var price = parseFloat(el('pk-price').value);
      var desc = el('pk-desc').value.trim();

      if (!draft.game) { errEl.textContent = '请选择游戏'; return; }
      if (title.length < 4) { errEl.textContent = '标题至少 4 个字'; return; }
      if (isNaN(price) || price <= 0) { errEl.textContent = '请填写正确的售价'; return; }
      if (desc.length < 10) { errEl.textContent = '描述至少 10 个字，方便买家了解账号'; return; }

      btn.disabled = true;
      var oldTxt = btn.textContent;
      try {
        var urls = [];
        if (draft.images.length) {
          btn.textContent = '上传图片 0/' + draft.images.length;
          urls = await api.uploadImages(draft.images.map(function (x) { return x.file; }), function (i, n) {
            btn.textContent = '上传图片 ' + i + '/' + n;
          });
        }
        btn.textContent = '提交中…';
        var p = await api.createProduct({
          game_id: draft.game.id, game_name: draft.game.name,
          title: title, price: price,
          original_price: parseFloat(el('pk-oprice').value) || null,
          server: el('pk-server').value.trim(),
          platform: draft.platform,
          level_info: el('pk-level').value.trim(),
          description: desc,
          images: urls,
          secret_account: el('pk-acc').value.trim(),
          secret_password: el('pk-pwd').value.trim(),
          secret_note: el('pk-note').value.trim()
        });
        draft = { images: [], game: null, platform: '安卓' };
        YJ.sheet({
          center: true, title: '提交成功',
          content: '<div style="text-align:center;margin-bottom:18px">' +
            '<div style="width:64px;height:64px;border-radius:22px;background:rgba(51,214,159,.13);display:grid;place-items:center;margin:0 auto 14px;color:var(--ok)">' + icon('check', 30) + '</div>' +
            '<p class="small muted" style="line-height:1.8">编号 <b style="color:var(--gold)">' + esc(p.code) + '</b> 已进入客服审核队列<br>通过后将自动上架，可在「我的发布」查看进度</p></div>' +
            '<button class="btn block" onclick="YJ.closeModal();YJ.go(\'/mygoods\')">查看我的发布</button>'
        });
      } catch (e) {
        errEl.textContent = api.errMsg(e);
        btn.disabled = false;
        btn.textContent = oldTxt;
      }
    };
  }

  /* ---------- 我的发布 ---------- */
  YJ.route('/mygoods', function () {
    if (!YJ.state.session) { YJ.go('/login'); return ''; }
    setTimeout(async function () {
      var box = YJ.$('#mg-list');
      if (!box) return;
      try {
        var list = await api.myProducts();
        box.innerHTML = list.length
          ? '<div class="list">' + list.map(function (p) {
            return '<div>' + ui.goodsRow(p) +
              (p.status === 'rejected' ? '<div class="tiny" style="color:var(--danger);padding:6px 4px 0">未通过原因：' + esc(p.audit_note || '资料不完整') + '</div>' : '') +
              (p.status === 'pending' ? '<div class="tiny dim" style="padding:6px 4px 0">正在排队等待客服审核</div>' : '') +
              '</div>';
          }).join('') + '</div>'
          : ui.empty('grid', '还没有发布过账号', '上架一个账号，开始你的第一笔交易',
            '<button class="btn mt16" onclick="YJ.go(\'/publish\')">去发布</button>');
      } catch (e) { box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e)); }
    }, 0);
    return ui.topbar({ title: '我的发布', back: true }) +
      '<div class="page pb"><div id="mg-list" class="mt12">' + ui.skeletonGrid(2) + '</div></div>';
  });
})(window);
