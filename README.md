# Calculator

A complete **standard + scientific calculator** for the browser, built with pure
HTML, CSS and JavaScript — **zero dependencies, no build step, works offline**
(including straight from `file://`).

## Features

### Standard mode
- Addition, subtraction, multiplication, division with correct operator precedence
- Percent (`50% = 0.5`, `200 × 10% = 20`), `±` sign toggle, decimal point
- `AC` (all clear) and `⌫` (backspace — removes a whole function like `sin(` in one press)
- Live preview of the result while you type
- Continue calculating from a result (`2 + 3 =` then `× 4 =` → `20`), or just start typing a number for a fresh entry

### Scientific mode
Toggle with the **Scientific / Standard** button (your choice is remembered):
- `sin`, `cos`, `tan` and inverses `sin⁻¹`, `cos⁻¹`, `tan⁻¹`
- **DEG / RAD** angle-unit switch (remembered)
- `ln`, `log` (base 10), `√`, `x²`, `xʸ` (power), `x!` (factorial), `1/x`, `|x|`
- Constants `π` and `e`, parentheses, `mod` (remainder), `EXP` (×10ⁿ)
- Implicit multiplication: `2(3+4)`, `2π`, `(1+2)(3+4)`, `3sin(30)` all just work
- Pressing a function right after `=` wraps the result, e.g. `30 =` then `sin` → `sin(30)`

### Memory
- `MC` clear · `MR` recall · `M+` add current value · `M−` subtract current value
- An **M** indicator on the display shows when memory holds a value

### History
- Every completed calculation is saved (up to the last 100) in `localStorage`
- **Click any history item to reuse its result**
- **Clear history** button wipes the list
- History survives page reloads

### Themes & accessibility
- Dark / light theme toggle (☾ / ☀), remembered across visits; first visit follows your OS preference
- Fully responsive — history sits beside the calculator on wide screens, below it on phones; the scientific pad collapses on small screens
- ARIA labels on every key, visible focus rings, screen-reader announcements of results and errors, `prefers-reduced-motion` respected

### Safe by design
Expressions are evaluated by a hand-written **tokenizer + recursive-descent parser** —
never `eval()`. Invalid input (division by zero, `√(-1)`, unbalanced brackets, …)
shows **Error** with a spoken explanation instead of crashing, and the next keypress
starts fresh. Floating-point noise is cleaned up, so `0.1 + 0.2 = 0.3`.

## How to run

**Option 1 — just open it:** download/clone the repo and open `index.html` in any browser. No server needed.

```bash
git clone https://github.com/ahmad786-coder/Calculator.git
cd Calculator
# open index.html in your browser
```

**Option 2 — GitHub Pages:** in the repo go to **Settings → Pages**, choose
*Deploy from a branch*, select the `main` branch and `/ (root)`, then save.
The calculator will be live at `https://ahmad786-coder.github.io/Calculator/`
(the `index.html` at the repo root is served automatically).

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `0`–`9`, `.` | Digits and decimal point |
| `+` `-` `*` `/` | Add, subtract, multiply, divide |
| `%` `^` `!` `(` `)` | Percent, power, factorial, parentheses |
| `Enter` or `=` | Equals |
| `Backspace` | Delete last entry |
| `Esc` or `Delete` | All clear |

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page structure — display, toolbar, memory row, both keypads, history panel |
| `style.css` | All styling; CSS variables drive the light/dark themes |
| `app.js` | Expression tokenizer/parser/evaluator + UI logic (history, theme, memory, keyboard) |
| `calculator.test.js` | Node test suite for the evaluator and helpers |

## Tests

The pure calculation logic is exported from `app.js` (via a `module.exports`
guard that is a no-op in the browser), so it can be unit-tested in Node with
no dependencies:

```bash
node calculator.test.js   # or: node --test
```

31 tests cover precedence, parentheses, powers, percent, factorial, modulo,
implicit multiplication, constants, trig in degrees/radians, logarithms,
error handling (division by zero, domain errors, malformed input, overflow),
result formatting, and the sign-toggle/backspace helpers.

## Tech

- HTML5, CSS3 (custom properties, grid, flexbox), vanilla JavaScript (ES6+)
- `localStorage` for history, theme, mode and angle-unit persistence
- Node's built-in test runner for tests — nothing to `npm install`

## About the original practice files

This repo started as a practice playground, and those original files are kept
as-is for reference — they are not part of the calculator app:

- `practice.html`, `practice.css`, `practice.js` — the first basic calculator attempt
- `cart.html`, `cart.css`, `script.js` — a shopping-cart practice exercise

The finished calculator lives in `index.html` + `style.css` + `app.js` above.
