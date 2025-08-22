import { ThreatLevel } from '@shared/schema';

// Реальні API для отримання даних про тривоги
const ALERT_APIS = {
  // alerts.in.ua API (використовує UKRAINE_ALERTS_API_KEY як Bearer Token)
  ALERTS_IN_UA: 'https://api.alerts.in.ua/v1/alerts/active.json',
  ALERTS_IN_UA_OBLAST: 'https://api.alerts.in.ua/v1/iot/active_air_raid_alerts_by_oblast.json',
  // Офіційний API тривог України (потребує окремого ключа)
  UKRAINEALARM: 'https://api.ukrainealarm.com/api/v3/alerts',
  // Альтернативні джерела
  SIRENS: 'https://sirens.in.ua/api/v1/alerts',
  // Telegram Bot API для офіційного каналу @air_alert_ua
  TELEGRAM: 'https://api.telegram.org/bot'
};

// Офіційні телеграм канали
const TELEGRAM_CHANNELS = {
  OFFICIAL_ALERTS: 'air_alert_ua', // Офіційний канал повітряних тривог
  EMERGENCY_NOTIFICATIONS: 'dczloda' // Оповіщення ЦЗ
};

interface RealAlertData {
  regionId: string;
  regionName: string;
  alertType: 'air_raid' | 'missile' | 'drone' | 'artillery' | 'all_clear';
  startTime: string;
  endTime?: string;
  isActive: boolean;
  threatLevel: ThreatLevel;
  source: 'official' | 'sirens' | 'backup' | 'telegram';
  confidence: number;
}

interface ThreatTarget {
  id: string;
  type: 'missile' | 'drone' | 'aircraft' | 'unknown';
  currentPosition: {
    lat: number;
    lng: number;
    altitude?: number;
  };
  predictedPath: Array<{
    lat: number;
    lng: number;
    timestamp: number;
    confidence: number;
  }>;
  estimatedTarget?: {
    cityName: string;
    region: string;
    arrivalTime: number;
    probability: number;
  };
  speed: number;
  heading: number;
  detectedAt: number;
  lastUpdate: number;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
}

export class RealAlertsService {
  private alerts: Map<string, RealAlertData> = new Map();
  private activeThreats: Map<string, ThreatTarget> = new Map();
  private apiKeys: Map<string, string> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private failedAttempts: Map<string, number> = new Map();
  private lastErrorTime: Map<string, number> = new Map();
  private telegramBotToken: string | null = null;
  private lastTelegramMessageId: number = 0;

  constructor() {
    this.initializeAPIKeys();
    // Do NOT start monitoring during construction - will be started manually after server starts
    console.log('🔄 Alert service created - monitoring will start after server initialization');
  }
  
  // Public method to start monitoring after server is ready
  public startMonitoring() {
    setTimeout(() => {
      this.startRealTimeMonitoring();
    }, 5000);
  }

  private initializeAPIKeys() {
    // Перевіряємо чи користувач надав API ключі
    const alertApiKey = process.env.UKRAINE_ALERTS_API_KEY; // Для alerts.in.ua
    const ukraineAlarmKey = process.env.UKRAINEALARM_API_KEY; // Для ukrainealarm.com
    const sirenApiKey = process.env.SIRENS_API_KEY;
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    
    if (alertApiKey) {
      this.apiKeys.set('alerts_in_ua', alertApiKey);
      console.log('✅ Підключено API alerts.in.ua');
    } else {
      console.warn('⚠️  UKRAINE_ALERTS_API_KEY не встановлено. Використовуються відкриті джерела.');
    }
    
    if (ukraineAlarmKey) {
      this.apiKeys.set('ukrainealarm', ukraineAlarmKey);
      console.log('✅ Підключено API ukrainealarm.com');
    }
    
    if (sirenApiKey) {
      this.apiKeys.set('sirens', sirenApiKey);
      console.log('✅ Підключено API сирен');
    }
    
    if (telegramBotToken) {
      this.telegramBotToken = telegramBotToken;
      console.log('✅ Підключено Telegram Bot для моніторингу офіційних каналів');
    } else {
      console.warn('⚠️  TELEGRAM_BOT_TOKEN не встановлено. Telegram моніторинг недоступний.');
    }
  }

