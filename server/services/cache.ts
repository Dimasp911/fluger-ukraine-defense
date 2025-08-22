/**
 * Простий in-memory кеш з fallback для Redis
 */

interface CacheItem {
  value: any;
  expiry: number;
}

export class MemoryCache {
  private cache: Map<string, CacheItem> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Очищення застарілих записів кожні 5 хвилин
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  async set(key: string, value: any, expireSeconds: number = 300): Promise<boolean> {
    try {
      const expiry = Date.now() + (expireSeconds * 1000);
      this.cache.set(key, { value, expiry });
      return true;
    } catch (error) {
      console.error('❌ Помилка кешування:', error);
      return false;
    }
  }

  async get(key: string): Promise<any> {
    try {
      const item = this.cache.get(key);
      if (!item) return null;

      if (Date.now() > item.expiry) {
        this.cache.delete(key);
        return null;
      }

      return item.value;
    } catch (error) {
      console.error('❌ Помилка отримання з кешу:', error);
      return null;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      return this.cache.delete(key);
    } catch (error) {
      console.error('❌ Помилка видалення з кешу:', error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const item = this.cache.get(key);
      return item !== undefined && Date.now() <= item.expiry;
    } catch (error) {
      return false;
    }
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  private cleanup(): void {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    for (const [key, item] of entries) {
      if (now > item.expiry) {
        this.cache.delete(key);
      }
    }
  }

  getStats() {
    return {
      size: this.cache.size,
      type: 'memory_cache'
    };
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.cache.clear();
  }
}

export const cache = new MemoryCache();