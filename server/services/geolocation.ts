import { ThreatLevel } from '@shared/schema';

export interface CityData {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  population: number;
  isRegionalCenter: boolean;
}

export interface RegionData {
  id: string;
  name: string;
  status: 'safe' | 'alert' | 'danger';
  threatLevel: ThreatLevel;
  cities: CityData[];
  lastUpdated: string;
  hasActiveAlert: boolean;
}

export interface DroneData {
  id: string;
  type: 'drone' | 'missile' | 'aircraft';
  latitude: number;
  longitude: number;
  altitude: number;
  heading: number; // degrees
  speed: number; // km/h
  detectedAt: string;
  predictedPath: { lat: number; lng: number; time: number }[];
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  estimatedTarget?: string;
  timeToTarget?: number; // seconds
}

class GeolocationService {
  private regions: Map<string, RegionData> = new Map();
  private activeDrones: Map<string, DroneData> = new Map();
  private lastLogTime: Map<string, number> = new Map();
  private serverStartTime: number = Date.now();
  private simulationEnabled: boolean = true;

  constructor() {
    this.initializeRegions();
    // Temporarily disable simulation to ensure clean server startup
    // this.startDroneSimulation();
    console.log('🔄 Drone simulation disabled for clean server startup. Use enableSimulation() to start it manually.');
  }