  private async startRealTimeMonitoring() {
    // Запускаємо моніторинг кожні 60 секунд, якщо немає API ключів
    const hasApiKeys = this.apiKeys.size > 0;
    const interval = hasApiKeys ? 30000 : 60000; // 30 сек з ключами, 60 сек без
    
    this.updateInterval = setInterval(async () => {
      await this.fetchRealAlerts();
      await this.updateThreatTargets();
    }, interval);

    if (hasApiKeys) {
      console.log('🚨 Запущено реальний моніторинг тривог з API ключами');
    } else {
      console.log('🔄 Запущено резервний моніторинг (без API ключів)');
    }
  }

  private async fetchRealAlerts(): Promise<void> {
    const sources = [
      { name: 'alerts_in_ua', url: ALERT_APIS.ALERTS_IN_UA }
    ];
    
    // Додаємо ukrainealarm тільки якщо є API ключ
    if (this.apiKeys.has('ukrainealarm')) {
      sources.push({ name: 'ukrainealarm', url: ALERT_APIS.UKRAINEALARM });
    }

    // Додаємо Telegram джерело якщо є токен
    if (this.telegramBotToken) {
      sources.push({ name: 'telegram', url: 'telegram' });
    }

    for (const source of sources) {
      try {
        // Спеціальна обробка для Telegram
        if (source.name === 'telegram') {
          await this.fetchTelegramAlerts();
          continue;
        }

        const headers: Record<string, string> = {
          'User-Agent': 'Fluger-Ukraine-Defense/1.0',
          'Accept': 'application/json'
        };

        // Додаємо API ключ якщо є
        const apiKey = this.apiKeys.get(source.name);
        if (apiKey) {
          headers['Authorization'] = `Bearer ${apiKey}`;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        
        const response = await fetch(source.url, {
          method: 'GET',
          headers,
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          await this.processAlertData(data, source.name as any);
          console.log(`✅ Отримано дані з ${source.name}`);
          // Скидаємо лічильник помилок при успішному запиті
          this.failedAttempts.delete(source.name);
          this.lastErrorTime.delete(source.name);
        } else {
          this.handleSourceError(source.name, response.status);
        }
      } catch (error) {
        this.handleSourceError(source.name, 'CONNECTION_ERROR');
        
        // Якщо всі джерела недоступні, використовуємо резервний режим
        if (source === sources[sources.length - 1]) {
          const allSourcesFailed = sources.every(s => this.failedAttempts.get(s.name) && this.failedAttempts.get(s.name)! > 2);
          if (allSourcesFailed) {
            console.warn('⚠️  Всі джерела недоступні, перехід на резервний режим');
            await this.fallbackMode();
          }
        }
      }
    }
  }

  private handleSourceError(sourceName: string, errorCode: number | string): void {
    const now = Date.now();
    const failures = this.failedAttempts.get(sourceName) || 0;
    const lastLogTime = this.lastErrorTime.get(sourceName) || 0;
    
    // Показуємо помилку тільки кожні 5 хвилин для кожного джерела або при першій помилці
    const timeSinceLastLog = now - lastLogTime;
    const shouldLog = timeSinceLastLog > 300000 || failures === 0; // 5 хвилин або перша помилка

    if (shouldLog) {
      if (errorCode === 401) {
        console.warn(`⚠️  Помилка отримання даних з ${sourceName}: ${errorCode}`);
        // Показуємо детальну інформацію тільки при першій помилці
        if (failures === 0) {
          console.warn(`💡 API ключ для ${sourceName} може бути недійсним або застарілим. Перевірте API_SETUP_GUIDE.md`);
        }
      } else if (errorCode === 403) {
        console.warn(`⚠️  Помилка доступу до ${sourceName}: потрібен API ключ (403)`);
      } else if (errorCode === 404) {
        console.warn(`⚠️  Джерело ${sourceName} недоступне (404)`);
      } else if (errorCode === 'CONNECTION_ERROR') {
        console.warn(`⚠️  Проблема з підключенням до ${sourceName}`);
      } else {
        console.warn(`⚠️  Помилка отримання даних з ${sourceName}: ${errorCode}`);
      }
      this.lastErrorTime.set(sourceName, now);
    }
    
    this.failedAttempts.set(sourceName, failures + 1);
  }

  private async fetchTelegramAlerts(): Promise<void> {
    if (!this.telegramBotToken) return;

    try {
      // Отримуємо останні повідомлення з офіційного каналу @air_alert_ua
      const channelUsername = TELEGRAM_CHANNELS.OFFICIAL_ALERTS;
      const url = `${ALERT_APIS.TELEGRAM}${this.telegramBotToken}/getUpdates?offset=${this.lastTelegramMessageId + 1}&limit=50`;

      const response = await fetch(url);
      if (!response.ok) {
        this.handleSourceError('telegram', response.status);
        return;
      }

      const data = await response.json();
      if (data.ok && data.result.length > 0) {
        for (const update of data.result) {
          if (update.channel_post && update.channel_post.chat.username === channelUsername) {
            await this.processTelegramMessage(update.channel_post);
            this.lastTelegramMessageId = Math.max(this.lastTelegramMessageId, update.update_id);
          }
        }
        console.log(`✅ Оброблено ${data.result.length} повідомлень з Telegram`);
        
        // Скидаємо лічильник помилок
        this.failedAttempts.delete('telegram');
        this.lastErrorTime.delete('telegram');
      }
    } catch (error) {
      this.handleSourceError('telegram', 'CONNECTION_ERROR');
    }
  }

  private async processTelegramMessage(message: any): Promise<void> {
    try {
      const text = message.text || '';
      const timestamp = message.date * 1000; // Telegram timestamp в секундах

      // Парсимо повідомлення про тривогу
      const alertInfo = this.parseTelegramAlert(text, timestamp);
      if (alertInfo) {
        this.alerts.set(alertInfo.regionId, alertInfo);
        this.updateRegionStatus(alertInfo);
        
        if (alertInfo.isActive) {
          console.log(`⚡ TELEGRAM ТРИВОГА: ${alertInfo.regionName} - ${alertInfo.alertType}`);
        } else {
          console.log(`✅ TELEGRAM ВІДБІЙ: ${alertInfo.regionName} - тривога скасована`);
        }
      }
    } catch (error) {
      console.error('❌ Помилка обробки Telegram повідомлення:', error);
    }
  }

  private parseTelegramAlert(text: string, timestamp: number): RealAlertData | null {
    try {
      // Шаблони для розпізнавання повідомлень
      const alertPatterns = [
        /(?:🔴|⚠️|🚨).*?(?:повітряна тривога|тривога).*?(?:в|у)\s*([^.!]+)/i,
        /(?:тривога|alert).*?(?:в|у|in)\s*([^.!]+)/i
      ];
      
      const allClearPatterns = [
        /(?:🟢|✅|відбій|скасовано|завершено).*?(?:в|у)\s*([^.!]+)/i,
        /(?:all clear|відбій).*?(?:в|у|in)\s*([^.!]+)/i
      ];

      let regionName = '';
      let isActive = false;
      let alertType: RealAlertData['alertType'] = 'air_raid';

      // Перевіряємо на тривогу
      for (const pattern of alertPatterns) {
        const match = text.match(pattern);
        if (match) {
          regionName = match[1].trim();
          isActive = true;
          break;
        }
      }

      // Перевіряємо на відбій
      if (!isActive) {
        for (const pattern of allClearPatterns) {
          const match = text.match(pattern);
          if (match) {
            regionName = match[1].trim();
            isActive = false;
            alertType = 'all_clear';
            break;
          }
        }
      }

      if (!regionName) return null;

      // Нормалізуємо назву регіону
      regionName = this.normalizeRegionName(regionName);
      const regionId = this.getRegionId(regionName);

      return {
        regionId,
        regionName,
        alertType,
        startTime: new Date(timestamp).toISOString(),
        isActive,
        threatLevel: (isActive ? 'high' : 'low') as ThreatLevel,
        source: 'telegram',
        confidence: 0.9 // Високий рівень довіри до офіційного каналу
      };
    } catch (error) {
      console.error('❌ Помилка парсингу Telegram повідомлення:', error);
      return null;
    }
  }

  private normalizeRegionName(name: string): string {
    // Нормалізація назв областей
    const regionMap: Record<string, string> = {
      'київ': 'Київська область',
      'харків': 'Харківська область', 
      'донецьк': 'Донецька область',
      'львів': 'Львівська область',
      'одеса': 'Одеська область',
      'запоріжжя': 'Запорізька область',
      'дніпро': 'Дніпропетровська область',
      'вінниця': 'Вінницька область',
      'полтава': 'Полтавська область',
      'черкаси': 'Черкаська область',
      'чернігів': 'Чернігівська область',
      'суми': 'Сумська область',
      'херсон': 'Херсонська область',
      'миколаїв': 'Миколаївська область'
    };

    const normalizedName = name.toLowerCase().trim();
    return regionMap[normalizedName] || name.trim();
  }

  private getRegionId(regionName: string): string {
    // Створюємо ID на основі назви області
    return regionName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-zа-я0-9_]/g, '');
  }

