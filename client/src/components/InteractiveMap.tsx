import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

interface MapThreat {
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
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  lastUpdate: number;
}

interface MapRegion {
  id: string;
  name: string;
  status: 'safe' | 'alert' | 'danger';
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  hasActiveAlert: boolean;
  cities: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    population: number;
    isRegionalCenter: boolean;
  }>;
}

const THREAT_COLORS = {
  low: '#10b981',      // зелений
  medium: '#f59e0b',   // жовтий
  high: '#ef4444',     // червоний
  critical: '#dc2626'  // темно-червоний
};

const THREAT_ICONS = {
  missile: '🚀',
  drone: '🛸',
  aircraft: '✈️',
  unknown: '⚠️'
};

export function InteractiveMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedThreat, setSelectedThreat] = useState<MapThreat | null>(null);
  const [mapBounds, setMapBounds] = useState({
    minLat: 44.3, maxLat: 52.4,
    minLng: 22.1, maxLng: 40.2
  });

  // Отримуємо реальні дані загроз
  const { data: threats = [], isLoading: threatsLoading } = useQuery({
    queryKey: ['/api/v1/threats/active'],
    refetchInterval: 5000 // оновлення кожні 5 секунд
  });

  // Отримуємо дані регіонів
  const { data: regions = [], isLoading: regionsLoading } = useQuery({
    queryKey: ['/api/v1/regions'],
    refetchInterval: 10000
  });

  useEffect(() => {
    if (canvasRef.current && !threatsLoading && !regionsLoading) {
      drawMap();
    }
  }, [threats, regions, threatsLoading, regionsLoading]);

  const drawMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    
    // Очищення карти
    ctx.clearRect(0, 0, width, height);
    
    // Малювання фону (України)
    drawUkraineBackground(ctx, width, height);
    
    // Малювання регіонів з кольоровими зонами
    drawRegions(ctx, width, height);
    
    // Малювання міст
    drawCities(ctx, width, height);
    
    // Малювання загроз та їх траєкторій
    drawThreats(ctx, width, height);
    
    // Малювання цілей
    drawTargets(ctx, width, height);
  };

  const drawUkraineBackground = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Контур України (спрощений)
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    
    // Головний контур (спрощений полігон України)
    const ukraineOutline = [
      // Чернігівська область (північ)
      [0.35, 0.02], [0.5, 0.01], [0.65, 0.05], 
      // Сумська область (північний схід)
      [0.8, 0.12], [0.88, 0.22],
      // Харківська область (схід)
      [0.92, 0.35], [0.9, 0.48],
      // Луганська область
      [0.88, 0.58], [0.85, 0.65],
      // Донецька область (південний схід)
      [0.82, 0.72], [0.78, 0.75],
      // Запорізька область (південь)
      [0.7, 0.78], [0.6, 0.8],
      // Херсонська область і АР Крим
      [0.52, 0.82], [0.48, 0.92], [0.32, 0.95], [0.22, 0.88],
      // Одеська область (південний захід)
      [0.15, 0.82], [0.08, 0.78], [0.05, 0.72],
      // Чернівецька область (захід)
      [0.02, 0.65], [0.01, 0.58], [0.03, 0.48],
      // Івано-Франківська область
      [0.05, 0.42], [0.08, 0.35],
      // Львівська область (північний захід)
      [0.12, 0.28], [0.18, 0.18], [0.25, 0.12], [0.3, 0.08]
    ];
    
    ctx.beginPath();
    ukraineOutline.forEach(([x, y], i) => {
      const screenX = x * width;
      const screenY = y * height;
      if (i === 0) ctx.moveTo(screenX, screenY);
      else ctx.lineTo(screenX, screenY);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const drawRegions = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!Array.isArray(regions)) return;
    
    regions.forEach((region: any) => {
      // Безпечна перевірка наявності властивостей
      const hasActiveAlert = region.hasActiveAlert || false;
      const threatLevel = region.threatLevel || 'low';
      
      const color = hasActiveAlert ? '#fee2e2' : 
                   threatLevel === 'critical' ? '#fef2f2' :
                   threatLevel === 'high' ? '#fef7cd' :
                   threatLevel === 'medium' ? '#fff7ed' : '#f0fdf4';
      
      // Безпечна перевірка cities
      const cities = Array.isArray(region.cities) ? region.cities : [];
      const mainCity = cities.find((c: any) => c.isRegionalCenter);
      
      if (mainCity && mainCity.latitude && mainCity.longitude) {
        const [x, y] = coordsToScreen(mainCity.latitude, mainCity.longitude, width, height);
        
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(x, y, 60, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
        
        // Рамка регіону при активній тривозі
        if (hasActiveAlert) {
          ctx.strokeStyle = THREAT_COLORS[threatLevel] || '#dc2626';
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    });
  };

  const drawCities = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!Array.isArray(regions)) return;
    
    regions.forEach((region: any) => {
      const cities = Array.isArray(region.cities) ? region.cities : [];
      
      cities.forEach((city: any) => {
        if (!city.latitude || !city.longitude) return;
        
        const [x, y] = coordsToScreen(city.latitude, city.longitude, width, height);
        
        // Розмір кружечка залежно від населення
        const population = city.population || 0;
        const radius = city.isRegionalCenter ? 8 : 
                      population > 200000 ? 6 :
                      population > 50000 ? 4 : 2;
        
        // Колір залежно від статусу регіону
        const hasActiveAlert = region.hasActiveAlert || false;
        const threatLevel = region.threatLevel || 'low';
        const color = hasActiveAlert ? '#dc2626' : 
                     threatLevel === 'high' ? '#f59e0b' : '#64748b';
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
        
        // Підпис для великих міст
        if (city.isRegionalCenter || population > 200000) {
          ctx.fillStyle = '#1f2937';
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(city.name || 'Місто', x, y - radius - 5);
        }
      });
    });
  };

  const drawThreats = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!Array.isArray(threats)) return;
    
    threats.forEach((threat: any) => {
      if (!threat.currentPosition || !threat.currentPosition.lat || !threat.currentPosition.lng) return;
      const [x, y] = coordsToScreen(threat.currentPosition.lat, threat.currentPosition.lng, width, height);
      
      // Малювання прогнозованого шляху
      const predictedPath = Array.isArray(threat.predictedPath) ? threat.predictedPath : [];
      if (predictedPath.length > 0) {
        const threatLevel = threat.threatLevel || 'low';
        ctx.strokeStyle = THREAT_COLORS[threatLevel] || '#dc2626';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        ctx.setLineDash([5, 5]);
        
        ctx.beginPath();
        ctx.moveTo(x, y);
        
        predictedPath.forEach((point: any) => {
          if (point.lat && point.lng) {
            const [px, py] = coordsToScreen(point.lat, point.lng, width, height);
            ctx.lineTo(px, py);
          }
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      
      // Малювання самої загрози
      const threatLevel = threat.threatLevel || 'low';
      const threatColor = THREAT_COLORS[threatLevel] || '#10b981';
      const threatSize = threatLevel === 'critical' ? 12 : 
                        threatLevel === 'high' ? 10 : 
                        threatLevel === 'medium' ? 8 : 6;
      
      // Мигаючий ефект для критичних загроз
      const shouldBlink = threatLevel === 'critical' && 
                         Math.floor(Date.now() / 500) % 2 === 0;
      
      if (!shouldBlink) {
        ctx.fillStyle = threatColor;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.arc(x, y, threatSize, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        
        // Іконка типу загрози
        const threatType = threat.type || 'unknown';
        const threatIcon = THREAT_ICONS[threatType] || '⚠️';
        ctx.font = `${threatSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(threatIcon, x, y);
      }
      
      // Інформація про загрозу при наведенні/виділенні
      if (selectedThreat?.id === threat.id) {
        drawThreatInfo(ctx, threat, x, y);
      }
    });
  };

  const drawTargets = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!Array.isArray(threats) || !Array.isArray(regions)) return;
    
    threats.forEach((threat: any) => {
      if (threat.estimatedTarget && threat.currentPosition) {
        // Знаходимо місто-ціль
        const allCities = regions.flatMap((r: any) => Array.isArray(r.cities) ? r.cities : []);
        const targetCity = allCities.find((c: any) => c.name === threat.estimatedTarget?.cityName);
        
        if (targetCity && targetCity.latitude && targetCity.longitude) {
          const [tx, ty] = coordsToScreen(targetCity.latitude, targetCity.longitude, width, height);
          const [sx, sy] = coordsToScreen(threat.currentPosition.lat, threat.currentPosition.lng, width, height);
          
          // Стрілка до цілі
          ctx.strokeStyle = THREAT_COLORS[threat.threatLevel];
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.8;
          ctx.setLineDash([10, 5]);
          
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
          
          // Маркер цілі
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 1;
          
          ctx.beginPath();
          ctx.arc(tx, ty, 15, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          
          // Символ цілі
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText('🎯', tx, ty);
          
          // Час до цілі
          if (threat.estimatedTarget.arrivalTime) {
            const timeToTarget = Math.round((threat.estimatedTarget.arrivalTime - Date.now()) / 60000);
            ctx.fillStyle = '#dc2626';
            ctx.font = '12px sans-serif';
            ctx.fillText(`${timeToTarget} хв`, tx, ty + 25);
          }
        }
      }
    });
  };

  const drawThreatInfo = (ctx: CanvasRenderingContext2D, threat: any, x: number, y: number) => {
    const threatType = threat.type || 'unknown';
    const speed = threat.speed || 0;
    const altitude = (threat.currentPosition && threat.currentPosition.altitude) || 'Невідома';
    const threatLevel = threat.threatLevel || 'low';
    
    const info = [
      `Тип: ${threatType === 'missile' ? 'Ракета' : threatType === 'drone' ? 'Дрон' : threatType === 'aircraft' ? 'Літак' : 'Невідомо'}`,
      `Швидкість: ${speed} км/г`,
      `Висота: ${altitude} м`,
      `Рівень загрози: ${threatLevel}`
    ];
    
    if (threat.estimatedTarget && threat.estimatedTarget.cityName) {
      info.push(`Ціль: ${threat.estimatedTarget.cityName}`);
    }
    
    const padding = 8;
    const lineHeight = 16;
    const boxWidth = 200;
    const boxHeight = info.length * lineHeight + padding * 2;
    
    // Позиціонування інформаційного вікна
    const infoX = x + 20 > canvasRef.current!.width - boxWidth ? x - boxWidth - 20 : x + 20;
    const infoY = y - boxHeight / 2;
    
    // Фон
    ctx.fillStyle = 'rgba(31, 41, 55, 0.95)';
    ctx.fillRect(infoX, infoY, boxWidth, boxHeight);
    
    // Рамка
    ctx.strokeStyle = THREAT_COLORS[threatLevel] || '#dc2626';
    ctx.lineWidth = 2;
    ctx.strokeRect(infoX, infoY, boxWidth, boxHeight);
    
    // Текст
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    
    info.forEach((line, i) => {
      ctx.fillText(line, infoX + padding, infoY + padding + i * lineHeight);
    });
  };

  const coordsToScreen = (lat: number, lng: number, width: number, height: number): [number, number] => {
    const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * width;
    const y = ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * height;
    return [x, y];
  };

  const screenToCoords = (x: number, y: number, width: number, height: number): [number, number] => {
    const lng = mapBounds.minLng + (x / width) * (mapBounds.maxLng - mapBounds.minLng);
    const lat = mapBounds.maxLat - (y / height) * (mapBounds.maxLat - mapBounds.minLat);
    return [lat, lng];
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Перевірка клік на загрозі
    let clickedThreat: any = null;
    
    if (Array.isArray(threats)) {
      threats.forEach((threat: any) => {
        if (threat.currentPosition && threat.currentPosition.lat && threat.currentPosition.lng) {
          const [tx, ty] = coordsToScreen(threat.currentPosition.lat, threat.currentPosition.lng, canvas.width, canvas.height);
          const distance = Math.sqrt((x - tx) ** 2 + (y - ty) ** 2);
          
          if (distance < 15) { // радіус кліку
            clickedThreat = threat;
          }
        }
      });
    }
    
    setSelectedThreat(clickedThreat);
  };

  if (threatsLoading || regionsLoading) {
    return (
      <div className="flex items-center justify-center h-96" data-testid="loading-map">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3">Завантаження карти загроз...</span>
      </div>
    );
  }

  return (
    <div className="relative w-full" data-testid="interactive-map">
      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Інтерактивна карта загроз
          </h3>
          <div className="flex items-center space-x-4 text-sm">
            <span className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
              Безпечно
            </span>
            <span className="flex items-center">
              <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
              Тривога
            </span>
            <span className="flex items-center">
              <div className="w-3 h-3 bg-red-600 rounded-full mr-2"></div>
              Небезпечно
            </span>
          </div>
        </div>
        
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="w-full max-w-full border border-gray-300 dark:border-gray-600 rounded cursor-crosshair"
          onClick={handleCanvasClick}
          data-testid="threat-map-canvas"
        />
        
        {selectedThreat && (
          <div className="mt-4 p-4 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600" data-testid="threat-details">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
              Деталі загрози: {selectedThreat.id}
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Тип:</span> {
                  selectedThreat.type === 'missile' ? 'Ракета' :
                  selectedThreat.type === 'drone' ? 'Дрон' :
                  selectedThreat.type === 'aircraft' ? 'Літак' : 'Невідомо'
                }
              </div>
              <div>
                <span className="font-medium">Швидкість:</span> {selectedThreat.speed} км/г
              </div>
              <div>
                <span className="font-medium">Висота:</span> {selectedThreat.currentPosition.altitude || 'Невідома'} м
              </div>
              <div>
                <span className="font-medium">Рівень загрози:</span>{' '}
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  selectedThreat.threatLevel === 'critical' ? 'bg-red-100 text-red-800' :
                  selectedThreat.threatLevel === 'high' ? 'bg-orange-100 text-orange-800' :
                  selectedThreat.threatLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {selectedThreat.threatLevel === 'critical' ? 'Критичний' :
                   selectedThreat.threatLevel === 'high' ? 'Високий' :
                   selectedThreat.threatLevel === 'medium' ? 'Середній' : 'Низький'}
                </span>
              </div>
              {selectedThreat.estimatedTarget && (
                <>
                  <div>
                    <span className="font-medium">Ймовірна ціль:</span> {selectedThreat.estimatedTarget.cityName}
                  </div>
                  <div>
                    <span className="font-medium">Час до цілі:</span>{' '}
                    {Math.round((selectedThreat.estimatedTarget.arrivalTime - Date.now()) / 60000)} хв
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}