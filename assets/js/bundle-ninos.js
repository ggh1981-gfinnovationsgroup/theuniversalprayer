/* =====================================================
   bundle-ninos.js — PAQUETE GENERADO, NO EDITAR A MANO.
   Generado por tools/build-bundles.js desde: tts-wake-lock.js, ninos.js, menu.js, share.js, font-size.js.
   Los archivos fuente viven en assets/js/ y son el origen de este
   paquete; vuelve a correr la herramienta tras cambiarlos.
   ===================================================== */

/* ── tts-wake-lock.js ── */
/**
 * tts-wake-lock.js — Wake Lock + Speech Synthesis keep-alive for The Universal Prayer
 *
 * Prevents the device from going to standby/sleep while TTS is playing.
 * Uses the Screen Wake Lock API (supported on Chrome Android, Safari 16.4+).
 * Falls back gracefully on unsupported browsers.
 *
 * Usage:
 *   tupTTS.acquire()   — call when TTS starts
 *   tupTTS.release()   — call when TTS stops/finishes
 */
(function () {
  'use strict';

  var _lock = null;
  var _active = false;

  async function acquire() {
    _active = true;
    if (!('wakeLock' in navigator)) return;
    try {
      _lock = await navigator.wakeLock.request('screen');
    } catch (e) {
      // Not supported or permission denied — silently continue
    }
  }

  function release() {
    _active = false;
    if (_lock) {
      _lock.release().catch(function () {});
      _lock = null;
    }
  }

  // When the tab becomes visible again (user returns from another app or
  // unlocks the screen), re-acquire the lock and resume speech if paused.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (_active) {
      acquire();
      // Some browsers pause speechSynthesis on visibility loss; resume it.
      if (window.speechSynthesis && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  });

  window.tupTTS = { acquire: acquire, release: release };
})();
;

