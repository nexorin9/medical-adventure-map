// 就医冒险地图 - 冒险故事叙事引擎
// 根据排队进度展示不同故事节点，提供沉浸式冒险体验
// 仅用于患者知情展示，非诊疗建议

/**
 * 故事节点状态
 * @typedef {'waiting' | 'arrived' | '即将到达' | 'completed'} StoryStatus
 */

/**
 * 故事节点
 * @typedef {Object} StoryNode
 * @property {string} title - 故事标题
 * @property {string} content - 故事内容
 * @property {string} icon - 故事图标
 * @property {'info' | 'warning' | 'success'} type - 故事类型
 */

export class StoryEngine {
    constructor() {
        /** @type {StoryNode|null} */
        this.currentNode = null;

        /** @type {string} */
        this.currentStatus = 'waiting';

        /** @type {number} */
        this.currentPosition = 0;

        /** @type {HTMLElement|null} */
        this.storyElement = null;
    }

    /**
     * 初始化故事引擎
     * @param {HTMLElement} storyElement - 故事气泡 DOM 元素
     */
    init(storyElement) {
        this.storyElement = storyElement || document.getElementById('story-bubble');
    }

    /**
     * 获取故事节点
     * @param {number} queuePosition - 当前排队位置（1 = 下一个就是你）
     * @param {StoryStatus} status - 当前状态
     * @returns {StoryNode} 故事节点
     */
    getStoryNode(queuePosition = 0, status = 'waiting') {
        this.currentPosition = queuePosition;
        this.currentStatus = status;

        // 冒险故事库 - 中式医院场景，符合语境要求
        const storyLibrary = {
            // 等待签到状态
            waiting: {
                title: '冒险即将开始',
                content: '欢迎来到就医冒险之旅！请先签到开启您的冒险地图，实时查看排队进度和预计等待时间。',
                icon: '🗺️',
                type: 'info'
            },

            // 已到达，刚签到
            arrived: {
                title: '冒险开始',
                content: '您已成功签到！冒险地图已为您展开，当前科室已标记为冒险目标。祝您就医顺利！',
                icon: '🎯',
                type: 'info'
            },

            // 排队中，等待人数较多
            waiting_long: {
                title: '冒险进行中',
                content: `当前您在队伍中稳步前进，前面还有 ${queuePosition} 位冒险者。请耐心等待，冒险地图会实时更新您的进度。`,
                icon: '⏳',
                type: 'info'
            },

            // 排队中，即将到达
            即将到达: {
                title: '即将到达目标',
                content: '终点就在眼前！前面还有少数几位冒险者，请准备好您的就医材料，即将被召唤入内。',
                icon: '🏰',
                type: 'warning'
            },

            // 下一个就是自己
            next: {
                title: '下一位就是你',
                content: '🎉 即将轮到你！请准备好病历和检查报告，留意叫号通知。祝你顺利完成冒险！',
                icon: '📢',
                type: 'warning'
            },

            // 冒险完成
            completed: {
                title: '冒险完成',
                content: '恭喜完成本次就医冒险！您的冒险地图已记录本次旅程。如有需要，可继续探索其他科室。',
                icon: '🏆',
                type: 'success'
            },

            // 已签到但无排队信息
            checkedin_noqueue: {
                title: '已到达目标',
                content: '您已签到，当前无需排队。请根据医生指引完成后续就医流程。',
                icon: '✅',
                type: 'info'
            }
        };

        // 根据状态和排队位置选择故事
        if (status === 'completed') {
            this.currentNode = storyLibrary.completed;
        } else if (status === 'arrived') {
            if (queuePosition > 3) {
                this.currentNode = storyLibrary.waiting_long;
            } else if (queuePosition > 0 && queuePosition <= 3) {
                this.currentNode = storyLibrary.即将到达;
            } else {
                this.currentNode = storyLibrary.checkedin_noqueue;
            }
        } else if (status === 'waiting') {
            this.currentNode = storyLibrary.waiting;
        } else {
            // 未知状态默认
            this.currentNode = storyLibrary.waiting;
        }

        // 特殊处理：下一个就是自己
        if (queuePosition === 1 && status !== 'completed') {
            this.currentNode = storyLibrary.next;
        }

        return this.currentNode;
    }

