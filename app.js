const COMMAND_NAMES = [
  'frac', 'dfrac', 'tfrac', 'sqrt', 'sum', 'prod', 'int', 'iint', 'iiint', 'lim',
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta',
  'theta', 'vartheta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho',
  'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma',
  'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega',
  'left', 'right', 'begin', 'end', 'cdot', 'times', 'div', 'pm', 'mp', 'leq',
  'le', 'geq', 'ge', 'neq', 'ne', 'approx', 'sim', 'infty', 'partial', 'nabla',
  'vec', 'overline', 'underline', 'hat', 'bar', 'rightarrow', 'to', 'leftarrow',
  'Rightarrow', 'Leftarrow', 'leftrightarrow', 'therefore', 'because', 'degree',
  'circ', 'text', 'mathrm', 'mathbf'
];

const LATEX_COMMANDS = new RegExp(`\\\\(?:${COMMAND_NAMES.join('|')})(?=\\b|[_^{])`);
const COMMAND_LOOKAHEAD = new RegExp(`\\\\\\\\(?=(?:${COMMAND_NAMES.join('|')})(?:\\b|[_^{]))`, 'g');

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

const superscripts = new Map([...`0123456789+-=()nijk`].map((char, index) => [char, `⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱʲᵏ`[index]]));
const subscripts = new Map([...`0123456789+-=()aehijklmnoprstuvx`].map((char, index) => [char, `₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ`[index]]));

const sourceText = document.querySelector('#sourceText');
const renderBtn = document.querySelector('#renderBtn');
const clearBtn = document.querySelector('#clearBtn');
const sampleBtn = document.querySelector('#sampleBtn');
const renderedOutput = document.querySelector('#renderedOutput');
const renderFallback = document.querySelector('#renderFallback');
const plainOutput = document.querySelector('#plainOutput');
const normalizedOutput = document.querySelector('#normalizedOutput');
const diagnosticsOutput = document.querySelector('#diagnosticsOutput');
const mathjaxStatus = document.querySelector('#mathjaxStatus');
const ocrStatus = document.querySelector('#ocrStatus');
const copyPlainBtn = document.querySelector('#copyPlainBtn');
const copySourceBtn = document.querySelector('#copySourceBtn');
const copyRenderedBtn = document.querySelector('#copyRenderedBtn');
const copyDiagnosticsBtn = document.querySelector('#copyDiagnosticsBtn');
const imageInput = document.querySelector('#imageInput');
const dropZone = document.querySelector('#dropZone');
const repairSlash = document.querySelector('#repairSlash');
const wrapBare = document.querySelector('#wrapBare');
const fallbackPlain = document.querySelector('#fallbackPlain');

let lastNormalized = '';
let lastPlain = '';
let lastDiagnostics = '';

function options() {
  return {
    repairSlash: repairSlash.checked,
    wrapBare: wrapBare.checked,
    fallbackPlain: fallbackPlain.checked
  };
}

function decodeEntities(text, diagnostics) {
  const before = text;
  const decoded = text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ');
  if (decoded !== before) diagnostics.push('已还原 HTML 实体，例如 &lt;、&gt;、&amp;。');
  return decoded;
}

function preprocessText(text, diagnostics, opts) {
  let value = text.replace(/\r\n/g, '\n').replace(/[\u200b-\u200d\ufeff]/g, '');
  value = decodeEntities(value, diagnostics);

  if (opts.repairSlash) {
    const beforeDouble = value;
    value = value.replace(COMMAND_LOOKAHEAD, '\\');
    if (value !== beforeDouble) diagnostics.push('已把双反斜杠命令修成单反斜杠命令。');
  }

  return value;
}

function repairNakedCommands(text, diagnostics, opts) {
  if (!opts.repairSlash) return text;
  const before = text;
  const nakedCommands = new RegExp(`(?<![\\\\A-Za-z])(?:${COMMAND_NAMES.join('|')})(?=\\b|[_^{])`, 'g');
  const repaired = text.replace(nakedCommands, (match) => {
    if (['to', 'le', 'ge', 'ne'].includes(match)) return match;
    return `\\${match}`;
  });
  if (repaired !== before) diagnostics.push('已为疑似裸 LaTeX 命令补反斜杠。');
  return repaired;
}

function stripLanguageFence(text, diagnostics) {
  const before = text;
  let value = text.replace(/```(?:latex|tex|math)?\s*\n([\s\S]*?)\n```/gi, (_, math) => `\n$$\n${math.trim()}\n$$\n`);
  value = value.replace(/`([^`\n]*?(?:\\(?:frac|sqrt|sum|int|alpha|beta)|\b(?:frac|sqrt|sum|int|alpha|beta)\b)[^`\n]*?)`/gi, (_, math) => `\\(${math.trim()}\\)`);
  if (value !== before) diagnostics.push('已从 Markdown 代码块或行内代码中取出公式。');
  return value;
}

