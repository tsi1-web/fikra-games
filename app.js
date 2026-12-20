/* فكرة تصنع فرقًا — الموقع الرئيسي */
(function () {
  'use strict';
  var CFG = window.FIKRA || {};
  var TONES = ['#2C7BC4', '#037F79', '#A11D21', '#004B88'];
  var $ = function (id) { return document.getElementById(id); };
  var noHover = window.matchMedia('(hover: none)').matches;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GAMES = [];

  // كل صورة إما مسار داخل الموقع (يبدأ بـ assets/) أو رقم ملف في Google Drive
  function img(id, w) {
    if (/^assets\//.test(id)) return id;
    return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + w;
  }
  // نسخ الصور المحفوظة داخل الموقع (احتياط إذا تعذّر Drive)
  function localOf(g) {
    var n = (CFG.LOCAL_FRAMES || {})[g.id], out = [];
    for (var i = 1; i <= (n || 0); i++) out.push('assets/frames/' + g.id + '_' + i + '.jpg');
    return out;
  }
  // الصور من لوحة التحكم أولًا (حتى تظهر الصور الجديدة التي ترفعها)، ثم النسخ المحلية، ثم صورة الفيديو
  function framesOf(g) {
    if (g.frames && g.frames.length) return g.frames;
    var loc = localOf(g);
    if (loc.length) return loc;
    return g.video ? [g.video] : [];
  }
  // إذا تعذّر تحميل صورة: نعيد المحاولة مرتين، ثم ننتقل إلى النسخة المحلية إن وُجدت
  function retry(im, id, w, fallback) {
    im.addEventListener('error', function () {
      if (/^assets\//.test(im.getAttribute('src') || '')) return;
      im._tries = (im._tries || 0) + 1;
      if (im._tries <= 2) {
        setTimeout(function () { im.src = img(id, w) + '&r=' + im._tries; }, 700 * im._tries);
      } else if (fallback) {
        im.src = fallback;
      }
    });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function addFrames(box, ids, w, before, locals) {
    locals = locals || [];
    ids.forEach(function (id, i) {
      var im = el('img', i === 0 ? 'on' : '');
      retry(im, id, w, locals[i] || locals[0]);
      im.src = img(id, w); im.alt = ''; im.decoding = 'async';
      box.insertBefore(im, before || null);
    });
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function copyText(text, ok) {
    var fb = function () {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var done = false;
      try { done = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      if (done) toast(ok); else window.prompt('انسخ النص التالي:', text);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(ok); }, fb);
    else fb();
  }

  /* ---------- البيانات ---------- */
  // البيانات: { games: [...], contact: {...} } — أو قائمة ألعاب فقط في النسخة الاحتياطية
  function fetchJson(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (d) {
      if (Array.isArray(d)) return { games: d, contact: {} };
      if (!d || !Array.isArray(d.games)) throw new Error('bad data');
      return { games: d.games, contact: d.contact || {} };
    });
  }
  function clean(d) {
    d.games = d.games.filter(function (g) { return g && g.id && g.visible !== false; });
    return d;
  }
  // نعرض فورًا آخر نسخة محفوظة في المتصفح (أو النسخة الاحتياطية)، ثم نحدّثها من لوحة التحكم عند وصولها
  var CACHE_KEY = 'fikra_data_v1';
  function cached() {
    try {
      var d = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (d && Array.isArray(d.games)) return Promise.resolve(clean({ games: d.games, contact: d.contact || {} }));
    } catch (e) {}
    return fetchJson(CFG.FALLBACK_URL).then(clean);
  }
  function fresh() {
    if (!CFG.API_URL) return Promise.reject();
    return fetchJson(CFG.API_URL).then(function (d) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) {}
      return clean(d);
    });
  }

  /* ---------- تواصل معنا ---------- */
  var ICONS = {
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/></svg>'
  };
  function handleUrl(v, base) {
    v = String(v).trim();
    if (/^https?:\/\//i.test(v)) return v;
    return base + v.replace(/^@/, '');
  }
  function renderContact(c) {
    c = c || {};
    var items = [];
    var digits = function (v) { return String(v).replace(/[^\d+]/g, ''); };
    if (c.email) items.push({ icon: 'mail', color: '#2C7BC4', label: 'البريد الإلكتروني', value: c.email, href: 'mailto:' + c.email });
    if (c.phone) items.push({ icon: 'phone', color: '#004B88', label: 'الهاتف', value: c.phone, href: 'tel:' + digits(c.phone) });
    if (c.whatsapp) items.push({ icon: 'chat', color: '#037F79', label: 'واتساب', value: c.whatsapp, href: 'https://wa.me/' + digits(c.whatsapp).replace(/^\+/, '').replace(/^0/, '966') });
    if (c.website) items.push({ icon: 'globe', color: '#2C7BC4', label: 'الموقع الإلكتروني', value: c.website.replace(/^https?:\/\//, ''), href: handleUrl(c.website, 'https://') });
    if (c.x) items.push({ icon: 'x', color: '#1C2A3A', label: 'منصة X', value: c.x, href: handleUrl(c.x, 'https://x.com/') });
    if (c.instagram) items.push({ icon: 'camera', color: '#A11D21', label: 'إنستغرام', value: c.instagram, href: handleUrl(c.instagram, 'https://instagram.com/') });
    if (c.youtube) items.push({ icon: 'play', color: '#A11D21', label: 'يوتيوب', value: c.youtube, href: handleUrl(c.youtube, 'https://youtube.com/') });
    if (!items.length) { $('contact').hidden = true; return; }
    if (c.note) $('contactNote').textContent = c.note;
    var list = $('contactList');
    list.innerHTML = '';
    items.forEach(function (it) {
      var li = el('li'), a = el('a');
      a.href = it.href;
      if (!/^(mailto|tel):/.test(it.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      var ic = el('span', 'c-icon'); ic.style.setProperty('--c', it.color); ic.innerHTML = ICONS[it.icon];
      var tx = el('span', 'c-txt');
      tx.appendChild(el('small', null, it.label));
      var b = el('b', null, it.value); b.dir = 'ltr'; b.style.textAlign = 'right';
      tx.appendChild(b);
      a.appendChild(ic); a.appendChild(tx); li.appendChild(a); list.appendChild(li);
    });
    $('contact').hidden = false;
  }

  /* ---------- الشعار المتحرك ---------- */
  // حركة هادئة دائمة تبدأ بعد تحميل أجزاء الشعار حتى تتحرك القطع معًا
  (function initLogo() {
    var box = $('logoAnim');
    if (!box) return;
    var parts = box.querySelectorAll('img'), left = parts.length, started = false;
    var go = function () { if (!started) { started = true; box.classList.add('play'); } };
    Array.prototype.forEach.call(parts, function (im) {
      if (im.complete) { if (--left === 0) go(); }
      else { im.addEventListener('load', function () { if (--left === 0) go(); }); im.addEventListener('error', go); }
    });
    setTimeout(go, 2500); // احتياط إذا تأخر التحميل
  })();

  /* ---------- جدار الشاشات في الأعلى ---------- */
  // يُبنى فورًا من الصور المحفوظة داخل الموقع، بدون انتظار بيانات Google (حتى لا تظهر شاشة زرقاء فارغة)
  function buildWall() {
    var ids = [];
    Object.keys(CFG.LOCAL_FRAMES || {}).forEach(function (id) { localOf({ id: id }).forEach(function (src) { ids.push(src); }); });
    if (!ids.length) return;
    // نوزع الصور على خمسة أعمدة، ونكرر كل عمود مرتين ليتحرك بلا انقطاع
    var plane = el('div', 'wall-plane'), COLS = 5;
    for (var c = 0; c < COLS; c++) {
      var col = el('div', 'wall-col'), list = [];
      for (var i = c; i < ids.length; i += COLS) list.push(ids[i]);
      if (!list.length) list = ids.slice(0, 1);
      while (list.length < 5) list = list.concat(list);
      list.concat(list).forEach(function (id) {
        var im = el('img'); retry(im, id, 640); im.src = img(id, 640); im.alt = ''; im.decoding = 'async';
        col.appendChild(im);
      });
      plane.appendChild(col);
    }
    $('wall').appendChild(plane);
  }


  /* ---------- بطاقات الألعاب ---------- */
  function show(shot, n) {
    var fr = shot.querySelectorAll('img');
    for (var i = 0; i < fr.length; i++) fr[i].classList.toggle('on', i === n);
  }
  function play(tile) {
    var shot = tile.querySelector('.tile-shot'), fr = shot.querySelectorAll('img');
    tile.classList.add('playing');
    if (fr.length < 2 || tile._t || reduced) return;
    var n = 0;
    tile._t = setInterval(function () { n = (n + 1) % fr.length; show(shot, n); }, 1100);
  }
  function stop(tile) {
    clearInterval(tile._t); tile._t = null;
    tile.classList.remove('playing');
    show(tile.querySelector('.tile-shot'), 0);
  }
  /* ---------- عدّاد اللعبة: كم مرة فُتحت وكم مرة لُعبت ---------- */
  var EYE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var PLAY = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  function num(n) { n = Number(n) || 0; return n >= 1000 ? (Math.round(n / 100) / 10) + 'k' : String(n); }
  function countEl(cls, icon, n, label) {
    var s = el('span', cls);
    s.innerHTML = icon;
    s.appendChild(el('b', null, num(n)));
    if (label) s.appendChild(document.createTextNode(' ' + label));
    return s;
  }
  // على البطاقة: شارة صغيرة بعدد مرات الفتح
  function tileCount(g) {
    if (!(g.views > 0)) return null;
    var s = countEl('tile-count', EYE, g.views);
    s.title = 'فُتحت ' + g.views + ' مرة';
    return s;
  }
  // في صفحة اللعبة: فُتحت + لُعبت
  function renderGameCounts(g) {
    var box = $('gCounts');
    box.innerHTML = '';
    if (g.views > 0) box.appendChild(countEl('g-count', EYE, g.views, 'مشاهدة'));
    if (g.plays > 0) box.appendChild(countEl('g-count', PLAY, g.plays, 'مرة لعب'));
    box.hidden = !box.childNodes.length;
  }

  function tile(g, i, small) {
    var a = el('a', 'tile');
    a.href = '/game/' + encodeURIComponent(g.id);
    a.style.setProperty('--tone', TONES[i % TONES.length]);
    var shot = el('div', 'tile-shot');
    addFrames(shot, framesOf(g), 960, null, localOf(g));
    shot.appendChild(el('span', 'tile-shade'));
    var chip = el('span', 'tile-chip');
    chip.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
    chip.appendChild(document.createTextNode(g.video ? 'شاهد الشرح' : 'افتح اللعبة'));
    shot.appendChild(chip);
    var cnt = tileCount(g);
    if (cnt) shot.appendChild(cnt);
    var cap = el('div', 'tile-cap');
    cap.appendChild(el('span', 'tile-bar'));
    cap.appendChild(el('h3', null, g.title));
    shot.appendChild(cap);
    a.appendChild(shot);
    if (g.desc && !small) a.appendChild(el('p', 'tile-desc', g.desc));
    if (!noHover) {
      a.addEventListener('mouseenter', function () { play(a); });
      a.addEventListener('mouseleave', function () { stop(a); });
      a.addEventListener('focus', function () { play(a); });
      a.addEventListener('blur', function () { stop(a); });
    }
    return a;
  }
  function renderGrid() {
    var grid = $('grid');
    grid.innerHTML = '';
    GAMES.forEach(function (g, i) { grid.appendChild(tile(g, i)); });
    if (noHover && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.intersectionRatio >= 0.7) play(e.target); else stop(e.target); });
      }, { threshold: [0, 0.7, 1] });
      grid.querySelectorAll('.tile').forEach(function (t) { io.observe(t); });
    }
  }

  /* ---------- صفحة اللعبة ---------- */
  var media = $('media'), pauseBtn = $('pauseBtn');
  var current = null, slideT = null, freshDone = false, pendingGame = false;

  function slideNext() {
    var fr = media.querySelectorAll('img');
    if (fr.length < 2) return;
    var i = 0;
    for (; i < fr.length; i++) if (fr[i].classList.contains('on')) break;
    fr[i % fr.length].classList.remove('on');
    fr[(i + 1) % fr.length].classList.add('on');
  }
  function startShow() {
    if (!slideT && !reduced && media.querySelectorAll('img').length > 1) slideT = setInterval(slideNext, 2800);
    pauseBtn.classList.toggle('active', !!slideT);
  }
  function stopShow() { clearInterval(slideT); slideT = null; pauseBtn.classList.remove('active'); }
  function playVideo() {
    if (!current || !/^[\w-]{20,80}$/.test(current.video || '')) return;
    stopShow();
    media.classList.add('video');
    var f = document.createElement('iframe');
    f.src = 'https://drive.google.com/file/d/' + encodeURIComponent(current.video) + '/preview';
    f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true;
    f.title = 'فيديو شرح ' + current.title;
    media.appendChild(f);
  }

  // البوستر: من لوحة التحكم أولًا (رابط https أو رقم ملف في Drive)، ثم النسخة المحفوظة داخل الموقع
  function posterOf(g) {
    var local = (CFG.LOCAL_POSTERS || {})[g.id] || '';
    var p = String(g.poster || '').trim();
    if (/^https:\/\//i.test(p)) return { src: p, local: local };
    if (/^[\w-]{20,80}$/.test(p)) return { src: img(p, 1600), local: local };
    if (local) return { src: local, local: '' };
    return null;
  }
  function renderPoster(g) {
    var p = posterOf(g), box = $('poster');
    if (!p) { box.hidden = true; return; }
    var im = $('posterImg');
    im.onerror = function () { if (p.local && im.getAttribute('src') !== p.local) im.src = p.local; else box.hidden = true; };
    im.src = p.src;
    im.alt = 'بوستر شرح طريقة لعب ' + g.title;
    setPoster(false);
    box.hidden = false;
  }
  // فتح البوستر وإغلاقه: يظهر جزؤه العلوي فقط، وزر «عرض البوستر كاملًا» يفتحه
  function setPoster(open) {
    var box = $('poster'), frame = $('posterFrame');
    box.classList.toggle('open', open);
    frame.style.maxHeight = open ? (frame.scrollHeight + 'px') : '';
    $('posterToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    $('posterToggleText').textContent = open ? 'إخفاء البوستر' : 'عرض البوستر كاملًا';
  }
  $('posterToggle').addEventListener('click', function () {
    var open = !$('poster').classList.contains('open');
    setPoster(open);
    if (!open) $('poster').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });
  $('posterImg').addEventListener('load', function () {
    if ($('poster').classList.contains('open')) $('posterFrame').style.maxHeight = $('posterFrame').scrollHeight + 'px';
  });

  var stepEls = Array.prototype.slice.call(document.querySelectorAll('#game .steps li'));
  var stepText = stepEls.map(function (li) { return li.textContent; });
  function openGame(id) {
    var g = GAMES.find(function (x) { return x.id === id; });
    if (!g) {
      // لعبة جديدة قد لا تكون في النسخة المحفوظة بعد: ننتظر البيانات الجديدة قبل الرجوع للرئيسية
      if (!freshDone) { pendingGame = true; return; }
      history.replaceState(null, '', '/'); showHome(); return;
    }
    current = g;
    document.title = g.title + ' | فكرة تصنع فرقًا';
    $('gTitle').textContent = g.title;
    $('gDesc').textContent = g.desc || '';
    $('gDesc').hidden = !g.desc;
    renderGameCounts(g);
    // خطوات اللعب: خاصة باللعبة إن كُتبت لها في الإعدادات، وإلا الخطوات العامة
    stepEls.forEach(function (li, i) { li.textContent = (g.steps && g.steps[i]) || stepText[i]; });
    // زر اللعب يظهر فقط إذا كان للعبة رابط https صحيح
    var okUrl = /^https:\/\/[^\s<>"'`]+$/i.test(g.url || '');
    // اللعبة المستضافة عندنا تُفتح من موقعنا لتحفظ بيانات المعلم. إذا وُضع رابط آخر في لوحة التحكم يُستخدم هو
    var own = (CFG.LOCAL_PLAY || {})[g.id];
    var playUrl = own && /^https:\/\/edu-hub-mu-ten\.vercel\.app\//i.test(g.url || '') ? location.origin + own : g.url;
    $('gPlay').hidden = !okUrl;
    $('gPlay').href = okUrl ? playUrl : '#';
    // أزرار الفيديو تظهر فقط إذا كان للعبة فيديو
    media.classList.toggle('no-video', !/^[\w-]{20,80}$/.test(g.video || ''));
    stopShow();
    media.classList.remove('video');
    media.querySelectorAll('img, iframe').forEach(function (n) { n.remove(); });
    addFrames(media, framesOf(g), 1280, media.firstChild, localOf(g));
    startShow();
    renderPoster(g);
    var more = $('more');
    more.innerHTML = '';
    GAMES.filter(function (x) { return x.id !== g.id; }).slice(0, 4)
      .forEach(function (x) { more.appendChild(tile(x, GAMES.indexOf(x), true)); });
    $('home').hidden = true;
    $('game').hidden = false;
    window.scrollTo(0, 0);
    hit(g.id, 'view');
  }
  function showHome() {
    stopShow();
    media.querySelectorAll('iframe').forEach(function (n) { n.remove(); });
    current = null;
    document.title = 'فكرة تصنع فرقًا | ألعاب تعليمية صفية';
    $('game').hidden = true;
    $('home').hidden = false;
  }

  // روابط نظيفة: / للرئيسية و /game/<id> للعبة
  // الروابط القديمة (#/game/<id> و #/) تتحول تلقائيًا للشكل الجديد
  function route() {
    var old = location.hash.match(/^#\/game\/(.+)$/);
    if (old) history.replaceState(null, '', '/game/' + old[1]);
    else if (location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '/');
    var m = location.pathname.match(/^\/game\/([^\/]+)\/?$/);
    if (m) openGame(decodeURIComponent(m[1]));
    else {
      var wasGame = !$('game').hidden;
      showHome();
      if (location.hash === '#games') $('games').scrollIntoView();
      else if (wasGame) window.scrollTo(0, 0);
    }
  }

  /* ---------- العدّادات: فتح اللعبة والضغط على «ابدأ اللعب» ---------- */
  var API_BASE = String(CFG.API_URL || '').split('?')[0];
  // كل زائر يُحسب مرة واحدة في اليوم لكل لعبة ولكل نوع
  function hit(id, type) {
    if (!API_BASE || !id) return;
    var key = 'fikra_hit:' + type + ':' + id + ':' + new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
    try {
      fetch(API_BASE + '?api=hit&g=' + encodeURIComponent(id) + '&t=' + type, { mode: 'no-cors', keepalive: true, cache: 'no-store' }).catch(function () {});
    } catch (e) {}
  }
  $('gPlay').addEventListener('click', function () { if (current) hit(current.id, 'play'); });

  /* ---------- اقترح لعبة ---------- */
  (function suggestForm() {
    var form = $('suggestForm');
    if (!form) return;
    var shownAt = Date.now(), msg = $('sMsg'), btn = $('sBtn');
    function say(text, ok) { msg.textContent = text; msg.className = 's-msg ' + (ok ? 'ok' : 'err'); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = $('sText').value.trim();
      if (text.length < 5) { say('اكتب اقتراحك (5 أحرف على الأقل).', false); $('sText').focus(); return; }
      if (!API_BASE) { say('الإرسال غير متاح الآن.', false); return; }
      btn.disabled = true; say('جارٍ الإرسال…', true);
      var data = {
        type: 'suggest', text: text,
        name: $('sName').value, school: $('sSchool').value, contact: $('sContact').value,
        website: $('sWebsite').value, elapsed: Date.now() - shownAt
      };
      // نص عادي حتى لا يحتاج المتصفح طلب إذن مسبق (CORS)
      fetch(API_BASE, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            form.reset();
            say('وصل اقتراحك، شكرًا لك!', true);
            setTimeout(function () { btn.disabled = false; }, 30000); // منع الإرسال المتكرر
          } else {
            say((res && res.error) || 'تعذّر الإرسال. حاول مرة أخرى.', false);
            btn.disabled = false;
          }
        })
        .catch(function () { say('تعذّر الإرسال. تحقق من الاتصال وحاول مرة أخرى.', false); btn.disabled = false; });
    });
  })();

  pauseBtn.addEventListener('click', function () { slideT ? stopShow() : startShow(); });
  $('bigPlay').addEventListener('click', playVideo);
  $('soundBtn').addEventListener('click', playVideo);

  function gameUrl() { return location.origin + '/game/' + encodeURIComponent(current.id); }
  $('shareBtn').addEventListener('click', function () {
    if (!current) return;
    var url = gameUrl(), text = 'لعبة «' + current.title + '» من منصة فكرة تصنع فرقًا';
    if (navigator.share) {
      navigator.share({ title: current.title, text: text, url: url }).catch(function (e) {
        if (e && e.name !== 'AbortError') copyText(url, 'تم نسخ رابط اللعبة');
      });
    } else copyText(url, 'تم نسخ رابط اللعبة');
  });
  $('embedBtn').addEventListener('click', function () {
    if (!current) return;
    copyText('<iframe src="' + gameUrl() + '" width="100%" height="720" style="border:0" allowfullscreen></iframe>', 'تم نسخ كود التضمين');
  });

  // التنقل داخل الموقع بدون إعادة تحميل الصفحة
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.origin !== location.origin) return;
    if (a.pathname !== '/' && !/^\/game\/[^\/]+\/?$/.test(a.pathname)) return;
    e.preventDefault();
    var to = a.pathname + a.hash;
    if (to !== location.pathname + location.hash) history.pushState(null, '', to);
    route();
  });
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);

  buildWall();

  var shown = '';
  function apply(data) {
    var sig = JSON.stringify(data);
    if (sig === shown) return; // لا تغيير: لا نعيد الرسم
    var first = !shown;
    shown = sig;
    // ألعاب من ملف الإعدادات. إذا أُضيفت اللعبة نفسها من لوحة التحكم نكتفي بنسخة اللوحة
    GAMES = data.games.concat((CFG.EXTRA_GAMES || []).filter(function (x) {
      return !data.games.some(function (g) { return g.id === x.id || g.url === x.url || String(g.title).trim() === x.title; });
    }));
    renderContact(data.contact);
    $('state').hidden = !!GAMES.length;
    if (!GAMES.length) $('state').textContent = 'لا توجد ألعاب منشورة حاليًا.';
    renderGrid();
    // أول مرة نفتح الصفحة المطلوبة، وبعدها نحدّث صفحة اللعبة إذا كانت مفتوحة أو تنتظر البيانات الجديدة
    if (first || current || pendingGame) { pendingGame = false; route(); }
  }
  function settle() {
    freshDone = true;
    if (pendingGame) { pendingGame = false; route(); }
  }
  var fast = cached().then(apply).catch(function () {});
  fresh().then(function (d) { return fast.then(function () { freshDone = true; apply(d); settle(); }); }).catch(function () {
    fast.then(function () {
      settle();
      if (shown) return;
      $('state').hidden = false;
      $('state').textContent = 'تعذّر تحميل الألعاب. تحقق من الاتصال ثم حدّث الصفحة.';
    });
  });
})();
