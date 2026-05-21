// 就医冒险地图 - 主入口
// 负责初始化页面、加载数据、渲染冒险地图、绑定事件

import { AdventureMapRenderer } from './map_render.js';
import { WaitDisplay } from './wait_display.js';
import { CheckinManager } from './checkin.js';
import { StoryEngine } from './story.js';
import { NotificationManager } from './notification.js';
import { exportManager } from './export.js';

// I18nManager 和 ThemeManager 已在各自文件中通过 window 全局暴露
// i18n.js: window.i18n = new I18nManager()
// theme.js: window.themeManager = new ThemeManager()

class MedicalAdventureApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.currentPatientId = null;
        this.currentDeptId = null;
        this.isCheckedIn = false;

        // 初始化各模块
        this.mapRenderer = null;
        this.waitDisplay = null;
        this.checkinManager = null;
        this.storyEngine = null;
        this.notificationManager = null;
        this.i18n = null;
        this.themeManager = null;

        // DOM 元素
        this.elements = {};
    }

    async init() {
        this.cacheElements();
        this.initModules();
        this.bindEvents();
        this.parseUrlParams();
        this.showSkeleton();

        // 加载科室数据
        await this.loadDepartments();

        // 如果 URL 有 patientId 和 deptId，自动加载患者信息
        if (this.currentPatientId) {
            await this.loadPatientInfo();
        }

        this.hideSkeleton();
    }

    cacheElements() {
        this.elements = {
            skeleton: document.getElementById('skeleton'),
            mainView: document.getElementById('main-view'),
            patientName: document.getElementById('patient-name'),
            patientId: document.getElementById('patient-id'),
            currentDept: document.getElementById('current-dept'),
            adventureMap: document.getElementById('adventure-map'),
            waitInfoPanel: document.getElementById('wait-info-panel'),
            waitTimeValue: document.getElementById('wait-time-value'),
            positionValue: document.getElementById('position-value'),
            storyBubble: document.getElementById('story-bubble'),
            storyText: document.getElementById('story-text'),
            checkinBtn: document.getElementById('checkin-btn'),
            checkoutBtn: document.getElementById('checkout-btn'),
            notificationBar: document.getElementById('notification-bar'),
            notificationText: document.getElementById('notification-text'),
            loadingOverlay: document.getElementById('loading-overlay'),
            errorToast: document.getElementById('error-toast'),
            errorMessage: document.getElementById('error-message'),
        };
    }

    initModules() {
        // 使用全局暴露的 i18n 和 themeManager 实例（已在各模块中通过 window 全局暴露）
        this.i18n = window.i18n;
        this.themeManager = window.themeManager;

        this.storyEngine = new StoryEngine();
        this.storyEngine.init();

        this.mapRenderer = new AdventureMapRenderer('adventure-map');
        this.waitDisplay = new WaitDisplay(this.elements.waitInfoPanel);
        this.checkinManager = new CheckinManager(this.apiBaseUrl);
        this.notificationManager = new NotificationManager(this.apiBaseUrl);
        this.exportManager = exportManager;
        this.exportManager.init();
    }

    bindEvents() {
        // 签到按钮
        this.elements.checkinBtn.addEventListener('click', () => this.handleCheckin());

        // 签退按钮
        this.elements.checkoutBtn.addEventListener('click', () => this.handleCheckout());

        // 窗口调整
        window.addEventListener('resize', () => {
            if (this.mapRenderer) {
                this.mapRenderer.resize();
            }
        });
    }

    parseUrlParams() {
        const params = new URLSearchParams(window.location.search);
        this.currentPatientId = params.get('patientId');
        this.currentDeptId = params.get('deptId');

        if (this.currentPatientId) {
            this.elements.patientId.textContent = `#${this.currentPatientId}`;
        }
    }

    showSkeleton() {
        this.elements.skeleton.classList.remove('hidden');
        this.elements.mainView.classList.add('hidden');
    }

    hideSkeleton() {
        this.elements.skeleton.classList.add('hidden');
        this.elements.mainView.classList.remove('hidden');
    }

    showLoading(text = '加载中...') {
        const loadingText = document.querySelector('.loading-text');
        if (loadingText) loadingText.textContent = text;
        this.elements.loadingOverlay.classList.remove('hidden');
    }

    hideLoading() {
        this.elements.loadingOverlay.classList.add('hidden');
    }

    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorToast.classList.remove('hidden');
        setTimeout(() => {
            this.elements.errorToast.classList.add('hidden');
        }, 3000);
    }

    async loadDepartments() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/departments`);
            if (!response.ok) throw new Error('获取科室列表失败');

            const result = await response.json();
            const departments = Array.isArray(result.data) ? result.data : [];
            this.departments = departments;

            // 初始化冒险地图
            this.mapRenderer.init(departments);
            this.mapRenderer.renderMap();

        } catch (error) {
            console.error('加载科室失败:', error);
            this.showError('加载科室数据失败，请检查网络连接');
        }
    }

    async loadPatientInfo() {
        if (!this.currentPatientId) return;

        try {
            this.showLoading('加载患者信息...');

            const response = await fetch(`${this.apiBaseUrl}/patient/${this.currentPatientId}`);
            if (!response.ok) throw new Error('获取患者信息失败');

            const result = await response.json();
            const patientData = result.data || {};
            this.patientData = patientData;

            // 更新 UI
            this.elements.patientName.textContent = patientData.name || '患者';

            if (patientData.currentDept) {
                this.elements.currentDept.textContent = patientData.currentDept;
                this.currentDeptId = patientData.currentDeptId;
            }

            // 如果已签到，更新冒险地图
            if (patientData.checkedIn && patientData.currentDeptId) {
                this.isCheckedIn = true;
                this.updateUIForCheckedIn(patientData);
            }

            this.hideLoading();

        } catch (error) {
            console.error('加载患者信息失败:', error);
            this.hideLoading();
            this.showError('加载患者信息失败');
        }
    }

    updateUIForCheckedIn(patientData) {
        // 更新按钮状态
        this.elements.checkinBtn.classList.add('hidden');
        this.elements.checkoutBtn.classList.remove('hidden');

        // 更新冒险地图 - 高亮当前科室
        if (patientData.currentDeptId) {
            this.mapRenderer.highlightCurrentNode(patientData.currentDeptId);
            this.mapRenderer.updateProgress(patientData.queuePosition || 0, patientData.totalQueue || 1);
        }

        // 更新故事叙事
        const storyNode = this.storyEngine.getStoryNode(patientData.queuePosition, 'waiting');
        this.storyEngine.renderStoryText(storyNode);
        this.elements.storyBubble.classList.remove('hidden');
    }

    async handleCheckin() {
        if (!this.currentPatientId || !this.currentDeptId) {
            this.showError('请先选择患者和科室');
            return;
        }

        try {
            this.showLoading('签到中...');

            const result = await this.checkinManager.checkin(this.currentPatientId, this.currentDeptId);

            if (result.success) {
                this.isCheckedIn = true;
                this.elements.checkinBtn.classList.add('hidden');
                this.elements.checkoutBtn.classList.remove('hidden');
                this.elements.currentDept.textContent = result.deptName;

                // 更新冒险地图
                this.mapRenderer.highlightCurrentNode(this.currentDeptId);

                // 启动等待时间刷新
                this.waitDisplay.startAutoRefresh(this.currentDeptId);

                // 开始通知轮询
                this.notificationManager.subscribe(this.currentPatientId);
                this.notificationManager.startPolling();

                // 更新故事
                const storyNode = this.storyEngine.getStoryNode(1, 'arrived');
                this.storyEngine.renderStoryText(storyNode);
                this.elements.storyBubble.classList.remove('hidden');

            } else {
                this.showError(result.message || '签到失败');
            }

            this.hideLoading();

        } catch (error) {
            console.error('签到失败:', error);
            this.hideLoading();
            this.showError('签到失败，请重试');
        }
    }

    async handleCheckout() {
        if (!this.currentPatientId || !this.currentDeptId) {
            this.showError('请先签到');
            return;
        }

        try {
            this.showLoading('签退中...');

            const result = await this.checkinManager.checkout(this.currentPatientId, this.currentDeptId);

            if (result.success) {
                this.isCheckedIn = false;
                this.elements.checkoutBtn.classList.add('hidden');
                this.elements.checkinBtn.classList.remove('hidden');
                this.elements.currentDept.textContent = '等待签到';

                // 更新冒险地图 - 标记完成
                this.mapRenderer.markNodeVisited(this.currentDeptId);

                // 停止通知轮询
                this.notificationManager.stopPolling();

                // 更新故事
                const storyNode = this.storyEngine.getStoryNode(0, 'completed');
                this.storyEngine.renderStoryText(storyNode);

                // 显示成就
                this.showAchievement('冒险完成！');

            } else {
                this.showError(result.message || '签退失败');
            }

            this.hideLoading();

        } catch (error) {
            console.error('签退失败:', error);
            this.hideLoading();
            this.showError('签退失败，请重试');
        }
    }

    showAchievement(text) {
        // 简单的成就显示
        const badge = document.createElement('div');
        badge.className = 'achievement-badge earned';
        badge.innerHTML = `🏆 ${text}`;
        document.body.appendChild(badge);

        setTimeout(() => {
            badge.remove();
        }, 3000);
    }

    showNotification(text) {
        this.elements.notificationText.textContent = text;
        this.elements.notificationBar.classList.remove('hidden');

        setTimeout(() => {
            this.elements.notificationBar.classList.add('hidden');
        }, 5000);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    const app = new MedicalAdventureApp();
    app.init();

    // 暴露到全局便于调试
    window.medicalAdventureApp = app;
});

export default MedicalAdventureApp;