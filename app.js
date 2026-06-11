const LATEX_COMMANDS = /\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|iint|iiint|lim|alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|pi|sigma|omega|left|right|begin|end|cdot|times|leq|geq|neq|approx|infty|partial|nabla|vec|overline|underline|hat|bar)\b/;

const greek = new Map([
  ['\\alpha', 'α'], ['\\beta', 'β'], ['\\gamma', 'γ'], ['\\delta', 'δ'],
  ['\\epsilon', 'ε'], ['\\varepsilon', 'ε'], ['\\zeta', 'ζ'], ['\\eta', 'η'],
  ['\\theta', 'θ'], ['\\vartheta', 'θ'], ['\\iota', 'ι'], ['\\kappa', 'κ'],
  ['\\lambda', 'λ'], ['\\mu', 'μ'], ['\\nu', 'ν'], ['\\xi', 'ξ'],
  ['\\pi', 'π'], ['\\rho', 'ρ'], ['\\sigma', 'σ'], ['\\tau', 'τ'],
  ['\\upsilon', 'υ'], ['\\phi', 'φ'], ['\\varphi', 'φ'], ['\\chi', 'χ'],
  ['\\psi', 'ψ'], ['\\omega', 'ω'], ['\\Gamma', 'Γ'], ['\\Delta', 'Δ'],
  ['\\Theta', 'Θ'], ['\\Lambda', 'Λ'], ['\\Xi', 'Ξ'], ['\\Pi', 'Π'],
  ['\\Sigma', 'Σ'], ['\\Phi', 'Φ'], ['\\Psi', 'Ψ'], ['\\Omega', 'Ω']
]);

const symbols = new Map([
  ['\\times', '×'], ['\\cdot', '·'], ['\\div', '÷'], ['\\pm', '±'],
  ['\\mp', '∓'], ['\\leq', '≤'], ['\\le', '≤'], ['\\geq', '≥'],
  ['\\ge', '≥'], ['\\neq', '≠'], ['\\ne', '≠'], ['\\approx', '≈'],
  ['\\sim', '∼'], ['\\infty', '∞'], ['\\propto', '∝'], ['\\partial', '∂'],
  ['\\nabla', '∇'], ['\\sum', 'Σ'], ['\\prod', 'Π'], ['\\int', '∫'],
  ['\\rightarrow', '→'], ['\\to', '→'], ['\\leftarrow', '←'],
  ['\\Rightarrow', '⇒'], ['\\Leftarrow', '⇐'], ['\\leftrightarrow', '↔'],
  ['\\therefore', '∴'], ['\\because', '∵'], ['\\degree', '°'], ['\\circ', '°']
]);

const superscripts = new Map([...`0123456789+-=()n`].map((char, index) => [char, `⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ`[index]]));
const subscripts = new Map([...`0123456789+-=()`].map((char, index) => [char, `₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎`[index]]));

const sourceText = document.querySelector('#sourceText');
const renderBtn = document.querySelector('#renderBtn');
const clearBtn = document.querySelector('#clearBtn');
const sampleBtn = document.querySelector('#sampleBtn');
const renderedOutput = document.querySelector('#renderedOutput');
const plainOutput = document.querySelector('#plainOutput');
const normalizedOutput = document.querySelector('#normalizedOutput');
const mathjaxStatus = document.querySelector('#mathjaxStatus');
const copyPlainBtn = document.querySelector('#copyPlainBtn');
const copySourceBtn = document.querySelector('#copySourceBtn');

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function looksLikeMath(line) {
  const stripped = line.trim();
  if (!stripped) return false;
  if (stripped.startsWith('$$') || stripped.startsWith('\\[') || stripped.startsWith('\\(')) return false;
  if (LATEX_COMMANDS.test(stripped)) return true;
  return /[A-Za-z0-9)}]\s*[_^]\s*[{A-Za-z0-9]/.test(stripped);
}

function wrapMixedMathLine(line) {
  const parts = line.split(/([\u4e00-\u9fff，。；：！？、（）《》“”]+)/);
  return parts.map((part) => {
    if (!looksLikeMath(part)) return part;
    const trimmed = part.trim();
    const leading = part.match(/^\s*/)?.[0] || '';
    const trailing = part.match(/\s*$/)?.[0] || '';
    return `${leading}\\(${trimmed}\\)${trailing}`;
  }).join('');
}

function normalizeMath(text) {
  let normalized = text.replace(/\r\n/g, '\n');
  normalized = normalized.replace(/```(?:latex|tex|math)\s*\n([\s\S]*?)\n```/gi, (_, math) => `\n$$\n${math.trim()}\n$$\n`);

  let inDisplayBlock = false;
  return normalized
    .split('\n')
    .map((line) => {
      const stripped = line.trim();
      if (stripped === '$$') {
        inDisplayBlock = !inDisplayBlock;
        return line;
      }
      if (inDisplayBlock) return line;
      if (!looksLikeMath(stripped)) return line;
      if (/[\u4e00-\u9fff]/.test(stripped)) return wrapMixedMathLine(line);
      return `$$\n${stripped}\n$$`;
    })
    .join('\n')
    .trim();
}

function findBalanced(text, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') depth -= 1;
    if (depth === 0) return i;
  }
  return -1;
}

function replaceCommand(text, command, formatter) {
  const token = `\\${command}{`;
  let output = '';
  let index = 0;

  while (index < text.length) {
    const start = text.indexOf(token, index);
    if (start === -1) {
      output += text.slice(index);
      break;
    }
    output += text.slice(index, start);
    const contentStart = start + token.length - 1;
    const end = findBalanced(text, contentStart);
    if (end === -1) {
      output += text.slice(start);
      break;
    }
    output += formatter(text.slice(contentStart + 1, end));
    index = end + 1;
  }

  return output;
}

