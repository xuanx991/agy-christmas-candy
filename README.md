# 🎄 AGY Christmas Candy

A lightweight Christmas candy effect for chat inputs, built with Canvas, SVG, and vanilla CSS/JavaScript.

轻量、零依赖的聊天输入框圣诞特效，使用 Canvas、SVG 和原生 CSS/JavaScript 实现。

![preview](preview.png)

[English](#english) · [中文](#中文)

## English

### Features

- Candy-cane trim, glass ornaments, a swaying Santa, a reindeer, and a tiny Christmas tree.
- Sparse toy particles and snowflakes fall only above the input.
- Snow gradually gathers along the rounded input edge, fades away, and starts again.
- Responsive, dependency-free, and does not block pointer events.
- Respects the system's reduced-motion preference.

### Preview

Open `preview.html` in a browser. No build step or local server is required.

### Use

1. Copy `src/christmas-candy.css` and `src/christmas-candy.js` into your project.
2. Copy the `.input-stage` decoration markup and `#christmas-candy-canvas` from `preview.html`. The toggle is optional.
3. Include the files after your markup and initialize the effect:

```html
<link rel="stylesheet" href="src/christmas-candy.css">
<script src="src/christmas-candy.js"></script>
<script>
  const effect = ChristmasCandy.init({
    root: document.querySelector('.input-stage'),
    enabled: true
  });
</script>
```

For desktop webviews, inject the CSS and markup first, then run the JavaScript after the DOM is ready. Snow alignment and corner radius are measured from `.chat-input` automatically; pass `surface` in `init()` to target a different bordered element.

```js
effect.setEnabled(false); // Turn the effect off
effect.setEnabled(true);  // Turn the effect on
effect.resize();          // Recalculate the viewport and input position
effect.destroy();         // Stop animation and remove event listeners
```

## 中文

### 特效内容

- 拐杖糖细边、玻璃彩球、轻轻摇头的圣诞老人、驯鹿和迷你圣诞树。
- 小玩具与雪花只在输入框上方稀疏飘落，不遮挡输入和点击。
- 雪花沿输入框圆角逐渐堆积，雪条变厚后自然淡出，再重新循环。
- 零依赖、响应式，并适配系统“减少动态效果”设置。

### 本地预览

直接用浏览器打开 `preview.html`，无需安装依赖或启动服务。

### 接入使用

1. 将 `src/christmas-candy.css` 和 `src/christmas-candy.js` 复制到你的项目。
2. 从 `preview.html` 复制 `.input-stage` 内的装饰结构，以及 `#christmas-candy-canvas`；右上角开关可按需保留。
3. 在页面中引入文件，并在 DOM 就绪后初始化：

```html
<link rel="stylesheet" href="src/christmas-candy.css">
<script src="src/christmas-candy.js"></script>
<script>
  const effect = ChristmasCandy.init({
    root: document.querySelector('.input-stage'),
    enabled: true
  });
</script>
```

注入桌面软件时，请先注入 CSS 和装饰 DOM，再执行 JavaScript。模块会自动读取 `.chat-input` 的位置与圆角；如果黑色边框使用其他元素，可在 `init()` 中通过 `surface` 指定。

```js
effect.setEnabled(false); // 关闭特效
effect.setEnabled(true);  // 开启特效
effect.resize();          // 重新计算视口和输入框位置
effect.destroy();         // 停止动画并移除事件监听
```

## Project structure / 目录结构

```text
agy-christmas-candy/
├── preview.html
├── src/
│   ├── christmas-candy.css
│   └── christmas-candy.js
├── README.md
└── LICENSE
```

## License / 开源协议

Released under the [MIT License](LICENSE). / 基于 [MIT 协议](LICENSE) 开源。