/* ── ninos.js ── */
(function() {
  'use strict';
  const LANG_KEY = 'tup_lang';
  const STAR_KEY = 'ninosStarsWeek';
  const WEEK_KEY = 'ninosStarsWeekId';
  const READ_KEY = 'ninosCuentosRead';
  const AMBIENT_KEY = 'ninosAmbientOn';
  let lang = localStorage.getItem(LANG_KEY) || 'es';
  let cuentos = [];
  let currentCuento = null;
  let ttsSpeaking = false;
  let ttsRunId = 0;
  let readFilter = 'all';
  let searchQuery = '';
  let ambientOn = localStorage.getItem(AMBIENT_KEY) !== '0';
  let ambientCtx = null;
  let ambientGain = null;
  let ambientSource = null;

  const STARS = [
    { id: 'gracias', es: 'Decir «gracias, Dios» al despertar', en: 'Say "thank you, God" when you wake up' },
    { id: 'ayuda', es: 'Ayudar en casa sin que me lo pidan', en: 'Help at home without being asked' },
    { id: 'amable', es: 'Ser amable con un hermano, amigo o compañero', en: 'Be kind to a sibling, friend, or classmate' },
    { id: 'angel', es: 'Rezar el Ángel de la Guarda', en: 'Pray the Guardian Angel prayer' },
    { id: 'compartir', es: 'Compartir algo (juguete, snack, tiempo)', en: 'Share something (toy, snack, time)' },
    { id: 'abrazo', es: 'Decir «te quiero» a mamá, papá o quien me cuida', en: 'Say "I love you" to mom, dad, or whoever cares for me' },
    { id: 'misa', es: 'Ir a Misa con la familia (o rezar si no puedo ir)', en: 'Go to Mass with family (or pray if I cannot go)' },
    { id: 'cuento', es: 'Contar un cuento de santo a alguien', en: 'Tell a saint story to someone' },
  ];

  function weekId() {
    const d = new Date();
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
    return d.getFullYear() + '-W' + week;
  }

  function loadStars() {
    const current = weekId();
    if (localStorage.getItem(WEEK_KEY) !== current) {
      localStorage.setItem(WEEK_KEY, current);
      localStorage.setItem(STAR_KEY, '[]');
      return new Set();
    }
    try { return new Set(JSON.parse(localStorage.getItem(STAR_KEY) || '[]')); }
    catch (_) { return new Set(); }
  }

  function saveStars(done) {
    localStorage.setItem(STAR_KEY, JSON.stringify([...done]));
    localStorage.setItem(WEEK_KEY, weekId());
  }

  let doneStars = loadStars();

  function loadRead() {
    try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); }
    catch (_) { return new Set(); }
  }

  function saveRead(read) {
    localStorage.setItem(READ_KEY, JSON.stringify([...read]));
  }

  let readCuentos = loadRead();

  function toggleRead(id, checked) {
    if (checked) readCuentos.add(id); else readCuentos.delete(id);
    saveRead(readCuentos);
    updateReadCount();
    syncReadUi(id);
  }

  function syncReadUi(id) {
    const isRead = readCuentos.has(id);
    document.querySelectorAll('.ninos-cuento-card[data-id="' + id + '"]').forEach(card => {
      card.classList.toggle('is-read', isRead);
      const cb = card.querySelector('.ninos-read-check input');
      if (cb) cb.checked = isRead;
    });
    const modalCb = document.getElementById('ninosModalRead');
    if (modalCb && currentCuento && currentCuento.id === id) modalCb.checked = isRead;
  }

  function updateReadCount() {
    const countEl = document.getElementById('ninosReadCount');
    if (countEl) countEl.textContent = readCuentos.size + ' / ' + cuentos.length;
  }

  function updateAmbientBtn() {
    const btn = document.getElementById('ninosModalAmbient');
    if (!btn) return;
    btn.classList.toggle('is-on', ambientOn);
    btn.textContent = ambientOn
      ? (lang === 'en' ? '🔊 Night sounds on' : '🔊 Sonido noche ON')
      : (lang === 'en' ? '🔇 Night sounds off' : '🔇 Sonido noche OFF');
  }

  function ensureAmbientInModal() {
    const modalOpen = document.getElementById('ninosModal')?.classList.contains('is-open');
    if (!modalOpen) return;
    if (ambientOn) {
      startAmbient();
      ambientCtx?.resume?.().catch(() => {});
    } else {
      stopAmbient();
    }
  }

  function startAmbient() {
    if (!ambientOn || ambientCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ambientCtx = new Ctx();
    const sr = ambientCtx.sampleRate;
    const len = sr * 2;
    const buf = ambientCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      ch[i] = last * 3.2;
    }
    ambientSource = ambientCtx.createBufferSource();
    ambientSource.buffer = buf;
    ambientSource.loop = true;
    const filter = ambientCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    ambientGain = ambientCtx.createGain();
    ambientGain.gain.value = 0;
    ambientSource.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(ambientCtx.destination);
    ambientSource.start();
    ambientGain.gain.linearRampToValueAtTime(0.055, ambientCtx.currentTime + 2.5);
  }

  function stopAmbient() {
    if (!ambientCtx) return;
    const ctx = ambientCtx;
    const gain = ambientGain;
    const src = ambientSource;
    ambientCtx = null;
    ambientGain = null;
    ambientSource = null;
    if (gain) {
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    }
    setTimeout(() => {
      try { src?.stop(); } catch (_) {}
      ctx.close().catch(() => {});
    }, 1300);
  }

  function toggleAmbient() {
    ambientOn = !ambientOn;
    localStorage.setItem(AMBIENT_KEY, ambientOn ? '1' : '0');
    updateAmbientBtn();
    ensureAmbientInModal();
  }

  function applyLang(l) {
    lang = l;
    localStorage.setItem(LANG_KEY, l);
    document.documentElement.lang = l === 'en' ? 'en' : 'es';
    const label = document.getElementById('langLabel');
    if (label) label.textContent = l === 'en' ? 'ES' : 'EN';
    document.querySelectorAll('[data-lang]').forEach(el => {
      el.style.display = el.dataset.lang === l ? '' : 'none';
    });
    renderCuentos();
    renderStars();
    if (currentCuento) openCuento(currentCuento, false);
    updateTtsBtn();
    updateFilterLabels();
    updateSearchPlaceholder();
    updateAmbientBtn();
  }

  function normalizeText(v) {
    return (v || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function updateSearchPlaceholder() {
    const input = document.getElementById('ninosSearch');
    if (!input) return;
    input.placeholder = lang === 'en'
      ? (input.dataset.placeholderEn || 'Search story or saint...')
      : (input.dataset.placeholderEs || 'Buscar cuento o santo...');
  }

  function updateFilterLabels() {
    document.querySelectorAll('[data-read-filter]').forEach(btn => {
      const f = btn.dataset.readFilter;
      btn.classList.toggle('is-active', f === readFilter);
      if (f === 'all') btn.textContent = lang === 'en' ? 'All' : 'Todos';
      else btn.textContent = lang === 'en' ? 'Not read yet' : 'Sin leer';
    });
  }

  function renderStars() {
    const list = document.getElementById('ninosStarList');
    if (!list) return;
    list.innerHTML = '';
    STARS.forEach(s => {
      const row = document.createElement('div');
      row.className = 'ninos-star-item' + (doneStars.has(s.id) ? ' is-done' : '');
      row.innerHTML =
        '<label class="ninos-star-check">' +
          '<input type="checkbox"' + (doneStars.has(s.id) ? ' checked' : '') + ' />' +
          '<span class="ninos-star-box">★</span>' +
        '</label>' +
        '<span class="ninos-star-label">' + (lang === 'en' ? s.en : s.es) + '</span>';
      const cb = row.querySelector('input');
      cb.addEventListener('change', () => {
        if (cb.checked) doneStars.add(s.id); else doneStars.delete(s.id);
        row.classList.toggle('is-done', cb.checked);
        saveStars(doneStars);
        updateStarCount();
      });
      list.appendChild(row);
    });
    updateStarCount();
  }

  function updateStarCount() {
    const countEl = document.getElementById('ninosStarsCount');
    if (countEl) countEl.textContent = doneStars.size + ' / ' + STARS.length + ' ★';
  }

  function renderCuentos() {
    const grid = document.getElementById('ninosCuentosGrid');
    if (!grid || !cuentos.length) return;
    grid.innerHTML = '';
    const baseList = readFilter === 'unread'
      ? cuentos.filter(c => !readCuentos.has(c.id))
      : cuentos;
    const query = normalizeText(searchQuery.trim());
    const list = !query
      ? baseList
      : baseList.filter(c => {
          const bag = [
            c.id,
            c.saintId,
            c.title?.es,
            c.title?.en,
            c.hook?.es,
            c.hook?.en,
            c.moral?.es,
            c.moral?.en,
          ].map(normalizeText).join(' ');
          return bag.includes(query);
        });
    if (!list.length) {
      grid.innerHTML = '<p class="ninos-cuentos-sub">' +
        (query
          ? (lang === 'en' ? 'No stories found for that search.' : 'No se encontraron cuentos para esa búsqueda.')
          : (lang === 'en' ? 'You read all the stories! 🎉' : '¡Leíste todos los cuentos! 🎉')) + '</p>';
      updateReadCount();
      return;
    }
    list.forEach(c => {
      const card = document.createElement('article');
      card.className = 'ninos-cuento-card' + (readCuentos.has(c.id) ? ' is-read' : '');
      card.dataset.id = c.id;
      if (c.accent) card.style.borderColor = c.accent + '33';
      card.innerHTML =
        '<div class="ninos-cuento-top">' +
          '<img class="ninos-cuento-icon" src="' + c.icon + '" alt="" />' +
          '<h3 class="ninos-cuento-title">' + c.title[lang] + '</h3>' +
        '</div>' +
        '<p class="ninos-cuento-hook">' + c.hook[lang] + '</p>' +
        (c.readMin ? '<span class="ninos-cuento-time">🌙 ~' + c.readMin + ' ' + (lang === 'en' ? 'min' : 'min') + '</span>' : '') +
        '<div class="ninos-cuento-foot">' +
          '<label class="ninos-read-check" title="' + (lang === 'en' ? 'Mark as read' : 'Marcar como leído') + '">' +
            '<input type="checkbox"' + (readCuentos.has(c.id) ? ' checked' : '') + ' />' +
            '<span class="ninos-read-box">✓</span>' +
            '<span class="ninos-read-label">' + (lang === 'en' ? 'I read it' : 'Ya lo leí') + '</span>' +
          '</label>' +
          '<button type="button" class="ninos-cuento-open">' + (lang === 'en' ? 'Open →' : 'Abrir →') + '</button>' +
        '</div>';
      const openBtn = card.querySelector('.ninos-cuento-open');
      openBtn.addEventListener('click', e => { e.stopPropagation(); openCuento(c, true); });
      card.querySelector('.ninos-cuento-top')?.addEventListener('click', () => openCuento(c, true));
      card.querySelector('.ninos-cuento-hook')?.addEventListener('click', () => openCuento(c, true));
      const cb = card.querySelector('.ninos-read-check input');
      cb.addEventListener('change', e => {
        e.stopPropagation();
        toggleRead(c.id, cb.checked);
      });
      card.querySelector('.ninos-read-check')?.addEventListener('click', e => e.stopPropagation());
      grid.appendChild(card);
    });
    updateReadCount();
  }

  function openCuento(c, showModal) {
    currentCuento = c;
    const img = document.getElementById('ninosModalImg');
    const title = document.getElementById('ninosModalTitle');
    const body = document.getElementById('ninosModalBody');
    const saintLink = document.getElementById('ninosModalSaint');
    if (img) { img.src = c.icon; img.alt = c.title[lang]; }
    if (title) title.textContent = c.title[lang];
    if (body) {
      const paras = c.story[lang].split('\n\n').map(p => '<p>' + p + '</p>').join('');
      body.innerHTML = paras +
        '<div class="ninos-modal-moral">' + c.moral[lang] + '</div>' +
        '<div class="ninos-modal-act"><strong>' + (lang === 'en' ? 'Your mission: ' : 'Tu misión: ') + '</strong>' + c.activity[lang] + '</div>';
    }
    if (saintLink) {
      saintLink.href = '/intercesor/?intercesor=' + c.saintId;
      saintLink.textContent = lang === 'en' ? '→ Full saint page' : '→ Página del santo';
    }
    const modalCb = document.getElementById('ninosModalRead');
    if (modalCb) modalCb.checked = readCuentos.has(c.id);
    updateTtsBtn();
    if (showModal) {
      const modal = document.getElementById('ninosModal');
      modal.classList.add('is-open');
      modal.classList.add('ninos-modal--bedtime');
      document.body.style.overflow = 'hidden';
      if (ambientOn) startAmbient();
    }
  }

  function closeModal() {
    stopTts();
    stopAmbient();
    const modal = document.getElementById('ninosModal');
    modal.classList.remove('is-open');
    modal.classList.remove('ninos-modal--bedtime');
    document.body.style.overflow = '';
  }

  function updateTtsBtn() {
    const btn = document.getElementById('ninosModalTts');
    if (!btn) return;
    if (!window.speechSynthesis) { btn.style.display = 'none'; return; }
    btn.style.display = '';
    btn.textContent = ttsSpeaking
      ? (lang === 'en' ? '⏹ Stop' : '⏹ Detener')
      : (lang === 'en' ? '🌙 Read for sleep' : '🌙 Leer para dormir');
  }

  function cleanSpeechText(text) {
    return (text || '')
      .replace(/\*[^*]+\*/g, '')
      .replace(/#+\s/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function splitSpeechText(text, maxLen = 220) {
    const clean = cleanSpeechText(text);
    if (!clean) return [];

    const paragraphs = clean.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean);
    const chunks = [];

    const pushSentenceChunks = (segment) => {
      const sentences = segment.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [segment];
      let current = '';
      for (const sentence of sentences) {
        const piece = sentence.trim();
        if (!piece) continue;
        if (!current) {
          current = piece;
          continue;
        }
        if ((current + ' ' + piece).length <= maxLen) {
          current += ' ' + piece;
        } else {
          chunks.push(current);
          current = piece;
        }
        while (current.length > maxLen) {
          chunks.push(current.slice(0, maxLen));
          current = current.slice(maxLen).trim();
        }
      }
      if (current) chunks.push(current);
    };

    paragraphs.forEach(pushSentenceChunks);
    return chunks.length ? chunks : [clean];
  }

  function getVoiceForLang() {
    const voices = window.speechSynthesis?.getVoices?.() || [];
    const preferred = lang === 'es' ? ['es-MX', 'es'] : ['en-US', 'en'];
    for (const pref of preferred) {
      const voice = voices.find(v => v.lang && v.lang.startsWith(pref));
      if (voice) return voice;
    }
    return null;
  }

  function speakCuento() {
    if (!currentCuento || !window.speechSynthesis) return;
    if (ttsSpeaking) { stopTts(); return; }
    const chunks = splitSpeechText(currentCuento.story[lang]);
    if (!chunks.length) return;
    window.speechSynthesis.cancel();
    const runId = ++ttsRunId;
    const speakChunk = (index) => {
      if (runId !== ttsRunId) return;
      if (index >= chunks.length) {
        ttsSpeaking = false;
        updateTtsBtn();
        ensureAmbientInModal();
        return;
      }

      const utt = new SpeechSynthesisUtterance(chunks[index]);
      utt.lang = lang === 'es' ? 'es-MX' : 'en-US';
      utt.rate = 0.68;
      utt.pitch = 1.0;
      const voice = getVoiceForLang();
      if (voice) utt.voice = voice;
      utt.onstart = () => {
        // On some mobile browsers, starting TTS can suspend WebAudio; resume it right after speech starts.
        if (index === 0) setTimeout(() => ensureAmbientInModal(), 120);
      };
      utt.onend = utt.onerror = () => {
        if (runId !== ttsRunId) return;
        speakChunk(index + 1);
      };
      window.speechSynthesis.speak(utt);
    };

    ensureAmbientInModal();
    ttsSpeaking = true;
    updateTtsBtn();
    if (window.tupTTS) window.tupTTS.acquire();
    speakChunk(0);
  }

  function stopTts() {
    ttsRunId += 1;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    ttsSpeaking = false;
    updateTtsBtn();
    if (window.tupTTS) window.tupTTS.release();
  }
  document.getElementById('ninosModalClose')?.addEventListener('click', closeModal);
  document.getElementById('ninosModalAmbient')?.addEventListener('click', toggleAmbient);
  document.getElementById('ninosModal')?.addEventListener('click', e => {
    if (e.target.id === 'ninosModal') closeModal();
  });
  document.getElementById('ninosModalTts')?.addEventListener('click', speakCuento);
  document.getElementById('ninosModalRead')?.addEventListener('change', e => {
    if (currentCuento) {
      toggleRead(currentCuento.id, e.target.checked);
      if (readFilter === 'unread' && e.target.checked) renderCuentos();
    }
  });
  document.querySelectorAll('[data-read-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      readFilter = btn.dataset.readFilter;
      updateFilterLabels();
      renderCuentos();
    });
  });
  document.getElementById('ninosSearch')?.addEventListener('input', e => {
    searchQuery = e.target.value || '';
    renderCuentos();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  document.getElementById('langToggle')?.addEventListener('click', () => {
    applyLang(lang === 'es' ? 'en' : 'es');
    window.dispatchEvent(new CustomEvent('tup:langchange', { detail: lang }));
  });

  fetch('/data/ninos-cuentos.json')
    .then(r => r.json())
    .then(data => { cuentos = data.cuentos || []; renderCuentos(); updateFilterLabels(); })
    .catch(() => {
      const grid = document.getElementById('ninosCuentosGrid');
      if (grid) grid.innerHTML = '<p class="ninos-cuentos-sub">' + (lang === 'en' ? 'Could not load stories.' : 'No se pudieron cargar los cuentos.') + '</p>';
    });

  if (window.speechSynthesis) window.speechSynthesis.getVoices();
  applyLang(lang);
  renderStars();
  updateAmbientBtn();
})();
;