function replaceFractions(text) {
  const token = '\\frac{';
  let output = '';
  let index = 0;

  while (index < text.length) {
    const start = text.indexOf(token, index);
    if (start === -1) {
      output += text.slice(index);
      break;
    }
    output += text.slice(index, start);
    const numeratorStart = start + token.length - 1;
    const numeratorEnd = findBalanced(text, numeratorStart);
    if (numeratorEnd === -1 || text[numeratorEnd + 1] !== '{') {
      output += text.slice(start);
      break;
    }
    const denominatorStart = numeratorEnd + 1;
    const denominatorEnd = findBalanced(text, denominatorStart);
    if (denominatorEnd === -1) {
      output += text.slice(start);
      break;
    }
    const numerator = text.slice(numeratorStart + 1, numeratorEnd);
    const denominator = text.slice(denominatorStart + 1, denominatorEnd);
    output += `(${numerator})/(${denominator})`;
    index = denominatorEnd + 1;
  }

  return output;
}

function translateScript(value, map) {
  return [...value].map((char) => map.get(char) || char).join('');
}

function plainMath(text) {
  let plain = normalizeMath(text)
    .replace(/^\$\$\n?/gm, '')
    .replace(/\n?\$\$/gm, '')
    .replace(/\\\[(.*?)\\\]/gs, '$1')
    .replace(/\\\((.*?)\\\)/gs, '$1')
    .replace(/\$\$(.*?)\$\$/gs, '$1')
    .replace(/(?<!\\)\$(.*?)(?<!\\)\$/gs, '$1');

  for (let i = 0; i < 4; i += 1) {
    plain = replaceFractions(plain);
    plain = replaceCommand(plain, 'sqrt', (inner) => `√(${inner})`);
    plain = replaceCommand(plain, 'text', (inner) => inner);
    plain = replaceCommand(plain, 'mathrm', (inner) => inner);
    plain = replaceCommand(plain, 'mathbf', (inner) => inner);
  }

  [...greek, ...symbols].forEach(([source, target]) => {
    plain = plain.replaceAll(source, target);
  });

  plain = plain
    .replace(/\^\{([0-9+\-=()n]+)\}/g, (_, value) => translateScript(value, superscripts))
    .replace(/_\{([0-9+\-=()]+)\}/g, (_, value) => translateScript(value, subscripts))
    .replace(/\^([0-9+\-=()n])/g, (_, value) => translateScript(value, superscripts))
    .replace(/_([0-9+\-=()])/g, (_, value) => translateScript(value, subscripts))
    .replaceAll('\\left', '')
    .replaceAll('\\right', '')
    .replaceAll('\\,', ' ')
    .replaceAll('\\;', ' ')
    .replaceAll('\\:', ' ')
    .replaceAll('\\{', '{')
    .replaceAll('\\}', '}')
    .replace(/\\begin\{(?:equation|align|aligned|matrix|pmatrix|cases)\*?\}/g, '')
    .replace(/\\end\{(?:equation|align|aligned|matrix|pmatrix|cases)\*?\}/g, '')
    .replaceAll('&=', '=')
    .replaceAll('&', ' ')
    .replaceAll('\\\\', '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n');

  return plain.trim();
}

async function render() {
  const raw = sourceText.value.trim();
  const normalized = raw ? normalizeMath(raw) : '';
  const plain = raw ? plainMath(raw) : '';

  renderedOutput.classList.toggle('empty', !normalized);
  plainOutput.classList.toggle('empty', !plain);
  normalizedOutput.classList.toggle('empty', !normalized);

  renderedOutput.textContent = normalized || '转换后会在这里显示正常公式。';
  plainOutput.textContent = plain || '这里会显示更接近普通文本的公式。';
  normalizedOutput.textContent = normalized || '这里会显示加好公式分隔符的内容。';

  if (window.MathJax?.typesetPromise && normalized) {
    await window.MathJax.typesetPromise([renderedOutput]);
  }
}

function setActiveTab(name) {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === name);
  });
  document.querySelectorAll('.result').forEach((panel) => {
    panel.classList.remove('active');
  });
  document.querySelector(`#${name}Panel`).classList.add('active');
}

async function copyText(text) {
  if (!text.trim()) return;
  await navigator.clipboard.writeText(text);
}

function setSample() {
  sourceText.value = `Marvis 里经常会把公式显示成源码，例如：

\`\`\`latex
x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}
\`\`\`

还有行内符号：当 \\alpha_1 \\leq \\beta^2 时，\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}。`;
  render();
}

renderBtn.addEventListener('click', render);
clearBtn.addEventListener('click', () => {
  sourceText.value = '';
  render();
});
sampleBtn.addEventListener('click', setSample);
copyPlainBtn.addEventListener('click', () => copyText(plainOutput.textContent));
copySourceBtn.addEventListener('click', () => copyText(normalizedOutput.textContent));

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
});

sourceText.addEventListener('input', () => {
  window.clearTimeout(sourceText.renderTimer);
  sourceText.renderTimer = window.setTimeout(render, 350);
});

window.addEventListener('load', () => {
  const startedAt = Date.now();
  const timer = window.setInterval(() => {
    if (window.MathJax?.typesetPromise) {
      mathjaxStatus.textContent = '公式引擎已就绪';
      mathjaxStatus.classList.add('ready');
      window.clearInterval(timer);
      return;
    }
    if (Date.now() - startedAt > 7000) {
      mathjaxStatus.textContent = '公式引擎未加载，请检查网络';
      mathjaxStatus.classList.add('error');
      window.clearInterval(timer);
    }
  }, 250);
});
