/* ============================================================
   游鉴 · 启动引导
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ;

  async function boot() {
    var app = YJ.$('#app');

    // 未配置 Supabase 时给出清晰提示，但界面依旧可浏览
    if (!YJ.configured) {
      app.innerHTML = YJ.ui.topbar({ brand: true }) +
        '<div class="page pb">' +
        '<div class="card mt20" style="border-color:rgba(255,174,67,.3);background:rgba(255,174,67,.06)">' +
        '<div class="row" style="align-items:flex-start">' +
        '<span style="color:var(--warn)">' + YJ.icon('warn', 20) + '</span>' +
        '<div class="grow"><div style="font-weight:600;font-size:14px">尚未连接数据服务</div>' +
        '<div class="tiny muted mt8" style="line-height:1.75">请在 <b>js/config.js</b> 中填入 Supabase 的 Project URL 与 anon key，' +
        '然后在 Supabase SQL Editor 中执行 <b>supabase/schema.sql</b>。</div></div></div></div>' +
        '<div class="menu mt20">' +
        '<button class="menu-item" onclick="YJ.go(\'/setup\')"><span class="mi">' + YJ.icon('doc', 17) + '</span>' +
        '<span class="grow" style="font-size:14px">查看部署步骤</span><span class="arrow">›</span></button>' +
        '<button class="menu-item" onclick="YJ.go(\'/privacy\')"><span class="mi">' + YJ.icon('shield', 17) + '</span>' +
        '<span class="grow" style="font-size:14px">隐私政策</span><span class="arrow">›</span></button>' +
        '</div>' +
        '<p class="footer-note">配置完成后刷新本页即可</p></div>';
      return;
    }

    try {
      var s = await YJ.sb.auth.getSession();
      YJ.state.session = s.data.session || null;
      if (YJ.state.session) {
        await YJ.api.loadProfile().catch(function () { });
        if (YJ.state.profile) YJ.accounts.save(YJ.state.session, YJ.state.profile);
      }
    } catch (e) { }

    YJ.state.ready = true;

    YJ.sb.auth.onAuthStateChange(async function (evt, session) {
      YJ.state.session = session;
      if (session) {
        await YJ.api.loadProfile().catch(function () { });
        if (YJ.state.profile) YJ.accounts.save(session, YJ.state.profile);
      } else {
        YJ.state.profile = null;
      }
      YJ.state.ready = true;
      YJ.render();
    });

    w.addEventListener('hashchange', function () { YJ.render(); });

    if (!location.hash) location.hash = '/';
    YJ.render();
    YJ.refreshUnread();

    // 回到前台时刷新未读
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        YJ.refreshUnread();
        if (YJ.state.session) YJ.api.loadProfile().catch(function () { });
      }
    });

    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  }

  // 点击站内 data-go 链接
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]');
    if (a) { e.preventDefault(); YJ.go(a.dataset.go); }
  });

  boot();
})(window);