    /**
     * 渲染故事文本到故事气泡
     * @param {StoryNode} storyNode - 故事节点
     */
    renderStoryText(storyNode) {
        if (!storyNode) {
            console.warn('StoryEngine: 故事节点为空');
            return;
        }

        const storyBubble = this.storyElement || document.getElementById('story-bubble');
        const storyText = document.getElementById('story-text');

        if (!storyBubble || !storyText) {
            console.warn('StoryEngine: 故事气泡 DOM 元素未找到');
            return;
        }

        // 构建故事内容
        const storyContent = `
            <div class="story-header">
                <span class="story-icon">${storyNode.icon}</span>
                <span class="story-title">${storyNode.title}</span>
            </div>
            <p class="story-content">${storyNode.content}</p>
        `;

        storyText.innerHTML = storyContent;

        // 根据类型添加样式
        storyBubble.className = 'story-bubble';
        if (storyNode.type === 'warning') {
            storyBubble.classList.add('story-warning');
        } else if (storyNode.type === 'success') {
            storyBubble.classList.add('story-success');
        } else {
            storyBubble.classList.add('story-info');
        }

        // 显示气泡
        storyBubble.classList.remove('hidden');

        // 添加动画效果
        storyBubble.style.animation = 'fade-in-up 0.3s ease';
    }

    /**
     * 更新故事叙事
     * 根据排队进度实时更新故事内容
     * @param {number} queuePosition - 当前排队位置
     * @param {StoryStatus} status - 当前状态
     * @param {Object} options - 额外选项
     * @param {string} options.deptName - 科室名称
     * @param {number} options.estimatedWait - 预计等待时间（分钟）
     */
    updateStory(queuePosition, status, options = {}) {
        const { deptName = '', estimatedWait = 0 } = options;

        // 更新故事节点
        const storyNode = this.getStoryNode(queuePosition, status);

        // 如果有科室名称和等待时间，个性化内容
        if (deptName && storyNode && status === 'arrived') {
            storyNode.content = storyNode.content.replace('当前科室', `【${deptName}】`);
        }

        // 如果有预计等待时间
        if (estimatedWait > 0 && storyNode && status === 'arrived') {
            const waitText = `预计还需等待约 ${estimatedWait} 分钟`;
            if (!storyNode.content.includes(waitText)) {
                storyNode.content += `\n\n${waitText}`;
            }
        }

        // 渲染更新后的故事
        this.renderStoryText(storyNode);
    }

    /**
     * 获取冒险进度描述
     * @param {number} position - 排队位置
     * @param {number} total - 总排队人数
     * @returns {string} 进度描述
     */
    getProgressDescription(position, total) {
        if (position === 0) {
            return '尚未开始冒险';
        }

        if (position === 1) {
            return '下一位就是你！';
        }

        const percentage = Math.round(((total - position) / total) * 100);

        if (percentage >= 80) {
            return '即将到达终点';
        } else if (percentage >= 50) {
            return '冒险进行中';
        } else if (percentage >= 25) {
            return '稳步前进';
        } else {
            return '刚刚出发';
        }
    }

    /**
     * 隐藏故事气泡
     */
    hideStory() {
        const storyBubble = this.storyElement || document.getElementById('story-bubble');
        if (storyBubble) {
            storyBubble.classList.add('hidden');
        }
    }

    /**
     * 显示成就信息
     * @param {string} achievementText - 成就文本
     */
    showAchievement(achievementText) {
        const storyBubble = this.storyElement || document.getElementById('story-bubble');
        if (!storyBubble) return;

        const storyText = document.getElementById('story-text');
        if (!storyText) return;

        storyText.innerHTML = `
            <div class="story-header">
                <span class="story-icon">🏆</span>
                <span class="story-title">成就解锁</span>
            </div>
            <p class="story-content">${achievementText}</p>
        `;

        storyBubble.className = 'story-bubble story-success';
        storyBubble.classList.remove('hidden');
        storyBubble.style.animation = 'fade-in-up 0.3s ease';
    }
}

// 故事气泡专用样式（运行时注入）
const storyStyles = `
    .story-bubble {
        transition: all 0.3s ease;
    }

    .story-bubble.story-info {
        border-left-color: var(--color-primary);
    }

    .story-bubble.story-warning {
        border-left-color: var(--color-warning);
        background-color: rgba(245, 158, 11, 0.1);
    }

    .story-bubble.story-success {
        border-left-color: var(--color-success);
        background-color: rgba(34, 197, 94, 0.1);
    }

    .story-header {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin-bottom: var(--spacing-sm);
    }

    .story-icon {
        font-size: var(--font-size-xl);
    }

    .story-title {
        font-size: var(--font-size-md);
        font-weight: 600;
        color: var(--color-text-primary);
    }

    .story-content {
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: 1.6;
        white-space: pre-line;
    }
`;

// 注入样式
if (typeof document !== 'undefined') {
    const styleSheet = document.createElement('style');
    styleSheet.textContent = storyStyles;
    document.head.appendChild(styleSheet);
}
