/**
 * ExportManager - 冒险地图导出功能
 * 支持将当前冒险地图导出为 HTML 文件或 PNG 图片
 */
export class ExportManager {
    constructor() {
        this.mapContainer = null;
        this.waitPanel = null;
        this.storyBubble = null;
    }

    init() {
        this.mapContainer = document.getElementById('adventure-map-container');
        this.waitPanel = document.getElementById('wait-info-panel');
        this.storyBubble = document.getElementById('story-bubble');

        // 添加导出按钮到操作栏
        this.addExportButton();
    }

    addExportButton() {
        const actionBar = document.getElementById('action-bar');
        if (!actionBar) return;

        const exportBtn = document.createElement('button');
        exportBtn.id = 'export-btn';
        exportBtn.className = 'action-btn export';
        exportBtn.innerHTML = `
            <span class="btn-icon">📤</span>
            <span class="btn-text">分享地图</span>
        `;
        exportBtn.addEventListener('click', () => this.showExportMenu());

        // 插入到签到按钮之后
        const checkinBtn = document.getElementById('checkin-btn');
        if (checkinBtn && checkinBtn.parentNode) {
            checkinBtn.parentNode.insertBefore(exportBtn, checkinBtn.nextSibling);
        }

        // 创建导出菜单
        this.createExportMenu();
    }

    createExportMenu() {
        const menu = document.createElement('div');
        menu.id = 'export-menu';
        menu.className = 'export-menu hidden';
        menu.innerHTML = `
            <div class="menu-title">选择导出格式</div>
            <button class="menu-item" id="export-html">
                <span class="menu-icon">🌐</span>
                <span>导出 HTML</span>
            </button>
            <button class="menu-item" id="export-png">
                <span class="menu-icon">🖼️</span>
                <span>导出 PNG</span>
            </button>
            <button class="menu-cancel" id="export-cancel">取消</button>
        `;

        document.body.appendChild(menu);

        // 绑定事件
        document.getElementById('export-html').addEventListener('click', () => {
            this.hideExportMenu();
            this.exportAsHTML();
        });

        document.getElementById('export-png').addEventListener('click', () => {
            this.hideExportMenu();
            this.exportAsPNG();
        });

        document.getElementById('export-cancel').addEventListener('click', () => {
            this.hideExportMenu();
        });
    }

    showExportMenu() {
        const menu = document.getElementById('export-menu');
        if (menu) {
            menu.classList.remove('hidden');
        }
    }

    hideExportMenu() {
        const menu = document.getElementById('export-menu');
        if (menu) {
            menu.classList.add('hidden');
        }
    }