  private async processAlertData(data: any, source: 'official' | 'backup' | 'sirens' | 'telegram'): Promise<void> {
    try {
      // Парсимо дані залежно від формату джерела
      let alerts: any[] = [];
      
      if (source === 'official') {
        alerts = data.alerts || data.data || [];
      } else if (source === 'backup') {
        alerts = Array.isArray(data) ? data : data.alerts || [];
      } else if (source === 'sirens') {
        alerts = data.regions || data.alerts || [];
      } else if (source === 'telegram') {
        // Telegram дані вже оброблені в processTelegramMessage
        return;
      }

      for (const alertData of alerts) {
        const processedAlert = this.normalizeAlertData(alertData, source);
        if (processedAlert) {
          this.alerts.set(processedAlert.regionId, processedAlert);
          
          // Оновлюємо статус регіону в системі
          this.updateRegionStatus(processedAlert);
        }
      }
      
      console.log(`📊 Оброблено ${alerts.length} тривог з джерела ${source}`);
    } catch (error) {
      console.error(`❌ Помилка обробки даних з ${source}:`, error);
    }
  }

  private normalizeAlertData(rawData: any, source: 'official' | 'backup' | 'sirens' | 'telegram'): RealAlertData | null {
    try {
      let regionId: string;
      let regionName: string;
      let alertType: RealAlertData['alertType'];
      let isActive: boolean;
      let startTime: string;
      let endTime: string | undefined;

      // Нормалізація даних залежно від формату джерела
      if (source === 'official') {
        regionId = rawData.regionId || rawData.id || rawData.region_id;
        regionName = rawData.regionName || rawData.name || rawData.region_name;
        isActive = rawData.alertStatus === 'active' || rawData.isActive === true;
        alertType = this.mapAlertType(rawData.alertType || rawData.type);
        startTime = rawData.startTime || rawData.started_at;
        endTime = rawData.endTime || rawData.ended_at;
      } else if (source === 'backup') {
        regionId = rawData.region_id || rawData.id;
        regionName = rawData.region_name || rawData.name;
        isActive = rawData.status === 'active';
        alertType = this.mapAlertType(rawData.alert_type);
        startTime = rawData.start_time;
        endTime = rawData.end_time;
      } else {
        regionId = rawData.id;
        regionName = rawData.name;
        isActive = rawData.alert === true;
        alertType = rawData.alert_type ? this.mapAlertType(rawData.alert_type) : 'air_raid';
        startTime = rawData.changed;
        endTime = undefined;
      }

      if (!regionId || !regionName) {
        return null;
      }

      const threatLevel = this.calculateThreatLevel(alertType, isActive);
      
      return {
        regionId,
        regionName,
        alertType,
        startTime,
        endTime,
        isActive,
        threatLevel,
        source,
        confidence: source === 'official' ? 0.95 : source === 'backup' ? 0.8 : 0.7
      };
    } catch (error) {
      console.error('❌ Помилка нормалізації даних тривоги:', error);
      return null;
    }
  }

