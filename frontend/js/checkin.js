// 就医冒险地图 - 患者签到与签退管理模块
// 负责处理患者签到、签退、URL参数解析

export class CheckinManager {
    constructor(apiBaseUrl) {
        this.apiBaseUrl = apiBaseUrl;
        this.checkinState = {
            isCheckedIn: false,
            currentPatientId: null,
            currentDeptId: null,
            queueId: null
        };
    }

    /**
     * 患者签到
     * @param {string} patientId - 患者ID
     * @param {string|number} deptId - 科室ID
     * @returns {Promise<{success: boolean, message: string, data?: object}>}
     */
    async checkin(patientId, deptId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/checkin`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    patientId: patientId,
                    deptId: deptId
                })
            });

            const result = await response.json();

            if (result.success) {
                this.checkinState = {
                    isCheckedIn: true,
                    currentPatientId: patientId,
                    currentDeptId: deptId,
                    queueId: result.data?.queue_id || null
                };
                this.showResult({
                    success: true,
                    title: '🎉 签到成功！',
                    message: `已加入冒险队列，您的探险即将开始！\n当前排在第 ${result.data?.position || '?'} 位`,
                    position: result.data?.position
                });
            } else {
                this.showResult({
                    success: false,
                    title: '❌ 签到失败',
                    message: result.message || '签到遇到了一些问题，请重试'
                });
            }

            return result;

        } catch (error) {
            console.error('签到请求失败:', error);
            this.showResult({
                success: false,
                title: '❌ 网络错误',
                message: '签到请求失败，请检查网络连接后重试'
            });
            return {
                success: false,
                message: '网络错误'
            };
        }
    }

    /**
     * 患者签退
     * @param {string} patientId - 患者ID
     * @param {string|number} deptId - 科室ID
     * @returns {Promise<{success: boolean, message: string, data?: object}>}
     */
    async checkout(patientId, deptId) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/checkout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    patientId: patientId,
                    deptId: deptId
                })
            });

            const result = await response.json();

            if (result.success) {
                this.checkinState = {
                    isCheckedIn: false,
                    currentPatientId: null,
                    currentDeptId: null,
                    queueId: null
                };
                this.showResult({
                    success: true,
                    title: '🏆 冒险完成！',
                    message: '恭喜完成就医冒险！您已成功离开排队队列'
                });
            } else {
                this.showResult({
                    success: false,
                    title: '❌ 签退失败',
                    message: result.message || '签退遇到了一些问题，请重试'
                });
            }

            return result;

        } catch (error) {
            console.error('签退请求失败:', error);
            this.showResult({
                success: false,
                title: '❌ 网络错误',
                message: '签退请求失败，请检查网络连接后重试'
            });
            return {
                success: false,
                message: '网络错误'
            };
        }
    }

    /**
     * 显示签到/签退结果（冒险主题弹窗）
     * @param {object} result - 结果对象
     * @param {boolean} result.success - 是否成功
     * @param {string} result.title - 弹窗标题
     * @param {string} result.message - 弹窗消息
     * @param {number} [result.position] - 排队位置（可选）
     */
    showResult(result) {
        // 移除已存在的弹窗
        const existingModal = document.getElementById('checkin-result-modal');
        if (existingModal) {
            existingModal.remove();
        }

        // 创建弹窗容器
        const modal = document.createElement('div');
        modal.id = 'checkin-result-modal';
        modal.className = 'result-modal';

        // 创建弹窗内容
        const modalContent = document.createElement('div');
        modalContent.className = `result-modal-content ${result.success ? 'success' : 'error'}`;

        // 标题
        const title = document.createElement('h3');
        title.className = 'result-modal-title';
        title.textContent = result.title;
        modalContent.appendChild(title);

        // 消息
        const message = document.createElement('p');
        message.className = 'result-modal-message';
        message.textContent = result.message;
        modalContent.appendChild(message);

        // 排队位置（如果有）
        if (result.position) {
            const positionDiv = document.createElement('div');
            positionDiv.className = 'result-modal-position';
            positionDiv.innerHTML = `
                <span class="position-number">${result.position}</span>
                <span class="position-label">当前排队位置</span>
            `;
            modalContent.appendChild(positionDiv);
        }

        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'result-modal-close';
        closeBtn.textContent = '知道了';
        closeBtn.addEventListener('click', () => modal.remove());
        modalContent.appendChild(closeBtn);

        modal.appendChild(modalContent);
        document.body.appendChild(modal);

        // 添加动画类
        requestAnimationFrame(() => {
            modal.classList.add('show');
            modalContent.classList.add('show');
        });

        // 3秒后自动关闭（成功情况）
        if (result.success) {
            setTimeout(() => {
                if (document.getElementById('checkin-result-modal')) {
                    modal.remove();
                }
            }, 3000);
        }

        // 点击背景关闭
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    /**
     * 从URL参数解析patientId和deptId
     * @returns {{patientId: string|null, deptId: string|null}}
     */
    getUrlParams() {
        const params = new URLSearchParams(window.location.search);
        return {
            patientId: params.get('patientId'),
            deptId: params.get('deptId')
        };
    }

    /**
     * 获取当前签到状态
     * @returns {object} 签到状态
     */
    getCheckinState() {
        return { ...this.checkinState };
    }

    /**
     * 检查是否已签到
     * @returns {boolean}
     */
    isCheckedIn() {
        return this.checkinState.isCheckedIn;
    }

    /**
     * 生成签到URL（用于扫码直接签到）
     * @param {string} patientId - 患者ID
     * @param {string|number} deptId - 科室ID
     * @returns {string} 完整的签到URL
     */
    generateCheckinUrl(patientId, deptId) {
        const baseUrl = window.location.origin + window.location.pathname;
        return `${baseUrl}?patientId=${patientId}&deptId=${deptId}`;
    }
}

// 添加弹窗样式到页面的函数
function injectCheckinStyles() {
    if (document.getElementById('checkin-styles')) return;

    const style = document.createElement('style');
    style.id = 'checkin-styles';
    style.textContent = `
        .result-modal {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: rgba(15, 23, 42, 0.85);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 3000;
            opacity: 0;
            transition: opacity 0.3s ease;
        }

        .result-modal.show {
            opacity: 1;
        }

        .result-modal-content {
            background-color: var(--color-bg-card, #1e293b);
            border-radius: 16px;
            padding: 24px;
            max-width: 320px;
            width: 90%;
            text-align: center;
            transform: scale(0.9) translateY(20px);
            transition: transform 0.3s ease;
            border: 2px solid var(--color-bg-elevated, #334155);
        }

        .result-modal-content.show {
            transform: scale(1) translateY(0);
        }

        .result-modal-content.success {
            border-color: var(--color-success, #22c55e);
            box-shadow: 0 0 30px rgba(34, 197, 94, 0.3);
        }

        .result-modal-content.error {
            border-color: var(--color-error, #ef4444);
            box-shadow: 0 0 30px rgba(239, 68, 68, 0.3);
        }

        .result-modal-title {
            font-size: 20px;
            font-weight: 700;
            margin-bottom: 12px;
            color: var(--color-text-primary, #f1f5f9);
        }

        .result-modal-message {
            font-size: 14px;
            color: var(--color-text-secondary, #94a3b8);
            line-height: 1.6;
            margin-bottom: 16px;
            white-space: pre-line;
        }

        .result-modal-position {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 16px;
            background-color: var(--color-bg-elevated, #334155);
            border-radius: 12px;
            margin-bottom: 16px;
        }

        .result-modal-position .position-number {
            font-size: 36px;
            font-weight: 700;
            color: var(--color-warning, #f59e0b);
        }

        .result-modal-position .position-label {
            font-size: 12px;
            color: var(--color-text-muted, #64748b);
            margin-top: 4px;
        }

        .result-modal-close {
            background-color: var(--color-primary, #6366f1);
            color: white;
            border: none;
            border-radius: 8px;
            padding: 12px 24px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.2s ease;
            width: 100%;
        }

        .result-modal-close:hover {
            background-color: var(--color-primary-dark, #4f46e5);
        }

        .result-modal-close:active {
            transform: scale(0.98);
        }
    `;
    document.head.appendChild(style);
}

// 页面加载时注入样式
injectCheckinStyles();

export default CheckinManager;