const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const axios = require('axios');

// 请求队列管理(避免超过 QPS 限制)
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 600; // 最小请求间隔 600ms (QPS < 2)

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function throttleRequest() {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
        console.log(`限流等待 ${waitTime}ms...`);
        await sleep(waitTime);
    }
    lastRequestTime = Date.now();
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: false
        }
    });
    win.loadFile('index.html');
    win.webContents.openDevTools();
}

app.whenReady().then(() => {
    // Handle folder selection request
    ipcMain.handle('dialog:openDirectory', async () => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            properties: ['openDirectory']
        });
        if (canceled) return null;
        return filePaths[0];
    });

    // Handle single file selection request
    ipcMain.handle('dialog:openFile', async () => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [
                { name: 'Images', extensions: ['jpg', 'png', 'jpeg', 'bmp'] }
            ]
        });
        if (canceled) return null;
        return filePaths[0];
    });

    // Handle file recycle request (move to trash)
    ipcMain.handle('recycle-file', async (event, filePath) => {
        try {
            await shell.trashItem(filePath);
            return true;
        } catch (e) {
            console.error('Failed to trash item:', e);
            return false;
        }
    });

    // Handle OCR request (使用百度 OCR API + Tesseract.js 备选)
    ipcMain.handle('ocr-image', async (event, imagePath) => {
        console.log(`Processing OCR for: ${imagePath}`);
        try {
            const fs = require('fs');

            // 百度 OCR API 配置
            const API_KEY = 'v42iYMjoXLeODuXp6DEkPnn7';
            const SECRET_KEY = 'C5Gut0SAQ4jO68gTXxKEeMPYUKbM1Of6';

            // 如果没有配置 API Key,使用 Tesseract.js 作为备选
            if (API_KEY === 'YOUR_API_KEY') {
                console.warn('未配置百度 OCR API,使用 Tesseract.js 备选方案');
                const Tesseract = require('tesseract.js');
                const result = await Tesseract.recognize(imagePath, 'chi_sim+eng');
                return result.data.text;
            }

            // ⚠️ 限流:避免超过 QPS 限制 (百度免费版 QPS=2)
            await throttleRequest();

            // 1. 获取 Access Token
            const tokenUrl = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${API_KEY}&client_secret=${SECRET_KEY}`;
            const tokenResponse = await axios.get(tokenUrl);
            const accessToken = tokenResponse.data.access_token;

            // 2. 读取图片并转为 Base64
            const imageBuffer = fs.readFileSync(imagePath);
            const imageBase64 = imageBuffer.toString('base64');

            // 3. 调用百度 OCR API (通用文字识别-高精度版)
            const ocrUrl = `https://aip.baidubce.com/rest/2.0/ocr/v1/accurate_basic?access_token=${accessToken}`;
            const ocrResponse = await axios.post(ocrUrl,
                `image=${encodeURIComponent(imageBase64)}`,
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    timeout: 30000
                }
            );

            // 4. 检查错误
            if (ocrResponse.data.error_code) {
                const errorCode = ocrResponse.data.error_code;
                const errorMsg = ocrResponse.data.error_msg;

                // QPS 限制错误 (error_code: 18),使用 Tesseract.js 备选
                if (errorCode === 18) {
                    console.warn('⚠️ 触发 QPS 限制,切换到 Tesseract.js 备选方案');
                    const Tesseract = require('tesseract.js');
                    const result = await Tesseract.recognize(imagePath, 'chi_sim+eng');
                    return result.data.text;
                }

                throw new Error(`百度 OCR 错误 [${errorCode}]: ${errorMsg}`);
            }

            // 5. 解析结果
            if (ocrResponse.data.words_result) {
                const textLines = ocrResponse.data.words_result.map(item => item.words);
                const fullText = textLines.join('\n');
                console.log(`✅ 百度 OCR 识别成功,识别了 ${textLines.length} 行文本`);
                return fullText;
            } else {
                throw new Error('OCR 识别失败: ' + JSON.stringify(ocrResponse.data));
            }

        } catch (err) {
            console.error("❌ OCR Failed:", err.message);

            // 如果百度 OCR 失败,尝试使用 Tesseract.js 备选
            if (err.message.includes('百度 OCR') || err.code === 'ECONNREFUSED') {
                console.warn('百度 OCR 失败,切换到 Tesseract.js 备选方案');
                try {
                    const Tesseract = require('tesseract.js');
                    const result = await Tesseract.recognize(imagePath, 'chi_sim+eng');
                    console.log('✅ Tesseract.js 识别成功');
                    return result.data.text;
                } catch (tessErr) {
                    throw new Error(`所有 OCR 方案均失败: ${err.message}`);
                }
            }

            throw err;
        }
    });

    // Handle open file location
    ipcMain.handle('open-file-location', async (event, filePath) => {
        shell.showItemInFolder(filePath);
    });

    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
