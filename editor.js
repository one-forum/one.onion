function runVliyanie(source, input) {
  const start = '-one 0ge comm.';
  const end = 'black toilet-f';
  const otherwise = 'ruka-havas -dns-{';
  const close = '} -govnoFN';
  const closeOtherwise = 'bluwater-}-';
  const lines = source.split(/\r?\n/).map((text, index) => ({ text: text.trim(), number: index + 1 }))
    .filter(({ text }) => text && !text.startsWith('#'));
  const identifier = /^[\p{L}_][\p{L}\p{M}\p{N}_]*$/u;
  const tokensPattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{M}\p{N}_]*|=====|>=|<=|!=|\/\/|\*\*|[+*/%<>\-=,\[\]]/uy;
  const priority = { iliha: 1, plusik: 2, '=====': 4, '!=': 4, '>': 4, '<': 4, '>=': 4, '<=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '//': 6, '%': 6, '**': 8 };
  const variables = new Map([['da', true], ['net', false], ['pusto', null]]);
  const output = [];
  const inputs = input.replace(/\r\n?/g, '\n').split('\n');
  let inputIndex = 0;
  let remainingSteps = 15000;
  let cursor = 1;

  function fail(number, message) {
    throw new Error(`Строка ${number}. ${message}`);
  }

  function compileExpression(sourceText, number, assignment = false) {
    const tokens = [];
    for (let index = 0; index < sourceText.length;) {
      if (sourceText[index] === '(') {
        let value = '';
        let depth = 1;
        index++;
        while (index < sourceText.length && depth) {
          let char = sourceText[index++];
          if (char === '\\' && '()\\'.includes(sourceText[index] ?? '\0')) {
            char = sourceText[index++];
          } else if (char === '(') {
            depth++;
          } else if (char === ')') {
            depth--;
          }
          if (depth) value += char;
        }
        if (depth) fail(number, 'Закрой текст круглой скобкой.');
        tokens.push({ value, literal: true });
        continue;
      }
      if (sourceText[index] === '#') break;
      tokensPattern.lastIndex = index;
      const match = tokensPattern.exec(sourceText);
      if (!match) fail(number, `Неожиданный символ «${sourceText[index]}».`);
      index = tokensPattern.lastIndex;
      if (match[0].trim()) tokens.push({ value: match[0] });
    }

    let position = 0;
    const nextIs = value => tokens[position]?.value === value && !tokens[position].literal;

    function parse(minimum = 1) {
      const token = tokens[position++];
      if (!token) fail(number, 'Ожидалось выражение.');
      const { value, literal } = token;
      let node;
      if (literal || /^(?:\d|\.\d)/.test(value)) {
        node = { type: 'literal', value: literal ? value : Number(value) };
      } else if (value === '+' || value === '-' || value === 'neha') {
        node = { type: 'unary', operator: value, argument: parse(value === 'neha' ? 3 : 7) };
      } else if (identifier.test(value)) {
        if (nextIs('[')) {
          position++;
          const args = [];
          if (!nextIs(']')) {
            do {
              if (args.length) position++;
              args.push(parse());
            } while (nextIs(','));
          }
          if (!nextIs(']')) fail(number, 'Закрой список аргументов квадратной скобкой.');
          position++;
          node = { type: 'call', value, args };
        } else {
          node = { type: 'variable', value };
        }
      } else {
        fail(number, `Неожиданное выражение «${value}».`);
      }

      while (position < tokens.length && !tokens[position].literal) {
        const operator = tokens[position].value;
        const precedence = Object.hasOwn(priority, operator) ? priority[operator] : 0;
        if (precedence < minimum) break;
        position++;
        node = { type: 'binary', operator, left: node, right: parse(precedence + (operator === '**' ? 0 : 1)) };
      }
      return node;
    }

    const name = assignment && identifier.test(tokens[0]?.value ?? '') && !tokens[0].literal &&
      tokens[1]?.value === '=' && !tokens[1].literal ? tokens[0].value : null;
    if (name) position = 2;
    const expression = parse();
    if (position < tokens.length) fail(number, `Лишний текст после выражения: «${tokens[position].value}».`);
    return { name, expression };
  }

  function block(closer = null, opened = 0) {
    const statements = [];
    while (cursor < lines.length - 1) {
      const { text, number } = lines[cursor++];
      if (text === closer) {
        if (!statements.length) fail(opened, 'Добавь команду в блок.');
        return statements;
      }
      const condition = /^dicko\s*\[(.*)\]\s+bobi-\s*\{$/.exec(text);
      const forLoop = /^krutilka\s*\[\s*([\p{L}_][\p{L}\p{M}\p{N}_]*)\s+vnutri\s+(.+)\]\s+bobi-\s*\{$/u.exec(text);
      const whileLoop = /^poka-poka\s*\[(.*)\]\s+bobi-\s*\{$/.exec(text);
      if (condition) {
        const test = compileExpression(condition[1], number).expression;
        const branches = [{ test, statements: block(close, number), number }];
        while (cursor < lines.length - 1) {
          const candidate = lines[cursor];
          const alternative = /^dicko-escho\s*\[(.*)\]\s+bobi-\s*\{$/.exec(candidate.text);
          if (!alternative && candidate.text !== otherwise) break;
          cursor++;
          const test = alternative ? compileExpression(alternative[1], candidate.number).expression : null;
          branches.push({ test, statements: block(alternative ? close : closeOtherwise, candidate.number), number: candidate.number });
          if (!alternative) break;
        }
        statements.push({ branches, number });
      } else if (forLoop || whileLoop) {
        const expression = compileExpression(forLoop ? forLoop[2] : whileLoop[1], number).expression;
        statements.push({ loop: forLoop ? 'for' : 'while', name: forLoop?.[1], expression, body: block(close, number), number });
      } else if (text === 'stoppop' || text === 'skok') {
        statements.push({ control: text, number });
      } else {
        if (text === close || text === closeOtherwise) fail(number, 'Закрывающая строка не соответствует открытому блоку.');
        statements.push({ ...compileExpression(text, number, true), number });
      }
    }
    if (closer) fail(opened, `Закрой блок строкой «${closer}».`);
    return statements;
  }

  const display = value => value === true ? 'True' : value === false ? 'False' : value === null ? 'None' :
    Array.isArray(value) ? '[' + value.map(display).join(', ') + ']' : String(value);
  const truth = value => Array.isArray(value) ? value.length > 0 : Boolean(value);

  function tick(number) {
    if (--remainingSteps < 0) fail(number, 'Достигнут предел выполнения. Проверь условие выхода из цикла.');
  }

  function numeric(value, number) {
    if (typeof value !== 'number' || !Number.isFinite(value)) fail(number, 'Ожидалось число.');
    return value;
  }

  function evaluate(node, number) {
    switch (node.type) {
      case 'literal':
        return node.value;
      case 'variable':
        if (!variables.has(node.value)) fail(number, `Неизвестная переменная «${node.value}».`);
        return variables.get(node.value);
      case 'unary': {
        const result = evaluate(node.argument, number);
        if (node.operator === 'neha') return !truth(result);
        const value = numeric(result, number);
        return node.operator === '-' ? -value : value;
      }
      case 'binary': {
        const a = evaluate(node.left, number);
        if (node.operator === 'plusik') return truth(a) ? evaluate(node.right, number) : a;
        if (node.operator === 'iliha') return truth(a) ? a : evaluate(node.right, number);
        const b = evaluate(node.right, number);
        if (node.operator === '=====') return a === b;
        if (node.operator === '!=') return a !== b;
        if (node.operator === '+' && typeof a === 'string' && typeof b === 'string') {
          if (a.length + b.length > 20000) fail(number, 'Текст слишком длинный для веб-версии.');
          return a + b;
        }
        if (typeof a !== 'string' || typeof b !== 'string' || priority[node.operator] !== 4) {
          numeric(a, number);
          numeric(b, number);
        }
        switch (node.operator) {
          case '>': return a > b;
          case '<': return a < b;
          case '>=': return a >= b;
          case '<=': return a <= b;
          case '+': return numeric(a + b, number);
          case '-': return numeric(a - b, number);
          case '*': return numeric(a * b, number);
          case '**': return numeric(a ** b, number);
          default:
            if (b === 0) fail(number, 'Деление на ноль.');
            if (node.operator === '/') return numeric(a / b, number);
            if (node.operator === '//') return numeric(Math.floor(a / b), number);
            return numeric(a - Math.floor(a / b) * b, number);
        }
      }
      case 'call': {
        const args = node.args.map(argument => evaluate(argument, number));
        if (node.value === 'pisun') {
          output.push(args.map(display).join(' '));
          if (output.join('\n').length > 40000) fail(number, 'Слишком большой вывод для веб-консоли.');
          return null;
        }
        if (node.value === 'jopa') {
          if (args.length > 1) fail(number, 'Укажи одно приглашение для ввода.');
          if (inputIndex >= inputs.length) fail(number, 'Добавь ещё одну строку в поле «Данные для ввода».');
          const value = inputs[inputIndex++];
          output.push((args.length ? display(args[0]) : '') + value);
          return value;
        }
        if (node.value === 'schitalka') {
          if (args.length < 1 || args.length > 3 || !args.every(Number.isSafeInteger)) {
            fail(number, 'schitalka принимает от одного до трёх целых чисел.');
          }
          const first = args.length === 1 ? 0 : args[0];
          const last = args.length === 1 ? args[0] : args[1];
          const step = args[2] ?? 1;
          if (!step) fail(number, 'Шаг цикла должен быть отличен от нуля.');
          const length = Math.max(0, Math.ceil((last - first) / step));
          if (length > 15000) fail(number, 'Сократи диапазон цикла до 15 000 значений.');
          return Array.from({ length }, (_, index) => first + step * index);
        }
        if (node.value === 'meshochek') return args;
        if (node.value === 'patriot' && args.length === 1) return '⚑ ' + display(args[0]).toUpperCase() + ' ⚑';
        if (node.value === 'razmerchik' && args.length === 1 && (typeof args[0] === 'string' || Array.isArray(args[0]))) return [...args[0]].length;
        if (node.value === 'modulik' && args.length === 1) return Math.abs(numeric(args[0], number));
        if (node.value === 'hui' && args.length === 2) return Math.abs(numeric(args[0], number) - numeric(args[1], number));
        if (node.value === 'kubik') {
          const [low, high] = args;
          if (args.length !== 2 || !args.every(Number.isSafeInteger) || low > high) fail(number, 'Укажи две целые границы по возрастанию.');
          return low + Math.floor(Math.random() * (high - low + 1));
        }
        if (!['mocha', 'kakahi', 'luckyblock'].includes(node.value)) {
          fail(number, `Команда «${node.value}» недоступна в веб-версии.`);
        }
        if (args.length !== 1) fail(number, 'Укажи один аргумент для преобразования.');
        const value = args[0];
        if (node.value === 'kakahi') return display(value);
        if (typeof value === 'string') {
          const valid = node.value === 'mocha' ? /^[+-]?\d+$/ : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
          if (!valid.test(value.trim())) fail(number, 'Введи число.');
        }
        if (value === null) fail(number, 'Укажи число.');
        const parsed = numeric(Number(value), number);
        return node.value === 'mocha' ? Math.trunc(parsed) : parsed;
      }
    }
  }

  function execute(statements, inLoop = false) {
    for (const statement of statements) {
      tick(statement.number);
      if (statement.control) {
        if (!inLoop) fail(statement.number, 'Эта команда работает внутри цикла.');
        return statement.control;
      }
      if (statement.branches) {
        const branch = statement.branches.find(item => item.test === null || truth(evaluate(item.test, item.number)));
        const control = branch && execute(branch.statements, inLoop);
        if (control) return control;
      } else if (statement.loop === 'for') {
        const values = evaluate(statement.expression, statement.number);
        if (!Array.isArray(values) && typeof values !== 'string') fail(statement.number, 'Циклу нужен диапазон, список или текст.');
        for (const value of values) {
          tick(statement.number);
          variables.set(statement.name, value);
          if (execute(statement.body, true) === 'stoppop') break;
        }
      } else if (statement.loop === 'while') {
        while (truth(evaluate(statement.expression, statement.number))) {
          tick(statement.number);
          if (execute(statement.body, true) === 'stoppop') break;
        }
      } else {
        const value = evaluate(statement.expression, statement.number);
        if (statement.name) variables.set(statement.name, value);
      }
    }
  }

  if (source.length > 12000 || lines.length > 200) fail(1, 'Лимит веб-версии — 12 000 символов и 200 строк кода.');
  if (lines[0]?.text !== start) fail(lines[0]?.number ?? 1, `Начни программу строкой «${start}».`);
  if (lines.at(-1)?.text !== end) fail(lines.at(-1).number, `Заверши программу строкой «${end}».`);
  execute(block());
  return output.join('\n');
}

const examples = {
  number: `-one 0ge comm.
число = mocha[jopa[(Введи число: )]]
dicko [ число > 5 ] bobi- {
    pisun[(Больше пяти!)]
} -govnoFN
ruka-havas -dns-{
    pisun[(Пять или меньше.)]
bluwater-}-
black toilet-f`,
  hello: `-one 0ge comm.
pisun[(Привет, мир!)]
black toilet-f`,
  math: `-one 0ge comm.
цена = 120
количество = 3
pisun[(Всего рублей:), цена * количество]
black toilet-f`,
  loop: `-one 0ge comm.
krutilka [ шаг vnutri schitalka[1, 6] ] bobi- {
    pisun[шаг]
} -govnoFN
black toilet-f`
};
examples.nikolai = examples.number.replace('число > 5', 'число >= 5');

const sourceCode = document.querySelector('#source-code');
const exampleSelect = document.querySelector('#example');
const programInput = document.querySelector('#program-input');
const consoleOutput = document.querySelector('#console-output');
const highlight = document.querySelector('#highlight-code');
let lastExample = 'number';

function updateHighlight() {
  const pattern = /\b(?:pisun|jopa|mocha|luckyblock|dicko(?:-escho)?|ruka-havas|krutilka|poka-poka|schitalka|vnutri|stoppop|skok)\b|\([^()]*\)|#[^\n]*/g;
  const source = sourceCode.value;
  const pieces = [];
  let offset = 0;
  for (const match of source.matchAll(pattern)) {
    pieces.push(source.slice(offset, match.index));
    const tag = document.createElement('span');
    tag.className = match[0][0] === '(' ? 'token-text' : match[0][0] === '#' ? 'token-comment' : 'token-command';
    tag.textContent = match[0];
    pieces.push(tag);
    offset = match.index + match[0].length;
  }
  highlight.replaceChildren(...pieces, source.slice(offset), '\n');
  syncScroll();
}

function syncScroll() {
  highlight.scrollTop = sourceCode.scrollTop;
  highlight.scrollLeft = sourceCode.scrollLeft;
}

function loadExample() {
  sourceCode.value = examples[exampleSelect.value];
  lastExample = exampleSelect.value;
  if (lastExample === 'nikolai') programInput.value = '5';
  updateHighlight();
  consoleOutput.textContent = 'Нажми «Запустить».';
  delete consoleOutput.dataset.error;
}

function runCode() {
  try {
    const result = runVliyanie(sourceCode.value, programInput.value);
    consoleOutput.textContent = result ? result + '\n\nКод завершения 0' : 'Код завершения 0';
    delete consoleOutput.dataset.error;
  } catch (error) {
    consoleOutput.textContent = error instanceof RangeError ? 'Код слишком сложный для веб-версии.' : error.message;
    consoleOutput.dataset.error = 'true';
  }
}

function confirmChange() {
  return sourceCode.value === examples[lastExample] || !sourceCode.value.trim() ||
    window.confirm('Заменить текущий код?');
}

exampleSelect.addEventListener('change', () => {
  if (confirmChange()) loadExample();
  else exampleSelect.value = lastExample;
});
document.querySelector('#new-code').addEventListener('click', () => {
  if (!confirmChange()) return;
  sourceCode.value = '-one 0ge comm.\n\nblack toilet-f';
  updateHighlight();
  consoleOutput.textContent = 'Нажми «Запустить».';
  delete consoleOutput.dataset.error;
  sourceCode.focus();
  const start = sourceCode.value.indexOf('\n') + 1;
  sourceCode.setSelectionRange(start, start);
});
document.querySelector('#run-code').addEventListener('click', runCode);
sourceCode.addEventListener('input', updateHighlight);
sourceCode.addEventListener('scroll', syncScroll);
sourceCode.addEventListener('keydown', event => {
  if (event.key === 'F5' || (event.ctrlKey && event.key === 'Enter')) {
    event.preventDefault();
    runCode();
  }
});
if (location.hash === '#nikolai') exampleSelect.value = 'nikolai';
loadExample();