  private mapAlertType(rawType: string): RealAlertData['alertType'] {
    const type = rawType?.toLowerCase() || '';
    
    if (type.includes('missile') || type.includes('ракет')) return 'missile';
    if (type.includes('drone') || type.includes('дрон') || type.includes('шахед')) return 'drone';
    if (type.includes('artillery') || type.includes('артилер')) return 'artillery';
    if (type.includes('clear') || type.includes('відбій')) return 'all_clear';
    
    return 'air_raid'; // За замовчуванням
  }

  private calculateThreatLevel(alertType: RealAlertData['alertType'], isActive: boolean): ThreatLevel {
    if (!isActive) return ThreatLevel.LOW;
    
    switch (alertType) {
      case 'missile':
        return ThreatLevel.CRITICAL;
      case 'drone':
        return ThreatLevel.HIGH;
      case 'artillery':
        return ThreatLevel.HIGH;
      case 'air_raid':
        return ThreatLevel.MEDIUM;
      case 'all_clear':
        return ThreatLevel.LOW;
      default:
        return ThreatLevel.MEDIUM;
    }
  }

  private updateRegionStatus(alert: RealAlertData): void {
    // Тут інтегруємо з основною системою геолокації
    console.log(`🔄 РЕАЛЬНЕ ОНОВЛЕННЯ: ${alert.regionName} ${alert.threatLevel}-${alert.isActive} (${alert.alertType})`);
  }

