/**
 * ThemeManager - 主题管理
 * 支持深色/浅色/儿童主题
 */
class ThemeManager {
  constructor() {
    this.currentTheme = 'dark';
    this.themes = {
      dark: {
        name: 'dark',
        displayName: '深色主题',
        colors: {
          primary: '#4a90d9',
          secondary: '#2c5282',
          accent: '#f6ad55',
          background: '#1a202c',
          surface: '#2d3748',
          text: '#e2e8f0',
          textSecondary: '#a0aec0',
          success: '#48bb78',
          warning: '#ed8936',
          error: '#fc8181',
          border: '#4a5568'
        }
      },
      light: {
        name: 'light',
        displayName: '浅色主题',
        colors: {
          primary: '#3182ce',
          secondary: '#63b3ed',
          accent: '#ed8936',
          background: '#f7fafc',
          surface: '#ffffff',
          text: '#2d3748',
          textSecondary: '#718096',
          success: '#38a169',
          warning: '#dd6b20',
          error: '#e53e3e',
          border: '#e2e8f0'
        }
      },
      kids: {
        name: 'kids',
        displayName: '儿童主题',
        colors: {
          primary: '#9f7aea',
          secondary: '#b794f4',
          accent: '#f6e05e',
          background: '#fff5f5',
          surface: '#ffffff',
          text: '#4a5568',
          textSecondary: '#718096',
          success: '#68d391',
          warning: '#fbd38d',
          error: '#feb2b2',
          border: '#fed7d7'
        }
      }
    };
  }

  /**
   * 初始化主题管理器
   */
  init() {
    // 从 localStorage 恢复主题设置
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme && this.themes[savedTheme]) {
      this.currentTheme = savedTheme;
    }
    this.applyTheme(this.currentTheme);

    // 监听系统主题变化
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('theme')) {
          this.applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }

    return this;
  }

  /**
   * 应用主题
   * @param {string} themeName - 主题名称
   */
  applyTheme(themeName) {
    if (!this.themes[themeName]) {
      console.warn(`Theme ${themeName} not found, using dark theme`);
      themeName = 'dark';
    }

    this.currentTheme = themeName;
    const theme = this.themes[themeName];

    // 设置 CSS 变量
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme.colors)) {
      root.style.setProperty(`--color-${key}`, value);
    }

    // 设置 data 属性
    document.body.setAttribute('data-theme', themeName);

    // 保存到 localStorage
    localStorage.setItem('theme', themeName);

    // 触发主题变更事件
    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: themeName } }));
  }

  /**
   * 设置主题
   * @param {string} themeName - 主题名称
   */
  setTheme(themeName) {
    this.applyTheme(themeName);
  }

  /**
   * 获取当前主题
   * @returns {string} 当前主题名称
   */
  getTheme() {
    return this.currentTheme;
  }

  /**
   * 获取主题配置
   * @param {string} themeName - 主题名称
   * @returns {object} 主题配置对象
   */
  getThemeConfig(themeName) {
    return this.themes[themeName || this.currentTheme];
  }

  /**
   * 获取所有主题
   * @returns {object} 所有主题配置
   */
  getAllThemes() {
    return this.themes;
  }

  /**
   * 切换到下一个主题
   */
  toggleTheme() {
    const themeNames = Object.keys(this.themes);
    const currentIndex = themeNames.indexOf(this.currentTheme);
    const nextIndex = (currentIndex + 1) % themeNames.length;
    this.applyTheme(themeNames[nextIndex]);
  }
}

// 导出单例
window.themeManager = new ThemeManager();