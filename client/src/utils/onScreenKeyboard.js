// An on-screen keyboard drawn by HomeGlow itself, for wall displays whose own
// can't be used: on Raspberry Pi OS the system keyboard opens behind a
// full-screen browser.
//
// Plain DOM, not React: it lives on <body> outside #root and the dialogs'
// portals, is built once on first use, and a key press touches only the field
// being typed in. No animation and no blur, so it stays cheap on a Pi.
//
// Keys never take focus from the field (pointerdown is cancelled), and text
// goes in through execCommand, which edits like real typing: at the caret,
// over a selection, firing the input events React's controlled fields need.
// A synthetic keydown goes first, so a field that handles keys itself
// (Autocomplete's Enter and Backspace) still can.
//
// When it shows (this browser's own setting, kept in localStorage):
//   auto  on Linux, where nothing else offers a keyboard. A touch always
//         counts. Raspberry Pi OS can report a touchscreen as a mouse, so a
//         mouse press counts too, until someone types on a real keyboard.
//   on    every time a text field is used, on any device.
//   off   never.
//
// Not covered: text fields inside plugins. A plugin is a sandboxed frame this
// page can't type into.
import i18n from 'i18next';

export const KEYBOARD_STORAGE_KEY = 'homeglow_onScreenKeyboard';
export const KEYBOARD_MODES = ['auto', 'on', 'off'];

export const readKeyboardMode = () => {
  try {
    const value = localStorage.getItem(KEYBOARD_STORAGE_KEY);
    return KEYBOARD_MODES.includes(value) ? value : 'auto';
  } catch {
    return 'auto';
  }
};

export const saveKeyboardMode = (mode) => {
  try { localStorage.setItem(KEYBOARD_STORAGE_KEY, mode); } catch { /* lasts until reload */ }
  currentMode = mode;
  if (mode === 'off') hide();
};

// Desktop Linux. Android says Linux too, but brings its own keyboard.
export const isLinuxDesktop = (userAgent = '') => /Linux/.test(userAgent) && !/Android/.test(userAgent);

// Whether using a text field should bring the keyboard up.
export function wantsKeyboard({ mode, linux, pointerType, realKeyboard }) {
  if (mode === 'off') return false;
  if (mode === 'on') return true;
  if (!linux || !pointerType) return false;
  return pointerType === 'touch' || !realKeyboard;
}

const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'password', 'number'];
const PICKER_TYPES = ['date', 'time', 'datetime-local', 'month', 'week'];

// What a field needs: 'text', 'number', 'picker' (the browser's own date or
// time picker, since those fields can't be typed into from here), or null.
export function fieldKind(el) {
  if (!el || el.disabled || el.readOnly) return null;
  if (el.tagName === 'TEXTAREA') return 'text';
  if (el.tagName !== 'INPUT') return null;
  if (PICKER_TYPES.includes(el.type)) return 'picker';
  if (!TEXT_TYPES.includes(el.type)) return null;
  const numeric = el.type === 'number' || el.type === 'tel' || ['numeric', 'decimal'].includes(el.inputMode);
  return numeric ? 'number' : 'text';
}

// Rows of keys. A one-character key types itself; the others are actions.
export function keyRows(page, language = 'en') {
  const spanish = language.startsWith('es');
  if (page === 'number') {
    return [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['-', '0', '.'], ['hide', 'backspace', 'enter']];
  }
  if (page === 'symbols') {
    return [
      [...'1234567890'],
      [...'@#$%&*-+=/'],
      [...'()[]{}<>|\\'],
      [...(spanish ? 'áéíóúü¿¡' : '_~^`°£€'), 'backspace'],
      ['letters', ...":;", 'space', ...`!?'"`, 'enter', 'hide'],
    ];
  }
  return [
    [...'1234567890'],
    [...'qwertyuiop'],
    [...(spanish ? 'asdfghjklñ' : 'asdfghjkl')],
    ['shift', ...'zxcvbnm', 'backspace'],
    ['symbols', ',', 'space', '.', "'", 'enter', 'hide'],
  ];
}

const ACTION_FACES = { symbols: '?#&', letters: 'abc', space: '' };
// Drawn, not typed: a Pi's fonts may lack ⌫ and ⏎.
const ACTION_ICONS = {
  backspace: 'M9 5h12v14H9l-6-7zM12 9l6 6M18 9l-6 6',
  enter: 'M20 6v7H5M9 9l-4 4 4 4',
  shift: 'M12 4l8 8h-4v7H8v-7H4z',
  hide: 'M5 9l7 7 7-7',
};
const REPEAT_DELAY_MS = 450;
const REPEAT_EVERY_MS = 60;
// A tap's mouse events and click follow the finger lifting. Nothing moves
// until they have landed, or the tap would miss the button it was meant for.
const SETTLE_MS = 120;