  private initializeRegions() {
    const regionsData = [
      {
        id: 'kyiv',
        name: 'Київська область',
        status: 'safe' as const,
        threatLevel: ThreatLevel.LOW,
        hasActiveAlert: false,
        cities: [
          { id: 'kyiv-city', name: 'Київ', latitude: 50.4501, longitude: 30.5234, population: 2967360, isRegionalCenter: true },
          { id: 'bila-tserkva', name: 'Біла Церква', latitude: 49.7948, longitude: 30.1125, population: 200131, isRegionalCenter: false },
          { id: 'brovary', name: 'Бровари', latitude: 50.5108, longitude: 30.7929, population: 109473, isRegionalCenter: false },
          { id: 'fastiv', name: 'Фастів', latitude: 50.0758, longitude: 29.9155, population: 45883, isRegionalCenter: false },
          { id: 'bucha', name: 'Буча', latitude: 50.5487, longitude: 30.2162, population: 37000, isRegionalCenter: false },
          { id: 'irpin', name: 'Ірпінь', latitude: 50.5222, longitude: 30.2506, population: 62456, isRegionalCenter: false },
          { id: 'vyshneve', name: 'Вишневе', latitude: 50.3894, longitude: 30.3733, population: 38000, isRegionalCenter: false },
          { id: 'obukhiv', name: 'Обухів', latitude: 50.1094, longitude: 30.6183, population: 33000, isRegionalCenter: false },
          { id: 'pereyaslav', name: 'Переяслав', latitude: 50.0711, longitude: 31.4644, population: 27000, isRegionalCenter: false }
        ]
      },
      {
        id: 'kharkiv',
        name: 'Харківська область',
        status: 'safe' as const,
        threatLevel: ThreatLevel.LOW,
        hasActiveAlert: false, // Виправлено - немає тривоги в Харкові
        cities: [
          { id: 'kharkiv-city', name: 'Харків', latitude: 49.9935, longitude: 36.2304, population: 1421125, isRegionalCenter: true },
          { id: 'lozova', name: 'Лозова', latitude: 49.0064, longitude: 36.3128, population: 54000, isRegionalCenter: false },
          { id: 'izium', name: 'Ізюм', latitude: 49.2092, longitude: 37.2753, population: 45000, isRegionalCenter: false },
          { id: 'kupiansk', name: 'Куп\'янськ', latitude: 49.7044, longitude: 37.6081, population: 27000, isRegionalCenter: false },
          { id: 'chuhuiv', name: 'Чугуїв', latitude: 49.8378, longitude: 36.6829, population: 31470, isRegionalCenter: false },
          { id: 'balakliia', name: 'Балаклія', latitude: 49.4561, longitude: 36.8486, population: 26000, isRegionalCenter: false },
          { id: 'pervomayskyi', name: 'Первомайський', latitude: 50.1456, longitude: 36.1789, population: 30000, isRegionalCenter: false },
          { id: 'derhachi', name: 'Дергачі', latitude: 50.1089, longitude: 36.1217, population: 17000, isRegionalCenter: false },
          { id: 'merefa', name: 'Мерефа', latitude: 49.8172, longitude: 36.0558, population: 21000, isRegionalCenter: false }
        ]
      },
      {
        id: 'donetsk',
        name: 'Донецька область',
        status: 'danger' as const,
        threatLevel: ThreatLevel.CRITICAL,
        hasActiveAlert: true,
        cities: [
          { id: 'donetsk-city', name: 'Донецьк', latitude: 48.0159, longitude: 37.8028, population: 905364, isRegionalCenter: true },
          { id: 'mariupol', name: 'Маріуполь', latitude: 47.0971, longitude: 37.5432, population: 431859, isRegionalCenter: false },
          { id: 'pokrovsk', name: 'Покровськ', latitude: 48.2809, longitude: 37.1760, population: 60951, isRegionalCenter: false },
          { id: 'bakhmut', name: 'Бахмут', latitude: 48.5958, longitude: 38.0014, population: 72310, isRegionalCenter: false },
          { id: 'slaviansk', name: 'Слов\'янськ', latitude: 48.8671, longitude: 37.6197, population: 106972, isRegionalCenter: false },
          { id: 'kramatorsk', name: 'Краматорськ', latitude: 48.7233, longitude: 37.5561, population: 150084, isRegionalCenter: false },
          { id: 'konstantynivka', name: 'Костянтинівка', latitude: 48.5278, longitude: 37.7389, population: 69000, isRegionalCenter: false },
          { id: 'druzhkivka', name: 'Дружківка', latitude: 48.6217, longitude: 37.5450, population: 57000, isRegionalCenter: false },
          { id: 'horlivka', name: 'Горлівка', latitude: 48.3333, longitude: 38.0500, population: 241873, isRegionalCenter: false },
          { id: 'makiivka', name: 'Макіївка', latitude: 48.0467, longitude: 37.9628, population: 340000, isRegionalCenter: false }
        ]
      },
      {
        id: 'lviv',
        name: 'Львівська область',
        status: 'safe' as const,
        threatLevel: ThreatLevel.LOW,
        hasActiveAlert: false,
        cities: [
          { id: 'lviv-city', name: 'Львів', latitude: 49.8397, longitude: 24.0297, population: 717803, isRegionalCenter: true },
          { id: 'drohobych', name: 'Дрогобич', latitude: 49.3498, longitude: 23.4932, population: 74610, isRegionalCenter: false },
          { id: 'chervonograd', name: 'Червоноград', latitude: 50.3914, longitude: 24.2350, population: 66384, isRegionalCenter: false },
          { id: 'stryi', name: 'Стрий', latitude: 49.2626, longitude: 23.8603, population: 59082, isRegionalCenter: false },
          { id: 'sambir', name: 'Самбір', latitude: 49.5181, longitude: 23.2031, population: 34681, isRegionalCenter: false },
          { id: 'truskavets', name: 'Трускавець', latitude: 49.2781, longitude: 23.5067, population: 28500, isRegionalCenter: false },
          { id: 'boryslav', name: 'Борислав', latitude: 49.2878, longitude: 23.4264, population: 33500, isRegionalCenter: false },
          { id: 'morshyn', name: 'Моршин', latitude: 49.2431, longitude: 23.8711, population: 6500, isRegionalCenter: false },
          { id: 'stebnyk', name: 'Стебник', latitude: 49.3050, longitude: 23.5611, population: 21000, isRegionalCenter: false }
        ]
      },
      {
        id: 'odesa',
        name: 'Одеська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.MEDIUM,
        hasActiveAlert: false,
        cities: [
          { id: 'odesa-city', name: 'Одеса', latitude: 46.4825, longitude: 30.7233, population: 1017699, isRegionalCenter: true },
          { id: 'izmail', name: 'Ізмаїл', latitude: 45.3489, longitude: 28.8401, population: 70731, isRegionalCenter: false },
          { id: 'chornomorsk', name: 'Чорноморськ', latitude: 46.2969, longitude: 30.6569, population: 58781, isRegionalCenter: false },
          { id: 'bilhorod-dnistrovskyi', name: 'Білгород-Дністровський', latitude: 46.2034, longitude: 30.3497, population: 47951, isRegionalCenter: false },
          { id: 'kotovsk', name: 'Подільськ', latitude: 47.7500, longitude: 29.5333, population: 40000, isRegionalCenter: false },
          { id: 'yuzhnoukrainsk', name: 'Южноукраїнськ', latitude: 47.8167, longitude: 31.1833, population: 32500, isRegionalCenter: false },
          { id: 'ochakiv', name: 'Очаків', latitude: 46.6139, longitude: 31.5500, population: 13500, isRegionalCenter: false },
          { id: 'kiliya', name: 'Кілія', latitude: 45.4500, longitude: 29.2667, population: 21000, isRegionalCenter: false },
          { id: 'reni', name: 'Рені', latitude: 45.4508, longitude: 28.2775, population: 18500, isRegionalCenter: false }
        ]
      },
      {
        id: 'zaporizhzhia',
        name: 'Запорізька область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.HIGH,
        hasActiveAlert: true,
        cities: [
          { id: 'zaporizhzhia-city', name: 'Запоріжжя', latitude: 47.8388, longitude: 35.1396, population: 722713, isRegionalCenter: true },
          { id: 'melitopol', name: 'Мелітополь', latitude: 46.8413, longitude: 35.3659, population: 150768, isRegionalCenter: false },
          { id: 'berdiansk', name: 'Бердянськ', latitude: 46.7565, longitude: 36.7982, population: 107928, isRegionalCenter: false },
          { id: 'enerhodar', name: 'Енергодар', latitude: 47.4985, longitude: 34.6564, population: 52887, isRegionalCenter: false },
          { id: 'tokmak', name: 'Токмак', latitude: 47.2547, longitude: 35.7069, population: 30132, isRegionalCenter: false },
          { id: 'vasylivka', name: 'Василівка', latitude: 47.4333, longitude: 35.2833, population: 17000, isRegionalCenter: false },
          { id: 'orikhiv', name: 'Оріхів', latitude: 47.5667, longitude: 35.8167, population: 14500, isRegionalCenter: false },
          { id: 'polohy', name: 'Пологи', latitude: 47.0833, longitude: 36.2833, population: 18500, isRegionalCenter: false },
          { id: 'hulyaypole', name: 'Гуляйполе', latitude: 47.6603, longitude: 36.2667, population: 12500, isRegionalCenter: false }
        ]
      },
      {
        id: 'dnipropetrovsk',
        name: 'Дніпропетровська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.MEDIUM,
        hasActiveAlert: false,
        cities: [
          { id: 'dnipro', name: 'Дніпро', latitude: 48.4647, longitude: 35.0462, population: 980948, isRegionalCenter: true },
          { id: 'kryvyi-rih', name: 'Кривий Ріг', latitude: 47.9077, longitude: 33.3913, population: 612750, isRegionalCenter: false },
          { id: 'kamianske', name: 'Кам\'янське', latitude: 48.5132, longitude: 34.6043, population: 229794, isRegionalCenter: false },
          { id: 'nikopol', name: 'Нікополь', latitude: 47.5708, longitude: 34.3970, population: 107464, isRegionalCenter: false },
          { id: 'pavlohrad', name: 'Павлоград', latitude: 48.5333, longitude: 35.8667, population: 106000, isRegionalCenter: false },
          { id: 'novomoskovsk', name: 'Новомосковськ', latitude: 48.6333, longitude: 35.2500, population: 70000, isRegionalCenter: false },
          { id: 'pershotravensk', name: 'Першотравенськ', latitude: 48.3333, longitude: 36.4000, population: 27000, isRegionalCenter: false },
          { id: 'ternivka', name: 'Тернівка', latitude: 48.5333, longitude: 36.0833, population: 28000, isRegionalCenter: false },
          { id: 'synelnykove', name: 'Синельникове', latitude: 48.3333, longitude: 35.5167, population: 30500, isRegionalCenter: false }
        ]
      },
      {
        id: 'vinnytsia',
        name: 'Вінницька область',
        status: 'safe' as const,
        threatLevel: ThreatLevel.LOW,
        hasActiveAlert: false,
        cities: [
          { id: 'vinnytsia-city', name: 'Вінниця', latitude: 49.2331, longitude: 28.4682, population: 370601, isRegionalCenter: true },
          { id: 'khmilnyk', name: 'Хмільник', latitude: 49.5500, longitude: 27.9500, population: 27000, isRegionalCenter: false },
          { id: 'zhmerynka', name: 'Жмеринка', latitude: 49.0372, longitude: 28.1092, population: 35000, isRegionalCenter: false },
          { id: 'mohyliv-podilskyi', name: 'Могилів-Подільський', latitude: 48.4444, longitude: 27.7986, population: 30000, isRegionalCenter: false },
          { id: 'ladyzhyn', name: 'Ладижин', latitude: 48.6833, longitude: 29.2500, population: 23000, isRegionalCenter: false },
          { id: 'koziatyn', name: 'Козятин', latitude: 49.7167, longitude: 28.8333, population: 22000, isRegionalCenter: false },
          { id: 'kalynivka', name: 'Калинівка', latitude: 49.4500, longitude: 28.5167, population: 18500, isRegionalCenter: false },
          { id: 'tulchyn', name: 'Тульчин', latitude: 48.6833, longitude: 28.8500, population: 15500, isRegionalCenter: false },
          { id: 'bershad', name: 'Бершадь', latitude: 48.3667, longitude: 29.5167, population: 12500, isRegionalCenter: false }
        ]
      },
      {
        id: 'poltava',
        name: 'Полтавська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.MEDIUM,
        hasActiveAlert: false,
        cities: [
          { id: 'poltava-city', name: 'Полтава', latitude: 49.5667, longitude: 34.5500, population: 279593, isRegionalCenter: true },
          { id: 'kremenchuk', name: 'Кременчук', latitude: 49.0833, longitude: 33.4167, population: 217000, isRegionalCenter: false },
          { id: 'komsomolsk', name: 'Горішні Плавні', latitude: 49.0167, longitude: 33.6167, population: 50000, isRegionalCenter: false },
          { id: 'myrhorod', name: 'Миргород', latitude: 49.9667, longitude: 33.6167, population: 39000, isRegionalCenter: false },
          { id: 'lubny', name: 'Лубни', latitude: 50.0167, longitude: 33.0000, population: 45000, isRegionalCenter: false },
          { id: 'hadiach', name: 'Гадяч', latitude: 50.3833, longitude: 33.9833, population: 23000, isRegionalCenter: false },
          { id: 'pyriatyn', name: 'Прилуки', latitude: 50.5833, longitude: 32.3833, population: 52000, isRegionalCenter: false },
          { id: 'zinkiv', name: 'Зіньків', latitude: 50.0667, longitude: 34.3833, population: 9500, isRegionalCenter: false },
          { id: 'karlivka', name: 'Карлівка', latitude: 49.2167, longitude: 34.0667, population: 17000, isRegionalCenter: false }
        ]
      },
      {
        id: 'cherkasy',
        name: 'Черкаська область',
        status: 'safe' as const,
        threatLevel: ThreatLevel.LOW,
        hasActiveAlert: false,
        cities: [
          { id: 'cherkasy-city', name: 'Черкаси', latitude: 49.4444, longitude: 32.0597, population: 269836, isRegionalCenter: true },
          { id: 'uman', name: 'Умань', latitude: 48.7500, longitude: 30.2167, population: 83000, isRegionalCenter: false },
          { id: 'smila', name: 'Сміла', latitude: 49.2167, longitude: 31.8833, population: 65000, isRegionalCenter: false },
          { id: 'zolotonosha', name: 'Золотоноша', latitude: 49.6667, longitude: 32.0333, population: 27000, isRegionalCenter: false },
          { id: 'chyhyryn', name: 'Чигирин', latitude: 49.0833, longitude: 32.6667, population: 9000, isRegionalCenter: false },
          { id: 'kaniv', name: 'Канів', latitude: 49.7500, longitude: 31.4667, population: 24000, isRegionalCenter: false },
          { id: 'korsun-shevchenkivskyi', name: 'Корсунь-Шевченківський', latitude: 49.4167, longitude: 31.2667, population: 18000, isRegionalCenter: false },
          { id: 'monastyryshche', name: 'Монастирище', latitude: 49.8000, longitude: 29.9500, population: 11000, isRegionalCenter: false },
          { id: 'talne', name: 'Тальне', latitude: 49.1833, longitude: 30.6667, population: 14500, isRegionalCenter: false }
        ]
      },
      {
        id: 'chernihiv',
        name: 'Чернігівська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.HIGH,
        hasActiveAlert: false,
        cities: [
          { id: 'chernihiv-city', name: 'Чернігів', latitude: 51.4982, longitude: 31.2893, population: 286899, isRegionalCenter: true },
          { id: 'nizhyn', name: 'Ніжин', latitude: 51.0333, longitude: 31.8833, population: 67000, isRegionalCenter: false },
          { id: 'pryluky', name: 'Прилуки', latitude: 50.5833, longitude: 32.3833, population: 52000, isRegionalCenter: false },
          { id: 'kozelets', name: 'Козелець', latitude: 51.0167, longitude: 31.2000, population: 8000, isRegionalCenter: false },
          { id: 'bobrovytsia', name: 'Бобровиця', latitude: 50.9167, longitude: 31.0833, population: 12500, isRegionalCenter: false },
          { id: 'novhorod-siverskyi', name: 'Новгород-Сіверський', latitude: 51.9833, longitude: 33.2667, population: 12500, isRegionalCenter: false },
          { id: 'bakhmach', name: 'Бахмач', latitude: 51.1833, longitude: 32.8167, population: 17000, isRegionalCenter: false },
          { id: 'mena', name: 'Мена', latitude: 51.5167, longitude: 32.2167, population: 11000, isRegionalCenter: false },
          { id: 'ichnia', name: 'Ічня', latitude: 50.8500, longitude: 32.4167, population: 12000, isRegionalCenter: false }
        ]
      },
      {
        id: 'sumy',
        name: 'Сумська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.HIGH,
        hasActiveAlert: false,
        cities: [
          { id: 'sumy-city', name: 'Суми', latitude: 50.9216, longitude: 34.7806, population: 259660, isRegionalCenter: true },
          { id: 'konotop', name: 'Конотоп', latitude: 51.2167, longitude: 33.2000, population: 84000, isRegionalCenter: false },
          { id: 'shostka', name: 'Шостка', latitude: 51.8667, longitude: 33.4667, population: 73000, isRegionalCenter: false },
          { id: 'okhtyrka', name: 'Охтирка', latitude: 50.3000, longitude: 34.9000, population: 48000, isRegionalCenter: false },
          { id: 'romny', name: 'Ромни', latitude: 50.7500, longitude: 33.4667, population: 38000, isRegionalCenter: false },
          { id: 'hlukhiv', name: 'Глухів', latitude: 51.6833, longitude: 33.9167, population: 33000, isRegionalCenter: false },
          { id: 'lebedyn', name: 'Лебедин', latitude: 50.5833, longitude: 34.4833, population: 25000, isRegionalCenter: false },
          { id: 'trostianets', name: 'Тростянець', latitude: 50.4833, longitude: 34.9667, population: 20000, isRegionalCenter: false },
          { id: 'putyvl', name: 'Путивль', latitude: 51.3333, longitude: 33.8667, population: 15500, isRegionalCenter: false }
        ]
      },
      {
        id: 'kherson',
        name: 'Херсонська область',
        status: 'danger' as const,
        threatLevel: ThreatLevel.CRITICAL,
        hasActiveAlert: true,
        cities: [
          { id: 'kherson-city', name: 'Херсон', latitude: 46.6558, longitude: 32.6178, population: 283649, isRegionalCenter: true },
          { id: 'nova-kakhovka', name: 'Нова Каховка', latitude: 46.7544, longitude: 33.3522, population: 45000, isRegionalCenter: false },
          { id: 'kakhovka', name: 'Каховка', latitude: 46.8167, longitude: 33.4833, population: 35000, isRegionalCenter: false },
          { id: 'skadovsk', name: 'Скадовськ', latitude: 46.1167, longitude: 32.9000, population: 17000, isRegionalCenter: false },
          { id: 'henichesk', name: 'Генічеськ', latitude: 46.1736, longitude: 34.8078, population: 20000, isRegionalCenter: false },
          { id: 'oleshky', name: 'Олешки', latitude: 46.6167, longitude: 32.7000, population: 24000, isRegionalCenter: false },
          { id: 'beryslaw', name: 'Бериславь', latitude: 46.8333, longitude: 33.4167, population: 12000, isRegionalCenter: false },
          { id: 'chaplynka', name: 'Чаплинка', latitude: 46.3833, longitude: 33.5333, population: 10000, isRegionalCenter: false },
          { id: 'tavriisk', name: 'Таврійськ', latitude: 46.6833, longitude: 33.8333, population: 11000, isRegionalCenter: false }
        ]
      },
      {
        id: 'mykolaiv',
        name: 'Миколаївська область',
        status: 'alert' as const,
        threatLevel: ThreatLevel.HIGH,
        hasActiveAlert: false,
        cities: [
          { id: 'mykolaiv-city', name: 'Миколаїв', latitude: 46.9750, longitude: 31.9946, population: 476101, isRegionalCenter: true },
          { id: 'pervomaysk', name: 'Первомайськ', latitude: 48.0500, longitude: 30.8500, population: 60000, isRegionalCenter: false },
          { id: 'voznesensk', name: 'Вознесенськ', latitude: 47.5667, longitude: 31.3333, population: 35000, isRegionalCenter: false },
          { id: 'bashtanka', name: 'Баштанка', latitude: 47.4000, longitude: 32.4833, population: 13000, isRegionalCenter: false },
          { id: 'snihurivka', name: 'Снігурівка', latitude: 46.7833, longitude: 32.8000, population: 12000, isRegionalCenter: false },
          { id: 'arbuzynka', name: 'Арбузинка', latitude: 47.9167, longitude: 30.8500, population: 8500, isRegionalCenter: false },
          { id: 'nova-odesa', name: 'Нова Одеса', latitude: 47.3000, longitude: 31.7833, population: 11500, isRegionalCenter: false },
          { id: 'ochakiv-mk', name: 'Очаків', latitude: 46.6139, longitude: 31.5500, population: 13500, isRegionalCenter: false },
          { id: 'berezanka', name: 'Березанка', latitude: 47.3167, longitude: 32.3000, population: 9500, isRegionalCenter: false }
        ]
      }
    ];

    regionsData.forEach(region => {
      this.regions.set(region.id, {
        ...region,
        lastUpdated: new Date().toISOString()
      });
    });

    console.log(`✅ Ініціалізовано ${this.regions.size} регіонів з ${regionsData.reduce((sum, r) => sum + r.cities.length, 0)} містами`);
    console.log(`🏙️  Регіони: ${regionsData.map(r => r.name).join(', ')}`);
  }