    /**
     * 导出为独立 HTML 文件
     */
    async exportAsHTML() {
        try {
            const mapContainer = document.getElementById('adventure-map-container');
            const waitPanel = document.getElementById('wait-info-panel');
            const storyBubble = document.getElementById('story-bubble');
            const statusBar = document.getElementById('status-bar');

            if (!mapContainer) {
                this.showToast('冒险地图加载中，请稍后再试');
                return;
            }

            // 获取当前页面状态
            const patientName = document.getElementById('patient-name')?.textContent || '患者';
            const deptInfo = document.getElementById('current-dept')?.textContent || '等待签到';
            const waitTime = document.getElementById('wait-time-value')?.textContent || '-- 分钟';
            const positionValue = document.getElementById('position-value')?.textContent || '--';
            const storyText = document.getElementById('story-text')?.textContent || '';

            // 获取 SVG 内容
            const svg = mapContainer.querySelector('svg');
            const svgContent = svg ? svg.outerHTML : '';

            // 获取 CSS 样式
            const styleCSS = await this.getStyleContent('css/style.css');
            const adventureCSS = await this.getStyleContent('css/adventure-map.css');

            // 生成独立 HTML
            const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>就医冒险地图 - ${patientName}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
            min-height: 100vh;
            color: #e8e8e8;
            padding: 20px;
        }
        .export-container {
            max-width: 480px;
            margin: 0 auto;
        }
        .export-header {
            text-align: center;
            padding: 20px;
            background: rgba(255,255,255,0.1);
            border-radius: 16px;
            margin-bottom: 20px;
        }
        .export-title {
            font-size: 24px;
            font-weight: bold;
            color: #ffd700;
            margin-bottom: 8px;
        }
        .export-patient {
            font-size: 16px;
            color: #b8b8b8;
        }
        .export-map {
            background: rgba(255,255,255,0.05);
            border-radius: 16px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .export-map svg {
            width: 100%;
            height: auto;
        }
        .export-wait {
            display: flex;
            justify-content: space-around;
            padding: 20px;
            background: rgba(255,255,255,0.1);
            border-radius: 12px;
            margin-bottom: 20px;
        }
        .wait-item {
            text-align: center;
        }
        .wait-label {
            font-size: 12px;
            color: #888;
            margin-bottom: 4px;
        }
        .wait-value {
            font-size: 24px;
            font-weight: bold;
            color: #00d4ff;
        }
        .export-story {
            padding: 16px;
            background: rgba(255,215,0,0.1);
            border-radius: 12px;
            border-left: 4px solid #ffd700;
            margin-bottom: 20px;
        }
        .export-story-text {
            font-size: 14px;
            line-height: 1.6;
            color: #e0e0e0;
        }
        .export-footer {
            text-align: center;
            padding: 16px;
            color: #666;
            font-size: 12px;
        }
        ${styleCSS}
        ${adventureCSS}
        .adventure-map-container { min-height: 400px; }
    </style>
</head>
<body>
    <div class="export-container">
        <div class="export-header">
            <div class="export-title">🏰 就医冒险地图</div>
            <div class="export-patient">${patientName} · ${deptInfo}</div>
        </div>

        <div class="export-map">
            ${svgContent}
        </div>

        <div class="export-wait">
            <div class="wait-item">
                <div class="wait-label">预计等待</div>
                <div class="wait-value">${waitTime}</div>
            </div>
            <div class="wait-item">
                <div class="wait-label">排队位置</div>
                <div class="wait-value">${positionValue}人</div>
            </div>
        </div>

        ${storyText ? `
        <div class="export-story">
            <div class="export-story-text">${storyText}</div>
        </div>
        ` : ''}

        <div class="export-footer">
            就医冒险地图 · 仅供知情展示，非诊疗建议<br>
            生成时间：${new Date().toLocaleString('zh-CN')}
        </div>
    </div>
</body>
</html>`;

            // 创建下载
            this.downloadFile(
                html,
                `就医冒险地图_${patientName}_${new Date().toISOString().slice(0,10)}.html`,
                'text/html'
            );

            this.showToast('HTML 导出成功');
        } catch (error) {
            console.error('Export HTML failed:', error);
            this.showToast('导出失败，请重试');
        }
    }

    /**
     * 导出为 PNG 图片
     */
    async exportAsPNG() {
        try {
            const mapContainer = document.getElementById('adventure-map-container');
            if (!mapContainer) {
                this.showToast('冒险地图加载中，请稍后再试');
                return;
            }

            // 检查 html2canvas 是否已加载
            if (!window.html2canvas) {
                // 动态加载 html2canvas
                await this.loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
            }

            const mapElement = document.getElementById('main-view') || mapContainer;

            // 使用 html2canvas 截图
            const canvas = await html2canvas(mapElement, {
                backgroundColor: '#1a1a2e',
                scale: 2,
                useCORS: true,
                logging: false,
                width: mapElement.offsetWidth,
                height: mapElement.offsetHeight
            });

            // 转换为 PNG 并下载
            canvas.toBlob((blob) => {
                if (blob) {
                    const patientName = document.getElementById('patient-name')?.textContent || '患者';
                    this.downloadFile(
                        blob,
                        `就医冒险地图_${patientName}_${new Date().toISOString().slice(0,10)}.png`,
                        'image/png'
                    );
                    this.showToast('PNG 导出成功');
                } else {
                    this.showToast('PNG 导出失败');
                }
            }, 'image/png');

        } catch (error) {
            console.error('Export PNG failed:', error);
            this.showToast('导出失败，请重试');
        }
    }

    /**
     * 加载外部脚本
     */
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    /**
     * 获取 CSS 文件内容
     */
    async getStyleContent(cssPath) {
        try {
            const response = await fetch(cssPath);
            if (response.ok) {
                return await response.text();
            }
        } catch (e) {
            console.warn('Could not fetch CSS:', cssPath);
        }
        return '';
    }

    /**
     * 下载文件
     */
    downloadFile(content, filename, mimeType) {
        let blob;
        if (content instanceof Blob) {
            blob = content;
        } else {
            blob = new Blob([content], { type: mimeType });
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // 清理 URL
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    /**
     * 显示提示
     */
    showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'export-toast';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 100px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.8);
            color: #fff;
            padding: 12px 24px;
            border-radius: 24px;
            font-size: 14px;
            z-index: 10000;
            animation: fadeIn 0.3s ease;
        `;

        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => document.body.removeChild(toast), 300);
        }, 2000);
    }
}

// Export singleton and class
export const exportManager = new ExportManager();
window.exportManager = exportManager;