const STYLE = `
#hg-keyboard{position:fixed;left:0;right:0;bottom:0;z-index:100000;display:none;flex-direction:column;gap:8px;
box-sizing:border-box;padding:10px max(10px,calc((100vw - 1400px)/2));background:var(--surface);color:var(--text);
border-top:1px solid var(--card-border);touch-action:none;user-select:none;-webkit-user-select:none;contain:layout paint}
#hg-keyboard.hg-open{display:flex}
#hg-keyboard.hg-top{top:0;bottom:auto;border-top:0;border-bottom:1px solid var(--card-border)}
#hg-keyboard.hg-number{padding-left:max(10px,calc((100vw - 480px)/2));padding-right:max(10px,calc((100vw - 480px)/2))}
#hg-keyboard>div{display:flex;gap:8px;justify-content:center}
#hg-keyboard button{flex:1 1 0;min-width:0;height:clamp(40px,6vh,64px);padding:0;font:500 24px/1 system-ui,sans-serif;
color:inherit;background:var(--card-bg);border:1px solid var(--card-border);border-radius:8px;touch-action:none}
#hg-keyboard svg{width:28px;height:28px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#hg-keyboard button[data-wide]{flex-grow:1.6}
#hg-keyboard button[data-key=space]{flex-grow:5}
#hg-keyboard button.hg-down,#hg-keyboard button[aria-pressed=true]{background:var(--text);color:var(--surface)}
html.hg-keyboard-open .MuiDialog-root{bottom:var(--keyboard-bottom)!important;top:var(--keyboard-top)!important}
html.hg-keyboard-open .MuiDialog-paper:not(.MuiDialog-paperFullScreen){max-height:calc(100% - 24px)!important;margin-top:12px;margin-bottom:12px}
`;

let currentMode = 'auto';
let started = false;
let board = null;
let field = null;
let page = 'letters';
let shifted = false;
let pointerType = null;
let pointerDown = false;
let realKeyboard = false;
let dismissed = null; // the field the keyboard was put away on
let settleTimer = null;
let repeatTimer = null;
let watchTimer = null;

const language = () => i18n.language || 'en';

function draw() {
  const rows = keyRows(page, language());
  board.classList.toggle('hg-number', page === 'number');
  board.replaceChildren(...rows.map((keys) => {
    const row = document.createElement('div');
    for (const key of keys) {
      const button = document.createElement('button');
      const action = key.length > 1;
      button.type = 'button';
      button.tabIndex = -1;
      button.dataset.key = key;
      if (action) {
        button.dataset.wide = '';
        button.setAttribute('aria-label', i18n.t(`common:keyboard.${key}`));
        if (ACTION_ICONS[key]) button.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ACTION_ICONS[key]}"/></svg>`;
        else button.textContent = ACTION_FACES[key];
        if (key === 'shift') button.setAttribute('aria-pressed', String(shifted));
      } else {
        button.textContent = shifted ? key.toUpperCase() : key;
      }
      row.appendChild(button);
    }
    return row;
  }));
}

// Relabels in place: redrawing would drop the key still under a finger.
function setShift(next) {
  if (shifted === next) return;
  shifted = next;
  for (const button of board.querySelectorAll('button')) {
    const { key } = button.dataset;
    if (key === 'shift') button.setAttribute('aria-pressed', String(shifted));
    else if (key.length === 1) button.textContent = shifted ? key.toUpperCase() : key;
  }
}

// True when the page handled the key itself.
function sendKey(key, code = key) {
  const options = { key, code, bubbles: true, cancelable: true };
  const handled = !field.dispatchEvent(new KeyboardEvent('keydown', options));
  field?.dispatchEvent(new KeyboardEvent('keyup', options));
  return handled;
}

function enter() {
  const target = field;
  if (sendKey('Enter')) return;
  if (target.tagName === 'TEXTAREA') {
    document.execCommand('insertLineBreak');
    return;
  }
  // As a browser does: Enter presses the form's submit button.
  const submit = target.form?.querySelector('button[type=submit],input[type=submit],button:not([type])');
  if (submit) {
    if (submit.disabled) return;
    submit.click();
  }
  dismissed = target;
  hide();
}

function press(key) {
  if (!field?.isConnected) { hide(); return; }
  if (document.activeElement !== field) field.focus({ preventScroll: true });
  switch (key) {
    case 'hide': dismissed = field; hide(); break;
    case 'shift': setShift(!shifted); break;
    case 'symbols':
    case 'letters': page = key; shifted = false; draw(); place(); break;
    case 'enter': enter(); break;
    case 'backspace': if (!sendKey('Backspace')) document.execCommand('delete'); break;
    default: {
      const text = key === 'space' ? ' ' : (shifted ? key.toUpperCase() : key);
      if (!sendKey(text, key === 'space' ? 'Space' : '')) document.execCommand('insertText', false, text);
      setShift(false);
    }
  }
}

function stopRepeat() {
  clearTimeout(repeatTimer);
  repeatTimer = null;
  board?.querySelectorAll('.hg-down').forEach((el) => el.classList.remove('hg-down'));
}