  private startDroneSimulation() {
    // Симуляція дронів і ракет для демонстрації - reduce frequency to prevent console spam
    setInterval(() => {
      this.updateDronePositions();
      this.generateNewThreats();
      this.cleanupExpiredThreats(); // 🧹 Прибирання старих загроз
    }, 15000); // Reduced from 5 to 15 seconds
    
    // 📡 Додатковий цикл для більш частого оновлення критичних загроз
    setInterval(() => {
      this.updateCriticalThreatsRealtime();
    }, 10000); // Reduced from 2 to 10 seconds for critical threats
  }

  private updateDronePositions() {
    this.activeDrones.forEach((drone, id) => {
      // Оновлення позиції на основі швидкості та напрямку
      const speedMs = drone.speed / 3600; // конвертуємо км/г в м/с
      const timeStep = 5; // 5 секунд
      
      const deltaLat = (speedMs * timeStep * Math.cos(drone.heading * Math.PI / 180)) / 111000;
      const deltaLng = (speedMs * timeStep * Math.sin(drone.heading * Math.PI / 180)) / (111000 * Math.cos(drone.latitude * Math.PI / 180));
      
      drone.latitude += deltaLat;
      drone.longitude += deltaLng;
      
      // Оновлення прогнозованого шляху
      this.updatePredictedPath(drone);
      
      // Видалення дронів, які вилетіли за межі України
      if (drone.latitude < 44.3 || drone.latitude > 52.4 || drone.longitude < 22.1 || drone.longitude > 40.2) {
        this.activeDrones.delete(id);
      }
    });
    
    // 🚨 АВТОМАТИЧНЕ ОНОВЛЕННЯ РЕГІОНАЛЬНИХ ТРИВОГ
    this.updateRegionalAlertsAutomatically();
  }

