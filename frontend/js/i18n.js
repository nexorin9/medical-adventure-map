/**
 * I18nManager - 多语言管理
 * 支持简体中文、繁体中文、English
 */
class I18nManager {
  constructor() {
    this.locale = 'zh-CN';
    this.translations = {};
    this.fallbackLocale = 'zh-CN';
  }

  /**
   * 初始化，加载语言文件
   * @param {string} locale - 初始语言，默认 zh-CN
   */
  async init(locale = 'zh-CN') {
    this.locale = locale;
    await this.loadTranslations('zh-CN');
    await this.loadTranslations('zh-TW');
    await this.loadTranslations('en');

    // 从 localStorage 恢复语言设置
    const savedLocale = localStorage.getItem('locale');
    if (savedLocale && this.translations[savedLocale]) {
      this.locale = savedLocale;
    }

    return this;
  }

  /**
   * 加载指定语言的翻译文件
   * @param {string} locale - 语言代码
   */
  async loadTranslations(locale) {
    try {
      const response = await fetch(`i18n/${locale}.json`);
      if (response.ok) {
        this.translations[locale] = await response.json();
      }
    } catch (e) {
      console.warn(`Failed to load translations for ${locale}:`, e);
    }
  }

  /**
   * 获取翻译文本
   * @param {string} key - 翻译键，格式 "section.key"
   * @param {object} params - 替换参数
   * @returns {string} 翻译后的文本
   */
  t(key, params = {}) {
    const keys = key.split('.');
    let value = this.translations[this.locale];

    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        value = undefined;
        break;
      }
    }

    // 如果找不到，尝试 fallback
    if (value === undefined && this.locale !== this.fallbackLocale) {
      value = this.translations[this.fallbackLocale];
      for (const k of keys) {
        if (value && typeof value === 'object') {
          value = value[k];
        } else {
          value = undefined;
          break;
        }
      }
    }

    // 如果还是找不到，返回原始 key
    if (value === undefined) {
      return key;
    }

    // 替换参数
    if (typeof value === 'string' && Object.keys(params).length > 0) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        value = value.replace(new RegExp(`{${paramKey}}`, 'g'), paramValue);
      }
    }

    return value;
  }

  /**
   * 设置语言
   * @param {string} locale - 语言代码
   */
  setLocale(locale) {
    if (this.translations[locale]) {
      this.locale = locale;
      localStorage.setItem('locale', locale);

      // 触发语言变更事件
      window.dispatchEvent(new CustomEvent('localeChanged', { detail: { locale } }));

      return true;
    }
    return false;
  }

  /**
   * 获取当前语言
   * @returns {string} 当前语言代码
   */
  getLocale() {
    return this.locale;
  }

  /**
   * 获取支持的语言列表
   * @returns {string[]} 语言代码数组
   */
  getSupportedLocales() {
    return Object.keys(this.translations);
  }
}

// 导出单例
window.i18n = new I18nManager();