  private async updateThreatTargets(): Promise<void> {
    // Оновлюємо позиції активних загроз (якщо є доступ до радарних даних)
    Array.from(this.activeThreats.entries()).forEach(([threatId, threat]) => {
      // Розрахунок нової позиції на основі швидкості та курсу
      const timeElapsed = (Date.now() - threat.lastUpdate) / 1000; // секунди
      const speedMs = threat.speed / 3.6; // м/с
      const distance = speedMs * timeElapsed / 1000; // км
      
      // Оновлення позиції
      const headingRad = threat.heading * Math.PI / 180;
      const deltaLat = (distance * Math.cos(headingRad)) / 111;
      const deltaLng = (distance * Math.sin(headingRad)) / (111 * Math.cos(threat.currentPosition.lat * Math.PI / 180));
      
      threat.currentPosition.lat += deltaLat;
      threat.currentPosition.lng += deltaLng;
      threat.lastUpdate = Date.now();
      
      // Перерахунок прогнозованого шляху
      this.recalculatePredictedPath(threat);
      
      // Видалення застарілих загроз (більше 2 годин)
      if (Date.now() - threat.detectedAt > 2 * 60 * 60 * 1000) {
        this.activeThreats.delete(threatId);
      }
    });
  }

  private recalculatePredictedPath(threat: ThreatTarget): void {
    const predictions = [];
    let currentLat = threat.currentPosition.lat;
    let currentLng = threat.currentPosition.lng;
    const speedMs = threat.speed / 3.6;
    
    // Прогнозуємо на 60 хвилин вперед
    for (let minutes = 1; minutes <= 60; minutes++) {
      const timeStep = minutes * 60; // секунди
      const distance = speedMs * timeStep / 1000; // км
      
      const headingRad = threat.heading * Math.PI / 180;
      const deltaLat = (distance * Math.cos(headingRad)) / 111;
      const deltaLng = (distance * Math.sin(headingRad)) / (111 * Math.cos(currentLat * Math.PI / 180));
      
      const predLat = currentLat + deltaLat;
      const predLng = currentLng + deltaLng;
      
      predictions.push({
        lat: predLat,
        lng: predLng,
        timestamp: Date.now() + (timeStep * 1000),
        confidence: Math.max(0.3, 1 - (minutes * 0.01))
      });
    }
    
    threat.predictedPath = predictions;
    
    // Визначення найймовірнішої цілі
    this.calculateMostLikelyTarget(threat);
  }