  private updatePredictedPath(drone: DroneData) {
    const predictions = [];
    let currentLat = drone.latitude;
    let currentLng = drone.longitude;
    let currentHeading = drone.heading;
    const speedMs = drone.speed / 3600;
    
    // Факторі середовища для реалістичності
    const windFactor = (Math.random() - 0.5) * 0.1; // вплив вітру ±10%
    const effectiveSpeed = speedMs * (1 + windFactor);
    
    // Прогнозуємо на 45 хвилин вперед з більшою деталізацією
    for (let i = 1; i <= 45; i++) {
      const timeStep = i * 60; // кожна хвилина
      
      // Симуляція можливих змін курсу (особливо для дронів)
      if (drone.type === 'drone' && i % 5 === 0 && Math.random() < 0.3) {
        // 30% шанс зміни курсу кожні 5 хвилин для дронів
        currentHeading += (Math.random() - 0.5) * 30; // ±15°
        currentHeading = (currentHeading + 360) % 360; // нормалізація
      }
      
      // Зменшення швидкості для дронів через витрати палива
      let timeAdjustedSpeed = effectiveSpeed;
      if (drone.type === 'drone' && i > 20) {
        timeAdjustedSpeed *= Math.max(0.7, 1 - (i - 20) * 0.01); // поступове зниження швидкості
      }
      
      const deltaLat = (timeAdjustedSpeed * timeStep * Math.cos(currentHeading * Math.PI / 180)) / 111000;
      const deltaLng = (timeAdjustedSpeed * timeStep * Math.sin(currentHeading * Math.PI / 180)) / (111000 * Math.cos(currentLat * Math.PI / 180));
      
      const newLat = drone.latitude + deltaLat;
      const newLng = drone.longitude + deltaLng;
      
      predictions.push({
        lat: newLat,
        lng: newLng,
        time: Date.now() + (timeStep * 1000),
        heading: currentHeading,
        speed: timeAdjustedSpeed * 3600, // назад в км/г
        confidence: Math.max(0.3, 1 - (i * 0.015)) // зниження впевненості з часом
      });
    }
    
    drone.predictedPath = predictions;
    
    // Покращене визначення потенційної цілі
    this.calculatePotentialTargetAdvanced(drone);
  }

  private calculatePotentialTarget(drone: DroneData) {
    const targetCandidates: { city: string; distance: number; timeToTarget: number }[] = [];
    
    this.regions.forEach(region => {
      region.cities.forEach(city => {
        const distance = this.calculateDistance(
          drone.latitude, drone.longitude,
          city.latitude, city.longitude
        );
        
        // Перевіряємо, чи дрон рухається в напрямку міста
        const bearing = this.calculateBearing(
          drone.latitude, drone.longitude,
          city.latitude, city.longitude
        );
        
        const angleDiff = Math.abs(bearing - drone.heading);
        const normalizedAngleDiff = Math.min(angleDiff, 360 - angleDiff);
        
        if (normalizedAngleDiff < 45 && distance < 200) { // В радіусі 200км і напрямок співпадає
          const timeToTarget = (distance * 1000) / (drone.speed / 3.6); // секунди
          targetCandidates.push({
            city: city.name,
            distance,
            timeToTarget
          });
        }
      });
    });
    
    if (targetCandidates.length > 0) {
      const closest = targetCandidates.reduce((prev, curr) => 
        prev.distance < curr.distance ? prev : curr
      );
      drone.estimatedTarget = closest.city;
      drone.timeToTarget = closest.timeToTarget;
    }
  }
  
  // Розширене визначення цілей з урахуванням пріоритетів
  private calculatePotentialTargetAdvanced(drone: DroneData) {
    const targetCandidates: { 
      city: string; 
      distance: number; 
      timeToTarget: number;
      priority: number;
      population: number;
      isRegionalCenter: boolean;
      region: string;
    }[] = [];
    
    this.regions.forEach(region => {
      region.cities.forEach(city => {
        const distance = this.calculateDistance(
          drone.latitude, drone.longitude,
          city.latitude, city.longitude
        );
        
        // Перевіряємо траєкторію з урахуванням прогнозованого шляху
        let isOnTrajectory = false;
        let minDistanceToPath = Infinity;
        
        // Перевіряємо кожну точку прогнозованого шляху
        drone.predictedPath.slice(0, 30).forEach(pathPoint => {
          const distanceToPath = this.calculateDistance(
            pathPoint.lat, pathPoint.lng,
            city.latitude, city.longitude
          );
          if (distanceToPath < minDistanceToPath) {
            minDistanceToPath = distanceToPath;
          }
        });
        
        // Ціль вважається потенційною, якщо прогнозований шлях проходить в радіусі 50км
        if (minDistanceToPath < 50 && distance < 300) {
          // Розрахунок пріоритету цілі
          let priority = 1;
          
          // Пріоритет за розміром населення
          if (city.population > 500000) priority += 5;        // Мегаполіси
          else if (city.population > 200000) priority += 3;   // Великі міста
          else if (city.population > 50000) priority += 2;    // Середні міста
          else priority += 1;                                 // Малі міста
          
          // Додатковий пріоритет для регіональних центрів
          if (city.isRegionalCenter) priority += 3;
          
          // Пріоритет за стратегічною важливістю
          const strategicCities = ['Київ', 'Харків', 'Одеса', 'Дніпро', 'Львів', 'Запоріжжя'];
          if (strategicCities.includes(city.name)) priority += 4;
          
          // Зменшення пріоритету для окупованих/пошкоджених міст
          if (['Донецьк', 'Маріуполь', 'Макіївка', 'Горлівка'].includes(city.name)) {
            priority = Math.max(1, priority - 3);
          }
          
          // Розрахунок часу до цілі з урахуванням траєкторії
          const effectiveDistance = Math.min(distance, minDistanceToPath);
          const timeToTarget = (effectiveDistance * 1000) / (drone.speed / 3.6);
          
          targetCandidates.push({
            city: city.name,
            distance: effectiveDistance,
            timeToTarget,
            priority,
            population: city.population,
            isRegionalCenter: city.isRegionalCenter,
            region: region.name
          });
        }
      });
    });
    
    if (targetCandidates.length > 0) {
      // Сортування за пріоритетом та відстанню
      targetCandidates.sort((a, b) => {
        const priorityDiff = b.priority - a.priority;
        if (priorityDiff !== 0) return priorityDiff;
        return a.distance - b.distance; // При однаковому пріоритеті - ближча ціль
      });
      
      const mostLikelyTarget = targetCandidates[0];
      drone.estimatedTarget = mostLikelyTarget.city;
      drone.timeToTarget = mostLikelyTarget.timeToTarget;
      
      // Додаємо додаткову інформацію про ціль (можна використовувати в AI аналізі)
      (drone as any).targetInfo = {
        population: mostLikelyTarget.population,
        isRegionalCenter: mostLikelyTarget.isRegionalCenter,
        priority: mostLikelyTarget.priority,
        region: mostLikelyTarget.region,
        alternativeTargets: targetCandidates.slice(1, 3).map(t => t.city) // 2 альтернативні цілі
      };
    }
  }

