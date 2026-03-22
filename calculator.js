/**
 * Calculator - 核心逻辑模块
 * 包含：表达式解析器、计算引擎、UI 交互管理、历史记录管理
 */

(function () {
  'use strict';

  // ==================== Expression Parser ====================
  class ExpressionParser {
    constructor(expression, useDegrees = true) {
      this.expr = expression.replace(/\s/g, '');
      this.pos = 0;
      this.useDegrees = useDegrees;
    }

    parse() {
      if (!this.expr) throw new Error('空表达式');
      const result = this.parseExpression();
      if (this.pos < this.expr.length) {
        throw new Error('意外字符: ' + this.expr[this.pos]);
      }
      return result;
    }

    // expression = term (('+' | '-') term)*
    parseExpression() {
      let result = this.parseTerm();
      while (this.pos < this.expr.length) {
        const op = this.peek();
        if (op === '+' || op === '−' || op === '-') {
          this.advance();
          const right = this.parseTerm();
          result = op === '+' ? result + right : result - right;
        } else {
          break;
        }
      }
      return result;
    }

    // term = power (('*' | '×' | '/' | '÷') power)*
    parseTerm() {
      let result = this.parsePower();
      while (this.pos < this.expr.length) {
        const op = this.peek();
        if (op === '*' || op === '×' || op === '/' || op === '÷') {
          this.advance();
          const right = this.parsePower();
          if (op === '/' || op === '÷') {
            if (right === 0) throw new Error('除以零');
            result = result / right;
          } else {
            result = result * right;
          }
        } else {
          break;
        }
      }
      return result;
    }

    // power = unary ('^' unary)*
    parsePower() {
      let base = this.parseUnary();
      if (this.pos < this.expr.length && this.peek() === '^') {
        this.advance();
        const exp = this.parsePower(); // right-associative
        base = Math.pow(base, exp);
      }
      return base;
    }

    // unary = ('-')? postfix
    parseUnary() {
      if (this.pos < this.expr.length && this.peek() === '-') {
        this.advance();
        return -this.parseUnary();
      }
      if (this.pos < this.expr.length && this.peek() === '+') {
        this.advance();
      }
      return this.parsePostfix();
    }

    // postfix = atom ('!')?
    parsePostfix() {
      let val = this.parseAtom();
      while (this.pos < this.expr.length && this.peek() === '!') {
        this.advance();
        val = this.factorial(val);
      }
      return val;
    }

    // atom = number | constant | function | '(' expression ')'
    parseAtom() {
      if (this.pos >= this.expr.length) throw new Error('表达式不完整');

      const ch = this.peek();

      // Parenthesized expression
      if (ch === '(') {
        this.advance();
        const result = this.parseExpression();
        if (this.pos >= this.expr.length || this.peek() !== ')') {
          throw new Error('缺少右括号');
        }
        this.advance();
        return result;
      }

      // Functions
      if (this.isAlpha(ch)) {
        return this.parseFunctionOrConstant();
      }

      // Number
      if (this.isDigit(ch) || ch === '.') {
        return this.parseNumber();
      }

      throw new Error('意外字符: ' + ch);
    }

    parseFunctionOrConstant() {
      const start = this.pos;
      let name = '';

      while (this.pos < this.expr.length && this.isAlpha(this.peek())) {
        name += this.peek();
        this.advance();
      }

      const func = this.getFunction(name);
      if (func !== undefined) {
        // It's a function, expect '('
        if (this.pos >= this.expr.length || this.peek() !== '(') {
          throw new Error(name + ' 需要参数');
        }
        this.advance(); // consume '('
        const arg = this.parseExpression();
        if (this.pos >= this.expr.length || this.peek() !== ')') {
          throw new Error('缺少右括号');
        }
        this.advance(); // consume ')'
        return func(arg);
      }

      // Constants
      const constant = this.getConstant(name);
      if (constant !== undefined) return constant;

      throw new Error('未知标识符: ' + name);
    }

    parseNumber() {
      const start = this.pos;
      let hasDecimal = false;

      // Handle scientific notation like 1E5 or .5E-3
      while (this.pos < this.expr.length) {
        const ch = this.peek();
        if (this.isDigit(ch)) {
          this.advance();
        } else if (ch === '.' && !hasDecimal) {
          hasDecimal = true;
          this.advance();
        } else if ((ch === 'E' || ch === 'e') && this.pos > start) {
          this.advance();
          if (this.pos < this.expr.length && (this.peek() === '+' || this.peek() === '-' || this.peek() === '−')) {
            this.advance();
          }
          // Must have at least one digit after E
          if (this.pos < this.expr.length && this.isDigit(this.peek())) {
            while (this.pos < this.expr.length && this.isDigit(this.peek())) {
              this.advance();
            }
          } else {
            throw new Error('科学记数法格式错误');
          }
          break;
        } else {
          break;
        }
      }

      const numStr = this.expr.substring(start, this.pos);
      const val = parseFloat(numStr);
      if (isNaN(val)) throw new Error('无效数字: ' + numStr);
      return val;
    }

    getFunction(name) {
      const deg = this.useDegrees;
      const toRad = deg ? (x) => (x * Math.PI) / 180 : (x) => x;
      const fromRad = deg ? (x) => (x * 180) / Math.PI : (x) => x;
      const cos = (x) => Math.cos(toRad(x));
      const sin = (x) => Math.sin(toRad(x));
      const tan = (x) => Math.tan(toRad(x));

      const funcs = {
        sin: (x) => sin(x),
        cos: (x) => cos(x),
        tan: (x) => {
          const r = toRad(x);
          if (Math.abs(Math.cos(r)) < 1e-15) throw new Error('tan 未定义');
          return Math.tan(r);
        },
        asin: (x) => {
          if (x < -1 || x > 1) throw new Error('asin 域错误');
          return fromRad(Math.asin(x));
        },
        acos: (x) => {
          if (x < -1 || x > 1) throw new Error('acos 域错误');
          return fromRad(Math.acos(x));
        },
        atan: (x) => fromRad(Math.atan(x)),
        log: (x) => {
          if (x <= 0) throw new Error('log 域错误');
          return Math.log10(x);
        },
        ln: (x) => {
          if (x <= 0) throw new Error('ln 域错误');
          return Math.log(x);
        },
        sqrt: (x) => {
          if (x < 0) throw new Error('sqrt 域错误');
          return Math.sqrt(x);
        },
        cuberoot: (x) => Math.cbrt(x),
        abs: (x) => Math.abs(x),
        exp: (x) => Math.exp(x),
        pow10: (x) => Math.pow(10, x),
        square: (x) => x * x,
        cube: (x) => x * x * x,
        inv: (x) => {
          if (x === 0) throw new Error('除以零');
          return 1 / x;
        },
      };

      return funcs[name];
    }

    getConstant(name) {
      const constants = {
        pi: Math.PI,
        PI: Math.PI,
        e: Math.E,
        E: Math.E,
      };
      // Only return E as constant if it's not part of a number like "1E5"
      if (name === 'E' || name === 'e') {
        // Check if previous char is a digit
        if (this.pos > 1 && this.isDigit(this.expr[this.pos - name.length - 1])) {
          return undefined; // Part of scientific notation
        }
      }
      return constants[name];
    }

    factorial(n) {
      if (n < 0) throw new Error('阶乘域错误');
      if (n > 170) throw new Error('数值溢出');
      if (!Number.isInteger(n)) {
        // Gamma function approximation for non-integers
        return this.gamma(n + 1);
      }
      if (n === 0 || n === 1) return 1;
      let result = 1;
      for (let i = 2; i <= n; i++) result *= i;
      return result;
    }

    // Stirling's approximation for gamma function
    gamma(z) {
      if (z < 0.5) {
        return Math.PI / (Math.sin(Math.PI * z) * this.gamma(1 - z));
      }
      z -= 1;
      const g = 7;
      const c = [
        0.99999999999980993, 676.5203681218851, -1259.1392167224028,
        771.32342877765313, -176.61502916214059, 12.507343278686905,
        -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
      ];
      let x = c[0];
      for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
      const t = z + g + 0.5;
      return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
    }

    peek() {
      return this.expr[this.pos];
    }

    advance() {
      this.pos++;
    }

    isDigit(ch) {
      return ch >= '0' && ch <= '9';
    }

    isAlpha(ch) {
      return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
    }
  }

  // ==================== Calculator App ====================
  class Calculator {
    constructor() {
      // State
      this.expression = '';
      this.currentValue = '0';
      this.lastResult = null;
      this.isNewInput = true;
      this.useDegrees = true;
      this.isScientificMode = false;
      this.maxExpressionLength = 200;
      this.errorTimeout = null;

      // History
      this.history = this.loadHistory();
      this.maxHistoryItems = 50;

      // DOM Elements
      this.els = {
        displayExpression: document.getElementById('displayExpression'),
        displayResult: document.getElementById('displayResult'),
        displayError: document.getElementById('displayError'),
        scientificButtons: document.getElementById('scientificButtons'),
        angleToggle: document.getElementById('angleToggle'),
        historyPanel: document.getElementById('historyPanel'),
        historyList: document.getElementById('historyList'),
        historyClearBtn: document.getElementById('historyClearBtn'),
        historyToggleBtn: document.getElementById('historyToggleBtn'),
        calculator: document.getElementById('calculator'),
      };

      this.init();
    }

    init() {
      this.bindButtons();
      this.bindKeyboard();
      this.bindModeSwitch();
      this.bindAngleToggle();
      this.bindHistory();
      this.renderHistory();
    }

    // ==================== Button Events ====================
    bindButtons() {
      this.els.calculator.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn');
        if (!btn) return;

        const action = btn.dataset.action;
        const value = btn.dataset.value;

        switch (action) {
          case 'number': this.inputNumber(value); break;
          case 'operator': this.inputOperator(value); break;
          case 'decimal': this.inputDecimal(); break;
          case 'equals': this.calculate(); break;
          case 'clear': this.clear(); break;
          case 'toggle-sign': this.toggleSign(); break;
          case 'percent': this.percent(); break;
          case 'insert': this.insertToExpression(value); break;
          case 'function': this.applyFunction(value); break;
        }

        // Visual feedback
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 150);
      });
    }

    // ==================== Keyboard Events ====================
    bindKeyboard() {
      document.addEventListener('keydown', (e) => {
        const key = e.key;
        let handled = true;

        if (this.isDigit(key)) {
          this.inputNumber(key);
        } else if (key === '.') {
          this.inputDecimal();
        } else if (key === '+' || key === '-') {
          this.inputOperator(key);
        } else if (key === '*') {
          this.inputOperator('×');
        } else if (key === '/') {
          e.preventDefault();
          this.inputOperator('÷');
        } else if (key === 'Enter' || key === '=') {
          this.calculate();
        } else if (key === 'Escape' || key === 'Delete') {
          this.clear();
        } else if (key === 'Backspace') {
          this.backspace();
        } else if (key === '%') {
          this.percent();
        } else if (key === '(' || key === ')') {
          this.insertToExpression(key);
        } else if (key === '^') {
          this.insertToExpression('^');
        } else if (key === '!') {
          this.insertToExpression('!');
        } else {
          handled = false;
        }

        // Highlight corresponding button
        if (handled) {
          this.highlightButton(key);
        }
      });
    }

    highlightButton(key) {
      const keyMap = {
        '0': '[data-value="0"]',
        '1': '[data-value="1"]',
        '2': '[data-value="2"]',
        '3': '[data-value="3"]',
        '4': '[data-value="4"]',
        '5': '[data-value="5"]',
        '6': '[data-value="6"]',
        '7': '[data-value="7"]',
        '8': '[data-value="8"]',
        '9': '[data-value="9"]',
        '.': '[data-action="decimal"]',
        '+': '[data-value="+"]',
        '-': '[data-value="−"]',
        '*': '[data-value="×"]',
        '/': '[data-value="÷"]',
        'Enter': '[data-action="equals"]',
        '=': '[data-action="equals"]',
        'Escape': '[data-action="clear"]',
        'Delete': '[data-action="clear"]',
        '%': '[data-action="percent"]',
        '(': '[data-value="("]',
        ')': '[data-value=")"]',
        '^': '[data-value="^"]',
        '!': '[data-value="!"]',
      };

      const selector = keyMap[key];
      if (!selector) return;

      // For + and - operators, match either display character
      let finalSelector = selector;
      if (key === '-') finalSelector = '[data-value="−"]';

      const btn = this.els.calculator.querySelector(finalSelector);
      if (btn) {
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 150);
      }
    }

    isDigit(key) {
      return key >= '0' && key <= '9';
    }

    // ==================== Input Handlers ====================
    inputNumber(num) {
      this.clearError();

      if (this.isNewInput) {
        this.currentValue = num;
        this.isNewInput = false;
      } else {
        if (this.currentValue === '0' && num !== '0') {
          this.currentValue = num;
        } else if (this.currentValue === '0' && num === '0') {
          return;
        } else {
          this.currentValue += num;
        }
      }

      this.updateDisplay();
    }

    inputOperator(op) {
      this.clearError();

      // Convert - to − for display consistency
      const displayOp = op === '-' ? '−' : op;

      if (this.lastResult !== null && this.expression === '') {
        // Continue from last result
        this.expression = this.formatNumber(this.lastResult) + ' ' + displayOp + ' ';
      } else if (this.isNewInput && this.expression) {
        // Replace last operator
        this.expression = this.expression.replace(/\s*[+−×÷]\s*$/, '') + ' ' + displayOp + ' ';
      } else {
        this.expression += this.currentValue + ' ' + displayOp + ' ';
      }

      this.currentValue = '0';
      this.isNewInput = true;
      this.lastResult = null;
      this.updateDisplay();
    }

    inputDecimal() {
      this.clearError();

      if (this.isNewInput) {
        this.currentValue = '0.';
        this.isNewInput = false;
      } else if (!this.currentValue.includes('.')) {
        this.currentValue += '.';
      }

      this.updateDisplay();
    }

    calculate() {
      this.clearError();

      let fullExpr = this.expression + this.currentValue;

      if (!fullExpr.trim() || fullExpr.trim() === '0') return;

      // Remove trailing operator
      fullExpr = fullExpr.replace(/\s*[+−×÷]\s*$/, '');
      if (!fullExpr.trim()) return;

      try {
        const parser = new ExpressionParser(fullExpr, this.useDegrees);
        const result = parser.parse();

        if (!isFinite(result)) {
          if (result === Infinity) {
            this.showError('结果为无穷大');
          } else {
            this.showError('结果无效');
          }
          return;
        }

        const displayExpr = fullExpr;
        const displayResult = this.formatNumber(result);

        // Add to history
        this.addHistory(displayExpr, displayResult);

        // Update state
        this.lastResult = result;
        this.expression = '';
        this.currentValue = displayResult;
        this.isNewInput = true;

        this.updateDisplay();
      } catch (err) {
        this.showError(err.message);
      }
    }

    clear() {
      this.expression = '';
      this.currentValue = '0';
      this.lastResult = null;
      this.isNewInput = true;
      this.clearError();
      this.updateDisplay();
    }

    backspace() {
      this.clearError();

      if (this.isNewInput) return;

      if (this.currentValue.length > 1) {
        this.currentValue = this.currentValue.slice(0, -1);
      } else {
        this.currentValue = '0';
        this.isNewInput = true;
      }

      this.updateDisplay();
    }

    toggleSign() {
      this.clearError();

      if (this.currentValue === '0') return;

      if (this.currentValue.startsWith('−') || this.currentValue.startsWith('-')) {
        this.currentValue = this.currentValue.substring(1);
      } else {
        this.currentValue = '−' + this.currentValue;
      }

      this.updateDisplay();
    }

    percent() {
      this.clearError();

      try {
        const val = parseFloat(this.currentValue.replace('−', '-'));
        if (isNaN(val)) throw new Error('无效数值');

        // If there's an expression before, percentage is relative
        if (this.expression) {
          // Extract the last number from expression
          const match = this.expression.match(/([\d.]+)\s*[+−×÷]\s*$/);
          if (match) {
            const base = parseFloat(match[1]);
            const pct = base * (val / 100);
            this.currentValue = this.formatNumber(pct);
          } else {
            this.currentValue = this.formatNumber(val / 100);
          }
        } else {
          this.currentValue = this.formatNumber(val / 100);
        }

        this.updateDisplay();
      } catch {
        this.showError('百分比计算错误');
      }
    }

    insertToExpression(value) {
      this.clearError();

      if (this.expression.length + this.currentValue.length >= this.maxExpressionLength) {
        this.showError('表达式过长');
        return;
      }

      // If we have a current value that hasn't been added, add it first
      if (!this.isNewInput) {
        this.expression += this.currentValue;
      }

      this.expression += value;
      this.currentValue = '0';
      this.isNewInput = true;
      this.lastResult = null;
      this.updateDisplay();
    }

    applyFunction(func) {
      this.clearError();

      try {
        const val = parseFloat(this.currentValue.replace('−', '-'));
        if (isNaN(val)) throw new Error('无效数值');

        let result;
        const parser = new ExpressionParser('', this.useDegrees);
        const fn = parser.getFunction(func);

        if (fn) {
          result = fn(val);
        } else {
          throw new Error('未知函数');
        }

        if (!isFinite(result)) throw new Error('结果无效');

        this.currentValue = this.formatNumber(result);
        this.isNewInput = true;
        this.updateDisplay();
      } catch (err) {
        this.showError(err.message);
      }
    }

    // ==================== Display ====================
    updateDisplay() {
      this.els.displayExpression.textContent = this.expression;

      const resultEl = this.els.displayResult;
      resultEl.textContent = this.currentValue;

      // Shrink font for long results
      if (this.currentValue.length > 12) {
        resultEl.classList.add('shrink');
      } else {
        resultEl.classList.remove('shrink');
      }

      // Update operator button highlight
      this.updateOperatorHighlight();
    }

    updateOperatorHighlight() {
      // Remove all active-op
      this.els.calculator.querySelectorAll('.btn-op.active-op').forEach((b) =>
        b.classList.remove('active-op')
      );

      if (!this.isNewInput || !this.expression) return;

      const match = this.expression.match(/([+−×÷])\s*$/);
      if (!match) return;

      const op = match[1];
      const opBtn = this.els.calculator.querySelector(
        `.btn-op[data-value="${op}"]`
      );
      if (opBtn) opBtn.classList.add('active-op');
    }

    showError(msg) {
      const errorEl = this.els.displayError;
      errorEl.textContent = msg;
      errorEl.classList.add('visible');

      if (this.errorTimeout) clearTimeout(this.errorTimeout);
      this.errorTimeout = setTimeout(() => {
        errorEl.classList.remove('visible');
      }, 3000);
    }

    clearError() {
      const errorEl = this.els.displayError;
      errorEl.classList.remove('visible');
      if (this.errorTimeout) {
        clearTimeout(this.errorTimeout);
        this.errorTimeout = null;
      }
    }

    formatNumber(num) {
      if (Number.isNaN(num)) return 'NaN';
      if (!Number.isFinite(num)) return num > 0 ? '∞' : '-∞';

      // Check if the number is an integer
      if (Number.isInteger(num) && Math.abs(num) < 1e15) {
        return num.toString();
      }

      // Format with up to 10 significant digits
      let str = num.toPrecision(10);

      // Remove trailing zeros after decimal point
      if (str.includes('.')) {
        str = str.replace(/\.?0+$/, '');
      }

      // Use scientific notation for very large or very small numbers
      if (str.length > 15) {
        str = num.toExponential(8);
        // Remove trailing zeros in scientific notation
        str = str.replace(/\.?0+e/, 'e');
      }

      // Replace negative sign for display consistency
      str = str.replace(/-/g, '−');

      return str || '0';
    }

    // ==================== Mode Switch ====================
    bindModeSwitch() {
      const modeBtns = document.querySelectorAll('.mode-btn');
      modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode;
          this.setMode(mode);
        });
      });
    }

    setMode(mode) {
      this.isScientificMode = mode === 'scientific';

      // Update buttons
      document.querySelectorAll('.mode-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });

      // Toggle scientific panel
      const sciPanel = this.els.scientificButtons;
      if (this.isScientificMode) {
        sciPanel.classList.remove('hidden');
        sciPanel.classList.add('show-enter');
        this.els.angleToggle.classList.remove('hidden');
      } else {
        sciPanel.classList.add('hidden');
        sciPanel.classList.remove('show-enter');
        this.els.angleToggle.classList.add('hidden');
      }
    }

    // ==================== Angle Toggle ====================
    bindAngleToggle() {
      const angleBtns = document.querySelectorAll('.angle-btn');
      angleBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.useDegrees = btn.dataset.angle === 'deg';
          angleBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
    }

    // ==================== History Management ====================
    bindHistory() {
      // Clear all
      this.els.historyClearBtn.addEventListener('click', () => {
        this.history = [];
        this.saveHistory();
        this.renderHistory();
      });

      // Toggle panel (mobile)
      this.els.historyToggleBtn.addEventListener('click', () => {
        this.toggleHistoryPanel();
      });

      // Close on outside click (mobile)
      document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
          const panel = this.els.historyPanel;
          const toggleBtn = this.els.historyToggleBtn;
          if (
            panel.classList.contains('open') &&
            !panel.contains(e.target) &&
            !toggleBtn.contains(e.target)
          ) {
            this.closeHistoryPanel();
          }
        }
      });
    }

    toggleHistoryPanel() {
      const panel = this.els.historyPanel;
      const isOpen = panel.classList.contains('open');

      if (isOpen) {
        this.closeHistoryPanel();
      } else {
        this.openHistoryPanel();
      }
    }

    openHistoryPanel() {
      const panel = this.els.historyPanel;
      panel.classList.add('open');

      // Create overlay if not exists
      let overlay = document.querySelector('.history-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'history-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', () => this.closeHistoryPanel());
      }

      requestAnimationFrame(() => overlay.classList.add('visible'));
    }

    closeHistoryPanel() {
      const panel = this.els.historyPanel;
      panel.classList.remove('open');

      const overlay = document.querySelector('.history-overlay');
      if (overlay) {
        overlay.classList.remove('visible');
        setTimeout(() => overlay.remove(), 300);
      }
    }

    addHistory(expression, result) {
      // Don't add empty or trivial entries
      if (!expression || !result) return;

      // Avoid duplicate of last entry
      if (this.history.length > 0) {
        const last = this.history[0];
        if (last.expr === expression && last.result === result) return;
      }

      this.history.unshift({
        expr: expression,
        result: result,
        timestamp: Date.now(),
      });

      // Trim to max
      if (this.history.length > this.maxHistoryItems) {
        this.history = this.history.slice(0, this.maxHistoryItems);
      }

      this.saveHistory();
      this.renderHistory();
    }

    removeHistory(index) {
      this.history.splice(index, 1);
      this.saveHistory();
      this.renderHistory();
    }

    loadHistory() {
      try {
        const data = localStorage.getItem('calculator_history');
        return data ? JSON.parse(data) : [];
      } catch {
        return [];
      }
    }

    saveHistory() {
      try {
        localStorage.setItem('calculator_history', JSON.stringify(this.history));
      } catch {
        // LocalStorage full or unavailable
      }
    }

    renderHistory() {
      const list = this.els.historyList;

      if (this.history.length === 0) {
        list.innerHTML = '<div class="history-empty">暂无计算记录</div>';
        return;
      }

      list.innerHTML = this.history
        .map(
          (item, index) => `
        <div class="history-item" data-index="${index}">
          <div class="history-item-expr">${this.escapeHtml(item.expr)}</div>
          <div class="history-item-result">= ${this.escapeHtml(item.result)}</div>
          <button class="history-item-delete" data-delete="${index}" title="删除">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      `
        )
        .join('');

      // Bind item click (fill expression)
      list.querySelectorAll('.history-item').forEach((item) => {
        item.addEventListener('click', (e) => {
          // Don't trigger if clicking delete button
          if (e.target.closest('.history-item-delete')) return;

          const idx = parseInt(item.dataset.index);
          const record = this.history[idx];
          if (!record) return;

          // Fill the result back as current value
          this.expression = '';
          this.currentValue = record.result;
          this.isNewInput = true;
          this.lastResult = null;
          this.clearError();
          this.updateDisplay();

          // Close panel on mobile
          if (window.innerWidth <= 768) {
            this.closeHistoryPanel();
          }
        });
      });

      // Bind delete buttons
      list.querySelectorAll('.history-item-delete').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.dataset.delete);
          this.removeHistory(idx);
        });
      });
    }

    escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }
  }

  // ==================== Initialize ====================
  document.addEventListener('DOMContentLoaded', () => {
    new Calculator();
  });
})();
