import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart3, ArrowLeft, Users, Shield, AlertTriangle, Activity, Clock, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { type SecurityLog, type RegionData, type AIAnalysis, type TelegramChannel } from "@shared/schema";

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

export default function AnalyticsPage() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/v1/dashboard/stats'],
  });

  const { data: logs, isLoading: logsLoading } = useQuery<SecurityLog[]>({
    queryKey: ['/api/v1/logs'],
  });

  const { data: regions } = useQuery<RegionData[]>({
    queryKey: ['/api/v1/regions'],
  });

  const { data: analyses } = useQuery<AIAnalysis[]>({
    queryKey: ['/api/v1/analyses'],
  });

  const { data: channels } = useQuery<TelegramChannel[]>({
    queryKey: ['/api/v1/channels'],
  });

  const getActionBadgeColor = (action: string) => {
    if (action.includes('LOGIN_SUCCESS')) return "default";
    if (action.includes('LOGIN_FAILED')) return "destructive";
    if (action.includes('REGION_UPDATE')) return "secondary";
    if (action.includes('AI_ANALYSIS')) return "outline";
    return "outline";
  };

  if (statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="animate-pulse mx-auto mb-4" size={48} />
          <p>Завантаження аналітики...</p>
        </div>
      </div>
    );
  }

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
                <BarChart3 className="text-green-600 mr-3" size={24} />
                <h1 className="text-xl font-bold text-gray-900">Аналітика і Статистика</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Активні Сесії</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeSessions || 0}</div>
              <p className="text-xs text-muted-foreground">
                Користувачі онлайн
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Спроби Входу</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.loginAttempts || 0}</div>
              <p className="text-xs text-muted-foreground">
                За останній період
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Заблоковані IP</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats?.blockedIPs || 0}</div>
              <p className="text-xs text-muted-foreground">
                Підозрілі спроби
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">API Запити</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.apiRequests || 0}</div>
              <p className="text-xs text-muted-foreground">
                Всього запитів
              </p>
            </CardContent>
          </Card>
        </div>

        {/* System Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Огляд Регіонів</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Всього регіонів:</span>
                  <span className="text-lg font-bold">{stats?.regionsTotal || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">З загрозами:</span>
                  <span className="text-lg font-bold text-orange-600">
                    {stats?.regionsWithThreats || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Критичні:</span>
                  <span className="text-lg font-bold text-red-600">
                    {regions?.filter(r => r.threatLevel === 'critical').length || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Безпечні:</span>
                  <span className="text-lg font-bold text-green-600">
                    {regions?.filter(r => r.threatLevel === 'low').length || 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Аналіз</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Всього аналізів:</span>
                  <span className="text-lg font-bold">{stats?.aiStats.totalAnalyses || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Середня точність:</span>
                  <span className="text-lg font-bold text-green-600">
                    {((stats?.aiStats.averageConfidence || 0) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Високоточні (&gt;90%):</span>
                  <span className="text-lg font-bold text-blue-600">
                    {analyses?.filter(a => a.confidence > 0.9).length || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">За сьогодні:</span>
                  <span className="text-lg font-bold">
                    {analyses?.filter(a => 
                      new Date(a.createdAt).toDateString() === new Date().toDateString()
                    ).length || 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Telegram Channels Stats */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Telegram Канали</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{channels?.length || 0}</div>
                <p className="text-sm text-muted-foreground">Всього каналів</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {channels?.filter(c => c.isActive).length || 0}
                </div>
                <p className="text-sm text-muted-foreground">Активні</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {channels?.reduce((sum, c) => sum + c.messageCount, 0) || 0}
                </div>
                <p className="text-sm text-muted-foreground">Повідомлень</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {channels?.length ? 
                    Math.round((channels.reduce((sum, c) => sum + c.messageCount, 0)) / channels.length)
                    : 0
                  }
                </div>
                <p className="text-sm text-muted-foreground">Середньо на канал</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Security Logs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield size={20} />
              Останні Події Безпеки
            </CardTitle>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="text-center py-4">
                <Activity className="animate-spin mx-auto mb-2" size={24} />
                <p className="text-sm text-muted-foreground">Завантаження логів...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs?.slice(0, 10).map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant={getActionBadgeColor(log.action)}>
                        {log.action.replace('_', ' ')}
                      </Badge>
                      <span className="text-sm">{log.details}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock size={12} />
                      {new Date(log.timestamp).toLocaleString('uk-UA')}
                    </div>
                  </div>
                ))}
                
                {(!logs || logs.length === 0) && (
                  <div className="text-center py-8 text-muted-foreground">
                    Немає записів у журналі подій
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}