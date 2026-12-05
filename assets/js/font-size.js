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
