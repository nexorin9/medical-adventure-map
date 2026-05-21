/**
 * 就医冒险地图 - 冒险地图渲染引擎
 * Adventure Map Renderer - Renders SVG-based medical adventure map
 */

class AdventureMapRenderer {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.svg = null;
        this.departments = [];
        this.nodePositions = [];
        this.currentPatientPosition = null;
        this.currentDepartmentId = null;
        this.paths = [];
        this.nodes = [];
        this.animationFrameId = null;
    }

    /**
     * 初始化渲染器
     * @param {Array} departments - 科室列表数据
     */
    init(departments) {
        if (!this.container) {
            console.error('Container element not found:', this.containerId);
            return;
        }
        this.departments = departments || [];
        this.calculateNodePositions();
        this.renderMap();
        this.setupResizeObserver();
    }

    /**
     * 计算节点位置 - 在SVG视口内均匀分布
     * 布局策略：从上到下，Z字形路径，模拟冒险地图风格
     */
    calculateNodePositions() {
        const viewBoxWidth = 400;
        const viewBoxHeight = 600;
        const topMargin = 60;
        const bottomMargin = 80;
        const leftMargin = 60;
        const rightMargin = 60;

        const availableHeight = viewBoxHeight - topMargin - bottomMargin;
        const availableWidth = viewBoxWidth - leftMargin - rightMargin;

        this.nodePositions = [];
        const nodeCount = this.departments.length;

        if (nodeCount === 0) return;

        // Z字形布局：交替左右两侧
        const verticalSpacing = availableHeight / (Math.min(nodeCount, 5) + 1);

        this.departments.forEach((dept, index) => {
            // 计算在哪一行（每行最多5个节点）
            const row = Math.floor(index / 5);
            const colInRow = index % 5;
            const totalRows = Math.ceil(nodeCount / 5);

            // 计算基础Y
            const baseY = topMargin + (row + 1) * (availableHeight / (totalRows + 1));

            // 计算X：Z字形交替左右
            let baseX;
            if (colInRow === 0) {
                baseX = leftMargin + 50; // 左侧起点
            } else if (colInRow === 4) {
                baseX = viewBoxWidth - rightMargin - 50; // 右侧终点
            } else {
                // 中间节点，交替上下位置
                const isLeftSide = row % 2 === 0;
                baseX = isLeftSide ? leftMargin + 80 + (colInRow - 1) * 60 : viewBoxWidth - rightMargin - 80 - (4 - colInRow) * 60;
            }

            this.nodePositions.push({
                id: dept.id,
                name: dept.name,
                x: baseX,
                y: baseY,
                icon: this.getDepartmentIcon(dept.name)
            });
        });

        // 计算路径连接 - 连接相邻节点
        this.calculatePaths();
    }

    /**
     * 根据科室名称获取图标
     */
    getDepartmentIcon(deptName) {
        const iconMap = {
            '内科': '🩺',
            '外科': '🔪',
            '儿科': '👶',
            '妇产科': '🤱',
            '骨科': '🦴',
            '眼科': '👁️',
            '耳鼻喉科': '👂',
            '皮肤科': '🧴',
            '口腔科': '🦷',
            '神经科': '🧠',
            '心内科': '❤️',
            '呼吸科': '🫁',
            '消化科': '🫃',
            '肿瘤科': '🎗️',
            '中医科': '🪷'
        };

        for (const [key, icon] of Object.entries(iconMap)) {
            if (deptName.includes(key)) return icon;
        }
        return '🏥'; // 默认医院图标
    }

    /**
     * 计算路径连接 - 相邻科室之间连接
     */
    calculatePaths() {
        this.paths = [];
        for (let i = 0; i < this.nodePositions.length - 1; i++) {
            const current = this.nodePositions[i];
            const next = this.nodePositions[i + 1];

            // 计算中点，用于绘制平滑路径
            const midY = (current.y + next.y) / 2;

            this.paths.push({
                from: current.id,
                to: next.id,
                d: `M ${current.x} ${current.y} Q ${current.x} ${midY} ${(current.x + next.x) / 2} ${midY} T ${next.x} ${next.y}`,
                visited: false,
                active: false
            });
        }
    }

    /**
     * 渲染冒险地图
     */
    renderMap() {
        if (!this.svg) {
            this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            this.svg.setAttribute('viewBox', '0 0 400 600');
            this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
            this.svg.id = 'adventure-map';
            this.container.innerHTML = '';
            this.container.appendChild(this.svg);
        }

        // 清空现有内容
        this.svg.innerHTML = '';

        // 添加定义（渐变、滤镜等）
        this.addDefs();

        // 绘制路径
        this.renderPaths();

        // 绘制节点
        this.renderNodes();

        // 添加起点和终点标记
        this.addStartEndMarkers();
    }

    /**
     * 添加SVG定义
     */
    addDefs() {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

        // 发光滤镜
        const glowFilter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
        glowFilter.setAttribute('id', 'glow');
        glowFilter.innerHTML = `
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
        `;
        defs.appendChild(glowFilter);

        // 脉冲动画滤镜
        const pulseFilter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
        pulseFilter.setAttribute('id', 'pulse-glow');
        pulseFilter.innerHTML = `
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
        `;
        defs.appendChild(pulseFilter);

        this.svg.appendChild(defs);
    }

    /**
     * 绘制路径
     */
    renderPaths() {
        this.paths.forEach((path, index) => {
            const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            pathElement.setAttribute('d', path.d);
            pathElement.setAttribute('class', 'map-path');
            pathElement.setAttribute('id', `path-${path.from}-${path.to}`);
            this.svg.appendChild(pathElement);
        });
    }

    /**
     * 绘制节点
     */
    renderNodes() {
        this.nodePositions.forEach((node) => {
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            group.setAttribute('class', 'dept-node');
            group.setAttribute('id', `node-${node.id}`);
            group.setAttribute('transform', `translate(${node.x}, ${node.y})`);

            // 节点圆形背景
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('r', '28');
            circle.setAttribute('class', 'node-circle');
            group.appendChild(circle);

            // 节点图标（文本）
            const iconText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            iconText.setAttribute('class', 'node-icon');
            iconText.textContent = node.icon;
            group.appendChild(iconText);

            // 节点标签
            const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            label.setAttribute('class', 'node-label');
            label.setAttribute('y', '45');
            label.textContent = node.name.length > 4 ? node.name.substring(0, 4) : node.name;
            group.appendChild(label);

            // 点击事件
            group.addEventListener('click', () => this.onNodeClick(node));

            this.svg.appendChild(group);
        });
    }

    /**
     * 添加起点和终点标记
     */
    addStartEndMarkers() {
        if (this.nodePositions.length === 0) return;

        // 起点标记
        const startMarker = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        startMarker.setAttribute('class', 'adventure-start');
        startMarker.setAttribute('x', this.nodePositions[0].x);
        startMarker.setAttribute('y', this.nodePositions[0].y - 45);
        startMarker.textContent = '🚩 起点';
        this.svg.appendChild(startMarker);

        // 终点标记
        const endMarker = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        const lastNode = this.nodePositions[this.nodePositions.length - 1];
        endMarker.setAttribute('class', 'adventure-end');
        endMarker.setAttribute('x', lastNode.x);
        endMarker.setAttribute('y', lastNode.y + 60);
        endMarker.textContent = '🏁 终点';
        this.svg.appendChild(endMarker);
    }

    /**
     * 更新冒险进度
     * @param {Object} positionInfo - 包含 departmentId, queuePosition, totalWaiting 等信息
     */
    updateProgress(positionInfo) {
        if (!positionInfo) return;

        const { departmentId, queuePosition, totalWaiting } = positionInfo;
        this.currentDepartmentId = departmentId;

        // 更新节点状态
        this.updateNodeStates(departmentId, queuePosition, totalWaiting);

        // 更新路径状态
        this.updatePathStates(departmentId);

        // 显示冒险进度条
        this.showProgressBar(queuePosition, totalWaiting);

        // 启动脉冲动画
        this.animatePulse(departmentId);
    }

    /**
     * 更新节点状态
     */
    updateNodeStates(currentDeptId, queuePosition, totalWaiting) {
        this.nodePositions.forEach(node => {
            const nodeElement = document.getElementById(`node-${node.id}`);
            if (!nodeElement) return;

            // 移除所有状态类
            nodeElement.classList.remove('active', 'visited', 'current');

            if (node.id === currentDeptId) {
                nodeElement.classList.add('current');
                // 添加患者信息标签
                this.addPatientBadge(nodeElement, queuePosition);
            } else {
                // 标记已访问的节点
                const currentIndex = this.nodePositions.findIndex(n => n.id === currentDeptId);
                const nodeIndex = this.nodePositions.findIndex(n => n.id === node.id);
                if (nodeIndex < currentIndex) {
                    nodeElement.classList.add('visited');
                }
            }
        });
    }

    /**
     * 添加患者徽章
     */
    addPatientBadge(nodeElement, queuePosition) {
        // 移除已有的徽章
        const existingBadge = nodeElement.querySelector('.patient-badge');
        if (existingBadge) {
            existingBadge.remove();
        }

        // 创建徽章
        const badge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        badge.setAttribute('class', 'patient-badge');
        badge.setAttribute('transform', 'translate(-20, -40)');

        const badgeBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        badgeBg.setAttribute('width', '40');
        badgeBg.setAttribute('height', '20');
        badgeBg.setAttribute('rx', '10');
        badgeBg.setAttribute('fill', '#f59e0b');
        badge.appendChild(badgeBg);

        const badgeText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        badgeText.setAttribute('x', '20');
        badgeText.setAttribute('y', '14');
        badgeText.setAttribute('text-anchor', 'middle');
        badgeText.setAttribute('fill', '#0f172a');
        badgeText.setAttribute('font-size', '10');
        badgeText.setAttribute('font-weight', 'bold');
        badgeText.textContent = `#${queuePosition}`;
        badge.appendChild(badgeText);

        nodeElement.appendChild(badge);
    }

    /**
     * 更新路径状态
     */
    updatePathStates(currentDeptId) {
        this.paths.forEach(path => {
            const pathElement = document.getElementById(`path-${path.from}-${path.to}`);
            if (!pathElement) return;

            pathElement.classList.remove('active', 'visited');

            // 判断路径状态
            const fromIndex = this.nodePositions.findIndex(n => n.id === path.from);
            const toIndex = this.nodePositions.findIndex(n => n.id === path.to);
            const currentIndex = this.nodePositions.findIndex(n => n.id === currentDeptId);

            if (fromIndex < currentIndex) {
                pathElement.classList.add('visited');
            } else if (fromIndex === currentIndex || toIndex === currentIndex) {
                pathElement.classList.add('active');
            }
        });
    }

    /**
     * 显示冒险进度条
     */
    showProgressBar(queuePosition, totalWaiting) {
        // 创建或更新进度条
        let progressBar = document.getElementById('adventure-progress-bar');
        if (!progressBar) {
            progressBar = document.createElement('div');
            progressBar.id = 'adventure-progress-bar';
            progressBar.className = 'adventure-progress';
            progressBar.innerHTML = '<div class="adventure-progress-fill" id="adventure-progress-fill"></div>';
            this.container.parentElement.appendChild(progressBar);
        }

        // 计算进度百分比（排队位置越靠前，进度越高）
        const progressPercent = totalWaiting > 0
            ? Math.max(10, Math.min(90, ((totalWaiting - queuePosition + 1) / totalWaiting) * 100))
            : 50;

        const fillElement = document.getElementById('adventure-progress-fill');
        if (fillElement) {
            fillElement.style.width = `${progressPercent}%`;
        }
    }

    /**
     * 脉冲动画 - 当前节点闪烁
     * @param {string} departmentId - 当前科室ID
     */
    animatePulse(departmentId) {
        const nodeElement = document.getElementById(`node-${departmentId}`);
        if (!nodeElement) return;

        // 移除之前的动画
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        // 添加脉冲类
        nodeElement.classList.add('current');

        // 使用CSS动画实现闪烁效果
        let opacity = 1;
        let increasing = false;
        const animate = () => {
            if (!nodeElement.classList.contains('current')) return;

            if (increasing) {
                opacity += 0.05;
                if (opacity >= 1) increasing = false;
            } else {
                opacity -= 0.05;
                if (opacity <= 0.6) increasing = true;
            }

            nodeElement.style.filter = `drop-shadow(0 0 ${8 + (1 - opacity) * 16}px #f59e0b)`;
            this.animationFrameId = requestAnimationFrame(animate);
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    /**
     * 节点点击处理
     */
    onNodeClick(node) {
        console.log('Clicked node:', node.name);
        // 可以在这里添加显示科室详情的逻辑
        this.showNodeTooltip(node);
    }

    /**
     * 显示节点提示
     */
    showNodeTooltip(node) {
        // 移除已有的提示
        const existingTooltip = document.querySelector('.map-tooltip');
        if (existingTooltip) {
            existingTooltip.remove();
        }

        const tooltip = document.createElement('div');
        tooltip.className = 'map-tooltip';
        tooltip.innerHTML = `
            <strong>${node.name}</strong><br>
            <span style="color: #94a3b8">点击查看详情</span>
        `;

        // 计算位置
        const containerRect = this.container.getBoundingClientRect();
        tooltip.style.left = `${node.x}px`;
        tooltip.style.top = `${node.y - 60}px`;

        this.container.appendChild(tooltip);

        // 3秒后自动消失
        setTimeout(() => {
            tooltip.remove();
        }, 3000);
    }

    /**
     * 窗口调整时重新计算地图尺寸
     */
    resize() {
        if (!this.svg || !this.container) return;

        // 获取容器宽度
        const containerWidth = this.container.clientWidth;
        if (containerWidth > 0) {
            // 调整SVG视口宽度，保持宽高比
            const scale = containerWidth / 400;
            this.svg.style.width = '100%';
            this.svg.style.height = 'auto';
        }

        // 重新渲染
        this.renderMap();

        // 如果有当前位置，重新应用状态
        if (this.currentDepartmentId) {
            this.updateNodeStates(this.currentDepartmentId, 1, 1);
            this.updatePathStates(this.currentDepartmentId);
        }
    }

    /**
     * 设置窗口大小监听
     */
    setupResizeObserver() {
        if (typeof ResizeObserver !== 'undefined') {
            const resizeObserver = new ResizeObserver(() => {
                this.resize();
            });
            resizeObserver.observe(this.container);
        } else {
            // 降级方案：监听window resize
            window.addEventListener('resize', () => {
                this.resize();
            });
        }
    }

    /**
     * 高亮当前科室节点
     * @param {string} departmentId - 科室ID
     */
    highlightCurrentNode(departmentId) {
        this.currentDepartmentId = departmentId;
        this.animatePulse(departmentId);

        // 更新路径状态
        this.updatePathStates(departmentId);
    }

    /**
     * 标记节点为已访问
     * @param {string} departmentId - 科室ID
     */
    markNodeVisited(departmentId) {
        const nodeElement = document.getElementById(`node-${departmentId}`);
        if (nodeElement) {
            nodeElement.classList.remove('current');
            nodeElement.classList.add('visited');

            // 移除脉冲动画
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
            nodeElement.style.filter = '';
        }
    }

    /**
     * 更新冒险进度（简化版本）
     * @param {number} queuePosition - 排队位置
     * @param {number} totalWaiting - 总等待人数
     */
    updateProgress(queuePosition, totalWaiting) {
        if (this.currentDepartmentId) {
            this.updateProgress({
                departmentId: this.currentDepartmentId,
                queuePosition: queuePosition,
                totalWaiting: totalWaiting
            });
        }
    }

    /**
     * 销毁渲染器，清理动画帧
     */
    destroy() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        const progressBar = document.getElementById('adventure-progress-bar');
        if (progressBar) {
            progressBar.remove();
        }
    }
}

// 导出
export { AdventureMapRenderer };