  private generateNewThreats() {
    // Більш реалістична генерація загроз з урахуванням часу доби та ситуації
    const currentHour = new Date().getHours();
    const isNightTime = currentHour >= 22 || currentHour <= 6;
    const isDayTime = currentHour >= 6 && currentHour <= 18;
    
    // Базова ймовірність генерації загроз
    let baseChance = 0.25;
    if (isNightTime) baseChance *= 1.5; // Більше атак вночі
    if (currentHour >= 6 && currentHour <= 9) baseChance *= 1.3; // Ранкові атаки
    
    // Адаптивна максимальна кількість загроз
    const maxDrones = Math.min(12, 6 + Math.floor(Array.from(this.regions.values()).filter(r => 
      r.threatLevel === ThreatLevel.HIGH || r.threatLevel === ThreatLevel.CRITICAL
    ).length / 2));
    
    if (Math.random() < baseChance && this.activeDrones.size < maxDrones) {
      const droneTypes = ['drone', 'missile', 'aircraft'] as const;
      const threatLevels = ['low', 'medium', 'high', 'critical'] as const;
      
      // Більш реалістичні точки входу загроз
      const entryPoints = [
        // Східний кордон (Росія) - найвища активність
        { lat: 49.5, lng: 40.1, heading: 270, weight: 4, source: 'east' },
        { lat: 50.2, lng: 39.8, heading: 260, weight: 3, source: 'east' },
        { lat: 48.8, lng: 40.2, heading: 280, weight: 3, source: 'east' },
        
        // Північний кордон (Білорусь) - середня активність
        { lat: 51.8, lng: 31.5, heading: 180, weight: 2, source: 'north' },
        { lat: 52.1, lng: 33.2, heading: 200, weight: 2, source: 'north' },
        
        // Південний кордон (Чорне море) - дронові атаки
        { lat: 45.8, lng: 32.5, heading: 0, weight: 2, source: 'south' },
        { lat: 46.2, lng: 35.1, heading: 15, weight: 1, source: 'south' },
        
        // Західний кордон - рідкісні випадки помилкових тривог
        { lat: 50.2, lng: 22.5, heading: 90, weight: 0.3, source: 'west' }
      ];
      
      // Вибір точки входу на основі вагових коефіцієнтів
      const totalWeight = entryPoints.reduce((sum, ep) => sum + ep.weight, 0);
      let random = Math.random() * totalWeight;
      let selectedEntry = entryPoints[0];
      
      for (const entry of entryPoints) {
        random -= entry.weight;
        if (random <= 0) {
          selectedEntry = entry;
          break;
        }
      }
      
      // Вибір типу загрози залежно від джерела
      let droneType: 'drone' | 'missile' | 'aircraft';
      let threatLevel: 'low' | 'medium' | 'high' | 'critical';
      let speed: number;
      let altitude: number;
      
      if (selectedEntry.source === 'east') {
        // З Росії: переважно ракети та літаки
        const eastTypes = Math.random() < 0.4 ? 'missile' : Math.random() < 0.7 ? 'aircraft' : 'drone';
        droneType = eastTypes;
        threatLevel = Math.random() < 0.6 ? 'high' : Math.random() < 0.8 ? 'critical' : 'medium';
        speed = droneType === 'missile' ? 800 + Math.random() * 400 : // Ракети: 800-1200 км/г
                droneType === 'aircraft' ? 600 + Math.random() * 300 : // Літаки: 600-900 км/г  
                200 + Math.random() * 200; // Дрони: 200-400 км/г
        altitude = droneType === 'missile' ? 15000 + Math.random() * 25000 : // Ракети: 15-40км
                   droneType === 'aircraft' ? 8000 + Math.random() * 7000 : // Літаки: 8-15км
                   500 + Math.random() * 3000; // Дрони: 0.5-3.5км
      } else if (selectedEntry.source === 'south') {
        // З моря: переважно дрони
        droneType = Math.random() < 0.8 ? 'drone' : 'missile';
        threatLevel = Math.random() < 0.4 ? 'medium' : Math.random() < 0.7 ? 'high' : 'low';
        speed = droneType === 'drone' ? 150 + Math.random() * 150 : 600 + Math.random() * 200;
        altitude = droneType === 'drone' ? 200 + Math.random() * 1500 : 5000 + Math.random() * 15000;
      } else {
        // Інші джерела: змішані типи
        droneType = droneTypes[Math.floor(Math.random() * droneTypes.length)];
        threatLevel = threatLevels[Math.floor(Math.random() * threatLevels.length)];
        speed = 200 + Math.random() * 600;
        altitude = 1000 + Math.random() * 9000;
      }
      
      const newDrone: DroneData = {
        id: `threat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: droneType,
        latitude: selectedEntry.lat + (Math.random() - 0.5) * 1,
        longitude: selectedEntry.lng + (Math.random() - 0.5) * 1,
        altitude,
        heading: selectedEntry.heading + (Math.random() - 0.5) * 30, // ±15°
        speed,
        detectedAt: new Date().toISOString(),
        predictedPath: [],
        threatLevel
      };
      
      // Додаємо метадані про джерело (для аналітики)
      (newDrone as any).sourceInfo = {
        entryPoint: selectedEntry.source,
        detectionConfidence: Math.random() * 0.3 + 0.7, // 70-100% впевненості
        estimatedOrigin: selectedEntry.source === 'east' ? 'Російська Федерація' :
                        selectedEntry.source === 'north' ? 'Республіка Білорусь' :
                        selectedEntry.source === 'south' ? 'Чорне море' : 'Невідомо'
      };
      
      this.activeDrones.set(newDrone.id, newDrone);
      this.updatePredictedPath(newDrone);
    }
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Радіус Землі в км
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    
    const bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  }

  getAllRegions(): RegionData[] {
    return Array.from(this.regions.values());
  }

  getRegionById(id: string): RegionData | undefined {
    return this.regions.get(id);
  }

  getRegionsByThreatLevel(threatLevel: ThreatLevel): RegionData[] {
    return Array.from(this.regions.values()).filter(region => region.threatLevel === threatLevel);
  }

  updateRegionThreat(regionId: string, threatLevel: ThreatLevel, hasActiveAlert: boolean = false): boolean {
    const region = this.regions.get(regionId);
    if (!region) return false;

    region.threatLevel = threatLevel;
    region.hasActiveAlert = hasActiveAlert;
    region.status = hasActiveAlert ? 'danger' : (threatLevel === ThreatLevel.HIGH || threatLevel === ThreatLevel.CRITICAL) ? 'alert' : 'safe';
    region.lastUpdated = new Date().toISOString();
    
    return true;
  }

  getActiveDrones(): DroneData[] {
    return Array.from(this.activeDrones.values());
  }

  getDroneById(id: string): DroneData | undefined {
    return this.activeDrones.get(id);
  }

  // Розширений безкоштовний AI аналіз загроз
  analyzeThreatsWithAI(): any {
    const regions = this.getAllRegions();
    const drones = this.getActiveDrones();
    const now = new Date();
    
    // Розрахунок загального рівня загрози
    const threatScore = this.calculateOverallThreatScore(regions, drones);
    const threatLevel = this.getThreatLevelFromScore(threatScore);
    
    // Аналіз швидкості зміни ситуації
    const situationDynamics = this.analyzeSituationDynamics(drones);
    
    // Прогноз на найближчі 30 хвилин
    const forecast = this.generateThreatForecast(drones, regions);
    
    // Аналіз ефективності ППО
    const airDefenseAnalysis = this.analyzeAirDefenseEffectiveness(regions, drones);
    
    const analysis = {
      timestamp: now.toISOString(),
      overallThreatLevel: threatLevel,
      threatScore: Math.round(threatScore * 100) / 100,
      situationDynamics,
      totalRegions: regions.length,
      regionsWithThreats: regions.filter(r => r.threatLevel !== ThreatLevel.LOW).length,
      activeDrones: drones.length,
      
      threatBreakdown: {
        critical: drones.filter(d => d.threatLevel === 'critical').length,
        high: drones.filter(d => d.threatLevel === 'high').length,
        medium: drones.filter(d => d.threatLevel === 'medium').length,
        low: drones.filter(d => d.threatLevel === 'low').length
      },
      
      typeBreakdown: {
        missiles: drones.filter(d => d.type === 'missile').length,
        drones: drones.filter(d => d.type === 'drone').length,
        aircraft: drones.filter(d => d.type === 'aircraft').length
      },
      
      estimatedImpactTime: drones.filter(d => d.timeToTarget).length > 0 
        ? Math.min(...drones.filter(d => d.timeToTarget).map(d => d.timeToTarget!))
        : null,
        
      mostThreatenedRegions: this.getMostThreatenedRegions(regions, drones),
      
      forecast,
      airDefenseAnalysis,
      recommendations: this.generateAIRecommendations(regions, drones),
      
      threatVectors: drones.map(drone => ({
        id: drone.id,
        type: drone.type,
        currentPosition: { lat: drone.latitude, lng: drone.longitude },
        vector: { heading: drone.heading, speed: drone.speed, altitude: drone.altitude },
        estimatedTarget: drone.estimatedTarget,
        timeToTarget: drone.timeToTarget,
        threatLevel: drone.threatLevel,
        predictedPath: drone.predictedPath.slice(0, 5), // Перші 5 точок прогнозу
        riskAssessment: this.assessThreatRisk(drone)
      }))
    };
    
    return analysis;
  }

  private generateAIRecommendations(regions: RegionData[], drones: DroneData[]): string[] {
    const recommendations = [];
    const currentHour = new Date().getHours();
    
    // Аналіз кількості загроз
    if (drones.length > 8) {
      recommendations.push("🔴 КРИТИЧНО: Виявлено масштабну атаку - більше 8 повітряних цілей одночасно");
    } else if (drones.length > 5) {
      recommendations.push("🟠 ВИСОКИЙ РИЗИК: Активно відстежується більше 5 повітряних цілей");
    } else if (drones.length > 2) {
      recommendations.push("🟡 ПІДВИЩЕНА УВАГА: Виявлено декілька повітряних загроз");
    }
    
    // Аналіз критичних загроз
    const criticalDrones = drones.filter(d => d.threatLevel === 'critical');
    if (criticalDrones.length > 0) {
      const criticalTargets = criticalDrones.filter(d => d.estimatedTarget).map(d => d.estimatedTarget).join(', ');
      recommendations.push(`⚠️ КРИТИЧНА ЗАГРОЗА: ${criticalDrones.length} об'єктів найвищого ризику${criticalTargets ? ` (напрямок: ${criticalTargets})` : ''}`);
    }
    
    // Аналіз загроз за часом до цілі
    const immediateThreats = drones.filter(d => d.estimatedTarget && d.timeToTarget && d.timeToTarget < 300); // 5 хвилин
    const nearThreats = drones.filter(d => d.estimatedTarget && d.timeToTarget && d.timeToTarget < 600 && d.timeToTarget >= 300); // 5-10 хвилин
    
    if (immediateThreats.length > 0) {
      const targets = immediateThreats.map(d => `${d.estimatedTarget} (${Math.round(d.timeToTarget! / 60)}хв)`).join(', ');
      recommendations.push(`🚨 ТЕРМІНОВА ЕВАКУАЦІЯ: ${targets}`);
    }
    
    if (nearThreats.length > 0) {
      const targets = nearThreats.map(d => `${d.estimatedTarget} (${Math.round(d.timeToTarget! / 60)}хв)`).join(', ');
      recommendations.push(`⏰ ГОТОВНІСТЬ ДО ЕВАКУАЦІЇ: ${targets}`);
    }
    
    // Аналіз регіональних загроз
    const criticalRegions = regions.filter(r => r.threatLevel === ThreatLevel.CRITICAL && r.hasActiveAlert);
    const highThreatRegions = regions.filter(r => r.threatLevel === ThreatLevel.HIGH || r.threatLevel === ThreatLevel.CRITICAL);
    
    if (criticalRegions.length > 0) {
      recommendations.push(`🔥 АКТИВНІ БОЙОВІ ДІЇ: ${criticalRegions.map(r => r.name).join(', ')}`);
    }
    
    if (highThreatRegions.length > 4) {
      recommendations.push("📡 РЕКОМЕНДАЦІЯ: Активувати національну систему ППО");
    } else if (highThreatRegions.length > 2) {
      recommendations.push("🛡️ РЕКОМЕНДАЦІЯ: Підвищити готовність регіональних систем ППО");
    }
    
    // Аналіз типів загроз
    const missileCount = drones.filter(d => d.type === 'missile').length;
    const droneCount = drones.filter(d => d.type === 'drone').length;
    const aircraftCount = drones.filter(d => d.type === 'aircraft').length;
    
    if (missileCount > 0) {
      recommendations.push(`🚀 БАЛІСТИЧНІ ЗАГРОЗИ: ${missileCount} ракет(и) - час на реагування обмежений`);
    }
    if (droneCount > 3) {
      recommendations.push(`🛸 МАСОВИЙ НАПАД ДРОНІВ: ${droneCount} БПЛА - можлива координована атака`);
    }
    if (aircraftCount > 0) {
      recommendations.push(`✈️ ПОВІТРЯНІ ЦІЛІ: ${aircraftCount} літак(ів) - високошвидкісні загрози`);
    }
    
    // Аналіз за часом доби
    if (currentHour >= 22 || currentHour <= 6) {
      if (drones.length > 0) {
        recommendations.push("🌙 НІЧНА АТАКА: Підвищена небезпека через обмежену видимість");
      }
    } else if (currentHour >= 6 && currentHour <= 9) {
      if (drones.length > 0) {
        recommendations.push("🌅 РАНКОВА АТАКА: Можливі атаки на інфраструктуру");
      }
    }
    
    // Аналіз швидкості та висоти
    const highSpeedThreats = drones.filter(d => d.speed > 500).length;
    const lowAltitudeThreats = drones.filter(d => d.altitude < 2000).length;
    
    if (highSpeedThreats > 0) {
      recommendations.push(`⚡ ВИСОКОШВИДКІСНІ ЦІЛІ: ${highSpeedThreats} об'єктів з швидкістю >500 км/г`);
    }
    if (lowAltitudeThreats > 0) {
      recommendations.push(`🔻 НИЗЬКОЛІТАЮЧІ ЦІЛІ: ${lowAltitudeThreats} об'єктів на висоті <2км (складні для виявлення)`);
    }
    
    // Прогноз тенденцій
    const recentThreats = drones.filter(d => {
      const detectedTime = new Date(d.detectedAt).getTime();
      const now = Date.now();
      return (now - detectedTime) < 300000; // останні 5 хвилин
    });
    
    if (recentThreats.length > drones.length * 0.7) {
      recommendations.push("📈 ТЕНДЕНЦІЯ: Інтенсивність атак зростає - очікується ескалація");
    }
    
    // Загальні рекомендації
    if (recommendations.length === 0) {
      const safeRegions = regions.filter(r => r.threatLevel === ThreatLevel.LOW).length;
      if (safeRegions === regions.length) {
        recommendations.push("✅ СТАБІЛЬНА СИТУАЦІЯ: Всі регіони в зоні безпеки");
      } else {
        recommendations.push("⚪ МОНІТОРИНГ: Ситуація під контролем, продовжується спостереження");
      }
    }
    
    return recommendations.slice(0, 8); // Максимум 8 рекомендацій
  }

  // Додаткові методи для розширеного AI аналізу
  
  private calculateOverallThreatScore(regions: RegionData[], drones: DroneData[]): number {
    let score = 0;
    
    // Базовий рахунок по регіонах
    regions.forEach(region => {
      switch (region.threatLevel) {
        case ThreatLevel.CRITICAL: score += region.hasActiveAlert ? 4 : 3; break;
        case ThreatLevel.HIGH: score += region.hasActiveAlert ? 3 : 2; break;
        case ThreatLevel.MEDIUM: score += 1; break;
        default: score += 0;
      }
    });
    
    // Рахунок по дронах
    drones.forEach(drone => {
      let droneScore = 0;
      switch (drone.threatLevel) {
        case 'critical': droneScore = 5; break;
        case 'high': droneScore = 3; break;
        case 'medium': droneScore = 2; break;
        case 'low': droneScore = 1; break;
      }
      
      // Модифікатори
      if (drone.type === 'missile') droneScore *= 1.5;
      if (drone.timeToTarget && drone.timeToTarget < 300) droneScore *= 1.8;
      if (drone.altitude < 1000) droneScore *= 1.2;
      if (drone.speed > 600) droneScore *= 1.3;
      
      score += droneScore;
    });
    
    return Math.min(score / Math.max(regions.length, 1), 10); // Нормалізація 0-10
  }
  
  private getThreatLevelFromScore(score: number): string {
    if (score >= 7) return 'КРИТИЧНИЙ';
    if (score >= 5) return 'ВИСОКИЙ';
    if (score >= 3) return 'СЕРЕДНІЙ';
    if (score >= 1) return 'НИЗЬКИЙ';
    return 'МІНІМАЛЬНИЙ';
  }
  
  private analyzeSituationDynamics(drones: DroneData[]): any {
    const now = Date.now();
    const last5min = drones.filter(d => (now - new Date(d.detectedAt).getTime()) < 300000);
    const last10min = drones.filter(d => (now - new Date(d.detectedAt).getTime()) < 600000);
    
    let trend = 'стабільна';
    if (last5min.length > last10min.length * 0.7) {
      trend = 'зростання';
    } else if (last5min.length < last10min.length * 0.3) {
      trend = 'спадання';
    }
    
    return {
      trend,
      recentActivity: last5min.length,
      changeRate: last5min.length - (last10min.length - last5min.length),
      intensity: drones.length > 5 ? 'висока' : drones.length > 2 ? 'середня' : 'низька'
    };
  }
  
  private generateThreatForecast(drones: DroneData[], regions: RegionData[]): any {
    const predictions: any[] = [];
    
    // Прогноз на 10, 20, 30 хвилин
    [10, 20, 30].forEach(minutes => {
      const timeThreshold = minutes * 60;
      const threatsInPeriod = drones.filter(d => d.timeToTarget && d.timeToTarget <= timeThreshold);
      
      predictions.push({
        timeMinutes: minutes,
        expectedThreats: threatsInPeriod.length,
        criticalTargets: threatsInPeriod.filter(d => d.threatLevel === 'critical').map(d => d.estimatedTarget).filter(Boolean),
        recommendedActions: this.getForecastRecommendations(threatsInPeriod, minutes)
      });
    });
    
    return {
      predictions,
      confidence: drones.length > 0 ? Math.max(0.6, 1 - (drones.length * 0.05)) : 0.9
    };
  }
  
  private getForecastRecommendations(threats: DroneData[], minutes: number): string[] {
    const recs = [];
    if (threats.length === 0) return ['Загроз не прогнозується'];
    
    if (minutes <= 10 && threats.length > 0) {
      recs.push('Підготувати укриття');
    }
    if (threats.filter(t => t.threatLevel === 'critical').length > 0) {
      recs.push('Активувати сирени');
    }
    if (threats.length > 3) {
      recs.push('Координувати евакуацію');
    }
    
    return recs;
  }
  
  private analyzeAirDefenseEffectiveness(regions: RegionData[], drones: DroneData[]): any {
    const coverage = regions.length > 0 ? regions.filter(r => r.threatLevel !== ThreatLevel.CRITICAL).length / regions.length : 1;
    const responseTime = drones.length > 0 ? Math.max(120, 300 - (drones.length * 20)) : 300;
    
    return {
      coverageEffectiveness: Math.round(coverage * 100),
      averageResponseTime: responseTime,
      recommendedImprovements: coverage < 0.8 ? ['Підсилити ППО в критичних регіонах'] : ['Система працює ефективно']
    };
  }
  
  private getMostThreatenedRegions(regions: RegionData[], drones: DroneData[]): any[] {
    return regions
      .filter(r => r.threatLevel === ThreatLevel.HIGH || r.threatLevel === ThreatLevel.CRITICAL)
      .sort((a, b) => {
        const aScore = a.threatLevel === ThreatLevel.CRITICAL ? 2 : 1;
        const bScore = b.threatLevel === ThreatLevel.CRITICAL ? 2 : 1;
        return bScore - aScore;
      })
      .slice(0, 5)
      .map(region => ({
        name: region.name,
        threatLevel: region.threatLevel,
        hasActiveAlert: region.hasActiveAlert,
        nearbyThreats: drones.filter(d => {
          const regionCenter = region.cities.find(c => c.isRegionalCenter);
          if (!regionCenter) return false;
          const distance = this.calculateDistance(d.latitude, d.longitude, regionCenter.latitude, regionCenter.longitude);
          return distance < 100; // В радіусі 100км
        }).length
      }));
  }
  
  // 🚨 АВТОМАТИЧНА СИСТЕМА ОНОВЛЕННЯ РЕГІОНАЛЬНИХ ТРИВОГ
  private updateRegionalAlertsAutomatically() {
    const drones = Array.from(this.activeDrones.values());
    const regions = Array.from(this.regions.values());
    
    // Оновлюємо кожен регіон на основі близьких загроз
    regions.forEach(region => {
      const newThreatData = this.calculateRegionThreatLevel(region, drones);
      
      // Оновлюємо тільки якщо є зміни
      if (newThreatData.threatLevel !== region.threatLevel || newThreatData.hasActiveAlert !== region.hasActiveAlert) {
        const oldStatus = `${region.threatLevel}-${region.hasActiveAlert}`;
        
        region.threatLevel = newThreatData.threatLevel;
        region.hasActiveAlert = newThreatData.hasActiveAlert;
        region.status = this.determineRegionStatus(newThreatData.threatLevel, newThreatData.hasActiveAlert);
        region.lastUpdated = new Date().toISOString();
        
        // Rate limit logging to reduce console spam during startup
        if (this.shouldLogUpdate(region.name)) {
          console.log(`🔄 АВТООНОВЛЕННЯ: ${region.name} ${oldStatus} → ${region.threatLevel}-${region.hasActiveAlert} (${region.status})`);
        }
        
        // Only log important alert changes, not frequent status updates
        if (newThreatData.hasActiveAlert && !region.hasActiveAlert && this.shouldLogUpdate(`alert-${region.name}`)) {
          console.log(`🚨 ТРИВОГА АКТИВОВАНА: ${region.name} - виявлено ${newThreatData.nearbyThreats} загроз`);
        } else if (!newThreatData.hasActiveAlert && region.hasActiveAlert && this.shouldLogUpdate(`clear-${region.name}`)) {
          console.log(`✅ ТРИВОГА ЗНЯТА: ${region.name} - загрози минули`);
        }
      }
    });
  }

  private calculateRegionThreatLevel(region: RegionData, drones: DroneData[]): {
    threatLevel: ThreatLevel;
    hasActiveAlert: boolean;
    nearbyThreats: number;
    criticalThreats: number;
  } {
    let maxThreatLevel = ThreatLevel.LOW;
    let hasActiveAlert = false;
    let nearbyThreats = 0;
    let criticalThreats = 0;
    
    const regionCenter = region.cities.find(city => city.isRegionalCenter) || region.cities[0];
    if (!regionCenter) {
      return { threatLevel: ThreatLevel.LOW, hasActiveAlert: false, nearbyThreats: 0, criticalThreats: 0 };
    }

    drones.forEach(drone => {
      const distanceToRegion = this.calculateDistance(
        drone.latitude, drone.longitude,
        regionCenter.latitude, regionCenter.longitude
      );
      
      // Перевіряємо чи дрон летить до цього регіону
      const isTargeting = this.isDroneTargetingRegion(drone, region);
      const timeToRegion = this.calculateTimeToRegion(drone, regionCenter);
      
      // Різні радіуси загроз залежно від типу і швидкості
      const immediateRadius = drone.type === 'missile' ? 150 : drone.type === 'aircraft' ? 120 : 80; // км
      const alertRadius = drone.type === 'missile' ? 300 : drone.type === 'aircraft' ? 250 : 150; // км
      const warningRadius = drone.type === 'missile' ? 500 : drone.type === 'aircraft' ? 400 : 250; // км
      
      if (distanceToRegion <= immediateRadius || (isTargeting && timeToRegion < 600)) { // 10 хвилин
        hasActiveAlert = true;
        maxThreatLevel = ThreatLevel.CRITICAL;
        nearbyThreats++;
        if (drone.threatLevel === 'critical') criticalThreats++;
        
      } else if (distanceToRegion <= alertRadius || (isTargeting && timeToRegion < 1200)) { // 20 хвилин
        maxThreatLevel = this.getMaxThreatLevel(maxThreatLevel, ThreatLevel.HIGH);
        nearbyThreats++;
        if (drone.threatLevel === 'critical' || drone.threatLevel === 'high') {
          hasActiveAlert = true;
        }
        
      } else if (distanceToRegion <= warningRadius || (isTargeting && timeToRegion < 1800)) { // 30 хвилин
        maxThreatLevel = this.getMaxThreatLevel(maxThreatLevel, ThreatLevel.MEDIUM);
        nearbyThreats++;
      }
    });
    
    return { threatLevel: maxThreatLevel, hasActiveAlert, nearbyThreats, criticalThreats };
  }
  
  private isDroneTargetingRegion(drone: DroneData, region: RegionData): boolean {
    // Перевіряємо чи дрон летить до якогось міста в регіоні
    return region.cities.some(city => {
      const bearing = this.calculateBearing(
        drone.latitude, drone.longitude,
        city.latitude, city.longitude
      );
      const angleDiff = Math.abs(bearing - drone.heading);
      const normalizedAngleDiff = Math.min(angleDiff, 360 - angleDiff);
      return normalizedAngleDiff < 60; // 60° допуск
    });
  }
  
  private calculateTimeToRegion(drone: DroneData, regionCenter: { latitude: number; longitude: number }): number {
    const distance = this.calculateDistance(
      drone.latitude, drone.longitude,
      regionCenter.latitude, regionCenter.longitude
    );
    return (distance * 1000) / (drone.speed / 3.6); // секунди
  }
  
  private determineRegionStatus(threatLevel: ThreatLevel, hasActiveAlert: boolean): 'safe' | 'alert' | 'danger' {
    if (hasActiveAlert || threatLevel === ThreatLevel.CRITICAL) return 'danger';
    if (threatLevel === ThreatLevel.HIGH || threatLevel === ThreatLevel.MEDIUM) return 'alert';
    return 'safe';
  }
  
  private getMaxThreatLevel(current: ThreatLevel, candidate: ThreatLevel): ThreatLevel {
    const threatOrder = [ThreatLevel.LOW, ThreatLevel.MEDIUM, ThreatLevel.HIGH, ThreatLevel.CRITICAL];
    const currentIndex = threatOrder.indexOf(current);
    const candidateIndex = threatOrder.indexOf(candidate);
    return candidateIndex > currentIndex ? candidate : current;
  }
  
  // 🧹 СИСТЕМА ОЧИЩЕННЯ ЗАСТАРІЛИХ ЗАГРОЗ
  private cleanupExpiredThreats() {
    const now = Date.now();
    const maxAge = 3600000; // 1 година
    
    this.activeDrones.forEach((drone, id) => {
      const detectedTime = new Date(drone.detectedAt).getTime();
      const age = now - detectedTime;
      
      // Видаляємо старі загрози
      if (age > maxAge) {
        console.log(`🧹 Видалено застарілу загрозу: ${drone.type} ${id} (вік: ${Math.round(age/60000)}хв)`);
        this.activeDrones.delete(id);
      }
      
      // Видаляємо загрози які досягли своїх цілей
      if (drone.timeToTarget && drone.timeToTarget < 30) { // менше 30 секунд
        console.log(`🎯 Загроза досягла цілі: ${drone.estimatedTarget} - ${drone.type} ${id}`);
        this.activeDrones.delete(id);
      }
    });
  }
  
  // ⚡ СИСТЕМА РЕАЛЬНОГО ЧАСУ ДЛЯ КРИТИЧНИХ ЗАГРОЗ
  private updateCriticalThreatsRealtime() {
    const criticalDrones = Array.from(this.activeDrones.values()).filter(d => 
      d.threatLevel === 'critical' || d.threatLevel === 'high'
    );
    
    if (criticalDrones.length === 0) return;
    
    // Швидке оновлення позицій критичних загроз (кожні 2 секунди)
    criticalDrones.forEach(drone => {
      const speedMs = drone.speed / 3600; // конвертуємо км/г в м/с
      const timeStep = 2; // 2 секунди
      
      const deltaLat = (speedMs * timeStep * Math.cos(drone.heading * Math.PI / 180)) / 111000;
      const deltaLng = (speedMs * timeStep * Math.sin(drone.heading * Math.PI / 180)) / (111000 * Math.cos(drone.latitude * Math.PI / 180));
      
      drone.latitude += deltaLat;
      drone.longitude += deltaLng;
      
      // Швидке оновлення часу до цілі
      if (drone.estimatedTarget && drone.timeToTarget) {
        drone.timeToTarget = Math.max(0, drone.timeToTarget - 2);
        
        // Попередження про швидке наближення
        if (drone.timeToTarget <= 60 && drone.timeToTarget > 58) {
          console.log(`🚨 КРИТИЧНЕ ПОПЕРЕДЖЕННЯ: ${drone.type} досягне ${drone.estimatedTarget} через ${drone.timeToTarget} секунд!`);
        }
      }
    });
    
    // Тільки для критичних загроз оновлюємо регіональні тривоги частіше
    if (criticalDrones.length > 0) {
      this.updateRegionalAlertsForCriticalThreats(criticalDrones);
    }
  }
  
  private updateRegionalAlertsForCriticalThreats(criticalDrones: DroneData[]) {
    Array.from(this.regions.values()).forEach(region => {
      const regionCenter = region.cities.find(city => city.isRegionalCenter) || region.cities[0];
      if (!regionCenter) return;
      
      let hasImmediateThreat = false;
      
      criticalDrones.forEach(drone => {
        const distance = this.calculateDistance(
          drone.latitude, drone.longitude,
          regionCenter.latitude, regionCenter.longitude
        );
        
        // Дуже близька загроза - менше 50км або менше 5 хвилин
        if (distance < 50 || (drone.timeToTarget && drone.timeToTarget < 300)) {
          hasImmediateThreat = true;
        }
      });
      
      // Оновлюємо тільки якщо є зміни в критичному статусі
      const shouldHaveAlert = hasImmediateThreat || region.threatLevel === ThreatLevel.CRITICAL;
      if (shouldHaveAlert !== region.hasActiveAlert) {
        region.hasActiveAlert = shouldHaveAlert;
        region.lastUpdated = new Date().toISOString();
        
        if (shouldHaveAlert && this.shouldLogUpdate(`critical-${region.name}`)) {
          console.log(`⚡ ТЕРМІНОВА ТРИВОГА: ${region.name} - критична загроза підтверджена`);
        } else if (!shouldHaveAlert && this.shouldLogUpdate(`clear-critical-${region.name}`)) {
          console.log(`✅ ШВИДКЕ ЗНЯТТЯ: ${region.name} - критична загроза минула`);
        }
      }
    });
  }

  private assessThreatRisk(drone: DroneData): any {
    let riskScore = 0;
    let riskFactors = [];
    
    // Базовий ризик по типу
    switch (drone.type) {
      case 'missile': riskScore += 5; riskFactors.push('Балістична ракета'); break;
      case 'aircraft': riskScore += 4; riskFactors.push('Високошвидкісна ціль'); break;
      case 'drone': riskScore += 2; riskFactors.push('БПЛА'); break;
    }
    
    // Модифікатори ризику
    if (drone.speed > 600) { riskScore += 2; riskFactors.push('Надвисока швидкість'); }
    if (drone.altitude < 1000) { riskScore += 1; riskFactors.push('Низька висота'); }
    if (drone.timeToTarget && drone.timeToTarget < 300) { riskScore += 3; riskFactors.push('Близько до цілі'); }
    if (drone.threatLevel === 'critical') { riskScore += 3; riskFactors.push('Критична загроза'); }
    
    const riskLevel = riskScore >= 8 ? 'КРИТИЧНИЙ' : riskScore >= 6 ? 'ВИСОКИЙ' : riskScore >= 4 ? 'СЕРЕДНІЙ' : 'НИЗЬКИЙ';
    
    return {
      score: riskScore,
      level: riskLevel,
      factors: riskFactors,
      priority: riskScore >= 8 ? 1 : riskScore >= 6 ? 2 : riskScore >= 4 ? 3 : 4
    };
  }
  
  // Rate limiting method to prevent console spam during server startup
  private shouldLogUpdate(key: string): boolean {
    const now = Date.now();
    const timeSinceServerStart = now - this.serverStartTime;
    
    // During first 60 seconds of server startup, severely limit logging
    if (timeSinceServerStart < 60000) {
      return false; // No logging during critical startup period
    }
    
    // After startup, limit logging to once every 30 seconds per key
    const lastLogTime = this.lastLogTime.get(key) || 0;
    const timeSinceLastLog = now - lastLogTime;
    
    if (timeSinceLastLog > 30000) { // 30 seconds
      this.lastLogTime.set(key, now);
      return true;
    }
    
    return false;
  }
  
  // Public method to disable simulation if needed
  public disableSimulation(): void {
    this.simulationEnabled = false;
  }
  
  // Public method to enable simulation
  public enableSimulation(): void {
    if (!this.simulationEnabled) {
      this.simulationEnabled = true;
      this.startDroneSimulation();
    }
  }
}

export const geolocationService = new GeolocationService();
export { ThreatLevel } from '@shared/schema';