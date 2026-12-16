'use strict';

/* ============================================================================
   Calculator — app.js
   Pure HTML/CSS/JS, no dependencies, works offline and from file://.

   The expression evaluator is a hand-written tokenizer + recursive-descent
   parser. It NEVER uses eval() or the Function constructor, so typed or
   pasted input can only ever be arithmetic — never code.

   Grammar (lowest to highest precedence):
     expression := term (('+' | '-') term)*
     term       := unary (('*' | '/' | 'mod' | <implicit>) unary)*
     unary      := ('-' | '+') unary | power
     power      := postfix ('^' unary)?          // right-associative
     postfix    := primary ('!' | '%')*          // factorial / percent
     primary    := number
                 | constant                      // pi, e
                 | function '(' expression ')'
                 | '(' expression ')'

   Implicit multiplication is supported: 2(3+4), 2pi, (1+2)(3+4), 3sin(30).
   '%' is a postfix percent operator: 50% = 0.5, 200*10% = 20.
   Use the 'mod' operator for remainder: 10 mod 3 = 1.
   ========================================================================== */

class CalculatorError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalculatorError';
  }
}

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
};

const FUNCTION_NAMES = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'ln', 'log', 'sqrt', 'cbrt', 'abs', 'exp',
]);

/* --------------------------------------------------------------------------
   Tokenizer
   Token types: number, constant, function, operator, lparen, rparen,
                factorial, percent
   Display symbols (× ÷ − π √) are accepted and normalised, so the UI can
   store exactly what it shows.
   ------------------------------------------------------------------------ */
function tokenize(input) {
  if (typeof input !== 'string') {
    throw new CalculatorError('Invalid expression');
  }
  const source = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, ''); // tolerate thousands separators in pasted numbers

  const tokens = [];
  let i = 0;

  while (i < source.length) {
    const ch = source[i];

    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i += 1;
      continue;
    }

    // Number: 123, 123.45, .5, 5., and scientific notation 1.2e3 / 1.2e-3.
    // A trailing 'e' is only consumed as an exponent when digits follow,
    // so "2e" still reads as 2 * e (Euler's number).
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(source[i + 1] || ''))) {
      let j = i;
      let seenDot = false;
      while (j < source.length && (/[0-9]/.test(source[j]) || source[j] === '.')) {
        if (source[j] === '.') {
          if (seenDot) break;
          seenDot = true;
        }
        j += 1;
      }
      if (source[j] === 'e' || source[j] === 'E') {
        let k = j + 1;
        if (source[k] === '+' || source[k] === '-') k += 1;
        if (/[0-9]/.test(source[k] || '')) {
          while (k < source.length && /[0-9]/.test(source[k])) k += 1;
          j = k;
        }
      }
      if (source[j] === '.') throw new CalculatorError('Invalid number');
      const value = Number(source.slice(i, j));
      if (!Number.isFinite(value)) throw new CalculatorError('Number too large');
      tokens.push({ type: 'number', value });
      i = j;
      continue;
    }

    // Identifier: function name, constant, or the 'mod' operator.
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < source.length && /[a-zA-Z]/.test(source[j])) j += 1;
      const name = source.slice(i, j).toLowerCase();
      if (name === 'mod') {
        tokens.push({ type: 'operator', value: 'mod' });
      } else if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        tokens.push({ type: 'constant', name, value: CONSTANTS[name] });
      } else if (FUNCTION_NAMES.has(name)) {
        tokens.push({ type: 'function', name });
      } else {
        throw new CalculatorError('Unknown name: ' + name);
      }
      i = j;
      continue;
    }

    if (ch === '(') { tokens.push({ type: 'lparen' }); i += 1; continue; }
    if (ch === ')') { tokens.push({ type: 'rparen' }); i += 1; continue; }
    if (ch === '!') { tokens.push({ type: 'factorial' }); i += 1; continue; }
    if (ch === '%') { tokens.push({ type: 'percent' }); i += 1; continue; }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'operator', value: ch });
      i += 1;
      continue;
    }

    throw new CalculatorError('Unexpected character: ' + ch);
  }

  return tokens;
}

