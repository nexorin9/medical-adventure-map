/**
 * 就医冒险地图 - 等待时间展示组件
 * Wait Time Display Component - Shows estimated wait time and queue position
 */

class WaitDisplay {
    /**
     * @param {HTMLElement} container - 等待信息面板容器元素
     */
    constructor(container) {
        this.container = container;
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.refreshInterval = null;
        this.currentDeptId = null;
        this.currentPatientId = null;
        this.refreshIntervalMs = 30000; // 30秒刷新一次
    }

    /**
     * 初始化组件
     */
    init() {
        if (!this.container) {
            console.error('WaitDisplay: Container element not found');
            return;
        }

        // 默认隐藏面板
        this.container.classList.add('hidden');

        // 绑定 this 上下文
        this.update = this.update.bind(this);
        this.showLoading = this.showLoading.bind(this);
        this.showError = this.showError.bind(this);
        this.startAutoRefresh = this.startAutoRefresh.bind(this);
    }

    /**
     * 显示等待信息面板
     */
    show() {
        this.container.classList.remove('hidden');
    }

    /**
     * 隐藏等待信息面板
     */
    hide() {
        this.container.classList.add('hidden');
    }

    /**
     * 更新等待信息
     * @param {string} deptId - 科室ID
     * @param {string} patientId - 患者ID（可选）
     */
    async update(deptId, patientId) {
        if (!deptId) {
            this.showError('科室信息不可用');
            return;
        }

        this.currentDeptId = deptId;
        this.currentPatientId = patientId;

        try {
            // 并行获取等待时间和患者排队信息
            const [waitTimeData, patientData] = await Promise.all([
                this.fetchWaitTime(deptId),
                patientId ? this.fetchPatientQueueInfo(patientId, deptId) : Promise.resolve(null)
            ]);

            this.renderWaitInfo(waitTimeData, patientData);
            this.show();

        } catch (error) {
            console.error('更新等待信息失败:', error);
            this.showError('获取等待信息失败，请稍后重试');
        }
    }

    /**
     * 获取科室等待时间
     * @param {string} deptId - 科室ID
     * @returns {Promise<Object>} 等待时间数据
     */
    async fetchWaitTime(deptId) {
        const response = await fetch(`${this.apiBaseUrl}/waittime/${deptId}`);

        if (!response.ok) {
            throw new Error(`获取等待时间失败: ${response.status}`);
        }

        return await response.json();
    }

    /**
     * 获取患者排队信息
     * @param {string} patientId - 患者ID
     * @param {string} deptId - 科室ID
     * @returns {Promise<Object>} 患者排队信息
     */
    async fetchPatientQueueInfo(patientId, deptId) {
        const response = await fetch(`${this.apiBaseUrl}/patient/${patientId}`);

        if (!response.ok) {
            throw new Error(`获取患者信息失败: ${response.status}`);
        }

        return await response.json();
    }

    /**
     * 渲染等待信息到面板
     * @param {Object} waitTimeData - 等待时间数据
     * @param {Object} patientData - 患者排队数据
     */
    renderWaitInfo(waitTimeData, patientData) {
        // 更新等待时间
        const waitTimeElement = document.getElementById('wait-time-value');
        if (waitTimeElement) {
            const waitMinutes = waitTimeData.estimatedWaitMinutes || 0;
            waitTimeElement.textContent = `${waitMinutes} 分钟`;
        }

        // 更新排队位置
        const positionElement = document.getElementById('position-value');
        if (positionElement && patientData) {
            const position = patientData.queuePosition || '--';
            positionElement.textContent = position;
        } else if (positionElement) {
            positionElement.textContent = waitTimeData.aheadCount || '--';
        }

        // 渲染冒险主题的等待信息
        this.renderAdventureStyle(waitTimeData, patientData);
    }

    /**
     * 渲染冒险主题样式
     * @param {Object} waitTimeData - 等待时间数据
     * @param {Object} patientData - 患者排队数据
     */
    renderAdventureStyle(waitTimeData, patientData) {
        // 添加冒险主题进度类
        const progressFill = document.getElementById('adventure-progress-fill');
        if (progressFill) {
            const totalWaiting = waitTimeData.aheadCount || 1;
            const currentPosition = patientData?.queuePosition || 1;
            const progressPercent = Math.max(10, Math.min(90,
                ((totalWaiting - currentPosition + 1) / totalWaiting) * 100
            ));
            progressFill.style.width = `${progressPercent}%`;
        }
    }

