# 语雀下载助手

<div align="center">

[![Release](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/gxr404/yuque-dl)
[![Platform](https://img.shields.io/badge/platform-Windows-lightgrey.svg)](https://github.com/gxr404/yuque-dl)
[![Go](https://img.shields.io/badge/go-1.21+-00ADD8.svg)](https://golang.org/)
[![Wails](https://img.shields.io/badge/wails-v2-22a6b3.svg)](https://wails.io/)

**语雀知识库一键下载工具 - 现代化 Windows GUI 客户端**

</div>

## 📖 简介

语雀下载助手是一款基于 Go + Wails v2 开发的 Windows 桌面应用，提供图形化界面来使用 [yuque-dl](https://github.com/gxr404/yuque-dl) 工具，帮助您轻松下载语雀知识库为本地 Markdown 文档。

## ✨ 特性

- 🎯 **一键下载** - 输入 URL 即可下载整个知识库
- 📁 **智能目录选择** - 可视化选择下载目录
- 📊 **实时进度** - 显示下载进度和详细日志
- 🎨 **现代界面** - 清爽的 UI 设计，操作流畅
- 🚀 **轻量快速** - 仅 10MB，启动迅速
- 🌐 **本地运行** - 完全离线，无需联网（除下载语雀内容）

## 📦 前置要求

### 必需环境

本应用依赖系统的 `yuque-dl` 命令行工具，请先完成以下安装：

#### 1. 安装 Node.js

访问 [Node.js 官网](https://nodejs.org/) 下载并安装 LTS 版本（推荐 v20+）。

安装后验证：
```powershell
node --version
```

#### 2. 安装 yuque-dl

打开 PowerShell（管理员），执行：
```powershell
npm install -g yuque-dl
```

安装后验证：
```powershell
yuque-dl --version
```

> 💡 **提示**：如果遇到权限问题，可能需要以管理员身份运行 PowerShell。

## 🚀 安装使用

### 方法一：直接运行（推荐）

1. 下载 `语雀下载助手.exe`
2. 双击运行
3. 按提示配置下载参数

### 方法二：从源码编译

```bash
# 克隆项目
git clone <repository-url>
cd yuque-helper

# 安装依赖
go mod download
cd frontend && npm install && npm run build
cd ..

# 编译 Windows 版本
GOOS=windows GOARCH=amd64 wails build -o 语雀下载助手.exe
```

编译产物位置：`build/bin/语雀下载助手.exe`

## 📖 使用指南

### 基础使用

1. **启动应用** - 双击运行 `语雀下载助手.exe`

2. **填写配置**
   - **语雀知识库 URL**：例如 `https://www.yuque.com/yuque/thyzgp`
   - **下载目录**：点击"浏览"选择或手动输入路径
   - **Cookie Token**：私有知识库需要填写（可选）
   - **Cookie Key**：默认 `_yuque_session`（可选）

3. **高级选项**
   - ☑️ **忽略图片**：不下载图片文件，节省空间
   - ☑️ **生成目录**：自动生成文档索引目录

4. **开始下载** - 点击"开始下载"按钮

### 获取 Cookie Token

对于私有知识库，需要从浏览器获取 Cookie：

1. 打开浏览器，登录语雀
2. 按 `F12` 打开开发者工具
3. 切换到 **Network**（网络）标签
4. 刷新语雀页面
5. 点击任意请求，查看 **Request Headers**
6. 找到 `cookie` 字段，复制 `_yuque_session=xxx` 中的 `xxx` 部分
7. 粘贴到应用的 **Cookie Token** 输入框

### 功能按钮说明

| 按钮 | 功能 |
|------|------|
| **开始下载** | 开始/停止下载任务 |
| **本地预览** | 打开下载目录进行预览 |
| **打开目录** | 使用资源管理器打开下载目录 |
| **浏览** | 选择下载目录（弹出系统对话框） |
| **清空日志** | 清除日志区域的显示内容 |
| **复制日志** | 复制所有日志到剪贴板 |

## 🛠️ 技术栈

- **前端**：HTML5 + CSS3 + Vanilla JavaScript
- **后端**：Go 1.21+
- **框架**：[Wails v2](https://wails.io/)
- **核心工具**：[yuque-dl](https://github.com/gxr404/yuque-dl)
- **文件夹选择**：VBScript + Shell.Application

## 📁 项目结构

```
yuque-helper/
├── frontend/
│   └── dist/
│       └── index.html          # 前端 UI（内联 CSS/JS）
├── main.go                      # Go 后端主逻辑
├── main_app.go                  # Wails 应用入口
├── main_windows.go              # Windows 平台特定代码
├── main_other.go                # 其他平台代码
├── wails.json                   # Wails 配置
├── go.mod                       # Go 模块定义
└── README.md                    # 本文件
```

## 🔧 开发指南

### 开发模式运行

```bash
# 安装 Wails CLI
go install github.com/wailsapp/wails/v2/cmd/wails@latest

# 开发模式（热重载）
wails dev

# 生产构建
wails build
```

### 修改前端

前端代码位于 `frontend/dist/index.html`，所有 CSS 和 JavaScript 都已内联。

修改后：
```bash
wails build  # 重新编译
```

### 自定义应用信息

编辑 `wails.json` 修改应用名称、版本、图标等：

```json
{
  "name": "语雀下载助手",
  "version": "1.0.0",
  "icon": "assets/app.icon.png"
}
```

## ❓ 常见问题

### Q: 点击"开始下载"后提示找不到 yuque-dl

**A**: 请确认已正确安装 yuque-dl：
```powershell
yuque-dl --version
```

如果命令不存在，重新安装：
```powershell
npm install -g yuque-dl
```

### Q: 下载私有知识库失败

**A**: 需要填写 Cookie Token，获取方法参考上方"获取 Cookie Token"章节。

### Q: 下载的文档乱码

**A**: 语雀内容本身编码问题，建议下载后使用 Markdown 编辑器（如 VS Code）重新保存为 UTF-8 编码。

### Q: 下载过程中卡住不动

**A**: 
1. 检查网络连接是否正常
2. 检查语雀知识库是否可访问
3. 点击"停止下载"后重试
4. 查看日志区域是否有错误信息

### Q: 想打包成全包含版本（不需要 Node.js）

**A**: 当前版本为轻量版（10MB），需要系统安装 Node.js。如需全包含版本（约 80MB），请参考项目源码中的零依赖打包脚本。

## 📄 许可证

本项目基于 MIT 许可证开源。

## 🙏 致谢

- [yuque-dl](https://github.com/gxr404/yuque-dl) - 核心下载工具
- [Wails](https://wails.io/) - Go 桌面应用框架
- [Node.js](https://nodejs.org/) - JavaScript 运行时

## 📬 反馈与支持

如有问题或建议，欢迎提交 Issue 或 Pull Request。

---

<div align="center">

**Made with ❤️ using Go + Wails**

</div>
