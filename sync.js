// Синхронизация прогресса через Firebase Realtime Database.
// Локально всё по-прежнему лежит в localStorage; база — общая копия для всех браузеров и телефонов.
(function(){
  var DB = 'https://lapka-5c96b-default-rtdb.europe-west1.firebasedatabase.app';
  var URL = DB + '/s/3rjp60oedizn9usc7wvtgmbh.json';
  var KEY = 'lapka-v2', CKEY = 'lapka-coupons', UKEY = 'lapka-u';
  var remote = null, timer = null, busy = false, again = false;

  function get(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e) { return null; } }
  function put(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }
  function obj(v){ return v && typeof v === 'object' && !Array.isArray(v) ? v : null; }
  function num(v){ return typeof v === 'number' && isFinite(v) ? v : 0; }
  function today(){ var d = new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); }
  function copy(v){ return JSON.parse(JSON.stringify(v)); }
  function union(a, b){
    var out = Array.isArray(a) ? a.slice() : [];
    (Array.isArray(b) ? b : []).forEach(function(x){ if (out.indexOf(x) < 0) out.push(x); });
    return out;
  }

  // Слияние двух состояний: за основу берётся более свежее,
  // счётчики — по максимуму, списки (календарь, увиденные комплименты, планы) — объединяются.
  function mergeS(a, au, b, bu){
    a = obj(a); b = obj(b);
    if (!a) return b ? copy(b) : {};
    if (!b) return copy(a);
    var base = copy(bu > au ? b : a), o = bu > au ? a : b, t = today();

    ['total', 'returned', 'hugs', 'mig'].forEach(function(k){ base[k] = Math.max(num(base[k]), num(o[k])); });
    if (o.hacker) base.hacker = true;
    if (o.wrSeen) base.wrSeen = true;
    if (!base.patch && o.patch) base.patch = o.patch;

    if (base.day === o.day) base.today = Math.max(num(base.today), num(o.today));
    else if (o.day === t){ base.day = o.day; base.today = num(o.today); }

    var seen = obj(base.seen) || {}, os = obj(o.seen) || {};
    Object.keys(os).forEach(function(r){ seen[r] = union(seen[r], os[r]); });
    base.seen = seen;

    if (o.chestDay === t && base.chestDay !== t){
      base.chestDay = o.chestDay; base.chestR = o.chestR; base.chestIdx = o.chestIdx; base.sinceLeg = o.sinceLeg;
    }

    var bs = obj(base.st), ost = obj(o.st);
    if (ost && (!bs || num(ost.n) > num(bs.n) || (num(ost.n) === num(bs.n) && num(ost.last) > num(bs.last)))){
      var nm = bs && bs.name; bs = copy(ost); if (!bs.name && nm) bs.name = nm;
    } else if (bs && ost && !bs.name && ost.name) bs.name = ost.name;
    if (bs) base.st = bs;

    var ba = obj(base.adv), oa = obj(o.adv);
    if (oa && Array.isArray(oa.done)){
      if (!ba || !Array.isArray(ba.done) || num(oa.y) > num(ba.y)) base.adv = copy(oa);
      else if (ba.y === oa.y) ba.done = union(ba.done, oa.done);
    }

    var bp = obj(base.plans), op = obj(o.plans);
    if (op && Array.isArray(op.done)){
      if (bp && bp.day === op.day && Array.isArray(bp.done)) bp.done = union(bp.done, op.done);
      else if (op.day === t) base.plans = copy(op);
    }
    return base;
  }

  function mergeDoc(loc, rem){
    var lu = num(loc.u), ru = num(rem && rem.u);
    return {
      s: mergeS(loc.s, lu, rem && rem.s, ru),
      c: (ru > lu ? obj(rem.c) : obj(loc.c)) || obj(loc.c) || obj(rem && rem.c) || {},
      u: Math.max(lu, ru)
    };
  }
  function localDoc(){ return {s: obj(get(KEY)) || {}, c: obj(get(CKEY)) || {}, u: num(get(UKEY))}; }
  function writeLocal(d){ put(KEY, d.s); put(CKEY, d.c); put(UKEY, d.u); }

  function timeout(p, ms){
    return new Promise(function(res, rej){
      var t = setTimeout(function(){ rej(new Error('timeout')); }, ms);
      p.then(function(v){ clearTimeout(t); res(v); }, function(e){ clearTimeout(t); rej(e); });
    });
  }
  function pull(ms){
    return timeout(fetch(URL, {cache: 'no-store'}), ms).then(function(r){
      if (!r.ok) throw new Error('db ' + r.status);
      return r.json();
    }).then(function(d){ remote = obj(d); return remote; });
  }
  function send(doc, keep){
    return fetch(URL, {method: 'PUT', body: JSON.stringify(doc), keepalive: !!keep, headers: {'Content-Type': 'application/json'}})
      .then(function(r){ if (!r.ok) throw new Error('db ' + r.status); remote = doc; });
  }

  // Отправка: свежая копия из базы + локальное состояние → слияние → запись обратно.
  function flush(){
    timer = null;
    if (busy){ again = true; return; }
    busy = true;
    pull(8000).catch(function(){ return remote; }).then(function(rem){
      return send(mergeDoc(localDoc(), rem));
    }).catch(function(){}).then(function(){
      busy = false;
      if (again){ again = false; schedule(); }
    });
  }
  function schedule(){
    put(UKEY, Date.now());
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 1200);
  }

  // При сворачивании или закрытии вкладки — отправить сразу, без ожидания.
  function flushNow(){
    if (!timer) return;
    clearTimeout(timer); timer = null;
    try { send(mergeDoc(localDoc(), remote), true).catch(function(){}); } catch(e) {}
  }
  document.addEventListener('visibilitychange', function(){ if (document.hidden) flushNow(); });
  window.addEventListener('pagehide', flushNow);

  // Старт: подтянуть данные из базы (не дольше 3,5 с), слить с локальными и запустить страницу.
  // Страница стартует, когда готовы оба: данные (pulled) и app.js (appReady).
  var started = false, pulled = false, appReady = false;
  function start(){
    if (started || !pulled || !appReady) return;
    started = true;
    window.lapkaApp();
  }
  window.lapkaSync = {push: schedule, ready: function(){ appReady = true; start(); }};
  if (!window.fetch || !window.Promise){ pulled = true; return; }
  pull(3500).then(function(rem){
    var merged = mergeDoc(localDoc(), rem);
    writeLocal(merged);
    pulled = true; start();
    if (JSON.stringify(merged) !== JSON.stringify(rem)) flush();
  }).catch(function(){ pulled = true; start(); });
})();
