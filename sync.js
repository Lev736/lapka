// Синхронизация прогресса через Firebase Realtime Database + замок для чужих.
// Локально всё лежит в localStorage; база — общая копия для всех её браузеров и телефонов.
// Ключ к записи в базе есть только в личной ссылке (#k=...) или получается из кодового слова.
// В коде ключа нет: правила базы пускают только к одной записи, и без ключа её не найти.
(function(){
  var DB = 'https://lapka-5c96b-default-rtdb.europe-west1.firebasedatabase.app';
  var KEY = 'lapka-v2', CKEY = 'lapka-coupons', UKEY = 'lapka-u', SKEY = 'lapka-key';
  var URL = null, remote = null, timer = null, busy = false, again = false;
  var root = document.documentElement;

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
  function mergeYearList(base, o, k){
    var ba = obj(base[k]), oa = obj(o[k]);
    if (!oa) return;
    if (!ba || num(oa.y) > num(ba.y)) base[k] = copy(oa);
    else if (ba.y === oa.y) ba.done = union(ba.done, oa.done);
  }

  // Слияние двух состояний: за основу берётся более свежее,
  // счётчики — по максимуму, списки (календарь, увиденные комплименты, планы) — объединяются.
  // Тьмоки считаются в рамках сезона: если сезоны разные, побеждает более новый сезон целиком.
  var SEASON_KEYS = ['season', 'total', 'returned', 'charge', 'pending', 'sbase', 'prev', 'seasonDay'];
  function mergeS(a, au, b, bu){
    a = obj(a); b = obj(b);
    if (!a) return b ? copy(b) : {};
    if (!b) return copy(a);
    var base = copy(bu > au ? b : a), o = bu > au ? a : b, t = today();

    if (num(o.season) > num(base.season)) SEASON_KEYS.forEach(function(k){ if (k in o) base[k] = copy(o[k]); else delete base[k]; });
    else if (num(o.season) === num(base.season)){
      base.total = Math.max(num(base.total), num(o.total));
      base.returned = Math.max(num(base.returned), num(o.returned));
    }
    ['hugs', 'mig'].forEach(function(k){ base[k] = Math.max(num(base[k]), num(o[k])); });
    ['hacker', 'wrSeen'].forEach(function(k){ if (o[k]) base[k] = true; });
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

    mergeYearList(base, o, 'adv');
    mergeYearList(base, o, 'hol');

    var bp = obj(base.plans), op = obj(o.plans);
    if (op){
      if (bp && bp.day === op.day) bp.done = union(bp.done, op.done);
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
  // Ответ 401/403 значит «такого ключа нет» — в отличие от проблем с сетью.
  function pull(ms){
    return timeout(fetch(URL, {cache: 'no-store'}), ms).then(function(r){
      if (r.status === 401 || r.status === 403){ var e = new Error('denied'); e.denied = true; throw e; }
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
    if (!URL) return;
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
    if (!URL) return;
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

  // ---------- запуск ----------
  // Страница стартует, когда готовы оба: данные (pulled) и app.js (appReady).
  var started = false, pulled = false, appReady = false;
  function start(){
    if (started || !pulled || !appReady) return;
    started = true;
    root.classList.remove('locked');
    window.lapkaApp();
  }
  window.lapkaSync = {push: schedule, ready: function(){ appReady = true; start(); }};

  function useKey(k){ URL = DB + '/s/' + k + '.json'; }
  function load(fromStorage){
    pull(3500).then(function(rem){
      var merged = mergeDoc(localDoc(), rem);
      writeLocal(merged);
      pulled = true; start();
      if (JSON.stringify(merged) !== JSON.stringify(rem)) flush();
    }).catch(function(e){
      if (e && e.denied){
        URL = null;
        try { localStorage.removeItem(SKEY); } catch(err) {}
        lock('Ссылка устарела. Введи кодовое слово');
        return;
      }
      // Нет сети: если ключ уже был проверен раньше — открываемся на локальных данных.
      if (fromStorage){ pulled = true; start(); }
      else lock('Котик не может достучаться до сервера. Проверь интернет и попробуй ещё раз');
    });
  }

  // ---------- замок ----------
  function sha(text){
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function(buf){
      return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ('0' + b.toString(16)).slice(-2); }).join('').slice(0, 32);
    });
  }
  // Регистр, ё/е, знаки препинания и лишние пробелы не важны: «Моя кошечка!» = «моя кошечка».
  function norm(w){ return w.toLowerCase().replace(/ё/g, 'е').replace(/[^0-9a-zа-я\s]/g, ' ').replace(/\s+/g, ' ').trim(); }

  var gateBound = false;
  function lock(msg){
    root.classList.add('locked');
    var box = document.getElementById('gate'), form = box, input = document.getElementById('gateWord');
    var say = document.getElementById('gateSay');
    if (!box) return;
    box.hidden = false;
    if (msg) say.textContent = msg;
    if (gateBound) return;
    gateBound = true;
    var trying = false;
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (trying) return;
      var w = norm(input.value);
      if (!w){ input.focus(); return; }
      if (!window.crypto || !crypto.subtle){ say.textContent = 'Этот браузер не умеет проверять слово. Открой личную ссылку от котика'; return; }
      trying = true;
      say.textContent = 'Котик проверяет…';
      sha('lapka|' + w).then(function(k){
        useKey(k);
        // Основное слово ведёт прямо к записи. Запасное — к указателю a/<ключ>, где лежит основной ключ.
        return pull(8000).then(function(rem){ return {k: k, rem: rem}; }, function(err){
          if (!err || !err.denied) throw err;
          return timeout(fetch(DB + '/a/' + k + '.json', {cache: 'no-store'}), 8000).then(function(r){
            if (r.status === 401 || r.status === 403) throw err;
            if (!r.ok) throw new Error('db ' + r.status);
            return r.json();
          }).then(function(main){
            if (typeof main !== 'string' || !/^[0-9a-f]{32}$/.test(main)) throw err;
            useKey(main);
            return pull(8000).then(function(rem){ return {k: main, rem: rem}; });
          });
        });
      }).then(function(res){
        put(SKEY, res.k);
        box.hidden = true;
        var merged = mergeDoc(localDoc(), res.rem);
        writeLocal(merged);
        pulled = true; start();
        if (JSON.stringify(merged) !== JSON.stringify(res.rem)) flush();
      }).catch(function(err){
        URL = null;
        trying = false;
        if (err && err.denied){
          say.textContent = 'Не то слово 🙈 Попробуй ещё';
          box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope');
          input.select();
        } else say.textContent = 'Не получилось достучаться до сервера. Проверь интернет и попробуй ещё раз';
      });
    });
    setTimeout(function(){ try { input.focus({preventScroll: true}); } catch(e) {} }, 300);
  }

  // На локальной копии (localhost) база и замок отключены, чтобы тесты не попадали в настоящий прогресс.
  // Включить можно, добавив ?sync к адресу.
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !/[?&]sync\b/.test(location.search);
  if (local || !window.fetch || !window.Promise){
    if (local) window.lapkaSync.push = function(){};
    pulled = true;
    return;
  }

  // Личная ссылка: .../lapka/#k=ключ. Ключ запоминается, а из адресной строки убирается.
  var m = /(?:^#|&)k=([0-9a-f]{32})\b/.exec(location.hash);
  if (m){
    put(SKEY, m[1]);
    try { history.replaceState(null, '', location.pathname + location.search); } catch(e) {}
  }
  var key = m ? m[1] : get(SKEY);
  if (typeof key === 'string' && /^[0-9a-f]{32}$/.test(key)){ useKey(key); load(!m); }
  else lock();
})();
