import React from 'react';
import { InteractiveMap } from '../components/InteractiveMap';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Shield, Target, Activity } from 'lucide-react';

export default function RealTimeMapPage() {
  // Отримуємо статистику загроз
  const { data: threats = [] } = useQuery({
    queryKey: ['/api/v1/threats/active'],
    refetchInterval: 5000
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['/api/v1/alerts/active'],
    refetchInterval: 10000
  });

  const { data: regions = [] } = useQuery({
    queryKey: ['/api/v1/regions'],
    refetchInterval: 15000
  });

  // Підрахунки статистики
  const criticalThreats = threats.filter((t: any) => t.threatLevel === 'critical');
  const highThreats = threats.filter((t: any) => t.threatLevel === 'high');
  const activeAlerts = alerts.filter((a: any) => a.isActive);
  const regionsInDanger = regions.filter((r: any) => r.hasActiveAlert);

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="real-time-map-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Карта загроз в реальному часі
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Моніторинг активних загроз з реальних джерел даних
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Оновлення в реальному часі
            </span>
          </div>
        </div>
      </div>

      {/* Critical Alerts Banner */}
      {criticalThreats.length > 0 && (
        <Alert className="border-red-500 bg-red-50 dark:bg-red-950" data-testid="critical-alert-banner">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800 dark:text-red-200">
            <strong>КРИТИЧНА ЗАГРОЗА!</strong> Виявлено {criticalThreats.length} загроз критичного рівня. 
            {criticalThreats[0]?.estimatedTarget && (
              <> Ймовірна ціль: {criticalThreats[0].estimatedTarget.cityName}</>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card data-testid="stats-active-threats">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Активні загрози</CardTitle>
            <Target className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{threats.length}</div>
            <p className="text-xs text-muted-foreground">
              {criticalThreats.length} критичних
            </p>
          </CardContent>
        </Card>

        <Card data-testid="stats-active-alerts">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Активні тривоги</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{activeAlerts.length}</div>
            <p className="text-xs text-muted-foreground">
              у {regionsInDanger.length} регіонах
            </p>
          </CardContent>
        </Card>

        <Card data-testid="stats-regions-safe">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Безпечні регіони</CardTitle>
            <Shield className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {regions.length - regionsInDanger.length}
            </div>
            <p className="text-xs text-muted-foreground">
              з {regions.length} загалом
            </p>
          </CardContent>
        </Card>

        <Card data-testid="stats-system-status">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Статус системи</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Активна</div>
            <p className="text-xs text-muted-foreground">
              Всі системи працюють
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Інтерактивна карта загроз
          </CardTitle>
          <CardDescription>
            Відображення активних загроз, їх траєкторій та прогнозованих цілей в реальному часі
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <InteractiveMap />
        </CardContent>
      </Card>

      {/* Active Threats List */}
      {threats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Активні загрози</CardTitle>
            <CardDescription>
              Детальна інформація про всі виявлені загрози
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4" data-testid="threats-list">
              {threats.map((threat: any, index: number) => (
                <div
                  key={threat.id}
                  className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                  data-testid={`threat-item-${index}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-3 h-3 rounded-full ${
                      threat.threatLevel === 'critical' ? 'bg-red-600' :
                      threat.threatLevel === 'high' ? 'bg-orange-500' :
                      threat.threatLevel === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <div>
                      <div className="font-medium">
                        {threat.type === 'missile' ? '🚀 Ракета' :
                         threat.type === 'drone' ? '🛸 Дрон' :
                         threat.type === 'aircraft' ? '✈️ Літак' : '⚠️ Невідомо'}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        ID: {threat.id}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <Badge variant={
                      threat.threatLevel === 'critical' ? 'destructive' :
                      threat.threatLevel === 'high' ? 'secondary' : 'outline'
                    }>
                      {threat.threatLevel === 'critical' ? 'Критичний' :
                       threat.threatLevel === 'high' ? 'Високий' :
                       threat.threatLevel === 'medium' ? 'Середній' : 'Низький'}
                    </Badge>
                    {threat.estimatedTarget && (
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Ціль: {threat.estimatedTarget.cityName}
                      </div>
                    )}
                  </div>
                  
                  <div className="text-right text-sm">
                    <div>Швидкість: {threat.speed} км/г</div>
                    <div>Висота: {threat.currentPosition.altitude || 'Н/Д'} м</div>
                    {threat.estimatedTarget?.arrivalTime && (
                      <div className="text-red-600 font-medium">
                        Час до цілі: {Math.round((threat.estimatedTarget.arrivalTime - Date.now()) / 60000)} хв
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Alerts */}
      {activeAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Активні тривоги по регіонах</CardTitle>
            <CardDescription>
              Поточні тривоги отримані з офіційних джерел
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="alerts-list">
              {activeAlerts.map((alert: any, index: number) => (
                <div
                  key={alert.regionId}
                  className="p-4 border border-orange-200 bg-orange-50 dark:bg-orange-950 dark:border-orange-800 rounded-lg"
                  data-testid={`alert-item-${index}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-orange-900 dark:text-orange-100">
                        {alert.regionName}
                      </h4>
                      <p className="text-sm text-orange-700 dark:text-orange-300">
                        Тип: {
                          alert.alertType === 'missile' ? 'Ракетна атака' :
                          alert.alertType === 'drone' ? 'Дронова атака' :
                          alert.alertType === 'artillery' ? 'Артилерійський обстріл' :
                          alert.alertType === 'air_raid' ? 'Повітряна тривога' :
                          'Відбій'
                        }
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {alert.source === 'official' ? 'Офіційно' : 
                       alert.source === 'sirens' ? 'Сирени' : 'Резерв'}
                    </Badge>
                  </div>
                  <div className="mt-2 text-xs text-orange-600 dark:text-orange-400">
                    Почалось: {new Date(alert.startTime).toLocaleString('uk-UA')}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* No threats message */}
      {threats.length === 0 && activeAlerts.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Shield className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Активних загроз не виявлено
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Система моніторингу активна. Всі регіони в безпеці.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}