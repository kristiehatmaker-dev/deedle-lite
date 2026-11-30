# DeepL Lite — 经典版桌面翻译客户端（本地 API 密钥直连）

这是一个还原**老版 DeepL 桌面客户端**纯净体验的本地翻译程序，专为日常**查词、短语与段落互译**设计，无广告、无多余侧边栏干扰，直接通过你自己的 **DeepL API 密钥**（支持 `:fx` 免费版与 Pro 专业版）连接官方接口。

## 直接下载免安装 `.exe`（无需安装 Node.js）

前往 [**GitHub Releases 下载页面**](https://github.com/kristiehatmaker-dev/deepl-desktop-lite/releases/tag/v1.0.0) 直接下载以下任一版本双击运行：

- **[`DeepL-Lite-Portable.exe`](https://github.com/kristiehatmaker-dev/deepl-desktop-lite/releases/download/v1.0.0/DeepL-Lite-Portable.exe)（71 MB，完整 Electron 桌面版）**：内置独立内核、无边框标题栏、窗口置顶图钉、系统托盘驻留及 `Alt + D` 全局快捷键。
- **[`DeepL-Lite.exe`](https://github.com/kristiehatmaker-dev/deepl-desktop-lite/releases/download/v1.0.0/DeepL-Lite.exe)（6.6 MB，超轻量极速版）**：Go 原生单文件编译，双击 0.2 秒弹出独立窗口，同样支持 `Alt + D` 全局剪贴板取词翻译。
- **[`DeepL-Lite-Exe.zip`](https://github.com/kristiehatmaker-dev/deepl-desktop-lite/releases/download/v1.0.0/DeepL-Lite-Exe.zip)（2.7 MB，轻量版压缩包）**。

> 首次在 Windows 双击若弹出蓝色 *“Windows 已保护你的电脑”*，点击 **「更多信息」→「仍要运行」** 即可。进入程序后点击右上角 **「API 密钥」** 填入你的密钥并保存即可使用。

---

## 功能亮点

- **经典双栏纯净界面**：左原文、右译文，针对单词/短语自动放大字号，长段落自动优化行距，支持深色/浅色主题切换。
- **专属 API 密钥管理与额度查询**：
  - 点击顶部 **「API 密钥」** 按钮即可随时填入或更换密钥。
  - 自动识别 `:fx` 结尾的 **DeepL API Free**（`api-free.deepl.com`）与 **API Pro**（`api.deepl.com`），也支持自定义接口地址。
  - 内置 **「测试并查额度」**，实时查看当月已用字符数与剩余配额。
  - 密钥仅保存在你本机系统的用户数据目录（Windows 下为 `%APPDATA%\deepl-desktop-lite\config.json`），不会写死在源码中。
- **智能中英双向互译**：当源语言保持「自动检测」时，输入外文自动译为中文，输入中文自动切换译为英文，无需频繁手动点互换。
- **PDF 合并断行 & 省额度模式**：
  - 一键合并从论文 / PDF 复制出来的多余断行。
  - 支持随时关闭「输入时自动实时翻译」，改为仅按 `Ctrl + Enter` 触发，节省 API 字符额度。
- **Windows 桌面效率特性**：
  - **窗口置顶**：阅读文献或网页时可将小窗钉在最前。
  - **全局快捷键取词翻译**（默认 `Alt + D`）：任意软件选中文字 `Ctrl + C` 后按 `Alt + D`，立即唤起窗口并完成翻译。
  - **系统托盘驻留**：关闭窗口可最小化到右下角托盘随时待命。

---

## 在 Windows 上运行与打包指南

### 前置条件
确保电脑已安装 [Node.js LTS](https://nodejs.org/)（建议 v20 或 v22+）。
> 如果国内安装 Electron 较慢，可先在命令行执行：
> ```powershell
> npm config set registry https://registry.npmmirror.com
> $env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
> ```

### 方式一：直接双击启动桌面端
1. 双击运行目录中的 **`start-windows.bat`**（首次运行会自动安装依赖并启动客户端）。
2. 或者在终端执行：
   ```bash
   npm install
   npm start
   ```

### 方式二：打包成独立 `.exe` 程序（便携单文件 + 安装包）
1. 双击运行 **`build-windows.bat`**，或在终端执行：
   ```bash
   npm run build:win
   ```
2. 打包完成后，`dist/` 目录下会生成：
   - `DeepL Lite-1.0.0-x64-portable.exe`（免安装单文件版，放到任意位置双击即用）
   - `DeepL Lite-1.0.0-x64-nsis.exe`（标准安装包，支持生成桌面快捷方式）

### 方式三：轻量本地网页模式（无需安装 Electron）
如果你想在零第三方依赖下快速跑起来：
```bash
npm run preview
```
浏览器访问 `http://127.0.0.1:3456` 即可使用同一套翻译后端与界面。

---

## 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + Enter` | 立即翻译当前文本 |
| `Ctrl + Shift + C` | 一键复制译文 |
| `Ctrl + Shift + S` | 互换源语言/目标语言与文本 |
| `Ctrl + ,` | 打开 API 密钥与偏好设置 |
| `Ctrl + H` | 打开/关闭翻译历史与收藏抽屉 |
| `Esc` | 关闭弹窗或在输入框内一键清空原文 |
| `Alt + D` *(全局)* | 唤起桌面窗口并直接翻译剪贴板内容（可在设置中修改） |
| `Alt + Shift + D` *(全局)* | 全局显示 / 隐藏主窗口 |