/* ── menu.js ── */
/**
 * menu.js — Shared site navigation menu for The Universal Prayer
 * Injects the side-nav panel and wires up the hamburger button on any page.
 * Language is read from localStorage (tup_lang) and updates on 'tup:langchange' event.
 */
(function () {
  'use strict';

  // Load the shared page share button (share.js) from this script's own
  // directory, so every page that loads menu.js also gets the share control
  // without editing each page. Runs during initial execution so that
  // document.currentScript is still available.
  (function loadShareScript() {
    var src = '';
    var current = document.currentScript;
    if (current && current.src) src = current.src;
    if (!src) {
      var tags = document.getElementsByTagName('script');
      for (var i = 0; i < tags.length; i++) {
        if (/\/menu\.js($|\?)/.test(tags[i].src)) { src = tags[i].src; break; }
      }
    }
    if (!src) return;
    var base = src.split('?')[0];
    // Inside the generated bundles (assets/js/bundle-*.js, built by
    // tools/build-bundles.js) share.js and font-size.js already travel in
    // the same file, right after menu.js, so there is nothing to load.
    if (/\/bundle-[a-z0-9-]+\.js$/.test(base)) return;
    if (base.slice(-'menu.js'.length) !== 'menu.js') return;
    var share = document.createElement('script');
    share.src = base.slice(0, base.length - 'menu.js'.length) + 'share.js';
    share.async = true;
    (document.head || document.documentElement).appendChild(share);
    // Same pattern for the text size control (font-size.js): every page
    // that loads menu.js gets the header text size buttons.
    var fontSize = document.createElement('script');
    fontSize.src = base.slice(0, base.length - 'menu.js'.length) + 'font-size.js';
    fontSize.async = true;
    (document.head || document.documentElement).appendChild(fontSize);
  })();

  const CONTACT_EMAIL = 'gf.innovations.group.llc@gmail.com';
  const CONTACT_MAILTO = 'mailto:' + CONTACT_EMAIL + '?subject=The%20Universal%20Prayer';

  const MENU_ITEMS = [
    {
      id: 'home',
      href: function (path) {
        return path === '/' || path === '/index.html' || path.endsWith('/theuniversalprayer/') ? '#top' : '/';
      },
      labels: { es: 'Inicio', en: 'Home' },
      icon: '🏠',
      order: 0,
    },
    {
      id: 'family',
      href: function (path) {
        return path === '/' || path === '/index.html' || path.endsWith('/theuniversalprayer/') ? '#oraciones-familia' : '/#oraciones-familia';
      },
      labels: { es: 'Oraciones en Familia', en: 'Family Prayers' },
      icon: '👪',
    },
    {
      id: 'saints',
      href: function (path) {
        return path === '/' || path === '/index.html' || path.endsWith('/theuniversalprayer/') ? '#intercessorsGrid' : '/#intercessorsGrid';
      },
      labels: { es: 'Intercesores', en: 'Intercessors' },
      icon: '✨',
    },
    { id: 'adoracion', href: '/adoracion/', labels: { es: 'Adoración', en: 'Adoration' }, icon: '🙇' },
    { id: 'desierto', href: '/desierto/', labels: { es: 'Silencio y Escucha', en: 'Silence & Listening' }, icon: '🏕️' },
    { id: 'cuaresmasanmiguel', href: '/cuaresma-san-miguel/', labels: { es: 'Cuaresma de San Miguel', en: "St. Michael's Lent" }, icon: '⚔️' },
    { id: 'difuntos', href: '/difuntos/', labels: { es: 'Difuntos', en: 'Departed' }, icon: '🕯️' },
    { id: 'diospadre', href: '/diospadre/', labels: { es: 'Dios Padre', en: 'God the Father' }, icon: '👑' },
    { id: 'diablo', href: '/renacer-en-cristo/', labels: { es: 'Renacer en Cristo', en: 'Reborn in Christ' }, icon: '🌱' },
    { id: 'gloriasuprema', href: '/gloria-suprema/', labels: { es: 'Acto de Adoración Suprema', en: 'Act of Supreme Adoration' }, icon: '🌠' },
    { id: 'dopamina', href: '/dopamina/', labels: { es: 'Dopamina y libertad', en: 'Dopamine and freedom' }, icon: '🧠' },
    { id: 'controlyconfianza', href: '/control-y-confianza/', labels: { es: 'Control y Confianza', en: 'Control and Trust' }, icon: '⚓' },
    { id: 'enemigos', href: '/enemigos/', labels: { es: 'Bendecir enemigos', en: 'Bless enemies' }, icon: '🤍' },
    { id: 'espiritu', href: '/espiritu/', labels: { es: 'Espíritu Santo', en: 'Holy Spirit' }, icon: '🕊️' },
    { id: 'emergencias', href: '/emergencias/', labels: { es: 'Oraciones de Emergencia', en: 'Emergency Prayers' }, icon: '🆘' },
    { id: 'insisteyliberate', href: '/insiste-y-liberate/', labels: { es: 'Insiste y libérate', en: 'Insist and be freed' }, icon: '🔓' },
    { id: 'nomascastigo', href: '/nomascastigo/', labels: { es: 'Señor, no más castigo', en: 'Lord, no more punishment' }, icon: '🙌' },
    { id: 'tentaciones', href: '/tentaciones/', labels: { es: 'Tentaciones', en: 'Temptation' }, icon: '🐍' },
    { id: 'ninos', href: '/ninos/', labels: { es: 'Pequeños en Cristo', en: 'Little Ones in Christ' }, icon: '⭐' },
    { id: 'jovenes', href: '/jovenes/', labels: { es: 'Jóvenes en Cristo', en: 'Young in Christ' }, icon: '🔥' },
    { id: 'juegos', href: '/juegos/', labels: { es: 'Juegos', en: 'Games' }, icon: '🎮' },
    { id: 'maria', href: '/maria/', labels: { es: 'Bajo el manto de María', en: "Under Mary's mantle" }, icon: '💙' },
    { id: 'magnificat', href: '/magnificat/', labels: { es: 'El Magníficat', en: 'The Magnificat' }, icon: '🎶' },
    { id: 'milavemarias', href: '/mil-avemarias/', labels: { es: 'Las Mil Avemarías', en: 'The Thousand Hail Marys' }, icon: '📿' },
    { id: 'pasion', href: '/pasion/', labels: { es: 'La Pasión de Cristo', en: 'The Passion of Christ' }, icon: '✝️' },
    { id: 'matrimonio', href: '/matrimonio/', labels: { es: 'Matrimonio', en: 'Marriage' }, icon: '💍' },
    { id: 'meses', href: '/meses/', labels: { es: 'Meses Devocionales', en: 'Devotional Months' }, icon: '📅' },
    { id: 'musica', href: '/musica/', labels: { es: 'Música', en: 'Music' }, icon: '🎵' },
    { id: 'salmosdiarios', href: '/salmos-diarios/', labels: { es: 'Salmos para cada momento', en: 'Psalms for every moment' }, icon: '📖' },
    { id: 'sabiduria', href: '/sabiduria/', labels: { es: 'Sabiduría para cada situación', en: 'Wisdom for every situation' }, icon: '🧭' },
    { id: 'talentos', href: '/talentos/', labels: { es: 'Talentos que dan fruto', en: 'Talents That Bear Fruit' }, icon: '🎁' },
    { id: 'quien-soy', href: '/quien-soy/', labels: { es: 'Quién soy', en: 'Who I Am' }, icon: '🪞' },
    { id: 'ezequiel16', href: '/ezequiel-16/', labels: { es: 'Ezequiel 16: ¡Vive!', en: 'Ezekiel 16: Live!' }, icon: '🧣' },
    { id: 'medallabenito', href: '/medalla-san-benito/', labels: { es: 'Medalla de San Benito', en: 'Medal of Saint Benedict' }, icon: '🪙' },
    { id: 'proteccion', href: '/oraciones-proteccion/', labels: { es: 'Oraciones de Protección', en: 'Prayers of Protection' }, icon: '🛡️' },
    { id: 'rosariosanjose', href: '/rosario-san-jose/', labels: { es: 'Rosario de San José', en: 'Rosary of Saint Joseph' }, icon: '📿' },
    { id: 'medallamilagrosa', href: '/medalla-milagrosa/', labels: { es: 'Medalla Milagrosa', en: 'Miraculous Medal' }, icon: '🌸' },
    { id: 'misericordia', href: '/misericordia/', labels: { es: 'Misericordia', en: 'Mercy' }, icon: '🫂' },
    { id: 'novenasagradocorazon', href: '/novena-sagrado-corazon/', labels: { es: 'Novena del Sagrado Corazón (Padre Pío)', en: 'Sacred Heart Novena (Padre Pio)' }, icon: '❤️' },
    { id: 'novenanavidad', href: '/novena-navidad/', labels: { es: 'Novena de Navidad', en: 'Christmas Novena' }, icon: '🌟' },
    { id: 'oraciones', href: '/oraciones/', labels: { es: 'Oraciones Básicas', en: 'Basic Prayers' }, icon: '📜' },
    { id: 'bellavirtud', href: '/bella-virtud/', labels: { es: 'La Bella Virtud', en: 'The Beautiful Virtue' }, icon: '🌹' },
    { id: 'vuelvoalpadre', href: '/vuelvo-al-padre/', labels: { es: 'Caigo y vuelvo al Padre', en: 'I fall and return to the Father' }, icon: '🔄' },
    { id: 'reconciliacion', href: '/reconciliacion/', labels: { es: 'Reconciliación', en: 'Reconciliation' }, icon: '🗝️' },
    { id: 'salmo51', href: '/salmo-51/', labels: { es: 'Salmo 51', en: 'Psalm 51' }, icon: '💧' },
    { id: 'rosario', href: '/rosario/', labels: { es: 'Rosario Interactivo', en: 'Interactive Rosary' }, icon: '📿' },
    { id: 'viacrucis', href: '/viacrucis/', labels: { es: 'Vía Crucis Guiado', en: 'Guided Stations' }, icon: '🛤️' },
    { id: 'salud', href: '/salud/', labels: { es: 'Salud integral', en: 'Whole-person health' }, icon: '💚' },
    { id: 'contacto', href: CONTACT_MAILTO, labels: { es: 'Contáctanos', en: 'Contact us' }, icon: '✉️' },
  ];

  function injectContactFab() {
    if (document.getElementById('contactFab')) return;
    var inner = document.querySelector('header .header-inner');
    if (!inner) return;
    var a = document.createElement('a');
    a.id = 'contactFab';
    a.className = 'contact-hdr';
    a.href = CONTACT_MAILTO;
    var toggle = inner.querySelector('.lang-toggle');
    if (toggle) {
      toggle.parentElement.insertBefore(a, toggle);
    } else {
      inner.insertBefore(a, inner.lastElementChild);
    }
    renderContactFab(getLang());
  }

  function renderContactFab(lang) {
    var a = document.getElementById('contactFab');
    if (!a) return;
    var label = lang === 'en' ? 'Contact us' : 'Cont\u00e1ctanos';
    a.setAttribute('aria-label', label);
    a.removeAttribute('title');
    a.innerHTML = '<span aria-hidden="true">\u2709\uFE0F</span>';
  }

  function getLang() {
    return localStorage.getItem('tup_lang') || 'es';
  }

  function injectNav() {
    let nav = document.getElementById('sideNav');
    if (!nav) {
      const overlay = document.createElement('div');
      overlay.className = 'side-nav-overlay';
      overlay.id = 'sideNavOverlay';

      nav = document.createElement('nav');
      nav.className = 'side-nav';
      nav.id = 'sideNav';
      nav.setAttribute('aria-label', 'Site menu');
      nav.innerHTML =
        '<div class="side-nav-header">' +
          '<span class="side-nav-title" id="sideNavTitleEs">Men\u00fa</span>' +
          '<span class="side-nav-title" id="sideNavTitleEn" style="display:none">Menu</span>' +
          '<button class="side-nav-close" id="sideNavClose" aria-label="Close menu">\u2715</button>' +
        '</div>' +
        '<ul class="side-nav-list" id="sideNavList"></ul>';

      // Insert right after <header>
      const header = document.querySelector('header');
      if (header && header.nextSibling) {
        header.parentNode.insertBefore(nav, header.nextSibling);
        header.parentNode.insertBefore(overlay, nav);
      } else {
        document.body.appendChild(overlay);
        document.body.appendChild(nav);
      }
    }

    const list = nav.querySelector('#sideNavList');
    if (list && !nav.querySelector('#sideNavSearch')) {
      const search = document.createElement('div');
      search.className = 'side-nav-search';
      search.innerHTML =
        '<label id="sideNavSearchLabel" for="sideNavSearch">Buscar en el men\u00fa</label>' +
        '<input id="sideNavSearch" type="search" autocomplete="off" spellcheck="false" aria-controls="sideNavList">' +
        '<p id="sideNavSearchEmpty" class="side-nav-search-empty" role="status" hidden></p>';
      list.parentNode.insertBefore(search, list);
    }
  }

  function normalizeSearch(value) {
    return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function filterItems(lang) {
    const input = document.getElementById('sideNavSearch');
    const list = document.getElementById('sideNavList');
    const empty = document.getElementById('sideNavSearchEmpty');
    if (!input || !list || !empty) return;

    const terms = normalizeSearch(input.value.trim()).split(/\s+/).filter(Boolean);
    let visible = 0;
    list.querySelectorAll('li').forEach(function (item) {
      const text = normalizeSearch(item.textContent);
      const matches = terms.every(function (term) { return text.includes(term); });
      item.hidden = !matches;
      if (matches) visible++;
    });

    empty.textContent = lang === 'es' ? 'No se encontraron elementos del men\u00fa.' : 'No menu items found.';
    empty.hidden = terms.length === 0 || visible > 0;
  }

  function renderItems(lang) {
    const list = document.getElementById('sideNavList');
    if (!list) return;

    const L = lang === 'es';
    const path = window.location.pathname;
    const isRoot = path === '/' || path === '/index.html' || path.endsWith('/theuniversalprayer/');

    const items = MENU_ITEMS
      .slice()
      .sort(function (a, b) {
        if (a.id === 'home' && b.id !== 'home') return -1;
        if (a.id !== 'home' && b.id === 'home') return 1;

        const aLabel = L ? a.labels.es : a.labels.en;
        const bLabel = L ? b.labels.es : b.labels.en;
        return aLabel.localeCompare(bLabel, L ? 'es' : 'en', { sensitivity: 'base' });
      });

    list.innerHTML = items.map(function (item) {
      var href = typeof item.href === 'function' ? item.href(path) : item.href;
      var label = L ? item.labels.es : item.labels.en;
      return '<li><a class="side-nav-link side-nav-' + item.id + '" href="' + href + '"><span class="side-nav-icon" aria-hidden="true">' + item.icon + '</span> ' + label + '</a></li>';
    }).join('');

    // Update panel header title
    var es = document.getElementById('sideNavTitleEs');
    var en = document.getElementById('sideNavTitleEn');
    if (es) es.style.display = L ? '' : 'none';
    if (en) en.style.display = L ? 'none' : '';

    var nav = document.getElementById('sideNav');
    var close = document.getElementById('sideNavClose');
    var search = document.getElementById('sideNavSearch');
    var searchLabel = document.getElementById('sideNavSearchLabel');
    if (nav) {
      nav.setAttribute('aria-label', L ? 'Men\u00fa del sitio' : 'Site menu');
      nav.dataset.menuLanguage = L ? 'es' : 'en';
    }
    if (close) close.setAttribute('aria-label', L ? 'Cerrar men\u00fa' : 'Close menu');
    if (searchLabel) searchLabel.textContent = L ? 'Buscar en el men\u00fa' : 'Search the menu';
    if (search) search.placeholder = L ? 'Buscar una secci\u00f3n' : 'Search for a section';
    filterItems(lang);
  }

  function initSiteMenu() {
    injectNav();
    renderItems(getLang());
    injectContactFab();

    var btn      = document.getElementById('hamburgerBtn');
    var nav      = document.getElementById('sideNav');
    var overlay  = document.getElementById('sideNavOverlay');
    var closeBtn = document.getElementById('sideNavClose');

    if (!btn || !nav || nav.dataset.menuInitialized) return;
    nav.dataset.menuInitialized = 'true';
    btn.setAttribute('aria-controls', nav.id);
    btn.setAttribute('aria-expanded', 'false');

    var openNav = function () {
      nav.classList.add('open');
      if (overlay) overlay.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    };
    var closeNav = function () {
      nav.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', openNav);
    if (closeBtn) closeBtn.addEventListener('click', closeNav);
    if (overlay)  overlay.addEventListener('click', closeNav);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
    var search = document.getElementById('sideNavSearch');
    if (search) search.addEventListener('input', function () { filterItems(getLang()); });

    // Re-render on language change dispatched by any page
    window.addEventListener('tup:langchange', function (e) {
      renderItems((e && e.detail) || getLang());
      renderContactFab((e && e.detail) || getLang());
    });

    // Some pages update the document language without emitting tup:langchange.
    new MutationObserver(function () {
      var lang = document.documentElement.lang === 'en' ? 'en' : 'es';
      if (nav.dataset.menuLanguage !== lang) {
        renderItems(lang);
        renderContactFab(lang);
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  // Expose so main.js can delegate to this instead of its own initMenu()
  window.initSiteMenu = initSiteMenu;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSiteMenu);
  } else {
    initSiteMenu();
  }
})();
;

/* ── share.js ── */
/**
 * share.js — Shared page share button for The Universal Prayer
 * Inserts one share control right before the page footer on any page that
 * loads it (menu.js loads it from the same directory on every menu page).
 * Uses the native share menu when available and falls back to direct links
 * for WhatsApp, Facebook, X and Telegram, plus a copy link option.
 * Language follows localStorage (tup_lang) and the 'tup:langchange' event.
 * The quien-soy page keeps its own special share and is skipped here.
 */
(function () {
  'use strict';

  var initialized = false;

  function currentLang() {
    var docLang = document.documentElement.lang;
    if (docLang === 'en' || docLang === 'es') return docLang;
    try {
      return localStorage.getItem('tup_lang') === 'en' ? 'en' : 'es';
    } catch (error) {
      return 'es';
    }
  }

  function pageUrl() {
    return window.location.href;
  }

  function pageTitle() {
    return document.title || 'The Universal Prayer';
  }

  function refreshLinks(links) {
    var url = encodeURIComponent(pageUrl());
    var text = encodeURIComponent(pageTitle());
    links.whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(pageTitle() + ' ' + pageUrl());
    links.facebook.href = 'https://www.facebook.com/sharer/sharer.php?u=' + url;
    links.x.href = 'https://twitter.com/intent/tweet?text=' + text + '&url=' + url;
    links.telegram.href = 'https://t.me/share/url?url=' + url + '&text=' + text;
  }

  function init() {
    if (initialized) return;
    if (document.querySelector('.tup-page-share')) return;
    // quien-soy has its own special share (image and WhatsApp): do not duplicate it.
    if (document.getElementById('qs-share-main')) return;
    if (!document.body) return;
    initialized = true;

    var wrap = document.createElement('div');
    wrap.className = 'tup-page-share';

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'tup-page-share-button';
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML =
      '<span data-lang="es">Compartir esta p\u00e1gina</span>' +
      '<span data-lang="en">Share this page</span>';

    var panel = document.createElement('div');
    panel.className = 'tup-page-share-panel';
    panel.hidden = true;

    function makeLink(network, label) {
      var a = document.createElement('a');
      a.className = 'tup-page-share-link';
      a.dataset.shareNetwork = network;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = label;
      return a;
    }

    var links = {
      whatsapp: makeLink('whatsapp', 'WhatsApp'),
      facebook: makeLink('facebook', 'Facebook'),
      x: makeLink('x', 'X'),
      telegram: makeLink('telegram', 'Telegram'),
    };

    var copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'tup-page-share-copy';
    copyButton.innerHTML =
      '<span data-lang="es">Copiar el enlace</span>' +
      '<span data-lang="en">Copy the link</span>';

    var status = document.createElement('p');
    status.className = 'tup-page-share-status';
    status.setAttribute('role', 'status');

    panel.append(links.whatsapp, links.facebook, links.x, links.telegram, copyButton);
    wrap.append(button, panel, status);

    var footer = document.querySelector('footer');
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(wrap, footer);
    } else {
      var main = document.querySelector('main');
      if (main) main.appendChild(wrap);
      else document.body.appendChild(wrap);
    }

    refreshLinks(links);

    function updateLabels(lang) {
      var language = lang === 'en' ? 'en' : 'es';
      wrap.querySelectorAll('[data-lang]').forEach(function (label) {
        label.style.display = label.dataset.lang === language ? '' : 'none';
      });
      status.textContent = '';
    }

    function setPanel(open) {
      panel.hidden = !open;
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) refreshLinks(links);
    }

    button.addEventListener('click', function () {
      if (typeof navigator.share === 'function') {
        var payload = { title: pageTitle(), text: pageTitle(), url: pageUrl() };
        navigator.share(payload).catch(function (error) {
          if (error && error.name === 'AbortError') return;
          setPanel(true);
        });
      } else {
        setPanel(panel.hidden);
      }
    });

    copyButton.addEventListener('click', function () {
      var lang = currentLang();
      var done = function () {
        status.textContent = lang === 'en' ? 'Link copied.' : 'Enlace copiado.';
      };
      var fallbackCopy = function () {
        var area = document.createElement('textarea');
        area.value = pageUrl();
        area.setAttribute('readonly', '');
        area.style.position = 'absolute';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          done();
        } catch (error) {
          status.textContent = lang === 'en'
            ? 'Copy this link: ' + pageUrl()
            : 'Copia este enlace: ' + pageUrl();
        }
        document.body.removeChild(area);
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(pageUrl()).then(done, fallbackCopy);
      } else {
        fallbackCopy();
      }
    });

    updateLabels(currentLang());

    window.addEventListener('tup:langchange', function (event) {
      updateLabels((event && event.detail) || currentLang());
    });

    // Some pages update the document language without emitting tup:langchange.
    new MutationObserver(function () {
      updateLabels(currentLang());
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
;

/* ── font-size.js ── */
/**
 * font-size.js — Text size control for The Universal Prayer
 * Inserts a small three button control into the site header of any page
 * that loads menu.js (menu.js loads this script from the same directory).
 * Buttons: smaller (A−), original size (A), larger (A+).
 * The site stylesheet is built in rem units, so the control scales the
 * root font size and the whole page grows proportionally, with no
 * distortion. The choice is kept in localStorage (tup_font_step) and the
 * reset button returns to the original size (step 0, 100 percent).
 * The control itself is styled in fixed px so it never grows or shrinks.
 * Language of the labels follows localStorage (tup_lang) and the
 * 'tup:langchange' event, like the rest of the site.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'tup_font_step';
  // Root font size per step, in px. Step 0 is the original size (16 px).
  var SIZES = [14, 16, 18, 20, 22];
  var DEFAULT_STEP = 1; // index of 16 px in SIZES

  var initialized = false;
  var buttons = null;

  function currentLang() {
    var docLang = document.documentElement.lang;
    if (docLang === 'en' || docLang === 'es') return docLang;
    try {
      return localStorage.getItem('tup_lang') === 'en' ? 'en' : 'es';
    } catch (error) {
      return 'es';
    }
  }

  function readStep() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return DEFAULT_STEP;
      var step = parseInt(raw, 10);
      if (isNaN(step) || step < 0 || step >= SIZES.length) return DEFAULT_STEP;
      return step;
    } catch (error) {
      return DEFAULT_STEP;
    }
  }

  function saveStep(step) {
    try {
      localStorage.setItem(STORAGE_KEY, String(step));
    } catch (error) {
      // Private mode or storage off: the size still applies to this page.
    }
  }

  function applyStep(step) {
    document.documentElement.style.fontSize = SIZES[step] + 'px';
    if (buttons) {
      buttons.minus.disabled = step <= 0;
      buttons.plus.disabled = step >= SIZES.length - 1;
      buttons.minus.style.opacity = step <= 0 ? '0.4' : '1';
      buttons.plus.style.opacity = step >= SIZES.length - 1 ? '0.4' : '1';
    }
  }

  function refreshLabels() {
    if (!buttons) return;
    var lang = currentLang();
    var labels = {
      es: {
        minus: 'Reducir el tamaño de la letra',
        reset: 'Volver al tamaño original de la letra',
        plus: 'Aumentar el tamaño de la letra',
        group: 'Tamaño de la letra'
      },
      en: {
        minus: 'Make the text smaller',
        reset: 'Back to the original text size',
        plus: 'Make the text larger',
        group: 'Text size'
      }
    };
    var t = labels[lang] || labels.es;
    buttons.minus.setAttribute('aria-label', t.minus);
    buttons.minus.title = t.minus;
    buttons.reset.setAttribute('aria-label', t.reset);
    buttons.reset.title = t.reset;
    buttons.plus.setAttribute('aria-label', t.plus);
    buttons.plus.title = t.plus;
    buttons.group.setAttribute('aria-label', t.group);
  }

  function makeButton(text, fontSize) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText =
      'background:transparent;border:1px solid rgba(201,168,76,0.45);color:inherit;' +
      'border-radius:8px;min-width:34px;height:34px;padding:0 6px;cursor:pointer;' +
      'font-family:Georgia,serif;line-height:1;font-size:' + fontSize + ';';
    return b;
  }

  function addHeaderWrapStyle() {
    // On narrow screens the bigger text can push the header wider than
    // the phone. Letting the header wrap to a second row keeps the page
    // from ever scrolling sideways, at any text size.
    if (document.getElementById('tup-font-size-style')) return;
    var style = document.createElement('style');
    style.id = 'tup-font-size-style';
    style.textContent =
      '@media (max-width: 560px) {' +
      ' header.site-header .header-inner { flex-wrap: wrap; row-gap: 6px; }' +
      '}';
    (document.head || document.documentElement).appendChild(style);
  }

  function init() {
    if (initialized) return;
    if (document.querySelector('.tup-font-size')) return;
    var header = document.querySelector('header.site-header .header-inner');
    if (!header) return;
    initialized = true;
    addHeaderWrapStyle();

    var group = document.createElement('div');
    group.className = 'tup-font-size';
    group.setAttribute('role', 'group');
    group.style.cssText = 'display:flex;gap:4px;align-items:center;margin-left:8px;';

    var minus = makeButton('A', '11px');
    minus.className = 'tup-font-minus';
    minus.textContent = 'A−';
    var reset = makeButton('A', '14px');
    reset.className = 'tup-font-reset';
    var plus = makeButton('A+', '17px');
    plus.className = 'tup-font-plus';

    group.appendChild(minus);
    group.appendChild(reset);
    group.appendChild(plus);

    buttons = { group: group, minus: minus, reset: reset, plus: plus };

    var step = readStep();

    minus.addEventListener('click', function () {
      if (step > 0) { step -= 1; saveStep(step); applyStep(step); }
    });
    reset.addEventListener('click', function () {
      step = DEFAULT_STEP; saveStep(step); applyStep(step);
    });
    plus.addEventListener('click', function () {
      if (step < SIZES.length - 1) { step += 1; saveStep(step); applyStep(step); }
    });

    // Place the control right before the hamburger button when there is
    // one, so it sits beside the language toggle in the standard header.
    var hamburger = header.querySelector('#hamburgerBtn');
    if (hamburger) {
      header.insertBefore(group, hamburger);
    } else {
      header.appendChild(group);
    }

    refreshLabels();
    applyStep(step);

    window.addEventListener('tup:langchange', refreshLabels);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
;
