# 违规图片扫描器 - PaddleOCR 版本

## 项目简介

本项目是一个基于 Electron 的图片扫描工具,使用百度开源的 **PaddleOCR** 引擎进行文字识别,可以自动检测图片中的违规关键词。

### 主要特性

- ✅ **高精度识别**: 使用 PaddleOCR,识别率接近商业 API
- ✅ **完全免费**: PaddleOCR 完全开源免费
- ✅ **中英文混合**: 支持中英文混合识别
- ✅ **自定义关键词**: 可动态添加/删除违规关键词
- ✅ **批量扫描**: 支持文件夹批量扫描
- ✅ **一键删除**: 可将违规图片移入回收站

## 安装步骤

### 1. 安装 Python 依赖

首先确保你已安装 Python 3.8 或更高版本,然后安装 PaddleOCR 相关依赖:

```bash
pip install -r requirements.txt
```

**注意**: 首次运行时,PaddleOCR 会自动下载模型文件(约 10MB),请耐心等待。

### 2. 安装 Node.js 依赖

```bash
npm install
```

## 使用方法

### 启动应用

需要**同时启动**两个服务:

#### 1. 启动 PaddleOCR 服务(必须先启动)

在项目目录下打开一个终端,运行:

```bash
python ocr_server.py
```

看到以下输出表示服务启动成功:

```
==================================================
PaddleOCR 服务器启动中...
服务地址: http://localhost:5000
==================================================
```

#### 2. 启动 Electron 应用

在项目目录下打开**另一个**终端,运行:

```bash
npm run start
```

### 使用流程

1. **选择图片**: 点击"选择文件夹"或"选择单个文件"
2. **自动识别**: 应用会自动使用 PaddleOCR 识别图片中的文字
3. **关键词检测**: 自动检测是否包含违规关键词
4. **处理违规图片**: 对于包含违规词的图片,可以:
   - 点击"打开位置"查看文件
   - 点击"移入回收站"删除文件

### 自定义关键词

在应用界面的"违规词黑名单"区域:
- 输入新关键词后点击"添加"
- 点击关键词后的"×"可删除

## 打包发布

```bash
npm run build
```

打包后的应用在 `dist` 目录下。

**注意**: 打包后的应用仍需要 Python 环境和 PaddleOCR 服务,建议:
1. 将 Python 环境打包(使用 PyInstaller)
2. 或在目标机器上安装 Python 和依赖

## 技术栈

- **前端**: Electron + HTML + CSS + JavaScript
- **OCR 引擎**: PaddleOCR (百度开源)
- **后端服务**: Flask (Python)
- **HTTP 通信**: Axios

## 常见问题

### Q: 提示"无法连接到 OCR 服务"

**A**: 请确保已先启动 Python OCR 服务 (`python ocr_server.py`)

### Q: OCR 识别速度慢

**A**: 
- 首次运行会下载模型,之后会快很多
- PaddleOCR 比 Tesseract 更准确,但可能稍慢
- 可以考虑使用 GPU 版本的 PaddlePaddle 加速

### Q: 如何使用 GPU 加速

**A**: 卸载 CPU 版本,安装 GPU 版本:

```bash
pip uninstall paddlepaddle
pip install paddlepaddle-gpu
```

## 许可证

ISC