function build() {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
  board = document.createElement('div');
  board.id = 'hg-keyboard';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', i18n.t('common:keyboard.label'));
  board.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    stopRepeat();
    const button = event.target.closest('button');
    if (!button) return;
    const { key } = button.dataset;
    button.classList.add('hg-down');
    press(key);
    if (key === 'backspace') {
      const again = () => { press(key); repeatTimer = setTimeout(again, REPEAT_EVERY_MS); };
      repeatTimer = setTimeout(again, REPEAT_DELAY_MS);
    }
  });
  // Some browsers move focus on mousedown even so. And none of this may reach
  // the page as a click away from what is being edited.
  for (const type of ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'contextmenu']) {
    board.addEventListener(type, (event) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    }, { passive: false });
  }
  document.body.appendChild(board);
}

// Keeps the field in sight: dialogs shrink to the space left, whatever scrolls
// around the field scrolls it into that space, and if it is still covered (low
// on a page that can't scroll) the keyboard goes to the top instead.
function place() {
  const html = document.documentElement;
  const height = board.offsetHeight;
  const dock = (top) => {
    board.classList.toggle('hg-top', top);
    html.style.setProperty('--keyboard-bottom', top ? '0px' : `${height}px`);
    html.style.setProperty('--keyboard-top', top ? `${height}px` : '0px');
  };
  dock(false);
  const limit = window.innerHeight - height - 16;
  for (let el = field.parentElement; el; el = el.parentElement) {
    const over = field.getBoundingClientRect().bottom - limit;
    if (over <= 0) break;
    if (el === html || /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop += over;
  }
  const rect = field.getBoundingClientRect();
  if (rect.bottom > limit + 16 && rect.top > height) dock(true);
  // Lets an open list of suggestions follow its field.
  window.dispatchEvent(new Event('resize'));
}

function show(el, kind) {
  if (!board) build();
  const already = board.classList.contains('hg-open');
  if (already && field === el) return;
  field = el;
  dismissed = null;
  page = kind === 'number' ? 'number' : 'letters';
  shifted = false;
  draw();
  board.classList.add('hg-open');
  document.documentElement.classList.add('hg-keyboard-open');
  place();
  // A field removed with its dialog doesn't always report losing focus.
  clearInterval(watchTimer);
  watchTimer = setInterval(() => { if (document.activeElement !== field) settle(); }, 500);
}

function hide() {
  clearInterval(watchTimer);
  field = null;
  if (!board?.classList.contains('hg-open')) return;
  stopRepeat();
  board.classList.remove('hg-open');
  document.documentElement.classList.remove('hg-keyboard-open');
  window.dispatchEvent(new Event('resize'));
}

// Shows or hides to match the focused field, once the tap in progress is over.
function settle() {
  clearTimeout(settleTimer);
  if (pointerDown) return;
  settleTimer = setTimeout(() => {
    const el = document.activeElement;
    const kind = fieldKind(el);
    const wanted = (kind === 'text' || kind === 'number') && el !== dismissed
      && wantsKeyboard({ mode: currentMode, linux: isLinuxDesktop(navigator.userAgent), pointerType, realKeyboard });
    if (wanted) show(el, kind);
    else hide();
  }, SETTLE_MS);
}

const onBoard = (event) => board?.contains(event.target);

export function initOnScreenKeyboard() {
  if (started) return;
  started = true;
  currentMode = readKeyboardMode();
  const capture = { capture: true, passive: true };

  window.addEventListener('pointerdown', (event) => {
    if (onBoard(event)) return;
    pointerType = event.pointerType;
    pointerDown = true;
    // Tapping the field again brings a dismissed keyboard back.
    if (event.target === dismissed) dismissed = null;
  }, capture);
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => {
      stopRepeat();
      if (onBoard(event)) return;
      pointerDown = false;
      settle();
    }, capture);
  }
  document.addEventListener('focusin', settle);
  document.addEventListener('focusout', (event) => {
    if (event.target === dismissed) dismissed = null;
    settle();
  });

  // Someone typing on a real keyboard doesn't need this one.
  window.addEventListener('keydown', (event) => {
    if (!event.isTrusted || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length !== 1 || !fieldKind(event.target)) return;
    realKeyboard = true;
    if (currentMode === 'auto' && field) { dismissed = field; hide(); }
  }, capture);

  // Date and time fields can't be typed into from here, so a tap anywhere on
  // one opens the browser's picker, not only a tap on its small icon.
  window.addEventListener('click', (event) => {
    if (!event.isTrusted || fieldKind(event.target) !== 'picker') return;
    if (!wantsKeyboard({ mode: currentMode, linux: isLinuxDesktop(navigator.userAgent), pointerType, realKeyboard })) return;
    try { event.target.showPicker(); } catch { /* already open, or not offered */ }
  }, capture);
}
