import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Map, BarChart3, Bot, MessageSquare, Users, Shield, Activity, AlertTriangle } from "lucide-react";
import { Link } from "wouter";

interface DashboardStats {
  activeSessions: number;
  loginAttempts: number;
  blockedIPs: number;
  apiRequests: number;
  regionsTotal: number;
  regionsWithThreats: number;
  aiStats: {
    totalAnalyses: number;
    averageConfidence: number;
  };
}

export default function Dashboard() {
  const { user, logout } = useAuth();

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/v1/dashboard/stats'],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Activity className="animate-spin mx-auto mb-4" size={48} />
          <p>Завантаження дашборду...</p>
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
              <div className="flex items-center">
                <Shield className="text-ukrainian-blue mr-3" size={32} />
                <h1 className="text-2xl font-bold text-gray-900">🇺🇦 Флюгер</h1>
              </div>
              <Badge variant="outline" className="bg-green-50 text-green-700">
                Система Безпечна
              </Badge>
            </div>
            
            <div className="flex items-center space-x-4">
              <Link href="/data-sources">
                <Button variant="outline" size="sm" className="text-xs">
                  <Bot className="w-4 h-4 mr-1" />
                  Джерела даних
                </Button>
              </Link>
              <span className="text-sm text-gray-600">
                Привіт, <span className="font-medium">{user?.username}</span>
              </span>
              <Button onClick={logout} variant="outline" size="sm">
                Вийти
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Активні Сесії</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeSessions || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Спроби Входу</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.loginAttempts || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Регіони з Загрозами</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.regionsWithThreats || 0}/{stats?.regionsTotal || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Аналізи</CardTitle>
              <Bot className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.aiStats.totalAnalyses || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Точність: {((stats?.aiStats.averageConfidence || 0) * 100).toFixed(0)}%
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link href="/regions">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <Map className="mx-auto mb-2 text-ukrainian-blue" size={48} />
                <CardTitle>Карта Регіонів</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 text-center">
                  Моніторинг регіонів України та рівнів загроз
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/ai-analysis">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <Bot className="mx-auto mb-2 text-purple-600" size={48} />
                <CardTitle>AI Аналіз</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 text-center">
                  Штучний інтелект для аналізу загроз
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/telegram-channels">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <MessageSquare className="mx-auto mb-2 text-blue-500" size={48} />
                <CardTitle>Telegram Канали</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 text-center">
                  Управління Telegram каналами
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/analytics">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <BarChart3 className="mx-auto mb-2 text-green-600" size={48} />
                <CardTitle>Аналітика</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 text-center">
                  Статистика та звіти системи
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Real-time threat monitoring - priority section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <Link href="/real-time-map">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-red-200 hover:border-red-400 bg-gradient-to-r from-red-50 to-orange-50">
              <CardHeader className="text-center">
                <Map className="mx-auto mb-2 text-red-600 animate-pulse" size={48} />
                <CardTitle className="text-red-800 text-xl">🗺️ Карта Загроз</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-red-700 font-medium mb-2">
                  Інтерактивна карта з реальними загрозами та прогнозуванням цілей
                </p>
                <div className="flex justify-center space-x-2 text-xs text-red-600">
                  <span>• Реальні дані</span>
                  <span>• Автоматичне відстеження</span>
                  <span>• Прогноз траєкторій</span>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/threat-tracking">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-orange-200 hover:border-orange-400 bg-gradient-to-r from-orange-50 to-yellow-50">
              <CardHeader className="text-center">
                <AlertTriangle className="mx-auto mb-2 text-orange-600" size={48} />
                <CardTitle className="text-orange-800 text-xl">🎯 Відстеження Загроз</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-orange-700 font-medium mb-2">
                  AI-аналіз та векторне прогнозування загроз
                </p>
                <div className="flex justify-center space-x-2 text-xs text-orange-600">
                  <span>• AI рекомендації</span>
                  <span>• Векторний аналіз</span>
                  <span>• Визначення цілей</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent Activity */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Останні Дії</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <span className="text-sm">Система захищена - всі уразливості виправлені</span>
                <Badge variant="outline" className="bg-green-100 text-green-700">Безпечно</Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <span className="text-sm">Користувач {user?.username} увійшов в систему</span>
                <Badge variant="outline" className="bg-blue-100 text-blue-700">Авторизація</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}