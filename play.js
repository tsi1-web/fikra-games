/* «فخ الألوان» — لعبة زر «العب معنا»
   اضغط لون الكتابة لا الكلمة. 10 كلمات، كل خطأ = +1 ثانية، والأقل وقتًا يتصدر. */
(function () {
  'use strict';
  var CFG = window.FIKRA || {};
  var API = String(CFG.API_URL || '').split('?')[0];
  var ROUNDS = 10, PENALTY = 1000;
  var COLORS = [
    { name: 'أحمر', hex: '#F0443A' },
    { name: 'أزرق', hex: '#3B82F6' },
    { name: 'أخضر', hex: '#22B35E' },
    { name: 'أصفر', hex: '#FACC15' }
  ];
  var KEY_PLAYER = 'fikra_cg_player', KEY_BEST = 'fikra_cg_best', KEY_MUTE = 'fikra_cg_mute';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // نفس تقريب الخادم بالضبط حتى يتطابق الوقت المعروض مع الصدارة
  function fmt(ms) { return (Math.round(ms / 10) / 100).toFixed(2); }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  var box = $('cg'), fab = $('playFab');
  if (!box || !fab) return;

  /* ---------- الأصوات (بدون ملفات) ---------- */
  var actx = null, muted = get(KEY_MUTE) === '1';
  function tone(freq, dur, type, vol) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  var sfx = {
    tick: function () { tone(660, 0.12, 'sine'); },
    go: function () { tone(990, 0.25, 'triangle', 0.16); },
    ok: function () { tone(880, 0.08, 'sine', 0.09); },
    bad: function () { tone(150, 0.25, 'sawtooth', 0.1); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.18, 'triangle', 0.13); }, i * 110); }); }
  };
  function paintMute() {
    $('cgMute').setAttribute('aria-pressed', muted ? 'true' : 'false');
    $('cgMute').setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
    $('cgMute').classList.toggle('off', muted);
  }
  $('cgMute').addEventListener('click', function () { muted = !muted; set(KEY_MUTE, muted ? '1' : '0'); paintMute(); });
  paintMute();

  /* ---------- الشاشات ---------- */
  var screens = ['cgIntro', 'cgPlay', 'cgResult', 'cgBoard'];
  function show(id) {
    screens.forEach(function (s) { $(s).hidden = s !== id; });
    var f = $(id).querySelector('[data-focus]');
    if (f) setTimeout(function () { f.focus(); }, 30);
  }

  var lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add('cg-open');
    var p = player();
    $('cgName').value = p.name || '';
    $('cgSchool').value = p.school || '';
    paintBest();
    show('cgIntro');
    // على الجوال لا نفتح لوحة المفاتيح تلقائيًا
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (!$('cgName').value && !touch) $('cgName').focus();
  }
  function close() {
    stopGame();
    box.hidden = true;
    document.body.classList.remove('cg-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  fab.addEventListener('click', open);

  /* ---------- تنبيه «لا تنسَ تشاركنا»: مرة واحدة لكل زائر ---------- */
  (function tip() {
    var t = $('pfTip'), KEY_TIP = 'fikra_cg_tip';
    if (!t || get(KEY_TIP)) return;
    var timer = setTimeout(function () {
      if (!box.hidden || get(KEY_TIP)) return;
      set(KEY_TIP, '1');
      t.hidden = false;
      timer = setTimeout(hide, 15000); // يختفي وحده بعد 15 ثانية
    }, 6000);
    function hide() {
      clearTimeout(timer);
      set(KEY_TIP, '1');
      if (t.hidden) return;
      t.classList.add('out');
      setTimeout(function () { t.hidden = true; }, reduced ? 0 : 260);
    }
    $('pfTipX').addEventListener('click', hide);
    $('pfTipGo').addEventListener('click', function () { hide(); open(); });
    fab.addEventListener('click', hide);
  })();
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  box.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    // أثناء اللعب: الأرقام 1-4 تختار الألوان
    if (!$('cgPlay').hidden && running && /^[1-4]$/.test(e.key)) pick(Number(e.key) - 1);
  });

  function player() { try { return JSON.parse(get(KEY_PLAYER) || '{}'); } catch (e) { return {}; } }
  function paintBest() {
    var b = Number(get(KEY_BEST) || 0);
    $('cgMyBest').hidden = !b;
    $('cgMyBestVal').textContent = b ? fmt(b) : '';
  }

  /* ---------- البداية ---------- */
  $('cgForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('cgName').value.trim().replace(/\s+/g, ' ');
    var school = $('cgSchool').value.trim().replace(/\s+/g, ' ');
    var msg = $('cgFormMsg');
    if (name.length < 2) { msg.textContent = 'اكتب اسمك.'; $('cgName').focus(); return; }
    if (school.length < 2) { msg.textContent = 'اكتب اسم المجمع.'; $('cgSchool').focus(); return; }
    msg.textContent = '';
    set(KEY_PLAYER, JSON.stringify({ name: name, school: school }));
    startGame();
  });
  $('cgShowBoard').addEventListener('click', function () { openBoard(); });
  $('cgAgain').addEventListener('click', function () { startGame(); });
  $('cgResBoard').addEventListener('click', function () { openBoard(); });
  $('cgBoardBack').addEventListener('click', function () { show(lastResult ? 'cgResult' : 'cgIntro'); });

  /* ---------- اللعب ---------- */
  var running = false, round = 0, mistakes = 0, t0 = 0, raf = 0, word = null, ink = -1, token = '', countT = [], lastResult = null;

  function buildButtons() {
    var wrap = $('cgBtns');
    wrap.innerHTML = '';
    COLORS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cg-btn';
      b.style.setProperty('--c', c.hex);
      b.setAttribute('aria-label', c.name + ' (' + (i + 1) + ')');
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); pick(i); });
      b.addEventListener('click', function (e) { if (e.detail === 0) pick(i); }); // لوحة المفاتيح
      wrap.appendChild(b);
    });
  }
  buildButtons();

  function nextWord() {
    var w, k;
    do { w = Math.floor(Math.random() * COLORS.length); } while (word !== null && w === word && Math.random() < 0.7);
    do { k = Math.floor(Math.random() * COLORS.length); } while (k === w || k === ink);
    word = w; ink = k;
    var el = $('cgWord');
    el.textContent = COLORS[w].name;
    el.style.color = COLORS[k].hex;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    $('cgRound').textContent = (round + 1) + ' من ' + ROUNDS;
    $('cgBar').style.width = (round / ROUNDS * 100) + '%';
  }

  function elapsed() { return performance.now() - t0 + mistakes * PENALTY; }
  function loop() {
    $('cgTimer').textContent = fmt(elapsed());
    // مقارنة تقريبية مع أفضل وقت سابق حسب نسبة التقدم
    var b = Number(get(KEY_BEST) || 0);
    if (b && round > 0) {
      var ghost = $('cgGhost'), ahead = b * (round / ROUNDS) - elapsed();
      ghost.hidden = false;
      ghost.textContent = ahead >= 0 ? 'أسرع من أفضل وقت لك بـ ' + fmt(ahead) + ' ث' : 'أبطأ من أفضل وقت لك بـ ' + fmt(-ahead) + ' ث';
      ghost.classList.toggle('behind', ahead < 0);
    }
    raf = requestAnimationFrame(loop);
  }

  function startGame() {
    stopGame();
    round = 0; mistakes = 0; word = null; ink = -1; token = ''; lastResult = null;
    $('cgTimer').textContent = '0.00';
    $('cgMist').textContent = '0';
    $('cgGhost').hidden = true;
    $('cgBar').style.width = '0%';
    $('cgWord').textContent = '';
    $('cgBtns').classList.add('locked');
    show('cgPlay');
    // رقم الجولة من الخادم (يمنع إرسال نتائج مزيفة)
    if (API) {
      fetch(API + '?api=start', { cache: 'no-store' }).then(function (r) { return r.json(); })
        .then(function (d) { token = (d && d.token) || ''; }).catch(function () {});
    }
    var cd = $('cgCount');
    cd.hidden = false;
    [3, 2, 1].forEach(function (n, i) {
      countT.push(setTimeout(function () { cd.textContent = n; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); sfx.tick(); }, i * 700));
    });
    countT.push(setTimeout(function () {
      cd.textContent = 'انطلق!'; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); sfx.go();
    }, 2100));
    countT.push(setTimeout(function () {
      cd.hidden = true;
      running = true;
      $('cgBtns').classList.remove('locked');
      t0 = performance.now();
      nextWord();
      loop();
    }, 2600));
  }

  function stopGame() {
    running = false;
    cancelAnimationFrame(raf);
    countT.forEach(clearTimeout); countT = [];
    $('cgCount').hidden = true;
  }

  function pick(i) {
    if (!running) return;
    if (i === ink) {
      sfx.ok();
      round++;
      if (round >= ROUNDS) return finish();
      nextWord();
    } else {
      sfx.bad();
      mistakes++;
      $('cgMist').textContent = mistakes;
      var card = $('cgStage');
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      var f = $('cgFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
      if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
    }
  }

  /* ---------- النهاية ---------- */
  function finish() {
    var total = Math.round(elapsed());
    stopGame();
    $('cgBar').style.width = '100%';
    var prev = Number(get(KEY_BEST) || 0);
    var localBest = !prev || total < prev;
    if (localBest) set(KEY_BEST, String(total));
    lastResult = { ms: total, mistakes: mistakes };

    $('cgResTime').textContent = fmt(total);
    $('cgResMist').textContent = !mistakes ? 'بدون أخطاء 👏'
      : mistakes === 1 ? 'خطأ واحد، أُضيفت ثانية لوقتك'
      : mistakes + ' أخطاء، أُضيفت ' + mistakes + ' ثوانٍ لوقتك';
    $('cgResRank').textContent = 'جارٍ حفظ نتيجتك…';
    $('cgResRank').className = 'cg-rank';
    $('cgResBest').textContent = localBest && prev ? 'رقم قياسي جديد لك! 🎉' : (prev ? 'أفضل وقت لك: ' + fmt(Math.min(prev, total)) + ' ث' : '');
    show('cgResult');
    sfx.win();
    if (localBest) confetti();
    save(total, mistakes);
  }

  function save(ms, mist) {
    var p = player();
    if (!API) { $('cgResRank').textContent = 'الحفظ غير متاح الآن.'; return; }
    var send = function () {
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ type: 'score', name: p.name, school: p.school, ms: ms, mistakes: mist, token: token }) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var el = $('cgResRank');
          if (!res || !res.ok) { el.textContent = (res && res.error) || 'تعذّر حفظ النتيجة.'; el.classList.add('err'); return; }
          board = res.board || board;
          var medal = res.rank === 1 ? '🥇 ' : res.rank === 2 ? '🥈 ' : res.rank === 3 ? '🥉 ' : '';
          el.innerHTML = medal + 'ترتيبك <b>' + res.rank + '</b> من <b>' + (res.board ? res.board.players : res.rank) + '</b> معلمًا ومعلمة';
          if (res.rank && res.rank <= 3) { el.classList.add('top'); if (!reduced) confetti(); }
          if (res.best) { set(KEY_BEST, String(Math.round(res.best * 1000))); }
        })
        .catch(function () { var el = $('cgResRank'); el.textContent = 'تعذّر حفظ النتيجة. تحقق من الاتصال.'; el.classList.add('err'); });
    };
    // ننتظر رقم الجولة إذا تأخر وصوله
    if (token) send();
    else setTimeout(send, 1200);
  }

  /* ---------- الصدارة ---------- */
  var board = null;
  function openBoard() {
    show('cgBoard');
    renderBoard(board);
    if (!API) return;
    $('cgBoardMsg').textContent = board ? '' : 'جارٍ التحميل…';
    fetch(API + '?api=board', { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (d) { board = d; $('cgBoardMsg').textContent = ''; renderBoard(d); })
      .catch(function () { if (!board) $('cgBoardMsg').textContent = 'تعذّر تحميل الصدارة.'; });
  }
  function renderBoard(d) {
    var list = $('cgList');
    list.innerHTML = '';
    if (!d) return;
    $('cgPlayers').textContent = d.players || 0;
    $('cgPlays').textContent = d.plays || 0;
    if (!d.top || !d.top.length) { $('cgBoardMsg').textContent = 'لا أحد في الصدارة بعد. كن الأول!'; return; }
    var p = player(), mine = (p.name || '') + '|' + (p.school || '');
    d.top.forEach(function (r, i) {
      var li = document.createElement('li');
      if (i < 3) li.className = 'm' + (i + 1);
      if ((r.n + '|' + r.s) === mine) li.classList.add('me');
      li.innerHTML = '<span class="r">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1)) + '</span>' +
        '<span class="who"><b>' + esc(r.n) + '</b><small>' + esc(r.s) + '</small></span>' +
        '<span class="t">' + Number(r.t).toFixed(2) + '<small> ث</small></span>';
      li.title = 'لعب ' + r.p + (r.p === 1 ? ' مرة' : ' مرات');
      list.appendChild(li);
    });
  }

  /* ---------- قصاصات الاحتفال ---------- */
  function confetti() {
    if (reduced) return;
    var layer = $('cgConfetti');
    var cols = ['#F0443A', '#3B82F6', '#22B35E', '#FACC15', '#ffffff'];
    for (var i = 0; i < 70; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = cols[i % cols.length];
      s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      s.style.animationDelay = (Math.random() * 0.3) + 's';
      s.style.animationDuration = (1.4 + Math.random() * 1.2) + 's';
      layer.appendChild(s);
    }
    setTimeout(function () { layer.innerHTML = ''; }, 3200);
  }
})();
