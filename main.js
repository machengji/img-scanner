const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const Tesseract = require('tesseract.js');

function createWindow() {
    const win = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false, // Security best practice
            contextIsolation: true,
            sandbox: false // Allow Node.js modules in preload
        }
    });
    win.loadFile('index.html');
    win.webContents.openDevTools(); // Open DevTools for debugging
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
            await shell.trashItem(filePath); // Move to trash
            return true;
        } catch (e) {
            console.error('Failed to trash item:', e);
            return false;
        }
    });

    // Handle OCR request
    ipcMain.handle('ocr-image', async (event, imagePath) => {
        console.log(`Processing OCR for: ${imagePath}`);
        try {
            // Determine tessdata path based on environment
            const isPackaged = app.isPackaged;
            const tessdata = isPackaged
                ? path.join(process.resourcesPath, 'tessdata')
                : path.join(__dirname, 'tessdata');

            console.log(`Using tessdata path: ${tessdata}`);

            const result = await Tesseract.recognize(imagePath, 'chi_sim+eng', {
                langPath: tessdata,
                gzip: false,
                cache: false,
                logger: m => console.log(m)
            });
            return result.data.text;
        } catch (err) {
            console.error("OCR Failed:", err);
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
