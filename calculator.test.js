'use strict';

/* Tests for the calculator's pure logic (tokenizer, parser, formatting).
   Run with:  node calculator.test.js      (or: node --test)
   Uses only Node's built-in test runner and assert — no dependencies. */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  CalculatorError,
  tokenize,
  evaluateExpression,
  formatResult,
  toggleSignExpression,
  deleteLastToken,
} = require('./app.js');

const ev = (expr, options) => evaluateExpression(expr, options);
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be ≈ ${expected}`);

describe('basic arithmetic', () => {
  it('adds, subtracts, multiplies, divides', () => {
    assert.equal(ev('2+3'), 5);
    assert.equal(ev('10-4'), 6);
    assert.equal(ev('6*7'), 42);
    assert.equal(ev('20/4'), 5);
    assert.equal(ev('7/2'), 3.5);
  });

  it('respects operator precedence', () => {
    assert.equal(ev('2+3*4'), 14);
    assert.equal(ev('10-2*3'), 4);
    assert.equal(ev('2*3+4*5'), 26);
  });

  it('handles parentheses', () => {
    assert.equal(ev('(2+3)*4'), 20);
    assert.equal(ev('((1+2)*(3+4))'), 21);
    assert.equal(ev('100/(4*5)'), 5);
  });

  it('handles decimals', () => {
    close(ev('0.1+0.2'), 0.3);
    assert.equal(ev('.5*2'), 1);
    assert.equal(ev('1.5+2.25'), 3.75);
  });

  it('handles unary minus and plus', () => {
    assert.equal(ev('-5+3'), -2);
    assert.equal(ev('5*-3'), -15);
    assert.equal(ev('--5'), 5);
    assert.equal(ev('-(2+3)'), -5);
    assert.equal(ev('+7'), 7);
  });

  it('ignores whitespace', () => {
    assert.equal(ev('  2 +  3 * ( 4 - 1 ) '), 11);
  });
});

describe('powers, percent, factorial, modulo', () => {
  it('evaluates powers, right-associative', () => {
    assert.equal(ev('2^10'), 1024);
    assert.equal(ev('2^3^2'), 512); // 2^(3^2), not (2^3)^2
    assert.equal(ev('2^-3'), 0.125);
    assert.equal(ev('9^0.5'), 3);
    assert.equal(ev('-2^2'), -4); // unary minus binds looser than ^
  });

  it('treats % as postfix percent', () => {
    assert.equal(ev('50%'), 0.5);
    assert.equal(ev('200*10%'), 20);
    close(ev('80+25%'), 80.25);
    assert.equal(ev('(40+10)%'), 0.5);
  });

  it('evaluates factorials', () => {
    assert.equal(ev('5!'), 120);
    assert.equal(ev('0!'), 1);
    assert.equal(ev('3!+1'), 7);
    assert.equal(ev('(2+2)!'), 24);
  });

  it('evaluates mod (remainder)', () => {
    assert.equal(ev('10 mod 3'), 1);
    assert.equal(ev('10mod3'), 1);
    assert.equal(ev('7.5 mod 2'), 1.5);
  });
});

describe('implicit multiplication and constants', () => {
  it('multiplies implicitly before parentheses', () => {
    assert.equal(ev('2(3+4)'), 14);
    assert.equal(ev('(1+2)(3+4)'), 21);
  });

  it('knows pi and e', () => {
    close(ev('pi'), Math.PI);
    close(ev('e'), Math.E);
    close(ev('2pi'), 2 * Math.PI);
    close(ev('2π'), 2 * Math.PI); // display symbol accepted
  });

  it('multiplies implicitly before functions', () => {
    close(ev('2sqrt(9)'), 6);
    close(ev('3sin(30)'), 1.5);
  });

  it('accepts display symbols × ÷ − √', () => {
    assert.equal(ev('6×7'), 42);
    assert.equal(ev('20÷4'), 5);
    assert.equal(ev('9−4'), 5);
    assert.equal(ev('√(16)'), 4);
  });

  it('supports scientific notation without eating Euler e', () => {
    assert.equal(ev('1.2e3'), 1200);
    assert.equal(ev('1e-3'), 0.001);
    close(ev('2e'), 2 * Math.E);
  });
});

describe('scientific functions', () => {
  it('does trig in degrees by default', () => {
    close(ev('sin(30)'), 0.5);
    close(ev('cos(60)'), 0.5);
    close(ev('tan(45)'), 1);
    close(ev('sin(90)'), 1);
  });

  it('does trig in radians when asked', () => {
    close(ev('sin(pi/2)', { angleMode: 'rad' }), 1);
    close(ev('cos(0)', { angleMode: 'rad' }), 1);
  });

  it('does inverse trig, returning degrees by default', () => {
    close(ev('asin(0.5)'), 30);
    close(ev('acos(0.5)'), 60);
    close(ev('atan(1)'), 45);
  });

  it('does logarithms and roots', () => {
    assert.equal(ev('log(1000)'), 3);
    close(ev('ln(e)'), 1);
    assert.equal(ev('sqrt(144)'), 12);
    assert.equal(ev('cbrt(27)'), 3);
    assert.equal(ev('abs(-7)'), 7);
    close(ev('exp(1)'), Math.E);
  });

  it('nests functions', () => {
    assert.equal(ev('sqrt(sqrt(81))'), 3);
    close(ev('sin(cos(0)*30)'), 0.5);
  });
});

describe('error handling — throws CalculatorError, never crashes', () => {
  it('rejects division and modulo by zero', () => {
    assert.throws(() => ev('1/0'), CalculatorError);
    assert.throws(() => ev('0/0'), CalculatorError);
    assert.throws(() => ev('5 mod 0'), CalculatorError);
    assert.throws(() => ev('0^-1'), CalculatorError);
  });

  it('rejects domain errors', () => {
    assert.throws(() => ev('sqrt(-1)'), CalculatorError);
    assert.throws(() => ev('log(0)'), CalculatorError);
    assert.throws(() => ev('ln(-5)'), CalculatorError);
    assert.throws(() => ev('asin(2)'), CalculatorError);
    assert.throws(() => ev('tan(90)'), CalculatorError);
    assert.throws(() => ev('(-1)!'), CalculatorError);
    assert.throws(() => ev('2.5!'), CalculatorError);
  });

  it('rejects malformed expressions', () => {
    for (const bad of ['', '   ', '2+', '*3', '(2+3', '2+3)', '()', '2**3', 'sin 30', 'foo(1)', '2..3', '5@2']) {
      assert.throws(() => ev(bad), CalculatorError, `should reject: ${JSON.stringify(bad)}`);
    }
  });

  it('rejects overflow instead of returning Infinity', () => {
    assert.throws(() => ev('10^400'), CalculatorError);
    assert.throws(() => ev('171!'), CalculatorError);
  });
});

describe('formatResult', () => {
  it('hides floating-point noise', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
    assert.equal(formatResult(1 / 3), '0.333333333333');
  });

  it('formats plain numbers and zero', () => {
    assert.equal(formatResult(42), '42');
    assert.equal(formatResult(-7.5), '-7.5');
    assert.equal(formatResult(0), '0');
    assert.equal(formatResult(-0), '0');
  });

  it('uses exponent notation for very large/small values', () => {
    assert.equal(formatResult(1.5e21), '1.5e+21');
    assert.equal(formatResult(2.5e-12), '2.5e-12');
  });

  it('returns Error for NaN / Infinity', () => {
    assert.equal(formatResult(NaN), 'Error');
    assert.equal(formatResult(Infinity), 'Error');
    assert.equal(formatResult(-Infinity), 'Error');
  });
});

describe('UI helpers', () => {
  it('toggleSignExpression negates and un-negates', () => {
    assert.equal(toggleSignExpression('5'), '-5');
    assert.equal(toggleSignExpression('-5'), '5');
    assert.equal(toggleSignExpression('2+3'), '-(2+3)');
    assert.equal(toggleSignExpression('-(2+3)'), '2+3');
    assert.equal(toggleSignExpression(''), '-');
  });

  it('deleteLastToken removes functions whole, else one char', () => {
    assert.equal(deleteLastToken('2+sin('), '2+');
    assert.equal(deleteLastToken('sqrt('), '');
    assert.equal(deleteLastToken('10 mod '), '10');
    assert.equal(deleteLastToken('123'), '12');
    assert.equal(deleteLastToken(''), '');
  });

  it('tokenize produces the expected token stream', () => {
    const types = tokenize('2+sin(30)').map((t) => t.type);
    assert.deepEqual(types, ['number', 'operator', 'function', 'lparen', 'number', 'rparen']);
  });
});
