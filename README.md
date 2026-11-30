# Deedle Lite — 极简本地桌面翻译客户端

**Deedle Lite** 是一款专注**日常查词、短语与段落互译**的轻量本地桌面翻译客户端，采用清爽双栏界面设计，无广告、无多余侧边栏干扰，支持填入你自己的 **DeepL API v2 密钥**（兼容 `:fx` 免费版与 Pro 专业版）本地直连翻译。

> *声明：本项目（Deedle Lite）为独立开发的第三方开源本地工具，仅通过用户自行配置的官方开发者 API 接口通信，与 DeepL SE 无官方隶属或背书关系。*

---

## 直接下载免安装 `.exe`（无需安装 Node.js）

点击下方任意链接即可直接下载到电脑双击运行（文件同样位于仓库 [`releases/`](./releases) 目录下）：

- **[点击直接下载 `Deedle-Lite-Portable.exe`（71 MB，完整 Electron 桌面版）](https://github.com/kristiehatmaker-dev/deedle-lite/raw/main/releases/Deedle-Lite-Portable.exe)**：内置独立内核、无边框标题栏、窗口置顶图钉、系统托盘驻留及 `Alt + D` 全局快捷键。
- **[点击直接下载 `Deedle-Lite.exe`（6.6 MB，超轻量极速版）](https://github.com/kristiehatmaker-dev/deedle-lite/raw/main/releases/Deedle-Lite.exe)**：Go 原生单文件编译，双击 0.2 秒弹出独立窗口，同样支持 `Alt + D` 全局剪贴板取词翻译。
- **[点击直接下载 `Deedle-Lite-Exe.zip`（2.7 MB，轻量版压缩包）](https://github.com/kristiehatmaker-dev/deedle-lite/raw/main/releases/Deedle-Lite-Exe.zip)**。

> 首次在 Windows 双击若弹出蓝色 *“Windows 已保护你的电脑”*，点击 **「更多信息」→「仍要运行」** 即可。进入程序后点击右上角 **「API 密钥」** 填入你的密钥并保存即可使用。

---

## 功能亮点

- **左右 / 上下双布局自由切换（自动记忆）**：顶部工具栏一键切换 **左右分栏**（左原文 · 右译文）或 **上下分栏**（上原文 · 下译文，适合贴边窄窗对照阅读），自动保存偏好，下次启动按上次布局打开。
- **经典纯净排版**：针对单词/短语自动放大字号，长段落自动优化行距，支持深色/浅色主题切换。
- **独立 API 密钥配置与额度查询**：
  - 点击顶部 **「API 密钥」** 按钮即可随时填入或更换密钥。
  - 自动识别 `:fx` 结尾的免费版密钥（`api-free.deepl.com`）与专业版密钥（`api.deepl.com`），也支持自定义接口地址。
  - 内置 **「测试并查额度」**，实时查看当月已用字符数与剩余配额。
  - 密钥仅保存在你本机系统的用户数据目录（Windows 下为 `%APPDATA%\deedle-lite\config.json`），不会写死在源码中。
- **智能中英双向互译**：当源语言保持「自动检测」时，输入外文自动译为中文，输入中文自动切换译为英文，无需频繁手动点互换。
- **PDF 合并断行 & 省额度模式**：
  - 一键合并从论文 / PDF 复制出来的多余断行。
  - 支持随时关闭「输入时自动实时翻译」，改为仅按 `Ctrl + Enter` 触发，节省 API 字符额度。
- **Windows 桌面效率特性**：
  - **窗口置顶**：阅读文献或网页时可将小窗钉在最前。
  - **全局快捷键取词翻译**（默认 `Alt + D`）：任意软件选中文字 `Ctrl + C` 后按 `Alt + D`，立即唤起窗口并完成翻译。
  - **系统托盘驻留**：关闭窗口可最小化到右下角托盘随时待命。

---

## 从源码运行或自行打包

确保电脑已安装 [Node.js LTS](https://nodejs.org/)（v20 / v22+）：

- 双击 **`start-windows.bat`**：自动通过国内镜像安装依赖并启动 Electron 客户端。
- 双击 **`start-instant.bat`**：零依赖秒开本地独立应用窗口模式。
- 双击 **`build-windows.bat`**：在 `dist/` 目录打包生成便携版 `.exe`。

---

## 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + Enter` | 立即翻译当前文本 |
| `Ctrl + Shift + C` | 一键复制译文 |
| `Ctrl + Shift + S` | 互换源语言/目标语言与文本 |
| `Ctrl + L` | 切换 **左右分栏 / 上下分栏** 布局（自动记忆） |
| `Ctrl + ,` | 打开 API 密钥与偏好设置 |
| `Ctrl + H` | 打开/关闭翻译历史与收藏抽屉 |
| `Esc` | 关闭弹窗或在输入框内一键清空原文 |
| `Alt + D` *(全局)* | 唤起桌面窗口并直接翻译剪贴板内容（可在设置中修改） |
| `Alt + Shift + D` *(全局)* | 全局显示 / 隐藏主窗口 |