/* --------------------------------------------------------------------------
   Parser / evaluator
   options.angleMode: 'deg' (default) or 'rad' — affects trig functions.
   Throws CalculatorError on any invalid input; never returns NaN/Infinity.
   ------------------------------------------------------------------------ */
function evaluateExpression(input, options) {
  const angleMode = options && options.angleMode === 'rad' ? 'rad' : 'deg';
  const tokens = tokenize(input);
  if (tokens.length === 0) throw new CalculatorError('Empty expression');

  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function toRadians(x) { return angleMode === 'deg' ? (x * Math.PI) / 180 : x; }
  function fromRadians(x) { return angleMode === 'deg' ? (x * 180) / Math.PI : x; }

  function checkFinite(value) {
    if (Number.isNaN(value)) throw new CalculatorError('Invalid operation');
    if (!Number.isFinite(value)) throw new CalculatorError('Result too large');
    return value;
  }

  function applyFunction(name, arg) {
    switch (name) {
      case 'sin': return Math.sin(toRadians(arg));
      case 'cos': return Math.cos(toRadians(arg));
      case 'tan': {
        // tan is undefined at 90° + 180°k (in degree mode).
        if (angleMode === 'deg' && Math.abs(((arg % 180) + 180) % 180 - 90) < 1e-12) {
          throw new CalculatorError('tan is undefined there');
        }
        return Math.tan(toRadians(arg));
      }
      case 'asin':
        if (arg < -1 || arg > 1) throw new CalculatorError('asin needs -1 to 1');
        return fromRadians(Math.asin(arg));
      case 'acos':
        if (arg < -1 || arg > 1) throw new CalculatorError('acos needs -1 to 1');
        return fromRadians(Math.acos(arg));
      case 'atan': return fromRadians(Math.atan(arg));
      case 'ln':
        if (arg <= 0) throw new CalculatorError('ln needs a positive number');
        return Math.log(arg);
      case 'log':
        if (arg <= 0) throw new CalculatorError('log needs a positive number');
        return Math.log10(arg);
      case 'sqrt':
        if (arg < 0) throw new CalculatorError('Square root of a negative');
        return Math.sqrt(arg);
      case 'cbrt': return Math.cbrt(arg);
      case 'abs': return Math.abs(arg);
      case 'exp': return Math.exp(arg);
      default: throw new CalculatorError('Unknown function: ' + name);
    }
  }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) {
      throw new CalculatorError('Factorial needs a whole number ≥ 0');
    }
    if (n > 170) throw new CalculatorError('Result too large');
    let result = 1;
    for (let k = 2; k <= n; k += 1) result *= k;
    return result;
  }

  function parseExpression() {
    let value = parseTerm();
    while (peek() && peek().type === 'operator' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value;
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
      checkFinite(value);
    }
    return value;
  }

  function parseTerm() {
    let value = parseUnary();
    for (;;) {
      const token = peek();
      if (!token) break;
      if (token.type === 'operator' && (token.value === '*' || token.value === '/' || token.value === 'mod')) {
        next();
        const rhs = parseUnary();
        if (token.value === '*') {
          value *= rhs;
        } else if (token.value === '/') {
          if (rhs === 0) throw new CalculatorError('Cannot divide by zero');
          value /= rhs;
        } else {
          if (rhs === 0) throw new CalculatorError('Cannot divide by zero');
          value %= rhs;
        }
        checkFinite(value);
      } else if (
        token.type === 'number' || token.type === 'constant' ||
        token.type === 'function' || token.type === 'lparen'
      ) {
        // Implicit multiplication: 2(3), 2pi, (1+2)(3+4), 3sin(30)
        value *= parseUnary();
        checkFinite(value);
      } else {
        break;
      }
    }
    return value;
  }

  function parseUnary() {
    const token = peek();
    if (token && token.type === 'operator' && (token.value === '-' || token.value === '+')) {
      next();
      const value = parseUnary();
      return token.value === '-' ? -value : value;
    }
    return parsePower();
  }

  function parsePower() {
    const base = parsePostfix();
    const token = peek();
    if (token && token.type === 'operator' && token.value === '^') {
      next();
      // Exponent parsed as unary: right-associative (2^3^2 = 512)
      // and allows negative exponents (2^-3 = 0.125).
      const exponent = parseUnary();
      if (base === 0 && exponent < 0) throw new CalculatorError('Cannot divide by zero');
      return checkFinite(Math.pow(base, exponent));
    }
    return base;
  }

  function parsePostfix() {
    let value = parsePrimary();
    for (;;) {
      const token = peek();
      if (token && token.type === 'factorial') {
        next();
        value = checkFinite(factorial(value));
      } else if (token && token.type === 'percent') {
        next();
        value /= 100;
      } else {
        break;
      }
    }
    return value;
  }

  function parsePrimary() {
    const token = next();
    if (!token) throw new CalculatorError('Incomplete expression');

    if (token.type === 'number' || token.type === 'constant') return token.value;

    if (token.type === 'function') {
      const open = next();
      if (!open || open.type !== 'lparen') {
        throw new CalculatorError(token.name + ' needs ( ... )');
      }
      const arg = parseExpression();
      const close = next();
      if (!close || close.type !== 'rparen') {
        throw new CalculatorError('Missing closing )');
      }
      return checkFinite(applyFunction(token.name, arg));
    }

    if (token.type === 'lparen') {
      const value = parseExpression();
      const close = next();
      if (!close || close.type !== 'rparen') {
        throw new CalculatorError('Missing closing )');
      }
      return value;
    }

    throw new CalculatorError('Invalid expression');
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new CalculatorError('Invalid expression');
  return checkFinite(result);
}

