# Marvis 公式转写器

一个给非技术用户使用的静态网页：把 Marvis 等 AI 桌面端里显示成源码、裸代码或截图文字的数学公式，重新渲染成可读公式，并提供普通符号文本版。

## 使用方式

1. 打开网页。
2. 从 Marvis 复制显示异常的回答，粘贴到输入框。
3. 如果内容在截图里，可以上传图片先做 OCR。
4. 点击“转换公式”。

## 能处理的内容

- `\frac{a}{b}`、`\sqrt{x}`、`\sum`、`\int` 等常见 LaTeX 公式。
- `frac{a}{b}`、`sqrt{x}`、`alpha_1` 这类缺少反斜杠的裸公式。
- 被 Markdown 代码块包住的公式，例如 ` ```latex ... ``` `。
- 常见希腊字母和数学符号，例如 `\alpha`、`\beta`、`\leq`、`\infty`。
- 很长的公式会在结果框里横向滚动，不会撑破页面。
- 渲染失败时会显示符号文本兜底和诊断记录。
- 图片 OCR 适合“截图里是公式源码”的情况；手写公式或复杂排版图片仍可能需要人工修正。

## 部署到 GitHub Pages

这是纯静态网页，不需要后端。

1. 在 GitHub 新建仓库，例如 `marvis-formula-web`。
2. 上传本文件夹里的 `index.html`、`styles.css`、`app.js`、`README.md`。
3. 进入仓库 Settings -> Pages。
4. Source 选择 `Deploy from a branch`。
5. Branch 选择 `main` 和 `/root`。
6. 保存后等待 GitHub Pages 给出网址。

## 注意

网页使用在线 MathJax 渲染公式，并使用 Tesseract.js 做可选截图 OCR，所以浏览器需要能访问 `cdn.jsdelivr.net`。如果要做完全离线版，可以把相关依赖下载到本仓库并改成本地引用。