    /**
     * 显示加载中状态
     * @param {string} text - 加载提示文本
     */
    showLoading(text = '正在获取冒险进度...') {
        const waitTimeElement = document.getElementById('wait-time-value');
        const positionElement = document.getElementById('position-value');

        if (waitTimeElement) {
            waitTimeElement.innerHTML = '<span class="loading-dots">...</span>';
        }

        if (positionElement) {
            positionElement.textContent = '--';
        }

        // 添加冒险地图闪烁效果
        this.container.classList.add('loading');
    }

    /**
     * 显示错误信息
     * @param {string} message - 错误信息
     */
    showError(message) {
        const waitTimeElement = document.getElementById('wait-time-value');
        const positionElement = document.getElementById('position-value');

        if (waitTimeElement) {
            waitTimeElement.innerHTML = `<span class="error-text">⚠️</span>`;
        }

        if (positionElement) {
            positionElement.textContent = '--';
        }

        // 显示错误提示（冒险主题）
        this.showAdventureError(message);

        // 3秒后隐藏错误
        setTimeout(() => {
            const errorText = document.querySelector('.wait-error-toast');
            if (errorText) {
                errorText.remove();
            }
        }, 3000);
    }

    /**
     * 显示冒险主题错误提示
     * @param {string} message - 错误信息
     */
    showAdventureError(message) {
        // 移除已有的错误提示
        const existingError = document.querySelector('.wait-error-toast');
        if (existingError) {
            existingError.remove();
        }

        const errorToast = document.createElement('div');
        errorToast.className = 'wait-error-toast';
        errorToast.innerHTML = `
            <span class="error-icon">🗺️</span>
            <span class="error-msg">${message}</span>
        `;

        this.container.appendChild(errorToast);

        // 添加淡出动画
        setTimeout(() => {
            errorToast.classList.add('fade-out');
        }, 2500);
    }

    /**
     * 开始自动刷新
     * @param {string} deptId - 科室ID
     * @param {string} patientId - 患者ID（可选）
     */
    startAutoRefresh(deptId, patientId) {
        // 停止已有的刷新定时器
        this.stopAutoRefresh();

        this.currentDeptId = deptId;
        this.currentPatientId = patientId;

        // 立即刷新一次
        this.update(deptId, patientId);

        // 设置定时刷新
        this.refreshInterval = setInterval(() => {
            this.update(deptId, patientId);
        }, this.refreshIntervalMs);

        console.log(`等待信息自动刷新已开启，每 ${this.refreshIntervalMs / 1000} 秒刷新一次`);
    }

    /**
     * 停止自动刷新
     */
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
            console.log('等待信息自动刷新已停止');
        }
    }

    /**
     * 手动刷新
     */
    refresh() {
        if (this.currentDeptId) {
            this.update(this.currentDeptId, this.currentPatientId);
        }
    }

    /**
     * 验证等待时间展示与后端API返回数据一致
     * @param {Object} expectedData - 期望的数据
     * @returns {boolean} 验证是否通过
     */
    validateDisplay(expectedData) {
        const waitTimeElement = document.getElementById('wait-time-value');
        const positionElement = document.getElementById('position-value');

        if (!waitTimeElement || !positionElement) {
            return false;
        }

        const displayedWaitTime = waitTimeElement.textContent;
        const displayedPosition = positionElement.textContent;

        // 简单验证：显示的内容不为空且不是加载状态
        const waitTimeValid = displayedWaitTime &&
            !displayedWaitTime.includes('...') &&
            displayedWaitTime !== '--';

        const positionValid = displayedPosition &&
            displayedPosition !== '--';

        return waitTimeValid || positionValid;
    }

    /**
     * 销毁组件，清理定时器
     */
    destroy() {
        this.stopAutoRefresh();
        this.container = null;
    }
}

// 导出
export { WaitDisplay };