/* ============================================================
   游鉴 · 登录 / 注册
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ, api = YJ.api, esc = YJ.esc, icon = YJ.icon;

  var AVATARS = ['🦊', '🐯', '🐼', '🦉', '🐺', '🐲', '🦅', '🐳', '🦁', '🐨', '🦄', '🐧'];

  function authShell(inner) {
    return '<div class="auth-wrap">' +
      '<div class="auth-logo">' +
      '<div class="mark">' + icon('shield', 38) + '</div>' +
      '<h2>游鉴</h2><p>' + esc(YJ.CFG.SLOGAN) + '</p>' +
      '</div>' + inner +
      '<p class="footer-note" style="padding-top:22px">' +
      '注册即表示同意 <a href="#/terms" style="color:#9C8CFF">《用户协议》</a> 与 ' +
      '<a href="#/privacy" style="color:#9C8CFF">《隐私政策》</a>' +
      '</p></div>';
  }

  YJ.route('/login', function (r, ctx) { return YJ.fn && YJ.fn.auth ? YJ.fn.auth('login') : authView('login'); });
  YJ.route('/register', function () { return authView('register'); });

  function authView(mode) {
    var isLogin = mode === 'login';
    var html = authShell(
      (isLogin ? '<div id="auth-quick"></div>' : '') +
      '<div class="seg" style="margin-top:' + (isLogin ? '16px' : '0') + '"><button data-tab="login" class="' + (isLogin ? 'on' : '') + '">登录</button>' +
      '<button data-tab="register" class="' + (!isLogin ? 'on' : '') + '">创建账号</button></div>' +
      '<div id="auth-form"></div>'
    );
    setTimeout(function () {
      paintForm(mode);
      if (isLogin) {
        var q = YJ.$('#auth-quick');
        if (q) {
          q.innerHTML = YJ.accounts.quickBar();
          YJ.accounts.bindQuick(q);
        }
      }
    }, 0);
    return html;
  }

  function paintForm(mode) {
    var host = YJ.$('#auth-form');
    if (!host) return;
    var isLogin = mode === 'login';
    host.innerHTML =
      (isLogin ? '' :
        '<div class="field"><label>昵称<b>*</b></label><input class="input" id="f-name" maxlength="14" placeholder="给自己取个名字，2-14 个字"></div>' +
        '<div class="field"><label>头像</label><div class="rail" id="f-ava">' +
        AVATARS.map(function (a, i) {
          return '<button data-ava="' + a + '" style="width:42px;height:42px;border-radius:13px;font-size:21px;flex:0 0 auto;' +
            'border:1px solid ' + (i === 0 ? 'rgba(124,92,255,.75)' : 'var(--line)') + ';background:var(--surface)" class="' + (i === 0 ? 'on' : '') + '">' + a + '</button>';
        }).join('') + '</div></div>') +
      '<div class="field"><label>邮箱<b>*</b></label><input class="input" id="f-email" type="email" inputmode="email" placeholder="用于登录和找回密码"></div>' +
      '<div class="field"><label>密码<b>*</b></label><input class="input" id="f-pass" type="password" placeholder="至少 6 位"></div>' +
      (isLogin ? '' : '<div class="field"><label>确认密码<b>*</b></label><input class="input" id="f-pass2" type="password" placeholder="再输入一次"></div>') +
      '<div class="err" id="f-err"></div>' +
      '<button class="btn block mt16" id="f-submit">' + (isLogin ? '登录' : '创建账号') + '</button>' +
      '<div style="text-align:center;margin-top:16px" class="small muted">' +
      (isLogin ? '还没有账号？<a href="#/register" style="color:#9C8CFF">立即注册</a>'
        : '已有账号？<a href="#/login" style="color:#9C8CFF">直接登录</a>') + '</div>';

    var chosen = '🦊';
    var ava = host.querySelector('#f-ava');
    if (ava) ava.onclick = function (e) {
      var b = e.target.closest('[data-ava]'); if (!b) return;
      chosen = b.dataset.ava;
      YJ.$$('[data-ava]', ava).forEach(function (x) { x.style.borderColor = 'var(--line)'; });
      b.style.borderColor = 'rgba(124,92,255,.75)';
    };

    YJ.$$('.seg button').forEach(function (b) {
      b.onclick = function () {
        var t = b.dataset.tab;
        YJ.$$('.seg button').forEach(function (x) { x.classList.toggle('on', x === b); });
        paintForm(t);
      };
    });

    host.querySelector('#f-submit').onclick = async function () {
      var email = (host.querySelector('#f-email').value || '').trim();
      var pass = host.querySelector('#f-pass').value || '';
      var errEl = host.querySelector('#f-err');
      errEl.textContent = '';
      if (!email || email.indexOf('@') < 0) { errEl.textContent = '请输入正确的邮箱地址'; return; }
      if (pass.length < 6) { errEl.textContent = '密码至少 6 位'; return; }
      var btn = this;
      btn.disabled = true; btn.textContent = '请稍候…';
      try {
        if (isLogin) {
          var res = await api.signIn(email, pass);
          if (res.error) throw res.error;
          YJ.go('/', true);
        } else {
          var name = (host.querySelector('#f-name').value || '').trim();
          if (name.length < 2) throw new Error('昵称至少 2 个字');
          var p2 = host.querySelector('#f-pass2').value || '';
          if (p2 !== pass) throw new Error('两次输入的密码不一致');
          var up = await api.signUp(email, pass, name, chosen);
          if (up.error) throw up.error;
          if (!up.data.session) {
            YJ.closeModal();
            YJ.sheet({
              center: true, title: '账号已创建',
              content: '<p class="small muted" style="line-height:1.8;margin-bottom:18px">我们已向 <b style="color:#fff">' + esc(email) +
                '</b> 发送了一封确认邮件，点击邮件中的链接即可激活账号。</p>' +
                '<button class="btn block" onclick="YJ.closeModal();YJ.go(\'/login\',true)">去登录</button>'
            });
            return;
          }
          YJ.go('/', true);
        }
      } catch (e) {
        errEl.textContent = api.errMsg(e);
        btn.disabled = false;
        btn.textContent = isLogin ? '登录' : '创建账号';
      }
    };
  }

  YJ.authView = authView;

  YJ.route('/logout', async function () {
    await api.signOut();
    YJ.state.profile = null;
    YJ.state.session = null;
    YJ.go('/', true);
    return '<div class="boot"><p class="boot-tip">正在退出…</p></div>';
  });
})(window);