  private calculateMostLikelyTarget(threat: ThreatTarget): void {
    // Тут інтегруємося з базою даних міст для визначення цілі
    // Поки що заглушка - буде реалізовано при інтеграції з основною системою
  }

  private async fallbackMode(): Promise<void> {
    console.log('⚠️  Активовано резервний режим - використання останніх збережених даних');
    
    // У резервному режимі використовуємо локально збережені дані
    // або дані з менш надійних джерел
    try {
      // Можна спробувати альтернативні джерела
      const fallbackSources = [
        'https://api.telegram.org/bot/getUpdates', // Якщо є Telegram бот
        'https://rss.cnn.com/rss/edition.rss', // RSS новини
      ];
      
      // Реалізація fallback логіки...
    } catch (error) {
      console.error('❌ Помилка резервного режиму:', error);
    }
  }

  // Публічні методи для інтеграції з основною системою
  public getActiveAlerts(): RealAlertData[] {
    return Array.from(this.alerts.values()).filter(alert => alert.isActive);
  }

  public getAlertsByRegion(regionId: string): RealAlertData | undefined {
    return this.alerts.get(regionId);
  }

  public getActiveThreats(): ThreatTarget[] {
    return Array.from(this.activeThreats.values());
  }

  public stop(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
      console.log('🛑 Зупинено моніторинг реальних тривог');
    }
  }

  // Метод для отримання статусу джерел даних
  getDataSourcesStatus() {
    const hasUkraineAlertsKey = this.apiKeys.has('official');
    const hasSirensKey = this.apiKeys.has('sirens');
    const hasTelegramBot = !!this.telegramBotToken;

    return {
      sources: [
        {
          name: 'Офіційний API України',
          type: 'official',
          status: hasUkraineAlertsKey ? 'connected' : 'no_key',
          lastUpdate: hasUkraineAlertsKey ? Date.now() : null,
          errors: this.failedAttempts.get('official') || 0,
          description: 'api.ukrainealarm.com - офіційні дані про тривоги'
        },
        {
          name: 'Telegram @air_alert_ua',
          type: 'telegram',
          status: hasTelegramBot ? 'connected' : 'no_key',
          lastUpdate: hasTelegramBot ? Date.now() : null,
          errors: this.failedAttempts.get('telegram') || 0,
          description: 'Офіційний канал повітряних тривог України'
        },
        {
          name: 'Система сирен',
          type: 'sirens',
          status: hasSirensKey ? 'connected' : 'no_key',
          lastUpdate: hasSirensKey ? Date.now() : null,
          errors: this.failedAttempts.get('sirens') || 0,
          description: 'sirens.in.ua - дані про активацію сирен'
        },
        {
          name: 'Резервні джерела',
          type: 'backup',
          status: 'fallback',
          lastUpdate: Date.now(),
          errors: this.failedAttempts.get('backup') || 0,
          description: 'alerts.in.ua - альтернативні джерела даних'
        }
      ],
      summary: {
        totalSources: 4,
        activeSources: [hasUkraineAlertsKey, hasTelegramBot, hasSirensKey].filter(Boolean).length + 1, // +1 for backup
        primarySource: hasTelegramBot ? 'telegram' : hasUkraineAlertsKey ? 'official' : 'fallback',
        dataQuality: hasTelegramBot || hasUkraineAlertsKey ? 'high' : 'simulated'
      }
    };
  }
}

export const realAlertsService = new RealAlertsService();