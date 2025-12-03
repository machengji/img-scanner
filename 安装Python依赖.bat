@echo off
chcp 65001 >nul
echo ========================================
echo Python 版本检查
echo ========================================
echo.

echo 正在检查 Python 版本...
python --version
if errorlevel 1 (
    echo.
    echo [错误] 未找到 Python!
    echo 请先安装 Python 3.11
    echo 查看安装指南: Python安装指南.md
    pause
    exit /b 1
)

echo.
echo ========================================
echo 检查 Python 版本是否兼容
echo ========================================
echo.
echo PaddleOCR 要求 Python 3.8 - 3.11
echo 如果你的版本是 3.12 或更高,请降级到 3.11
echo.

python -c "import sys; v=sys.version_info; exit(0 if (3,8)<=v<(3,12) else 1)"
if errorlevel 1 (
    echo [警告] Python 版本可能不兼容!
    echo 当前版本:
    python --version
    echo.
    echo 建议安装 Python 3.11.9
    echo 查看: Python安装指南.md
    echo.
    choice /C YN /M "是否继续安装(可能失败)?"
    if errorlevel 2 exit /b 1
)

echo.
echo ========================================
echo 开始安装依赖
echo ========================================
echo.
echo 这可能需要 5-10 分钟,请耐心等待...
echo.

echo [1/3] 升级 pip...
python -m pip install --upgrade pip

echo.
echo [2/3] 安装基础依赖...
python -m pip install flask flask-cors

echo.
echo [3/3] 安装 PaddleOCR (这一步可能较慢)...
echo 使用清华镜像源加速下载...
python -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple paddleocr paddlepaddle

if errorlevel 1 (
    echo.
    echo [错误] PaddlePaddle 安装失败!
    echo.
    echo 可能的原因:
    echo 1. Python 版本不兼容 (需要 3.8-3.11)
    echo 2. 网络问题
    echo.
    echo 解决方法:
    echo 1. 检查 Python 版本: python --version
    echo 2. 如果版本不对,请安装 Python 3.11
    echo 3. 查看详细指南: Python安装指南.md
    pause
    exit /b 1
)

echo.
echo ========================================
echo 安装完成!
echo ========================================
echo.
echo 现在可以启动服务了:
echo 1. 双击运行: 启动应用.bat
echo 或
echo 2. 手动运行: python ocr_server.py
echo.
echo 首次运行会下载 OCR 模型(约 10MB)
echo.
pause
