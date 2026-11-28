/* ============================================================
   游鉴 · 数据访问层
   ============================================================ */
(function (w) {
  'use strict';
  var YJ = w.YJ;
  var sb = YJ.sb;
  var C = YJ.CFG;

  var ERR_MAP = {
    'Invalid login credentials': '邮箱或密码不正确',
    'Email not confirmed': '邮箱尚未验证，请先在邮箱中点击确认链接',
    'User already registered': '该邮箱已注册，请直接登录',
    'Password should be at least 6 characters': '密码至少需要 6 位',
    'Email rate limit exceeded': '发送过于频繁，请稍后再试',
    'Failed to fetch': '网络连接失败，请检查网络后重试'
  };

  function errMsg(e) {
    if (!e) return '操作失败，请稍后重试';
    var m = e.message || e.error_description || String(e);
    for (var k in ERR_MAP) { if (m.indexOf(k) >= 0) return ERR_MAP[k]; }
    if (m.indexOf('duplicate key') >= 0) return '数据重复，请更换后重试';
    if (m.indexOf('row-level security') >= 0) return '没有权限执行该操作';
    return m;
  }

  function normalizeCode(input) {
    var s = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return '';
    if (s.indexOf('YJ') !== 0) s = 'YJ' + s;
    return s;
  }

  var api = {};

  /* ---------------- 认证 ---------------- */
  api.signUp = function (email, password, username, avatar) {
    return sb.auth.signUp({
      email: email, password: password,
      options: { data: { username: username, avatar: avatar || '🦊' } }
    });
  };
  api.signIn = function (email, password) {
    return sb.auth.signInWithPassword({ email: email, password: password });
  };
  api.signOut = function () { return sb.auth.signOut(); };
  api.session = function () { return sb.auth.getSession(); };

  api.loadProfile = async function () {
    var uid = YJ.state.session && YJ.state.session.user && YJ.state.session.user.id;
    if (!uid) return null;
    var r = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (r.error) throw r.error;
    YJ.state.profile = r.data;
    return r.data;
  };

  api.updateProfile = async function (patch) {
    var uid = YJ.state.session.user.id;
    var r = await sb.from('profiles').update(patch).eq('id', uid).select().single();
    if (r.error) throw r.error;
    YJ.state.profile = r.data;
    return r.data;
  };

  api.isSupport = function () {
    return YJ.state.profile && YJ.state.profile.role === 'support';
  };
  api.isInternal = function () {
    return !!(YJ.state.profile && YJ.state.profile.is_internal);
  };

  /* ---------------- 商品 ---------------- */
  var PROD_SELECT = '*, seller:profiles!products_seller_id_fkey(username,avatar,is_internal)';

  api.listProducts = async function (opt) {
    opt = opt || {};
    var q = sb.from('products').select(PROD_SELECT).eq('status', 'approved');
    if (opt.game) q = q.eq('game_id', opt.game);
    if (opt.keyword) q = q.or('title.ilike.%' + opt.keyword + '%,game_name.ilike.%' + opt.keyword + '%,code.ilike.%' + opt.keyword + '%');
    if (opt.max) q = q.lte('price', opt.max);
    if (opt.min) q = q.gte('price', opt.min);
    q = q.order(opt.sort === 'price_asc' ? 'price' : opt.sort === 'price_desc' ? 'price' : 'created_at',
      { ascending: opt.sort === 'price_asc' });
    q = q.limit(opt.limit || 40);
    var r = await q;
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.getProductByCode = async function (code) {
    var c = normalizeCode(code);
    var r = await sb.from('products').select(PROD_SELECT).eq('code', c).maybeSingle();
    if (r.error) throw r.error;
    return r.data;
  };

  api.getProduct = async function (id) {
    var r = await sb.from('products').select(PROD_SELECT).eq('id', id).maybeSingle();
    if (r.error) throw r.error;
    return r.data;
  };

  api.getProductSecret = async function (id) {
    var r = await sb.from('product_secrets').select('*').eq('product_id', id).maybeSingle();
    if (r.error) return null;
    return r.data;
  };

  api.myProducts = async function () {
    var uid = YJ.state.session.user.id;
    var r = await sb.from('products').select(PROD_SELECT).eq('seller_id', uid).order('created_at', { ascending: false });
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.pendingProducts = async function (status) {
    var q = sb.from('products').select(PROD_SELECT).order('created_at', { ascending: false }).limit(60);
    if (status && status !== 'all') q = q.eq('status', status);
    var r = await q;
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.bumpView = function (id) {
    return sb.rpc('bump_view', { p_product_id: id }).then(function () { }, function () { });
  };

  api.uploadImages = async function (files, onProgress) {
    var uid = YJ.state.session.user.id;
    var urls = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (onProgress) onProgress(i + 1, files.length);
      var ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
      if (['jpg', 'jpeg', 'png', 'webp', 'gif'].indexOf(ext) < 0) ext = 'jpg';
      var path = uid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      var up = await sb.storage.from('product-images').upload(path, f, { cacheControl: '31536000', upsert: false });
      if (up.error) throw up.error;
      var pub = sb.storage.from('product-images').getPublicUrl(path);
      urls.push(pub.data.publicUrl);
    }
    return urls;
  };

  api.createProduct = async function (data) {
    var uid = YJ.state.session.user.id;
    var payload = {
      seller_id: uid,
      game_id: data.game_id,
      game_name: data.game_name,
      title: data.title,
      server: data.server || '',
      platform: data.platform || '安卓',
      level_info: data.level_info || '',
      price: data.price,
      original_price: data.original_price || null,
      description: data.description || '',
      cover: (data.images && data.images[0]) || '',
      images: data.images || [],
      status: 'pending'
    };
    var r = await sb.from('products').insert(payload).select().single();
    if (r.error) throw r.error;
    if (data.secret_account || data.secret_password) {
      await sb.from('product_secrets').insert({
        product_id: r.data.id,
        account: data.secret_account || '',
        password: data.secret_password || '',
        note: data.secret_note || ''
      });
    }
    return r.data;
  };

  api.updateProduct = async function (id, patch) {
    var r = await sb.from('products').update(patch).eq('id', id).select().single();
    if (r.error) throw r.error;
    return r.data;
  };

  api.deleteProduct = async function (id) {
    var r = await sb.from('products').delete().eq('id', id);
    if (r.error) throw r.error;
  };

  /* ---------------- 订单 ---------------- */
  api.createOrder = async function (productId) {
    var r = await sb.rpc('create_order', { p_product_id: productId });
    if (r.error) throw r.error;
    return r.data;
  };

  api.myOrders = async function () {
    var uid = YJ.state.session.user.id;
    var r = await sb.from('orders')
      .select('*, product:products!orders_product_id_fkey(code,title,game_name,cover), buyer:profiles!orders_buyer_id_fkey(username,avatar), seller:profiles!orders_seller_id_fkey(username,avatar)')
      .or('buyer_id.eq.' + uid + ',seller_id.eq.' + uid)
      .order('created_at', { ascending: false });
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.getOrderByConv = async function (convId) {
    var r = await sb.from('orders').select('*, product:products!orders_product_id_fkey(code,title,game_name,cover)')
      .eq('id', (await sb.from('conversations').select('order_id').eq('id', convId).single()).data.order_id)
      .maybeSingle();
    if (r.error) return null;
    return r.data;
  };

  /* ---------------- 会话 ---------------- */
  api.myConversations = async function () {
    var uid = YJ.state.session.user.id;
    var mm = await sb.from('conversation_members').select('conversation_id, member_role').eq('user_id', uid);
    if (mm.error) throw mm.error;
    var ids = (mm.data || []).map(function (x) { return x.conversation_id; });
    if (!ids.length) return [];
    var r = await sb.from('conversations')
      .select('*, order:orders!conversations_order_id_fkey(status, amount, is_free, order_no)')
      .in('id', ids).order('last_message_at', { ascending: false });
    if (r.error) throw r.error;
    var roles = {};
    (mm.data || []).forEach(function (x) { roles[x.conversation_id] = x.member_role; });
    return (r.data || []).map(function (c) { c.my_role = roles[c.id]; return c; });
  };

  api.myConversationsAll = async function () {
    if (YJ.state.profile && YJ.state.profile.role === 'support') {
      var r = await sb.from('conversations')
        .select('*, order:orders!conversations_order_id_fkey(status, amount, is_free, order_no)')
        .order('last_message_at', { ascending: false }).limit(60);
      if (r.error) throw r.error;
      return (r.data || []).map(function (c) { c.my_role = 'support'; return c; });
    }
    return api.myConversations();
  };

  api.getConversation = async function (id) {
    var r = await sb.from('conversations')
      .select('*, order:orders!conversations_order_id_fkey(*, product:products!orders_product_id_fkey(code,title,game_name,cover,price))')
      .eq('id', id).maybeSingle();
    if (r.error) throw r.error;
    return r.data;
  };

  api.getMembers = async function (convId) {
    var r = await sb.from('conversation_members')
      .select('*, profile:profiles!conversation_members_user_id_fkey(username,avatar,role)')
      .eq('conversation_id', convId);
    if (r.error) return [];
    return r.data || [];
  };

  api.getMessages = async function (convId, limit) {
    var r = await sb.from('messages').select('*')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: true })
      .limit(limit || 200);
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.sendMessage = async function (convId, content, type) {
    var uid = YJ.state.session.user.id;
    var r = await sb.from('messages').insert({
      conversation_id: convId, sender_id: uid, type: type || 'text', content: content
    }).select().single();
    if (r.error) throw r.error;
    return r.data;
  };

  api.assistantNotice = async function (convId, kind) {
    var r = await sb.rpc('assistant_notice', { p_conv: convId, p_kind: kind });
    if (r.error) throw r.error;
  };

  api.submitCredential = async function (convId, account, password, extra) {
    var r = await sb.rpc('submit_credential', {
      p_conv: convId, p_account: account, p_password: password, p_extra: extra || ''
    });
    if (r.error) throw r.error;
  };

  api.getCredential = async function (convId) {
    var r = await sb.from('credentials').select('*').eq('conversation_id', convId).maybeSingle();
    if (r.error) return null;
    return r.data;
  };

  api.releaseCredential = async function (convId) {
    var r = await sb.rpc('release_credential', { p_conv: convId });
    if (r.error) throw r.error;
  };

  api.confirmPayment = async function (orderId) {
    var r = await sb.rpc('confirm_payment', { p_order_id: orderId });
    if (r.error) throw r.error;
  };

  api.closeOrder = async function (orderId, status) {
    var r = await sb.rpc('close_order', { p_order_id: orderId, p_status: status });
    if (r.error) throw r.error;
  };

  api.auditProduct = async function (id, pass, note) {
    var r = await sb.rpc('audit_product', { p_product_id: id, p_pass: pass, p_note: note || '' });
    if (r.error) throw r.error;
  };

  api.grantInternal = async function (username, value) {
    var r = await sb.rpc('grant_internal', { p_username: username, p_value: value });
    if (r.error) throw r.error;
    return r.data;
  };

  api.searchUsers = async function (kw) {
    var r = await sb.from('profiles').select('id,username,avatar,role,is_internal,created_at')
      .ilike('username', '%' + kw + '%').limit(20);
    if (r.error) throw r.error;
    return r.data || [];
  };

  /* ---------------- 通知 ---------------- */
  api.notifications = async function () {
    var uid = YJ.state.session.user.id;
    var r = await sb.from('notifications').select('*').eq('user_id', uid)
      .order('created_at', { ascending: false }).limit(40);
    if (r.error) throw r.error;
    return r.data || [];
  };

  api.markAllRead = async function () {
    var uid = YJ.state.session.user.id;
    await sb.from('notifications').update({ read: true }).eq('user_id', uid).eq('read', false);
  };

  /* ---------------- 实时 ---------------- */
  api.subscribeProducts = function (cb) {
    var ch = sb.channel('yj-products-' + Math.random().toString(36).slice(2, 7))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, cb)
      .subscribe();
    return function () { try { sb.removeChannel(ch); } catch (e) { } };
  };

  api.subscribeMessages = function (convId, cb) {
    var ch = sb.channel('yj-msg-' + convId)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: 'conversation_id=eq.' + convId
      }, cb)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'messages',
        filter: 'conversation_id=eq.' + convId
      }, cb)
      .subscribe();
    return function () { try { sb.removeChannel(ch); } catch (e) { } };
  };

  api.subscribeConversations = function (cb) {
    var ch = sb.channel('yj-conv-' + Math.random().toString(36).slice(2, 7))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, cb)
      .subscribe();
    return function () { try { sb.removeChannel(ch); } catch (e) { } };
  };

  api.errMsg = errMsg;
  api.normalizeCode = normalizeCode;
  YJ.api = api;

})(window);