/* --------------------------------------------------------------------------
   Formatting: 12 significant digits hides binary floating-point noise
   (0.1 + 0.2 -> "0.3"), very large/small magnitudes use exponent notation.
   ------------------------------------------------------------------------ */
function formatResult(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'Error';
  if (!Number.isFinite(value)) return 'Error';
  if (value === 0) return '0'; // also normalises -0

  const rounded = Number(value.toPrecision(12));
  const abs = Math.abs(rounded);
  if (abs >= 1e12 || abs < 1e-9) {
    // e.g. 1.23456789012e+21 -> trim trailing zeros in the mantissa
    const [mantissa, exponent] = rounded.toExponential(11).split('e');
    const trimmed = mantissa.includes('.')
      ? mantissa.replace(/0+$/, '').replace(/\.$/, '')
      : mantissa;
    return trimmed + 'e' + exponent;
  }
  return String(rounded);
}

/* --------------------------------------------------------------------------
   Small pure helpers used by the UI (and unit-tested).
   ------------------------------------------------------------------------ */

// "+/-" button: negate the whole current expression, or un-negate it.
function toggleSignExpression(expr) {
  const trimmed = String(expr || '').trim();
  if (!trimmed) return '-';
  if (/^-?\d*\.?\d+$/.test(trimmed)) {
    return trimmed.startsWith('-') ? trimmed.slice(1) : '-' + trimmed;
  }
  if (trimmed.startsWith('-(') && trimmed.endsWith(')')) {
    return trimmed.slice(2, -1);
  }
  return '-(' + trimmed + ')';
}

