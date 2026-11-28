/* ============================================================
   游鉴 · 大厅 / 逛一逛 / 搜索
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, ui = YJ.ui, esc = YJ.esc, icon = YJ.icon;

  /* ---------- 全局搜索 ---------- */
  w.yjSearch = function (raw) {
    var code = api.normalizeCode(raw);
    if (!code || code === 'YJ') { YJ.toast('请输入商品编号', 'err'); return; }
    YJ.go('/p/' + code);
  };

  function searchBox() {
    return '<div class="searchbar">' + icon('search', 19) +
      '<input id="yj-search" placeholder="输入商品编号，如 YJ100231" inputmode="search" enterkeyhint="search">' +
      '<button class="go" id="yj-search-btn">搜编号</button></div>';
  }

  function bindSearch(root) {
    var i = root.querySelector('#yj-search');
    var b = root.querySelector('#yj-search-btn');
    if (!i) return;
    var fire = function () { w.yjSearch(i.value); };
    b.onclick = fire;
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fire(); } });
  }

  /* ---------- 大厅 ---------- */
  YJ.route('/', function () {
    var html =
      ui.topbar({ brand: true, right: '<button class="icon-btn" onclick="YJ.go(\'/notifications\')">' + icon('bell', 19) + '</button>' }) +
      '<div class="page">' +
      '<div class="mt8">' + searchBox() + '</div>' +
      '<div class="hero mt16">' +
      '<h2>官方担保交易<br>账号买卖更安心</h2>' +
      '<p>每一笔订单都会生成专属交易群，客服全程陪同换绑</p>' +
      '<div class="stats">' +
      '<div><b id="st-on">—</b><span>在售账号</span></div>' +
      '<div><b id="st-sold">—</b><span>累计成交</span></div>' +
      '<div><b>46</b><span>热门游戏</span></div>' +
      '</div><span class="badge">平台客服实时在线</span>' +
      '</div>' +
      '<div class="section-head"><h2>热门游戏</h2><a class="more" href="#/market">全部 46 款 ›</a></div>' +
      '<div id="home-games">' + ui.gameRail(null) + '</div>' +
      '<div class="section-head"><h2>最新上架 <span class="live"><i></i>实时</span></h2>' +
      '<a class="more" href="#/market">更多 ›</a></div>' +
      '<div id="home-list">' + ui.skeletonGrid(4) + '</div>' +
      '<p class="footer-note">' + esc(YJ.CFG.CONTACT) + '</p>' +
      '</div>';

    setTimeout(loadHome, 0);
    return html;
  });

  async function loadHome() {
    var root = YJ.$('#app');
    bindSearch(root);
    var rail = root.querySelector('#home-games');
    if (rail) rail.onclick = function (e) {
      var b = e.target.closest('[data-game]');
      if (b) YJ.go('/market?game=' + b.dataset.game);
    };
    if (!YJ.sb) { root.querySelector('#home-list').innerHTML = notReady(); return; }

    try {
      var stats = await Promise.all([
        YJ.sb.from('products').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
        YJ.sb.from('products').select('id', { count: 'exact', head: true }).eq('status', 'sold')
      ]);
      var a = root.querySelector('#st-on'), s = root.querySelector('#st-sold');
      if (a) a.textContent = (stats[0].count || 0);
      if (s) {
        var base = (YJ.CFG.STATS_BASE && YJ.CFG.STATS_BASE.sold) || 0;
        s.textContent = YJ.num((stats[1].count || 0) + base);
      }
    } catch (e) { }

    try {
      var list = await api.listProducts({ limit: 12 });
      var box = root.querySelector('#home-list');
      if (!box) return;
      box.innerHTML = list.length
        ? '<div class="goods-grid">' + list.map(ui.goodsCard).join('') + '</div>'
        : ui.empty('grid', '还没有在售的账号', '成为第一个上架的人吧',
          '<button class="btn mt16" onclick="YJ.go(\'/publish\')">去发布</button>');
    } catch (e) {
      var box2 = root.querySelector('#home-list');
      if (box2) box2.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e));
    }

    var off = api.subscribeProducts(function (payload) {
      if (!YJ.$('#home-list')) { off(); return; }
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE' || payload.eventType === 'DELETE') {
        debounceRefresh();
      }
    });
    var t = null;
    function debounceRefresh() {
      clearTimeout(t);
      t = setTimeout(async function () {
        if (!YJ.$('#home-list')) return;
        var list = await api.listProducts({ limit: 12 });
        var box = YJ.$('#home-list');
        if (box) box.innerHTML = '<div class="goods-grid">' + list.map(ui.goodsCard).join('') + '</div>';
      }, 700);
    }
    YJ.onRouteMount(function () { off(); clearTimeout(t); });
  }

  function notReady() {
    return ui.empty('gear', '尚未连接数据服务', '请先在 js/config.js 填入 Supabase 项目参数',
      '<a class="btn mt16" href="#/setup">查看部署说明</a>');
  }

  /* ---------- 逛一逛 ---------- */
  YJ.route('/market', function (r) {
    var game = (r.query && r.query.game) || '';
    var kw = (r.query && r.query.q) || '';
    var html =
      ui.topbar({ title: '逛一逛', sub: '全部游戏账号', right: '<button class="icon-btn" onclick="YJ.go(\'/publish\')">' + icon('plus', 19) + '</button>' }) +
      '<div class="page">' +
      '<div class="mt8">' + searchBox() + '</div>' +
      '<div class="rail mt16" id="sort-rail">' +
      '<button class="chip on" data-sort="new">最新上架</button>' +
      '<button class="chip" data-sort="price_asc">价格从低到高</button>' +
      '<button class="chip" data-sort="price_desc">价格从高到低</button>' +
      '</div>' +
      '<div class="mt16" id="mkt-games">' + ui.gameRail(game, null, 46) + '</div>' +
      '<div class="row mt20 between"><div class="small muted" id="mkt-count">正在加载…</div>' +
      '<button class="chip" id="mkt-filter">' + icon('gear', 13) + '筛选</button></div>' +
      '<div class="mt12" id="mkt-list">' + ui.skeletonGrid(4) + '</div>' +
      '</div>';
    setTimeout(function () { loadMarket(game, kw); }, 0);
    return html;
  });

  function loadMarket(game, kw) {
    var root = YJ.$('#app');
    bindSearch(root);
    var sort = 'new', maxPrice = null;
    var state = { game: game || '', kw: kw || '' };

    var railEl = root.querySelector('#mkt-games');
    railEl.onclick = function (e) {
      var b = e.target.closest('[data-game]'); if (!b) return;
      state.game = b.dataset.game === state.game ? '' : b.dataset.game;
      paintRail(); load();
    };
    function paintRail() {
      YJ.$$('[data-game]', railEl).forEach(function (el) {
        el.classList.toggle('on', el.dataset.game === state.game);
      });
    }
    paintRail();

    root.querySelector('#sort-rail').onclick = function (e) {
      var b = e.target.closest('[data-sort]'); if (!b) return;
      YJ.$$('[data-sort]', root).forEach(function (x) { x.classList.toggle('on', x === b); });
      sort = b.dataset.sort; load();
    };

    root.querySelector('#mkt-filter').onclick = function () {
      YJ.sheet({
        title: '筛选价格', content:
          '<div class="field"><label>最低价</label><input class="input" id="fp-min" inputmode="decimal" placeholder="不限"></div>' +
          '<div class="field"><label>最高价</label><input class="input" id="fp-max" inputmode="decimal" placeholder="不限" value="' + (maxPrice || '') + '"></div>' +
          '<button class="btn block mt16" id="fp-ok">应用筛选</button>',
        onMount: function (el) {
          el.querySelector('#fp-ok').onclick = function () {
            var v = parseFloat(el.querySelector('#fp-max').value);
            maxPrice = isNaN(v) ? null : v;
            YJ.closeModal(); load();
          };
        }
      });
    };

    async function load() {
      var box = YJ.$('#mkt-list');
      if (!box) return;
      box.innerHTML = ui.skeletonGrid(4);
      if (!YJ.sb) { box.innerHTML = notReady(); return; }
      try {
        var list = await api.listProducts({ game: state.game, keyword: state.kw, sort: sort, max: maxPrice, limit: 60 });
        var c = YJ.$('#mkt-count');
        if (c) c.textContent = '共 ' + list.length + ' 件在售';
        box.innerHTML = list.length
          ? '<div class="goods-grid">' + list.map(ui.goodsCard).join('') + '</div>'
          : ui.empty('search', '这里还没有账号', '换个游戏或筛选条件试试');
      } catch (e) {
        box.innerHTML = ui.empty('warn', '加载失败', api.errMsg(e));
      }
    }
    load();

    var off = api.subscribeProducts(function () {
      clearTimeout(off._t);
      off._t = setTimeout(function () { if (YJ.$('#mkt-list')) load(); }, 900);
    });
    YJ.onRouteMount(function () { off(); });
  }

  /* ---------- 404 / 设置说明 ---------- */
  YJ.route('/setup', function () {
    return ui.topbar({ title: '部署说明', back: true }) +
      '<div class="page pb"><div class="card mt16 doc">' +
      '<h3>1. 创建 Supabase 项目</h3>' +
      '<p>打开 supabase.com 新建项目，进入 SQL Editor，把 <b>supabase/schema.sql</b> 整段粘贴执行。</p>' +
      '<h3>2. 关闭邮箱验证</h3>' +
      '<p>Authentication → Providers → Email，关闭 “Confirm email”，这样注册后可直接登录。</p>' +
      '<h3>3. 填入参数</h3>' +
      '<p>Project Settings → API，复制 Project URL 与 anon public key，填入 <b>js/config.js</b>。</p>' +
      '<h3>4. 上传到 GitHub Pages</h3>' +
      '<p>把 www 目录里的全部文件推到仓库根目录，开启 Pages 即可。</p>' +
      '</div></div>';
  });

})(window);
