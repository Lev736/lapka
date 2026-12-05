(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layer = document.getElementById('fx');

  // ---------- storage ----------
  var KEY = 'lapka-v2';
  var S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e) { S = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) {} }
  function num(v){ return typeof v === 'number' && isFinite(v) ? v : 0; }
  function todayKey(){
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate();
  }
  S.total = num(S.total); S.today = num(S.today); S.charge = num(S.charge);
  S.returned = num(S.returned); S.hugs = num(S.hugs);
  S.seen = S.seen && typeof S.seen === 'object' ? S.seen : {};
  function rollDay(){
    var k = todayKey();
    if (S.day !== k){ S.day = k; S.today = 0; save(); }
  }
  rollDay();

  function plural(n, f){
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return f[2];
    if (b === 1) return f[0];
    if (b > 1 && b < 5) return f[1];
    return f[2];
  }
  function slot(){
    var h = new Date().getHours();
    if (h >= 21 || h < 4) return 'night';
    if (h < 12) return 'morning';
    if (h < 18) return 'day';
    return 'evening';
  }
  function isNight(){ return slot() === 'night'; }
  function isWinter(){
    var n = new Date(), m = n.getMonth();
    return m === 11 || (m === 0 && n.getDate() <= 14);
  }
  function dayNum(){
    var d = new Date();
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  }
  function mix(arr){
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random()*(i+1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---------- particles ----------
  function centerOf(el){
    var r = el.getBoundingClientRect();
    return [r.left + r.width/2, r.top + r.height/2];
  }
  function burst(el, chars, n, cls, dir){
    if (reduce) return;
    var c = centerOf(el);
    for (var i = 0; i < n; i++){
      var s = document.createElement('span');
      s.className = 'p' + (cls ? ' ' + cls : '');
      s.textContent = chars[i % chars.length];
      s.style.left = c[0] + 'px';
      s.style.top = c[1] + 'px';
      var spread = cls && cls.indexOf('big') > -1 ? 190 : 130;
      var up = -(130 + Math.random()*170);
      var dy = dir === 'down' ? -up : (dir === 'both' ? (i % 2 ? -up : up) : up);
      s.style.setProperty('--dx', ((Math.random()*2-1)*spread).toFixed(0) + 'px');
      s.style.setProperty('--dy', dy.toFixed(0) + 'px');
      s.style.setProperty('--r', ((Math.random()*2-1)*45).toFixed(0) + 'deg');
      s.style.animationDelay = (i*28) + 'ms';
      s.addEventListener('animationend', function(){ this.remove(); });
      layer.appendChild(s);
    }
  }

  // ---------- зима: снег + патчноут ----------
  if (isWinter() && !reduce){
    var snowBox = document.getElementById('snow');
    for (var si = 0; si < 22; si++){
      var f = document.createElement('i');
      if (si % 5 === 0){
        f.className = 'g';
        f.textContent = '\u2744\uFE0E';
        f.style.fontSize = (11 + Math.random()*7).toFixed(0) + 'px';
      } else {
        var sz = (3 + Math.random()*4).toFixed(1) + 'px';
        f.style.width = sz; f.style.height = sz;
      }
      f.style.left = (Math.random()*100).toFixed(1) + '%';
      f.style.setProperty('--sx', ((Math.random()*2-1)*40).toFixed(0) + 'px');
      var dur = 9 + Math.random()*9;
      f.style.animationDuration = dur.toFixed(1) + 's';
      f.style.animationDelay = (-Math.random()*dur).toFixed(1) + 's';
      snowBox.appendChild(f);
    }
  }

  var PATCH = 'winter-1';
  var patchSec = document.getElementById('patchSec');
  var patchBox = document.getElementById('patch');
  var patchClose = document.getElementById('patchClose');
  var patchOpen = document.getElementById('patchOpen');
  if (isWinter()){
    patchSec.hidden = false;
    var patchSeen = S.patch === PATCH;
    patchBox.hidden = patchSeen;
    patchOpen.hidden = !patchSeen;
    patchClose.addEventListener('click', function(){
      S.patch = PATCH; save();
      patchBox.hidden = true; patchOpen.hidden = false;
    });
    patchOpen.addEventListener('click', function(){
      patchBox.hidden = false; patchOpen.hidden = true;
    });
  }

  // ---------- портрет ----------
  var ptSvg = document.getElementById('ptSvg');
  var ptCanvas = document.getElementById('ptCanvas');
  var ptEmpty = document.getElementById('ptEmpty');
  var ptFace = document.getElementById('ptFace');
  var ptSay = document.getElementById('ptSay');
  var ptNote = document.getElementById('ptNote');
  var ptGo = document.getElementById('ptGo');
  var ptPaths = Array.prototype.slice.call(ptSvg.querySelectorAll('path'));
  var PT_STEPS = [
    {s:1, say:'Капюшон. Пушистый, как в жизни'},
    {s:2, say:'Рожок. Самая важная деталь'},
    {s:3, say:'Глазки у динозаврика. Это легко'},
    {s:4, say:'Теперь ты. Аккуратно…'},
    {s:5, say:'Зубки, чтобы никто не обижал'},
    {s:6, say:'Шарф до носа. Котик одобряет'},
    {s:7, say:'Твои глаза. Сейчас…', stare:true},
    {s:8, say:'Цвет глаз. Подбирал дольше всего', stare:true},
    {s:9, say:'Второй глаз…', stare:true},
    {s:10, say:'Ресницы. Нечестно красивые', stare:true},
    {s:11, say:'Брови'},
    {s:12, say:'Румянец. Наверное, ты сейчас покраснела по-настоящему'}
  ];
  var PT_STARE = [
    'Ой. Засмотрелся',
    'Засмотрелся. Опять',
    'Так, соберись, котик…',
    'Невозможно рисовать, когда на тебя так смотрят',
    'Такие глаза с первого раза не нарисовать',
    'Котик забыл, что рисует. Но помнит, на кого смотрит',
    'Карандаш упал. Котик даже не заметил',
    'Ещё секундочку посмотрю и продолжу'
  ];
  var ptRun = 0;
  function ptSet(face, text){ ptFace.textContent = face; ptSay.textContent = text; }
  function ptReset(){
    ptSvg.classList.remove('painted');
    ptCanvas.classList.remove('done');
    ptPaths.forEach(function(p){
      p.classList.remove('on');
      p.classList.remove('lit');
      if (p.classList.contains('ns')) return;
      var L = 0;
      try { L = p.getTotalLength(); } catch(e) {}
      p.style.transition = 'none';
      p.style.strokeDasharray = L ? L + ' ' + L : 'none';
      p.style.strokeDashoffset = L ? String(L) : '0';
    });
  }
  function ptDraw(s){
    ptPaths.forEach(function(p){
      if (p.getAttribute('data-s') !== String(s)) return;
      if (p.classList.contains('ns')){ p.classList.add('lit'); return; }
      p.classList.add('on');
      void p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset .8s ease, fill-opacity .9s ease';
      p.style.strokeDashoffset = '0';
    });
  }
  function ptShowAll(){
    ptPaths.forEach(function(p){
      p.style.transition = 'none';
      p.style.strokeDasharray = 'none';
      p.style.strokeDashoffset = '0';
      if (p.classList.contains('ns')) p.classList.add('lit'); else p.classList.add('on');
    });
  }
  function ptFinish(n, fresh){
    ptSvg.classList.add('painted');
    ptCanvas.classList.add('done');
    ptEmpty.hidden = true;
    ptSet('😻', fresh
      ? 'Готово! С ' + (n + 1) + '-й попытки: котик всё время засматривался на твои глаза'
      : 'Портрет лапки. Котик засматривался на твои глаза ' + n + ' ' + plural(n, ['раз','раза','раз']));
    ptNote.hidden = false;
    ptGo.disabled = false;
    ptGo.textContent = 'Посмотреть, как котик рисует';
    if (fresh){
      S.pt = n; save();
      burst(ptCanvas, ['❤️','✨','😻'], 22, 'big');
    }
  }
  function ptQueue(list, run){
    var i = 0;
    (function next(){
      if (run !== ptRun || i >= list.length) return;
      var d = list[i++]() || 0;
      setTimeout(next, d);
    })();
  }
  function ptStart(){
    ptRun++;
    var run = ptRun, stares = 0, phrases = mix(PT_STARE), acts = [];
    ptReset();
    ptGo.disabled = true;
    ptEmpty.hidden = true;
    ptNote.hidden = true;
    acts.push(function(){ ptSet('✏️', 'Котик берёт карандаш…'); return 1000; });
    PT_STEPS.forEach(function(step){
      if (step.stare){
        var times = Math.random() < 0.45 ? 2 : 1;
        for (var k = 0; k < times; k++){
          acts.push(function(){ ptSet('😻', '👀 …'); return 900; });
          acts.push(function(){ stares++; ptSet('😻', phrases[(stares - 1) % phrases.length]); return 1600; });
        }
      }
      acts.push(function(){ ptSet('✏️', step.say); ptDraw(step.s); return 1200; });
    });
    acts.push(function(){ ptSet('🎨', 'Раскрашиваю…'); ptSvg.classList.add('painted'); return 1400; });
    acts.push(function(){ ptFinish(stares, true); return 0; });
    ptQueue(acts, run);
  }
  if (typeof S.pt === 'number'){ ptShowAll(); ptFinish(S.pt, false); }
  ptGo.addEventListener('click', function(){
    if (reduce){ ptShowAll(); ptFinish(6, true); return; }
    ptStart();
  });

  // ---------- daily chest ----------
  var POOL = {
    common: [
      'Ты очень красивая. Просто напоминаю',
      'У тебя самая очаровательная улыбка',
      'Ты умница. Да, сегодня тоже',
      'С тобой спокойно и хорошо',
      'Ты милая. Это не обсуждается',
      'Котик гордится тобой',
      'Ты добрая, и это видно',
      'Твой смех — лучший звук за день',
      'Ты очаровашка, как всегда',
      'Ты справишься со всем сегодня. Котик в тебя верит',
      'Ты лапка. Это не лечится, и не надо',
      'Котик залипает на тебя даже через переписку'
    ],
    rare: [
      'Ты такая красивая, что котик забывает, что хотел написать',
      'Ты самая лучшая всегда, а не только в какие-то моменты',
      'Твоя улыбка заряжает котика на весь день',
      'Ты тёплая. Даже через экран греешь',
      'Ты умничка. И котик всё ещё ждёт кусочек той пиццы',
      'Ты делаешь мой день лучше просто тем, что ты есть',
      'Ты умеешь поддержать так, как никто',
      'Ты очень живая и настоящая. Котик это обожает',
      'Тебе можно довериться целиком. Для котика это самое важное',
      'Ты очаровашнее. Котик проверял, и не раз'
    ],
    epic: [
      'Ты самая красивая девушка, которую котик видел. Без преувеличений',
      'С тобой даже обычный день ощущается особенным',
      'Котик бы сейчас тебя заобнимал. Прямо сейчас. Сильно',
      'Когда ты смеёшься, котик улыбается как дурак',
      'Ты не просто милая, ты невероятная',
      'Котику с тобой повезло. Очень',
      'С тобой котику спокойно. Это редкость, и это ты',
      'Ты красивая прямо сейчас. Вот такая, без всяких «если бы»'
    ],
    leg: [
      'Ты лучшая девушка на свете. Это официально',
      'Ты моя богиня',
      'Ты самое ценное, что у меня есть',
      'Если бы можно было выбрать заново, котик выбрал бы тебя. Снова и снова',
      'Котик любит тебя в любой день. И в хороший, и в тот, когда всё бесит',
      'Самая лучшая кошкожена на свете. Котик проверял',
      'Ты как-то написала: «С тобой у меня всегда всё хорошо». У котика с тобой точно так же',
      'Думала, котик когда-нибудь перестанет тебя тьмокать? Не дождёшься',
      'Котик ещё не дожил до будущего, но уже его планирует. С тобой, конечно',
      'Котик выбирает тебя. Каждый день, а не по привычке'
    ]
  };
  var RNAME = {common:'Обычный', rare:'Редкий', epic:'Эпический', leg:'Легендарный'};
  var PITY = 7;
  var chest = document.getElementById('chest');
  var chestHint = document.getElementById('chestHint');
  var chestPity = document.getElementById('chestPity');
  var badge = document.getElementById('badge');
  var prize = document.getElementById('prize');
  var prizeRarity = document.getElementById('prizeRarity');
  var prizeText = document.getElementById('prizeText');
  var chestIsOpen = false;

  if (S.mig !== 3){
    var REPL = {rare:[1,4], epic:[2], leg:[4]};
    Object.keys(REPL).forEach(function(rk){
      if (S.seen[rk]) S.seen[rk] = S.seen[rk].filter(function(i){ return REPL[rk].indexOf(i) < 0; });
    });
    S.mig = 3; save();
  }
  S.sinceLeg = num(S.sinceLeg);

  function rollRarity(){
    if (S.sinceLeg >= PITY - 1) return 'leg';
    var x = Math.random();
    if (x < 0.12) return 'leg';
    if (x < 0.28) return 'epic';
    if (x < 0.58) return 'rare';
    return 'common';
  }
  function pickFrom(r){
    var list = POOL[r];
    var seen = S.seen[r] || [];
    var free = [];
    for (var i = 0; i < list.length; i++) if (seen.indexOf(i) < 0) free.push(i);
    if (!free.length){ seen = []; for (var j = 0; j < list.length; j++) free.push(j); }
    var idx = free[Math.floor(Math.random()*free.length)];
    seen.push(idx);
    S.seen[r] = seen;
    return idx;
  }
  function showPrize(r, idx){
    var list = POOL[r] || POOL.common;
    prize.dataset.r = POOL[r] ? r : 'common';
    prizeRarity.textContent = RNAME[r] || RNAME.common;
    prizeText.textContent = list[idx] || list[0];
    prize.hidden = false;
  }
  function renderPity(){
    var left = PITY - S.sinceLeg;
    chestPity.textContent = left <= 1
      ? 'Следующий сундук точно легендарный'
      : 'Гарантированная лега через ' + left + ' ' + plural(left, ['сундук','сундука','сундуков']);
  }
  function openedHint(){
    chestHint.textContent = isNight() ? 'Следующий откроется, пока ты спишь' : 'Следующий сундук откроется завтра';
  }
  function chestOpened(){
    chestIsOpen = true;
    chest.classList.remove('wiggle');
    chest.classList.add('open');
    chest.setAttribute('aria-label', 'Сундук на сегодня открыт');
    openedHint();
    renderPity();
  }

  var HACK = {
    1: 'Закрыто до завтра 🔒',
    3: 'Перезагрузка тоже не поможет. Котик проверял 😏',
    5: 'Попытка взлома замечена 👀',
    7: 'Котик одобряет. Но всё равно не открывает',
    10: 'Ладно, держи значок. Сундук всё равно закрыт 😌'
  };
  var HACK_MORE = ['Взломщица на месте 🕵️‍♀️', 'Сундук держится. Котик тоже', 'Завтра, лапка. Завтра'];
  function hackTap(){
    if (S.hackDay !== todayKey()){ S.hackDay = todayKey(); S.hackN = 0; }
    S.hackN = num(S.hackN) + 1;
    var n = S.hackN;
    if (HACK[n]) chestHint.textContent = HACK[n];
    else if (n > 10) chestHint.textContent = HACK_MORE[n % HACK_MORE.length];
    if (n === 10 && !S.hacker){
      S.hacker = true;
      badge.hidden = false;
      burst(badge, ['🕵️‍♀️','✨','❤️'], 14);
    }
    save();
    if (!reduce){ chest.classList.remove('nope'); void chest.offsetWidth; chest.classList.add('nope'); }
  }
  if (S.hacker) badge.hidden = false;

  if (S.chestDay === todayKey() && S.chestR && POOL[S.chestR]){
    chestOpened();
    showPrize(S.chestR, num(S.chestIdx));
  } else {
    renderPity();
  }
  chest.addEventListener('click', function(){
    if (chestIsOpen){ hackTap(); return; }
    var r = rollRarity();
    var idx = pickFrom(r);
    S.sinceLeg = r === 'leg' ? 0 : S.sinceLeg + 1;
    S.chestDay = todayKey(); S.chestR = r; S.chestIdx = idx; save();
    chestOpened();
    if (dailyFormat() === 'plans') renderDaily();
    setTimeout(function(){
      showPrize(r, idx);
      var many = r === 'leg' ? 26 : r === 'epic' ? 16 : 10;
      burst(chest, r === 'leg' ? ['✨','❤️','⭐'] : ['✨','❤️'], many, r === 'leg' ? 'big' : '');
    }, reduce ? 0 : 380);
  });

  // ---------- серия + котёнок ----------
  var kitten = document.getElementById('kitten');
  var stNum = document.getElementById('stNum');
  var stLabel = document.getElementById('stLabel');
  var stName = document.getElementById('stName');
  var stNameInput = document.getElementById('stNameInput');
  var stSay = document.getElementById('stSay');
  var stNext = document.getElementById('stNext');
  var STAGE_AT = [1, 7, 21, 50];
  function stageOf(p){ var s = 1; for (var i = 0; i < STAGE_AT.length; i++) if (p >= STAGE_AT[i]) s = i + 1; return s; }
  var GROW = {
    2: 'Котёнок подрос и где-то нашёл бантик 🎀',
    3: 'Котёнку выдали шарфик. Во Владивостоке без него никак 🧣',
    4: 'Котёнок стал королевским 👑 Корону котик делал сам'
  };
  var FED = [
    'Котёнок поел и доволен. Теперь твоя очередь: покушай',
    '+1 день. Котёнок сыт, а ты?',
    'Серия растёт, котёнок тоже. Котик гордится вами обоими',
    'Котёнок ждал тебя. Котик, кстати, тоже'
  ];
  var PET_DAY = ['Мяу. В переводе: ты лучшая', 'Мур-мур-мур', 'Котёнок трётся о лапку', 'Мяу! Это он напоминает покушать', 'Котёнок передаёт тьмок от котика'];
  var PET_NIGHT = ['Тш-ш, он спит', 'Котёнок сонно мурчит', 'Мр… Это «спокойной ночи» по-котёночьи'];

  var st = S.st && typeof S.st === 'object' ? S.st : null;
  var tday = dayNum(), stEvent = null;
  if (!st){
    st = {n:191, pet:1, last:tday, name:''};
    stEvent = 'born';
  } else if (tday > num(st.last)){
    var gap = tday - num(st.last) - 1;
    st.n = num(st.n) + 1; st.pet = num(st.pet) + 1; st.last = tday;
    stEvent = gap > 0 ? 'frozen' : 'fed';
  }
  S.st = st;
  if (stEvent){
    var stg = stageOf(st.pet), grew = stEvent !== 'born' && stg > stageOf(st.pet - 1), msg;
    if (stEvent === 'born') msg = 'Котик восстановил твои 190 дней. Теперь это ваша серия, и она не сгорит. А котёнок будет расти каждый день, когда ты заходишь';
    else if (grew){ msg = GROW[stg]; if (stg === 4) S.skin = 'crown'; }
    else if (stEvent === 'frozen') msg = 'Пока тебя не было, котёнок замёрз ❄️ Котик потратил заморозку, серия цела';
    else msg = isNight() ? 'Котёнок поел и уснул. Тебе тоже скоро пора' : FED[tday % FED.length];
    st.say = msg; st.sayDay = tday;
    save();
  }
  if (!S.wrSeen){
    S.wrSeen = true;
    st.say = (st.sayDay === tday && st.say ? st.say + ' ' : '') + 'А ещё у котёнка теперь есть гардероб 👕 Выбирай, в чём он сегодня';
    st.sayDay = tday;
    save();
  }
  function renderStreak(){
    stNum.textContent = st.n;
    stLabel.textContent = plural(st.n, ['день','дня','дней']) + ' подряд с котиком';
    stName.textContent = (st.name || 'Котёнок') + ' ✎';
    var stage = stageOf(st.pet);
    kitten.dataset.stage = stage;
    if (stage < STAGE_AT.length){
      var left = STAGE_AT[stage] - st.pet;
      stNext.textContent = 'До нового облика котёнка: ' + left + ' ' + plural(left, ['день','дня','дней']);
    } else {
      stNext.textContent = 'Это финальный облик. Котёнок теперь главный';
    }
    if (st.sayDay === tday && st.say) stSay.textContent = st.say;
    else stSay.textContent = 'Сегодняшний день засчитан ✓';
  }
  renderStreak();
  if (stEvent === 'frozen'){
    kitten.classList.add('frozen');
    setTimeout(function(){ kitten.classList.remove('frozen'); }, 1900);
  }
  var lastPet = -1;
  kitten.addEventListener('click', function(){
    var list = isNight() ? PET_NIGHT : PET_DAY, i;
    do { i = Math.floor(Math.random()*list.length); } while (i === lastPet && list.length > 1);
    lastPet = i;
    stSay.textContent = list[i];
    burst(kitten, isNight() ? ['💤','❤️'] : ['❤️','🐾'], 7);
    if (!reduce){ kitten.classList.remove('boop'); void kitten.offsetWidth; kitten.classList.add('boop'); }
  });
  stName.addEventListener('click', function(){
    stName.hidden = true;
    stNameInput.hidden = false;
    stNameInput.value = st.name || '';
    stNameInput.focus();
  });
  function saveName(){
    if (stNameInput.hidden) return;
    st.name = stNameInput.value.trim().slice(0, 20);
    save();
    stNameInput.hidden = true;
    stName.hidden = false;
    renderStreak();
    if (st.name) stSay.textContent = 'Теперь котёнка зовут ' + st.name + '. Ему нравится ❤️';
  }
  stNameInput.addEventListener('blur', saveName);
  stNameInput.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); stNameInput.blur(); } });

  // ---------- гардероб котёнка ----------
  var wardrobe = document.getElementById('wardrobe');
  var SKINS = [
    {id:'xmas', label:'🎅 Новогодняя', say:'Котёнок готов к Новому году 🎅'},
    {id:'dino', label:'🦖 Динозаврик', say:'Р-р-р! Котёнок-динозаврик. Страшный, но очень милый 🦖'},
    {id:'bow', label:'🎀 Бантик', say:'Бантик на месте. Котёнок доволен 🎀'},
    {id:'crown', label:'👑 Корона', say:'Его величество котёнок 👑', stage:4}
  ];
  function applySkin(){
    var sk = S.skin;
        if (sk === 'crown' && stageOf(st.pet) < 4) sk = null;
    if (!sk) sk = isWinter() ? 'xmas' : stageOf(st.pet) >= 4 ? 'crown' : 'bow';
    kitten.dataset.skin = sk;
    wardrobe.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.id === sk)); });
  }
  SKINS.forEach(function(k){
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = k.id;
    var locked = k.stage && stageOf(st.pet) < k.stage;
    b.textContent = locked ? '👑 с 50-го дня' : k.label;
    b.disabled = !!locked;
    b.addEventListener('click', function(){
      S.skin = k.id; save();
      applySkin();
      stSay.textContent = k.say;
      burst(kitten, ['✨','❤️'], 8);
      if (!reduce){ kitten.classList.remove('boop'); void kitten.offsetWidth; kitten.classList.add('boop'); }
    });
    wardrobe.appendChild(b);
  });
  applySkin();

  // ---------- новогодний календарь ----------
  var ADV = [
    ['❄️', 'Первый день зимы. Котик официально открывает сезон обнимашек'],
    ['🧣', 'Шарф сегодня обязателен. Пальто — это модно, а пальто с шарфом — это забота котика'],
    ['🐝', 'Пчёлка прилетела. Жалит только тьмоками'],
    ['😚', 'Множественные тьмоки. Копировать нельзя. Хотя тебе можно всё'],
    ['🦖', 'Шапка-динозаврик одобрена официально. У котёнка теперь тоже такая, загляни в гардероб'],
    ['🫂', 'Сегодня котик просто с тобой. Обнимашки, тьмоки и «ты права» весь день'],
    ['💃', 'Пять движений за одно занятие. Тренер имба, а ты ещё имбовее'],
    ['🌙', 'Досматриваешь что-то ночью? Котик не ругается. Но спать всё-таки пора'],
    ['🎵', 'Котик напевает что-то глупое и думает о тебе. Песня так себе, мысли отличные'],
    ['🍕', 'Пицца с беконом, который никто не утащил. Котик лично охраняет'],
    ['🏆', 'Спор «кто сильнее любит» сегодня засчитан тебе. Без реванша. Ну, почти'],
    ['🐈', 'Твой кот опять вернулся с шахты и вылизывается. Передай ему тьмок от котика'],
    ['☕', 'Холодные лавочки отменяются. Только тёплое, только с котиком'],
    ['🌨️', 'Если сегодня снег, это котик заказал. Красивый и не скользкий, он уточнял'],
    ['💬', 'Сегодня ты права. Во всём. Котик согласен заранее'],
    ['🐾', 'Котёнок передаёт мур и напоминает про перекус'],
    ['⭐', 'Лучшая в лобби, на сервере и вообще на планете'],
    ['😂', 'Котик придумал самую глупую шутку года. Специально ради твоего смеха. Расскажет при встрече'],
    ['🛌', 'Сегодня можно лечь пораньше. Котик тоже ляжет. Честно-честно'],
    ['🎮', 'Кооп в ГТА не завезли, но котик готов передавать джойстик и болеть за тебя'],
    ['🧡', '— Ты моя радость. — А ты моё счастье. — Твоё твоё. — Моё моё'],
    ['🎨', 'Татуировка мечты обязательно будет. Котик уже за'],
    ['💌', 'Котик просто хочет сказать: ты очаровашка. Вот и всё окошко'],
    ['🎅', 'Котик проверил список хороших девочек. Ты на первом месте. Со звёздочкой'],
    ['🎄', 'Неделя до Нового года. Котик в предвкушении и немного в шапке'],
    ['🍪', 'Рецепт печенек-сердечек от котика: мука, сахар и тьмоки. Не проверено, но с любовью'],
    ['🕯️', 'Тихий вечер. Ничего не надо делать. Ты и так умница'],
    ['🥒', 'Спасибо, что ты со мной, даже когда котик кабачок'],
    ['🎬', 'Выбери что-нибудь вайбовое на Новый год. Котик досмотрит до конца, обещает'],
    ['✨', 'Завтра последний день года. Котик прожил его с тобой и ни о чём не жалеет'],
    ['🎆', 'С наступающим, лапка. Следующий год тоже наш. Тьмоки множественные']
  ];
  var ADV_LOCK = [
    'Рано! Это окошко откроется {d} декабря 👀',
    'Котик держит это окошко лапой до {d} декабря',
    'Подглядывать нельзя. Даже лапке. До {d} декабря'
  ];
  var advSec = document.getElementById('advSec');
  var advGrid = document.getElementById('advGrid');
  var advHint = document.getElementById('advHint');
  var advNote = document.getElementById('advNote');
  var advDay = document.getElementById('advDay');
  var advText = document.getElementById('advText');
  var nyCount = document.getElementById('nyCount');
  function advNow(){
    var n = new Date(), m = n.getMonth();
    if (m === 11) return {y:n.getFullYear(), open:n.getDate(), dec:true};
    if (m === 0 && n.getDate() <= 14) return {y:n.getFullYear() - 1, open:31, dec:false};
    return null;
  }
  var adv = advNow();
  function advReady(){
    var c = 0;
    for (var d = 1; d <= adv.open; d++) if (S.adv.done.indexOf(d) < 0) c++;
    return c;
  }
  function advHintText(){
    var c = advReady();
    if (c > 1 && !S.adv.done.length) return 'Котик опоздал с календарём, поэтому ' + c + ' ' + plural(c, ['окошко','окошка','окошек']) + ' можно открыть сразу';
    if (c > 1) return 'Неоткрытых окошек: ' + c + '. Наверстывай';
    if (c === 1) return adv.dec ? 'Сегодняшнее окошко ждёт тебя' : 'Осталось одно неоткрытое окошко';
    if (!adv.dec || adv.open >= 31) return 'Все окошки открыты. Котик гордится 🎄';
    return 'На сегодня всё. Завтра новое окошко ❄️';
  }
  function advPaint(b, d){
    var done = S.adv.done.indexOf(d) > -1, locked = d > adv.open;
    b.className = locked ? 'locked' : done ? 'opened' : 'ready' + (adv.dec && d === adv.open ? ' today' : '');
    b.textContent = done ? ADV[d-1][0] : String(d);
    b.setAttribute('aria-label', d + ' декабря' + (locked ? ', ещё закрыто' : done ? ', открыто' : ', можно открыть'));
  }
  function advShow(d){
    advDay.textContent = d + ' декабря';
    advText.textContent = ADV[d-1][1];
    advNote.hidden = false;
    if (!reduce){ advNote.style.animation = 'none'; void advNote.offsetWidth; advNote.style.animation = ''; }
  }
  function advTap(b, d){
    if (d > adv.open){
      advHint.textContent = ADV_LOCK[d % ADV_LOCK.length].replace('{d}', d);
      if (!reduce){ b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }
      return;
    }
    if (S.adv.done.indexOf(d) < 0){
      S.adv.done.push(d); save();
      advPaint(b, d);
      burst(b, ['✨','❄️','❤️'], d === 31 ? 24 : 9, d === 31 ? 'big' : '');
    }
    advShow(d);
    advHint.textContent = advHintText();
  }
  function renderNy(){
    var n = new Date();
    if (n.getMonth() === 0){ nyCount.textContent = 'С Новым годом, лапка! 🎆'; return; }
    var left = Math.round(Date.UTC(n.getFullYear() + 1, 0, 1) / 864e5) - dayNum();
    nyCount.textContent = left === 1 ? 'Завтра Новый год! 🎄' : 'До Нового года ' + left + ' ' + plural(left, ['день','дня','дней']);
  }
  if (adv){
    advSec.hidden = false;
    if (!S.adv || S.adv.y !== adv.y || !Array.isArray(S.adv.done)){ S.adv = {y:adv.y, done:[]}; save(); }
    for (var ad = 1; ad <= 31; ad++){
      var ab = document.createElement('button');
      ab.type = 'button';
      advPaint(ab, ad);
      ab.addEventListener('click', advTap.bind(null, ab, ad));
      advGrid.appendChild(ab);
    }
    renderNy();
    advHint.textContent = advHintText();
    if (adv.dec && S.adv.done.indexOf(adv.open) > -1) advShow(adv.open);
  }

  // ---------- погода (Владивосток) ----------
  var wxTitle = document.getElementById('wxTitle');
  var wxNow = document.getElementById('wxNow');
  var wxIco = document.getElementById('wxIco');
  var wxT = document.getElementById('wxT');
  var wxMeta = document.getElementById('wxMeta');
  var wxList = document.getElementById('wxList');
  var WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=43.1155&longitude=131.8855'
    + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max'
    + '&wind_speed_unit=ms&timezone=Asia%2FVladivostok&forecast_days=2';
  var WKEY = 'lapka-wx';
  var wx = null;
  function deg(t){ var r = Math.round(t); return (r < 0 ? '−' : '') + Math.abs(r) + '°'; }
  function wxInfo(c, night){
    if (c === 0) return [night ? '🌙' : '☀️', 'ясно'];
    if (c <= 2) return [night ? '🌙' : '🌤️', 'малооблачно'];
    if (c === 3) return ['☁️', 'пасмурно'];
    if (c === 45 || c === 48) return ['🌫️', 'туман'];
    if (c >= 51 && c <= 67) return ['🌧️', 'дождь'];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['🌨️', 'снег'];
    if (c >= 80 && c <= 82) return ['🌧️', 'ливень'];
    if (c >= 95) return ['⛈️', 'гроза'];
    return ['🌡️', ''];
  }
  function isSnow(c){ return (c >= 71 && c <= 77) || c === 85 || c === 86; }
  var FOOD = ['И не забудь покушать. Нормально, а не на бегу', 'Перекус по расписанию. Котик потом спросит', 'Покушай что-нибудь вкусное. Это не просьба, это напоминалка'];
  var WISH = ['Пусть приснится что-нибудь очень хорошее. Котик, например', 'Ложись не очень поздно, ладно? Котёнок уже спит', 'Котик тебя обнимает. Прямо сейчас, мысленно, крепко', 'Завтра будет хороший день. Котик договорился', 'Ты сегодня молодец. Даже если кажется, что нет'];
  function li(text){ var el = document.createElement('li'); el.textContent = text; return el; }
  function renderWx(){
    var night = isNight(), lines = [];
    wxList.innerHTML = '';
    if (night){
      wxTitle.textContent = 'Перед сном';
      if (wx){
        var d = wx.daily, c1 = d.weather_code[1], i1 = wxInfo(c1, false);
        wxIco.textContent = i1[0];
        wxT.textContent = deg(d.temperature_2m_max[1]);
        wxMeta.innerHTML = '';
        ['Завтра днём' + (i1[1] ? ', ' + i1[1] : ''), 'ночью до ' + deg(d.temperature_2m_min[1]), 'ветер до ' + Math.round(d.wind_speed_10m_max[1]) + ' м/с'].forEach(function(t, i){
          if (i) wxMeta.appendChild(document.createElement('br'));
          wxMeta.appendChild(document.createTextNode(t));
        });
        wxNow.hidden = false;
        var fm = d.apparent_temperature_min[1], pp = d.precipitation_probability_max[1];
        if (pp >= 50 && isSnow(c1)) lines.push('Завтра обещают снег. Проснёшься, а там красиво');
        else if (pp >= 50) lines.push('Завтра может быть дождь. Зонтик лучше положить с вечера');
        else if (fm <= -10) lines.push('Завтра очень холодно. Сегодня укутайся в одеяло, а завтра во всё тёплое');
        else if (fm <= -2) lines.push('Завтра холодно. Сегодня в одеяло, завтра в шарф');
        else lines.push('Завтра нормальная погода. Можно спокойно спать');
      } else wxNow.hidden = true;
      lines.push(WISH[dayNum() % WISH.length]);
      lines.push('Сладких снов и солнышек ❤️');
    } else {
      wxTitle.textContent = 'Погода от котика';
      if (wx){
        var cu = wx.current, dd = wx.daily, ic = wxInfo(cu.weather_code, false);
        wxIco.textContent = ic[0];
        wxT.textContent = deg(cu.temperature_2m);
        wxMeta.innerHTML = '';
        [('Владивосток' + (ic[1] ? ', ' + ic[1] : '')), 'ощущается как ' + deg(cu.apparent_temperature), 'днём до ' + deg(dd.temperature_2m_max[0]) + ', ветер ' + Math.round(cu.wind_speed_10m) + ' м/с'].forEach(function(t, i){
          if (i) wxMeta.appendChild(document.createElement('br'));
          wxMeta.appendChild(document.createTextNode(t));
        });
        wxNow.hidden = false;
        var f = cu.apparent_temperature, w = Math.max(cu.wind_speed_10m, dd.wind_speed_10m_max[0] || 0), p0 = dd.precipitation_probability_max[0];
        if (f <= -20) lines.push('Ты, конечно, не мёрзнешь. Но сегодня надень вообще всё тёплое, что есть');
        else if (f <= -10) lines.push('Ты, конечно, не мёрзнешь. Но шапка, шарф и варежки сегодня обязательно');
        else if (f <= -2) lines.push('Ты, конечно, не мёрзнешь. Но шапку надень, ладно?');
        else if (f <= 6) lines.push('Прохладно. Пальто — это модно, но под него что-нибудь тёплое');
        else if (f <= 15) lines.push('Свежо. Кофточку лучше взять с собой');
        else if (f <= 25) lines.push('Тепло. Котик разрешает без шапки');
        else lines.push('Жарко. Пей воду и держись тени');
        if (w >= 12) lines.push('Ветер до ' + Math.round(w) + ' м/с. Держи шапку крепче, а то улетит');
        else if (w >= 8) lines.push('Ветрено, до ' + Math.round(w) + ' м/с. Капюшон пригодится');
        if (p0 >= 50 && isSnow(dd.weather_code[0])) lines.push('Обещают снег. Будет скользко, иди аккуратно');
        else if (p0 >= 50) lines.push('Может пойти дождь. Зонтик возьми');
      } else {
        wxNow.hidden = true;
        lines.push('Погода не загрузилась, но котик и так знает: во Владивостоке шапка лишней не бывает');
      }
      lines.push(FOOD[dayNum() % FOOD.length]);
    }
    lines.forEach(function(t){ wxList.appendChild(li(t)); });
    renderDaily();
  }
  function loadWx(){
    var c = null;
    try { c = JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch(e) { c = null; }
    var ok = c && c.d && c.d.current && c.d.daily;
    if (ok && Date.now() - c.t < 30*60*1000){ wx = c.d; renderWx(); return; }
    var fallback = function(){ wx = ok && Date.now() - c.t < 12*3600*1000 ? c.d : null; renderWx(); };
    if (!window.fetch){ fallback(); return; }
    var done = false;
    var timer = setTimeout(function(){ if (!done){ done = true; fallback(); } }, 8000);
    fetch(WX_URL).then(function(r){ if (!r.ok) throw new Error('wx ' + r.status); return r.json(); }).then(function(d){
      if (!d || !d.current || !d.daily) throw new Error('wx data');
      try { localStorage.setItem(WKEY, JSON.stringify({t: Date.now(), d: d})); } catch(e) {}
      if (done) return;
      done = true; clearTimeout(timer);
      wx = d; renderWx();
    }).catch(function(){ if (!done){ done = true; clearTimeout(timer); fallback(); } });
  }
  loadWx();

  // ---------- время суток ----------
  var hello = document.getElementById('hello');
  var lead = document.getElementById('lead');
  var footLine = document.getElementById('footLine');
  var HELLO = {morning:'Доброе утро,<br>лапка', day:'Хорошего дня,<br>лапка', evening:'Добрый вечер,<br>лапка', night:'Сладких снов,<br>лапка'};
  var TITLE = {morning:'Доброе утро, лапка', day:'Хорошего дня, лапка', evening:'Добрый вечер, лапка', night:'Сладких снов, лапка'};
  var curSlot = null;
  function applyMode(){
    var sl = slot();
    if (sl === curSlot) return;
    var first = curSlot === null;
    curSlot = sl;
    var night = sl === 'night', root = document.documentElement, w = isWinter();
    root.classList.toggle('night', night);
    if (night) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    hello.innerHTML = HELLO[sl];
    document.title = TITLE[sl];
    lead.textContent = night
      ? (w ? 'Котик выключил солнышко. Снег ещё идёт, а тебе уже пора спать.' : 'Котик выключил солнышко. Тыкать всё ещё можно, но потом сразу спать.')
      : (w ? 'Котик выпустил зимнее обновление ❄️ Список изменений чуть ниже. Тыкай на всё, что тыкается.' : 'Котик выпустил обновление. Тыкай на всё, что тыкается.');
    footLine.textContent = night
      ? 'Отвечать необязательно. Только ложись не очень поздно, ладно?'
      : 'Отвечать необязательно. Только перекуси что-нибудь, ладно?';
    kitten.classList.toggle('asleep', night);
    if (chestIsOpen) openedHint();
    if (!first){ renderWx(); renderDaily(); }
  }
  applyMode();
  var loadedDay = todayKey();
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) return;
    if (todayKey() !== loadedDay){ location.reload(); return; }
    applyMode();
  });
  setInterval(applyMode, 60000);
    // ---------- сменный блок: отчёт / новости / планы ----------
  var dailyReady = false;
  var dailyTitle = document.getElementById('dailyTitle');
  var dailyMeta = document.getElementById('dailyMeta');
  var dailyBody = document.getElementById('dailyBody');
  function rng(seed){
    return function(){
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, seed){
    var a = arr.slice(), r = rng(seed);
    for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(r()*(i+1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pickDay(pool, k, per, salt){
    var chunks = Math.max(1, Math.floor(pool.length / per));
    var cyc = Math.floor(k / chunks), pos = k % chunks;
    return shuffled(pool, cyc*7919 + salt).slice(pos*per, pos*per + per);
  }
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function kittenName(){ return st.name ? 'Котёнок ' + st.name : 'Котёнок'; }
  function daysWord(n){ return n + ' ' + plural(n, ['день','дня','дней']); }

  var REPORT = [
    'Котик проснулся и первым делом подумал о тебе. Опять.',
    'Хороший сон заказан. Красивым девушкам положен без очереди.',
    'Котик соскучился. По самой лучшей девушке, так что это нормально.',
    'Перекус по расписанию. Самой лучшей нужны силы.',
    'Котёнок спал у котика на подушке. Передаёт мур.',
    'Котик пересчитал твои улыбки за неделю. Сбился, слишком много.',
    'Запас «нет ты» пополнен. Спорить можно бесконечно.',
    'Котик проверил: ты всё ещё самая красивая. Проверка ежедневная.',
    'Тьмоки на складе. Выдача внизу, ульта заряжается.',
    'Котик тренировался обнимать подушку. Получается так себе, нужна ты.',
    'Солнышко включено. Для тебя отдельно, потеплее.',
    'Обнимашки копятся до встречи. Проценты капают.',
    'Плохое настроение сегодня не выдаётся. Закончилось на складе.',
    'Котёнок спросил, когда придёт лапка. Котик сказал, что скоро.',
    'Котик гордится тобой. Причина: ты есть.',
    'Свежий комплимент положен в сундук. Котик старался.',
    'Шапка и шарф одобрены котиком. Пальто тоже, но только вместе с ними.',
    'Котик перечитывал вашу переписку. Улыбался как дурак.',
    'Котик придумал новую глупую шутку. Специально ради твоего смеха.',
    'Котёнок учится мурчать громче. Тренируется для тебя.',
    'Напоминание: «я тупая» не принимается. Принимается «я умничка».',
    'День обещает быть хорошим. Котик договорился.',
    'Котик держит за тебя кулачки. Оба.',
    'Сегодня можно не быть идеальной. Ты и так лучшая.',
    'Котик начинает скучать примерно через минуту после «пока». Проверено.',
    'Всё, что может пойти не так, котик заранее отругал.'
  ];
  var REPORT_BEST = [
    'Ты лучшая. «Нет ты» не принимается.',
    'Ты самая красивая. Это не мнение, это отчёт.',
    'Кошкожена лучшая. Котик подписался под этим.',
    'Котик тебя любит. Это главный пункт отчёта.',
    'Ты лучшая. Котик перепроверил три раза.',
    'Самая милая лапка на свете. Без вариантов.',
    'Ты справишься со всем. Котик уверен.'
  ];
  var HEADLINES = [
    'Срочно: лапка снова самая красивая. Эксперты не удивлены',
    'Учёные подтвердили: улыбка лапки поднимает настроение на 300%',
    'Котик снова соскучился. Это уже традиция',
    'В мире стало теплее. Причина: лапка проснулась',
    'Сенсация: «нет ты» признан самым долгим спором в истории',
    'Лапку признали самой милой девушкой года. Голосовал котик, единогласно',
    'Обнимашки объявлены главной валютой года',
    'Котик заявил, что любит лапку. Пресса: «Мы знали»',
    'День объявлен хорошим. Решение котика обжалованию не подлежит',
    'Найдена самая красивая девушка на планете. Она сейчас читает эту новость',
    'Рекорд: котик скучал без перерыва целые сутки',
    'Владивосток признан городом самой лучшей девушки'
  ];
  var NEWS = [
    ['Экономика', 'Курс тьмока к обнимашке стабилен: один к одному. Котик держит курс.'],
    ['Наука', 'Учёные выяснили, что котик думает о лапке чаще, чем моргает. Котик не спорит.'],
    ['Наука', 'Доказано: «я тупая» не соответствует действительности. Правильно: умничка.'],
    ['Культура', 'Смех лапки внесён в список лучших звуков планеты.'],
    ['Культура', 'Котик готовит новую глупую шутку. Премьера при встрече.'],
    ['Здоровье', 'Врачи напоминают: лапке нужно покушать. Котик полностью поддерживает врачей.'],
    ['Здоровье', 'Минздрав котика рекомендует спать не меньше восьми часов.'],
    ['Спорт', 'Лапка снова победила в «нет ты». Котик требует реванш.'],
    ['Происшествия', 'Котик засмотрелся на фото лапки и забыл, что хотел сделать.'],
    ['Происшествия', 'Плохое настроение пыталось проникнуть в день лапки. Задержано котиком.'],
    ['Мода', 'Пальто — это модно. Пальто с шарфом — модно и тепло.'],
    ['Мода', 'Тренд сезона: улыбаться. Лапка в тренде с рождения.'],
    ['Общество', 'Опрос: 100% котиков считают лапку лучшей. Опрошен один котик.'],
    ['Общество', 'Кошкожена и котик признаны самой милой парой района.'],
    ['Технологии', 'Сундук взломать невозможно. Но попытки засчитываются.'],
    ['Кулинария', 'Пицца лапки признана лучшей в городе. Котик пробовал только по фото.'],
    ['Транспорт', 'Котик готов приехать в любой день. Нужно только назвать какой.'],
    ['Животные', 'Котёнок научился новому «мяу». Означает «лапка лучшая».']
  ];
  var PLAN_K = [
    'Скучать по лапке. Выполняется с самого утра',
    'Пожелать лапке доброго утра. Готово',
    'Напомнить лапке, что она лучшая. Делается прямо сейчас',
    'Положить комплимент в сундук. Готово',
    'Зарядить ульту тьмоков. В процессе',
    'Придумать глупую шутку для лапки. Почти готово',
    'Думать о лапке. Не прекращается',
    'Покормить котёнка. Готово, мур',
    'Гордиться лапкой. Выполняется постоянно',
    'Не спорить, кто милее. Провалено, спорит'
  ];
  var PLAN_L = [
    {t:'Покушать нормально, а не на бегу'},
    {t:'Открыть сундучок', auto:'chest'},
    {t:'Надеть шапку. Ты не мёрзнешь, но всё же'},
    {t:'Улыбнуться хотя бы раз'},
    {t:'Попить воды'},
    {t:'Отдохнуть хоть немножко'},
    {t:'Написать котику «тьмоки»'},
    {t:'Ни разу не назвать себя глупой'},
    {t:'Сказать котику «нет ты»'},
    {t:'Набрать норму тьмоков', auto:'kiss'},
    {t:'Лечь спать не очень поздно'}
  ];

  function dailyFormat(){ return ['report','news','plans'][dayNum() % 3]; }

  function renderReport(k){
    dailyTitle.textContent = slot() === 'morning' ? 'Отчёт за ночь' : 'Отчёт котика';
    dailyMeta.hidden = true;
    var dyn = ['Тьмоков выдано за всё время: ' + S.total + '. Склад всё равно не пустеет.',
               'Серия: ' + daysWord(st.n) + '. ' + kittenName() + ' растёт и передаёт мур.'];
    if (S.hugs >= 1) dyn.push('Обнимашек накоплено ' + Math.round(S.hugs) + ' сек. Выдача при встрече, без очереди.');
    var lines = pickDay(REPORT, k, 4, 11);
    lines.splice(1, 0, dyn[k % dyn.length]);
    var ul = el('ul', 'done');
    lines.forEach(function(t){ ul.appendChild(el('li', '', t)); });
    ul.appendChild(el('li', 'best', REPORT_BEST[k % REPORT_BEST.length]));
    dailyBody.innerHTML = '';
    dailyBody.appendChild(ul);
  }

  function renderNews(k){
    dailyTitle.textContent = 'Новости котика';
    var issue = Math.max(1, Math.floor((dayNum() - 20785) / 3) + 1);
    dailyMeta.textContent = 'Выпуск № ' + issue + ', ' + new Date().toLocaleDateString('ru-RU', {day:'numeric', month:'long'});
    dailyMeta.hidden = false;
    var items = [];
    if (wx && wx.current) items.push(['Погода', 'Во Владивостоке ' + deg(wx.current.temperature_2m) + '. Синоптики рекомендуют шапку и обнимашки.']);
    else {
      var dyn = [['Животные', kittenName() + ' растёт: серия ' + daysWord(st.n) + '. Рекорд продолжается.'],
                 ['Спорт', 'Новый рекорд: ' + S.total + ' ' + plural(S.total, ['тьмок','тьмока','тьмоков']) + ' за всё время. Соревнование продолжается.']];
      if (S.hugs >= 1) dyn.push(['Экономика', 'Обнимашек накоплено ' + Math.round(S.hugs) + ' сек. Аналитики ждут крупную выдачу при встрече.']);
      items.push(dyn[k % dyn.length]);
    }
    var used = {}; items.forEach(function(it){ used[it[0]] = 1; });
    var chunks = Math.floor(NEWS.length / 3), order = shuffled(NEWS, Math.floor(k / chunks)*7919 + 23);
    for (var n = 0, pos = (k % chunks) * 3; n < order.length && items.length < 4; n++){
      var it = order[(pos + n) % order.length];
      if (!used[it[0]]){ used[it[0]] = 1; items.push(it); }
    }
    dailyBody.innerHTML = '';
    dailyBody.appendChild(el('p', 'news-head', HEADLINES[shuffled(HEADLINES.map(function(_, i){ return i; }), Math.floor(k / HEADLINES.length) + 5)[k % HEADLINES.length]]));
    var ul = el('ul', 'news');
    items.forEach(function(it){
      var l = el('li');
      l.appendChild(el('span', 'tag', it[0]));
      l.appendChild(document.createTextNode(it[1]));
      ul.appendChild(l);
    });
    dailyBody.appendChild(ul);
  }

  function planAuto(item){
    if (item.auto === 'chest') return S.chestDay === todayKey();
    if (item.auto === 'kiss') return S.today >= 50;
    return false;
  }
  function renderPlans(k){
    dailyTitle.textContent = 'Планы на сегодня';
    dailyMeta.hidden = true;
    var tk = todayKey();
    if (!S.plans || S.plans.day !== tk) S.plans = {day: tk, done: []};
    var mine = pickDay(PLAN_K, k, 3, 37);
    var hers = pickDay(PLAN_L.map(function(_, i){ return i; }), k, 3, 41);
    dailyBody.innerHTML = '';
    dailyBody.appendChild(el('p', 'plan-who', 'Котик'));
    var ulK = el('ul', 'done');
    mine.forEach(function(t){ ulK.appendChild(el('li', '', t)); });
    dailyBody.appendChild(ulK);
    dailyBody.appendChild(el('p', 'plan-who', 'Лапка'));
    var ulL = el('ul', 'plans');
    var doneMsg = el('p', 'plan-done');
    doneMsg.setAttribute('aria-live', 'polite');
    function allDone(){
      return hers.every(function(i){ return planAuto(PLAN_L[i]) || S.plans.done.indexOf(i) > -1; });
    }
    hers.forEach(function(i){
      var item = PLAN_L[i];
      var b = el('button', 'plan');
      b.type = 'button';
      var on = planAuto(item) || S.plans.done.indexOf(i) > -1;
      b.setAttribute('aria-pressed', String(on));
      b.appendChild(el('span', 'box')).setAttribute('aria-hidden', 'true');
      b.appendChild(el('span', 'pt', item.t));
      b.addEventListener('click', function(){
        if (planAuto(item)) return;
        var at = S.plans.done.indexOf(i), now = at < 0;
        if (now) S.plans.done.push(i); else S.plans.done.splice(at, 1);
        save();
        b.setAttribute('aria-pressed', String(now));
        if (now) burst(b.firstChild, ['✨'], 5);
        if (allDone()){
          doneMsg.textContent = 'Все дела сделаны. Котик гордится ❤️';
          if (now) burst(doneMsg, ['❤️','✨','⭐'], 16);
        } else doneMsg.textContent = '';
      });
      var l = el('li'); l.appendChild(b); ulL.appendChild(l);
    });
    dailyBody.appendChild(ulL);
    if (allDone()) doneMsg.textContent = 'Все дела сделаны. Котик гордится ❤️';
    dailyBody.appendChild(doneMsg);
  }

  function renderDaily(){
    if (!dailyReady) return;
    var k = Math.floor(dayNum() / 3), f = dailyFormat();
    if (f === 'news') renderNews(k);
    else if (f === 'plans') renderPlans(k);
    else renderReport(k);
  }
  dailyReady = true;
  renderDaily();

  // ---------- coupons ----------
  var CKEY = 'lapka-coupons';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch(e) { saved = {}; }
  document.querySelectorAll('.coupon').forEach(function(c){
    var id = c.dataset.id;
    if (saved[id]) c.setAttribute('aria-pressed','true');
    c.addEventListener('click', function(){
      var on = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(on));
      saved[id] = on;
      try { localStorage.setItem(CKEY, JSON.stringify(saved)); } catch(e) {}
      if (on) burst(c, ['✨'], 6);
    });
  });
  // ---------- «нет ты» ----------
  var chat = document.getElementById('chat');
  var nettyBtn = document.getElementById('nettyBtn');
  var STEPS = [
    {me:'Нет ты',  him:['Очаровашка']},
    {me:'Нет ты',  him:['Умница']},
    {me:'Нет ты!', him:['Самая красивая']},
    {me:'НЕТ ТЫ',  him:['Ладно… В «нет ты» победила ты 🏆', 'Но красивая всё равно ты ❤️']}
  ];
  var step = 0, busy = false;
  function bubble(text, who){
    var p = document.createElement('p');
    p.className = 'b ' + who;
    p.textContent = text;
    chat.appendChild(p);
    return p;
  }
  function startChat(){
    chat.innerHTML = '';
    bubble('Милаха', 'k');
    step = 0;
    nettyBtn.hidden = false;
    nettyBtn.disabled = false;
    nettyBtn.textContent = STEPS[0].me;
  }
  function himSays(lines, i, done){
    var typing = bubble('•••', 'k typing');
    typing.setAttribute('aria-hidden', 'true');
    setTimeout(function(){
      typing.remove();
      var last = bubble(lines[i], 'k');
      if (i + 1 < lines.length) himSays(lines, i + 1, done);
      else done(last);
    }, reduce ? 150 : 750);
  }
  nettyBtn.addEventListener('click', function(){
    if (busy || step >= STEPS.length) return;
    busy = true;
    nettyBtn.disabled = true;
    var s = STEPS[step];
    bubble(s.me, 'l');
    step++;
    himSays(s.him, 0, function(last){
      busy = false;
      if (step >= STEPS.length){
        nettyBtn.hidden = true;
        burst(last, ['❤️','🏆','❤️'], 14);
      } else {
        nettyBtn.textContent = STEPS[step].me;
        nettyBtn.disabled = false;
      }
    });
  });
  startChat();

  // ---------- обнимашка ----------
  var hug = document.getElementById('hug');
  var hugLabel = document.getElementById('hugLabel');
  var hugSay = document.getElementById('hugSay');
  var hugTotal = document.getElementById('hugTotal');
  var HUG_FULL = 15;
  var holdStart = 0, raf = null, holding = false;
  function fmtSec(t){ return t < 10 ? t.toFixed(1).replace('.', ',') : String(Math.floor(t)); }
  function showHugTotal(){
    var t = Math.round(S.hugs);
    hugTotal.textContent = t > 0 ? 'Накоплено обнимашек: ' + t + ' сек. Выдача при встрече' : '';
  }
  function tick(){
    var t = (Date.now() - holdStart) / 1000;
    hug.style.setProperty('--p', Math.min(1, t / HUG_FULL).toFixed(3));
    hugLabel.textContent = fmtSec(t) + ' с';
    raf = requestAnimationFrame(tick);
  }
  function hugStart(e){
    if (holding) return;
    if (e && e.cancelable) e.preventDefault();
    holding = true;
    holdStart = Date.now();
    hug.classList.add('holding');
    hugSay.textContent = 'Обнимаю…';
    if (e && e.pointerId != null && hug.setPointerCapture){ try { hug.setPointerCapture(e.pointerId); } catch(err) {} }
    tick();
  }
  function hugEnd(){
    if (!holding) return;
    holding = false;
    cancelAnimationFrame(raf);
    hug.classList.remove('holding');
    var t = (Date.now() - holdStart) / 1000;
    var msg;
    if (t < 0.7) msg = 'Это был тьмок, а не обнимашка 😏 Держи дольше';
    else if (t < 3) msg = 'Быстрая обнимашка. Засчитано';
    else if (t < 7) msg = 'Нормальная такая обнимашка. Котик доволен';
    else if (t < 15) msg = 'Долгая обнимашка. Котик растаял';
    else msg = 'Котик не отпускает. И не собирается ❤️';
    if (t >= 0.7){
      S.hugs += t; save();
      burst(hug, ['🤗','❤️'], t >= 15 ? 18 : 8);
    }
    hugSay.textContent = msg;
    hugLabel.textContent = 'Обними';
    hug.style.setProperty('--p', 0);
    showHugTotal();
  }
  if (window.PointerEvent){
    hug.addEventListener('pointerdown', hugStart);
    hug.addEventListener('pointerup', hugEnd);
    hug.addEventListener('pointercancel', hugEnd);
    hug.addEventListener('lostpointercapture', hugEnd);
  } else {
    hug.addEventListener('touchstart', hugStart, {passive:false});
    hug.addEventListener('touchend', hugEnd);
    hug.addEventListener('touchcancel', hugEnd);
    hug.addEventListener('mousedown', hugStart);
    window.addEventListener('mouseup', hugEnd);
  }
  hug.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  hug.addEventListener('keydown', function(e){ if ((e.key === ' ' || e.key === 'Enter') && !e.repeat){ e.preventDefault(); hugStart(); } });
  hug.addEventListener('keyup', function(e){ if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); hugEnd(); } });
  showHugTotal();

  // ---------- пожаловаться котику ----------
  var sideBtn = document.getElementById('sideBtn');
  var sideSay = document.getElementById('sideSay');
  var SIDE = [
    'Кто посмел? Котик уже засучивает рукава 😤',
    'Ты права, они неправы. Это не обсуждается',
    'Котик злится вместе с тобой. Громко. Рррр',
    'Ты ни в чём не виновата. Даже если сейчас кажется иначе',
    'Иди обниму. Крепко-крепко 🫂',
    'Котик на твоей стороне. Всегда, даже когда молчит',
    'Ты устала, и это нормально. Ты всё равно умница',
    'Хочешь, котик просто побудет рядом и помолчит?',
    'Обидчик записан в чёрный список котика. Ручкой, навсегда',
    'Ты не ходячая проблема. Это день такой. Завтра будет лучше',
    'Напиши котику, что случилось. Он будет слушать по-настоящему, а не «угу-угу»',
    'Все вокруг нервные, а ты лапка. Котик гордится, что ты держишься'
  ];
  var sideQ = [], sideN = 0;
  sideBtn.addEventListener('click', function(){
    if (!sideQ.length) sideQ = mix(SIDE.map(function(_, i){ return i; }));
    sideN++;
    var line = SIDE[sideQ.pop()];
    if (sideN === 5) line = 'Пять жалоб принято. Котик выезжает. Пока мысленно, но уже обнимает 🫂';
    sideSay.textContent = line;
    sideSay.hidden = false;
    if (!reduce){ sideSay.style.animation = 'none'; void sideSay.offsetWidth; sideSay.style.animation = ''; }
    burst(sideBtn, sideN === 5 ? ['🫂','❤️','✨'] : ['🫂','❤️'], sideN === 5 ? 16 : 6);
  });

  // ---------- конверт ----------
  var envelope = document.getElementById('envelope');
  var letter = document.getElementById('letter');
  var bestSign = document.getElementById('bestSign');
  letter.hidden = true;
  envelope.hidden = false;
  envelope.addEventListener('click', function(){
    if (envelope.classList.contains('open')) return;
    envelope.classList.add('open');
    envelope.setAttribute('aria-expanded', 'true');
    setTimeout(function(){
      envelope.hidden = true;
      bestSign.hidden = true;
      letter.hidden = false;
      burst(letter, ['❤️','✨'], 10);
    }, reduce ? 0 : 500);
  });

  // ---------- тьмоки ----------
  var GOAL = 50;
  var milestones = {
    1: 'Тьмок в щёчку 😚',
    3: 'И в другую, чтоб не обижалась',
    5: 'Тьмок в носик. Без предупреждения',
    8: 'Тьмок в лобик. Тот самый',
    10: 'Десять. Котик только разогревается',
    13: 'Тьмок в макушку',
    15: 'Так, это уже не утро, это свидание',
    18: 'Тьмок в ладошку. Сожми, это на весь день',
    21: 'Щёчки уже розовые. Котик видит',
    25: 'Половина! Перерыв на перекус, тьмоки подождут',
    28: 'Тьмок в плечико',
    32: 'Тьмок в уголок улыбки',
    36: 'Ты вообще в курсе, какая ты милая?',
    40: 'Сорок. Котик не сдаётся',
    43: 'Ещё чуть-чуть, лапка',
    47: 'Три осталось… два…',
    50: 'Норма на сегодня! Ты зацелована полностью. Остальное при встрече ❤️',
    51: 'Бонусные котик выдаёт без лимита',
    67: 'Сикс севен 💀 Какой сикс севен, ты совсем? Двенадцать',
    130: '130 — это уровень моего интеллекта. Выше уже некуда 🧠 Но ты продолжай',
    200: 'Двести! Котик выдал всё, что было, и даже больше. Но склад бездонный, тыкай дальше ❤️',
    250: 'Ты всё ещё тут? Котик польщён 🥹',
    300: 'Триста. Котик записал это в историю',
    350: 'Котик ушёл за новой партией тьмоков. Пока выдаёт из запасов',
    400: 'Ладно, ты победила. Ты лучше всех, и в этом тоже ❤️'
  };

  var PRE = [[0,'Воин'],[100,'Элита'],[300,'Мастер'],[600,'Грандмастер'],[1000,'Эпик'],[1800,'Легенда']];
  var MYTHIC = 3000, STAR = 50;
  var GEN = {'Элита':'Элиты','Мастер':'Мастера','Грандмастер':'Грандмастера','Эпик':'Эпика','Легенда':'Легенды','Мифический':'Мифического'};
  var RANK_LINES = {
    'Воин': 'Все с чего-то начинали',
    'Элита': 'Апнула Элиту. Рандомы уже нервничают',
    'Мастер': 'Мастер. Котик начинает подозревать, что тащишь ты',
    'Грандмастер': 'Грандмастер. За тьмоки звёзды не слетают, можно не бояться',
    'Эпик': 'Эпик. Тут обычно начинают кидать репорты. На тьмоки репорт не работает',
    'Легенда': 'Легенда. Котик стоит в лобби и хлопает',
    'Мифический': 'МИФИК. Лапка апнула мифа на тьмоках. Котик гордится и немного завидует',
    'Мифическая честь': 'Мифическая честь. Котик теперь у тебя в саппорте. Навсегда',
    'Мифическая слава': 'Мифическая слава. МВП каждого матча, без вариантов',
    'Мифический бессмертный': 'Мифический бессмертный. Звёзды дальше бесконечные, а самая красивая из них всё равно ты'
  };
  var STAR_LINES = [
    '+1 звезда. И ещё одна причина, почему ты лучшая',
    '+1 звезда. Самая красивая в любом лобби',
    '+1 звезда. Ты лучшая. Опять. Как обычно',
    '+1 звезда. Красивая, да ещё и тащит',
    '+1 звезда. Самая милая во всём рейтинге',
    '+1 звезда. Котик опять залип на твою улыбку',
    '+1 звезда. Лучшая девушка на сервере',
    '+1 звезда. Котик гордится. Очень'
  ];
  var lastStarLine = -1;
  function starLine(){
    var i;
    do { i = Math.floor(Math.random()*STAR_LINES.length); } while (i === lastStarLine && STAR_LINES.length > 1);
    lastStarLine = i;
    return STAR_LINES[i];
  }
  function rankOf(t){
    if (t >= MYTHIC){
      var s = Math.floor((t - MYTHIC) / STAR);
      var n = s >= 100 ? 'Мифический бессмертный' : s >= 50 ? 'Мифическая слава' : s >= 25 ? 'Мифическая честь' : 'Мифический';
      return {name:n, mythic:true, stars:s, prog:((t - MYTHIC) % STAR) / STAR, left: STAR - ((t - MYTHIC) % STAR)};
    }
    for (var i = PRE.length - 1; i >= 0; i--){
      if (t >= PRE[i][0]){
        var from = PRE[i][0];
        var to = PRE[i+1] ? PRE[i+1][0] : MYTHIC;
        var nextName = PRE[i+1] ? PRE[i+1][1] : 'Мифический';
        return {name:PRE[i][1], mythic:false, stars:0, prog:(t - from) / (to - from), left: to - t, next: nextName};
      }
    }
  }

  var btn = document.getElementById('kiss');
  var count = document.getElementById('count');
  var extra = document.getElementById('extra');
  var rankName = document.getElementById('rankName');
  var rankBar = document.getElementById('rankBar');
  var rankNext = document.getElementById('rankNext');
  var rankSay = document.getElementById('rankSay');
  var stats = document.getElementById('stats');
  var ult = document.getElementById('ult');
  var ultBar = document.getElementById('ultBar');
  var ultPct = document.getElementById('ultPct');
  var ultSay = document.getElementById('ultSay');
  var counterBtns = document.getElementById('counterBtns');
  var mimicBtn = document.getElementById('mimicBtn');
  var unoBtn = document.getElementById('unoBtn');
  var CHARGE = 25;

  function renderCount(){
    var n = S.today;
    if (n === 0) count.textContent = 'Нажми, чтобы получить тьмок. Норма на сегодня: ' + GOAL;
    else if (n <= GOAL) count.textContent = 'Сегодня: ' + n + ' из ' + GOAL;
    else count.textContent = 'Сегодня: ' + n + ', уже бонусные';
  }
  function renderRank(){
    var r = rankOf(S.total);
    rankName.textContent = '';
    rankName.appendChild(document.createTextNode('Ранг: ' + r.name));
    if (r.mythic){
      var sp = document.createElement('span');
      sp.className = 'stars';
      sp.textContent = ' ★ ' + r.stars;
      rankName.appendChild(sp);
      rankNext.textContent = 'До следующей звезды: ' + r.left;
    } else {
      rankNext.textContent = 'До ' + GEN[r.next] + ': ' + r.left;
    }
    rankBar.style.width = (r.prog * 100).toFixed(1) + '%';
    var parts = ['Всего тьмоков: ' + S.total];
    if (S.returned > 0) parts.push('Вернула котику: ' + S.returned);
    stats.textContent = parts.join('. ');
  }
  function renderUlt(){
    var p = Math.min(1, S.charge / CHARGE);
    ultBar.style.width = (p * 100).toFixed(0) + '%';
    ultPct.textContent = S.pending ? 'Твой ход' : Math.round(p * 100) + '%';
    ult.classList.toggle('ready', !!S.pending);
    counterBtns.hidden = !S.pending;
  }

  function addKisses(k){
    var res = {milestone:null, rankUp:null, star:null};
    var before = rankOf(S.total);
    for (var i = 0; i < k; i++){
      S.today++; S.total++;
      if (milestones[S.today]) res.milestone = milestones[S.today];
      var now = rankOf(S.total);
      if (now.name !== before.name){ res.rankUp = RANK_LINES[now.name]; res.star = null; }
      else if (now.mythic && now.stars !== before.stars && !res.rankUp){ res.star = true; }
      before = now;
    }
    return res;
  }
  function applyResult(res){
    if (res.milestone) extra.textContent = res.milestone;
    if (res.rankUp){
      rankSay.textContent = res.rankUp;
      burst(rankName, ['⭐','✨','❤️'], 22, 'big');
    } else if (res.star){
      rankSay.textContent = starLine();
      burst(rankName, ['⭐'], 8);
    }
  }

  function castUlt(){
    S.pending = true;
    var res = addKisses(10);
    save();
    renderCount(); renderRank(); renderUlt();
    ultSay.textContent = 'Котик использует «Множественные тьмоки». Эксклюзивная атака, копировать нельзя';
    burst(btn, ['❤️','💋','❤️','😚'], 30, 'big');
    applyResult(res);
  }

  btn.addEventListener('click', function(){
    rollDay();
    var res = addKisses(1);
    if (!S.pending) S.charge = Math.min(CHARGE, S.charge + 1);
    save();
    renderCount(); renderRank(); renderUlt();
    applyResult(res);
    if (S.today === GOAL && dailyFormat() === 'plans') renderDaily();
    if (S.today === 67) burst(btn, ['6','7'], 16, 'digit');
    else burst(btn, ['❤️','💋','❤️'], S.today === GOAL ? 28 : 7);
    if (!reduce){ btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    if (!S.pending && S.charge >= CHARGE) setTimeout(castUlt, reduce ? 0 : 350);
  });

  function answer(kind){
    if (!S.pending) return;
    S.pending = false;
    S.charge = 0;
    S.returned += 10;
    save();
    renderRank(); renderUlt();
    if (kind === 'mimic'){
      ultSay.textContent = 'Мимик! Копировать было нельзя, но ты скопировала. Атака возвращена, теперь вы оба в тьмоках';
      burst(mimicBtn, ['❤️','💋','❤️','✨'], 26, 'big', 'both');
    } else {
      ultSay.textContent = 'Уно-реверс! Атака возвращена отправителю. Котик в тьмоках по уши';
      burst(unoBtn, ['🔄'], 4, 'big');
      burst(unoBtn, ['❤️','💋'], 20, '', 'down');
    }
  }
  mimicBtn.addEventListener('click', function(){ answer('mimic'); });
  unoBtn.addEventListener('click', function(){ answer('uno'); });

  renderCount();
  renderRank();
  renderUlt();
  if (S.pending) ultSay.textContent = 'Котик использовал «Множественные тьмоки». Ответишь?';
  if (S.total < 100 && !rankSay.textContent) rankSay.textContent = RANK_LINES['Воин'];
})();