// Backspace: remove a whole function name ("sin(") in one press, else 1 char.
function deleteLastToken(expr) {
  const text = String(expr || '');
  const fnMatch = text.match(/(sin|cos|tan|asin|acos|atan|ln|log|sqrt|cbrt|abs|exp)\($/);
  if (fnMatch) return text.slice(0, text.length - fnMatch[0].length);
  if (text.endsWith(' mod ')) return text.slice(0, -5);
  return text.slice(0, -1);
}

/* ==========================================================================
   Browser UI — everything below only runs in a browser.
   ========================================================================== */
if (typeof document !== 'undefined') {
  const STORAGE_KEYS = {
    history: 'calculator.history.v1',
    theme: 'calculator.theme.v1',
    mode: 'calculator.mode.v1',
    angle: 'calculator.angle.v1',
  };
  const HISTORY_LIMIT = 100;

  const els = {
    expression: document.getElementById('display-expression'),
    main: document.getElementById('display-main'),
    preview: document.getElementById('display-preview'),
    memoryIndicator: document.getElementById('memory-indicator'),
    scientificPad: document.getElementById('scientific-pad'),
    modeToggle: document.getElementById('mode-toggle'),
    angleToggle: document.getElementById('angle-toggle'),
    themeToggle: document.getElementById('theme-toggle'),
    historyList: document.getElementById('history-list'),
    historyEmpty: document.getElementById('history-empty'),
    clearHistory: document.getElementById('clear-history'),
    liveRegion: document.getElementById('live-region'),
  };

  const state = {
    expr: '',
    lastExpression: '',   // shown on the small line after "="
    justEvaluated: false,
    hasError: false,
    memory: 0,
    hasMemory: false,
    angleMode: 'deg',
    scientific: false,
    history: [],
  };

  /* ----- storage helpers (localStorage may be unavailable, e.g. some
           file:// or private-mode setups — degrade gracefully) ----- */
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  /* ----- theme ----- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    els.themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    els.themeToggle.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
    );
    els.themeToggle.querySelector('.theme-icon').textContent = theme === 'dark' ? '☀' : '☾';
  }

  function initTheme() {
    const saved = storageGet(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  els.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const nextTheme = current === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    storageSet(STORAGE_KEYS.theme, nextTheme);
  });

  /* ----- scientific / angle mode ----- */
  function applyMode(scientific) {
    state.scientific = scientific;
    els.scientificPad.hidden = !scientific;
    els.modeToggle.setAttribute('aria-expanded', String(scientific));
    els.modeToggle.textContent = scientific ? 'Standard' : 'Scientific';
    storageSet(STORAGE_KEYS.mode, scientific ? 'scientific' : 'standard');
  }

  els.modeToggle.addEventListener('click', () => applyMode(!state.scientific));

  function applyAngle(mode) {
    state.angleMode = mode;
    els.angleToggle.textContent = mode.toUpperCase();
    els.angleToggle.setAttribute(
      'aria-label',
      'Angle unit: ' + (mode === 'deg' ? 'degrees' : 'radians') + '. Activate to switch.'
    );
    storageSet(STORAGE_KEYS.angle, mode);
    render();
  }

  els.angleToggle.addEventListener('click', () => {
    applyAngle(state.angleMode === 'deg' ? 'rad' : 'deg');
  });

  /* ----- history ----- */
  function loadHistory() {
    try {
      const parsed = JSON.parse(storageGet(STORAGE_KEYS.history) || '[]');
      if (Array.isArray(parsed)) {
        state.history = parsed.filter(
          (item) => item && typeof item.expression === 'string' && typeof item.result === 'string'
        ).slice(0, HISTORY_LIMIT);
      }
    } catch (e) {
      state.history = [];
    }
  }

  function saveHistory() {
    storageSet(STORAGE_KEYS.history, JSON.stringify(state.history));
  }

  function renderHistory() {
    els.historyList.innerHTML = '';
    els.historyEmpty.hidden = state.history.length > 0;
    els.clearHistory.disabled = state.history.length === 0;

    state.history.forEach((item) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'history-item';
      button.setAttribute(
        'aria-label',
        'Reuse result ' + item.result + ' from ' + item.expression
      );

      const exprSpan = document.createElement('span');
      exprSpan.className = 'history-expression';
      exprSpan.textContent = pretty(item.expression) + ' =';

      const resultSpan = document.createElement('span');
      resultSpan.className = 'history-result';
      resultSpan.textContent = item.result;

      button.appendChild(exprSpan);
      button.appendChild(resultSpan);
      button.addEventListener('click', () => {
        state.expr = item.result;
        state.lastExpression = item.expression + ' =';
        state.justEvaluated = true;
        state.hasError = false;
        render();
      });

      li.appendChild(button);
      els.historyList.appendChild(li);
    });
  }

  els.clearHistory.addEventListener('click', () => {
    state.history = [];
    saveHistory();
    renderHistory();
    announce('History cleared');
  });

  /* ----- display ----- */
  function announce(message) {
    els.liveRegion.textContent = message;
  }

  // Internal expression uses ASCII (* / - sqrt); display uses \u00d7 \u00f7 \u2212 \u221a.
  function pretty(text) {
    return String(text)
      .replace(/sqrt\(/g, '\u221a(')
      .replace(/\*/g, '\u00d7')
      .replace(/\//g, '\u00f7')
      .replace(/-/g, '\u2212');
  }

  function render() {
    els.expression.textContent = state.lastExpression ? pretty(state.lastExpression) : '\u00a0';
    els.main.textContent = state.hasError ? 'Error' : (state.expr ? pretty(state.expr) : '0');
    els.main.classList.toggle('is-error', state.hasError);
    els.memoryIndicator.hidden = !state.hasMemory;

    // Live preview while typing a non-trivial expression.
    let preview = '';
    if (!state.hasError && !state.justEvaluated && state.expr &&
        /[+\-*/^%!()]|sin|cos|tan|ln|log|sqrt|mod/.test(state.expr)) {
      try {
        preview = '= ' + formatResult(evaluateExpression(state.expr, { angleMode: state.angleMode }));
      } catch (e) {
        preview = '';
      }
    }
    els.preview.textContent = preview;
  }

  /* ----- input handling ----- */
  const OPERATOR_CHARS = '+-*/^';

  function inputValue(value) {
    if (state.hasError) {
      state.expr = '';
      state.lastExpression = '';
      state.hasError = false;
      state.justEvaluated = false;
    }

    const isOperator = value.length === 1 && OPERATOR_CHARS.includes(value);
    const isPercentOrFactorial = value === '%' || value === '!';

    if (state.justEvaluated) {
      if (isOperator || isPercentOrFactorial) {
        // Continue calculating from the result: expr already holds it.
        state.lastExpression = '';
      } else {
        // Digit / '.' / '(' / function / constant starts a fresh entry.
        state.expr = '';
        state.lastExpression = '';
      }
      state.justEvaluated = false;
    }

    if (isOperator && state.expr === '' && value !== '-') {
      return; // nothing to operate on yet (leading '-' is allowed)
    }

    // Replace a trailing operator instead of stacking "5+*3".
    if (isOperator && state.expr.length > 0) {
      const last = state.expr[state.expr.length - 1];
      if (OPERATOR_CHARS.includes(last) && !(value === '-' && (last === '*' || last === '/' || last === '^'))) {
        state.expr = state.expr.slice(0, -1);
      }
    }

    // One decimal point per number.
    if (value === '.') {
      const currentNumber = state.expr.split(/[+\-*/^()%! ]/).pop();
      if (currentNumber.includes('.')) return;
      if (currentNumber === '') state.expr += '0';
    }

    state.expr += value;
    render();
  }

  function inputFunction(name) {
    // After "=", wrap the result: sin(30) from a result of 30.
    if (state.justEvaluated && !state.hasError && state.expr) {
      state.expr = name + '(' + state.expr + ')';
      state.lastExpression = '';
      state.justEvaluated = false;
      render();
      return;
    }
    inputValue(name + '(');
  }

  function clearAll() {
    state.expr = '';
    state.lastExpression = '';
    state.justEvaluated = false;
    state.hasError = false;
    render();
  }

  function backspace() {
    if (state.hasError) { clearAll(); return; }
    state.expr = deleteLastToken(state.expr);
    state.justEvaluated = false;
    render();
  }

  function equals() {
    if (!state.expr || state.hasError) return;
    const expression = state.expr;
    try {
      const result = formatResult(evaluateExpression(expression, { angleMode: state.angleMode }));
      if (result === 'Error') throw new CalculatorError('Invalid operation');
      state.lastExpression = expression + ' =';
      state.expr = result;
      state.justEvaluated = true;
      state.hasError = false;
      state.history.unshift({ expression, result, at: Date.now() });
      state.history = state.history.slice(0, HISTORY_LIMIT);
      saveHistory();
      renderHistory();
      announce(expression + ' equals ' + result);
    } catch (err) {
      state.lastExpression = expression + ' =';
      state.hasError = true;
      state.justEvaluated = false;
      announce('Error: ' + (err && err.message ? err.message : 'invalid expression'));
    }
    render();
  }

  function currentValue() {
    // Numeric value of what's on screen, or null if it isn't valid yet.
    if (state.hasError || !state.expr) return null;
    try {
      return evaluateExpression(state.expr, { angleMode: state.angleMode });
    } catch (e) {
      return null;
    }
  }

  function memoryAction(action) {
    if (action === 'mc') {
      state.memory = 0;
      state.hasMemory = false;
      announce('Memory cleared');
    } else if (action === 'mr') {
      if (!state.hasMemory) return;
      const value = formatResult(state.memory);
      if (state.justEvaluated || state.hasError || !state.expr) {
        state.expr = value;
        state.lastExpression = '';
        state.justEvaluated = true;
        state.hasError = false;
      } else {
        // Parenthesised so negatives / exponent form insert safely.
        inputValue('(' + value + ')');
        return;
      }
    } else if (action === 'm-plus' || action === 'm-minus') {
      const value = currentValue();
      if (value === null) return;
      state.memory += action === 'm-plus' ? value : -value;
      state.hasMemory = true;
      announce('Memory: ' + formatResult(state.memory));
    }
    render();
  }

  function handleAction(action) {
    switch (action) {
      case 'clear': clearAll(); break;
      case 'backspace': backspace(); break;
      case 'equals': equals(); break;
      case 'negate':
        if (state.hasError) { clearAll(); break; }
        state.expr = toggleSignExpression(state.expr);
        state.justEvaluated = false;
        render();
        break;
      case 'square':
        if (state.expr && !state.hasError) {
          state.expr = '(' + state.expr + ')^2';
          state.lastExpression = '';
          state.justEvaluated = false;
          render();
        }
        break;
      case 'reciprocal':
        if (state.hasError) { clearAll(); break; }
        state.expr = state.expr ? '1/(' + state.expr + ')' : '1/(';
        state.lastExpression = '';
        state.justEvaluated = false;
        render();
        break;
      case 'mc': case 'mr': case 'm-plus': case 'm-minus':
        memoryAction(action);
        break;
      default: break;
    }
  }

  /* ----- button wiring (event delegation) ----- */
  document.querySelector('.calculator').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.insert !== undefined) inputValue(button.dataset.insert);
    else if (button.dataset.fn !== undefined) inputFunction(button.dataset.fn);
    else if (button.dataset.action !== undefined) handleAction(button.dataset.action);
  });

  /* ----- keyboard support ----- */
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;

    if (/^[0-9.]$/.test(key) || '+-*/^%!()'.includes(key)) {
      event.preventDefault();
      inputValue(key);
    } else if (key === 'Enter' || key === '=') {
      event.preventDefault();
      equals();
    } else if (key === 'Backspace') {
      event.preventDefault();
      backspace();
    } else if (key === 'Escape') {
      event.preventDefault();
      clearAll();
    } else if (key === 'Delete') {
      event.preventDefault();
      clearAll();
    }
  });

  /* ----- init ----- */
  initTheme();
  loadHistory();
  renderHistory();
  applyMode(storageGet(STORAGE_KEYS.mode) === 'scientific');
  applyAngle(storageGet(STORAGE_KEYS.angle) === 'rad' ? 'rad' : 'deg');
  render();
}

/* Node export guard: lets calculator.test.js require the pure logic
   without a DOM, and is a no-op in the browser. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CalculatorError,
    tokenize,
    evaluateExpression,
    formatResult,
    toggleSignExpression,
    deleteLastToken,
  };
}