function looksLikeMath(line) {
  const stripped = line.trim();
  if (!stripped) return false;
  if (stripped.startsWith('$$') || stripped.startsWith('\\[') || stripped.startsWith('\\(')) return false;
  if (LATEX_COMMANDS.test(stripped)) return true;
  if (/\b(?:frac|sqrt|sum|prod|int|lim|alpha|beta|gamma|theta|lambda|sigma|omega)\b/.test(stripped)) return true;
  return /[A-Za-z0-9)}]\s*[_^]\s*[{A-Za-z0-9]/.test(stripped);
}

function wrapMixedMathLine(line, diagnostics, opts) {
  const repairedLine = repairNakedCommands(line, diagnostics, opts);
  const parts = repairedLine.split(/([\u4e00-\u9fff，。；：！？、（）《》“”]+)/);
  let wrapped = false;
  const result = parts.map((part) => {
    if (!looksLikeMath(part)) return part;
    const trimmed = part.trim();
    const leading = part.match(/^\s*/)?.[0] || '';
    const trailing = part.match(/\s*$/)?.[0] || '';
    wrapped = true;
    return `${leading}\\(${trimmed}\\)${trailing}`;
  }).join('');
  if (wrapped) diagnostics.push('已把中文句子里的公式片段改成行内公式。');
  return result;
}

