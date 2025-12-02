const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

contextBridge.exposeInMainWorld('api', {
    // Select folder (request main process)
    selectFolder: () => ipcRenderer.invoke('dialog:openDirectory'),

    // Select single file
    selectFile: () => ipcRenderer.invoke('dialog:openFile'),

    // Read all images in the folder recursively
    readImages: (dirPath) => {
        const results = [];

        function traverse(currentPath) {
            try {
                const files = fs.readdirSync(currentPath);
                for (const file of files) {
                    const fullPath = path.join(currentPath, file);
                    try {
                        const stat = fs.statSync(fullPath);
                        if (stat.isDirectory()) {
                            traverse(fullPath);
                        } else if (stat.isFile()) {
                            const ext = path.extname(file).toLowerCase();
                            if (['.jpg', '.jpeg', '.png', '.bmp'].includes(ext)) {
                                results.push(fullPath);
                            }
                        }
                    } catch (e) {
                        // Ignore files/dirs we can't access
                        console.warn(`Skipping ${fullPath}: ${e.message}`);
                    }
                }
            } catch (err) {
                console.error(`Error reading directory ${currentPath}:`, err);
            }
        }

        traverse(dirPath);
        return results;
    },

    // Core: Recognize text in image (via Main Process)
    recognizeText: async (imagePath) => {
        return await ipcRenderer.invoke('ocr-image', imagePath);
    },

    // Move file to trash
    trashFile: async (filePath) => {
        return await ipcRenderer.invoke('recycle-file', filePath);
    },

    // Open file location
    showItemInFolder: (filePath) => {
        ipcRenderer.invoke('open-file-location', filePath);
    }
});
