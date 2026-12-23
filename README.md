# 🎄 AGY Christmas Candy

A lightweight Christmas candy effect for the Antigravity chat composer, built with Canvas, SVG, and vanilla CSS/JavaScript.

轻量、零依赖的 Antigravity 聊天输入框圣诞特效，使用 Canvas、SVG 和原生 CSS/JavaScript 实现，可作为独立插件运行，无需安装 AGY Beautify。

[English](#english) · [中文](#中文)

## English

### Features

- Candy-cane trim, glass ornaments, a swaying Santa, a reindeer, and a tiny Christmas tree.
- Sparse toy particles and snowflakes fall above the input; snow gradually gathers along its rounded edge.
- Runs as a standard standalone Antigravity plugin with no AGY Beautify dependency.
- Detects both AGY Beautify's runtime and its existing Christmas DOM instance, yields to it, and never creates a second effect.
- Responsive, dependency-free, and does not block input or pointer events. Hover near the reindeer to reveal the on/off toggle.
- Compatible with Antigravity v2.40.0+ and earlier versions.

### Method 1: Preview `preview.html` directly in a browser

Open `preview.html` in any modern browser. No installation, build step, or local server is required.

```bash
git clone --depth 1 https://github.com/xuanx991/agy-christmas-candy.git
open agy-christmas-candy/preview.html
```

On Linux, replace `open` with `xdg-open`; on Windows, open the file from Explorer.

### Method 2: One-click installation into Antigravity

Requirements: Antigravity, Node.js 22 or newer, and Bash. The remote installer also needs `curl` and `tar`. It works natively on macOS/Linux and through Git Bash or WSL on Windows.

Install directly from GitHub:

```bash
curl -fsSL https://raw.githubusercontent.com/xuanx991/agy-christmas-candy/main/install.sh | bash
```

Or install with Git from a clean working directory:

```bash
git clone --depth 1 https://github.com/xuanx991/agy-christmas-candy.git && ./agy-christmas-candy/install.sh
```

Both commands install the standard plugin to:

```text
~/.gemini/config/plugins/agy-christmas-candy
```

Restart Antigravity after installation. The plugin has no web UI, MCP server, hooks, or package dependencies.

Uninstall directly from GitHub:

```bash
curl -fsSL https://raw.githubusercontent.com/xuanx991/agy-christmas-candy/main/uninstall.sh | bash
```

If you have a local clone or an installed copy, you can also run:

```bash
./uninstall.sh
# or
~/.gemini/config/plugins/agy-christmas-candy/uninstall.sh
```

Restart Antigravity after uninstalling. Only the `agy-christmas-candy` directory is removed.

### Using with AGY Beautify

You can keep both plugins enabled. This plugin checks for `globalThis.__agyBeautifyRuntime` and `#agy-beautify-christmas-candy` before every synchronization. If either exists, it destroys and removes its own effect; when Beautify's effect disappears, the standalone effect can resume. Its own `globalThis.__agyChristmasCandyRuntime` guard also prevents repeated injection by the same plugin.

The installer and uninstaller never modify AGY Beautify, Antigravity's application files, or `app.asar`.

### Use in another web project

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

Snow alignment and corner radius are measured from `.chat-input` automatically; pass `surface` in `init()` to target a different bordered element.

```js
effect.setEnabled(false); // Turn the effect off
effect.setEnabled(true);  // Turn the effect on
effect.resize();          // Recalculate the viewport and input position
effect.destroy();         // Stop animation and remove event listeners
```

## 中文

### 特效内容

- 拐杖糖细边、玻璃彩球、轻轻摇头的圣诞老人、驯鹿和迷你圣诞树。
- 小玩具与雪花在输入框上方稀疏飘落，并沿输入框圆角逐渐堆积。
- 可作为标准 Antigravity 独立插件运行，不依赖 AGY Beautify。
- 同时检测 Beautify 运行时和已有圣诞 DOM 实例，检测到后主动避让，不会重复创建特效。
- 零依赖、响应式，不阻挡输入和点击；已兼容 Antigravity v2.40.0+ 及旧版。
- 鼠标靠近驯鹿可显示特效开关。

### 方式一：浏览器直接预览 `preview.html`

用任意现代浏览器直接打开 `preview.html`，无需安装依赖、构建或启动本地服务。

```bash
git clone --depth 1 https://github.com/xuanx991/agy-christmas-candy.git
open agy-christmas-candy/preview.html
```

Linux 可将 `open` 换成 `xdg-open`；Windows 可直接在资源管理器中打开该文件。

### 方式二：一键安装到 Antigravity

> **安装避坑提示**：请直接通过终端或手动复制到插件目录安装，**不要**把文件夹拖进对话框让 Antigravity AI 代为安装（会被内置安全策略拦截）；安装完成后请**完全退出并重启** Antigravity。

环境要求：Antigravity、Node.js 22 或更新版本、Bash。远程安装还需要 `curl` 和 `tar`；macOS/Linux 可直接执行，Windows 可通过 Git Bash 或 WSL 执行。

从 GitHub 一键安装：

```bash
curl -fsSL https://raw.githubusercontent.com/xuanx991/agy-christmas-candy/main/install.sh | bash
```

也可以在干净目录中使用 Git 安装：

```bash
git clone --depth 1 https://github.com/xuanx991/agy-christmas-candy.git && ./agy-christmas-candy/install.sh
```

两种方式都会将标准插件安装到：

```text
~/.gemini/config/plugins/agy-christmas-candy
```

安装后重启 Antigravity。插件不包含 Web UI、MCP 服务、hooks 或第三方包依赖。

从 GitHub 一键卸载：

```bash
curl -fsSL https://raw.githubusercontent.com/xuanx991/agy-christmas-candy/main/uninstall.sh | bash
```

如果已有本地仓库或安装目录，也可以执行：

```bash
./uninstall.sh
# 或
~/.gemini/config/plugins/agy-christmas-candy/uninstall.sh
```

卸载后重启 Antigravity。脚本只会删除 `agy-christmas-candy` 目录。

### 与 AGY Beautify 同时开启

两个插件可以同时保持启用。本插件每次同步前都会检查 `globalThis.__agyBeautifyRuntime` 和 `#agy-beautify-christmas-candy`；只要检测到其中一个，就会销毁并移除自己的特效。Beautify 的圣诞实例消失后，独立特效可以继续运行。自身的 `globalThis.__agyChristmasCandyRuntime` 守卫也会防止同一插件重复注入。

安装与卸载脚本不会修改 AGY Beautify、Antigravity 应用文件或 `app.asar`。

### Windows 用户必看（装完不显示 / 报错怎么办）

1. **开启调试端口（最常见）**：**Antigravity v2.43.0+ 已原生自带调试端口，升级后无需手动配置。**若使用旧版 Windows Antigravity，默认直接双击图标启动时未开启 `DevToolsActivePort` 调试通道，挂件无法注入到输入框。
   - 右键桌面上的 Antigravity 快捷方式 → **属性** → 在「目标(T)」栏最后面先加一个**空格**，再粘贴 `--remote-debugging-port=9222` → 点击确定。
   - **完全退出 Antigravity 后，通过这个快捷方式重新打开**即可。
2. **安装 Node.js**：如果后台提示找不到 `node` 或 `ELECTRON_RUN_AS_NODE` 相关报错，请先前往 [Node.js 官网](https://nodejs.org/) 下载并安装 **LTS 长期支持版**，装完后重启 Antigravity 即可。

### 接入其他 Web 项目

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

模块会自动读取 `.chat-input` 的位置与圆角；如果边框使用其他元素，可在 `init()` 中通过 `surface` 指定。

```js
effect.setEnabled(false); // 关闭特效
effect.setEnabled(true);  // 开启特效
effect.resize();          // 重新计算视口和输入框位置
effect.destroy();         // 停止动画并移除事件监听
```

## Project structure / 目录结构

```text
agy-christmas-candy/
├── plugin.json                         # Antigravity plugin manifest / 插件清单
├── install.sh                          # Local or curl-based installer / 本地及 curl 安装
├── uninstall.sh                        # One-click uninstaller / 一键卸载
├── preview.html                        # Browser preview / 浏览器预览
├── sidecars/christmas_candy/
│   ├── sidecar.json                    # Standalone sidecar manifest / 独立 sidecar 清单
│   ├── server.mjs                      # Minimal CDP injector / 极简 CDP 注入器
│   ├── runtime.mjs                     # Lifecycle and conflict guards / 生命周期与冲突守卫
│   └── decoration.html                 # Shared SVG decorations / 共享 SVG 装饰
├── src/
│   ├── christmas-candy.css
│   └── christmas-candy.js
├── README.md
└── LICENSE
```

## License / 开源协议

Released under the [MIT License](LICENSE). / 基于 [MIT 协议](LICENSE) 开源。


## 更新日志

* **v1.0.2 · Shadow DOM 样式隔离与 v2.42.0 兼容升级**：将挂件 DOM 与 CSS 封装进独立 `Shadow DOM`（`attachShadow`），宿主容器层级调整为 `z-index: 1`，彻底避免与 Antigravity 原生界面及其他插件产生样式串扰；已实测兼容 Antigravity v2.42.0。

* **修复单装默认显示与重启记忆**：新增本地持久化记忆（`~/.gemini/config/agy-widget-active.json`），退出重启 Antigravity 后稳稳停留在上次选中的挂件；同时修复单独安装本挂件时首次打开不默认显示的问题。
* **新增横版双按钮更新提醒**：首次检测到新版本时在输入框右上角展示横版双按钮胶囊（「立即更新」/「稍后更新」），自适应深浅色主题；点击「稍后更新」后优雅收起至挂件开关菜单内，并支持启动及每 6 小时静默检查更新。
* **优化提示横幅精准避让**：新增输入框同级独立提示横幅（如 `Invalid Media` 警告条）精准避让，避免挂件遮挡提示信息且不误伤正常对话滚动视图。
* **二级弹窗智能避让**：输入 `/` 或 `@` 弹出宽幅菜单时挂件自动淡出让位不遮挡；点击 `+` 号等小菜单时动画保持正常播放。

* **挂件胶囊自动注册/注销**：新增全局挂件注册表（`window.__AGY_WIDGET_REGISTRY__`）支持，插件挂载或卸载时会自动在输入栏切换胶囊中添加或移除「圣诞糖果」选项，无需手动维护列表。
* **限制糖果飘落范围**：将糖果与雪花的水平生成范围限定在输入栏上方 `[fallLeft, fallRight]` 内，避免飘落到左侧边栏及右侧操作区。
