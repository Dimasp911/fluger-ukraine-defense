import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, Clock, Wifi, WifiOff, Bot, Shield, Globe, MessageSquare } from "lucide-react";
import { Link } from "wouter";

interface DataSource {
  name: string;
  type: string;
  status: 'connected' | 'no_key' | 'error' | 'fallback';
  lastUpdate: number | null;
  errors: number;
  description: string;
}

interface DataSourcesStatus {
  sources: DataSource[];
  summary: {
    totalSources: number;
    activeSources: number;
    primarySource: string;
    dataQuality: 'high' | 'medium' | 'simulated';
  };
}

export default function DataSources() {
  const { data: status, isLoading, refetch } = useQuery<DataSourcesStatus>({
    queryKey: ['/api/v1/data-sources/status'],
    refetchInterval: 30000, // Оновлюємо кожні 30 секунд
  });

  const getStatusIcon = (sourceStatus: string) => {
    switch (sourceStatus) {
      case 'connected':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'no_key':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <WifiOff className="w-5 h-5 text-red-500" />;
      case 'fallback':
        return <Wifi className="w-5 h-5 text-blue-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (sourceStatus: string) => {
    switch (sourceStatus) {
      case 'connected':
        return <Badge variant="default" className="bg-green-100 text-green-800">Підключено</Badge>;
      case 'no_key':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Потрібен ключ</Badge>;
      case 'error':
        return <Badge variant="destructive">Помилка</Badge>;
      case 'fallback':
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">Резерв</Badge>;
      default:
        return <Badge variant="secondary">Невідомо</Badge>;
    }
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'official':
        return <Shield className="w-6 h-6 text-blue-600" />;
      case 'telegram':
        return <MessageSquare className="w-6 h-6 text-blue-500" />;
      case 'sirens':
        return <Bot className="w-6 h-6 text-purple-600" />;
      case 'backup':
        return <Globe className="w-6 h-6 text-gray-600" />;
      default:
        return <Wifi className="w-6 h-6 text-gray-500" />;
    }
  };

  const formatLastUpdate = (timestamp: number | null) => {
    if (!timestamp) return 'Ніколи';
    const date = new Date(timestamp);
    return date.toLocaleString('uk-UA');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Bot className="animate-spin mx-auto mb-4" size={48} />
          <p>Завантаження статусу джерел...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  ← Назад до дашборду
                </Button>
              </Link>
              <h1 className="text-xl font-bold text-gray-900">Джерела Даних</h1>
            </div>
            <Button onClick={() => refetch()} variant="outline" size="sm">
              Оновити
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary */}
        {status && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Всього Джерел</CardTitle>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{status.summary.totalSources}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Активні Джерела</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{status.summary.activeSources}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Основне Джерело</CardTitle>
                <Bot className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-medium capitalize">{status.summary.primarySource}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Якість Даних</CardTitle>
                <AlertCircle className={`h-4 w-4 ${
                  status.summary.dataQuality === 'high' ? 'text-green-500' : 
                  status.summary.dataQuality === 'medium' ? 'text-yellow-500' : 'text-red-500'
                }`} />
              </CardHeader>
              <CardContent>
                <Badge variant={
                  status.summary.dataQuality === 'high' ? 'default' : 
                  status.summary.dataQuality === 'medium' ? 'secondary' : 'destructive'
                } className={
                  status.summary.dataQuality === 'high' ? 'bg-green-100 text-green-800' :
                  status.summary.dataQuality === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }>
                  {status.summary.dataQuality === 'high' ? 'Висока' :
                   status.summary.dataQuality === 'medium' ? 'Середня' : 'Симуляція'}
                </Badge>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Sources List */}
        <div className="grid gap-6">
          <h2 className="text-lg font-semibold text-gray-900">Детальний Статус Джерел</h2>
          
          {status?.sources.map((source, index) => (
            <Card key={index} className="transition-all hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getSourceIcon(source.type)}
                    <div>
                      <CardTitle className="text-lg">{source.name}</CardTitle>
                      <p className="text-sm text-gray-600 mt-1">{source.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(source.status)}
                    {getStatusBadge(source.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Останнє оновлення:</span>
                    <p className="text-gray-600">{formatLastUpdate(source.lastUpdate)}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Помилки:</span>
                    <p className={`font-medium ${source.errors > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {source.errors}
                    </p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Тип:</span>
                    <p className="text-gray-600 capitalize">{source.type}</p>
                  </div>
                </div>
                
                {source.status === 'no_key' && (
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-sm text-yellow-800">
                      💡 Для підключення цього джерела потрібен API ключ. 
                      Зверніться до адміністратора системи.
                    </p>
                  </div>
                )}
                
                {source.errors > 5 && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800">
                      ⚠️ Багато помилок підключення. Перевірте стан джерела.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Help Section */}
        <Card className="mt-8 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900">Про Джерела Даних</CardTitle>
          </CardHeader>
          <CardContent className="text-blue-800">
            <div className="space-y-3 text-sm">
              <p>
                <strong>Офіційний API України:</strong> Надає найточніші дані про повітряні тривоги 
                з офіційних джерел Міністерства оборони України.
              </p>
              <p>
                <strong>Telegram @air_alert_ua:</strong> Офіційний телеграм канал для швидкого 
                отримання повідомлень про тривоги в режимі реального часу.
              </p>
              <p>
                <strong>Система сирен:</strong> Інтеграція з локальними сиренами оповіщення 
                для отримання даних про активацію попереджувальних сигналів.
              </p>
              <p>
                <strong>Резервні джерела:</strong> Альтернативні API для забезпечення 
                безперервної роботи системи в екстрених ситуаціях.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}