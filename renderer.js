const selectBtn = document.getElementById('selectBtn');
const selectFileBtn = document.getElementById('selectFileBtn');
const grid = document.getElementById('grid');
const log = document.getElementById('log');
const newKeywordInput = document.getElementById('newKeyword');
const addKeywordBtn = document.getElementById('addKeywordBtn');
const blacklistTags = document.getElementById('blacklistTags');

console.log('Renderer loaded');
if (!window.api) {
    console.error('window.api is missing! Preload script might have failed.');
    alert('错误：无法加载系统接口 (window.api missing)。请检查控制台日志。');
} else {
    console.log('window.api is available');
}

// Dynamic Blacklist State
let blacklist = ['违规', '机密', '禁止', '赌博', '采购单位', '访客'];

// Render Blacklist Tags
function renderBlacklist() {
    blacklistTags.innerHTML = '';
    blacklist.forEach((word, index) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.innerHTML = `
            ${word}
            <span class="remove-tag" data-index="${index}">×</span>
        `;
        blacklistTags.appendChild(tag);
    });

    // Bind remove events
    document.querySelectorAll('.remove-tag').forEach(btn => {
        btn.onclick = (e) => {
            const idx = e.target.getAttribute('data-index');
            blacklist.splice(idx, 1);
            renderBlacklist();
        };
    });
}

// Initial Render
renderBlacklist();

// Add Keyword Event
addKeywordBtn.onclick = () => {
    const word = newKeywordInput.value.trim();
    if (word && !blacklist.includes(word)) {
        blacklist.push(word);
        renderBlacklist();
        newKeywordInput.value = '';
    }
};

// Core Image Processing Function
async function processImages(images) {
    grid.innerHTML = ''; // Clear interface

    if (images.length === 0) {
        log.innerText = "没有找到图片。";
        return;
    }

    log.innerText = `发现 ${images.length} 张图片，开始扫描内容...`;

    // Process each image
    for (const imgPath of images) {
        // 1. Create UI card
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <img src="${imgPath}">
            <div class="status">正在分析...</div>
            <div class="card-actions">
                <button class="open-btn">打开位置</button>
                <button class="del-btn">移入回收站</button>
            </div>
        `;
        grid.appendChild(card);

        const statusText = card.querySelector('.status');
        const delBtn = card.querySelector('.del-btn');
        const openBtn = card.querySelector('.open-btn');

        // Bind Open Location
        openBtn.onclick = () => {
            window.api.showItemInFolder(imgPath);
        };

        // 2. Call OCR (Time consuming)
        try {
            const rawText = await window.api.recognizeText(imgPath);
            console.log(`[OCR Result for ${imgPath}]:`, rawText); // Debug log

            // Normalize text: remove all whitespace (spaces, newlines)
            const normalizedText = rawText.replace(/\s+/g, '');

            // 3. Check for bad words (Use current blacklist state)
            const foundBadWord = blacklist.find(word => normalizedText.includes(word));

            if (foundBadWord) {
                // Found bad word!
                card.classList.add('danger');
                statusText.innerText = `⚠️ 发现违规词: "${foundBadWord}"`;
                card.title = rawText.substring(0, 100) + "...";

                // Show delete button
                delBtn.style.display = 'block';

                // 4. Bind delete function
                delBtn.onclick = async () => {
                    if (confirm(`确定要将 ${imgPath} 移入回收站吗？`)) {
                        const success = await window.api.trashFile(imgPath);
                        if (success) {
                            card.remove();
                            log.innerText = "文件已移入回收站";
                        } else {
                            alert("移入回收站失败");
                        }
                    }
                };
            } else {
                statusText.innerText = "✅ 正常";
                statusText.style.color = "green";
            }
        } catch (e) {
            console.error(e);
            statusText.innerText = "❌ 识别失败";
        }
    }

    log.innerText = "扫描完成！";
}

// Folder Selection Event
selectBtn.addEventListener('click', async () => {
    console.log('Folder Button clicked');
    if (!window.api) return;

    const folderPath = await window.api.selectFolder();
    if (!folderPath) return;

    log.innerText = `正在读取目录: ${folderPath}`;
    const images = window.api.readImages(folderPath);

    await processImages(images);
});

// Single File Selection Event
selectFileBtn.addEventListener('click', async () => {
    console.log('File Button clicked');
    if (!window.api) return;

    const filePath = await window.api.selectFile();
    if (!filePath) return;

    log.innerText = `已选择文件: ${filePath}`;
    // Reuse the same processing logic, passing it as an array
    await processImages([filePath]);
});

// Filter Logic
const showAllBtn = document.getElementById('showAllBtn');
const showDangerBtn = document.getElementById('showDangerBtn');

function setActiveFilter(btn) {
    // Reset styles
    showAllBtn.style.background = 'rgba(255,255,255,0.3)';
    showDangerBtn.style.background = 'rgba(255,255,255,0.3)';

    // Set active style
    btn.style.background = 'var(--primary-gradient)';
}

showAllBtn.addEventListener('click', () => {
    setActiveFilter(showAllBtn);
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => card.style.display = 'flex');
});

showDangerBtn.addEventListener('click', () => {
    setActiveFilter(showDangerBtn);
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        if (card.classList.contains('danger')) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
});

// Set default active
setActiveFilter(showAllBtn);
