import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Radar, ArrowLeft, AlertTriangle, Navigation, Clock, Target, Zap, Plane, Rocket } from "lucide-react";
import { Link } from "wouter";

interface DroneData {
  id: string;
  type: 'drone' | 'missile' | 'aircraft';
  latitude: number;
  longitude: number;
  altitude: number;
  heading: number;
  speed: number;
  detectedAt: string;
  predictedPath: { lat: number; lng: number; time: number }[];
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  estimatedTarget?: string;
  timeToTarget?: number;
}

interface ThreatAnalysis {
  timestamp: string;
  totalRegions: number;
  regionsWithThreats: number;
  activeDrones: number;
  criticalThreats: number;
  estimatedImpactTime: number;
  recommendations: string[];
  threatVectors: Array<{
    id: string;
    type: string;
    currentPosition: { lat: number; lng: number };
    vector: { heading: number; speed: number };
    estimatedTarget?: string;
    timeToTarget?: number;
    threatLevel: string;
  }>;
}

export default function ThreatTrackingPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data: drones, refetch: refetchDrones } = useQuery<{drones: DroneData[], total: number}>({
    queryKey: ['/api/v1/drones'],
    refetchInterval: autoRefresh ? 5000 : false, // Оновлення кожні 5 секунд
  });

  const { data: aiAnalysis, refetch: refetchAnalysis } = useQuery<ThreatAnalysis>({
    queryKey: ['/api/v1/ai/threat-analysis'],
    refetchInterval: autoRefresh ? 10000 : false, // Оновлення кожні 10 секунд
  });

  const getThreatColor = (level: string) => {
    switch (level) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getThreatIcon = (type: string) => {
    switch (type) {
      case 'missile': return <Rocket className="w-4 h-4" />;
      case 'aircraft': return <Plane className="w-4 h-4" />;
      case 'drone': return <Navigation className="w-4 h-4" />;
      default: return <Target className="w-4 h-4" />;
    }
  };

  const formatTime = (seconds?: number) => {
    if (!seconds) return 'Невідомо';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDirection = (heading: number) => {
    const directions = ['Пн', 'ПнС', 'С', 'СП', 'П', 'ПД', 'Пд', 'ПдЗ', 'З', 'ЗПн'];
    const index = Math.round(heading / 36) % 10;
    return directions[index];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft size={16} className="mr-2" />
                  Назад
                </Button>
              </Link>
              <div className="flex items-center">
                <Radar className="text-red-600 mr-3" size={24} />
                <h1 className="text-xl font-bold text-gray-900">Відстеження Загроз</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                <span className="text-sm text-muted-foreground">
                  {autoRefresh ? 'Оновлення автоматично' : 'Оновлення призупинено'}
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
              >
                {autoRefresh ? 'Зупинити' : 'Увімкнути'} Оновлення
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* AI Analysis Summary */}
        {aiAnalysis && (
          <Card className="mb-8 border-l-4 border-l-blue-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="text-blue-600" size={20} />
                AI Аналіз Загроз
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{aiAnalysis.activeDrones}</div>
                  <p className="text-sm text-muted-foreground">Активні загрози</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{aiAnalysis.criticalThreats}</div>
                  <p className="text-sm text-muted-foreground">Критичні</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">{aiAnalysis.regionsWithThreats}</div>
                  <p className="text-sm text-muted-foreground">Регіонів з загрозами</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {isFinite(aiAnalysis.estimatedImpactTime) ? formatTime(aiAnalysis.estimatedImpactTime) : 'N/A'}
                  </div>
                  <p className="text-sm text-muted-foreground">До удару</p>
                </div>
              </div>

              {aiAnalysis.recommendations.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Рекомендації AI:</h4>
                  {aiAnalysis.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start gap-2 bg-yellow-50 p-3 rounded-lg">
                      <AlertTriangle className="text-yellow-600 mt-0.5" size={16} />
                      <span className="text-sm">{recommendation}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Active Threats Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {drones?.drones.map((drone) => (
            <Card key={drone.id} className={`hover:shadow-lg transition-shadow border-l-4 ${
              drone.threatLevel === 'critical' ? 'border-l-red-600' :
              drone.threatLevel === 'high' ? 'border-l-orange-600' :
              drone.threatLevel === 'medium' ? 'border-l-yellow-600' :
              'border-l-green-600'
            }`}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {getThreatIcon(drone.type)}
                      <CardTitle className="text-lg">
                        {drone.type === 'missile' ? 'Ракета' :
                         drone.type === 'aircraft' ? 'Літак' : 'Дрон'}
                      </CardTitle>
                    </div>
                    <Badge variant={getThreatColor(drone.threatLevel)}>
                      {drone.threatLevel === 'critical' ? 'Критичний' :
                       drone.threatLevel === 'high' ? 'Високий' :
                       drone.threatLevel === 'medium' ? 'Середній' : 'Низький'} рівень
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Координати:</span>
                    <div className="font-mono text-xs">
                      {drone.latitude.toFixed(4)}, {drone.longitude.toFixed(4)}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Висота:</span>
                    <div className="font-semibold">{Math.round(drone.altitude)}м</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Швидкість:</span>
                    <div className="font-semibold">{Math.round(drone.speed)} км/г</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Напрямок:</span>
                    <div className="font-semibold">
                      {Math.round(drone.heading)}° ({formatDirection(drone.heading)})
                    </div>
                  </div>
                </div>

                {drone.estimatedTarget && (
                  <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                    <div className="flex items-center gap-2 mb-1">
                      <Target className="text-red-600" size={16} />
                      <span className="font-medium text-red-800">Ймовірна ціль:</span>
                    </div>
                    <div className="text-sm text-red-700">{drone.estimatedTarget}</div>
                    {drone.timeToTarget && (
                      <div className="flex items-center gap-1 mt-1">
                        <Clock className="text-red-600" size={14} />
                        <span className="text-xs text-red-600">
                          Час до цілі: {formatTime(drone.timeToTarget)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="text-xs text-muted-foreground">
                  Виявлено: {new Date(drone.detectedAt).toLocaleString('uk-UA')}
                </div>
                
                <div className="text-xs text-muted-foreground">
                  ID: {drone.id}
                </div>
              </CardContent>
            </Card>
          ))}

          {(!drones?.drones || drones.drones.length === 0) && (
            <div className="col-span-full">
              <Card>
                <CardContent className="text-center py-12">
                  <Radar className="mx-auto mb-4 text-green-600" size={64} />
                  <h3 className="text-lg font-medium mb-2 text-green-800">Загроз не виявлено</h3>
                  <p className="text-muted-foreground">
                    Система моніторингу активна. Повітряний простір чистий.
                  </p>
                  <div className="mt-4 text-sm text-green-600">
                    ✅ Всі системи функціонують нормально
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}