function normalizeMath(text, userOptions = options()) {
  const diagnostics = [];
  let normalized = preprocessText(text, diagnostics, userOptions);
  normalized = stripLanguageFence(normalized, diagnostics);

  let inDisplayBlock = false;
  const lines = normalized.split('\n').map((line) => {
    const stripped = line.trim();
    if (stripped === '$$') {
      inDisplayBlock = !inDisplayBlock;
      return line;
    }
    if (inDisplayBlock) return repairNakedCommands(line, diagnostics, userOptions);
    if (!looksLikeMath(stripped)) return line;

    const repaired = repairNakedCommands(stripped, diagnostics, userOptions);
    if (/[\u4e00-\u9fff]/.test(stripped)) return wrapMixedMathLine(line, diagnostics, userOptions);
    if (!userOptions.wrapBare) return repaired;
    diagnostics.push('已把疑似裸公式行包成显示公式。');
    return `$$\n${repaired}\n$$`;
  });

  const output = lines.join('\n').trim();
  if (!output) diagnostics.push('没有检测到可转换内容。');
  return {
    normalized: output,
    diagnostics: [...new Set(diagnostics)]
  };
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

function plainMath(text, userOptions = options()) {
  const { normalized } = normalizeMath(text, userOptions);
  let plain = normalized
    .replace(/^\$\$\n?/gm, '')
    .replace(/\n?\$\$/gm, '')
    .replace(/\\\[(.*?)\\\]/gs, '$1')
    .replace(/\\\((.*?)\\\)/gs, '$1')
    .replace(/\$\$(.*?)\$\$/gs, '$1')
    .replace(/(?<!\\)\$(.*?)(?<!\\)\$/gs, '$1');

  for (let i = 0; i < 5; i += 1) {
    plain = replaceFractions(plain);
    plain = replaceCommand(plain, 'sqrt', (inner) => `√(${inner})`);
    plain = replaceCommand(plain, 'text', (inner) => inner);
    plain = replaceCommand(plain, 'mathrm', (inner) => inner);
    plain = replaceCommand(plain, 'mathbf', (inner) => inner);
    plain = replaceCommand(plain, 'overline', (inner) => `overline(${inner})`);
    plain = replaceCommand(plain, 'vec', (inner) => `vec(${inner})`);
  }

  [...greek, ...symbols].forEach(([source, target]) => {
    plain = plain.replaceAll(source, target);
  });

  plain = plain
    .replace(/\^\{([0-9+\-=()nijk]+)\}/g, (_, value) => translateScript(value, superscripts))
    .replace(/_\{([0-9+\-=()aehijklmnoprstuvx]+)\}/g, (_, value) => translateScript(value, subscripts))
    .replace(/\^([0-9+\-=()nijk])/g, (_, value) => translateScript(value, superscripts))
    .replace(/_([0-9+\-=()aehijklmnoprstuvx])/g, (_, value) => translateScript(value, subscripts))
    .replaceAll('\\left', '')
    .replaceAll('\\right', '')
    .replaceAll('\\,', ' ')
    .replaceAll('\\;', ' ')
    .replaceAll('\\:', ' ')
    .replaceAll('\\{', '{')
    .replaceAll('\\}', '}')
    .replace(/\\begin\{(?:equation|align|aligned|matrix|pmatrix|cases|array)\*?\}/g, '')
    .replace(/\\end\{(?:equation|align|aligned|matrix|pmatrix|cases|array)\*?\}/g, '')
    .replaceAll('&=', '=')
    .replaceAll('&', ' ')
    .replaceAll('\\\\', '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n');

  return plain.trim();
}

function setDiagnostics(messages) {
  const text = messages.length ? messages.map((item) => `- ${item}`).join('\n') : '- 未发现需要修复的问题。';
  lastDiagnostics = text;
  diagnosticsOutput.textContent = text;
  diagnosticsOutput.classList.remove('empty');
}

async function render() {
  const raw = sourceText.value.trim();
  const userOptions = options();
  const result = raw ? normalizeMath(raw, userOptions) : { normalized: '', diagnostics: [] };
  const normalized = result.normalized;
  const plain = raw ? plainMath(raw, userOptions) : '';

  lastNormalized = normalized;
  lastPlain = plain;

  renderedOutput.classList.toggle('empty', !normalized);
  plainOutput.classList.toggle('empty', !plain);
  normalizedOutput.classList.toggle('empty', !normalized);
  renderFallback.classList.add('hidden');

  renderedOutput.textContent = normalized || '转换后会在这里显示正常公式。';
  plainOutput.textContent = plain || '这里会显示更接近普通文本的公式。';
  normalizedOutput.textContent = normalized || '这里会显示加好公式分隔符的内容。';
  setDiagnostics(result.diagnostics);

  if (!normalized) return;

  if (!window.MathJax?.typesetPromise) {
    if (userOptions.fallbackPlain) {
      renderFallback.textContent = `公式引擎还没有加载完成，先显示符号文本兜底：\n\n${plain}`;
      renderFallback.classList.remove('hidden');
    }
    return;
  }

  try {
    await window.MathJax.typesetPromise([renderedOutput]);
  } catch (error) {
    result.diagnostics.push(`MathJax 渲染失败：${error?.message || String(error)}`);
    setDiagnostics(result.diagnostics);
    if (userOptions.fallbackPlain) {
      renderedOutput.textContent = normalized;
      renderFallback.textContent = `渲染失败，下面是可读符号文本兜底：\n\n${plain}`;
      renderFallback.classList.remove('hidden');
    }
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
  sourceText.value = `下面这些都是 Marvis 可能给出的失败格式：

\`\`\`
x = frac{-b pm sqrt{b^2 - 4ac}}{2a}
\`\`\`

行内裸代码：当 alpha_1 leq beta^2 时，sum_{i=1}^{n} i = frac{n(n+1)}{2}。

长公式测试：
\\frac{\\partial}{\\partial x}\\left(\\sum_{i=1}^{n}\\frac{x_i^2 + \\alpha_i\\beta_i + \\sqrt{x_i^2+1}}{1 + e^{-x_i}}\\right)=\\int_{0}^{\\infty}\\frac{t^{a-1}}{1+t}\\,dt`;
  render();
}

async function runOcr(file) {
  if (!file) return;
  if (!window.Tesseract?.recognize) {
    ocrStatus.textContent = 'OCR 引擎未加载，请稍后重试';
    ocrStatus.classList.add('error');
    return;
  }

  ocrStatus.textContent = '正在识别截图';
  ocrStatus.classList.remove('ready', 'error');
  try {
    const { data } = await window.Tesseract.recognize(file, 'eng+chi_sim', {
      logger: (event) => {
        if (event.status === 'recognizing text') {
          ocrStatus.textContent = `正在识别 ${Math.round(event.progress * 100)}%`;
        }
      }
    });
    const text = data.text.trim();
    if (!text) {
      ocrStatus.textContent = '未识别到文字';
      ocrStatus.classList.add('error');
      return;
    }
    sourceText.value = `${sourceText.value.trim()}\n\n${text}`.trim();
    ocrStatus.textContent = '截图文字已加入输入框';
    ocrStatus.classList.add('ready');
    await render();
  } catch (error) {
    ocrStatus.textContent = '截图识别失败';
    ocrStatus.classList.add('error');
    diagnosticsOutput.textContent = `- OCR 失败：${error?.message || String(error)}`;
  }
}

renderBtn.addEventListener('click', render);
clearBtn.addEventListener('click', () => {
  sourceText.value = '';
  render();
});
sampleBtn.addEventListener('click', setSample);
copyPlainBtn.addEventListener('click', () => copyText(lastPlain || plainOutput.textContent));
copySourceBtn.addEventListener('click', () => copyText(lastNormalized || normalizedOutput.textContent));
copyRenderedBtn.addEventListener('click', () => copyText(lastNormalized || renderedOutput.textContent));
copyDiagnosticsBtn.addEventListener('click', () => copyText(lastDiagnostics || diagnosticsOutput.textContent));
imageInput.addEventListener('change', (event) => runOcr(event.target.files?.[0]));

['dragenter', 'dragover'].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add('dragging');
  });
});

['dragleave', 'drop'].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove('dragging');
  });
});

dropZone.addEventListener('drop', (event) => {
  const file = event.dataTransfer?.files?.[0];
  if (file?.type.startsWith('image/')) runOcr(file);
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
});

sourceText.addEventListener('input', () => {
  window.clearTimeout(sourceText.renderTimer);
  sourceText.renderTimer = window.setTimeout(render, 300);
});

[repairSlash, wrapBare, fallbackPlain].forEach((input) => {
  input.addEventListener('change', render);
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
    if (Date.now() - startedAt > 8000) {
      mathjaxStatus.textContent = '公式引擎未加载，请检查网络';
      mathjaxStatus.classList.add('error');
      window.clearInterval(timer);
    }
  }, 250);
});
