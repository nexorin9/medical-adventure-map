// 就医冒险地图 - 通知订阅功能
// 患者可订阅排队进度通知，临近就医时推送提醒（轮询模式，非WebSocket）

export class NotificationManager {
    constructor(apiBaseUrl) {
        this.apiBaseUrl = apiBaseUrl;

        /** @type {string|null} */
        this.patientId = null;

        /** @type {string|null} */
        this.deptId = null;

        /** @type {boolean} */
        this.isSubscribed = false;

        /** @type {number|null} */
        this.pollInterval = null;

        /** @type {number} */
        this.pollIntervalMs = 60000; // 60秒轮询

        /** @type {number} */
        this.reminderThreshold = 3; // 前面还有3人就提醒

        /** @type {number|null} */
        this.lastPosition = null;

        /** @type {HTMLElement|null} */
        this.notificationBar = null;
    }

    /**
     * 初始化通知管理器
     * @param {HTMLElement} notificationBar - 通知提醒条 DOM 元素
     */
    init(notificationBar) {
        this.notificationBar = notificationBar || document.getElementById('notification-bar');

        // 从 localStorage 恢复订阅状态
        this.restoreSubscription();

        // 如果已订阅，自动开始轮询
        if (this.isSubscribed && this.patientId) {
            this.startPolling();
        }
    }

    /**
     * 检测浏览器是否支持通知
     * @returns {boolean}
     */
    isSupported() {
        return 'Notification' in window || 'localStorage' in window;
    }

    /**
     * 订阅排队进度通知
     * @param {string} patientId - 患者ID
     * @param {string} deptId - 科室ID
     * @returns {Promise<{success: boolean, message: string}>}
     */
    async subscribe(patientId, deptId) {
        try {
            this.patientId = patientId;
            this.deptId = deptId;
            this.isSubscribed = true;
            this.lastPosition = null;

            // 保存到 localStorage
            localStorage.setItem('notification_subscription', JSON.stringify({
                patientId: patientId,
                deptId: deptId,
                subscribedAt: Date.now()
            }));

            // 尝试请求通知权限（可选）
            if (this.isSupported() && 'Notification' in window) {
                if (Notification.permission === 'default') {
                    await Notification.requestPermission();
                }
            }

            // 开始轮询
            this.startPolling();

            return {
                success: true,
                message: '已开启排队进度通知'
            };

        } catch (error) {
            console.error('订阅通知失败:', error);
            return {
                success: false,
                message: '订阅通知失败，请重试'
            };
        }
    }

    /**
     * 取消订阅
     */
    unsubscribe() {
        this.stopPolling();
        this.isSubscribed = false;
        this.patientId = null;
        this.deptId = null;
        this.lastPosition = null;

        localStorage.removeItem('notification_subscription');
        this.hideReminder();
    }

    /**
     * 从 localStorage 恢复订阅状态
     */
    restoreSubscription() {
        try {
            const saved = localStorage.getItem('notification_subscription');
            if (saved) {
                const data = JSON.parse(saved);
                this.patientId = data.patientId;
                this.deptId = data.deptId;
                this.isSubscribed = true;
            }
        } catch (error) {
            console.warn('恢复订阅状态失败:', error);
        }
    }

    /**
     * 开始轮询排队状态
     */
    startPolling() {
        if (this.pollInterval) {
            return; // 已存在轮询
        }

        // 立即执行一次
        this.poll();

        // 设置定时轮询
        this.pollInterval = setInterval(() => {
            this.poll();
        }, this.pollIntervalMs);
    }

    /**
     * 停止轮询
     */
    stopPolling() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
    }

    /**
     * 轮询患者排队状态
     */
    async poll() {
        if (!this.patientId) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/patient/${this.patientId}`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();
            if (result.success && result.data) {
                const queueInfo = result.data.queue_info;
                if (queueInfo && queueInfo.position !== undefined) {
                    const currentPosition = queueInfo.position;

                    // 检测到排队位置变化
                    if (this.lastPosition !== null && currentPosition !== this.lastPosition) {
                        // 如果位置提前了，检查是否需要提醒
                        if (currentPosition <= this.reminderThreshold && this.lastPosition > this.reminderThreshold) {
                            this.showReminder('即将到达', `您前面还有 ${currentPosition} 位患者，即将被叫到，请准备好就医材料！`);
                        }
                    }

                    this.lastPosition = currentPosition;
                }
            }

        } catch (error) {
            console.error('轮询排队状态失败:', error);
        }
    }

    /**
     * 显示提醒
     * @param {string} title - 提醒标题
     * @param {string} message - 提醒消息
     */
    showReminder(title, message) {
        const notificationBar = this.notificationBar || document.getElementById('notification-bar');
        const notificationText = document.getElementById('notification-text');

        if (!notificationBar || !notificationText) {
            return;
        }

        notificationText.innerHTML = `
            <span class="notification-title">${title}</span>
            <span class="notification-message">${message}</span>
        `;

        notificationBar.classList.remove('hidden');
        notificationBar.classList.add('show');

        // 移除 show 类后自动隐藏（5秒后）
        setTimeout(() => {
            notificationBar.classList.remove('show');
            setTimeout(() => {
                if (!notificationBar.classList.contains('show')) {
                    notificationBar.classList.add('hidden');
                }
            }, 300);
        }, 5000);

        // 尝试浏览器通知
        if (this.isSupported() && 'Notification' in window && Notification.permission === 'granted') {
            new Notification(title, {
                body: message,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🏰</text></svg>',
                tag: 'queue-reminder',
                requireInteraction: false
            });
        }
    }

    /**
     * 隐藏提醒
     */
    hideReminder() {
        const notificationBar = this.notificationBar || document.getElementById('notification-bar');
        if (notificationBar) {
            notificationBar.classList.add('hidden');
            notificationBar.classList.remove('show');
        }
    }

    /**
     * 获取订阅状态
     * @returns {object}
     */
    getSubscriptionStatus() {
        return {
            isSubscribed: this.isSubscribed,
            patientId: this.patientId,
            deptId: this.deptId
        };
    }
}

// 通知栏样式（运行时注入）
function injectNotificationStyles() {
    if (document.getElementById('notification-styles')) return;

    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        .notification-bar {
            position: fixed;
            top: 70px;
            left: 16px;
            right: 16px;
            background: linear-gradient(135deg, rgba(99, 102, 241, 0.95), rgba(139, 92, 246, 0.95));
            backdrop-filter: blur(8px);
            border-radius: 12px;
            padding: 14px 18px;
            z-index: 2000;
            display: flex;
            flex-direction: column;
            gap: 4px;
            box-shadow: 0 4px 20px rgba(99, 102, 241, 0.4);
            border: 1px solid rgba(255, 255, 255, 0.2);
            transform: translateY(-100%);
            opacity: 0;
            transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
        }

        .notification-bar.show {
            transform: translateY(0);
            opacity: 1;
        }

        .notification-bar.hidden {
            display: flex;
        }

        .notification-title {
            font-size: 14px;
            font-weight: 700;
            color: #fff;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .notification-title::before {
            content: '🔔';
            font-size: 16px;
        }

        .notification-message {
            font-size: 13px;
            color: rgba(255, 255, 255, 0.9);
            line-height: 1.5;
        }
    `;
    document.head.appendChild(style);
}

// 页面加载时注入样式
injectNotificationStyles();

export default NotificationManager;